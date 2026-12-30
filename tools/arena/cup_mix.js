/* 이길 확률에 더하는 점수를 배워 js/arena-cup.js 에 넣음: x = 점수표(니케끼리의 상성 v, 같은 덱의 짝 c, 자리 q, 전투 흐름 x. 100배한 정수), e = 챔피언 기록마다의 점수(사이트에서 다시 계산하지 않게),
   p = 전투 흐름의 장면마다 그 공격을 한 쪽이 이긴 판·진 판(화면의 '이런 장면의 승률').
   사이트는 이 점수를 더한 채로 니케·유형의 힘을 그때그때의 기록으로 다시 배움(vsModel). 스킬 자료·버스트 계산·vsPlan·mixF 가 바뀌거나 기록이 많이 늘면 다시 돌릴 것.
   node tools/arena/cup_burst.js && node tools/arena/cup_mix.js        만들기
   node tools/arena/cup_mix.js --test [나눔 번호]                       가려 둔 판으로 시험(약 20초)
   서버 기록은 tools/arena/knowledge/test/server-records.json 이 있으면 함께 배움(저장소에는 넣지 않음) */
const fs = require('fs'), path = require('path'), X = require('./engine.js'), { E, canon, setKey, btEnd, bGap, vsPlan, mixF, mixK, vsSee, typeOf, rkOf, ovN, OVW, CUPW } = X;
const LAM = { v: 50, c: 60, q: 60, x: 10 }, MIN = { v: 4, c: 4, q: 1, x: 1 };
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
  const s = flip(r) ? -1 : 1, f = mixF(s < 0 ? vsPlan(r.l, r.w) : vsPlan(r.w, r.l)); for (const k in f) if (f[k]) ad(e, 'x:' + k, s * f[k]);
  return { r, b, e, n: r.n || 1, g: (r.n || 1) * (r.cs ? CUPW : 1), w: r.w.map(canon), l: r.l.map(canon), k: [setKey(r.w), setKey(r.l)].sort().join('/') };
});
const cnt = {}; R.forEach((x) => { for (const k in x.e) cnt[k] = (cnt[k] || 0) + x.n; });
/* 뉴턴법 + 켤레 기울기. 변수마다 0으로 당기는 세기가 다름 */
function learn(L, ext) {
  const ix = new Map(), lam = [], at = (k, l) => { let i = ix.get(k); if (i === undefined) { ix.set(k, i = lam.length); lam.push(l); } return i; }; at('T', 0.02); at('B', 1);
  const F = L.map((x) => { const v = []; for (const k in x.b) if (x.b[k]) v.push([at(k, 6), x.b[k]]); if (ext) for (const k in x.e) if (x.e[k] && cnt[k] >= MIN[k[0]]) v.push([at(k, LAM[k[0]]), x.e[k]]); return v; });
  const m = lam.length, w = new Float64Array(m), Z = (p, o) => F.forEach((v, i) => { let z = 0; for (const [j, y] of v) z += p[j] * y; o[i] = z; }), z = new Float64Array(F.length), u = new Float64Array(F.length);
  for (let it = 0; it < 7; it++) {
    Z(w, z); const h = new Float64Array(F.length), r = new Float64Array(m), D = Float64Array.from(lam); for (let j = 0; j < m; j++) r[j] = -lam[j] * w[j];
    F.forEach((v, i) => { const q = 1 / (1 + Math.exp(-z[i])), g = L[i].g; h[i] = q * (1 - q) * g; for (const [j, y] of v) { r[j] += (1 - q) * g * y; D[j] += h[i] * y * y; } });
    const s = new Float64Array(m), d = r.map((y, j) => y / D[j]); let rz = r.reduce((a, y, j) => a + y * d[j], 0); const r0 = rz;
    for (let c = 0; c < 200 && rz > r0 * 1e-10; c++) { Z(d, u); const A = new Float64Array(m); for (let j = 0; j < m; j++) A[j] = lam[j] * d[j]; F.forEach((v, i) => { const y = h[i] * u[i]; for (const [j, x] of v) A[j] += y * x; }); const al = rz / d.reduce((a, y, j) => a + y * A[j], 0); let nz = 0; for (let j = 0; j < m; j++) { s[j] += al * d[j]; r[j] -= al * A[j]; nz += r[j] * r[j] / D[j]; } const be = nz / rz; for (let j = 0; j < m; j++) d[j] = r[j] / D[j] + be * d[j]; rz = nz; }
    for (let j = 0; j < m; j++) w[j] += s[j];
  }
  return { get: (k) => { const i = ix.get(k); return i === undefined ? 0 : w[i]; }, keys: ix };
}
const score = (M, x) => { let z = 0; for (const k in x.b) z += x.b[k] * M.get(k); for (const k in x.e) z += x.e[k] * M.get(k); return z; };
if (process.argv.includes('--test')) {
  const sd = +process.argv[process.argv.indexOf('--test') + 1] || 11, hs = (s) => { let h = sd; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return ((h ^ (h >>> 15)) >>> 0) % 5; }; R.forEach((x) => { x.fo = hs(x.k); });
  const res = { old: [], new: [] }; for (let f = 0; f < 5; f++) { const tr = R.filter((x) => x.fo !== f), M = { old: learn(tr, 0), new: learn(tr, 1) }; R.filter((x) => x.fo === f).forEach((x) => { let W = 0, L = 0; tr.forEach((y) => { const p = OVW[ovN(x.w, y.w)] * OVW[ovN(x.l, y.l)], q = OVW[ovN(x.w, y.l)] * OVW[ovN(x.l, y.w)]; W += p * y.g; L += q * y.g; }); for (const k in M) res[k].push([x, Math.min(0.97, Math.max(0.03, (W + 3 / (1 + Math.exp(-score(M[k], x)))) / (W + L + 3)))]); }); }
  const N = R.reduce((a, x) => a + x.n, 0); for (const k in res) { let a = 0, l = 0; const bin = {}; res[k].forEach(([x, p]) => { a += p > 0.5 ? x.n : 0; l -= x.n * Math.log(p); const c = Math.min(9, Math.floor(Math.max(p, 1 - p) * 10)), o = bin[c] = bin[c] || [0, 0]; o[p > 0.5 ? 0 : 1] += x.n; }); console.log(sd, k === 'old' ? '전' : '새', (100 * a / N).toFixed(1) + '%', (l / N).toFixed(4), Object.entries(bin).map(([c, o]) => c + '0%대 → ' + Math.round(100 * o[0] / (o[0] + o[1])) + '%(' + (o[0] + o[1]) + ')').join(' ')); }
  const D = res.new.map(([x, p], i) => [x.n, Math.log(p / res.old[i][1])]), m = D.reduce((a, d) => a + d[0] * d[1], 0) / N, v = D.reduce((a, d) => a + d[0] * (d[1] - m) ** 2, 0) / N; console.log('  차이 t =', (m / Math.sqrt(v / D.length)).toFixed(1)); process.exit();
}
const M = learn(R, 1), W = new Map(); for (const k of M.keys.keys()) if (/^[vcqx]:/.test(k)) { const y = Math.round(M.get(k) * 100); if (y) W.set(k, y); }
const e = cup.map((r) => { const x = R.find((y) => y.r === r); return x ? Object.keys(x.e).reduce((a, k) => a + Math.round(x.e[k] * (W.get(k) || 0)), 0) : 0; }).join(' '), x = [...W].map(([k, y]) => k + '=' + y).join(' ');
const P = {}; R.forEach((x) => { const s = flip(x.r) ? 1 : 0, V = s ? vsPlan(x.r.l, x.r.w) : vsPlan(x.r.w, x.r.l); if (V) V.K.forEach((q) => { if (q.k !== 'N' && q.k !== 'P') return; const y = vsSee(V, q), o = P[q.k + '-' + y.h + (y.b ? '!' : '')] = P[q.k + '-' + y.h + (y.b ? '!' : '')] || [0, 0]; o[q.s === s ? 0 : 1] += x.n; }); }); const p = Object.entries(P).map(([k, o]) => k + '=' + o.join('.')).join(' ');
const f = path.join(__dirname, '..', '..', 'js', 'arena-cup.js'); let s = fs.readFileSync(f, 'utf8').replace(/, x: '[^']*', e: '[^']*', p: '[^']*'/, ''); s = s.replace(/' \};?\s*$/, "', x: '" + x + "', e: '" + e + "', p: '" + p + "' };\n"); fs.writeFileSync(f, s); console.log('점수', W.size + '개', (x.length / 1024).toFixed(1) + 'KB', '기록', R.length + '판');
