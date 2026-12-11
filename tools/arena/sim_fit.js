// 시뮬레이터 전역 값을 좌표 하강으로 맞춤. 매치업을 무작위로 반씩 나눠 한쪽으로 맞추고 다른 쪽으로 검증.
//   node tools/arena/sim_fit.js [seeds] [rounds]  → 마지막 줄에 P(JSON)
global.window = {};
require('../../js/arena-data.js');
const S = require('../../js/arena-sim.js');
const A = window.DORO_ARENA_DATA, M = A.meta, N = {}; A.nikke.nikkes.forEach((n) => { N[n.id] = n; });
const seeds = +process.argv[2] || 2, rounds = +process.argv[3] || 2;
const OUT = { win: 1, even: 0.5, hard: 0.25, build: 0, never: 0 };
const team = (k) => M.teams[k].ids.map((i) => (i ? N[i] : null));
let rs = 7; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
const pairs = Object.keys(M.results).map((k) => { const [a, b] = k.split('>'); const r = M.results[k].r; return { a, b, y: OUT[r], dec: r === 'win' ? 1 : ['build', 'never', 'hard'].includes(r) ? 0 : null, fold: rnd() < 0.5 ? 0 : 1 }; });
function evalP(P, fold) {
  let ok = 0, n = 0, br = 0, m = 0;
  for (const p of pairs) {
    if (fold !== undefined && p.fold !== fold) continue;
    const r = S.series(team(p.a), team(p.b), { n: seeds, duration: 90, P });
    const w = (r.attack + r.defend) / 2; br += (w - p.y) ** 2; m++;
    if (p.dec !== null) { n++; if ((w >= 0.5) === (p.dec === 1)) ok++; }
  }
  return { acc: ok / n, brier: br / m, obj: ok / n - 0.5 * br / m };
}
const deep = (o) => JSON.parse(JSON.stringify(o));
let P = { hp: 24, norm: 2, burst: 0.75, fb: 2, def: 0.1, self: 1, ptaunt: 1, pdr: 1, w: { AR: 1, SMG: 1.5, MG: 1.5, SG: 1, RL: 1, SR: 1 }, cls: { 1: { atk: 1.12, hp: 1 }, 2: { atk: 0.85, hp: 1 }, 3: { atk: 0.95, hp: 1.12 } } };
const knobs = [
  ['hp', [12, 18, 24, 36, 48]], ['norm', [1, 1.5, 2, 3, 4]], ['burst', [0.5, 0.75, 1, 1.5, 2]], ['fb', [1, 1.25, 1.5, 2, 2.5]], ['def', [0, 0.1, 0.3]], ['self', [0, 0.25, 0.5, 1]], ['ptaunt', [0, 0.5, 1, 1.5]], ['pdr', [0, 0.5, 1, 2]],
  ...['AR', 'SMG', 'MG', 'SG', 'RL', 'SR'].map((w) => ['w.' + w, [0.5, 0.75, 1, 1.5, 2]]),
  ...[1, 2, 3].map((c) => ['cls.' + c + '.atk', [0.7, 0.85, 1, 1.15, 1.3]]), ...[1, 2, 3].map((c) => ['cls.' + c + '.hp', [0.8, 1, 1.2, 1.4, 1.7]]),
];
const set = (o, path, v) => { const k = path.split('.'); let x = o; for (let i = 0; i < k.length - 1; i++) x = x[k[i]]; x[k[k.length - 1]] = v; };
let best = evalP(P, 0); console.log('start train', JSON.stringify(best));
const t0 = Date.now();
for (let r = 0; r < rounds; r++) for (const [path, vals] of knobs) {
  for (const v of vals) { const Q = deep(P); set(Q, path, v); const s = evalP(Q, 0); if (s.obj > best.obj + 1e-9) { best = s; P = Q; } }
  console.log('round', r, path, 'train acc', (100 * best.acc).toFixed(1), 'brier', best.brier.toFixed(3), ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
const test = evalP(P, 1), all = evalP(P);
console.log('TRAIN acc %s | TEST acc %s brier %s | ALL acc %s', (100 * best.acc).toFixed(1), (100 * test.acc).toFixed(1), test.brier.toFixed(3), (100 * all.acc).toFixed(1));
console.log(JSON.stringify(P));
