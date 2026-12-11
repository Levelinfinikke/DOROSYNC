// 시뮬레이터 전역 값(P)을 nikke-synergy 매치업 420건(조합당 40전, 챔피언 아레나 1분 30초)에 맞춤
//   node tools/arena/sim_calib.js [seeds]
global.window = {};
require('../../js/arena-data.js');
const S = require('../../js/arena-sim.js');
const A = window.DORO_ARENA_DATA, M = A.meta, N = {}; A.nikke.nikkes.forEach((n) => { N[n.id] = n; });
const seeds = +process.argv[2] || 3;
const OUT = { win: 1, even: 0.5, hard: 0.25, build: 0, never: 0 };
const team = (k) => M.teams[k].ids.map((i) => (i ? N[i] : null));
const pairs = Object.keys(M.results).map((k) => { const [a, b] = k.split('>'); return { a, b, y: OUT[M.results[k].r], dec: M.results[k].r === 'win' ? 1 : ['build', 'never', 'hard'].includes(M.results[k].r) ? 0 : null }; });
function score(P) {
  let ok = 0, n = 0, br = 0;
  for (const p of pairs) {
    const r = S.series(team(p.a), team(p.b), { n: seeds, duration: 90, P });
    const w = (r.attack + r.defend) / 2; br += (w - p.y) ** 2;
    if (p.dec !== null) { n++; if ((w >= 0.5) === (p.dec === 1)) ok++; }
  }
  return { acc: ok / n, n, brier: br / pairs.length };
}
const grid = [];
for (const hp of [6, 12, 24, 48]) for (const norm of [0.5, 1, 2]) for (const timeout of ['def', 'hp']) grid.push({ hp, norm, timeout });
const t0 = Date.now(); const res = [];
for (const P of grid) { const s = score(P); res.push([P, s]); console.log(JSON.stringify(P), 'acc %s brier %s', (100 * s.acc).toFixed(1), s.brier.toFixed(3), ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
res.sort((a, b) => b[1].acc - a[1].acc || a[1].brier - b[1].brier);
console.log('BEST', JSON.stringify(res[0]));
