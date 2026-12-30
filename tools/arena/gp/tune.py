"""승부 예측 모델의 비중(cup_gp.js 의 HYP) 고르기. numpy · scipy · torch 필요.
   node tools/arena/cup_gp.js --dump data.json && python tools/arena/gp/tune.py data.json [초]
   가려 둔 판의 확률 오차를 비중으로 직접 미분해 줄임: 절반은 '그 전 시즌까지만 배워 그 시즌 맞히기', 절반은 '대진의 1/5 가리고 맞히기'(걸음마다 다르게 나눔).
   계산식(kern)은 js/arena.js 의 gpKer 와 같아야 함. 끝나면 나온 HYP 를 넣고 cup_gp.js --test · --time 으로 확인할 것. T 는 3 아래로 내리지 말 것(cup_gp.js 의 설명) """
import os, sys, json, time
os.environ['OPENBLAS_NUM_THREADS'] = '1'
import numpy as np, torch
from scipy.linalg import cho_factor, cho_solve
from concurrent.futures import ThreadPoolExecutor
TH = max(2, (os.cpu_count() or 4) - 4); torch.set_num_threads(TH); POOL = ThreadPoolExecutor(TH)
D = json.load(open(sys.argv[1], encoding='utf8')); SEC = float(sys.argv[2]) if len(sys.argv) > 2 else 60; N, G, H0 = D['N'], D['G'], D['H']; n = len(G); ID = {c: i for i, c in enumerate(N)}; M = len(ID)
t32 = lambda x: torch.tensor(np.asarray(x), dtype=torch.float32); sig = lambda z: 1 / (1 + np.exp(-z)); num = lambda k: np.array([g[k] for g in G], float)
S, NN, CUP = num('s'), num('n'), np.array([g['cup'] for g in G]); WG = NN * np.where(CUP, 1, H0['own']); W, L = [np.array([[ID[c] for c in g[k]] for g in G]) for k in 'wl']
def hot(D, m):
    X = np.zeros((n, m)); np.put_along_axis(X, D, 1, 1); return X
def ids(k, j, none):
    v = {}; [v.setdefault(g[k][q], len(v)) for g in G for q in (0, 1) if g[k][q] != none]; X = np.zeros((n, len(v)))
    for i, g in enumerate(G):
        if g[k][j] != none: X[i, v[g[k][j]]] = 1
    return X
tags = sorted({t for x in N.values() for t in x['tg']}); TG = np.array([[t in x['tg'] for t in tags] for x in N.values()], float); unit = lambda z: z / np.sqrt(np.clip((z * z).sum(1, keepdims=True), 1e-9, None))
side = {'W': (W, 0), 'L': (L, 1)}; f = {s: dict(q=hot(d, M) / 5 ** .5, P=hot(d * 5 + np.arange(5), M * 5) / 5 ** .5, G=unit(1. * (hot(d, M) @ TG > 0)), Y=ids('ty', j, ''), S=ids('sk', j, -1)) for s, (d, j) in side.items()}
R = {k: {a + b: t32(f[a][k] @ f[b][k].T) for a in 'WL' for b in 'WL'} for k in 'qPGYS'}; out = lambda v: t32(np.outer(v, v)); yw, yl = f['W']['Y'], f['L']['Y']; none = lambda y: np.c_[y, 1 - y.sum(1)]; mw, ml = none(yw), none(yl); same = (mw * ml).sum(1) > 0
R['m'] = t32(((mw @ mw.T) * (ml @ ml.T) - (mw @ ml.T) * (ml @ mw.T)) * np.outer(~same, ~same)); fk = sorted({k for g in G for k in g['F']}); F = np.array([[g['F'].get(k, 0) for k in fk] for g in G], float); sk = np.array([k[:3] == 'sk-' for k in fk])
R['x'], R['sk'], R['T'], R['b'], R['n5'] = t32(F[:, ~sk] @ F[:, ~sk].T), t32(F[:, sk] @ F[:, sk].T), out(num('T')), out(num('b')), out(num('nw'))
key = {}; dk = {s: np.array([key.setdefault((tuple(sorted(d)), g['s']), len(key)) for d, g in zip(side[s][0].tolist(), G)]) for s in 'WL'}; eq = lambda a, b: 1. * (dk[a][:, None] == dk[b][None]); PS = (eq('W', 'W') + eq('L', 'L') - eq('W', 'L') - eq('L', 'W')) * np.outer(CUP, CUP)
grp = {}; GR = np.array([grp.setdefault(tuple(sorted([tuple(sorted(g['w'])), tuple(sorted(g['l']))])), len(grp)) for g in G]); SS = [s for s in sorted(set(S)) if NN[S < s].sum() >= 700]
def kern(h):
    q, P, G_, Y, Z = (R[k] for k in 'qPGYS'); K = 0
    for k, g in (('WW', 1), ('LL', 1), ('WL', -1), ('LW', -1)): K = K + g * (h['quad'] * q[k] ** 2 + h['pos'] * P[k] + h['posq'] * P[k] ** 2)
    w = lambda k: h['p12'] * q[k] ** 2 + h['p13'] * q[k] ** 5 + h['ga'] * G_[k] + h['yq'] * Y[k] + h['sq'] * Z[k]
    for a, b, g in (('WW', 'LL', 1), ('WL', 'LW', -1)): K = K + g * (q[a] * w(b) + w(a) * q[b] + h['p22'] * (q[a] * q[b]) ** 2 + h['gp'] * G_[a] * G_[b] + h['yg'] * (Y[a] * G_[b] + G_[a] * Y[b]) + h['pp'] * P[a] * P[b])
    return K + R['b'] * (h['bt'] + h['yb'] * sum(Y.values())) + sum(h[k] * R[k] for k in ('T', 'm', 'x', 'sk', 'n5'))
def solve(K, g):
    a = np.zeros(len(g)); f = a.copy(); ob = -g.sum() * np.log(2)
    for _ in range(12):
        p = sig(f); w = g * p * (1 - p) + 1e-6; r = np.sqrt(w); B = r[:, None] * K * r[None]; B[np.diag_indices(len(g))] += 1; c = cho_factor(B, lower=True, overwrite_a=True, check_finite=False); b = w * f + g * (1 - p); d = b - r * cho_solve(c, r * (K @ b)) - a; st = 1.
        while True:
            a2 = a + st * d; f2 = K @ a2; o = -.5 * a2 @ f2 - (g * np.logaddexp(0, -f2)).sum()
            if o >= ob - 1e-7 or st < 1e-3: break
            st /= 2
        a, f, dn, ob = a2, f2, o - ob, o
        if dn < 1e-4: break
    p = sig(f); w = g * p * (1 - p) + 1e-6; r = np.sqrt(w); B = r[:, None] * K * r[None]; B[np.diag_indices(len(g))] += 1; return a, r, cho_factor(B, lower=True, overwrite_a=True, check_finite=False)
def jobs(seed):
    J = [(np.where(S < s)[0], np.where(S == s)[0]) for s in SS]; t = sum(WG[e].sum() for _, e in J); fo = (np.random.default_rng(seed).permutation(len(grp)) % 5)[GR]; return [(a, b, .5 / t) for a, b in J] + [(np.where(fo != j)[0], np.where(fo == j)[0], .5 / WG.sum()) for j in range(5)]
fix = {'w', 'own', 'T'}; ks = [k for k in H0 if k not in fix]; c0 = torch.tensor([np.log(H0[k]) for k in ks], dtype=torch.float32); v = c0.clone().requires_grad_(True); op = torch.optim.Adam([v], lr=.08, betas=(.8, .95)); av = v.detach().clone(); t0 = time.time(); it = 0
while time.time() - t0 < SEC:
    h = {**{k: H0[k] for k in fix}, **{k: torch.exp(v[i]) for i, k in enumerate(ks)}}; K = kern(h); Kn = K.detach().double().numpy(); g = WG * H0['w']; ps = float(h['ps'].detach()); Gm = np.zeros_like(Kn); gp = tot = 0.
    def one(J):
        tr, te, cw = J; T = np.ix_(tr, tr); a, r, c = solve(Kn[T] + ps * PS[T], g[tr]); Ks = Kn[np.ix_(te, tr)]; mu = Ks @ a; w = WG[te] * cw; e = -w * (1 - sig(mu)); lam = -(r * cho_solve(c, r * (Ks.T @ e))); return tr, te, a, e, lam, (w * np.logaddexp(0, -mu)).sum(), lam @ (PS[T] @ a)
    for tr, te, a, e, lam, l, q in POOL.map(one, jobs(it % 9)): Gm[np.ix_(te, tr)] += np.outer(e, a); Gm[np.ix_(tr, tr)] += np.outer(lam, a); tot += l; gp += q
    op.zero_grad(); (K * t32(Gm)).sum().backward(); (.0004 * ((v - c0) ** 2).sum()).backward(); v.grad[ks.index('ps')] += gp * ps; op.step(); av = .8 * av + .2 * v.detach(); print(it, round(time.time() - t0), '오차', round(tot, 4), flush=True); it += 1
print('HYP', ' '.join(k + '=' + format(H0[k] if k in fix else float(torch.exp(av[ks.index(k)])), '.3g') for k in H0))
