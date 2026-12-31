/* 챔피언 아레나 기록마다 두 덱의 3버스트 시간 차(진 덱 − 이긴 덱, 프레임)를 미리 계산해 js/arena-cup.js 의 b 에 넣음.
   사이트에서 직접 계산하면 휴대전화에서 몇 초가 걸림. arena-cup.js·arena-data.js·버스트 계산(burstTime)이 바뀌면 다시 돌릴 것: node tools/arena/cup_burst.js [--check] */
const fs = require('fs'), path = require('path'), R0 = path.join(__dirname, '..', '..', 'js'), rd = (f) => fs.readFileSync(path.join(R0, f), 'utf8'); global.window = {};
eval(rd('arena-cup.js')); eval(rd('arena-data.js')); const C = window.DORO_ARENA_CUP, N = window.DORO_ARENA_DATA.nikke.nikkes, src = rd('arena.js').split(/\r?\n/);
const byId = new Map(), by = {}; N.forEach((n) => { if (!byId.has(n.id)) byId.set(n.id, n); const k = n.bl ? String(n.bl) : n.id; if (!by[k] || n.tr) by[k] = n; }); const E = { get: (x) => byId.get(x) || null };
const a = src.findIndex((l) => /const TMAX = 900/.test(l)), b = src.findIndex((l, i) => i > a && /이유\(태그\)/.test(l)), burstTime = eval('(()=>{const BDZ = { p: 0, q: 0 }, bdK = () => "", bdOf = () => BDZ, isCh = () => false, chF = () => 0;' + src.slice(a, b).join('\n') + '\nreturn burstTime})()');
const D = C.d.split(' ').map((x) => x.match(/.{4}/g).map((c) => by[c].id)), end = (d, foe, df) => { const x = burstTime(d, foe, df); return !x ? null : x.cast.length ? x.cast[x.cast.length - 1].f : x.full + 88; };
const out = C.r.split(' ').map((x) => { const m = /^(\d+)\.(\d+)([wl])/.exec(x), w = D[+m[1]], l = D[+m[2]], p = end(w, l, m[3] === 'l'), q = end(l, w, m[3] === 'w'); return p === null || q === null ? '-' : String(q - p); }).join(' ');
if (process.argv.includes('--check')) { console.log(C.b === out ? '맞음' : '다름: 다시 만들어야 합니다'); process.exit(C.b === out ? 0 : 1); }
let s = rd('arena-cup.js'); s = /, b: '[^']*'/.test(s) ? s.replace(/, b: '[^']*'/, ", b: '" + out + "'") : s.replace(/' \};?\s*$/, "', b: '" + out + "' };\n"); fs.writeFileSync(path.join(R0, 'arena-cup.js'), s);
console.log(out.split(' ').length + '판, 계산 안 되는 판 ' + out.split(' ').filter((x) => x === '-').length);
