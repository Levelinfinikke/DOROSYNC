#!/usr/bin/env python3
"""아레나 카운터 모델 학습·검증 (numpy만 필요).

  python tools/arena/train.py            # 검증 결과만 출력
  python tools/arena/train.py --write    # js/arena-data.js 의 meta.model 을 새로 씀

입력: js/arena-data.js 안의 시뮬레이션 매치업(meta.teams, meta.results)과 니케 정보.
모델: z = Σ강도(내 덱) − Σ강도(상대) + β·(PvP 티어 합 차이) + 스킬 태그 상성(v) + α·(비슷한 매치업 평균 − 0.5)
      승률 = sigmoid(z / T)   (T: 검증에서 구한 과신 보정값)
검증: P1 = 상대 덱만 처음 보는 경우, P3 = 내 덱·상대 덱 모두 처음 보는 경우(둘 다 빼고 학습).
"""
import json, itertools, sys, os
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PATH = os.path.join(ROOT, 'js', 'arena-data.js')
SRC = open(PATH, encoding='utf-8').read()
CUT = SRC.index('window.DORO_ARENA_DATA=') + len('window.DORO_ARENA_DATA=')
D = json.loads(SRC[CUT:].rstrip().rstrip(';'))
N = {n['id']: n for n in D['nikke']['nikkes']}
M = D['meta']; T = M['teams']; R = M['results']; TK = sorted(T)

RV = {'UNBALANCED': 12, 'SSS': 10, 'SS': 8, 'S': 6, 'A': 4, 'B': 2, 'N/A': 1}
TAGS = ['NUKE_AOE', 'NUKE_PICK', 'BURST_DPS', 'INVULN', 'TAUNT', 'STUN', 'DISPEL', 'SHIELD', 'HEAL', 'DMG_REDUCE', 'DMG_SHARE', 'AMP']
LAM, LAM2, ALPHA, ITERS, LR = 2.0, 100.0, 3.0, 1500, 0.3


def target(r):
    """40전 결과 구분 → 그대로 싸웠을 때의 승률 추정."""
    if r['r'] == 'build' and r.get('s'):
        return max(.03, min(.45, r['s'][0] / 40))
    return {'win': .95, 'even': .55, 'hard': .2, 'build': .15, 'never': .07}[r['r']]


def decisive(r):
    return 1 if r['r'] == 'win' else 0 if r['r'] in ('build', 'never', 'hard') else None


ids = lambda k: [i for i in T[k]['ids'] if i]
CHARS = sorted({i for k in TK for i in ids(k)}); CI = {c: i for i, c in enumerate(CHARS)}


def raw_feats(members):
    f = np.zeros(len(TAGS) + 3)
    for i in members:
        n = N[i]
        for j, t in enumerate(TAGS):
            if n['t'].get(t): f[j] += 1
        f[len(TAGS)] += n['w'] in ('RL', 'SR')
        f[len(TAGS) + 1] += n['c'] == 2
        f[len(TAGS) + 2] += (n['g'][2] if n['g'] else 0) / 40
    return f


RAW = {k: raw_feats(ids(k)) for k in TK}
MU = np.mean(list(RAW.values()), 0); SD = np.std(list(RAW.values()), 0) + 1e-6
F = {k: (v - MU) / SD for k, v in RAW.items()}
K = len(MU); IJ = [(i, j) for i in range(K) for j in range(i + 1, K)]
phi = lambda a, b: np.array([F[a][i] * F[b][j] - F[a][j] * F[b][i] for i, j in IJ])
rank = lambda k: sum(RV[N[i]['rank']] for i in ids(k)) / 10
OV = {(a, b): len(set(ids(a)) & set(ids(b))) / 5 for a in TK for b in TK}


def X(k, known=None):
    v = np.zeros(len(CHARS))
    for i in ids(k):
        if known is None or i in known: v[CI[i]] = 1
    return v


def fit(pool):
    pairs = list(itertools.permutations(pool, 2)); n = len(pairs)
    A = np.array([X(a) - X(b) for a, b in pairs]); P = np.array([phi(a, b) for a, b in pairs])
    r = np.array([rank(a) - rank(b) for a, b in pairs]); y = np.array([target(R[a + '>' + b]) for a, b in pairs])
    w = np.zeros(A.shape[1]); v = np.zeros(P.shape[1]); beta = 0.0
    for _ in range(ITERS):
        e = 1 / (1 + np.exp(-(A @ w + beta * r + P @ v))) - y
        w -= LR * (A.T @ e / n + LAM * w / n); v -= LR * (P.T @ e / n + LAM2 * v / n); beta -= LR * (r @ e / n)
    return w, beta, v


def knn(a, b, pool):
    num = den = 0.0
    for a2 in pool:
        sa = 1.0 if a2 == a else OV[(a, a2)]
        if sa < .4: continue
        for b2 in pool:
            if b2 == a2: continue
            sb = 1.0 if b2 == b else OV[(b, b2)]
            if sb < .4: continue
            wg = (sa * sb) ** 2; num += wg * target(R[a2 + '>' + b2]); den += wg
    return (num / den, den) if den else (None, 0)


def logit(a, b, model, pool):
    w, beta, v = model; known = {i for t in pool for i in ids(t)}
    z = (X(a, known) - X(b, known)) @ w + beta * (rank(a) - rank(b)) + phi(a, b) @ v
    k, den = knn(a, b, pool)
    if k is not None: z += ALPHA * (k - .5) * min(1, den)
    return z


def crossval(proto):
    cache = {}; out = []
    for a, b in itertools.permutations(TK, 2):
        hold = frozenset({b} if proto == 'P1' else {a, b}); pool = [t for t in TK if t not in hold]
        if hold not in cache: cache[hold] = fit(pool)
        out.append((logit(a, b, cache[hold], pool), R[a + '>' + b]))
    z = np.array([o[0] for o in out]); y = np.array([target(o[1]) for o in out])
    ll = lambda t: -np.mean(y * np.log(1 / (1 + np.exp(-z / t))) + (1 - y) * np.log(1 - 1 / (1 + np.exp(-z / t))))
    temp = float(min(np.arange(1.0, 3.01, .05), key=ll)); p = 1 / (1 + np.exp(-z / temp))
    dec = [(pp, decisive(o[1])) for pp, o in zip(p, out) if decisive(o[1]) is not None]
    acc = sum((pp >= .5) == (d == 1) for pp, d in dec) / len(dec)
    rel = []
    for lo, hi in ((0, .2), (.2, .4), (.4, .6), (.6, .8), (.8, 1.01)):
        m = (p >= lo) & (p < hi)
        if m.sum(): rel.append([round(lo, 1), int(m.sum()), round(float(p[m].mean()), 2), round(float(y[m].mean()), 2)])
    return {'T': round(temp, 2), 'acc': round(100 * acc, 1), 'n': len(dec), 'brier': round(float(np.mean((p - y) ** 2)), 4), 'rel': rel}


if __name__ == '__main__':
    cv = {p: crossval(p) for p in ('P1', 'P3')}
    for p, c in cv.items():
        print(p, 'T=%.2f  적중률 %.1f%% (승패가 갈린 %d경기)  Brier %.4f' % (c['T'], c['acc'], c['n'], c['brier']))
        for lo, n, pm, ym in c['rel']: print('    예측 %.1f~: %3d경기  평균 예측 %.2f  실제 %.2f' % (lo, n, pm, ym))
    w, beta, v = fit(TK)
    model = {'w': {c: round(float(w[CI[c]]), 4) for c in CHARS}, 'beta': round(float(beta), 4), 'tags': TAGS,
             'mu': [round(float(x), 4) for x in MU], 'sd': [round(float(x), 4) for x in SD], 'v': [round(float(x), 4) for x in v],
             'alpha': ALPHA, 'T1': cv['P1']['T'], 'T2': cv['P3']['T'],
             'cv': {'p1': {'acc': cv['P1']['acc'], 'n': cv['P1']['n']}, 'p3': {'acc': cv['P3']['acc'], 'n': cv['P3']['n'], 'rel': cv['P3']['rel']}}}
    top = sorted(model['w'].items(), key=lambda x: -x[1])
    print('강도 상위:', ', '.join('%s %.2f' % (N[c]['ko'], x) for c, x in top[:8]))
    print('강도 하위:', ', '.join('%s %.2f' % (N[c]['ko'], x) for c, x in top[-5:]), '| beta %.3f' % beta)
    if '--write' in sys.argv:
        M['model'] = model; M.pop('w', None); M.pop('alpha', None); M.pop('cv', None)
        open(PATH, 'w', encoding='utf-8', newline='\n').write(SRC[:CUT] + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
        print('js/arena-data.js 의 meta.model 을 갱신했습니다.')
