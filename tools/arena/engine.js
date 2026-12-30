/* js/arena.js 를 화면 없이 불러와 계산 함수만 꺼냄(cup_burst.js · cup_gp.js 가 씀) */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..', '..', 'js'), rd = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const P = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : k === Symbol.iterator ? function* () {} : P()), apply: () => P(), construct: () => P(), set: () => true });
const G = globalThis, ls = {}; G.window = G; G.self = G; G.document = P(); G.localStorage = { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = v; }, removeItem: (k) => { delete ls[k]; } };
Object.defineProperty(G, 'navigator', { value: { userAgent: '', maxTouchPoints: 0 }, configurable: true }); G.location = { hash: '', search: '', protocol: 'http:', origin: '', pathname: '' };
G.matchMedia = () => ({ matches: false, addEventListener() {} }); G.addEventListener = () => {}; G.innerWidth = 1400; G.fetch = () => new Promise(() => {}); G.requestAnimationFrame = () => 0; G.MutationObserver = G.ResizeObserver = class { observe() {} };
['arena-data.js', 'arena-notes.js', 'arena-cup.js', 'arena-sim.js'].forEach((f) => (0, eval)(rd(f)));
const a = '  window.doroArena = {', s = rd('arena.js'); if (s.split(a).length !== 2) throw new Error('window.doroArena 를 찾지 못함');
(0, eval)(s.replace(a, '  window.__X = { E, canon, setKey, btEnd, bGap, vsPlan, vsSee, smOf, smC, smMix, shots, btK, mixF, gpRow, gpOf, gpKer, gpMat, gpSolve, gpMake, gpDeck, gpIx, vsModel, vsCalc, vsFlow, planMaj, planFor, majP, planP, gpSure, clampP, deckStats, cup, typeOf, rkOf, tgOf, nameOf, ovN, OVW, CUPW };\n' + a)); module.exports = G.__X;
