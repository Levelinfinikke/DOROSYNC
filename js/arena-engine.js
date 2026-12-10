/*
 * NIKKE Arena counter engine (framework-free, no DOM).
 * Usable in a browser (window.NikkeEngine) or Node (module.exports) so it can be moved into another site as-is.
 *
 * Model
 *  1. Burst speed: port of nikke-deck.com's calculator (burst gen per 2RL..4RL window, quantum cube,
 *     Anis: Star feed, Jackal link feed). A team bursts in the first window where gauge >= 100.
 *  2. Timing rule (KosMiu PvP sheet): 0.5 RL faster -> enemy Burst II is not in time,
 *     1 RL faster -> enemy Burst I is not in time. Equal windows: attacker is ~2 frames earlier.
 *  3. Skill interactions from tags auto-extracted from skill text (nuke, invuln, taunt, dispel, ...).
 *  4. PvP stat penalty: below ~84.5% of the enemy CP the attack is heavily penalised.
 *  5. Optional learned adjustment from the player's own recorded results.
 */
(function (root) {
  'use strict';
  var WINDOWS = ['2RL', '2.5RL', '3RL', '3.5RL', '4RL'];
  var ELEMENTS = { 1: '작열', 2: '풍압', 3: '철갑', 4: '전격', 5: '수냉' };
  var CLASSES = { 1: '화력형', 2: '방어형', 3: '지원형' };
  // attacker element -> element it is strong against
  var BEATS = { 4: 5, 5: 1, 1: 2, 2: 3, 3: 4 };
  var RANK_VALUE = { UNBALANCED: 12, SSS: 10, SS: 8, S: 6, A: 4, B: 2, 'N/A': 1 };
  var CUBES = { none: 0, q1: 2.33, q3: 3.5, q7: 4.66 };
  var ANIS_STAR = 'c017', ROSANNA = 'c280';
  var FEED_UNIT = 3.55;
  var STAR_RATIO = { c017: 6, c821: 4.5, c232: 8, c183: 2.5, c062: 4, c811: 4.5, c261: 2, c290: 1.704, c582: 1.704, c225: 2, c230: 2, c094: 6, c851: 5, c302: 1, c511: 1.5 };

  var byId = {};
  function load(data) {
    byId = {};
    data.nikkes.forEach(function (n) { byId[n.id] = n; });
    return byId;
  }
  function get(id) { return byId[id] || null; }

  function genArr(n, cs17) { return (cs17 && n.g17) ? n.g17 : n.g; }
  function hitArr(n, cs17) { return (cs17 && n.h1_17) ? n.h1_17 : n.h1; }
  function hit2Arr(n, cs17) { return (cs17 && n.h2_17) ? n.h2_17 : n.h2; }

  function specialCube(id, e, cs17) {
    if (id === 'c352treasure') return (cs17 ? [40.34, 60.51, 60.51, 80.68, 80.68] : [40.34, 40.34, 60.51, 60.51, 80.68])[e];
    if (id === 'c105') return (cs17 ? [20.16, 30.24, 30.24, 40.32, 40.32] : [20.16, 20.16, 30.24, 30.24, 40.32])[e];
    return null;
  }

  // team: array of 5 nikke objects or null (P1..P5). side: {cube:'q7', cs17:false}
  function burstGauge(team, side, opp, oppSide) {
    side = side || {}; oppSide = oppSide || {};
    var cube = CUBES[side.cube] || 0, cs17 = !!side.cs17;
    var hasStar = team.some(function (n) { return n && n.id === ANIS_STAR; });
    var gen = [], feed = [], total = [];
    for (var e = 0; e < 5; e++) {
      var r = 0;
      for (var i = 0; i < 5; i++) {
        var n = team[i]; if (!n) continue;
        var c = genArr(n, cs17)[e] || 0;
        if (cube) {
          var sp = specialCube(n.id, e, cs17);
          c = sp !== null ? sp : c + c * cube / 100;
        }
        if (hasStar && n.id !== ANIS_STAR) {
          var ratio = STAR_RATIO[n.id] !== undefined ? STAR_RATIO[n.id] : (n.w === 'RL' ? 4 : 1);
          c += 0.084 * ratio * (hitArr(n, cs17)[e] || 0);
        }
        r += c;
      }
      gen.push(+r.toFixed(2));
      feed.push(linkFeed(team, opp, e, !!oppSide.cs17));
      total.push(+(gen[e] + feed[e]).toFixed(2));
    }
    var idx = 5;
    for (var k = 0; k < 5; k++) { if (total[k] >= 100) { idx = k; break; } }
    return { gen: gen, feed: feed, total: total, idx: idx, label: idx < 5 ? WINDOWS[idx] : '4RL 초과' };
  }

  // Jackal-style link: enemy bullets that hit linked slots charge our gauge (nikke-deck model).
  function linkFeed(team, opp, e, oppCs17) {
    if (!opp || !team.some(function (n) { return n && n.link; })) return 0;
    var oppRos = opp.some(function (n) { return n && n.id === ROSANNA; });
    function slot(s, hits, hits0, u) {
      if (hits <= 0 && hits0 <= 0) return 0;
      var me = team[s];
      if (me && me.link) return hits;
      return 0;
    }
    var h = 0;
    opp.forEach(function (o) {
      if (!o) return;
      var u = (o.w === 'RL' || o.w === 'SR') ? 0.5 : 0.75;
      var b = hitArr(o, oppCs17)[e] || 0, b0 = hitArr(o, oppCs17)[0] || 0;
      if (o.w === 'SR') h += slot(4, b, b0, u);
      else {
        h += slot(0, b, b0, u);
        if (o.w === 'RL') {
          var g2 = hit2Arr(o, oppCs17)[e] || 0, g20 = hit2Arr(o, oppCs17)[0] || 0;
          h += slot(1, Math.max(0, g2 - b), Math.max(0, g20 - b0), u);
        }
      }
      if (oppRos) h = h; // nikke-deck reduces feed only for user-toggled links; own-slot link keeps full hits
    });
    return +(Math.floor(h / 10) * FEED_UNIT).toFixed(2);
  }

  function chain(team) {
    var c = { 1: 0, 2: 0, 3: 0, 0: 0 };
    team.forEach(function (n) { if (n) c[n.b] = (c[n.b] || 0) + 1; });
    var miss = [1, 2, 3].filter(function (p) { return !c[p]; });
    return { counts: c, valid: miss.length <= c[0], missing: miss.length > c[0] ? miss : [] };
  }

  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function tag(n, t) { return (n && n.t && n.t[t]) || 0; }

  // A defensive/utility skill of phase p is "in time" against a team that is m half-RL steps faster.
  function inTime(n, t, m) {
    var lvl = tag(n, t);
    if (!lvl) return false;
    if (lvl < 2) return true; // passive skill, always on
    var p = n.b === 0 ? 1 : n.b;
    var need = p === 1 ? 2 : p === 2 ? 1 : 0;
    return m < need;
  }

  // Damage that `att` team's bursts land on `def` team when att is m half-RL steps faster (m may be negative).
  function offense(att, def, m, notes, who) {
    var total = 0;
    var hasDispel = att.some(function (n) { return tag(n, 'DISPEL'); });
    var amp = 1;
    att.forEach(function (n) { if (tag(n, 'AMP') >= 2) amp = Math.max(amp, 1.25); else if (tag(n, 'AMP')) amp = Math.max(amp, 1.08); });
    var nukeBuff = att.some(function (n) { return tag(n, 'NUKE_BUFF'); }) ? 1.3 : 1;
    var defElems = def.filter(Boolean).map(function (d) { return d.e; });
    att.forEach(function (n) {
      if (!n) return;
      var aoe = tag(n, 'NUKE_AOE'), pick = tag(n, 'NUKE_PICK'), dps = tag(n, 'BURST_DPS');
      if (!aoe && !pick && !dps) return;
      var kind = aoe ? 'aoe' : pick ? 'pick' : 'dps';
      var v = aoe ? Math.min(3, 0.8 + aoe / 400) : pick ? Math.min(2.2, 0.6 + pick / 900) : 1.1;
      if (n.b === 3 || n.b === 0) v *= 1; else v *= 0.8;
      var f = 1, why = [];
      def.forEach(function (d) {
        if (!d) return;
        if (tag(d, 'INVULN') >= 2 && inTime(d, 'INVULN', m)) {
          if (hasDispel) { f *= 0.6; why.push(d.ko + ' 무적(버프 해제로 약화)'); }
          else { f *= 0.25; why.push(d.ko + ' 무적'); }
        } else if (tag(d, 'INVULN') === 1) { f *= 0.9; }
        if (kind !== 'aoe' && tag(d, 'TAUNT') >= 2 && inTime(d, 'TAUNT', m)) { f *= 0.55; why.push(d.ko + ' 도발'); }
        if (tag(d, 'DMG_REDUCE') && inTime(d, 'DMG_REDUCE', m)) { f *= tag(d, 'DMG_REDUCE') >= 2 ? 0.72 : 0.92; if (tag(d, 'DMG_REDUCE') >= 2) why.push(d.ko + ' 받는 피해 감소'); }
        if (tag(d, 'DMG_SHARE') && !hasDispel) { f *= kind === 'aoe' ? 0.95 : 0.65; if (kind !== 'aoe') why.push(d.ko + ' 피해 분배'); }
        if (tag(d, 'SHIELD') && inTime(d, 'SHIELD', m)) { f *= 0.92; why.push(d.ko + ' 보호막'); }
        if (tag(d, 'UNDYING') && inTime(d, 'UNDYING', m)) { f *= 0.88; why.push(d.ko + ' 불굴'); }
        if (tag(d, 'REVIVE') && inTime(d, 'REVIVE', m)) { f *= 0.88; why.push(d.ko + ' 부활'); }
        if (tag(d, 'DMG_REDUCE') === 1 && inTime(d, 'DMG_REDUCE', m)) why.push(d.ko + ' 피해 감소');
      });
      var weak = defElems.filter(function (e) { return BEATS[n.e] === e; }).length;
      var ef = 1 + 0.12 * (weak / Math.max(1, defElems.length)) * (kind === 'aoe' ? 1 : 2);
      var dealt = v * f * amp * (kind === 'aoe' ? nukeBuff : 1) * Math.min(ef, 1.2);
      total += dealt;
      if (notes) notes.push({ who: who, n: n, kind: kind, base: v, factor: f, weak: weak, dealt: dealt, why: why });
    });
    // sustained pressure from attackers without big bursts
    var rest = att.filter(function (n) { return n && n.c === 1 && !tag(n, 'NUKE_AOE') && !tag(n, 'NUKE_PICK') && !tag(n, 'BURST_DPS'); }).length;
    total += 0.25 * rest;
    return total;
  }

  function sustain(team, m) {
    var s = 0;
    team.forEach(function (n) {
      if (!n) return;
      if (tag(n, 'HEAL')) s += tag(n, 'HEAL') >= 2 ? 0.35 : 0.15;
      if (tag(n, 'REVIVE') >= 2) s += 0.4;
      if (tag(n, 'TAUNT') && n.c === 2) s += 0.2;
    });
    return Math.min(s, 1.2);
  }

  function rankScore(team) {
    var t = 0, k = 0;
    team.forEach(function (n) { if (n) { t += RANK_VALUE[n.rank] || 1; k++; } });
    return k ? t / k : 0;
  }

  function stunEdge(att, m) {
    // Area stun from a burst that fires before the enemy's bursts delays them.
    return att.some(function (n) { return n && tag(n, 'STUN') >= 2 && (n.b <= 2 || m >= 1); }) ? 0.35 : 0;
  }

  /*
   * Evaluate my (attack) team vs their (defense) team.
   * opts: {mine:{cube,cs17}, theirs:{cube,cs17}, cpMine, cpTheirs, record:{w,l}}
   */
  function evaluate(mine, theirs, opts) {
    opts = opts || {};
    var gm = burstGauge(mine, opts.mine, theirs, opts.theirs);
    var gt = burstGauge(theirs, opts.theirs, mine, opts.mine);
    var m = gt.idx - gm.idx; // >0: I am faster by m half-RL steps
    var notes = [];
    var cm = chain(mine), ct = chain(theirs);
    var myOff = offense(mine, theirs, m, notes, 'me');
    var thOff = offense(theirs, mine, -m, notes, 'them');
    var adv = 0, reasons = [];

    // speed
    var sp = Math.max(-3, Math.min(3, m));
    adv += 0.55 * sp + (m === 0 ? 0.15 : 0);
    if (m >= 2) reasons.push({ good: true, text: '버스트가 1RL 이상 빠름: 상대 버스트 I·II가 제때 못 켜짐' });
    else if (m === 1) reasons.push({ good: true, text: '버스트가 0.5RL 빠름: 상대 버스트 II가 제때 못 켜짐' });
    else if (m === 0) reasons.push({ good: true, text: '버스트 구간 동일: 공격 측이 약 2프레임 먼저 발동' });
    else if (m === -1) reasons.push({ good: false, text: '상대가 0.5RL 빠름: 내 버스트 II가 늦음' });
    else reasons.push({ good: false, text: '상대가 1RL 이상 빠름: 내 버스트 I·II가 늦음' });

    adv += (myOff - thOff) * 0.9;
    adv += (sustain(mine) - sustain(theirs)) * 0.6;
    adv += stunEdge(mine, m) - stunEdge(theirs, -m);
    adv += (rankScore(mine) - rankScore(theirs)) * 0.08;
    if (!cm.valid) { adv -= 4; reasons.push({ good: false, text: '버스트 I·II·III 체인이 완성되지 않음' }); }
    if (!ct.valid) { adv += 2; }

    notes.filter(function (x) { return x.who === 'me'; }).sort(function (a, b) { return b.dealt - a.dealt; }).slice(0, 2).forEach(function (x) {
      var k = x.kind === 'aoe' ? '광역 버스트' : x.kind === 'pick' ? '단일·소수 저격 버스트' : '버스트 딜 모드';
      if (x.factor >= 0.85) reasons.push({ good: true, text: x.n.ko + ' ' + k + '가 거의 그대로 들어감' + (x.weak ? ' (코드 상성 유리 ' + x.weak + '명)' : '') });
      else reasons.push({ good: false, text: x.n.ko + ' ' + k + '가 ' + (x.why.length ? uniq(x.why).join(', ') : '상대 방어 효과') + '에 일부 막힘' });
    });
    var threat = notes.filter(function (x) { return x.who === 'them'; }).sort(function (a, b) { return b.dealt - a.dealt; })[0];
    if (threat) {
      if (threat.factor <= 0.5) reasons.push({ good: true, text: '상대 핵심 딜러 ' + threat.n.ko + '의 버스트를 ' + uniq(threat.why).join(', ') + '(으)로 막음' });
      else if (threat.dealt > 1.6) reasons.push({ good: false, text: '상대 ' + threat.n.ko + ' 버스트를 막을 수단이 약함' });
    }
    if (mine.some(function (n) { return tag(n, 'DISPEL'); }) && theirs.some(function (n) { return tag(n, 'DMG_SHARE') || tag(n, 'INVULN') >= 2; }))
      reasons.push({ good: true, text: '버프 해제로 상대 피해 분배·무적을 지움' });

    // CP / stat penalty
    var cpWarn = null;
    if (opts.cpMine > 0 && opts.cpTheirs > 0) {
      var ratio = opts.cpMine / opts.cpTheirs;
      if (ratio < 0.845) { adv -= 3.5; cpWarn = '전투력이 상대의 ' + Math.round(ratio * 100) + '%: 15.5% 이상 차이 나면 PvP 스탯 패널티가 크게 걸립니다'; }
      else adv += Math.max(-1, Math.min(1.5, (ratio - 1) * 8));
    }
    if (opts.record && (opts.record.w || opts.record.l)) {
      adv += Math.max(-3, Math.min(3, (opts.record.w - opts.record.l) * 0.9));
    }
    // Hidden stats (cubes, overload, skill levels, crits) keep any matchup from being certain:
    // the estimate is capped at 92% / floored at 8%.
    var p = 0.5 + 0.42 * Math.tanh(adv / 3.2);
    return { p: p, adv: adv, m: m, gaugeMine: gm, gaugeTheirs: gt, reasons: reasons, cpWarn: cpWarn, chainMine: cm, chainTheirs: ct };
  }

  // Place a set of 5 into P1..P5: link/taunt tank in front (non-SG enemies fire at P1 first),
  // a sturdy unit at P5 when the enemy has shotguns or the attacker side faces snipers.
  function arrange(units, theirs) {
    var list = units.slice();
    function tankScore(n) {
      return (n.link ? 6 : 0) + (tag(n, 'TAUNT') ? 4 : 0) + (n.c === 2 ? 3 : 0) + (tag(n, 'DMG_SHARE') ? 1 : 0) - (tag(n, 'NUKE_AOE') || tag(n, 'NUKE_PICK') ? 2 : 0);
    }
    list.sort(function (a, b) { return tankScore(b) - tankScore(a); });
    var p1 = list.shift();
    var oppSG = theirs.some(function (n) { return n && n.w === 'SG'; });
    var p5 = null;
    if (oppSG) { p5 = list.shift(); }
    // rest: supporters in the middle, damage dealers protected
    list.sort(function (a, b) { return (b.c === 3) - (a.c === 3); });
    var out = [p1].concat(list);
    if (p5) out.push(p5);
    while (out.length < 5) out.push(null);
    return out.slice(0, 5);
  }

  function unitValue(n) {
    var v = RANK_VALUE[n.rank] || 1;
    var t = n.t || {};
    if (t.NUKE_AOE) v += 2 + Math.min(3, t.NUKE_AOE / 300);
    if (t.NUKE_PICK) v += 1.5;
    if (t.BURST_DPS) v += 1;
    if (t.INVULN >= 2) v += 3;
    if (t.TAUNT >= 2) v += 1.5;
    if (t.DISPEL) v += 1.5;
    if (t.STUN >= 2) v += 1;
    if (n.link) v += 1.5;
    v += ((n.g && n.g[2]) || 0) / 15;
    return v;
  }

  function combos(arr, k) {
    var out = [];
    (function rec(start, acc) {
      if (acc.length === k) { out.push(acc.slice()); return; }
      for (var i = start; i < arr.length; i++) { acc.push(arr[i]); rec(i + 1, acc); acc.pop(); }
    })(0, []);
    return out;
  }

  /*
   * Search attack teams from `pool` (array of nikke objects) against `theirs`.
   * opts as evaluate + {top:5, recordFor:function(myIds)->{w,l}, poolSize:{1:9,2:9,3:11}}
   */
  function recommend(pool, theirs, opts) {
    opts = opts || {};
    var size = opts.poolSize || { 1: 9, 2: 9, 3: 11 };
    var theirIds = {};
    theirs.forEach(function (n) { if (n) theirIds[n.id] = 1; });
    var byPhase = { 0: [], 1: [], 2: [], 3: [] };
    pool.forEach(function (n) { if (byPhase[n.b]) byPhase[n.b].push(n); });
    // rank candidates by solo value + how well each answers this defense
    function solo(n) {
      var dummy = [n, null, null, null, null];
      return unitValue(n) + offense(dummy, theirs, 0, null, 'me') * 1.5;
    }
    [1, 2, 3].forEach(function (p) {
      byPhase[p] = byPhase[p].map(function (n) { return { n: n, s: solo(n) }; })
        .sort(function (a, b) { return b.s - a.s; }).slice(0, size[p]).map(function (x) { return x.n; });
    });
    var flex = byPhase[0].slice(0, 2);
    var shapes = [[1, 1, 3], [1, 2, 2], [2, 1, 2], [2, 2, 1], [1, 3, 1], [1, 1, 2, 'flex'], [1, 2, 1, 'flex']];
    var seen = {}, results = [];
    shapes.forEach(function (sh) {
      if (sh[3] && !flex.length) return;
      var c1 = combos(byPhase[1], sh[0]), c2 = combos(byPhase[2], sh[1]), c3 = combos(byPhase[3], sh[2]);
      var fx = sh[3] ? flex.map(function (f) { return [f]; }) : [[]];
      c1.forEach(function (a) { c2.forEach(function (b) { c3.forEach(function (c) { fx.forEach(function (d) {
        var units = a.concat(b, c, d);
        if (units.length !== 5) return;
        var key = units.map(function (u) { return u.id; }).sort().join(',');
        if (seen[key]) return; seen[key] = 1;
        var team = arrange(units, theirs);
        var o = Object.assign({}, opts);
        o.record = opts.recordFor ? opts.recordFor(team) : null;
        var ev = evaluate(team, theirs, o);
        results.push({ team: team, ev: ev, key: key });
      }); }); }); });
    });
    results.sort(function (x, y) { return y.ev.adv - x.ev.adv; });
    // diversify: do not return near-duplicates (4 of 5 identical)
    var picked = [];
    for (var i = 0; i < results.length && picked.length < (opts.top || 5); i++) {
      var r = results[i], ids = r.key.split(',');
      var dup = picked.some(function (q) { var qi = q.key.split(','); return ids.filter(function (x) { return qi.indexOf(x) >= 0; }).length >= 4; })
        || picked.filter(function (q) { var qi = q.key.split(','); return ids.filter(function (x) { return qi.indexOf(x) >= 0; }).length >= 3; }).length >= 2;
      if (!dup) picked.push(r);
    }
    return { list: picked, searched: results.length };
  }

  /* ------------------------------------------------------------------
   * Data-driven layer: simulated meta matchups (nikke-synergy.com, 40 fights each)
   * + character strength weights fitted on them (Bradley-Terry) + similar-matchup lookup.
   * Cross-validated on opponents the model never saw: 81.6% correct (see meta.cv).
   * ------------------------------------------------------------------ */
  var META = null;
  var OUTCOME = { win: 1, even: 0.5, hard: 0.25, build: 0, never: 0 };
  var OUTCOME_KO = { win: '그대로 이김 (36~40승)', even: '호각 (16~35승)', hard: '결정타 없음 (그대로는 열세)', build: '그대로는 패배, 육성하면 이김', never: '육성해도 못 이김' };
  function loadMeta(meta) { META = meta; return META; }
  function idSet(team) { var s = {}; team.forEach(function (n) { if (n) s[n.id || n] = 1; }); return s; }
  function overlap(team, ids) { var s = team.__set || idSet(team), k = 0; ids.forEach(function (i) { if (i && s[i]) k++; }); return k; }
  function withSet(team) { var t = team.slice(); t.__set = idSet(team); return t; } /* 같은 덱으로 여러 번 비교할 때 id 집합을 한 번만 만듦 */
  function strength(team) { var t = 0; team.forEach(function (n) { if (n && META.w[n.id]) t += META.w[n.id]; }); return t; }
  function metaTeam(key) { return META.teams[key].ids.map(function (i) { return i ? get(i) : null; }); }

  function matchMeta(team, min) {
    var out = [];
    Object.keys(META.teams).forEach(function (k) {
      var o = overlap(team, META.teams[k].ids);
      if (o >= (min || 3)) out.push({ key: k, overlap: o, label: META.teams[k].label, pick: META.teams[k].pick });
    });
    return out.sort(function (a, b) { return b.overlap - a.overlap || b.pick - a.pick; });
  }

  function similarResults(mine, theirs) {
    var num = 0, den = 0, used = [], keys = Object.keys(META.teams);
    mine = mine.__set ? mine : withSet(mine); theirs = theirs.__set ? theirs : withSet(theirs);
    var SB = {}; keys.forEach(function (b) { SB[b] = overlap(theirs, META.teams[b].ids) / 5; });
    keys.forEach(function (a) {
      var sa = overlap(mine, META.teams[a].ids) / 5; if (sa < 0.4) return;
      keys.forEach(function (b) {
        if (a === b) return;
        var sb = SB[b]; if (sb < 0.4) return;
        var r = META.results[a + '>' + b]; if (!r) return;
        var w = sa * sa * sb * sb;
        num += w * OUTCOME[r.r]; den += w;
        used.push({ a: a, b: b, w: w, r: r.r });
      });
    });
    used.sort(function (x, y) { return y.w - x.w; });
    return den ? { k: num / den, den: den, used: used.slice(0, 4) } : null;
  }

  /* opts: {cpMine, cpTheirs, record:{w,l}} */
  function predict(mine, theirs, opts) {
    opts = opts || {};
    mine = withSet(mine); theirs = theirs.__set ? theirs : withSet(theirs);
    var z = strength(mine) - strength(theirs);
    var kn = similarResults(mine, theirs);
    if (kn) z += META.alpha * (kn.k - 0.5) * Math.min(1, kn.den);
    var exact = null;
    var am = matchMeta(mine, 5)[0], bm = matchMeta(theirs, 5)[0];
    if (am && bm && am.key !== bm.key) {
      var r = META.results[am.key + '>' + bm.key];
      if (r) exact = { r: r.r, text: OUTCOME_KO[r.r], score: r.s || null, tip: r.tip || null, a: am.key, b: bm.key, f: r.f || null };
    }
    var cpWarn = null;
    if (opts.cpMine > 0 && opts.cpTheirs > 0) {
      var ratio = opts.cpMine / opts.cpTheirs;
      if (ratio < 0.845) { z -= 3; cpWarn = '전투력이 상대의 ' + Math.round(ratio * 100) + '%입니다. 약 15.5% 넘게 낮으면 PvP 스탯 패널티가 크게 걸립니다.'; }
      else z += Math.max(-0.8, Math.min(0.8, (ratio - 1) * 6));
    }
    if (opts.record && (opts.record.w || opts.record.l)) z += Math.max(-3, Math.min(3, (opts.record.w - opts.record.l) * 0.9));
    var known = mine.filter(function (n) { return n && META.w[n.id] !== undefined; }).length;
    var p = 1 / (1 + Math.exp(-z));
    // How close this matchup is to one that was actually simulated.
    var mineNear = (matchMeta(mine, 1)[0] || { overlap: 0 }).overlap, theirNear = (matchMeta(theirs, 1)[0] || { overlap: 0 }).overlap;
    var level = exact ? 'sim' : (mineNear >= 4 && theirNear >= 4) ? 'near' : 'est';
    if (level === 'est') p = 0.5 + (p - 0.5) * 0.7; // untested combination: shrink toward a coin flip
    if (exact) {
      var simP = { win: 0.95, even: 0.6, hard: 0.35, build: 0.2, never: 0.05 }[exact.r];
      if (exact.r === 'build' && exact.score) simP = Math.max(0.03, exact.score[0] / 40);
      p = Math.max(0.02, Math.min(0.98, simP + (p - 0.5) * 0.1));
    }
    return { p: p, z: z, kn: kn, exact: exact, cpWarn: cpWarn, known: known, level: level, basis: exact ? 'sim' : kn ? 'similar' : 'strength' };
  }

  // Candidate attack teams: proven meta teams, the same teams with missing/replaceable members swapped
  // for owned units of the same burst phase, and a best-strength team built from the roster.
  function recommendTeams(pool, theirs, opts) {
    opts = opts || {};
    var own = {}; pool.forEach(function (n) { own[n.id] = n; });
    var theirKey = (matchMeta(theirs, 5)[0] || {}).key;
    var cands = [], seen = {};
    function push(team, src, base) {
      if (team.some(function (n) { return !n; })) return;
      var key = team.map(function (n) { return n.id; }).slice().sort().join(',');
      if (seen[key]) return; seen[key] = 1;
      if (!chain(team).valid) return;
      var o = Object.assign({}, opts); o.record = opts.recordFor ? opts.recordFor(team) : null;
      var pr = predict(team, theirs, o);
      var missing = team.filter(function (n) { return !own[n.id]; });
      cands.push({ team: team, pr: pr, src: src, base: base, missing: missing, key: key });
    }
    function bestFill(team, slot, base) {
      var cur = team[slot], phase = cur ? cur.b : 0, best = null;
      pool.forEach(function (n) {
        if (n.b !== phase && !(phase === 0) && n.b !== 0) return;
        if (team.some(function (t) { return t && t.id === n.id; })) return;
        var t2 = team.slice(); t2[slot] = n;
        var s = strength(t2) + (similarResults(t2, theirs) || { k: 0.5 }).k * META.alpha;
        if (!best || s > best.s) best = { s: s, n: n };
      });
      return best ? best.n : null;
    }
    Object.keys(META.teams).forEach(function (k) {
      if (k === theirKey) return;
      var base = metaTeam(k);
      if (base.some(function (n) { return !n; })) return;
      push(base, 'meta', k);
      // fill members the player does not own
      var filled = base.slice();
      for (var i = 0; i < 5; i++) if (!own[filled[i].id]) { var f = bestFill(filled, i, k); if (f) filled[i] = f; }
      push(filled, 'variant', k);
      // single swaps of owned members
      for (var j = 0; j < 5; j++) { var t3 = filled.slice(); var g = bestFill(t3, j, k); if (g) { t3[j] = g; push(t3, 'variant', k); } }
    });
    // pure roster build: top-weight unit per needed phase, then fill
    var byW = pool.slice().sort(function (a, b) { return ((META.w[b.id] || 0) + RANK_VALUE[b.rank] / 100) - ((META.w[a.id] || 0) + RANK_VALUE[a.rank] / 100); });
    [[1, 1, 3], [1, 2, 2], [2, 1, 2]].forEach(function (shape) {
      var pick = [], need = { 1: shape[0], 2: shape[1], 3: shape[2] };
      byW.forEach(function (n) { if (need[n.b] > 0) { pick.push(n); need[n.b]--; } });
      if (pick.length === 5) push(arrange(pick, theirs), 'roster', null);
    });
    var LV = { sim: 3, near: 2, est: 1 };
    function rankKey(c) { return (c.pr.exact && c.pr.exact.r === 'win' ? 3 : c.pr.level === 'near' && c.pr.p >= 0.7 ? 2 : 1) * 10 + c.pr.p; }
    cands.sort(function (a, b) { return (b.missing.length === 0) - (a.missing.length === 0) || rankKey(b) - rankKey(a); });
    var owned = cands.filter(function (c) { return !c.missing.length; });
    var picked = [];
    owned.forEach(function (c) {
      if (picked.length >= (opts.top || 5)) return;
      var ids = c.key.split(',');
      if (picked.some(function (q) { var qk = q.key.split(","); return ids.filter(function (x) { return qk.indexOf(x) >= 0; }).length >= 4; })) return;
      picked.push(c);
    });
    var goals = cands.filter(function (c) { return c.src === 'meta' && c.missing.length && c.missing.length <= 2; })
      .sort(function (a, b) { return rankKey(b) - rankKey(a); }).slice(0, 3);
    return { list: picked, goals: goals, searched: cands.length, owned: owned }; /* owned: 보유 니케로만 된 후보 전체(점수순) — 스페셜 아레나 3덱 배치에 씀 */
  }

  var api = { load: load, get: get, burstGauge: burstGauge, evaluate: evaluate, recommend: recommend, arrange: arrange, chain: chain,
    loadMeta: loadMeta, predict: predict, withSet: withSet, recommendTeams: recommendTeams, matchMeta: matchMeta, metaTeam: metaTeam, strength: strength,
    OUTCOME_KO: OUTCOME_KO,
    WINDOWS: WINDOWS, ELEMENTS: ELEMENTS, CLASSES: CLASSES, BEATS: BEATS, CUBES: CUBES, RANK_VALUE: RANK_VALUE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NikkeEngine = api;
})(typeof window !== 'undefined' ? window : this);
