/*
 * DOROSYNC 아레나 카운터 엔진 (DOM 없음 · 브라우저 window.NikkeEngine / Node require 둘 다 가능)
 *
 * 승률 예측
 *   1) 내 덱·상대 덱이 시뮬레이션된 메타 조합과 똑같으면 → 그 40전 결과를 그대로 씀 (level 'sim')
 *   2) 아니면 학습 모델(tools/arena/train.py):
 *        z = Σ캐릭터 강도 차이 + β·PvP 티어 차이 + 스킬 태그 상성 + α·(비슷한 매치업 평균 − 0.5)
 *        승률 = sigmoid(z / T)   — T는 검증에서 구한 과신 보정값(한쪽이 메타 조합이면 T1, 둘 다 처음이면 T2)
 *   3) 전투력 차이와 내 실전 기록은 마지막에 한 번 반영 (시뮬레이션 결과에도 똑같이)
 * 버스트 수급(burstGauge)은 nikke-deck.com 계산식을 옮긴 것. 예측에는 덱 특징 하나로만 들어가고, 화면에는 참고로 표시.
 */
(function (root) {
  'use strict';
  var WINDOWS = ['2RL', '2.5RL', '3RL', '3.5RL', '4RL'];
  var ELEMENTS = { 1: '작열', 2: '풍압', 3: '철갑', 4: '전격', 5: '수냉' };
  var RANK_VALUE = { UNBALANCED: 12, SSS: 10, SS: 8, S: 6, A: 4, B: 2, 'N/A': 1 };
  var CUBES = { none: 0, q1: 2.33, q3: 3.5, q7: 4.66 };
  var ANIS_STAR = 'c017', FEED_UNIT = 3.55;
  var STAR_RATIO = { c017: 6, c821: 4.5, c232: 8, c183: 2.5, c062: 4, c811: 4.5, c261: 2, c290: 1.704, c582: 1.704, c225: 2, c230: 2, c094: 6, c851: 5, c302: 1, c511: 1.5 };

  var byId = {}, META = null, MODEL = null, IJ = [];
  function tag(n, t) { return (n && n.t && n.t[t]) || 0; }

  function load(data) { byId = {}; data.nikkes.forEach(function (n) { byId[n.id] = n; }); return byId; }
  function get(id) { return byId[id] || null; }

  /* ---------- 버스트 수급 (nikke-deck.com 방식): 구간별 게이지 %, 처음 100%를 넘는 구간이 풀버스트 시점 ---------- */
  function burstGauge(team, side, opp, oppSide) {
    side = side || {}; oppSide = oppSide || {};
    var cube = CUBES[side.cube] || 0, cs17 = !!side.cs17;
    var arr = function (n, k) { return (cs17 && n[k + '_17']) || n[k]; };
    var gen = function (n) { return (cs17 && n.g17) || n.g; };
    var hasStar = team.some(function (n) { return n && n.id === ANIS_STAR; });
    var linked = opp && team.some(function (n) { return n && n.link; });
    var total = [];
    for (var e = 0; e < 5; e++) {
      var r = 0;
      team.forEach(function (n) {
        if (!n) return;
        var c = gen(n)[e] || 0;
        if (cube) c += c * cube / 100;
        if (hasStar && n.id !== ANIS_STAR) c += 0.084 * (STAR_RATIO[n.id] !== undefined ? STAR_RATIO[n.id] : (n.w === 'RL' ? 4 : 1)) * (arr(n, 'h1')[e] || 0);
        r += c;
      });
      if (linked) { /* 자칼 링크: 링크된 자리가 맞은 탄 10발마다 게이지 */
        var hits = 0, o17 = !!oppSide.cs17;
        opp.forEach(function (o) {
          if (!o) return;
          var h1 = ((o17 && o.h1_17) || o.h1)[e] || 0, h2 = ((o17 && o.h2_17) || o.h2)[e] || 0;
          var slot = function (s, v) { return team[s] && team[s].link ? v : 0; };
          if (o.w === 'SR') hits += slot(4, h1); else { hits += slot(0, h1); if (o.w === 'RL') hits += slot(1, Math.max(0, h2 - h1)); }
        });
        r += Math.floor(hits / 10) * FEED_UNIT;
      }
      total.push(+r.toFixed(2));
    }
    var idx = 5;
    for (var k = 0; k < 5; k++) if (total[k] >= 100) { idx = k; break; }
    return { total: total, idx: idx, label: idx < 5 ? WINDOWS[idx] : '4RL 초과' };
  }

  /* 버스트 Ⅰ·Ⅱ·Ⅲ 체인이 되는지 (b=0 은 아무 단계나 가능한 니케) */
  function chain(team) {
    var c = { 0: 0, 1: 0, 2: 0, 3: 0 };
    team.forEach(function (n) { if (n) c[n.b] = (c[n.b] || 0) + 1; });
    var miss = [1, 2, 3].filter(function (p) { return !c[p]; });
    return { counts: c, valid: miss.length <= c[0] };
  }

  /* P1~P5 배치: 샷건이 아닌 적은 P1부터 쏘므로 링크·도발·방어형을 앞에, 상대에 샷건이 있으면 튼튼한 니케를 P5에 */
  function arrange(units, theirs) {
    var list = units.slice();
    var tank = function (n) { return (n.link ? 6 : 0) + (tag(n, 'TAUNT') ? 4 : 0) + (n.c === 2 ? 3 : 0) + (tag(n, 'DMG_SHARE') ? 1 : 0) - (tag(n, 'NUKE_AOE') || tag(n, 'NUKE_PICK') ? 2 : 0); };
    list.sort(function (a, b) { return tank(b) - tank(a); });
    var p1 = list.shift(), p5 = theirs.some(function (n) { return n && n.w === 'SG'; }) ? list.shift() : null;
    list.sort(function (a, b) { return (b.c === 3) - (a.c === 3); });
    var out = [p1].concat(list); if (p5) out.push(p5);
    return out.slice(0, 5);
  }

  /* ---------- 학습 모델 ---------- */
  var OUTCOME_KO = { win: '그대로 이김 (40전 중 36승 이상)', even: '호각 (16~35승)', hard: '열세 (육성해도 결정타 없음)', build: '그대로는 패배, 육성하면 이김', never: '패배 (육성해도 못 이김)' };
  /* 40전 결과 구분 → 그대로 싸웠을 때 승률. train.py 의 target() 과 같아야 함 */
  function outcomeP(r) {
    if (r.r === 'build' && r.s) return Math.max(0.03, Math.min(0.45, r.s[0] / 40));
    return { win: 0.95, even: 0.55, hard: 0.2, build: 0.15, never: 0.07 }[r.r];
  }
  function loadMeta(meta) {
    META = meta; MODEL = meta.model; IJ = [];
    var K = MODEL.mu.length;
    for (var i = 0; i < K; i++) for (var j = i + 1; j < K; j++) IJ.push([i, j]);
    META.keys = Object.keys(META.teams);
    META.keys.forEach(function (k) { var s = {}; META.teams[k].ids.forEach(function (id) { if (id) s[id] = 1; }); META.teams[k].set = s; });
    return META;
  }
  /* 덱 요약: id 집합, 강도 합, 티어 합, 표준화한 특징(태그 수·RL/SR 수·방어형 수·버스트 수급) — 한 번 만들어 덱에 붙여 둠 */
  function prep(team) {
    if (team.__p) return team.__p;
    var set = {}, w = 0, rk = 0, known = 0, f = MODEL.mu.map(function () { return 0; }), T = MODEL.tags.length;
    team.forEach(function (n) {
      if (!n) return;
      set[n.id] = 1; rk += (RANK_VALUE[n.rank] || 1) / 10;
      if (MODEL.w[n.id] !== undefined) { w += MODEL.w[n.id]; known++; }
      for (var j = 0; j < T; j++) if (tag(n, MODEL.tags[j])) f[j]++;
      if (n.w === 'RL' || n.w === 'SR') f[T]++;
      if (n.c === 2) f[T + 1]++;
      f[T + 2] += ((n.g && n.g[2]) || 0) / 40;
    });
    for (var i = 0; i < f.length; i++) f[i] = (f[i] - MODEL.mu[i]) / MODEL.sd[i];
    var ov = {}, best = 0, exact = null;
    META.keys.forEach(function (k) { var o = 0, s = META.teams[k].set; for (var id in set) if (s[id]) o++; ov[k] = o; if (o > best) best = o; if (o === 5) exact = k; });
    var p = { set: set, w: w, rk: rk, known: known, f: f, ov: ov, near: best, exact: exact };
    try { Object.defineProperty(team, '__p', { value: p, enumerable: false }); } catch (e) { /* 얼린 배열 */ }
    return p;
  }
  function matchMeta(team, min) {
    var p = prep(team), out = [];
    META.keys.forEach(function (k) { if (p.ov[k] >= (min || 3)) out.push({ key: k, overlap: p.ov[k], label: META.teams[k].label, pick: META.teams[k].pick }); });
    return out.sort(function (a, b) { return b.overlap - a.overlap || b.pick - a.pick; });
  }
  function metaTeam(key) { return META.teams[key].ids.map(function (i) { return i ? get(i) : null; }); }

  /* 비슷한 매치업: 내 덱과 2명 이상 겹치는 조합 a, 상대와 2명 이상 겹치는 조합 b 의 결과를 겹침 정도로 가중 평균 */
  function similar(A, B) {
    var num = 0, den = 0, used = [];
    META.keys.forEach(function (a) {
      var sa = A.ov[a] / 5; if (sa < 0.4) return;
      META.keys.forEach(function (b) {
        if (a === b) return;
        var sb = B.ov[b] / 5; if (sb < 0.4) return;
        var r = META.results[a + '>' + b]; if (!r) return;
        var w = sa * sa * sb * sb; num += w * outcomeP(r); den += w; used.push({ a: a, b: b, w: w, r: r.r });
      });
    });
    if (!den) return null;
    used.sort(function (x, y) { return y.w - x.w; });
    return { k: num / den, den: den, used: used.slice(0, 3) };
  }
  /* 모델 점수(로짓, 보정 전)와 그 구성 */
  function score(mine, theirs) {
    var A = prep(mine), B = prep(theirs), v = MODEL.v, tx = 0;
    for (var q = 0; q < IJ.length; q++) { var i = IJ[q][0], j = IJ[q][1]; tx += v[q] * (A.f[i] * B.f[j] - A.f[j] * B.f[i]); }
    var kn = similar(A, B);
    var parts = { str: (A.w - B.w) + MODEL.beta * (A.rk - B.rk), skill: tx, sim: kn ? MODEL.alpha * (kn.k - 0.5) * Math.min(1, kn.den) : 0 };
    return { z: parts.str + parts.skill + parts.sim, parts: parts, kn: kn, A: A, B: B };
  }
  var sig = function (z) { return 1 / (1 + Math.exp(-z)); }, lgt = function (p) { return Math.log(p / (1 - p)); };

  /* opts: { cpMine, cpTheirs, record: {w, l} } */
  function predict(mine, theirs, opts) {
    opts = opts || {};
    var s = score(mine, theirs), A = s.A, B = s.B, exact = null, p, level;
    if (A.exact && B.exact && A.exact !== B.exact) {
      var r = META.results[A.exact + '>' + B.exact];
      if (r) exact = { r: r.r, text: OUTCOME_KO[r.r], score: r.s || null, tip: r.tip || null, a: A.exact, b: B.exact, f: r.f || null };
    }
    var T = (A.exact || B.exact) ? MODEL.T1 : MODEL.T2;
    if (exact) { p = outcomeP(exact); level = 'sim'; }
    else { p = sig(s.z / T); level = (A.near >= 4 && B.near >= 4) ? 'near' : 'est'; }
    var base = p, cpWarn = null;
    /* 전투력: 근거 데이터가 없어 경험칙으로만 반영. 약 15.5% 넘게 낮으면 스탯 패널티가 크게 걸린다고 알려져 있음 */
    if (opts.cpMine > 0 && opts.cpTheirs > 0) {
      var ratio = opts.cpMine / opts.cpTheirs, adj = Math.max(-0.93, Math.min(0.8, (ratio - 1) * 6));
      if (ratio < 0.845) { adj -= 2.5; cpWarn = '전투력이 상대의 ' + Math.round(ratio * 100) + '%입니다. 약 15.5% 넘게 낮으면 PvP 스탯 패널티가 크게 걸립니다.'; }
      p = sig(lgt(p) + adj);
    }
    /* 실전 보정: 내 실전 기록 전체로 구한 치우침(로짓). 시뮬레이션과 실전 육성·운영 차이를 메움 */
    if (opts.bias) p = sig(lgt(Math.max(0.02, Math.min(0.98, p))) + opts.bias);
    /* 같은 매치업 내 기록: 예측을 4판짜리 사전 기록으로 보고 실제 승패를 더함 */
    var rec = opts.record;
    if (rec && (rec.w || rec.l)) p = (p * 4 + (rec.w || 0)) / (4 + (rec.w || 0) + (rec.l || 0));
    p = Math.max(0.02, Math.min(0.98, p));
    return { p: p, base: base, level: level, exact: exact, kn: s.kn, known: A.known, cpWarn: cpWarn,
      parts: { str: s.parts.str / T, skill: s.parts.skill / T, sim: s.parts.sim / T } };
  }

  /* 후보 공격 덱: 검증된 메타 조합, 없는 니케를 보유 니케로 채운 변형, 한 자리씩 바꾼 변형, 보유 니케 강도순 조합 */
  function recommendTeams(pool, theirs, opts) {
    opts = opts || {};
    var own = {}; pool.forEach(function (n) { own[n.id] = n; });
    var theirKey = prep(theirs).exact, cands = [], seen = {};
    function push(team, src, base) {
      if (team.some(function (n) { return !n; })) return;
      var key = team.map(function (n) { return n.id; }).sort().join(',');
      if (seen[key]) return; seen[key] = 1;
      if (!chain(team).valid) return;
      var pr = predict(team, theirs, { cpMine: opts.cpFor ? opts.cpFor(team) : 0, cpTheirs: opts.cpTheirs || 0, record: opts.recordFor ? opts.recordFor(team) : null, bias: opts.bias || 0 });
      cands.push({ team: team, pr: pr, src: src, base: base, missing: team.filter(function (n) { return !own[n.id]; }), key: key });
    }
    function bestFill(team, slot) {
      var phase = team[slot].b, best = null;
      pool.forEach(function (n) {
        if (phase !== 0 && n.b !== 0 && n.b !== phase) return;
        if (team.some(function (t) { return t.id === n.id || (t.bl && t.bl === n.bl); })) return;
        var t2 = team.slice(); t2[slot] = n;
        var z = score(t2, theirs).z;
        if (!best || z > best.z) best = { z: z, n: n };
      });
      return best ? best.n : null;
    }
    META.keys.forEach(function (k) {
      if (k === theirKey) return;
      var base = metaTeam(k); if (base.some(function (n) { return !n; })) return;
      push(base, 'meta', k);
      var filled = base.slice();
      for (var i = 0; i < 5; i++) if (!own[filled[i].id]) { var f = bestFill(filled, i); if (f) filled[i] = f; }
      push(filled, 'variant', k);
      for (var j = 0; j < 5; j++) { var g = bestFill(filled, j); if (g) { var t3 = filled.slice(); t3[j] = g; push(t3, 'variant', k); } }
    });
    var val = function (n) { return (MODEL.w[n.id] || 0) + MODEL.beta * (RANK_VALUE[n.rank] || 1) / 10; };
    var byW = pool.slice().sort(function (a, b) { return val(b) - val(a); });
    [[1, 1, 3], [1, 2, 2], [2, 1, 2]].forEach(function (shape) {
      var pick = [], need = { 1: shape[0], 2: shape[1], 3: shape[2] }, bl = {};
      byW.forEach(function (n) { if (need[n.b] > 0 && !(n.bl && bl[n.bl])) { pick.push(n); need[n.b]--; if (n.bl) bl[n.bl] = 1; } });
      if (pick.length === 5) push(arrange(pick, theirs), 'roster', null);
    });
    /* 순위: 시뮬레이션으로 이긴 조합 > 검증 조합과 비슷하고 70% 이상 > 나머지, 같은 묶음 안에서는 승률순 */
    var tier = function (c) { return c.pr.exact && c.pr.exact.r === 'win' ? 3 : c.pr.level === 'near' && c.pr.p >= 0.7 ? 2 : 1; };
    var by = function (a, b) { return tier(b) - tier(a) || b.pr.p - a.pr.p; };
    /* 보여줄 추천은 서로 달라야 쓸모가 있음: 4명 이상 겹치는 덱은 빼고, 한 니케는 추천 목록에 최대 2번까지만 */
    var owned = cands.filter(function (c) { return !c.missing.length; }).sort(by), picked = [], used = {};
    var who = function (n) { return n.bl || n.id; };
    [2, 99].forEach(function (cap) {
      owned.forEach(function (c) {
        if (picked.length >= (opts.top || 5) || picked.indexOf(c) >= 0) return;
        var ids = c.key.split(',');
        if (picked.some(function (q) { var qk = q.key.split(','); return ids.filter(function (x) { return qk.indexOf(x) >= 0; }).length >= 4; })) return;
        if (c.team.some(function (n) { return (used[who(n)] || 0) >= cap; })) return;
        picked.push(c); c.team.forEach(function (n) { used[who(n)] = (used[who(n)] || 0) + 1; });
      });
    });
    picked.sort(by);
    var goals = cands.filter(function (c) { return c.src === 'meta' && c.missing.length && c.missing.length <= 2; }).sort(by).slice(0, 3);
    return { list: picked, goals: goals, searched: cands.length, owned: owned };
  }

  /* ---------- 방어 덱 ----------
     공격하는 쪽은 내 방어 덱을 보고 카운터를 골라 오므로 "가장 잘 먹히는 공격 덱에도 버티는가"를 중심으로 봄.
     공격 후보 = 시뮬레이션 메타 조합 21개(채용률 가중). p = 그 공격 덱이 이길 확률(predict(공격, 방어)) */
  function defenseEval(team, opts) {
    opts = opts || {};
    var mineKey = prep(team).exact, rows = [], wsum = 0, mean = 0;
    META.keys.forEach(function (k) {
      if (k === mineKey) return;
      var A = metaTeam(k); if (A.some(function (n) { return !n; })) return;
      var p = predict(A, team, { bias: opts.bias || 0 }).p, w = (META.teams[k].pick || 0) + 5;
      rows.push({ key: k, p: p, w: w }); wsum += w; mean += w * p;
    });
    rows.sort(function (a, b) { return b.p - a.p; });
    mean = wsum ? mean / wsum : 0.5;
    var worst = rows[0] || { p: 0.5 }, top3 = rows.slice(0, 3);
    var counter = top3.reduce(function (a, r) { return a + r.p; }, 0) / Math.max(1, top3.length);
    /* 점수: 상위 카운터 3개 평균(공격 측이 고를 수 있는 위협) 60% + 채용률 가중 평균 40%. 낮을수록 좋은 방어 */
    return { attack: 0.6 * counter + 0.4 * mean, worst: worst, mean: mean, counter: counter, rows: rows };
  }
  function defenseTeams(pool, opts) {
    opts = opts || {};
    var own = {}; pool.forEach(function (n) { own[n.id] = n; });
    var val = function (n) { return (MODEL.w[n.id] || 0) + MODEL.beta * (RANK_VALUE[n.rank] || 1) / 10; };
    var cands = [], seen = {};
    function push(team, src, base) {
      if (team.some(function (n) { return !n; }) || !chain(team).valid) return;
      var key = team.map(function (n) { return n.id; }).sort().join(','); if (seen[key]) return; seen[key] = 1;
      var bl = {}; if (team.some(function (n) { var k = n.bl || n.id; if (bl[k]) return true; bl[k] = 1; return false; })) return;
      cands.push({ team: team, key: key, src: src, base: base, missing: team.filter(function (n) { return !own[n.id]; }), ev: defenseEval(team, opts) });
    }
    function fill(team, slot) {
      var phase = team[slot].b, best = null;
      pool.forEach(function (n) {
        if (phase !== 0 && n.b !== 0 && n.b !== phase) return;
        if (team.some(function (t) { return t.id === n.id || (t.bl && t.bl === n.bl); })) return;
        if (!best || val(n) > val(best)) best = n;
      });
      return best;
    }
    META.keys.forEach(function (k) {
      var base = metaTeam(k); if (base.some(function (n) { return !n; })) return;
      push(base, 'meta', k);
      var f = base.slice(); for (var i = 0; i < 5; i++) if (!own[f[i].id]) { var g = fill(f, i); if (g) f[i] = g; }
      push(f, 'variant', k);
      for (var j = 0; j < 5; j++) { var h = fill(f, j); if (h) { var t = f.slice(); t[j] = h; push(t, 'variant', k); } }
    });
    var byW = pool.slice().sort(function (a, b) { return val(b) - val(a); });
    [[1, 1, 3], [1, 2, 2], [2, 1, 2], [2, 2, 1]].forEach(function (shape) {
      var pick = [], need = { 1: shape[0], 2: shape[1], 3: shape[2] }, bl = {};
      byW.forEach(function (n) { if (need[n.b] > 0 && !(n.bl && bl[n.bl])) { pick.push(n); need[n.b]--; if (n.bl) bl[n.bl] = 1; } });
      if (pick.length === 5) push(arrange(pick, []), 'roster', null);
    });
    /* 보유 니케가 적으면(스크린샷으로만 아는 15명 등) 모든 5명 조합도 평가 */
    if (opts.exhaustive && pool.length <= 18) {
      var ids = pool;
      (function rec(st0, acc) { if (acc.length === 5) { push(arrange(acc.slice(), []), 'roster', null); return; } for (var i = st0; i < ids.length; i++) { acc.push(ids[i]); rec(i + 1, acc); acc.pop(); } })(0, []);
    }
    cands.sort(function (a, b) { return a.ev.attack - b.ev.attack; });
    return { all: cands, owned: cands.filter(function (c) { return !c.missing.length; }) };
  }
  /* 스페셜 아레나 방어 3덱: 니케가 겹치지 않게, 공격 측이 2승할 확률이 가장 낮은 조합(각 덱의 상위 카운터 기준) */
  function defenseSA(cands) {
    /* 니케(캐릭터) 집합을 비트마스크로: 겹침 검사를 빠르게. 상위 카운터 기준 승률(counter)이 낮은 순으로 훑고 가지치기 */
    var idx = {}, n = 0, C = cands.slice().sort(function (a, b) { return a.ev.counter - b.ev.counter; }).slice(0, 2500);
    var mask = C.map(function (c) { var m = 0n; c.team.forEach(function (u) { var k = u.bl || u.id; if (idx[k] === undefined) idx[k] = BigInt(n++); m |= 1n << idx[k]; }); return m; });
    var two = function (a, b, c) { return a * b + a * c + b * c - 2 * a * b * c; }, best = null;
    for (var i = 0; i < C.length; i++) {
      var a = C[i].ev.counter; if (best && two(a, a, a) >= best.v) break;
      for (var j = i + 1; j < C.length; j++) {
        if (mask[i] & mask[j]) continue;
        var b = C[j].ev.counter; if (best && two(a, b, b) >= best.v) break;
        var mij = mask[i] | mask[j];
        for (var k = j + 1; k < C.length; k++) {
          if (mij & mask[k]) continue;
          var v = two(a, b, C[k].ev.counter); if (!best || v < best.v) best = { v: v, teams: [C[i], C[j], C[k]] };
          break; /* 정렬돼 있으니 처음 맞는 k가 이 (i, j)에서 가장 좋음 */
        }
      }
    }
    return best;
  }

  var api = { load: load, get: get, burstGauge: burstGauge, chain: chain, arrange: arrange,
    loadMeta: loadMeta, predict: predict, defenseEval: defenseEval, defenseTeams: defenseTeams, defenseSA: defenseSA, score: score, recommendTeams: recommendTeams, matchMeta: matchMeta, metaTeam: metaTeam,
    outcomeP: outcomeP, OUTCOME_KO: OUTCOME_KO, WINDOWS: WINDOWS, ELEMENTS: ELEMENTS, CUBES: CUBES, RANK_VALUE: RANK_VALUE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NikkeEngine = api;
})(typeof window !== 'undefined' ? window : this);
