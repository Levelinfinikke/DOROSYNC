/* DOROSYNC 소장품 강화 시뮬레이터 (니슬렁 · 소장품 강화): 지금 어떤 키트를 쓰는 것이 가장 좋은지 매번 다시 계산해 보여줌
   1회 = 키트 10개. 경험치 초심자용 200 · 중급자용 500 · 상급자용 1,000, 단계마다 R 1,000 · SR 3,000 (2026-12-30 인게임 화면·영상으로 확인)
   대성공 = 다음 5의 배수 단계로 바로 오르고 경험치 0 · R 15단계 → SR 5단계 변환
   같은 파일을 Worker로도 열어 계산만 맡김(키트가 많으면 몇 초 걸릴 수 있어서) */
(() => {
  'use strict';
  const NEED = 10, KIT = [['초심자용', 200, 'kit1', 'assets/img/6b429d5c0804.webp'], ['중급자용', 500, 'kit2', 'assets/img/6a8e983cd2f0.webp'], ['상급자용', 1000, 'kit3', 'assets/img/0bef261ca153.webp']];
  const REQ = { R: 1000, SR: 3000 };
  /* 대성공 확률(%) [단계][초심자용, 중급자용, 상급자용]. 2026-12-30 nikke-synergy.com/collection_en 표와 45칸 모두 같음(SR 7단계 중급자용은 18) */
  const GS = {
    R: [[17.6, 55], [20.8, 65], [24, 75], [27.2, 85], [40, 100], [16, 50], [19.2, 60], [22.4, 70], [27.2, 85], [40, 100], [14.4, 45], [17.6, 55], [22.4, 70], [27.2, 85], [40, 100]].map((x) => x.concat(100)),
    SR: [[3.6, 11, 25], [5.9, 19.8, 40], [7.8, 28.7, 55], [11.3, 41.3, 75], [15, 55, 100], [2.2, 8, 20], [3.3, 12, 30], [4.9, 18, 45], [7.6, 28, 70], [12.5, 50, 100], [1.2, 5.4, 15], [2.2, 9.9, 27.5], [3.1, 14.4, 40], [4.7, 21.6, 60], [10, 45, 100]],
  };

  const rate = (s, k) => (s.lv >= 15 ? null : GS[s.g][s.lv][k]);
  function use(s, k) { // 1회 관리. 대성공이면 true
    if (Math.random() * 100 < rate(s, k)) { s.lv = (Math.floor(s.lv / 5) + 1) * 5; s.exp = 0; return true; }
    s.exp += KIT[k][1]; while (s.lv < 15 && s.exp >= REQ[s.g]) { s.exp -= REQ[s.g]; s.lv++; }
    if (s.lv >= 15) s.exp = 0; return false;
  }

  /* ---------- 최적 계산(동적 계획법) ----------
     구간(5단계씩) 순서: R0 → R5 → R10 → (변환) SR5 → SR10 → 끝, SR0 → SR5 → …
     보유 키트: SR 15단계 달성 확률이 가장 높은 키트(확률이 같으면 아래 비용이 적은 쪽). 무한 키트: 키트 수급 비율 파랑 75 : 보라 18 : 노랑 7에 맞춰 SR 15단계까지 가장 적게 쓰는 키트.
     max(소모/수급)을 최소로 하는 선형계획의 쌍대값이 W(1회 비용: 파랑 1 · 보라 3.144 · 노랑 7.473). R 0·SR 0 시작 모두 같은 값이고, 단계별 순서 30칸이 커뮤니티 공략(2026-05-11판)과 모두 같음
     단위: 경험치 100 = 1. 넘친 경험치(0~9)는 다음 구간으로 이어지고, 대성공은 경험치 0으로 시작 */
  const G = [2, 5, 10], W = [1, 3.144, 7.473], EPS = 2e-6, NEXT = { R0: 'R5', R5: 'R10', R10: 'SR5', SR0: 'SR5', SR5: 'SR10', SR10: '' };
  const lvOf = (g, e) => Math.floor(e / (REQ[g] / 100)), secLen = (g) => 5 * REQ[g] / 100, secG = (k) => k.replace(/\d+/, ''), secL = (k) => +k.replace(/\D+/, '');
  const over = (k, o) => (k === 'R10' ? 0 : o); /* R 15단계에서 넘친 경험치는 버려짐 */
  const FREE = {};
  function freeSec(k) { // 무한 키트: 구간 안 각 경험치의 [남은 기대 비용, 고를 키트]
    if (FREE[k]) return FREE[k]; const g = secG(k), L = secLen(g), nx = NEXT[k] ? freeSec(NEXT[k]).v : null, at = (o) => (nx ? nx[over(k, o)] : 0), v = new Array(L), a = new Array(L);
    for (let e = L - 1; e >= 0; e--) { v[e] = Infinity; for (let i = 0; i < 3; i++) { const p = GS[g][secL(k) + lvOf(g, e)][i] / 100, c = W[i] + p * at(0) + (1 - p) * (e + G[i] >= L ? at(e + G[i] - L) : v[e + G[i]]); if (c < v[e] - 1e-9) { v[e] = c; a[e] = i; } } }
    return (FREE[k] = { v, a });
  }
  function makeSolver(root) { // root: 처음 보유 횟수(키트 10개 = 1회) [초, 중, 상]
    const T = {};
    const remain = (k) => { let r = 0; for (let q = k; q; q = NEXT[q]) r += secLen(secG(q)) + 9; return r; };
    const capOf = (k) => { const r = remain(k), c = root.map((n, i) => Math.min(n, Math.ceil(r / G[i]))); while ((c[0] + 1) * (c[1] + 1) * (c[2] + 1) > 40000) { let j = 0; for (let i = 1; i < 3; i++) if (c[i] * G[i] > c[j] * G[j]) j = i; c[j] = Math.floor(c[j] * 0.9); } return c; };
    const look = (t, o, b, m, h) => t.v[o][(Math.min(b, t.c[0]) * t.w1 + Math.min(m, t.c[1])) * t.w2 + Math.min(h, t.c[2])];
    function table(k) { // 구간 k에 넘친 경험치 0~9로 들어갈 때의 값(남은 키트별)
      if (T[k]) return T[k]; const nx = NEXT[k] ? table(NEXT[k]) : null, g = secG(k), L = secLen(g), c = capOf(k), w1 = c[1] + 1, w2 = c[2] + 1, N = (c[0] + 1) * w1 * w2, st = [w1 * w2, w2, 1];
      const ring = Array.from({ length: 11 }, () => new Float64Array(N)), keep = [];
      /* 다음 구간 값을 이 구간의 칸 번호로 옮겨 둠 */
      const nxAt = Array.from({ length: k === 'R10' ? 1 : 10 }, (_, o) => { const r = new Float64Array(N); let i = 0; for (let b = 0; b <= c[0]; b++) for (let m = 0; m <= c[1]; m++) for (let h = 0; h <= c[2]; h++) r[i++] = nx ? look(nx, o, b, m, h) : 1; return r; });
      for (let e = L - 1; e >= 0; e--) {
        const V = ring[e % 11], P = GS[g][secL(k) + lvOf(g, e)], src = G.map((x) => (e + x >= L ? nxAt[over(k, e + x - L)] : ring[(e + x) % 11])), z = nxAt[0], p = P.map((x) => x / 100); let i = 0;
        for (let b = 0; b <= c[0]; b++) for (let m = 0; m <= c[1]; m++) for (let h = 0; h <= c[2]; h++, i++) {
          let x = 0, y;
          if (b) { const j = i - st[0]; y = p[0] * z[j] + (1 - p[0]) * src[0][j] - W[0] * EPS; if (y > x) x = y; }
          if (m) { const j = i - st[1]; y = p[1] * z[j] + (1 - p[1]) * src[1][j] - W[1] * EPS; if (y > x) x = y; }
          if (h) { const j = i - 1; y = p[2] * z[j] + (1 - p[2]) * src[2][j] - W[2] * EPS; if (y > x) x = y; }
          V[i] = x;
        }
        if (e < 10) keep[e] = V.slice();
      }
      return (T[k] = { v: keep, c, w1, w2 });
    }
    /* 지금 상태에서 가장 좋은 키트와, 실패가 이어질 때의 순서. left: 남은 횟수. near면 다음 구간까지만 */
    function plan(g, lv, exp, left, near) {
      const k = g + Math.floor(lv / 5) * 5, L = secLen(g), e0 = (lv % 5) * REQ[g] / 100 + exp / 100, nx = NEXT[k] && !near ? table(NEXT[k]) : null, M = new Map();
      const at = (o, b, m, h) => (nx ? look(nx, over(k, o), b, m, h) : 1);
      function f(e, b, m, h) {
        const id = (b * 4096 + m) * 4096 + h, r0 = M.get(id); if (r0) return r0; const r = { v: 0, k: -1, q: [null, null, null] }, P = GS[g][secL(k) + lvOf(g, e)], n = [b, m, h];
        for (let i = 0; i < 3; i++) if (n[i]) { const a = b - (i === 0), c = m - (i === 1), d = h - (i === 2), p = P[i] / 100, q = p * at(0, a, c, d) + (1 - p) * (e + G[i] >= L ? at(e + G[i] - L, a, c, d) : f(e + G[i], a, c, d).v) - W[i] * EPS; r.q[i] = q; if (q > r.v) { r.v = q; r.k = i; } }
        M.set(id, r); return r;
      }
      const top = f(e0, ...left); if (top.k < 0) return near ? { p: 0, k: -1, q: top.q, seq: [] } : plan(g, lv, exp, left, true);
      const seq = []; let e = e0, n = left.slice(); while (e < L) { const r = f(e, ...n); if (r.k < 0) break; seq.push([r.k, secL(k) + lvOf(g, e)]); if (GS[g][secL(k) + lvOf(g, e)][r.k] >= 100) break; n[r.k]--; e += G[r.k]; }
      return { p: top.v, k: top.k, q: top.q, seq, near: !!near };
    }
    return { plan };
  }
  function freePlan(g, lv, exp) {
    const k = g + Math.floor(lv / 5) * 5, L = secLen(g), F = freeSec(k), e0 = (lv % 5) * REQ[g] / 100 + exp / 100, seq = [];
    for (let e = e0; e < L; e += G[F.a[e]]) { const l = secL(k) + lvOf(g, e); seq.push([F.a[e], l]); if (GS[g][l][F.a[e]] >= 100) break; }
    return { k: F.a[e0], c: F.v[e0], seq };
  }
  let SV = null, SVK = '';
  function solve(q) { // {g, lv, exp, left(횟수), root(횟수), mode}
    if (q.mode === 'free') return freePlan(q.g, q.lv, q.exp);
    const k = q.root.join(); if (SVK !== k) { SV = makeSolver(q.root); SVK = k; } return SV.plan(q.g, q.lv, q.exp, q.left);
  }
  if (typeof document === 'undefined') { self.onmessage = (e) => self.postMessage({ id: e.data.id, r: solve(e.data.q) }); return; }

  /* ---------- 상태 ---------- */
  const SRC = document.currentScript && document.currentScript.src, KEY = 'dorosync-coll2';
  const int = (v, a, b, d) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, Math.floor(+v))) : d), fmt = (n) => Math.round(n).toLocaleString('ko-KR');
  const inv = () => KIT.map((k) => { try { return window.doroInvGet ? int(window.doroInvGet(k[2]), 0, 999999, 0) : 0; } catch (e) { return 0; } });
  const pos = (o) => { const g = o && REQ[o.g] ? o.g : 'R', lv = int(o && o.lv, 0, 15, 0); return { g, lv, exp: lv >= 15 ? 0 : Math.floor(int(o && o.exp, 0, REQ[g] - 100, 0) / 100) * 100, left: [0, 1, 2].map((i) => int(((o && o.left) || [])[i], 0, 999999, 0)) }; };
  let S, root = null, R = null, busy = false, auto = false, wk = null, qid = 0, token = 0;
  { let o = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { o = {}; }
    S = Object.assign(pos(o), { base: pos(o.base || o), mode: o.mode === 'free' ? 'free' : 'own', n: int(o.n, 0, 1e6, 0), hit: (Array.isArray(o.hit) ? o.hit : []).filter((x) => Array.isArray(x)).map((x) => [int(x[0], 0, 1e6, 0), int(x[1], 0, 2, 0), x[2] === 'SR' ? 'SR' : 'R', int(x[3], 0, 15, 0), int(x[4], 0, 15, 0)]).slice(-6), sig: String(o.sig || ''), sel: -1, rep: 1, msg: '' }); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ g: S.g, lv: S.lv, exp: S.exp, left: S.left, base: S.base, mode: S.mode, n: S.n, hit: S.hit, sig: S.sig })); } catch (e) { /* 저장 불가 */ } };
  const mark = () => { S.base = pos(S); S.n = 0; S.hit = []; S.msg = ''; S.sel = -1; S.rep = 1; };
  const uses = (a) => a.map((x) => Math.floor(x / NEED)), can = (i) => S.mode === 'free' || S.left[i] >= NEED;
  const maxRep = (k) => (k < 0 || S.lv >= 15 ? 0 : Math.min(Math.ceil((REQ[S.g] - S.exp) / KIT[k][1]), S.mode === 'own' ? uses(S.left)[k] : 99)); /* 다음 단계까지 쓸 수 있는 최대 횟수(보유 키트는 가진 수량까지) */
  const cur = () => (S.sel >= 0 && can(S.sel) ? S.sel : R && R.k >= 0 ? R.k : -1);

  /* ---------- 추천 ---------- */
  function ask() {
    if (S.lv >= 15) { R = null; return Promise.resolve(); }
    const q = { g: S.g, lv: S.lv, exp: S.exp, left: uses(S.left), root: uses(S.base.left), mode: S.mode }, id = ++qid; R = null;
    const here = () => new Promise((ok) => setTimeout(() => { if (id === qid) R = solve(q); ok(); }, 0));
    if (S.mode === 'free' || !SRC || !window.Worker) return here();
    return new Promise((ok) => {
      const bad = () => { wk = null; here().then(ok); };
      try { if (!wk) wk = new Worker(SRC); } catch (e) { bad(); return; }
      const w = wk, on = (e) => { if (e.data.id !== id) return; off(); if (id === qid) R = e.data.r; ok(); }, er = () => { off(); w.terminate(); bad(); }, off = () => { w.removeEventListener('message', on); w.removeEventListener('error', er); };
      w.addEventListener('message', on); w.addEventListener('error', er); w.postMessage({ id, q });
    });
  }
  function refresh() { const t = ++token; const p = ask(); draw(); return p.then(() => { if (t === token) draw(); }); }

  /* ---------- 화면 ---------- */
  const $ = (s) => root.querySelector(s), opts = (L, on) => L.map(([v, n]) => '<option value="' + v + '"' + (v === on ? ' selected' : '') + '>' + n + '</option>').join('');
  const pct = (v) => (v > 0.999 ? '100' : v < 0.001 ? '0.1 미만' : v < 0.1 ? (v * 100).toFixed(1) : String(Math.min(99, Math.round(v * 100)))) + '%';
  const range = (a, b) => (a === b ? a + '단계' : a + '–' + b + '단계');
  const HUE = ['파랑', '보라', '노랑'];
  const line = (L) => L.map(([k, n], i) => '<span class="co-c' + k + '">' + (i && i === L.length - 1 && n > 1 && !k ? '나머지 ' + HUE[k] : HUE[k] + ' ' + n) + '</span>').join('<u>→</u>'); /* 노랑 1 → 보라 2 → 나머지 파랑 (숫자 = 강화 횟수) */
  function guide() { // 어느 단계에서 어떤 키트를 쓰는지(대성공이 안 나올 때의 순서)
    if (!R || R.k < 0) return ''; const L = [];
    if (S.mode === 'free') { // 남은 단계마다 순서대로. 같은 순서가 이어지는 단계는 한 줄로
      let g = S.g, lv = S.lv, exp = S.exp;
      for (;;) {
        const T = []; freePlan(g, lv, exp).seq.forEach(([k, l]) => { let z = T[T.length - 1]; if (!z || z.l !== l) T.push(z = { l, r: [] }); const y = z.r[z.r.length - 1]; if (y && y[0] === k) y[1]++; else z.r.push([k, 1]); });
        T.forEach((x) => { if (g === S.g && x.l === S.lv) return; const h = line(x.r), z = L[L.length - 1]; if (z && z.g === g && z.h === h && z.b === x.l - 1) z.b = x.l; else L.push({ g, a: x.l, b: x.l, h }); });
        const n = NEXT[g + Math.floor(lv / 5) * 5]; if (!n) break; g = secG(n); lv = secL(n); exp = 0;
      }
      return !L.length ? '' : '<ol class="co-plan">' + L.map((x) => '<li><span>' + x.g + ' ' + range(x.a, x.b) + '</span><b>' + x.h + '</b></li>').join('') + '</ol>';
    }
    R.seq.forEach(([k, l]) => { if (l === S.lv) return; let z = L[L.length - 1]; if (!z || z.l !== l) L.push(z = { l, r: [] }); const y = z.r[z.r.length - 1]; if (y && y[0] === k) y[1]++; else z.r.push([k, 1]); });
    const M = []; L.forEach((x) => { const z = M[M.length - 1]; if (z && z.r.length === 1 && x.r.length === 1 && z.r[0][0] === x.r[0][0]) { z.b = x.l; z.r[0][1] += x.r[0][1]; } else M.push({ l: x.l, b: x.l, r: x.r }); }); /* 같은 키트만 쓰는 단계는 한 줄로 */
    return !M.length ? '' : '<ol class="co-plan">' + M.map((x) => '<li><span>' + S.g + ' ' + range(x.l, x.b) + '</span><b>' + (x.b > x.l ? '<span class="co-c' + x.r[0][0] + '">' + HUE[x.r[0][0]] + '만</span>' : line(x.r)) + '</b></li>').join('') + '</ol>';
  }
  function now() { // 이번 단계에서 쓸 순서: 노랑 1 → 보라 2 → 나머지 파랑 (숫자 = 강화 횟수)
    const L = []; R.seq.forEach(([k, l]) => { if (l !== S.lv) return; const z = L[L.length - 1]; if (z && z[0] === k) z[1]++; else L.push([k, 1]); });
    return line(L);
  }
  function head() {
    if (S.lv >= 15) return S.g === 'SR' ? ['SR 15단계', '완료'] : ['SR 5단계로 변환', 'R 15단계'];
    if (S.mode === 'own' && !uses(S.left).some((x) => x > 0)) return ['보유 키트를 입력하세요', '키트 10개 = 1회'];
    if (!R) return ['계산 중', '&nbsp;']; const k = cur(); if (k < 0) return ['키트가 부족해요', '&nbsp;'];
    if (S.mode === 'free') return [now(), '대성공 ' + GS[S.g][S.lv][k] + '%'];
    return [now(), (R.near ? (S.g + ' ' + (Math.floor(S.lv / 5) + 1) * 5) : 'SR 15') + '단계 달성 ' + pct(R.q[k])];
  }
  function draw() {
    if (!root) return; const max = S.lv >= 15, k = cur(), h = head(), req = REQ[S.g], dis = busy || auto ? ' disabled' : '', a = document.activeElement, keep = a && root.contains(a) ? (a.id ? '#' + a.id : a.dataset.co ? '[data-co="' + a.dataset.co + '"]' : a.dataset.cok ? '[data-cok="' + a.dataset.cok + '"]' : '') : '';
    const last = S.msg || '&nbsp;', mr = maxRep(k); if (!auto) S.rep = Math.max(1, Math.min(S.rep, mr)); const step = (c, n, off, l) => '<button type="button" data-co="' + c + '" aria-label="' + l + '"' + (dis || (off ? ' disabled' : '')) + '>' + n + '</button>', now = auto === 'rep' ? S.at : S.rep, all = auto === 'rep' ? S.rep : mr;
    root.innerHTML = '<div class="card co"><h2 class="co-sr">소장품 강화</h2><div class="co-seg" role="group" aria-label="키트 기준">' + [['own', '보유 키트'], ['free', '무한 키트']].map(([m, n]) => '<button type="button" data-co="' + m + '" aria-pressed="' + (S.mode === m) + '"' + dis + '>' + n + '</button>').join('') + '</div>' +
      '<div class="co-now"><select id="co-g" aria-label="등급"' + dis + '>' + opts([['R', 'R'], ['SR', 'SR']], S.g) + '</select><select id="co-l" aria-label="단계"' + dis + '>' + opts(Array.from({ length: 16 }, (_, i) => [i, i + '단계']), S.lv) + '</select></div>' +
      '<div class="co-bar"><i style="width:' + (max ? 100 : S.exp / req * 100) + '%"></i></div>' +
      (max ? '<div class="co-exp">&nbsp;</div>' : '<div class="co-exp"><select id="co-e" aria-label="경험치"' + dis + '>' + opts(Array.from({ length: req / 100 }, (_, i) => [i * 100, fmt(i * 100)]), S.exp) + '</select> / ' + fmt(req) + '</div>') +
      '<p class="co-msg' + (/^대성공/.test(S.msg) ? ' hit' : '') + '" role="status">' + last + '</p>' +
      '<div class="co-head"><strong>' + h[0] + '</strong><span>' + h[1] + '</span></div>' +
      (max ? '' : '<div class="co-kits">' + KIT.map((x, i) => '<div class="co-kit' + (i === k ? ' on' : '') + '"><button type="button" data-cok="' + i + '" aria-pressed="' + (i === k) + '"' + (dis || (can(i) ? '' : ' disabled')) + '>' + (R && R.k === i ? '<em>추천</em>' : '') + '<img alt="" src="' + x[3] + '"><b><i class="co-d co-c' + i + '"></i>' + x[0] + '</b><small>' + GS[S.g][S.lv][i] + '%</small></button>' + (S.mode === 'own' ? '<input type="number" inputmode="numeric" min="0" id="co-n' + i + '" value="' + S.left[i] + '" aria-label="' + x[0] + ' 보유"' + dis + '>' : '') + '</div>').join('') + '</div>') +
      (max ? '' : '<div class="co-rep" role="group" aria-label="강화 횟수">' + step('min', 'MIN', S.rep <= 1, '최소') + step('dec', '−', S.rep <= 1, '한 번 줄이기') + '<span>' + (mr || auto ? now + ' / ' + all : '0') + '</span>' + step('inc', '+', S.rep >= mr, '한 번 늘리기') + step('max', 'MAX', S.rep >= mr, '최대') + '</div>') +
      '<div class="co-act">' + (max ? (S.g === 'R' ? '<button type="button" class="co-go" data-co="cv">변환</button>' : '') : '<button type="button" class="co-go" data-co="one"' + (dis || (k < 0 ? ' disabled' : '')) + '>강화' + (k < 0 ? '' : ' · ' + S.rep * NEED + '개') + '</button><button type="button" class="co-ln" data-co="auto"' + (!auto && (busy || k < 0) ? ' disabled' : '') + '>' + (auto ? '멈춤' : '대성공까지 추천대로') + '</button>') + (S.n ? '<button type="button" class="co-ln" data-co="undo"' + dis + '>처음으로</button>' : '') + '</div>' +
      (S.hit.length ? '<ol class="co-hit">' + S.hit.map((x) => '<li><b>' + x[0] + '번째</b> ' + KIT[x[1]][0] + '<span>' + x[2] + ' ' + x[3] + ' → ' + x[4] + '단계</span></li>').join('') + '</ol>' : '') + guide() + '</div>';
    if (keep) { const e = $(keep); if (e && !e.disabled) e.focus({ preventScroll: true }); }
  }

  /* ---------- 한 번씩 강화 ---------- */
  const TICK = 760, wait = (ms) => new Promise((ok) => setTimeout(ok, Math.max(0, ms))); /* 인게임 영상 실측: 0.76초마다 한 칸씩 단숨에 오름. 단계가 오르거나 대성공이면 게이지가 다 찬 채 0.76초 뒤 결과 */
  async function one() { // 결과: 멈춰야 하면 true(대성공·5의 배수 단계·끝)
    const k = cur(); if (busy || k < 0 || S.lv >= 15) return true; busy = true; const f = { g: S.g, lv: S.lv }, to = { g: S.g, lv: S.lv, exp: S.exp }, hit = use(to, k); S.msg = '';
    if (hit || to.lv > f.lv) { draw(); const b = $('.co-bar'); if (b) { b.classList.add('pop'); b.firstChild.style.width = '100%'; if (hit) b.classList.add('hit'); } await wait(TICK); }
    Object.assign(S, to, { sel: -1 }); S.n++; if (S.mode === 'own') S.left[k] -= NEED;
    S.msg = hit ? '대성공 ' + f.lv + ' → ' + S.lv + '단계' : S.lv > f.lv ? S.n + '번째 · ' + S.lv + '단계' : S.n + '번째 · +' + fmt(KIT[k][1]); if (hit) S.hit.push([S.n, k, f.g, f.lv, S.lv]);
    save(); await ask(); busy = false; if (auto) S.sel = auto === 'rep' && can(k) ? k : -1; draw(); if (S.lv === f.lv) { const b = $('.co-bar'); if (b) b.classList.add('pop'); } return hit || Math.floor(S.lv / 5) > Math.floor(f.lv / 5);
  }
  async function reps() { // 고른 키트로 고른 횟수만큼 한 번씩. 단계가 오르거나 대성공이면 멈추고 남은 키트는 쓰지 않음
    const k = cur(), n = S.rep, lv = S.lv; if (k < 0) return; auto = 'rep';
    for (S.at = 1; auto && root.closest('.tab.on'); S.at++) { S.sel = k; const t0 = Date.now(), end = await one(); if (end || S.lv !== lv || S.at >= n || !can(k)) break; await wait(TICK - (Date.now() - t0)); }
    auto = false; S.sel = -1; S.rep = 1; draw();
  }
  async function run() { auto = 'rec'; S.sel = -1; S.rep = 1; while (auto && root.closest('.tab.on')) { const t0 = Date.now(); if (await one()) break; await wait(TICK - (Date.now() - t0)); } auto = false; draw(); }
  function onClick(e) {
    const t = e.target.closest('[data-cok],[data-co]'); if (!t || t.disabled) return;
    if (t.dataset.cok) { S.sel = +t.dataset.cok; draw(); return; }
    const a = t.dataset.co; if (a === 'auto' && auto) { auto = false; return; } if (busy || auto) return;
    if (a === 'one') reps(); else if (/^(min|dec|inc|max)$/.test(a)) { const m = maxRep(cur()); S.sel = cur(); S.rep = a === 'min' ? 1 : a === 'max' ? m : Math.max(1, Math.min(m, S.rep + (a === 'inc' ? 1 : -1))); draw(); } else if (a === 'auto') run();
    else { if (a === 'own' || a === 'free') { S.mode = a; S.sel = -1; S.rep = 1; } else if (a === 'cv') { Object.assign(S, { g: 'SR', lv: 5, exp: 0, msg: '' }); } else if (a === 'undo') { Object.assign(S, pos(S.base)); mark(); } save(); refresh(); }
  }
  function onChange(e) {
    const t = e.target; if (busy || auto) return;
    if (t.id === 'co-g') { S.g = t.value; S.exp = 0; } else if (t.id === 'co-l') { S.lv = +t.value; S.exp = 0; } else if (t.id === 'co-e') S.exp = +t.value; else if (/^co-n[012]$/.test(t.id)) S.left[+t.id[4]] = int(t.value, 0, 999999, 0); else return;
    mark(); save(); refresh();
  }
  function mount(el) {
    if (root !== el) { root = el; el.addEventListener('click', onClick); el.addEventListener('change', onChange); }
    const v = inv(), s = v.join(); if (!busy && !auto && s !== S.sig) { S.sig = s; if (v.some((x) => x)) { S.left = v; mark(); } save(); } /* 인벤토리가 바뀌면 그 수량으로 다시 시작 */
    if (!busy && !auto) refresh();
  }
  window.doroColl = { mount, art: () => '<img class="lb-co1" alt="" src="assets/img/coll-case.webp">' };
})();
