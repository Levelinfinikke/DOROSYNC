/* DOROSYNC 아레나 전투 시뮬레이터 (1단계)
 * 60프레임 단위로 5 대 5 전투를 돌림. DOM 없음 · 브라우저 window.NikkeSim / Node require.
 *
 * 들어가는 것
 *  - 사격: 니케별 초당 명중 수(nikke-deck 구간 데이터)와 무기별 1발 피해(%공격력, 전역 값 W)
 *  - 타게팅(KosMiu PvP 노트): 공격 측 SR은 상대 P5부터, 방어 측 SG는 상대 P5부터, 나머지는 P1부터. 도발이 있으면 도발한 니케
 *  - 버스트 게이지: 명중마다 (구간 수급 ÷ 명중 수)만큼. 100이 되면 Ⅰ→Ⅱ→Ⅲ 순서로 쿨타임이 돈 니케가 시전, Ⅲ 뒤 풀버스트 10초
 *  - 버스트 스킬: 스킬 원문에서 뽑은 효과(arena-data 의 fx) — 피해·지속 피해·무적·도발·불굴·기절·공격력/피해 증가·
 *    받는 피해 증감·회복·보호막·부활·자기 딜 모드
 *  - 패시브(일부): 피해 분배(자칼·베이 등), 체력 50% 이하 방어형 아군 무적(비스킷 등)
 *  - 능력치: 덱 전투력 ÷ 5를 기준으로 클래스별 비율. 전투력이 상대의 84.5% 미만이면 PvP 패널티
 * 빠진 것: 대부분의 패시브, 엄폐물, 탄 수·재장전, 차지·명중률, 오버로드 옵션 → 전역 값(P)을 시뮬레이션 매치업에 맞춰 보정
 */
(function (root) {
  'use strict';
  var FPS = 60;
  /* 전역 값: tools/arena/sim_fit.js 로 nikke-synergy 매치업 절반에 맞춘 값(나머지 절반 승패 일치 64%) */
  var P0 = { hp: 24, norm: 2, burst: 0.75, self: 0, w: { AR: 0.75, SMG: 2, MG: 1.5, SR: 1.5 }, cls: {}, fb: 2, ptaunt: 0, pdr: 0.5, crit: 0.15, critx: 1.5, elem: 1.1, def: 0.1, pen: 0.8, delayA: 24, delayD: 26, stage: 12, timeout: 'def' };
  var W = { AR: 4.6, SMG: 3.1, MG: 3.9, SG: 6, RL: 200, SR: 170 }; /* 무기별 1발(1명중) 피해 %공격력 */
  var CLS = { 1: { hp: 1, atk: 1.12, def: 0.9 }, 2: { hp: 1.3, atk: 0.82, def: 1.2 }, 3: { hp: 1.12, atk: 0.95, def: 1.0 } };
  var BEATS = { 4: 5, 5: 1, 1: 2, 2: 3, 3: 4 };

  /* 스킬 시트 문장만으로는 못 뽑는 버스트 효과(수동): 자칼 = 아군 전체 '적 1기 대상 버스트 스킬 대미지' 38.91% ▲ 15초 */
  var EXTRA = { c111: [{ to: 'ally', sel: 'all', eff: [{ k: 'pickup', v: 38.91, s: 15 }] }] };
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function tag(n, t) { return (n && n.t && n.t[t]) || 0; }

  function makeUnit(n, side, slot, cpUnit, P) {
    var c = Object.assign({}, CLS[n.c] || CLS[1], (P.cls && P.cls[n.c]) || {}), k = cpUnit || 1;
    var hits = Math.max(0.25, ((n.h1 && n.h1[4]) || 4) / 4), gen = (n.g && n.g[4]) || 0;
    return {
      n: n, side: side, slot: slot, alive: true,
      atk0: k * c.atk, hp0: k * c.hp * P.hp, def0: k * c.def * P.def,
      hp: k * c.hp * P.hp, shield: 0, shieldT: 0,
      rate: hits, per: (W[n.w] || 5) * ((P.w && P.w[n.w]) || 1) * P.norm, gph: gen && n.h1 && n.h1[4] ? gen / n.h1[4] : 0,
      next: 0, cdReady: 0, buffs: [], stunT: 0, invT: 0, undyT: 0, tauntT: 0, selfT: 0, selfX: 0, forced: null, forcedT: 0, ptT: 0,
      st: { dealt: 0, taken: 0, heal: 0 }, link: false, passInv: (tag(n, 'INVULN') === 1 ? 2 : 0)
    };
  }
  /* 지속 효과(공격력·피해 증가·받는 피해·최대 체력·흡혈·지속 회복·지속 피해) */
  function sum(u, k, t) { var s = 0; for (var i = 0; i < u.buffs.length; i++) { var b = u.buffs[i]; if (b.k === k && b.until > t) s += b.v; } return s; }

  function simulate(teamA, teamB, opts) {
    opts = opts || {};
    var P = Object.assign({}, P0, opts.P || {}), R = rng(opts.seed || 1), T = Math.round((opts.duration || 90) * FPS);
    var cpA = opts.cpA || 0, cpB = opts.cpB || 0, kA = 1, kB = 1;
    if (cpA && cpB) { var r = cpA / cpB; kA = r; kB = 1; if (r < 0.845) kA *= P.pen; } /* 상대 대비 전투력 비율로 능력치, 84.5% 미만이면 패널티 */
    var U = { A: teamA.map(function (n, i) { return n ? makeUnit(n, 'A', i, kA, P) : null; }), B: teamB.map(function (n, i) { return n ? makeUnit(n, 'B', i, kB, P) : null; }) };
    var all = U.A.concat(U.B).filter(Boolean), log = [], t = 0;
    var team = { A: { g: 0, stage: 0, wait: 0, fb: 0, nextCast: 0 }, B: { g: 0, stage: 0, wait: 0, fb: 0, nextCast: 0 } };
    var foe = function (s) { return s === 'A' ? 'B' : 'A'; };
    /* 패시브 받는 피해 감소(노이즈 S1·노아 S1 등, DMG_REDUCE 1단계): 아군 전체 10% × 니케 수(최대 2) */
    var teamDR = { A: 0, B: 0 }; ['A', 'B'].forEach(function (s) { teamDR[s] = Math.min(2, U[s].filter(function (u) { return u && tag(u.n, 'DMG_REDUCE') === 1; }).length) * 10 * P.pdr; });
    var alive = function (s) { return U[s].filter(function (u) { return u && u.alive; }); };
    var ev = function (s, u, e, tg) { log.push({ t: t / FPS, side: s, who: u ? u.n.id : null, e: e, tg: tg ? tg.n.id : null }); };
    /* 피해 분배(링크): 자칼 = 자신 + 공격력 높은 아군 2기, 그 밖의 DMG_SHARE 니케 = 아군 전체 */
    ['A', 'B'].forEach(function (s) {
      U[s].forEach(function (u) {
        if (!u || !tag(u.n, 'DMG_SHARE')) return;
        if (u.n.link) { u.link = true; U[s].filter(function (x) { return x && x !== u; }).sort(function (a, b) { return b.atk0 - a.atk0; }).slice(0, 2).forEach(function (x) { x.link = true; }); }
        else U[s].forEach(function (x) { if (x) x.link = true; });
      });
    });

    function atkOf(u) { return u.atk0 * (1 + sum(u, 'atk', t) / 100); }
    function maxHp(u) { return u.hp0 * (1 + sum(u, 'hpup', t) / 100); }
    function pickTarget(att, mode) {
      var s = foe(att.side), L = alive(s); if (!L.length) return null;
      if (att.forced && att.forcedT > t && att.forced.alive) return att.forced;
      var tau = L.filter(function (u) { return u.tauntT > t; }); if (tau.length) return tau[0];
      var fromBack = (att.side === 'A' && att.n.w === 'SR') || (att.side === 'B' && att.n.w === 'SG');
      if (mode === 'back') fromBack = true;
      L.sort(function (a, b) { return fromBack ? b.slot - a.slot : a.slot - b.slot; });
      return L[0];
    }
    function kill(u, by) { u.alive = false; u.hp = 0; ev(u.side, u, 'dead', by); }
    function damage(att, tgt, raw, isBurst) {
      if (!tgt || !tgt.alive) return 0;
      var fbx = team[att.side].fb > t ? P.fb : 1;
      var d = raw * (1 + sum(att, 'dmgup', t) / 100) * (1 + sum(tgt, 'amp', t) / 100) * Math.max(0.2, 1 - (sum(tgt, 'dr', t) + teamDR[tgt.side]) / 100) * fbx;
      if (BEATS[att.n.e] === tgt.n.e) d *= P.elem;
      if (R() < P.crit) d *= P.critx;
      d = Math.max(d * 0.1, d - tgt.def0 * (isBurst ? 0 : 1) * (raw > 0 ? 1 : 0));
      /* 링크된 아군끼리 피해를 나눔 */
      var parts = [tgt];
      if (tgt.link) { var Ls = U[tgt.side].filter(function (x) { return x && x.alive && x.link; }); if (Ls.length > 1) parts = Ls; }
      var each = d / parts.length, total = 0;
      parts.forEach(function (v) {
        if (v.invT > t) return;
        var x = each;
        if (v.shield > 0 && v.shieldT > t) { var a = Math.min(v.shield, x); v.shield -= a; x -= a; }
        var floor = v.undyT > t ? 1 : 0;
        var dealt = Math.min(x, Math.max(0, v.hp - floor)); v.hp -= dealt; total += x;
        v.st.taken += x;
        /* 방어형 아군 체력 50% 이하 → 무적 5초(패시브, 2회) */
        if (v.alive && v.n.c === 2 && v.hp < maxHp(v) * 0.5) { var g = U[v.side].find(function (x2) { return x2 && x2.alive && x2.passInv > 0; }); if (g && v.invT <= t) { g.passInv--; v.invT = t + 5 * FPS; ev(v.side, g, 'inv', v); } }
        if (v.hp <= 0 && v.alive) kill(v, att);
      });
      att.st.dealt += total;
      var ls = sum(att, 'lifesteal', t); if (ls && att.alive) heal(att, att, total * ls / 100);
      return total;
    }
    function heal(src, u, x) { if (!u.alive) return; var m = maxHp(u), y = Math.min(x, m - u.hp); if (y > 0) { u.hp += y; src.st.heal += y; } }
    function targets(caster, a) {
      var s = a.to === 'enemy' ? foe(caster.side) : caster.side, L;
      if (a.to === 'self') return [caster];
      if (a.sel === 'revive') { L = U[s].filter(function (u) { return u && !u.alive; }).sort(function (x, y) { return y.atk0 - x.atk0; }); return L.slice(0, a.n || 1); }
      L = alive(s); if (a.cls) { var F = L.filter(function (u) { return u.n.c === a.cls; }); if (F.length) L = F; }
      if (a.sel === 'all') return L;
      var n = a.n || 1;
      if (a.to === 'enemy') { var tau = L.filter(function (u) { return u.tauntT > t; }); if (tau.length && n === 1) return [tau[0]]; }
      if (a.sel === 'pick' && a.by) {
        var key = { atk: atkOf, def: function (u) { return u.def0; }, hp: maxHp, lowhp: function (u) { return -u.hp / maxHp(u); } }[a.by];
        L = L.filter(function (u) { return u !== caster || a.to === 'enemy'; }).sort(function (x, y) { return key(y) - key(x); });
      } else if (a.sel === 'random') { L = L.slice().sort(function () { return R() - 0.5; }); }
      else L.sort(function (x, y) { return x.slot - y.slot; });
      return L.slice(0, n);
    }
    function cast(u) {
      var fx = u.n.fx; u.cdReady = t + ((fx && fx.cd) || 40) * FPS;
      ev(u.side, u, 'b' + (u.n.b || team[u.side].stage));
      if (!fx) return;
      (EXTRA[u.n.id] ? fx.acts.concat(EXTRA[u.n.id]) : fx.acts).forEach(function (a) {
        var tg = targets(u, a);
        a.eff.forEach(function (e) {
          var dur = (e.s || 10) * FPS;
          tg.forEach(function (v) {
            switch (e.k) {
              case 'dmg': damage(u, v, atkOf(u) * e.v / 100 * P.burst * (tg.length === 1 && a.to === 'enemy' ? 1 + sum(u, 'pickup', t) / 100 : 1), true); break;
              case 'dot': v.buffs.push({ k: 'dotIn', v: atkOf(u) * e.v / 100 * P.burst, until: t + dur, src: u }); break;
              case 'inv': v.invT = Math.max(v.invT, t + dur); ev(u.side, u, 'inv', v); break;
              case 'taunt': v.tauntT = Math.max(v.tauntT, t + dur); break;
              case 'undy': v.undyT = Math.max(v.undyT, t + dur); ev(u.side, u, 'undy', v); break;
              case 'stun': v.stunT = Math.max(v.stunT, t + dur); ev(u.side, u, 'stun', v); break;
              case 'heal': heal(u, v, u.hp0 * e.v / 100); break;
              case 'hot': v.buffs.push({ k: 'hot', v: u.hp0 * e.v / 100, until: t + dur, src: u }); break;
              case 'shield': v.shield = Math.max(v.shield, u.hp0 * e.v / 100); v.shieldT = t + dur; break;
              case 'revive': if (!v.alive) { v.alive = true; v.hp = v.hp0 * e.v / 100; ev(u.side, u, 'revive', v); } break;
              case 'selfdps': u.selfT = t + dur; u.selfX = Math.min(e.v, 300) / 100 * P.self; break;
              case 'atk': case 'dmgup': case 'dr': case 'amp': case 'hpup': case 'lifesteal': case 'pickup': v.buffs.push({ k: e.k, v: e.v, until: t + dur }); break;
            }
          });
        });
      });
    }
    function burstStep(s) {
      var S = team[s];
      if (S.fb > t) return;
      if (S.stage === 0) { if (S.g >= 100) { S.stage = 1; S.nextCast = t + (s === 'A' ? P.delayA : P.delayD); } else return; }
      if (t < S.nextCast) return;
      var c = alive(s).filter(function (u) { return u.stunT <= t && u.cdReady <= t && (u.n.b === S.stage || u.n.b === 0); }).sort(function (a, b) { return (a.n.b === 0) - (b.n.b === 0) || a.slot - b.slot; })[0];
      if (!c) return; /* 그 단계 니케가 없거나 쿨타임 중이면 대기 */
      cast(c);
      if (S.stage < 3) { S.stage++; S.nextCast = t + P.stage; }
      else { S.stage = 0; S.g = 0; S.fb = t + 10 * FPS; ev(s, null, 'fb'); }
    }

    var winner = null;
    for (t = 0; t < T; t++) {
      for (var i = 0; i < all.length; i++) {
        var u = all[i]; if (!u.alive) continue;
        /* 지속 피해·지속 회복 (1초마다) */
        if (t % FPS === 0) {
          for (var j = 0; j < u.buffs.length; j++) { var b = u.buffs[j]; if (b.until <= t) continue; if (b.k === 'hot') heal(b.src, u, b.v); if (b.k === 'dotIn' && b.src.alive) damage(b.src, u, b.v, true); }
          if (u.buffs.length > 12) u.buffs = u.buffs.filter(function (x) { return x.until > t; });
          if (u.alive && u.hp > maxHp(u)) u.hp = maxHp(u); /* 최대 체력 증가가 끝나면 체력도 줄어듦 */
        }
        if (P.ptaunt && tag(u.n, 'TAUNT') === 1 && u.stunT <= t && t >= u.ptT) { /* 패시브 도발(노이즈·노아·목단 등): 3초마다 공격력 높은 적 1기를 2초 도발 */
          var en = alive(foe(u.side)).sort(function (x, y) { return atkOf(y) - atkOf(x); })[0]; if (en) { en.forced = u; en.forcedT = t + 2 * FPS * P.ptaunt; } u.ptT = t + 3 * FPS;
        }
        if (!u.alive || u.stunT > t || t < u.next) continue;
        var tg = pickTarget(u); if (!tg) break;
        var per = u.per * (u.selfT > t ? 1 + u.selfX : 1);
        damage(u, tg, atkOf(u) * per / 100, false);
        if (team[u.side].stage === 0 && team[u.side].fb <= t) team[u.side].g = Math.min(100, team[u.side].g + u.gph);
        u.next = t + FPS / u.rate;
      }
      burstStep('A'); burstStep('B');
      var a = alive('A').length, d = alive('B').length;
      if (!a || !d) { winner = !a && !d ? 'B' : a ? 'A' : 'B'; break; }
    }
    if (!winner) { /* 시간 종료 */
      if (P.timeout === 'def') winner = 'B';
      else { var hp = function (s) { return U[s].reduce(function (x, u) { return x + (u && u.alive ? u.hp / u.hp0 : 0); }, 0); }; winner = hp('A') > hp('B') ? 'A' : 'B'; }
    }
    var out = function (s) { return U[s].map(function (u) { return u ? { id: u.n.id, dead: !u.alive, hp: u.alive ? Math.min(1, u.hp / maxHp(u)) : 0, dealt: u.st.dealt, taken: u.st.taken, heal: u.st.heal } : null; }); };
    return { winner: winner, time: t / FPS, timeout: t >= T, log: log, A: out('A'), B: out('B') };
  }

  /* 여러 판: 크리티컬·무작위 대상만 달라짐. 공격·방어를 바꿔 각각 n판 */
  function series(teamA, teamB, opts) {
    opts = opts || {}; var n = opts.n || 20, wa = 0, wd = 0;
    for (var i = 0; i < n; i++) {
      if (simulate(teamA, teamB, Object.assign({}, opts, { seed: 1000 + i })).winner === 'A') wa++;
      if (opts.both !== false && simulate(teamB, teamA, Object.assign({}, opts, { seed: 2000 + i, cpA: opts.cpB, cpB: opts.cpA })).winner === 'B') wd++;
    }
    return { attack: wa / n, defend: opts.both === false ? null : wd / n };
  }

  var api = { simulate: simulate, series: series, P0: P0, W: W, CLS: CLS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NikkeSim = api;
})(typeof window !== 'undefined' ? window : this);
