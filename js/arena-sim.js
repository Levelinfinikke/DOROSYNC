/* DOROSYNC 아레나 전투 시뮬레이터 (2단계: 패시브 포함)
 * 60프레임 단위로 5 대 5 전투를 돌림. DOM 없음 · 브라우저 window.NikkeSim / Node require.
 *
 *  - 사격: 니케별 초당 명중 수(nikke-deck 구간 데이터) × 무기별 1발 피해(%공격력, 전역 W)
 *  - 타게팅(KosMiu PvP 노트): 공격 측 SR은 상대 P5부터, 방어 측 SG는 상대 P5부터, 나머지는 P1부터.
 *    도발(전체 도발 / 특정 적에게 건 도발) 우선, 은신한 니케는 단일 대상에서 빠짐
 *  - 버스트 게이지: 명중마다 (구간 수급 ÷ 명중 수). 100이 되면 Ⅰ→Ⅱ→Ⅲ, 쿨타임이 돈 니케가 시전, Ⅲ 뒤 풀버스트 10초
 *  - 버스트 스킬(fx)·패시브(pas): 스킬 시트 원문에서 뽑은 효과와 발동 조건(tools/arena/skills_fx.py)
 *    조건: 전투 시작, 일반 공격 N회, 풀차지(RL·SR 매 발), 마지막 탄환(탄창 끝), N회 피격·피격 확률, 체력 N% 이하,
 *          적 처치, N초마다, 버스트 사용, 버스트 N단계 진입, 풀버스트 시작·종료·지속 중
 *    효과: 피해·지속 피해·무적·도발·불굴·기절·은신·공격력/피해/크리티컬 증가·받는 피해 증감·회복·보호막·부활·
 *          버스트 게이지 충전·쿨타임 감소·이로운 효과 해제·해로운 효과 해제·피해 분배·자기 딜 모드
 *  - 피해 = (공격력 − 방어력) × 배율 × 버프. 능력치는 덱 전투력 비율로 조정, 84.5% 미만이면 PvP 패널티
 * 빠진 것: 니케 고유 중첩 상태, 엄폐물, 차지·명중률·탄 퍼짐, 오버로드 → 전역 값(P)은 시뮬레이션 매치업에 맞춤(tools/arena/sim_fit.js)
 */
(function (root) {
  'use strict';
  var FPS = 60, FOREVER = 1e9;
  /* 전역 값: tools/arena/sim_fit.js 로 맞춘 값 */
  var P0 = { hp: 96, norm: 2, burst: 0.25, pas: 1.5, self: 0.5, w: { AR: 1.5, SMG: 1, MG: 2, SG: 2, RL: 1, SR: 0.5 }, cls: { 1: { atk: 0.85, hp: 1 }, 2: { atk: 0.7, hp: 1.4 }, 3: { atk: 1.15, hp: 1.12 } }, fb: 3, crit: 0.15, critx: 1.5, elem: 1.1, def: 0.3, pen: 0.8, delayA: 24, delayD: 26, stage: 12, timeout: 'def' };
  var W = { AR: 4.6, SMG: 3.1, MG: 3.9, SG: 6, RL: 200, SR: 170 }; /* 무기별 1명중 피해 %공격력 */
  /* 패시브 발동용 사격 리듬(피해와 별개): 초당 발사 수, 탄창, 재장전 초. 일반 공격 N회·풀차지·마지막 탄환은 이 발사 수로 셈 */
  var GUN = { AR: [12, 60, 1.5], SMG: [20, 120, 2], MG: [40, 300, 2.5], SG: [1.5, 9, 1.5], RL: [0.85, 6, 2], SR: [0.7, 6, 2] };
  var CLS = { 1: { hp: 1, atk: 1.12, def: 0.9 }, 2: { hp: 1.3, atk: 0.82, def: 1.2 }, 3: { hp: 1.12, atk: 0.95, def: 1.0 } };
  var BEATS = { 4: 5, 5: 1, 1: 2, 2: 3, 3: 4 };
  /* 시트 문장만으로는 못 뽑는 버스트 효과: 자칼 = 아군 전체 '적 1기 대상 버스트 스킬 대미지' 38.91% ▲ 15초 */
  var EXTRA = { c111: [{ to: 'ally', sel: 'all', eff: [{ k: 'pickup', v: 38.91, s: 15 }] }] };
  var GOOD = { atk: 1, dmgup: 1, dr: 1, hpup: 1, lifesteal: 1, pickup: 1, crit: 1, critdmg: 1 }, BAD = { amp: 1, dotIn: 1 };

  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function tag(n, t) { return (n && n.t && n.t[t]) || 0; }

  function makeUnit(n, side, slot, k, P) {
    var c = Object.assign({}, CLS[n.c] || CLS[1], (P.cls && P.cls[n.c]) || {});
    var hits = Math.max(0.25, ((n.h1 && n.h1[4]) || 4) / 4), gen = (n.g && n.g[4]) || 0;
    var u = {
      n: n, side: side, slot: slot, alive: true,
      atk0: k * c.atk, hp0: k * c.hp * P.hp, def0: k * c.def * P.def, hp: k * c.hp * P.hp,
      rate: hits, per: (W[n.w] || 5) * ((P.w && P.w[n.w]) || 1) * P.norm, gph: gen && n.h1 && n.h1[4] ? gen / n.h1[4] : 0,
      next: 0, cdReady: 0, buffs: [], shield: 0, shieldT: 0, stunT: 0, invT: 0, undyT: 0, tauntT: 0, stealthT: 0, linkT: 0,
      selfT: 0, selfX: 0, forced: null, forcedT: 0, hitsDone: 0, hitsTaken: 0, lastHit: null, gun: GUN[n.w] || GUN.AR, nextShot: 0,
      st: { dealt: 0, taken: 0, heal: 0 }, passInv: (tag(n, 'INVULN') === 1 && !(n.pas || []).some(function (p) { return p.eff.some(function (e) { return e.k === 'inv'; }); }) ? 2 : 0),
      pas: (n.pas || []).map(function (p) { return { a: p, used: 0, nextT: p.tr.on === 'every' ? p.tr.n * FPS * (p.tr.first ? 0.5 : 1) : 0 }; })
    };
    if (n.link) u.linkT = FOREVER;
    return u;
  }
  function sum(u, k, t) { var s = 0; for (var i = 0; i < u.buffs.length; i++) { var b = u.buffs[i]; if (b.k === k && b.until > t) s += b.v; } return s; }

  function simulate(teamA, teamB, opts) {
    opts = opts || {};
    var P = Object.assign({}, P0, opts.P || {}), R = rng(opts.seed || 1), T = Math.round((opts.duration || 90) * FPS);
    var kA = 1, kB = 1;
    if (opts.cpA && opts.cpB) { kA = opts.cpA / opts.cpB; if (kA < 0.845) kA *= P.pen; }
    var U = { A: teamA.map(function (n, i) { return n ? makeUnit(n, 'A', i, kA, P) : null; }), B: teamB.map(function (n, i) { return n ? makeUnit(n, 'B', i, kB, P) : null; }) };
    var all = U.A.concat(U.B).filter(Boolean), log = [], t = 0;
    var team = { A: { g: 0, gx: 1, stage: 0, fb: 0, fbN: 0, nextCast: 0, fbEnd: false }, B: { g: 0, gx: 1, stage: 0, fb: 0, fbN: 0, nextCast: 0, fbEnd: false } };
    var foe = function (s) { return s === 'A' ? 'B' : 'A'; };
    var alive = function (s) { return U[s].filter(function (u) { return u && u.alive; }); };
    var ev = function (s, u, e, tg) { log.push({ t: t / FPS, side: s, who: u ? u.n.id : null, e: e, tg: tg ? tg.n.id : null }); };
    var atkOf = function (u) { return u.atk0 * (1 + sum(u, 'atk', t) / 100); };
    var maxHp = function (u) { return u.hp0 * (1 + sum(u, 'hpup', t) / 100); };

    /* 피해 분배: 자칼(링크 니케)은 자신 + 공격력 높은 아군 2기, 그 밖의 DMG_SHARE 니케(베이 등)는 아군 전체. 패시브 'share'로 걸리는 니케는 거기서 처리 */
    ['A', 'B'].forEach(function (s) {
      U[s].forEach(function (u) {
        if (!u || !tag(u.n, 'DMG_SHARE') || (u.n.pas || []).some(function (p) { return p.eff.some(function (e) { return e.k === 'share'; }); })) return;
        if (u.n.link) U[s].filter(function (x) { return x && x !== u; }).sort(function (a, b) { return b.atk0 - a.atk0; }).slice(0, 2).forEach(function (x) { x.linkT = FOREVER; });
        else U[s].forEach(function (x) { if (x) x.linkT = FOREVER; });
      });
    });

    function pickTarget(att) {
      var s = foe(att.side), L = alive(s); if (!L.length) return null;
      if (att.forced && att.forcedT > t && att.forced.alive) return att.forced;
      var tau = L.filter(function (u) { return u.tauntT > t; }); if (tau.length) return tau[0];
      var vis = L.filter(function (u) { return u.stealthT <= t; }); if (vis.length) L = vis;
      var back = (att.side === 'A' && att.n.w === 'SR') || (att.side === 'B' && att.n.w === 'SG');
      L.sort(function (a, b) { return back ? b.slot - a.slot : a.slot - b.slot; });
      return L[0];
    }
    function heal(src, u, x) { if (!u || !u.alive || x <= 0) return; var y = Math.min(x, maxHp(u) - u.hp); if (y > 0) { u.hp += y; src.st.heal += y; } }
    function kill(u, by) {
      u.alive = false; u.hp = 0; ev(u.side, u, 'dead', by);
      if (by && by.alive) fire(by, 'kill');
    }
    function damage(att, tgt, raw, kind) {
      if (!tgt || !tgt.alive || raw <= 0) return 0;
      var fbx = team[att.side].fb > t ? P.fb : 1;
      var d = raw * (1 + sum(att, 'dmgup', t) / 100) * (1 + sum(tgt, 'amp', t) / 100) * Math.max(0.2, 1 - sum(tgt, 'dr', t) / 100) * fbx;
      if (BEATS[att.n.e] === tgt.n.e) d *= P.elem;
      if (R() < P.crit + sum(att, 'crit', t) / 100) d *= P.critx + sum(att, 'critdmg', t) / 100;
      d *= Math.max(0.05, 1 - tgt.def0 / Math.max(1e-6, atkOf(att))); /* 게임 공식: (공격력 − 방어력) × 배율 */
      var parts = [tgt];
      if (tgt.linkT > t) { var Ls = U[tgt.side].filter(function (x) { return x && x.alive && x.linkT > t; }); if (Ls.length > 1) parts = Ls; }
      var each = d / parts.length, total = 0;
      parts.forEach(function (v) {
        if (v.invT > t) return;
        var x = each;
        if (v.shield > 0 && v.shieldT > t) { var a = Math.min(v.shield, x); v.shield -= a; x -= a; }
        var floor = v.undyT > t ? 1 : 0, before = v.hp;
        v.hp -= Math.min(x, Math.max(0, v.hp - floor)); total += each; v.st.taken += each;
        if (kind === 'norm') { v.hitsTaken++; fire(v, 'hitn'); fire(v, 'hitp'); }
        fire(v, 'lowhp');
        if (v.alive && v.n.c === 2 && v.hp < maxHp(v) * 0.5 && before >= maxHp(v) * 0.5) { /* 비스킷 등: 방어형 아군 체력 50% 이하 → 무적 5초(2회) */
          var g = U[v.side].filter(function (y) { return y && y.alive && y.passInv > 0; })[0]; if (g && v.invT <= t) { g.passInv--; v.invT = t + 5 * FPS; ev(v.side, g, 'inv', v); }
        }
        if (v.hp <= 0 && v.alive) kill(v, att);
      });
      att.st.dealt += total;
      var ls = sum(att, 'lifesteal', t); if (ls && att.alive) heal(att, att, total * ls / 100);
      return total;
    }
    function targets(caster, a, hit) {
      var s = a.to === 'enemy' ? foe(caster.side) : caster.side, L;
      if (a.to === 'self') return [caster];
      if (a.sel === 'hit') return hit && hit.alive ? [hit] : [];
      if (a.sel === 'revive') return U[s].filter(function (u) { return u && !u.alive; }).sort(function (x, y) { return y.atk0 - x.atk0; }).slice(0, a.n || 1);
      L = alive(s); if (a.cls) { var F = L.filter(function (u) { return u.n.c === a.cls; }); if (F.length) L = F; }
      if (a.sel === 'all') return L;
      var n = a.n || 1;
      if (a.to === 'enemy') {
        var tau = L.filter(function (u) { return u.tauntT > t; }); if (tau.length && n === 1) return [tau[0]];
        var vis = L.filter(function (u) { return u.stealthT <= t; }); if (vis.length >= n) L = vis;
      }
      if (a.sel === 'pick' && a.by) {
        var key = { atk: atkOf, def: function (u) { return u.def0; }, hp: maxHp, lowhp: function (u) { return -u.hp / maxHp(u); } }[a.by];
        L = L.filter(function (u) { return u !== caster || a.to === 'enemy'; }).sort(function (x, y) { return key(y) - key(x); });
      } else if (a.sel === 'random') L = L.slice().sort(function () { return R() - 0.5; });
      else L.sort(function (x, y) { return x.slot - y.slot; });
      return L.slice(0, n);
    }
    /* 효과들을 대상에게. dflt = 지속 시간이 안 적힌 효과의 기본값(프레임) */
    function apply(u, a, hit, dflt, isBurst) {
      var tg = targets(u, a, hit);
      a.eff.forEach(function (e) {
        var dur = e.s ? e.s * FPS : dflt;
        if (e.k === 'gauge') { var S = team[u.side]; if (S.stage === 0 && S.fb <= t) S.g = Math.min(100, S.g + e.v); return; }
        if (e.k === 'gaugeup') { team[u.side].gx += e.v / 100; return; }
        if (e.k === 'selfdps') { u.selfT = t + (e.s || 10) * FPS; u.selfX = Math.min(e.v, 300) / 100 * P.self; return; }
        tg.forEach(function (v) {
          switch (e.k) {
            case 'dmg': damage(u, v, atkOf(u) * e.v / 100 * (isBurst ? P.burst : P.pas) * (isBurst && tg.length === 1 && a.to === 'enemy' ? 1 + sum(u, 'pickup', t) / 100 : 1), isBurst ? 'burst' : 'pas'); break;
            case 'dot': v.buffs.push({ k: 'dotIn', v: atkOf(u) * e.v / 100 * P.burst, until: t + dur, src: u }); break;
            case 'inv': v.invT = Math.max(v.invT, t + dur); ev(u.side, u, 'inv', v); break;
            case 'taunt': if (a.to === 'enemy') { v.forced = u; v.forcedT = Math.max(v.forcedT, t + dur); } else { v.tauntT = Math.max(v.tauntT, t + dur); } break;
            case 'undy': v.undyT = Math.max(v.undyT, t + dur); ev(u.side, u, 'undy', v); break;
            case 'stun': v.stunT = Math.max(v.stunT, t + dur); ev(u.side, u, 'stun', v); break;
            case 'stealth': v.stealthT = Math.max(v.stealthT, t + dur); break;
            case 'share': v.linkT = Math.max(v.linkT, t + dur); u.linkT = Math.max(u.linkT, t + dur); break;
            case 'heal': heal(u, v, u.hp0 * e.v / 100); break;
            case 'hot': v.buffs.push({ k: 'hot', v: u.hp0 * e.v / 100, until: t + dur, src: u }); break;
            case 'shield': if (v.shieldT <= t || v.shield < u.hp0 * e.v / 100) { v.shield = u.hp0 * e.v / 100; v.shieldT = t + (e.s ? e.s * FPS : 10 * FPS); } break;
            case 'revive': if (!v.alive) { v.alive = true; v.hp = v.hp0 * e.v / 100; ev(u.side, u, 'revive', v); } break;
            case 'cdr': v.cdReady = Math.max(t, v.cdReady - e.v * FPS); break;
            case 'dispel': {
              var nrm = e.v || 9;
              if (v.invT > t && nrm-- > 0) v.invT = t; if (v.undyT > t && nrm-- > 0) v.undyT = t; if (v.shieldT > t && nrm-- > 0) v.shieldT = t; if (v.linkT > t && v.linkT < FOREVER && nrm-- > 0) v.linkT = t;
              v.buffs = v.buffs.filter(function (b) { if (GOOD[b.k] && b.until > t && nrm > 0) { nrm--; return false; } return true; });
              ev(u.side, u, 'dispel', v); break;
            }
            case 'cleanse': v.stunT = Math.min(v.stunT, t); v.buffs = v.buffs.filter(function (b) { return !BAD[b.k]; }); break;
            case 'hpup': if (e.v) { v.buffs.push({ k: 'hpup', v: e.v, until: t + dur }); if (v.alive) v.hp += v.hp0 * e.v / 100; } break; /* 최대 체력 증가분만큼 현재 체력도 늘어남 */
            case 'atk': case 'dmgup': case 'dr': case 'amp': case 'lifesteal': case 'pickup': case 'crit': case 'critdmg':
              if (e.v) v.buffs.push({ k: e.k, v: e.v, until: t + dur }); break;
          }
        });
      });
    }
    /* 패시브 발동: 조건 종류(kind)가 맞는 것만 검사 */
    function fire(u, kind, arg) {
      if (!u.alive) return;
      for (var i = 0; i < u.pas.length; i++) {
        var p = u.pas[i], a = p.a, tr = a.tr, on = tr.on, go = false, dflt = 10 * FPS;
        if (a.lim && p.used >= a.lim) continue;
        if (tr.squad && !U[u.side].some(function (x) { return x && x !== u && x.alive && x.n.sq === tr.squad; })) continue;
        if (on !== kind && !(kind === 'fb' && (on === 'fb1' || on === 'fbon'))) continue;
        switch (on) {
          case 'start': go = true; dflt = FOREVER; break;
          case 'hits': go = (u.hitsDone * (u.n.w === 'SG' && tr.pellet ? 10 : 1)) % tr.n < (u.n.w === 'SG' && tr.pellet ? 10 : 1); break;
          case 'fc': go = u.n.w === 'RL' || u.n.w === 'SR'; break;
          case 'fcn': go = (u.n.w === 'RL' || u.n.w === 'SR') && u.hitsDone % tr.n === 0; break;
          case 'last': go = true; break;
          case 'hitn': go = u.hitsTaken % tr.n === 0; break;
          case 'hitp': go = R() < tr.p; break;
          case 'lowhp': go = !p.low && u.hp < maxHp(u) * tr.hp; if (go) p.low = 1; break;
          case 'kill': case 'cast': case 'fbend': case 'fb': case 'fbon': go = true; break;
          case 'stage': go = arg === tr.n; break;
          case 'fb1': go = team[u.side].fbN === 1; break;
          case 'every': go = t >= p.nextT; if (go) p.nextT = t + tr.n * FPS; break;
        }
        if (go && tr.noshield && u.shield > 0 && u.shieldT > t) go = false;
        if (!go) continue;
        p.used++;
        apply(u, a, kind === 'hits' || kind === 'fc' || kind === 'fcn' || kind === 'last' ? u.lastHit : null, dflt, false);
      }
    }
    function cast(u) {
      var fx = u.n.fx; u.cdReady = t + ((fx && fx.cd) || 40) * FPS;
      ev(u.side, u, 'b' + (u.n.b || team[u.side].stage));
      if (fx) (EXTRA[u.n.id] ? fx.acts.concat(EXTRA[u.n.id]) : fx.acts).forEach(function (a) { apply(u, a, null, 10 * FPS, true); });
      fire(u, 'cast');
    }
    function burstStep(s) {
      var S = team[s];
      if (S.fbEnd && S.fb <= t) { S.fbEnd = false; alive(s).forEach(function (u) { fire(u, 'fbend'); }); }
      if (S.fb > t) return;
      if (S.stage === 0) { if (S.g >= 100) { S.stage = 1; S.nextCast = t + (s === 'A' ? P.delayA : P.delayD); alive(s).forEach(function (u) { fire(u, 'stage', 1); }); } else return; }
      if (t < S.nextCast) return;
      var c = alive(s).filter(function (u) { return u.stunT <= t && u.cdReady <= t && (u.n.b === S.stage || u.n.b === 0); }).sort(function (a, b) { return (a.n.b === 0) - (b.n.b === 0) || a.slot - b.slot; })[0];
      if (!c) return; /* 그 단계 니케가 없거나 쿨타임 중이면 대기 */
      cast(c);
      if (S.stage < 3) { S.stage++; S.nextCast = t + P.stage; alive(s).forEach(function (u) { fire(u, 'stage', S.stage); }); }
      else { S.stage = 0; S.g = 0; S.fb = t + 10 * FPS; S.fbN++; S.fbEnd = true; ev(s, null, 'fb'); alive(s).forEach(function (u) { fire(u, 'fb'); }); }
    }

    all.forEach(function (u) { fire(u, 'start'); });
    var winner = null;
    for (t = 0; t < T; t++) {
      for (var i = 0; i < all.length; i++) {
        var u = all[i]; if (!u.alive) continue;
        if (t % FPS === 0) { /* 1초마다: 지속 피해·지속 회복, 끝난 효과 정리, N초마다 패시브 */
          for (var j = 0; j < u.buffs.length; j++) { var b = u.buffs[j]; if (b.until <= t) continue; if (b.k === 'hot') heal(b.src, u, b.v); if (b.k === 'dotIn' && b.src.alive) damage(b.src, u, b.v, 'burst'); }
          if (u.buffs.length > 16) u.buffs = u.buffs.filter(function (x) { return x.until > t; });
          if (u.alive && u.hp > maxHp(u)) u.hp = maxHp(u);
          if (u.alive) fire(u, 'every');
        }
        if (!u.alive || u.stunT > t) continue;
        if (t >= u.nextShot) { /* 발사 1회: 패시브 조건만 셈 */
          var tg0 = pickTarget(u); if (!tg0) break;
          u.lastHit = tg0; u.hitsDone++;
          fire(u, 'hits'); fire(u, 'fc'); fire(u, 'fcn');
          if (u.hitsDone % u.gun[1] === 0) { fire(u, 'last'); u.nextShot = t + u.gun[2] * FPS; } else u.nextShot = t + FPS / u.gun[0];
          if (!u.alive) continue;
        }
        if (t < u.next) continue;
        var tg = pickTarget(u); if (!tg) break;
        damage(u, tg, atkOf(u) * u.per * (u.selfT > t ? 1 + u.selfX : 1) / 100, 'norm');
        var S = team[u.side]; if (S.stage === 0 && S.fb <= t) S.g = Math.min(100, S.g + u.gph * S.gx);
        u.next = t + FPS / u.rate;
      }
      burstStep('A'); burstStep('B');
      var a = alive('A').length, d = alive('B').length;
      if (!a || !d) { winner = !a && !d ? 'B' : a ? 'A' : 'B'; break; }
    }
    if (!winner) {
      if (P.timeout === 'def') winner = 'B';
      else { var hp = function (s) { return U[s].reduce(function (x, u) { return x + (u && u.alive ? u.hp / u.hp0 : 0); }, 0); }; winner = hp('A') > hp('B') ? 'A' : 'B'; }
    }
    var out = function (s) { return U[s].map(function (u) { return u ? { id: u.n.id, dead: !u.alive, hp: u.alive ? Math.min(1, u.hp / maxHp(u)) : 0, dealt: u.st.dealt, taken: u.st.taken, heal: u.st.heal } : null; }); };
    return { winner: winner, time: Math.min(t, T) / FPS, timeout: t >= T, log: log, A: out('A'), B: out('B') };
  }

  /* 여러 판: 크리티컬·확률 발동·무작위 대상만 달라짐. 공격·방어를 바꿔 각각 n판 */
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
