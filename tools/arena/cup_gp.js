/* 승부 예측 모델(js/arena.js 의 vsModel)이 쓰는 값을 만들어 js/arena-cup.js 에 넣음. 계산식은 arena.js 의 gpKer·gpSolve 를 그대로 씀.
   h = 비중(아래 HYP. 고를 때는 tools/arena/gp/tune.py), a = 챔피언 기록마다의 al(1000배), x = 전투 흐름마다의 점수(1000배), k = 뼈대 48개(자주 함께 쓰이는 3명, 편성만 보고 찾음),
   p = 전투 흐름의 장면마다 그 공격을 한 쪽이 이긴 판·진 판(화면의 '이런 장면의 승률').
   스킬 자료·버스트 계산·vsPlan·mixF·덱 유형이 바뀌거나 기록이 많이 늘면 다시 돌릴 것.
   node tools/arena/cup_burst.js && node tools/arena/cup_gp.js     만들기(약 10초)
   node tools/arena/cup_gp.js --test [나눔 번호]                    대진의 1/5을 가리고 맞히기
   node tools/arena/cup_gp.js --time                                그 전 시즌까지만 배워 그 시즌 맞히기
   node tools/arena/cup_gp.js --dump 파일                           파이썬에서 비중을 고를 때 쓸 자료
   비중이나 변수를 바꿀 때는 --test 와 --time 이 모두 나아질 때만 넣을 것. 같은 시즌에 같은 덱이 많이 나온 것은 이긴 덱이라 다음 판에 또 나온 것이므로 변수로 쓰면 안 됨(결과를 미리 보는 셈).
   T(니케 등급)는 3보다 작게 하지 말 것: 시험 점수는 같지만, 기록에 없는 약한 니케 덱이 강한 덱을 이긴다고 나옴(0.14일 때 강한 덱의 평균 승률 80%, 3일 때 95% 이상).
   서버 기록은 tools/arena/knowledge/test/server-records.json 이 있으면 함께 배움(저장소에는 넣지 않음) */
const fs = require('fs'), path = require('path'), X = require('./engine.js'), { E, canon, setKey, vsPlan, vsSee, typeOf, rkOf, nameOf, gpRow, gpOf, gpKer, gpMat, gpSolve, gpMake, gpDeck } = X, C = window.DORO_ARENA_CUP, arg = process.argv.slice(2);
const HYP = 'quad=0.0932 pos=0.14 posq=0.19 p12=0.0914 p22=0.293 p13=0.479 pp=0.464 gp=0.683 ga=0.301 yq=0.0922 yg=0.137 sq=0.189 m=0.378 T=3 bt=0.457 yb=0.0552 x=0.0688 sk=0.241 n5=0.13 ps=0.14 w=0.7 own=0.5';
const NK = 48, MC = 10, NOW = 44; /* 우리 기록은 모두 시즌 44 */
const five = (r) => r.w.length === 5 && r.l.length === 5, cup = X.cup().map((r, i) => Object.assign({ i }, r)), own = X.deckStats().O.filter(five), id = (r) => r.w.map(canon) + '>' + r.l.map(canon), seen = new Set(own.map(id)), sf = path.join(__dirname, 'knowledge', 'test', 'server-records.json');
const real = new Map(window.DORO_ARENA_DATA.nikke.nikkes.map((n) => [n.id.replace('treasure', ''), (E.get(n.id) || n).id])), to = (d) => d.map((x) => real.get(x.replace('treasure', '')));
const srv = (fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : []).map((r) => ({ w: to(r.w), l: to(r.l), a: r.a, n: 1 })).filter((r) => five(r) && r.w.concat(r.l).every(Boolean) && !seen.has(id(r)));
/* 뼈대 찾기: 우연히 함께 나올 때보다 훨씬 자주 나오고 서로 다른 덱 3가지 이상에 쓰인 3명을, 이미 설명된 덱을 빼 가며 고름. 승패는 보지 않음 */
function mine(L) {
  const m = new Map(), f = {}, s3 = {}; L.forEach((x) => [x.w, x.l].forEach((d) => { const k = d.slice().sort().join(); m.set(k, (m.get(k) || 0) + x.n); })); const D = [...m].map(([k, n]) => [k.split(','), n]), T = D.reduce((a, d) => a + d[1], 0);
  D.forEach(([d, n]) => { d.forEach((x) => { f[x] = (f[x] || 0) + n; }); for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) { const t = d[i] + '+' + d[j] + '+' + d[k], o = s3[t] = s3[t] || [0, 0]; o[0] += n; o[1]++; } });
  const pool = Object.entries(s3).filter(([, [n, v]]) => n >= MC && v >= 3).map(([t, [n]]) => { const a = t.split('+'), l = Math.log(n * T * T / (f[a[0]] * f[a[1]] * f[a[2]])); return { t: a, l, s: n * l }; }).sort((a, b) => b.s - a.s).slice(0, 400), left = D.map(([d, n]) => [new Set(d), n]), gone = new Set(), out = [];
  while (out.length < NK) { let b = null; pool.forEach((c) => { let n = 0; left.forEach(([d, k], i) => { if (!gone.has(i) && c.t.every((x) => d.has(x))) n += k; }); if (!b || n * c.l > b.v) b = { c, n, v: n * c.l }; }); if (!b || b.n < MC) break; out.push(b.c.t); left.forEach(([d], i) => { if (b.c.t.every((x) => d.has(x))) gone.add(i); }); } return out;
}
const L = cup.filter(five).concat(own, srv), R = L.map((r) => ({ r, n: r.n || 1, cup: !!r.cs, s: r.cs || NOW, w: r.w.map(canon), l: r.l.map(canon) }));
C.h = process.env.HYP || HYP; C.k = mine(R).map((t) => t.map((y) => y.replace(/^c(?=\d)/, '')).join('+')).join(' ');
const H = {}; C.h.split(' ').forEach((x) => { const [k, v] = x.split('='); H[k] = +v; });
const Q = L.map(gpOf), n = Q.length, g = R.map((x) => x.n * H.w * (x.cup ? 1 : H.own)); R.forEach((x) => { x.dw = x.w.slice().sort().join() + x.s; x.dl = x.l.slice().sort().join() + x.s; });
if (arg[0] === '--dump') {
  const N = {}; R.forEach((x) => x.r.w.concat(x.r.l).forEach((t) => { const c = canon(t), y = E.get(t), r = rkOf(y); if (!N[c]) N[c] = { ko: nameOf(c), T: (4 - (r > 8 ? 5 : r)) / 4, tg: (y.tg || []).map((z) => z[0]) }; }));
  fs.writeFileSync(arg[1], JSON.stringify({ N, H, G: R.map((x, i) => ({ w: x.w, l: x.l, n: x.n, s: x.s, cup: x.cup, ty: [x.r.w, x.r.l].map((d) => (typeOf(d) || { id: '' }).id), sk: [Q[i].A.s, Q[i].B.s], T: Q[i].T, b: Q[i].b, nw: Q[i].n, F: Q[i].F })) })); console.log(n + '판'); process.exit();
}
const K = gpMat(H, Q), P = new Float32Array(n * n); /* P = 같은 시즌의 같은 덱(같은 선수일 때가 많음). 배울 때만 더해 선수의 육성 차이를 덱의 힘으로 착각하지 않게 함 */
for (let i = 0; i < n; i++) if (R[i].cup) for (let j = 0; j < n; j++) { if (!R[j].cup) continue; const a = R[i], b = R[j], z = (a.dw === b.dw) + (a.dl === b.dl) - (a.dw === b.dl) - (a.dl === b.dw); if (z) P[i * n + j] = z * H.ps; }
const fit = (T) => { const m = T.length, S = new Float32Array(m * m); T.forEach((i, x) => { const r = i * n, q = x * m; for (let y = 0; y < m; y++) S[q + y] = K[r + T[y]] + P[r + T[y]]; }); return gpSolve(S, T.map((i) => g[i])); };
const guess = (T, al, i) => { let z = 0; for (let y = 0; y < T.length; y++) z += al[y] * K[i * n + T[y]]; return Math.min(0.97, Math.max(0.03, 1 / (1 + Math.exp(-z)))); };
const show = (nm, D) => { const o = (f) => { let N = 0, a = 0, l = 0; D.filter(f).forEach(([i, p]) => { const w = R[i].n; N += w; a += p > 0.5 ? w : p === 0.5 ? w / 2 : 0; l -= w * Math.log(p); }); return N ? (100 * a / N).toFixed(1) + '% ' + (l / N).toFixed(4) + ' (' + N + ')' : '-'; }, B = {}; D.forEach(([i, p]) => { const c = Math.min(9, Math.floor(Math.max(p, 1 - p) * 10)), z = B[c] = B[c] || [0, 0]; z[p > 0.5 ? 0 : 1] += R[i].n; });
  console.log(nm, '모두', o(() => true), '| 챔피언', o(([i]) => R[i].cup), '| 우리', o(([i]) => !R[i].cup), '|', Object.entries(B).map(([c, z]) => c + '0%대→' + Math.round(100 * z[0] / (z[0] + z[1])) + '%').join(' ')); };
const all = R.map((x, i) => i), keep = (D) => process.env.OUT && fs.writeFileSync(process.env.OUT, JSON.stringify(D.map(([i, p]) => ({ w: R[i].w, l: R[i].l, p, f: R[i].f })))); /* OUT=파일: 판마다의 예측을 적음 */
if (arg[0] === '--time') { const D = []; [...new Set(R.map((x) => x.s))].sort((a, b) => a - b).forEach((t) => { const T = all.filter((i) => R[i].s < t); if (T.reduce((a, i) => a + R[i].n, 0) < 700) return; const al = fit(T); all.filter((i) => R[i].s === t).forEach((i) => D.push([i, guess(T, al, i)])); }); show('다음 시즌 맞히기', D); process.exit(); }
if (arg[0] === '--test') { const sd = +arg[1] || 11, hs = (s) => { let h = sd; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return ((h ^ (h >>> 15)) >>> 0) % 5; }, fo = R.map((x) => hs([setKey(x.r.w), setKey(x.r.l)].sort().join('/'))), D = []; R.forEach((x, i) => { x.f = fo[i]; }); for (let f = 0; f < 5; f++) { const T = all.filter((i) => fo[i] !== f), al = fit(T); all.filter((i) => fo[i] === f).forEach((i) => D.push([i, guess(T, al, i)])); } keep(D); show('가린 판 맞히기 ' + sd, D); process.exit(); }
const al = fit(all), a = cup.map(() => 0), M = gpMake(H), I = all.filter((i) => R[i].cup); I.forEach((i) => { a[L[i].i] = Math.round(al[i] * 1000); }); M.add(I.map((i) => Q[i]), I.map((i) => a[L[i].i] / 1000)); const x = Object.entries(M.wx).map(([k, v]) => k + '=' + Math.round(v * 1000)).filter((y) => !/=-?0$/.test(y)).join(' ');
const flip = (r) => r.a === 'l' || (!r.a && setKey(r.l) < setKey(r.w)), S = {}; R.forEach((y) => { const s = flip(y.r) ? 1 : 0, V = s ? vsPlan(y.r.l, y.r.w) : vsPlan(y.r.w, y.r.l); if (V) V.K.forEach((q) => { if (q.k !== 'N' && q.k !== 'P') return; const z = vsSee(V, q), k = q.k + '-' + z.h + (z.b ? '!' : ''), o = S[k] = S[k] || [0, 0]; o[q.s === s ? 0 : 1] += y.n; }); });
const f = path.join(__dirname, '..', '..', 'js', 'arena-cup.js'); let s = fs.readFileSync(f, 'utf8'); 'hkxeap'.split('').forEach((k) => { s = s.replace(new RegExp(", " + k + ": '[^']*'"), ''); }); s = s.replace(/' \};?\s*$/, "', h: '" + C.h + "', k: '" + C.k + "', a: '" + a.join(' ') + "', x: '" + x + "', p: '" + Object.entries(S).map(([k, o]) => k + '=' + o.join('.')).join(' ') + "' };\n"); fs.writeFileSync(f, s); console.log('기록', n + '판', '파일', (s.length / 1024).toFixed(0) + 'KB');
