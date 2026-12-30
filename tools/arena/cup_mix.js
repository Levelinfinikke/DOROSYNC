/* 이길 확률에 더하는 점수를 배워 js/arena-cup.js 에 넣음: k = 뼈대 48개(자주 함께 쓰이는 3명), x = 점수표(니케끼리의 상성 v, 같은 덱의 짝 c, 자리 q, 전투 흐름 x, 뼈대끼리 d, 뼈대와 상대 니케 h, 기능끼리 t. 100배한 정수), e = 챔피언 기록마다의 점수(사이트에서 다시 계산하지 않게),
   p = 전투 흐름의 장면마다 그 공격을 한 쪽이 이긴 판·진 판(화면의 '이런 장면의 승률').
   사이트는 이 점수를 더한 채로 니케·유형의 힘을 그때그때의 기록으로 다시 배움(vsModel). 스킬 자료·버스트 계산·vsPlan·mixF 가 바뀌거나 기록이 많이 늘면 다시 돌릴 것.
   node tools/arena/cup_burst.js && node tools/arena/cup_mix.js        만들기
   node tools/arena/cup_mix.js --test [나눔 번호]                       가려 둔 판으로 시험(약 5초)
   node tools/arena/cup_mix.js --time                                   시즌을 앞으로 옮기며 시험: 그 전 시즌까지만 배워 그 시즌을 맞힘. 새 변수는 두 시험에서 모두 나아질 때만 넣을 것
   서버 기록은 tools/arena/knowledge/test/server-records.json 이 있으면 함께 배움(저장소에는 넣지 않음) */
const fs = require('fs'), path = require('path'), X = require('./engine.js'), { E, canon, setKey, btEnd, bGap, vsPlan, mixF, mixK, vsSee, typeOf, rkOf, ovN, OVW, CUPW } = X;
const LAM = { v: 50, c: 60, q: 60, x: 10, d: 30, h: 20, t: 150 }, MIN = { v: 4, c: 4, q: 1, x: 1, d: 1, h: 6, t: 6 }, NK = 48, MC = 10;
const DROP = process.env.DROP ? new RegExp(process.env.DROP) : null; /* 시험용: 이름이 맞는 전투 흐름 변수를 빼고 배움 */
const five = (r) => r.w.length === 5 && r.l.length === 5, cup = X.cup().map((r, i) => Object.assign({ i }, r)), own = X.deckStats().O.filter(five), id = (r) => r.w.map(canon) + '>' + r.l.map(canon), seen = new Set(own.map(id)), sf = path.join(__dirname, 'knowledge', 'test', 'server-records.json');
const real = new Map(window.DORO_ARENA_DATA.nikke.nikkes.map((n) => [n.id.replace('treasure', ''), (E.get(n.id) || n).id])), to = (d) => d.map((x) => real.get(x.replace('treasure', '')));
const srv = (fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : []).map((r) => ({ w: to(r.w), l: to(r.l), a: r.a, n: 1 })).filter((r) => five(r) && r.w.concat(r.l).every(Boolean) && !seen.has(id(r)));
const ti = (t) => { const r = rkOf(E.get(t)); return (4 - (r > 8 ? 5 : r)) / 4; };
/* 이긴 덱 − 진 덱. 공격 쪽을 모르면 결과와 상관없는 순서로 */
const flip = (r) => r.a === 'l' || (!r.a && setKey(r.l) < setKey(r.w));
const R = cup.filter(five).concat(own, srv).map((r) => {
  const b = {}, e = {}, ad = (o, k, g) => { o[k] = (o[k] || 0) + g; }; let bd = r.bd; if (bd === undefined) { const p = btEnd(r.w, r.l, r.a === 'l'), q = btEnd(r.l, r.w, r.a === 'w'); bd = p === null || q === null ? null : q - p; }
  b.T = 0; b.B = bd === null ? 0 : bGap(bd); [[r.w, 1], [r.l, -1]].forEach(([D, g]) => { D.forEach((x) => { b.T += g * ti(x); ad(b, 'n:' + canon(x), g); }); mixK(D).forEach((k) => ad(e, k, g)); });
  const p = (typeOf(r.w) || { id: 'etc' }).id, q = (typeOf(r.l) || { id: 'etc' }).id; if (p !== q) { ad(b, 't:' + p, 1); ad(b, 't:' + q, -1); p < q ? ad(b, 'm:' + p + '|' + q, 1) : ad(b, 'm:' + q + '|' + p, -1); }
  r.w.map(canon).forEach((x) => r.l.map(canon).forEach((y) => { if (x < y) ad(e, 'v:' + x + '>' + y, 1); else if (y < x) ad(e, 'v:' + y + '>' + x, -1); }));
  const s = flip(r) ? -1 : 1, f = mixF(s < 0 ? vsPlan(r.l, r.w) : vsPlan(r.w, r.l)); for (const k in f) if (f[k] && !(DROP && DROP.test(k))) ad(e, 'x:' + k, s * f[k]);
  return { r, b, e, n: r.n || 1, g: (r.n || 1) * (r.cs ? CUPW : 1), w: r.w.map(canon), l: r.l.map(canon), k: [setKey(r.w), setKey(r.l)].sort().join('/') };
});
/* 뼈대 찾기: 우연히 함께 나올 때보다 훨씬 자주 나오고 서로 다른 덱 3가지 이상에 쓰인 3명을, 이미 설명된 덱을 빼 가며 고름. 승패는 보지 않음 */
function mine(L) {
  const m = new Map(), f = {}, s3 = {}; L.forEach((x) => [x.w, x.l].forEach((d) => { const k = d.slice().sort().join(); m.set(k, (m.get(k) || 0) + x.n); })); const D = [...m].map(([k, n]) => [k.split(','), n]), T = D.reduce((a, d) => a + d[1], 0);
  D.forEach(([d, n]) => { d.forEach((x) => { f[x] = (f[x] || 0) + n; }); for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) { const t = d[i] + '+' + d[j] + '+' + d[k], o = s3[t] = s3[t] || [0, 0]; o[0] += n; o[1]++; } });
  const pool = Object.entries(s3).filter(([, [n, v]]) => n >= MC && v >= 3).map(([t, [n]]) => { const a = t.split('+'), l = Math.log(n * T * T / (f[a[0]] * f[a[1]] * f[a[2]])); return { t: a, l, s: n * l }; }).sort((a, b) => b.s - a.s).slice(0, 400), left = D.map(([d, n]) => [new Set(d), n]), gone = new Set(), out = [];
  while (out.length < NK) { let b = null; pool.forEach((c) => { let n = 0; left.forEach(([d, k], i) => { if (!gone.has(i) && c.t.every((x) => d.has(x))) n += k; }); if (!b || n * c.l > b.v) b = { c, n, v: n * c.l }; }); if (!b || b.n < MC) break; out.push(b.c.t); left.forEach(([d], i) => { if (b.c.t.every((x) => d.has(x))) gone.add(i); }); } return out;
}
const ENT = new Map(); R.forEach((x) => x.r.w.concat(x.r.l).forEach((t) => ENT.set(canon(t), E.get(t)))); const fn = (d) => [...new Set([].concat(...d.map((y) => ((ENT.get(y) || {}).tg || []).map((t) => t[0]))))].filter((t) => t !== 'gauge');
R.forEach((x) => { x.e0 = x.e; }); const feat = (P) => { const id = (d) => { const i = P.findIndex((t) => t.every((y) => d.includes(y))); return i < 0 ? 'z' : 'k' + i; }; R.forEach((x) => { const e = x.e = Object.assign({}, x.e0), ad = (k, g) => { e[k] = (e[k] || 0) + g; }, a = id(x.w), b = id(x.l); if (a !== b) a < b ? ad('d:' + a + '|' + b, 1) : ad('d:' + b + '|' + a, -1); x.l.forEach((y) => ad('h:' + a + '>' + y, 1)); x.w.forEach((y) => ad('h:' + b + '>' + y, -1)); const p = fn(x.w), q = fn(x.l); p.forEach((i) => q.forEach((j) => { if (i < j) ad('t:' + i + '>' + j, 1); else if (j < i) ad('t:' + j + '>' + i, -1); })); }); };
let SKEL = mine(R); feat(SKEL); const cnt = {}; R.forEach((x) => { for (const k in x.e) cnt[k] = (cnt[k] || 0) + x.n; });
/* 뉴턴법 + 켤레 기울기. 변수마다 0으로 당기는 세기가 다름 */
function learn(L, ext) {
  const ix = new Map(), lam = [], at = (k, l) => { let i = ix.get(k); if (i === undefined) { ix.set(k, i = lam.length); lam.push(l); } return i; }; at('T', 0.02); at('B', 1); const I = [], Y = [], S = [0];
  L.forEach((x) => { for (const k in x.b) if (x.b[k]) { I.push(at(k, 6)); Y.push(x.b[k]); } if (ext) for (const k in x.e) if (x.e[k] && cnt[k] >= MIN[k[0]]) { I.push(at(k, LAM[k[0]])); Y.push(x.e[k]); } S.push(I.length); });
  const ii = Int32Array.from(I), yy = Float64Array.from(Y), ss = Int32Array.from(S), n = L.length, m = lam.length, lm = Float64Array.from(lam), w = new Float64Array(m), z = new Float64Array(n), u = new Float64Array(n), h = new Float64Array(n), A = new Float64Array(m), Z = (p, o) => { for (let i = 0; i < n; i++) { let a = 0; for (let t = ss[i]; t < ss[i + 1]; t++) a += p[ii[t]] * yy[t]; o[i] = a; } };
  for (let it = 0; it < 8; it++) {
    Z(w, z); const r = new Float64Array(m), D = Float64Array.from(lm); for (let j = 0; j < m; j++) r[j] = -lm[j] * w[j];
    for (let i = 0; i < n; i++) { const q = 1 / (1 + Math.exp(-z[i])), g = L[i].g, c = (1 - q) * g; h[i] = q * (1 - q) * g; for (let t = ss[i]; t < ss[i + 1]; t++) { r[ii[t]] += c * yy[t]; D[ii[t]] += h[i] * yy[t] * yy[t]; } }
    const s = new Float64Array(m), d = r.map((y, j) => y / D[j]); let rz = 0; for (let j = 0; j < m; j++) rz += r[j] * d[j]; const r0 = rz; if (r0 < 1e-7) break;
    for (let c = 0; c < 150 && rz > r0 * 1e-8; c++) { Z(d, u); for (let j = 0; j < m; j++) A[j] = lm[j] * d[j]; for (let i = 0; i < n; i++) { const y = h[i] * u[i]; for (let t = ss[i]; t < ss[i + 1]; t++) A[ii[t]] += y * yy[t]; } let dA = 0; for (let j = 0; j < m; j++) dA += d[j] * A[j]; const al = rz / dA; let nz = 0; for (let j = 0; j < m; j++) { s[j] += al * d[j]; r[j] -= al * A[j]; nz += r[j] * r[j] / D[j]; } const be = nz / rz; for (let j = 0; j < m; j++) d[j] = r[j] / D[j] + be * d[j]; rz = nz; }
    for (let j = 0; j < m; j++) w[j] += s[j];
  }
  return { get: (k) => { const i = ix.get(k); return i === undefined ? 0 : w[i]; }, keys: ix };
}
const score = (M, x) => { let z = 0; for (const k in x.b) z += x.b[k] * M.get(k); for (const k in x.e) z += x.e[k] * M.get(k); return z; };
const pred = (tr, M) => { const no = new Map(), L = [], id = (d) => { const k = d.join(); let i = no.get(k); if (i === undefined) { no.set(k, i = L.length); L.push(d); } return i; }, T = tr.map((y) => [id(y.w), id(y.l), y.g]); return (x) => { const a = L.map((d) => OVW[ovN(x.w, d)]), b = L.map((d) => OVW[ovN(x.l, d)]); let W = 0, l = 0; T.forEach(([i, j, g]) => { W += a[i] * b[j] * g; l += a[j] * b[i] * g; }); return Math.min(0.97, Math.max(0.03, (W + 3 / (1 + Math.exp(-score(M, x)))) / (W + l + 3))); }; };
if (process.argv.includes('--time')) {
  const se = (x) => x.r.cs || 999, S = [...new Set(R.map(se))].sort((a, b) => a - b), o = { '전': [0, 0], '새': [0, 0] }, D = []; let N = 0;
  S.forEach((t) => { const te = R.filter((x) => se(x) === t), tr = R.filter((x) => se(x) < t); if (tr.reduce((a, x) => a + x.n, 0) < 700) return; feat(mine(tr)); const p = pred(tr, learn(tr, 0)), q = pred(tr, learn(tr, 1)); te.forEach((x) => { const a = p(x), b = q(x); o['전'][0] += a > 0.5 ? x.n : 0; o['전'][1] -= x.n * Math.log(a); o['새'][0] += b > 0.5 ? x.n : 0; o['새'][1] -= x.n * Math.log(b); N += x.n; D.push([x.n, Math.log(b / a)]); }); });
  const m = D.reduce((a, d) => a + d[0] * d[1], 0) / N, v = D.reduce((a, d) => a + d[0] * (d[1] - m) ** 2, 0) / N; for (const k in o) console.log('다음 시즌 맞히기', k, (100 * o[k][0] / N).toFixed(1) + '%', (o[k][1] / N).toFixed(4), N + '판'); console.log('  차이 t =', (m / Math.sqrt(v / D.length)).toFixed(1)); process.exit();
}
if (process.argv.includes('--test')) {
  const sd = +process.argv[process.argv.indexOf('--test') + 1] || 11, hs = (s) => { let h = sd; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return ((h ^ (h >>> 15)) >>> 0) % 5; }; R.forEach((x) => { x.fo = hs(x.k); });
  const res = { old: [], new: [] }; for (let f = 0; f < 5; f++) { const tr = R.filter((x) => x.fo !== f), M = { old: learn(tr, 0), new: learn(tr, 1) }; const P = { old: pred(tr, M.old), new: pred(tr, M.new) }; R.filter((x) => x.fo === f).forEach((x) => { for (const k in M) res[k].push([x, P[k](x)]); }); }
  const N = R.reduce((a, x) => a + x.n, 0); for (const k in res) { let a = 0, l = 0; const bin = {}; res[k].forEach(([x, p]) => { a += p > 0.5 ? x.n : 0; l -= x.n * Math.log(p); const c = Math.min(9, Math.floor(Math.max(p, 1 - p) * 10)), o = bin[c] = bin[c] || [0, 0]; o[p > 0.5 ? 0 : 1] += x.n; }); console.log(sd, k === 'old' ? '전' : '새', (100 * a / N).toFixed(1) + '%', (l / N).toFixed(4), Object.entries(bin).map(([c, o]) => c + '0%대 → ' + Math.round(100 * o[0] / (o[0] + o[1])) + '%(' + (o[0] + o[1]) + ')').join(' ')); }
  const D = res.new.map(([x, p], i) => [x.n, Math.log(p / res.old[i][1])]), m = D.reduce((a, d) => a + d[0] * d[1], 0) / N, v = D.reduce((a, d) => a + d[0] * (d[1] - m) ** 2, 0) / N; console.log('  차이 t =', (m / Math.sqrt(v / D.length)).toFixed(1)); process.exit();
}
const M = learn(R, 1), W = new Map(); for (const k of M.keys.keys()) if (/^[vcqxdht]:/.test(k)) { const y = Math.round(M.get(k) * 100); if (y) W.set(k, y); }
const e = cup.map((r) => { const x = R.find((y) => y.r === r); return x ? Object.keys(x.e).reduce((a, k) => a + Math.round(x.e[k] * (W.get(k) || 0)), 0) : 0; }).join(' '), x = [...W].map(([k, y]) => k + '=' + y).join(' ');
const P = {}; R.forEach((x) => { const s = flip(x.r) ? 1 : 0, V = s ? vsPlan(x.r.l, x.r.w) : vsPlan(x.r.w, x.r.l); if (V) V.K.forEach((q) => { if (q.k !== 'N' && q.k !== 'P') return; const y = vsSee(V, q), o = P[q.k + '-' + y.h + (y.b ? '!' : '')] = P[q.k + '-' + y.h + (y.b ? '!' : '')] || [0, 0]; o[q.s === s ? 0 : 1] += x.n; }); }); const p = Object.entries(P).map(([k, o]) => k + '=' + o.join('.')).join(' ');
const f = path.join(__dirname, '..', '..', 'js', 'arena-cup.js'); let s = fs.readFileSync(f, 'utf8').replace(/, k: '[^']*'/, '').replace(/, x: '[^']*', e: '[^']*', p: '[^']*'/, ''); s = s.replace(/' \};?\s*$/, "', k: '" + SKEL.map((t) => t.map((y) => y.replace(/^c(?=\d)/, '')).join('+')).join(' ') + "', x: '" + x + "', e: '" + e + "', p: '" + p + "' };\n"); fs.writeFileSync(f, s); console.log('뼈대', SKEL.length, '점수', W.size + '개', (x.length / 1024).toFixed(1) + 'KB', '기록', R.length + '판');
