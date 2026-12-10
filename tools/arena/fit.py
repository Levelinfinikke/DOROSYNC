import json, numpy as np, sys
S=json.load(open('data/synergy.json',encoding='utf-8')); P=json.load(open('data/pairs.json'))
Y={'win':1.0,'even':0.5,'hard':0.25,'build':0.0,'never':0.0}
teams=S['teams']; tk=sorted(teams)
chars=sorted({i for t in teams.values() for i in t['ids'] if i})
ci={c:i for i,c in enumerate(chars)}
def vec(k):
    v=np.zeros(len(chars))
    for i in teams[k]['ids']:
        if i: v[ci[i]]=1
    return v
rows=[(p['a'],p['b'],Y[p['r']],p['adv'],p['m']) for p in P]
def fit(rs, lam=0.3, use_adv=True, iters=3000, lr=0.3):
    X=np.array([vec(a)-vec(b) for a,b,_,_,_ in rs]); y=np.array([r[2] for r in rs])
    A=np.array([[r[3], r[4]] for r in rs]) if use_adv else np.zeros((len(rs),2))
    w=np.zeros(X.shape[1]); g=np.zeros(2)
    for _ in range(iters):
        z=X@w+A@g; p=1/(1+np.exp(-z)); e=p-y
        w-=lr*(X.T@e/len(y)+lam*w/len(y)); g-=lr*(A.T@e/len(y)+0.01*g)
    return w,g
def pred(w,g,a,b,adv,m,use_adv=True):
    z=(vec(a)-vec(b))@w+(g@np.array([adv,m]) if use_adv else 0); return 1/(1+np.exp(-z))
def acc(preds):
    dec=[(p,y) for p,y in preds if y in (0,1)]
    return sum((p>=.5)==(y==1) for p,y in dec)/len(dec), len(dec)
for use_adv in (False,True):
  for lam in (0.1,0.5,2.0):
    # in-sample
    w,g=fit(rows,lam,use_adv); ins=acc([(pred(w,g,a,b,ad,m,use_adv),y) for a,b,y,ad,m in rows])
    # leave-one-team-out
    lo=[]
    for T in tk:
        tr=[r for r in rows if T not in (r[0],r[1])]; te=[r for r in rows if T in (r[0],r[1])]
        w2,g2=fit(tr,lam,use_adv,iters=1500)
        lo+= [(pred(w2,g2,a,b,ad,m,use_adv),y) for a,b,y,ad,m in te]
    print('adv' if use_adv else 'chars', 'lam',lam,'in-sample %.1f%%'%(100*ins[0]),'LOTO %.1f%% (n=%d)'%(100*acc(lo)[0],acc(lo)[1]), 'g',np.round(g,3))

# ---- kNN over similar opponents, and blend with BT ----
Ymap={(a,b):y for a,b,y,_,_ in rows}
def sim(x,y):
    sx={i for i in teams[x]['ids'] if i}; sy={i for i in teams[y]['ids'] if i}
    return len(sx&sy)/5
def knn(a,b,exclude):
    num=den=0
    for b2 in tk:
        if b2 in (a,b) or b2 in exclude: continue
        s=sim(b,b2)
        if s<0.4 or (a,b2) not in Ymap: continue
        wgt=s**2; num+=wgt*Ymap[(a,b2)]; den+=wgt
    return (num/den, den) if den else (None,0)
for alpha in (0, 1.0, 2.0, 3.0, 99):
    lo=[]
    for T in tk:
        tr=[r for r in rows if T not in (r[0],r[1])]
        w,g=fit(tr,0.5,False,iters=1500)
        for a,b,y,ad,m in rows:
            if b!=T: continue   # unseen opponent T, attacker known
            z=(vec(a)-vec(b))@w
            k,den=knn(a,b,{T})
            if alpha==99:
                p = k if k is not None else 1/(1+np.exp(-z))
            elif k is not None:
                z = z + alpha*(k-0.5)*min(1,den)
                p=1/(1+np.exp(-z))
            else: p=1/(1+np.exp(-z))
            lo.append((p,y))
    print('blend alpha',alpha,'unseen-opponent acc %.1f%%'%(100*acc(lo)[0]), 'n',acc(lo)[1])

alpha=3.0; lo=[]
for T in tk:
    tr=[r for r in rows if T not in (r[0],r[1])]
    w,g=fit(tr,0.5,False,iters=1500)
    for a,b,y,ad,m in rows:
        if b!=T: continue
        z=(vec(a)-vec(b))@w; k,den=knn(a,b,{T})
        if k is not None: z+=alpha*(k-0.5)*min(1,den)
        lo.append((1/(1+np.exp(-z)),y))
for lo_,hi in ((0,.2),(.2,.4),(.4,.6),(.6,.8),(.8,.9),(.9,1.01)):
    b=[y for p,y in lo if lo_<=p<hi]
    if b: print('p in [%.1f,%.1f): n=%d  actual win(as-is)=%.0f%%  clear wins=%d'%(lo_,hi,len(b),100*np.mean(b),sum(1 for y in b if y==1)))
w,g=fit(rows,0.5,False)
json.dump({'chars':{c:round(float(w[ci[c]]),4) for c in chars},'alpha':alpha,'lam':0.5},open('data/model.json','w'),indent=0)
print(sorted(((round(float(w[ci[c]]),2),c) for c in chars),reverse=True)[:12])
