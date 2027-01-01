/* 아레나 전투 시뮬레이션: 두 덱의 공격·스킬·버스트를 1프레임(1초 60프레임)마다 계산함. js/arena.js 가 쓰는 함수만 받아 씀(화면과 무관)
   · 발사 간격·충전·과녁 = arena.js 의 shots, 첫 버스트 = burstTime, 스킬 = arena-data.js 의 fx·pas(공격·강화)와 tg(보호·방해)
   · 능력치는 알 수 없으므로 클래스마다의 기본 비율만 씀(공격력 화력형 6 : 지원형 5 : 방어형 4, 체력 13.5 : 15 : 16.5). 육성 차이는 P.g(편마다 공격·체력 배수)로 흔들어 봄
   P.rec = 1 이면 전투 재생용 기록도 돌려줌: rec = [[프레임, 두 덱의 [게이지 0~1 또는 풀버스트 남은 비율 -1~0], 니케마다 [체력, 보호막, 상태 글자]], …], hit = [[프레임, 편, 쏜 자리, 맞은 자리, 큰 공격 1], …]
   run(A, B, P) → { win 0·1, f 끝난 프레임, L 일어난 일, dead 쓰러진 프레임(편마다 5명), left 남은 체력 비율 } */
window.DORO_ARENA_SIM = function (X) {
  /* 니케마다의 강함 보정(실제 기록과 견주어 맞춘 값을 0.6제곱으로 줄여 씀, tools/arena/sim_fit.js). 육성을 많이 하는 니케일수록 1보다 큼 */
  const PO = '1010=0.99 1012=1.2 1019=1.1 1020=0.83 1021=1.2 1022=1.04 1024=0.95 3004=0.83 3005=0.87 5002=1.2 5005=0.98 5007=1.2 5008=1.2 5009=1.01 5016=1.09 5024=0.85 5027=0.97 5039=1.05 5040=0.83 5041=0.83 5043=0.83 5045=0.94 5046=1.1 5049=0.98 5051=0.93 5054=1.2 5055=0.98 5056=1.02 5065=1.17 5066=1.2 5068=1.2 5074=0.83 5077=1.07 5079=0.83 5081=0.92 5085=0.93 5088=0.98 5089=0.92 5094=0.95 5097=1.2 5099=0.96 5101=0.83 5105=0.83 5109=1.09 5111=0.9 5113=0.89 5124=0.91 5126=1.13 5127=1.07 5129=1.16 5130=0.92 5131=0.83 5132=0.97 5134=0.83 5137=0.83 5138=1.16 5140=0.97 5145=0.87 5147=1.04 5148=1.11 5149=1.1 5151=0.95 5152=1.02 5155=0.9 5156=0.83 5158=0.83 5160=0.87 5161=1.12 5162=0.83 5165=0.95 5167=1.08 5169=1.2 5170=0.83 5173=0.93 5175=0.98 5177=1.2 5178=0.87 5179=0.87 5181=0.91 5182=1.04 5183=1.04 5185=1.04 5186=1.03 5187=0.85 522=0.98';
  const Y = Object.assign({ po: {}, k: 0.608, burst: 1.516, heal: 0.449, hpD: 1.667, hpS: 1.063, atkD: 1.02, atkS: 1.035, fb: 1.478, SG: 0.494, MG: 0.8, SR: 1.016, RL: 1.667, cover: 0.162, up: 1.291, am: 2.85, spl: 0.99, el: 1.629, df: 1.329, AR: 1.257, SMG: 1.596 }, X.tune); /* el = 우월코드(작열→풍압→철갑→전격→수냉→작열)를 때릴 때. 기본 10%에 큐브·옵션을 더한 값으로, 가린 판 0.5374 → 0.5367 · 0.5355 → 0.5347, 다음 시즌 0.5485 → 0.5477, 처음 보는 니케 71.5% → 72.5%(5161) */
  if (!X.tune || !X.tune.po) PO.split(' ').forEach((x) => { const [k, v] = x.split('='); Y.po['c' + k] = +v; });
  const { E, canon, shots, first, tgOf } = X, CL = { 1: [600, 13500, 80], 2: [400, 16500, 120], 3: [500, 15000, 100] }, /* 클래스·무기마다의 방어력(공식 도감) */ DF = { 1: { AR: 90, SMG: 78, SG: 86, MG: 75, SR: 76, RL: 88 }, 2: { AR: 110, SMG: 95, SG: 106, MG: 92, SR: 92, RL: 107 }, 3: { AR: 100, SMG: 86, SG: 96, MG: 84, SR: 84, RL: 98 } }, S = (s) => Math.round(s * 60);
  /* 한 발의 대미지(공격력 %) · 탄 수 · 장전 프레임 */
  const WP = { AR: [13.65, 60, 60], SMG: [8.73, 120, 90], SG: [201.5, 9, 90], MG: [5.57, 300, 150], SR: [172.6, 6, 120], RL: [153.3, 6, 120] }, FULL = { SR: 1, RL: 1 };
  /* 니케마다의 무기: 한 발의 대미지(차지 무기는 풀차지까지 곱한 값)/탄 수/장전 프레임/(한 번 충전에 여러 번 맞으면 한 번의 몫). 무기군과 같으면 뺌. 공식 도감(blablalink ShiftyPad) 2027-01-01 */
  const WN = {}; '5191=10.1/120/60 012=162.5/6/40 015=259.2/5/120 080=153.2/6/30 094=44.9/8/120/1 100=157.8/6/140 101=214.3/9/30 111=162.5/6/40 112=220.4/9/34 131=231.6/9/40 140=231.6/9/40 192=14.2/60/60 221=157.4/6/138 232=80.1/6/150 240=141.0/6/36 242=14.3/60/78 262=28.8/36/120/0.167 271=204.6/9/14 272=177.7/6/140 280=5.1/300/100 281=14.7/60/90 282=167.5/6/100 290=15.1/60/100 307=231.6/9/40 310=14.7/60/90 313=182.1/9/120 314=231.6/9/40 380=8.4/120/78 390=100.8/9/90 400=231.4/9/160 412=171.5/6/50 450=204.8/9/90 471=24.7/42/120/0.143 511=64.2/24/120/1 513=10.1/120/60 581=160.1/6/150 583=222.8/9/140 834=14.7/60/90 181=231.6/9/40 011=224.5/9/36 062=11.7/120/120 811=169.1/6/90 514=17.9/60/60 308=14.7/60/90 230=177.2/6/138 291=214.3/9/120 231=210.7/9/112 301=214.3/9/120 830=18.8/20/60 110=8.7/120/100 041=8.7/120/108 402=8.7/120/100 071=8.7/120/120 841=71.1/9/60 161=15.1/60/100 580=15.8/60/120 220=14.7/60/90 092=177.7/6/140 802=177.2/6/138 403=8.7/120/60 190=10.3/120/166 530=175.2/6/130 171=170.6/6/112 172=168.4/6/104 020=164.9/6/90 142=164.9/6/90 132=164.9/6/90 070=14.3/60/78 150=14.1/60/72 300=14.0/60/70 195=10.1/120/60 331=8.1/120/60 860=10.1/120/60 551=10.1/120/60 113=10.1/120/60 241=10.1/120/60 852=8.1/120/60 032=10.8/120/86 833=8.1/120/60 212=8.1/120/60 392=9.2/120/110 836=8.1/120/60 022=8.1/120/60 306=9.4/120/120 260=7.7/300/138 872=8.7/120/60 432=5.5/300/140 835=5.5/300/140 072=5.4/300/130 194=5.9/300/180 303=8.7/300/160 034=8.7/300/150'.split(' ').forEach((x) => { const [k, v] = x.split('='); WN['c' + k] = v.split('/').map(Number); }); const wpOf = (n) => WN[n.id.replace('treasure', '')] || WP[n.w] || WP.AR;
  const FL = 7; /* 1 치명타 공식 · 2 우월 코드 증가 · 4 장탄과 장전. 시험할 때 하나씩 끔 */
  const num = (d, re) => { const m = re.exec(d); return m ? +m[1] : 0; };
  /* 태그 문장 → 발동 조건과 대상과 효과 */
  const HEADS = [[/^버스트(?: 사용 때)?:/, () => ({ on: 'cast' })], [/^버스트 (\d)단계:/, (m) => ({ on: 'stage', n: +m[1] })], [/^전투 시작·버스트마다:/, () => ({ on: 'start', cast: 1 })], [/^전투 시작:/, () => ({ on: 'start' })], [/^풀버스트 시작:/, () => ({ on: 'fb' })], [/^풀차지 유지:/, () => ({ on: 'fcn', n: 2, once: 1 })], [/^풀차지:/, () => ({ on: 'fc' })], [/^(\d+)발마다:/, (m) => ({ on: 'hits', n: +m[1] })], [/^마지막 탄:/, () => ({ on: 'last' })], [/^(\d+)번 맞으면:/, (m) => ({ on: 'hitn', n: +m[1] })], [/^맞을 때 ([\d.]+)%:/, (m) => ({ on: 'hitp', p: m[1] / 100 })], [/^맞을 때:/, () => ({ on: 'hitn', n: 1 })], [/^체력 ([\d.]+)% 이하:/, (m) => ({ on: 'lowhp', hp: m[1] / 100 })], [/^([\d.]+)초마다:/, (m) => ({ on: 'every', n: +m[1] })], [/^아군이 쓰러지면:/, () => ({ on: 'ally' })], [/^회복받을 때:/, () => null], [/^중첩이 다 차면:/, () => null], [/^아군이 \d+발 쓸 때마다:/, () => null], [/^망상 상태일 때:|^방열 상태일 때:/, () => null]];
  function tagAct(k, d) {
    let tr = { on: 'start' }, b = d; const h = HEADS.find((x) => x[0].test(d)); if (h) { tr = h[1](h[0].exec(d)); if (!tr) return null; b = d.replace(h[0], '').trim(); } else if (k === 'heal' || k === 'shield') tr = { on: 'every', n: 10 };
    const v = num(b, /([\d.]+)%/), s = num(b.replace(/\([^)]*\)/g, ''), /([\d.]+)초/) || 0, lim = num(b, /전투 중 (\d+)번/) || (tr.once ? 1 : tr.on === 'lowhp' ? 1 : 0), cd = num(b, /\((\d+)초에 한 번\)/), n = num(b, /(\d+)기/), x = +(/×(\d+)번/.exec(b) || [])[1] || 1;
    const A = { tr, lim, cd, to: 'ally', sel: 'all', eff: [] }, e = (y) => { A.eff.push(Object.assign({ s }, y)); return A; };
    if (/자신|최대 체력 [\d.]+% (?:디코이|보호막)/.test(b) && !/아군/.test(b) && !(k === 'shield' && !/자신/.test(b))) { A.to = 'self'; } else if (/방어형 아군/.test(b)) A.cls = 2; else if (/화력형/.test(b)) A.cls = 1; else if (/지원형/.test(b)) A.cls = 3;
    if (k === 'stun' && tr.on === 'hits') A.cd = 10;
    if (n && A.to === 'ally') { A.sel = 'pick'; A.n = n; A.by = /공격력/.test(b) ? 'atk' : /방어력/.test(b) ? 'def' : /체력 낮은/.test(b) ? 'lowhp' : 'first'; } if (/전격 코드 소총/.test(b)) { A.el = 4; A.w = 'AR'; } else if (/작열 코드 아군/.test(b)) A.el = 1;
    const foe = () => { A.to = 'enemy'; A.sel = /적 전체/.test(b) ? 'all' : /맞은 적/.test(b) ? 'hit' : /무작위/.test(b) ? 'random' : /범위 안/.test(b) ? 'front' : n && /공격력/.test(b) ? 'pick' : n && /체력/.test(b) ? 'pick' : n && /방어력/.test(b) ? 'pick' : 'front'; A.by = /공격력/.test(b) ? 'atk' : /방어력/.test(b) ? 'def' : 'hp'; A.n = /범위 안/.test(b) ? 3 : n || 1; if (/화력형 적/.test(b)) { A.sel = 'pick'; A.by = 'atk'; A.cls = 1; } };
    switch (k) {
      case 'slash': case 'snipe': foe(); if (/지정한/.test(b)) { A.sel = 'pick'; A.by = 'atk'; } return e({ k: 'dmg', v, big: k, ig: /방어 무시/.test(b) });
      case 'stun': foe(); if (/자신 체력/.test(b)) A.need = 0.3; return e({ k: 'stun', s: s || 1 });
      case 'taunt': foe(); return e({ k: 'taunt', s: s || 5 });
      case 'purge': foe(); A.lim = 1; return e({ k: 'dispel', v: 5 });
      case 'noheal': foe(); return null;
      case 'hp': return e({ k: 'hpup', v, s: s || 999 });
      case 'dr': return / 코드 /.test(b) ? null : e({ k: 'dr', v, s: s || 5 });
      case 'elec': case 'wind': return e({ k: 'dr', v, s: s || 5, el: k === 'elec' ? 4 : 2 });
      case 'heal': return /준 대미지/.test(b) ? e({ k: 'lifesteal', v, s: s || 10 }) : x > 1 ? e({ k: 'hot', v, s: x }) : e({ k: 'heal', v });
      case 'shield': return e({ k: 'shield', v, s: s || 999 });
      case 'hide': A.to = 'self'; return e({ k: 'stealth', s: s || 5 });
      case 'inv': return e({ k: 'inv', s: s || 3 });
      case 'undy': return e({ k: 'undy', s: s || 9 });
      case 'share': return /체력 낮은/.test(b) ? null : e({ k: 'share', s: s || 10 });
      case 'rev': A.to = 'ally'; A.sel = 'revive'; A.n = n || 5; A.cls = 0; if (/^아군이 쓰러지면/.test(d)) A.lim = 1; /* 마나: 전투당 한 번 */ return e({ k: 'revive', v });
      case 'decoy': return /엄폐물/.test(b) ? e({ k: 'cover', v: 60, s: 10 }) : e({ k: 'decoy', v });
      case 'clean': return /막기/.test(b) ? e({ k: 'imm', s: s || 5 }) : e({ k: 'cleanse' });
      default: return null;
    }
  }
  /* 스킬 원문(공개 도감)대로 다시 적은 니케. 있으면 arena-data.js 의 fx·pas 대신 씀(보호·방해는 tg 그대로, 앞의 -이름 은 tg 에서 뺄 것, + 는 fx·pas 도 함께 씀)
     때:대상:효과/초^중첩 · 때 = cast 버스트, stageN 버스트 단계, fc 풀차지, fcnN 풀차지 N번, hitsN 공격 N번, hitnN 맞기 N번, hitpN 맞을 확률, everyN N초, fbinN 풀버스트 동안 N초, @N 은 N프레임 뒤, ?조건(b1 = 다른 1버스트, sN = N단계에서 씀, c095 = 그 니케가 함께, bf = nv 로 무기가 바뀐 10초 동안, st = 맞은 적이 기절, ! 는 반대) · ammoN 아군이 쏜 탄 N발마다 · lowhpX 체력 X 이하, healed 회복받을 때, broke 보호막이 깨질 때, lethal 쓰러질 공격을 맞을 때, fbon 풀버스트 동안 쏠 때마다 · !N 전투 중 N번, ~N N초에 한 번
     대상 = s 자신, a 아군 전체, acN 클래스, aeN 속성(w = 소총만), aA2·aL2 공격력·체력 순(+ = 자신도), nb 양옆, b3 버스트 3단계 쓴 니케, e* 적 전체, e1·e3 앞, eh 맞은 적, eA1·eH1 공격력·체력 높은 적, er2 무작위, e~5 무작위로 5번
     효과 = dmg(i = 방어 무시, ! = 큰 공격) atk · atkc(쓴 니케의 공격력 기준) · atkhp(최대 체력의 %만큼 공격력) def dmgup ig(방어 무시 대미지) chg(차지 대미지) exp(폭발 대미지) aoe(적 전체 버스트) one(적 1기 버스트) wide(폭발 범위) nv(평타 한 발의 %, 크리티컬 기댓값 포함) gun(무기 변경: 값x횟수x간격) hpm(쓴 니케 기준 최대 체력만) spd(공격 속도) hpcut(자기 체력 깎기) ko(자신 기절) stunN^1(적마다 한 번) */
  const FIX = {
    c018: 'cast:s:dmgup155.2/10+wide2/10;fb:s:atk115/10',
    c103: '-slash -snipe|start:s:atkhp4.05;stage3:s:dmgup52.14/10;cast:s:atk63.36/10;cast:e*:dmg2953.84!;cast:e1:dmg467',
    c183: 'fcn6:s:hpup6.34/15^10;fc:e1:dmg547.62;stage1:ae4:atkc20.9/10;fb:ae4:atkc20.9/10;cast:s:atkhp10/0.05;cast:e1:dmg1372.8!;cast:s:atkhp3.2/10',
    c511: 'stage3:s:atkhp2.71/10;fc:eh:dmg136.6;every3:s:hpup1.6^12;cast:e~10:dmg1365.92',
    c471: 'start:s:def120;fc:e*:dmg41.9+amp4.2/4;fc:e~5:dmg105.59;fc:s:atk46.84/5;stage3:s:atk73.92/10;cast:s:dmgup84.48/10;cast@192:e*:dmg41.9;cast@192:e~15:dmg196!;cast@192:e1:dmg537',
    c232: 'fc:eh:atk-13.25/5;cast:a:def133.48/10',
    c111: 'start:aA2+:def8.27/120;hitn10:eH1:amp9.09/10+atk-9.09/10;cast:a:one38.91/15+def14.69/10',
    c223: '-slash|every3:a:atkc30.16/5+heal5;every6!1:s:atk15.2;every30!1:s:dmgup20.27;cast:a:dmgup35.45/15;cast:e*:dmg645.33!;cast:e1:gun688x5x108;cast:e*:gun150x5x108',
    c017: 'start?!b1:s:atk40.01;fc:eh:dmg120.13;fc?b1:a:heal1.26;fb?!b1:a:atkc35.01/10;fb:a:exp92.03/10+dmgup34/10;cast:s:def55/10+wide1/10;cast?!b1:s:dmgup35.2/10;cast:er1:gun40.01x40x15;cast:s:spd39/10',
    c094: '-slash|start:s:chg44;fc:eh:dmg266.6i;cast:s:wide1/10+ig60/10;cast:e*:dmg492.3i!',
    c095: 'start:a:chg41.81+dmgup2;start:s:atk42.24;start?c093:a:ig30.97+exp5.11;cast@20:e*:dmg317i;cast@20:e*:amp27.87/10',
    c093: '-taunt|start:e*:amp3.9/10;start:a:hot2.32/10;every10?c095:a:hot2.32/10;every10?c095:e*:amp3.9/10;start?c095:a:ig30.97+exp5.41;start?!c095:e*:taunt1/999;cast:a:atkc40.07/10',
    c411: 'every1:nb:heal1;start:a:ig30.97/5;stage2:a:ig30.97/5;cast:a:heal10.45+ig42.39/10',
    c012: 'hitn40:s:def120/10;cast:aA2+:def80/5;cast:e3:dmg156.73+def-32/5',
    c222: '-slash|hits10:s:atk23.15/5^5;hits10:s:hpcut4.01;hitp0.3:e1:dmg138.24;cast:e*:dmg849.15!',
    c262: '-slash|fb:s:atk160/3;fc:eh:dmg202.5;cast:s:dmgup50/10;cast:e*:dmg925!',
    c350: 'hits60:eh:def-95/3;start:aA2+:crit23.56/30;cast:aA2+:crit12.6/7;cast:e1:dot226/7',
    c840: 'fb:b3:atkc60/10+ig50/10;cast:s:atk40/10+ig42/10;fbin1:e3:dmg315i',
    c162: 'start@60:e~10:dmg50.06;start@60:e*:dot50/38;stage3:s:dmgup20/10;cast:e*:dot150/10',
    c470: '-taunt|start:s:chg100;cast?s1:a:atkc77.55/10+def50.68/10;cast?s2:e*:taunt1/10;cast?s2:s:lifesteal23.04/10;cast?s3:s:atk71.42/10;cast?s3:e3:gun129x20x30',
    c821: 'start:s:dmgup59+chg12;cast:s:wide1/10+dmgup53/10',
    c582: '-shield -dr|start:s:shieldn30.15/999+atk93.39;hits1:s:shieldn30.15/999;start:s:drE70.4/999;start:a:drE70.4/5;cast:s:hpup20.26/10+inv1/10;cast:a:atkc80.36/10;broke:s:ko1',
    c282: 'hits3:a:def8.15/15^10;cast:a:atkc23.76/10',
    c281: '-hp|+start:s:deflost3.51;cast:a:def14.85/10+atkc42.57/10;lowhp0.2!3~3:s:hpup70/3;cast:s:lifesteal36.14/10;cast:e1:gun47.18x20x30',
    c080: 'every9:a:shield7/5;cast:e*:dmg145.46+def-14.54/10',
    c412: '-inv|start:ae4w1:inv1/2;cast:ae4w1:dmgup94.15/10;cast:a:dmgup20.9/10+aoe64.46/5;fbend:a:hot4.06/5;fc:aL2:heal2.03',
    c381: 'fbend:ac1:hot1.53/10;cast:ac3:atk43.08/10',
    c270: 'cast:e*:amp39.26/10;fbend:a:hot3.68/5',
    c472: '-snipe|start:s:nv56;hits1:eh:dmg109;hits1?bf:eh:dmg109;cast:s:dmgup116/10+atk120/10+nv225/10+wide1/10;cast:e1:dmg3000!',
    c513: '-stun|+ammo500:e~10:dmg85;hits50:eh:stun3^1',
    c473: 'fb:s:dmgup27.45/10+atk29.17/10;fb:x472:dmgup27.45/10+atkc29.17/10;fc:e1:dmg220.7;cast:a:atkc34.84/10',
    c280: '+ally:s:atk22.61/30^10',
    c019: '-slash|every4:e~7:dmg125.51;every4:e*:amp5.05/60;cast:s:atk78.4/10+dmgup78.14/10;cast:e*:dmg1346.4!+amp5.05/60;cast:e*:gun14.06x150x4',
    c240: '-taunt|+fbon:eh:taunt1/5;fc:s:hpup3.04/2^5',
    c5191: 'start:s:atk30+hpup30;cast:a:atkc80/10+dmgup50/15;cast:s:dmgup40/10;cast:er1:gun243x50x12',
    c140: 'start:s:dmgup19.98;fb:s:crit13.02/10+atk25.01/10;cast:s:spd66/15+atk20/15',
    c170: 'fb:a:atk23.61/10+dmgup20.16/10;last:eh:dmg256.17+amp10.01/10;fbin4:e1:dmg256.17+amp10.01/10;cast:e*:dmg1407.64!+atk-5.02/10;cast@240:e1:dmg1687;cast@480:e1:dmg1687',
    c380: '-dr|+healed:s:dr14.14/5;healed:s:dr8.43/5^5',
    c800: '-undy|+lethal!1:s:undy1/7',
    c015: 'last:eA2:dmg382.42;fb:ae4:atkc55.31/10;cast:eA2:gun382.42x8x70',
    c104: '+fbend:a:hpm10.5^4;start:s:atkhp6.23;cast:s:dmgup27.5/25',
    c314: 'start:s:crit33;fbon:e1:dmg137.06;cast:e*:dmg628.7!;cast:s:atk65.25/15;fbon:s:dmgup10.51/2;fbon:aA1:dmgup10.51/2',
    c016: '+fb?b1:s:atk95.04/10;hits120:e1:dmg398',
    c312: '+hits180:s:hpup13/10^5'
  }, ONN = /^([a-z]+)([\d.]*)(?:@(\d+))?(?:!(\d+))?(?:~([\d.]+))?(?:\?(!?)(\w+))?$/;
  /* 우월 코드 대미지 증가(elem)·어느 코드에 우월 적용(els)·장전 속도(rld)·최대 장탄(mag %, magn 발). 공식 도감·레츠도로의 원문 */
  const EXT = { c412: 'cast:ae4w1:rld50.82/10;cast:ae4w:magn20/10', c183: 'cast:ae4:elem40.9/10;cast:s:elem31.68/10', c821: 'fb:s:magn3/10', c170: 'fb:a:rld51.16/10+mag-50.66/10;cast:s:elem130/10', c101: 'cast:s:mag72.18/10', c015: 'fb:ae4:rld49.28/10;cast:s:mag-73.92/10+rld27.72/10+elem42.24/10', c271: 'fb:a:magn5/10', c140: 'fb:s:mag83.8/15+elem40.02/15;cast:s:elem60.01/15;start:s:els1', c800: 'hitn20:a:rld36.96/10', c016: 'start:s:els4', c330: 'fb:a:rld44.35/15', c870: 'start:s:elem13.59;cast:s:elem25.56', c225: 'fb:s:mag60/10', c355: 'fbend:a:rld40.04/15', c261: 'cast:s:magn6/15', c522: 'start:s:elem10', c5191: 'start:s:els2' };
  function fixOf(str) {
    return str.split(';').map((x) => {
      const [o, t, e] = x.split(':'), m = ONN.exec(o), n = +m[2] || 0, tr = { on: m[1], n: n || 1 }, A = { tr, lim: +m[4] || 0, cd: +m[5] || 0, dly: +m[3] || 0, if: m[7] || '', ifn: !!m[6], to: 'ally', sel: 'all', eff: [] }; if (m[1] === 'hitp') tr.p = n; if (m[1] === 'lowhp') tr.hp = n; let q;
      if (t === 's') A.to = 'self'; else if (t[0] === 'x') A.id = 'c' + t.slice(1); else if (t === 'nb') A.sel = 'nb'; else if (t === 'b3') A.sel = 'b3'; else if ((q = /^ac(\d)$/.exec(t))) A.cls = +q[1]; else if ((q = /^ae(\d)(w?)(\d?)$/.exec(t))) { A.el = +q[1]; if (q[2]) A.w = 'AR'; if (q[3]) { A.sel = 'pick'; A.n = +q[3]; A.by = 'first'; } } else if ((q = /^a([AL])(\d)(\+?)$/.exec(t))) { A.sel = 'pick'; A.n = +q[2]; A.by = q[1] === 'A' ? 'atk' : 'lowhp'; A.me = !!q[3]; }
      else if (t[0] === 'e') { A.to = 'enemy'; if (t === 'e*') A.sel = 'all'; else if (t === 'eh') A.sel = 'hit'; else if ((q = /^e~(\d+)$/.exec(t))) { A.sel = 'spread'; A.n = +q[1]; } else if ((q = /^er(\d)$/.exec(t))) { A.sel = 'random'; A.n = +q[1]; } else if ((q = /^e([AH])(\d)$/.exec(t))) { A.sel = 'pick'; A.n = +q[2]; A.by = q[1] === 'A' ? 'atk' : 'hp'; } else { A.sel = 'front'; A.n = +t.slice(1); } }
      A.eff = e.split('+').map((y) => { const z = /^([a-zA-Z]+)(-?[\d.]+)(?:x(\d+)x(\d+))?(i?)(!?)(?:\/([\d.]+))?(?:\^(\d+))?$/.exec(y); if (!z) throw new Error('스킬 글자 오류 ' + x); const r = { k: z[1], v: +z[2], s: +z[7] || 999 }; if (z[1] === 'hot' || z[1] === 'dot') r.s = +z[7] || 5; if (z[3]) { r.n = +z[3]; r.g = +z[4]; } if (z[5]) r.ig = true; if (z[6]) r.big = A.sel === 'all' ? 'slash' : 'snipe'; if (z[8]) r.st = +z[8]; if (r.k === 'hpm') { r.k = 'hpup'; r.mo = r.cb = 1; } if (r.k === 'stun') r.s = r.v; if (r.k === 'drE') { r.k = 'dr'; r.el = 4; } return r; }); return A;
    });
  }
  /* 원문이 '최대 체력만 ▲'이라 현재 체력은 차지 않는 니케(mo), 쓴 니케의 최대 체력이 기준인 니케(cb) */
  const HPO = { c350: { mo: 1, cb: 1 }, c412: { mo: 1, cb: 1 }, c074: { mo: 1, cb: 1 }, c310: { mo: 1, cb: 1 }, c272: { mo: 1, cb: 1 }, c017: { cb: 1 } };
  const OWN = new Set(['dmg', 'dot', 'atk', 'dmgup', 'amp', 'defdown', 'crit', 'critdmg', 'selfdps', 'cdr']), KC = new Map();
  function kit(id) {
    let o = KC.get(id); if (o) return o; const n = E.get(id), L = []; let big = false;
    (tgOf(id) || []).forEach(([k, ...D]) => D.forEach((d) => { const a = tagAct(k, d); if (!a) return; a.tag = k; if (a.eff[0].big) big = true; if (a.eff[0].k === 'hpup') Object.assign(a.eff[0], HPO[id.replace('treasure', '')]); L.push(a); if (a.tr.cast) L.push(Object.assign({}, a, { tr: { on: 'cast' } })); }));
    const put = (a, tr) => { const F = (a.eff || []).filter((e) => OWN.has(e.k) && !(big && tr.on === 'cast' && e.k === 'dmg' && e.v > 300)); if (F.length) L.push({ tr, lim: a.lim || 0, to: a.to, sel: a.sel, n: a.n, by: a.by, cls: a.cls, eff: F }); };
    const fx = X.nofix ? '' : FIX[canon(id)] || FIX[id.replace('treasure', '')] || '', bar = fx.indexOf('|'), drop = bar > 0 ? fx.slice(0, bar).split(' ').map((x) => x.slice(1)) : [], body = bar > 0 ? fx.slice(bar + 1) : fx;
    if (drop.length) for (let i = L.length - 1; i >= 0; i--) if (drop.indexOf(L[i].tag) >= 0) L.splice(i, 1);
    if (!body || body[0] === '+') { ((n.fx || {}).acts || []).forEach((a) => put(a, { on: 'cast' })); (n.pas || []).forEach((a) => put(a, a.tr)); } if (body) L.push(...fixOf(body.replace(/^\+/, ''))); const ext = EXT[canon(id)] || EXT[id.replace('treasure', '')]; if (ext) fixOf(ext).forEach((a) => { a.eff = a.eff.filter((e) => (e.k[0] === 'e' ? FL & 2 : FL & 4)); if (a.eff.length) L.push(a); });
    const T = {}; L.forEach((a) => (T[a.tr.on] = T[a.tr.on] || []).push(a)); if (L.some((a) => a.eff.some((e) => e.k === 'spd'))) T.spd = [];
    KC.set(id, o = { T, cd: S((n.fx || {}).cd || (n.b === 1 ? 20 : 40)) }); return o;
  }
  const FC = new Map(), kx = (id, df) => (X.key ? X.key(id, df) : ''); /* 한 니케가 쏘는 때(장전 포함). X.key = 그 니케의 차지 속도·버스트 충전마다 다른 글자(없으면 빈 글자) */
  function fire(id, i, df, end) {
    const k = id + i + df + kx(id, df); let o = FC.get(k); if (o) return o; const n = E.get(id), w = wpOf(n), L = shots(n.id.replace('treasure', ''), i, df), G = L.slice(1).map((e, j) => e[0] - L[j][0]); let p = 1; const m = G.length;
    for (let q = 1; q < 13 && q * 3 <= m; q++) { let ok = true; for (let j = 0; j < q * 2 && ok; j++) ok = G[m - 1 - j] === G[m - 1 - j - q]; if (ok) { p = q; break; } }
    const F = L.map((e) => [e[0], e[2]]), step = p && m >= p ? G.slice(m - p) : [60]; if (F.length) for (let f = F[F.length - 1][0], j = 0; f < end; j++) { f += step[j % p] || 60; F.push([f, L[(L.length - p + (j % p) + L.length) % L.length][2]]); }
    let add = 0; const R = [], bn = { MG: 5, SMG: 3, AR: 2 }[n.w] || 1; F.forEach(([f, T], j) => { const last = (j + 1) % w[1] === 0, m = F[0] && F.length > 60 && step.length === 1 && step[0] <= 6 ? bn : 1; if (m === 1 || j % m === m - 1 || last) R.push([f + add, T, last, m === 1 ? 1 : j % m + 1]); if (last) add += w[2]; }); if (FC.size > 4000) FC.clear(); FC.set(k, o = R); return o;
  }
  const ONE = /^c094/; /* 한 번 충전에 네 발을 쏘고 한 발 한 발이 온전한 대미지: 베스티 : 택티컬 업 */
  const RC = new Map(), STEP = { AR: 6, SMG: 4, SG: 42, MG: 2, SR: 74, RL: 74 };
  /* 한 발의 대미지(%)와 풀차지 효과의 비율: 무기가 특수하면(간격이 보통과 다르면) 1초당 대미지가 같은 무기군과 같아지게 맞춤 */
  function rate(id, i, df, end) { const kk = kx(id, df), rk = id + (kk ? df + kk : ''); let o = RC.get(rk); if (o) return o; if (RC.size > 4000) RC.clear(); const w = E.get(id).w, wn = wpOf(E.get(id)); if (wn[3]) { RC.set(rk, o = { v: wn[0], c: wn[3] }); return o; } if (ONE.test(E.get(id).id)) { RC.set(rk, o = { v: WP[w][0], c: 1 }); return o; } const F = fire(id, i, df, end), m = Math.min(F.length, 40), g = m > 1 ? (F[m - 1][0] - F[0][0]) / F.slice(1, m).reduce((a, e) => a + e[3], 0) : 60, q = STEP[w] || 6, h = F.slice(0, 12).reduce((a, e) => a + e[1].reduce((x, y) => x + (y ? 1 : 0), 0), 0) / Math.min(12, F.length || 1), z = g / q; o = z > 1.6 || z < 0.7 ? { v: wn[0] * z, c: FULL[w] ? Math.min(1, z) : 1 } : { v: wn[0], c: 1 }; RC.set(rk, o); return o; }
  const NOK = { T: {}, cd: 2400 }; /* P.off = 편 번호 + 니케: 그 니케의 스킬을 모두 뺌(어느 스킬이 승부를 가르는지 볼 때) */
  function run(A, B, P) {
    P = P || {}; const END = P.end || 2400, K = (P.k || 1) * Y.k, G = P.g || [[1, 1], [1, 1]], D = [A, B], L = [], log = (f, k, s, x, o) => L.push(Object.assign({ f, k, s, x }, o)); let sd = P.seed || 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const R = [first(A, B, false), first(B, A, true)]; if (!R[0] || !R[1]) return null; const REC = P.rec ? [] : null, HT = []; let hk = '';
    const U = D.map((d, s) => d.map((id, i) => { const n = E.get(id), c0 = CL[n.c] || CL[3], c = [c0[0] * (n.c === 2 ? Y.atkD : n.c === 3 ? Y.atkS : 1), c0[1] * (n.c === 2 ? Y.hpD : n.c === 3 ? Y.hpS : 1)], k = P.off === s + id ? NOK : kit(id), po = Y.po[canon(id)]; if (po) { c[0] *= po; c[1] *= po; } if (P.u && P.u[s]) { c[0] *= P.u[s][i]; c[1] *= P.u[s][i]; } /* P.u = 니케마다의 육성 차이 */ return { po: po || 1, s, i, id, n, c: n.c, atk: c[0] * G[s][0], def: ((DF[n.c] || DF[3])[n.w] || c0[2]) * (po || 1) * G[s][0] * (P.u && P.u[s] ? P.u[s][i] : 1) * Y.df, lost: 0, cb: 0, mute: 0, dot2: 0, base: c[1] * G[s][1], max: c[1] * G[s][1], hp: c[1] * G[s][1], T: k.T, cd: k.cd, rdy: 0, B: [], ln: null, inv: 0, undy: 0, stun: 0, hide: 0, imm: 0, tf: 0, ty: null, dec: 0, sh: 0, shf: 0, dead: 0, dl: null, sn: 0, hn: 0, hp0: 0, F: fire(id, i, s, END), wv: rate(id, i, s, END), p: 0, use: new Map(), next: new Map(), nk: E.get(id).w }; })), AL = [null, null], al = (s) => AL[s] || (AL[s] = U[s].filter((u) => !u.dead));
    const sum = (u, k, f) => { let v = 0; for (const b of u.B) if (b.k === k && b.f > f) v += b.v; return v * (k === 'amp' ? Y.am : k === 'lifesteal' ? 1 : Y.up); };
    const atkOf = (u, f) => u.atk * Math.max(0.1, 1 + sum(u, 'atk', f) / 100), defOf = (u) => u.def * Math.max(0, 1 + sum(u, 'def', f) / 100 + (u.lost ? u.lost * (1 - u.hp / u.max) : 0)), one = [0, 1].map((s) => D[s].filter((id) => E.get(id).b === 1).length), Q = []; let f = 0, fin = null; const later = (g, fn) => { Q.push([g, fn]); };
    const kill = (u, by, big) => { u.dead = f || 1; u.hp = 0; AL[u.s] = null; log(f, 'dead', u.s, u.id, { by: by && by.id, big }); if (u.ln) u.ln.L = u.ln.L.filter((y) => y !== u); al(u.s).forEach((y) => { fireT(y, 'ally', null); if (/^c280/.test(y.n.id) && !bst[y.s].on && bst[y.s].j === 0 && f < 900) { late[y.s] -= Math.min(0.365 * bst[y.s].full, Math.max(0, (bst[y.s].q[0] || { f: 0 }).f + late[y.s] - f)); log(f, 'gauge', y.s, y.id, {}); } }); };
    const heal = (u, v) => { v *= Y.heal; if (u.dead) return; u.hp = Math.min(u.max, u.hp + v); if (u.T.healed) fireT(u, 'healed'); };
    function lose(u, v, by, big) { /* 보호막 → 체력. 불굴이면 1은 남음 */
      if (u.dead) return; if (u.sh > 0 && u.shf > f) { const a = Math.min(u.sh, v); u.sh -= a; v -= a; if (u.sh <= 0 && u.T.broke) fireT(u, 'broke'); } if (v <= 0) return; if (u.hp - v < 1) { if (u.T.lethal && u.undy <= f) fireT(u, 'lethal'); if (u.undy > f) { if (!u.sv || u.sv < f) { u.sv = u.undy; log(f, 'hold', u.s, u.id, { by: by && by.id }); } u.hp = 1; } else kill(u, by, big); } else u.hp -= v; if (!u.dead) low(u);
    }
    function low(u) { U[u.s].forEach((y) => { if (y.dead || !y.T.lowhp) return; y.T.lowhp.forEach((a) => { if (u.hp / u.max > a.tr.hp) return; if (a.to === 'self' ? y !== u : a.cls && u.c !== a.cls) return; act(y, a, u, u); }); }); }
    /* 치명타: 기본 15%·+50%. 풀버스트 50%와 더해진 뒤 곱해짐 */
    const critOf = (u) => { const g = o3(u.s) ? 0.5 : 0, a = Math.min(1, 0.15 + sum(u, 'crit', f) / 100), b = 0.5 + sum(u, 'critdmg', f) / 100; return (1 + a * b + g) / (1.075 + g); };
    function hurt(by, u, v, big, ig, m) { /* 대미지 한 번. 돌려주는 값 = 준 대미지 */
      if (u.dead) return 0; if (REC) { const k = by.s + '' + by.i + u.i; if (big || hk.indexOf(k) < 0) { HT.push([f, by.s, by.i, u.i, big ? 1 : 0]); if (!big) hk += k + ' '; } } let d = v * (u.n.e === by.n.e % 5 + 1 || (FL & 2 && by.B.some((b) => b.k === 'els' && b.v === u.n.e)) ? Y.el + (FL & 2 ? sum(by, 'elem', f) / 100 : 0) : 1) * (1 + sum(by, 'dmgup', f) / 100) * (FL & 1 ? critOf(by) : 1 + sum(by, 'crit', f) / 300) * (1 + sum(u, 'amp', f) / 100) * (ig ? 1 + sum(by, 'ig', f) / 100 : Math.max(0.05, 1 - defOf(u) / atkOf(by, f))); u.B.forEach((b) => { if (b.k === 'dr' && b.f > f && (!b.el || b.el === by.n.e)) d *= 1 - Math.min(95, b.v) / 100; }); d *= K;
      if (u.imm !== undefined && u.T.hitn) { const h0 = u.hn; u.hn += m || 1; u.T.hitn.forEach((a) => { if (Math.floor(u.hn / a.tr.n) > Math.floor(h0 / a.tr.n)) act(u, a, by); }); } if (u.T.hitp) { u.hp0 += u.T.hitp[0].tr.p * (m || 1); if (u.hp0 >= 1) { u.hp0 -= 1; u.T.hitp.forEach((a) => act(u, a, by)); } }
      if (u.inv > f) { if (big) log(f, 'block', u.s, u.id, { by: by.id }); return 0; } if (u.dec > 0 && big !== 'slash') { u.dec -= d; if (u.dec <= 0) log(f, 'decoy0', u.s, u.id, {}); return 0; }
      const k = u.ln && u.ln.f > f && u.ln.L.length > 1 ? u.ln : null; if (k) { const m = k.L.length + (k.cv > 0 ? 1 : 0), z = d / m; if (k.cv > 0) k.cv -= z; k.L.slice().forEach((y) => { if (y.inv <= f) lose(y, z, by, big); }); } else lose(u, d, by, big);
      const ls = sum(by, 'lifesteal', f); if (ls && !by.dead) heal(by, d * ls / 100); return d;
    }
    /* 누가 공격력이 높은지·체력이 낮은지는 보정값을 빼고 봄 */
    const byAtk = (s) => al(s).slice().sort((a, b) => (atkOf(b, f) / b.po * (b === main[b.s] ? 1.05 : 1)) - (atkOf(a, f) / a.po * (a === main[a.s] ? 1.05 : 1)) || a.i - b.i), low1 = (u) => u.max / u.po - (u.max - u.hp);
    const met = (u, a, hit) => { const k = a.if; let r; if (k === 'bf') r = u.B.some((b) => b.k === 'nv' && b.f > f && b.f - f <= 600); else if (k === 'st') r = !!hit && hit.stun > f; else if (k === 'b1') r = one[u.s] - (u.n.b === 1 ? 1 : 0) > 0; else if (k[0] === 's') r = u.cb === +k[1]; else r = U[u.s].some((y) => !y.dead && y.id.replace('treasure', '') === k); return r !== a.ifn; };
    function pick(u, a, hit) {
      if (a.sel === 'nb') return al(u.s).filter((y) => Math.abs(y.i - u.i) < 2); if (a.sel === 'b3') { const y = main[u.s]; return y && !y.dead ? [y] : []; } if (a.sel === 'spread') { const C = al(1 - u.s), O = []; for (let i = 0; i < a.n && C.length; i++) O.push(C[Math.floor(rnd() * C.length)]); return O; }
      if (a.to === 'self') return u.dead ? [] : [u]; if (a.to === 'ally' && a.sel === 'revive') return U[u.s].filter((y) => y.dead && y !== u && (!a.cls || y.c === a.cls)).sort((x, y) => (x.c !== 1) - (y.c !== 1)).slice(0, a.n || 1);
      const s = a.to === 'enemy' ? 1 - u.s : u.s; let C = al(s); if (a.id) C = C.filter((y) => y.id === a.id); if (a.cls && !(a.to === 'enemy' && !C.some((y) => y.c === a.cls))) C = C.filter((y) => y.c === a.cls); if (a.el) C = C.filter((y) => y.n.e === a.el); if (a.w) C = C.filter((y) => y.n.w === a.w);
      if (a.sel === 'all') return C; if (a.sel === 'hit') return hit && !hit.dead ? [hit] : []; if (a.sel === 'range') a = Object.assign({}, a, { sel: 'front', n: 3 }); const n = a.n || 1;
      if (a.to === 'enemy') { if (n === 1 || a.sel === 'front') { const t = u.tf > f && u.ty && !u.ty.dead ? u.ty : null; if (t) return n === 1 ? [t] : [t].concat(C.filter((y) => y !== t && Math.abs(y.i - t.i) < 2)).slice(0, n); } const V = C.filter((y) => y.hide <= f); if (V.length) C = V; if (a.sel === 'front') return u.nk === 'SR' ? C.slice(-n) : C.slice(0, n); if (a.sel === 'random') { const Z = C.slice(), O = []; while (O.length < n && Z.length) O.push(Z.splice(Math.floor(rnd() * Z.length), 1)[0]); return O; } }
      if (a.by === 'atk') { const O = byAtk(s); if (a.me) return [u].concat(O.filter((y) => y !== u).slice(0, n)); return O.filter((y) => C.indexOf(y) >= 0).slice(0, n); } if (a.by === 'lowhp') { const Z = C.filter((y) => y !== u || a.to !== 'ally'); return (Z.length ? Z : C).slice().sort((x, y) => low1(x) - low1(y)).slice(0, n); } if (a.by === 'def' || a.by === 'hp') return C.slice().sort((x, y) => y.hp - x.hp).slice(0, n); return C.slice(0, n);
    }
    function act(u, a, hit, only, now) {
      if (a.if && !met(u, a, hit)) return; if (a.dly && !now) { later(f + a.dly, () => u.dead || act(u, a, hit, only, 1)); return; }
      const c = u.use.get(a) || 0; if (a.lim && c >= a.lim) return; if (a.cd) { if ((u.next.get(a) || 0) > f) return; u.next.set(a, f + S(a.cd)); } if (a.need && u.hp / u.max > a.need) return; const T = only && a.to !== 'self' ? [only] : pick(u, a, hit); if (!T.length) return; if (a.lim || a.tr.on === 'lowhp') u.use.set(a, c + 1);
      a.eff.forEach((e) => { const t = f + S(e.s || 0), who = { to: T.map((y) => y.id) }; switch (e.k) {
        case 'dmg': { const at = atkOf(u, f), big = e.big || (a.tr.on === 'cast' ? 'hit' : ''); if (big && a.tr.on === 'cast') log(f, 'hit', u.s, u.id, Object.assign({ v: e.v, big }, who)); const x = a.tr.on !== 'cast' ? 0 : a.sel === 'all' ? sum(u, 'aoe', f) : a.n === 1 || a.sel === 'pick' ? sum(u, 'one', f) : 0; T.forEach((y) => hurt(u, y, at * e.v / 100 * (1 + x / 100) * (a.tr.on === 'fc' ? u.wv.c : a.tr.on === 'cast' ? Y.burst : o3(u.s) ? 1.5 : 1), big, e.ig)); break; }
        case 'gun': for (let j = 0; j < e.n; j++) later(f + 12 + (j + 1) * e.g, () => { if (u.dead || u.stun > f) return; const v = atkOf(u, f) * e.v / 100 * (o3(u.s) ? 1 + Y.fb : 1); pick(u, a).forEach((y) => hurt(u, y, v, '', e.ig)); }); break;
        case 'elem': case 'els': case 'rld': case 'mag': case 'magn': case 'spd': case 'nv': case 'def': case 'ig': case 'chg': case 'exp': case 'aoe': case 'one': case 'wide': T.forEach((y) => { if (e.v < 0 && y.imm > f) return; buff(y, e.k, e.v, t, e); }); break;
        case 'atkc': T.forEach((y) => buff(y, 'atk', e.v * u.atk / y.atk, t, e)); break;
        case 'atkhp': T.forEach((y) => buff(y, 'atk', u.max * e.v / y.atk, t, e)); break;
        case 'deflost': u.lost = e.v; break;
        case 'shieldn': T.forEach((y) => { if (y.sh > 0 && y.shf > f) return; y.sh = u.max * e.v / 100; y.shf = t; }); break;
        case 'dot': T.forEach((y) => { for (let j = 1; j <= (e.s || 5); j++) later(f + j * 60, () => u.dead || hurt(u, y, atkOf(u, f) * e.v / 100)); }); break;
        case 'atk': case 'dmgup': case 'crit': case 'critdmg': case 'lifesteal': T.forEach((y) => buff(y, FL & 1 || e.k !== 'critdmg' ? e.k : 'crit', FL & 1 || e.k !== 'critdmg' ? Math.min(e.v, 200) : e.v / 2, t, e)); break;
        case 'selfdps': if (e.v > 600) { later(f + 60, () => { const y = pick(u, { to: 'enemy', sel: 'front', n: 1 })[0]; if (y && !u.dead) { log(f, 'hit', u.s, u.id, { v: e.v, big: 'hit', to: [y.id] }); hurt(u, y, atkOf(u, f) * e.v / 100, 'hit'); } }); } else if (e.v > 110) buff(u, 'dmgup', Math.min(150, e.v - 60), e.s ? t : f + 600, e); break;
        case 'amp': case 'defdown': if (a.to !== 'enemy') { T.forEach((y) => buff(y, 'dmgup', e.v, t, e)); break; } T.forEach((y) => buff(y, 'amp', e.k === 'amp' ? e.v : e.v * 0.4, t, e)); break;
        case 'dr': T.forEach((y) => { const o = y.B.find((b) => b.k === 'dr' && b.by === u && b.a === a); if (o) { if (o.f <= f) { o.n = 1; o.v = e.v; } else if (e.st && o.n < e.st) { o.n++; o.v += e.v; } o.f = t; } else y.B.push({ k: 'dr', n: 1, v: e.v, el: e.el, f: t, by: u, a, good: 1 }); }); break;
        case 'cdr': break;
        case 'hpcut': u.hp = Math.max(1, u.hp * (1 - e.v / 100)); break;
        case 'ko': u.kn = Math.min(2, (u.kn || 0) + 1); u.stun = Math.max(u.stun, f + 60 * u.kn); u.hide = Math.max(u.hide, f + 60 * u.kn); break; /* 레이블: 보호막이 깨지면 자신이 기절 */
        case 'hpup': T.forEach((y) => { const g = (e.cb ? u : y).base * e.v / 100, now = e.mo ? 0 : g, o = y.B.find((b) => b.k === 'hp' && b.a === a && b.f > f); if (o) { o.f = t; if (!e.st || o.n >= e.st) return; o.n++; o.g += g; y.max += g; y.hp += now; return; } y.max += g; y.hp += now; const b = { k: 'hp', v: 0, g, n: 1, f: t, a, good: 1 }; y.B.push(b); }); if (e.v >= 40 && a.tr.on !== 'fc') log(f, 'hpup', u.s, u.id, Object.assign({ v: e.v }, who)); break;
        case 'heal': T.forEach((y) => heal(y, u.max * e.v / 100)); break;
        case 'hot': T.forEach((y) => { for (let j = 1; j <= (e.s || 5); j++) later(f + j * 60, () => heal(y, u.max * e.v / 100)); }); break;
        case 'shield': T.forEach((y) => { y.sh = Math.max(y.shf > f ? y.sh : 0, u.max * e.v / 100); y.shf = t; }); break;
        case 'inv': T.forEach((y) => { y.inv = Math.max(y.inv, t); }); log(f, 'inv', u.s, u.id, Object.assign({ e: t, on: a.tr.on }, who)); break;
        case 'undy': T.forEach((y) => { y.undy = Math.max(y.undy, t); }); log(f, 'undy', u.s, u.id, Object.assign({ e: t, on: a.tr.on }, who)); break;
        case 'stealth': u.hide = Math.max(u.hide, t); break;
        case 'imm': T.forEach((y) => { y.imm = Math.max(y.imm, t); }); break;
        case 'cleanse': T.forEach((y) => { y.stun = 0; y.B = y.B.filter((b) => b.k !== 'amp'); }); break;
        case 'stun': { const W = T.map((y) => y); if (a.sel !== 'all' && a.n > 0) { /* 무작위 기절도 도발한 니케가 대신 받음 */ if (u.tf > f && u.ty && !u.ty.dead && W.indexOf(u.ty) < 0) W[0] = u.ty; } const H = W.filter((y) => { if (y.imm > f) return false; if (a.eff[0].st) { const k = 'st' + u.s + u.i; if (y[k]) return false; y[k] = 1; } y.stun = Math.max(y.stun, t); return true; }); log(f, 'stun', u.s, u.id, { to: H.map((y) => y.id), no: W.filter((y) => H.indexOf(y) < 0).map((y) => y.id), e: t }); break; }
        case 'taunt': T.forEach((y) => { if (y.imm > f) return; y.tf = t; y.ty = u; }); if (a.sel === 'all' || a.n > 1) log(f, 'taunt', u.s, u.id, Object.assign({ e: t, on: a.tr.on }, who)); break;
        case 'share': { const M = T.indexOf(u) < 0 && a.sel !== 'all' ? T.concat(u) : T; const k = { L: M.slice(), f: t, cv: 0 }; M.forEach((y) => { y.ln = k; }); log(f, 'link', u.s, u.id, { to: M.map((y) => y.id), e: t, on: a.tr.on }); break; }
        case 'cover': if (u.ln) u.ln.cv = u.max * Y.cover; else later(f + 1, () => { if (u.ln) u.ln.cv = u.max * Y.cover; }); break;
        case 'decoy': u.dec = u.max * e.v / 100; break;
        case 'dispel': T.forEach((y) => { let q = 5; if (y.ln) { const k = y.ln; k.L = k.L.filter((z) => z !== y); y.ln = null; q--; log(f, 'cut', u.s, u.id, { to: [y.id] }); } if (y.undy > f) { y.undy = 0; q--; log(f, 'undy0', u.s, u.id, { to: [y.id] }); } if (y.inv > f) { y.inv = 0; q--; } y.B = y.B.filter((b) => !(b.good && b.f > f && q-- > 0 && (b.k !== 'hp' || (y.max -= b.g, y.hp = Math.min(y.hp, y.max), true)))); }); break;
        case 'revive': AL[u.s] = null; T.forEach((y) => { y.dead = 0; y.B = []; y.max = y.base; y.hp = y.base * e.v / 100; y.ln = null; y.stun = 0; while (y.p < y.F.length && y.F[y.p][0] < f + 60) y.p++; }); log(f, 'rev', u.s, u.id, who); break;
      } });
    }
    function buff(y, k, v, t, e) { const o = y.B.find((b) => b.k === k && b.e === e); if (o && o.f > f) { o.f = t; if (e && e.st && o.n < e.st) { o.n++; o.v += v; } return; } y.B.push({ k, v, n: 1, f: t, e, good: k !== 'amp' && v > 0 }); }
    function fireT(u, on, hit) { const T = u.T[on]; if (T) for (const a of T) act(u, a, hit); }
    /* 버스트: 첫 바퀴는 burstTime 의 순서 그대로. 쓰러졌거나 기절하면 밀리거나 같은 단계의 다른 니케가 씀 */
    const bst = [0, 1].map((s) => ({ q: R[s].cast.map((c) => ({ b: c.b, f: c.f, id: c.id })), j: 0, full: R[s].full, on: 0 })), main = [0, 1].map((s) => { const c = R[s].cast.find((x) => x.b === 3); return c ? U[s].find((u) => u.id === c.id || canon(u.id) === canon(c.id)) : null; });
    const can = (s, b, g) => { const L = al(s).filter((u) => (u.n.b === b || u.n.b === 0) && u.rdy <= f && !g.has(u)); return L.find((u) => u.stun <= f) || L[0]; }, late = [0, 0], AM = [0, 0]; /* 기절한 니케는 건너뛰고 같은 단계의 다음 니케가 켬 */
    function burst(s) {
      const o = bst[s]; if (o.on && o.on <= f) { o.on = 0; al(s).forEach((u) => fireT(u, 'fbend')); } const c = o.q[o.j]; if (!c || f < c.f + late[s]) return; if (!o.j) o.g = new Set(); let u = c.id && U[s].find((y) => y.id === c.id || canon(y.id) === canon(c.id)); if (!u || u.dead || u.rdy > f) { const alt = can(s, c.b, o.g); if (!alt) { if (u && c.id) { if (!o.no) { o.no = 1; log(f, 'nob', s, u.id, { n: c.b }); } } late[s] += 6; if (late[s] > 1200) o.j = 99; return; } u = alt; }
      if (u.stun > f) { const alt = can(s, c.b, o.g); if (alt && alt.stun <= f) { log(f, 'skip', s, u.id, { n: c.b, by: alt.id }); u = alt; } }
      if (u.stun > f) { if (!u.sk || u.sk < f) { u.sk = u.stun; log(f, 'wait', s, u.id, { n: c.b, e: u.stun }); } late[s] += u.stun - f; return; } u.rdy = f + u.cd; o.g.add(u); u.cb = c.b; o.j++; o.no = 0; log(f, 'cast', s, u.id, { n: c.b }); fireT(u, 'cast'); al(s).forEach((y) => (y.T.stage || []).forEach((a) => { if (a.tr.n === c.b) act(y, a); })); if (c.b === 1) al(s).forEach((y) => fireT(y, 'fb1'));
      if (c.b === 3 && o.j >= o.q.length) { o.on = f + 600; o.t0 = f + 600; al(s).forEach((y) => fireT(y, 'fb')); const z = f + 600 + o.full * (5 / Math.max(1, al(s).length)); o.q = [1, 2, 3].map((b, j) => ({ b, f: z + 25 + 32 * j })); o.j = 0; late[s] = 0; }
    }
    al(0).concat(al(1)).forEach((u) => fireT(u, 'start'));
    const snap = () => REC.push([f, bst.map((o, e) => { if (o.on > f) return -(o.on - f) / 600; const q = o.q[0], t = o.t0 || 0; return o.j > 0 ? 1 : !q ? 0 : Math.max(0, Math.min(1, (f - t) / Math.max(1, q.f - 25 + late[e] - t))); }), U.map((T) => T.map((u) => [u.dead ? 0 : u.hp / u.max, u.dead || u.shf <= f ? 0 : Math.min(1, Math.max(0, u.sh / u.max)), u.dead ? 'x' : (u.inv > f ? 'i' : '') + (u.undy > f ? 'u' : '') + (u.stun > f ? 's' : '') + (u.tf > f ? 't' : '') + (u.hide > f ? 'h' : '') + (u.ln && u.ln.f > f && u.ln.L.length > 1 ? 'l' : '') + (u.dec > 0 ? 'd' : '')]))]);
    for (f = 1; f < END; f++) {
      if (REC) { if (f % 15 === 0) hk = ''; if (f % 4 === 1) snap(); }
      for (let j = Q.length - 1; j >= 0; j--) if (Q[j][0] <= f) { const q = Q[j]; Q.splice(j, 1); q[1](); }
      for (let e = 0; e < 2; e++) { const s = e ^ (f & 1); burst(s); for (const u of U[s]) {
        if (u.dead) continue; if (u.B.length && f % 6 === 0) { let x = 0; for (const b of u.B) if (b.f <= f) { x = 1; if (b.k === 'hp') { u.max -= b.g; u.hp = Math.min(u.hp, u.max); } } if (x) u.B = u.B.filter((b) => b.f > f); }
        if (u.T.fbin && f % 60 === 0 && o3(u.s)) u.T.fbin.forEach((a) => { if (f % S(a.tr.n) === 0) act(u, a); }); if (u.T.every && f % 60 === 0) u.T.every.forEach((a) => { if (f % S(a.tr.n) === 0 || (a.tr.first && f === 60)) act(u, a); });
        const q = u.F[u.p]; if (!q || q[0] + (u.off || 0) > f) continue; if (u.stun > f) { u.off = (u.off || 0) + u.stun - f; continue; } u.p++; if (u.T.spd) { const n = u.F[u.p], v = sum(u, 'spd', f) / Y.up; if (n && v) u.off = (u.off || 0) - (n[0] - q[0]) * v / (100 + v); } if (FL & 4 && q[2] && u.F[u.p]) { const a = wpOf(u.n), m = sum(u, 'mag', f) / Y.up / 100 + sum(u, 'magn', f) / Y.up / a[1], l = Math.min(0.95, sum(u, 'rld', f) / Y.up / 100); if (m || l) u.off = (u.off || 0) - a[2] * (1 - (1 - l) / Math.max(0.2, 1 + m)); } const w = WP[u.nk] || WP.AR, C = al(1 - s); if (!C.length) break; const T = q[1]; let H = [], v = u.wv.v * q[3]; if (u.T.nv === undefined) u.T.nv = (u.T.start || []).some((a) => a.eff.some((e) => e.k === 'nv')); if (u.T.nv) u.B.forEach((b) => { if (b.k === 'nv' && b.f > f) v = Math.max(v, b.v * q[3]); }); const ta = u.tf > f && u.ty && !u.ty.dead ? u.ty : null;
        for (let i = 0; i < 5; i++) if (T[i]) { let y = i === 4 ? C[C.length - 1] : i === 0 ? C[0] : i === 1 ? C[1] : C.find((z) => z.i === i) || C[0]; if (!y) continue; if (ta) y = H.length ? C.find((z) => Math.abs(z.i - ta.i) === 1 && H.indexOf(z) < 0) : ta; if (y) H.push(y); }
        const wd = u.nk === 'RL' || u.T.nv ? sum(u, 'wide', f) : 0; if (wd) { if (wd > 1.9 * Y.up) H = C.slice(); else if (H.length) C.forEach((y) => { if (H.indexOf(y) < 0 && H.some((z) => Math.abs(z.i - y.i) === 1) && H.length < 4) H.push(y); }); }
        const full = o3(s), at = atkOf(u, f) * v / 100 * (full ? 1 + Y.fb : 1) * (Y[u.nk] || 1) * (FULL[u.nk] ? 1 + sum(u, 'chg', f) / 250 : 1) * (u.nk === 'RL' ? 1 + sum(u, 'exp', f) / (100 + sum(u, 'dmgup', f)) : 1); H.forEach((y, j) => hurt(u, y, j ? at * Y.spl : at, '', 0, q[3])); const h = H.find((y) => !y.dead) || H[0], n0 = u.sn; u.sn += q[3];
        AM[s] += q[3]; al(s).forEach((y) => { if (y.T.ammo) y.T.ammo.forEach((a) => { if (Math.floor(AM[s] / a.tr.n) > Math.floor((AM[s] - q[3]) / a.tr.n)) act(y, a); }); }); const Z = u.T; if (FULL[u.nk]) { if (Z.fc) for (const a of Z.fc) (a.sel === 'hit' ? H : [h]).forEach((y) => act(u, a, y)); if (Z.fcn) for (const a of Z.fcn) if (u.sn % (a.tr.n || 1) === 0) act(u, a, h); } if (Z.hits) for (const a of Z.hits) for (let c = Math.floor(u.sn / a.tr.n) - Math.floor(n0 / a.tr.n); c > 0; c--) act(u, a, h); if (Z.fbon && full) for (const a of Z.fbon) for (let c = 0; c < q[3]; c++) act(u, a, h); if (q[2] && Z.last) for (const a of Z.last) act(u, a, h);
      } }
      const a0 = U[0].some((u) => !u.dead), b0 = U[1].some((u) => !u.dead); if (!a0 || !b0) { fin = a0 ? 0 : 1; break; }
    }
    if (REC) snap(); function o3(s) { return bst[s].on > f; }
    const left = U.map((T) => T.reduce((a, u) => a + (u.dead ? 0 : u.hp / u.max), 0) / 5); if (fin === null) fin = left[0] > left[1] * 1.15 ? 0 : 1; return { win: fin, f, L, left, dead: U.map((T) => T.map((u) => u.dead || null)), late, rec: REC, hit: HT };
  }
  /* 육성 차이와 운을 바꿔 가며 여러 번 → 앞 덱이 이긴 비율 */
  const GZ = [[1, 1], [1.14, 0.94], [0.94, 1.14], [1.2, 1], [1, 1.2], [1.3, 0.9], [0.9, 1.3], [1.06, 1.06]];
  function odds(A, B, P) { let w = 0, m = 0; const N = (P && P.n) || 8, W = [], rr = (P && P.r) || 1; /* rr = 앞 덱의 육성 배수 */ for (let j = 0; j < N; j++) { const [x, y] = GZ[j % 8], q = Object.assign({}, P, { seed: 7 + j * 131, g: [[x * rr, x * rr], [y, y]] }), r = run(A, B, q); if (!r) return null; r.P = q; W.push(r); w += r.win === 0; m += r.left[0] - r.left[1]; } return { p: (w + 0.5) / (N + 1), m: m / N, W }; }
  return { run, odds, kit };
};
