/* DOROSYNC 소장품 강화 시뮬레이터 (니슬렁 · 소장품 강화)
   1회 관리 = 키트 10개. 경험치 초심자용 200 · 중급자용 500 · 상급자용 1,000, 단계마다 R 1,000 · SR 3,000 (2026-12-30 인게임 화면·영상으로 확인)
   대성공 = 다음 5의 배수 단계로 바로 오르고 경험치 0 · 반복은 단계가 오르거나 대성공이면 멈추고 남은 회차의 키트는 쓰지 않음 · R15 → SR5 변환 */
(() => {
  'use strict';
  const NEED = 10, KIT = [['초심자용', 200, 'kit1', 'assets/img/6b429d5c0804.webp'], ['중급자용', 500, 'kit2', 'assets/img/6a8e983cd2f0.webp'], ['상급자용', 1000, 'kit3', 'assets/img/0bef261ca153.webp']];
  const REQ = { R: 1000, SR: 3000 };
  /* 대성공 확률(%) [단계][초심자용, 중급자용, 상급자용]. 2026-12-30 nikke-synergy.com/collection_en 표와 45칸 모두 같음(SR 7단계 중급자용은 18) */
  const GS = {
    R: [[17.6, 55], [20.8, 65], [24, 75], [27.2, 85], [40, 100], [16, 50], [19.2, 60], [22.4, 70], [27.2, 85], [40, 100], [14.4, 45], [17.6, 55], [22.4, 70], [27.2, 85], [40, 100]].map((x) => x.concat(100)),
    SR: [[3.6, 11, 25], [5.9, 19.8, 40], [7.8, 28.7, 55], [11.3, 41.3, 75], [15, 55, 100], [2.2, 8, 20], [3.3, 12, 30], [4.9, 18, 45], [7.6, 28, 70], [12.5, 50, 100], [1.2, 5.4, 15], [2.2, 9.9, 27.5], [3.1, 14.4, 40], [4.7, 21.6, 60], [10, 45, 100]],
  };
  const TGT = [['R15', 'R', 15], ['SR5', 'SR', 5], ['SR10', 'SR', 10], ['SR15', 'SR', 15]], POL = ['초심자용', '중급자용', '상급자용', 'R 중급 · SR 상급'];
  const $ = (s) => root.querySelector(s), fmt = (n) => Math.round(n).toLocaleString('ko-KR');
  const owned = () => KIT.map((k) => { try { return window.doroInvGet ? +window.doroInvGet(k[2]) || 0 : 0; } catch (e) { return 0; } });
  const KEY = 'dorosync-coll', int = (v, a, b, d) => (Number.isFinite(+v) ? Math.max(a, Math.min(b, Math.floor(+v))) : d);
  let S = {}, root = null, ROUTE = null, flash = '';
  try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { S = {}; }
  { const pos = (o) => { const g = o && REQ[o.g] ? o.g : 'R', lv = int(o && o.lv, 0, 15, 0); return { g, lv, exp: lv >= 15 ? 0 : int(o && o.exp, 0, REQ[g] - 100, 0) }; };
    S = Object.assign(pos(S), { start: pos(S.start), u: [0, 1, 2].map((i) => int((S.u || [])[i], 0, 1e9, 0)), gs: int(S.gs, 0, 1e9, 0), log: Array.isArray(S.log) ? S.log.filter((x) => Array.isArray(x)).slice(-30) : [], kit: int(S.kit, 0, 2, 0), rep: int(S.rep, 1, 15, 1), mx: !!S.mx, tgt: int(S.tgt, 0, 3, 3), pol: int(S.pol, 0, 3, 1) }); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 불가 */ } };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');

  /* ---------- 규칙 ---------- */
  const rate = (s, k) => (s.lv >= 15 ? null : GS[s.g][s.lv][k]);
  function use(s, k) { // 1회 관리. 대성공이면 true
    if (Math.random() * 100 < rate(s, k)) { s.lv = (Math.floor(s.lv / 5) + 1) * 5; s.exp = 0; return true; }
    s.exp += KIT[k][1]; while (s.lv < 15 && s.exp >= REQ[s.g]) { s.exp -= REQ[s.g]; s.lv++; }
    if (s.lv >= 15) s.exp = 0; return false;
  }
  const done = (s, t) => (t[1] === 'R' ? s.g === 'SR' || s.lv >= t[2] : s.g === 'SR' && s.lv >= t[2]);
  const conv = (s) => { s.g = 'SR'; s.lv = 5; s.exp = 0; };
  function pick(s, pol, left) { // 고른 키트, 모자라면 아래 → 위 등급. 쓸 수 있는 키트가 없으면 -1
    const p = pol === 3 ? (s.g === 'R' ? 1 : 2) : pol; if (!left) return p;
    for (const k of [p, p - 1, p - 2, p + 1, p + 2]) if (left[k] >= NEED) return k; return -1;
  }
  /* 목표까지 한 번 진행. left를 주면 그 키트 안에서만. 반환: 닿았는지 */
  function run(s, t, pol, left, on) {
    while (!done(s, t)) { if (s.lv >= 15) { conv(s); continue; } const k = pick(s, pol, left); if (k < 0) return false; if (left) left[k] -= NEED; const g = use(s, k); if (on) on(k, g); }
    return true;
  }
  function avg(from, t, pol, T) { const u = [0, 0, 0]; for (let n = 0; n < T; n++) run({ g: from.g, lv: from.lv, exp: from.exp }, t, pol, null, (k) => { u[k]++; }); return u.map((x) => x / T); }
  function chance(from, t, pol, T, own) { let ok = 0; for (let n = 0; n < T; n++) if (run({ g: from.g, lv: from.lv, exp: from.exp }, t, pol, own.slice())) ok++; return ok / T; }
  const maxRep = () => (S.lv >= 15 ? 0 : Math.ceil((REQ[S.g] - S.exp) / KIT[S.kit][1]));

  /* ---------- 화면 ---------- */
  const name = (g, lv) => g + ' ' + lv + '단계', stars = (lv) => '<span class="co-st" aria-hidden="true">' + [5, 10, 15].map((n) => '<i class="' + (lv >= n ? 'on' : '') + '">★</i>').join('') + '</span>';
  const opts = (L, on) => L.map(([v, n]) => '<option value="' + v + '"' + (v === on ? ' selected' : '') + '>' + n + '</option>').join('');
  function itemHtml(rep) {
    const max = S.lv >= 15, req = REQ[S.g], now = max ? 100 : S.exp / req * 100, add = max ? 0 : Math.min(100 - now, rep * KIT[S.kit][1] / req * 100);
    return '<div class="co-item' + (flash ? ' ' + flash : '') + '"><div class="co-top">' + '<b class="co-g">' + S.g + '</b><strong>' + S.lv + '단계</strong>' + stars(S.lv) + '<span class="co-x">' + (max ? 'MAX' : fmt(S.exp) + ' / ' + fmt(req)) + '</span></div>' +
      '<div class="co-bar"><i style="width:' + now + '%"></i><u style="width:' + add + '%"></u></div></div>';
  }
  function kitsHtml(rep, own, has) {
    return '<div class="co-kits" role="group" aria-label="관리 키트">' + KIT.map((k, i) => { const on = i === S.kit, left = own[i] - S.u[i], p = rate(S, i);
      return '<button type="button" class="co-kit' + (on ? ' on' : '') + '" data-cok="' + i + '" aria-pressed="' + on + '"><img alt="" src="' + k[3] + '"><b>' + k[0] + '</b><span class="co-p">' + (p == null ? '–' : p + '%') + '</span><small>필요 ' + (on && rep ? rep * NEED : NEED) + '</small>' + (has ? '<small class="' + (left < 0 ? 'neg' : '') + '">보유 ' + fmt(left) + '</small>' : '') + '</button>'; }).join('') + '</div>';
  }
  const row = (u) => { const n = u[0] + u[1] + u[2]; return u.map((x) => '<td>' + (x ? fmt(x * NEED) : '–') + '</td>').join('') + '<td>' + n.toFixed(1) + '</td>'; };
  const HEAD = '<th>초심자용</th><th>중급자용</th><th>상급자용</th><th>횟수</th>';
  function nowHtml(own, has) {
    const t = TGT[S.tgt]; if (done(S, t)) return '';
    const left = own.map((x, i) => Math.max(0, x - S.u[i]));
    return '<div class="card"><h3>' + name(S.g, S.lv) + ' → ' + name(t[1], t[2]) + ' 평균</h3><div class="tscroll"><table class="tbl compact co-tbl"><thead><tr><th class="l">키트</th>' + HEAD + (has ? '<th>보유 키트로 달성</th>' : '') + '</tr></thead><tbody>' + POL.map((pn, pk) => {
      if (pk === 3 && (S.g === 'SR' || t[1] === 'R')) return ''; let c = '';
      if (has) { const p = chance(S, t, pk, 2000, left); c = '<td><b>' + (p >= 1 ? '100' : p <= 0 ? '0' : Math.max(0.1, Math.min(99.9, p * 100)).toFixed(1)) + '%</b></td>'; }
      return '<tr' + (pk === S.pol ? ' class="on"' : '') + '><td class="l">' + pn + '</td>' + row(avg(S, t, pk, 2000)) + c + '</tr>'; }).join('') + '</tbody></table></div></div>';
  }
  function routeHtml() {
    if (!ROUTE) { const at = (g, lv) => ({ g, lv, exp: 0 });
      ROUTE = [['R 0 → 15', at('R', 0), 0], ['R 0 → SR 15', at('R', 0), 3], ['SR 0 → 15', at('SR', 0), 3], ['SR 5 → 15', at('SR', 5), 3]].map(([rn, from, ti]) => POL.map((pn, pk) => (pk === 3 && ti !== 3 || pk === 3 && from.g === 'SR' ? '' : '<tr' + (pk ? '' : ' class="hd"') + '><td class="l">' + (pk ? '' : rn) + '</td><td class="l">' + pn + '</td>' + row(avg(from, TGT[ti], pk, 5000)) + '</tr>')).join('')).join(''); }
    return '<div class="card"><h3>구간별 평균</h3><div class="tscroll"><table class="tbl compact co-tbl"><thead><tr><th class="l">구간</th><th class="l">키트</th>' + HEAD + '</tr></thead><tbody>' + ROUTE + '</tbody></table></div></div>';
  }
  function draw() {
    if (!root) return;
    const a = document.activeElement, keep = a && root.contains(a) ? (a.id ? '#' + a.id : a.dataset.coa ? '[data-coa="' + a.dataset.coa + '"]' : a.dataset.cok ? '[data-cok="' + a.dataset.cok + '"]' : '') : '';
    const st = S.start, own = owned(), has = own.some((x) => x > 0), mr = maxRep(); if (S.mx || S.rep > mr) S.rep = Math.max(1, mr);
    const rep = mr ? S.rep : 0, max = S.lv >= 15, p = rate(S, S.kit), btn = (k, n, off, l) => '<button type="button" class="ghost sm" data-coa="' + k + '"' + (off ? ' disabled' : '') + (l ? ' aria-label="' + l + '"' : '') + '>' + n + '</button>';
    let h = '<div class="card co-card co-' + S.g + '"><div class="row-ctl sp"><h2 class="inline">소장품 강화</h2>' + btn('reset', '처음부터') + '</div>';
    h += '<div class="row-ctl co-ctl"><label>등급 <select id="co-sg">' + opts([['R', 'R'], ['SR', 'SR']], st.g) + '</select></label><label>시작 단계 <select id="co-sl">' + opts(Array.from({ length: 16 }, (_, i) => [i, i]), st.lv) + '</select></label><label>경험치 <input type="number" id="co-se" min="0" max="' + (REQ[st.g] - 100) + '" step="100" value="' + st.exp + '"' + (st.lv >= 15 ? ' disabled' : '') + '></label></div>';
    h += itemHtml(rep) + kitsHtml(rep, own, has);
    if (!max) h += '<div class="co-go"><div class="co-rate"><small>대성공 확률</small><b>' + p + '%</b></div><div class="co-rep" role="group" aria-label="반복 횟수">' + btn('min', 'MIN', rep <= 1) + btn('dec', '−', rep <= 1, '한 번 줄이기') + '<span>' + rep + ' / ' + mr + '</span>' + btn('inc', '+', rep >= mr, '한 번 늘리기') + btn('max', 'MAX', rep >= mr) + '</div><button type="button" class="primary co-run" data-coa="go">관리하기</button></div>';
    else if (S.g === 'R') h += '<div class="co-go"><button type="button" class="primary co-run" data-coa="cv">SR 5단계로 변환</button></div>';
    h += '<div class="row-ctl co-ctl co-auto"><label>목표 <select id="co-t">' + opts(TGT.map((t, i) => [i, name(t[1], t[2])]), S.tgt) + '</select></label><label>키트 <select id="co-p">' + opts(POL.map((x, i) => [i, x]), S.pol) + '</select></label>' + btn('auto', '목표까지 자동', done(S, TGT[S.tgt])) + '</div>';
    h += '<div class="co-sum"><span>사용</span>' + KIT.map((k, i) => '<span>' + k[0] + ' <b>' + fmt(S.u[i]) + '</b></span>').join('') + '<span>대성공 <b>' + fmt(S.gs) + '</b></span></div>';
    h += '<ol class="co-log" aria-live="polite">' + S.log.slice(-8).reverse().map((x) => '<li' + (x[1] ? ' class="gs"' : '') + '>' + esc(x[0]) + '</li>').join('') + '</ol></div>';
    root.innerHTML = h + nowHtml(own, has) + routeHtml(); flash = '';
    if (keep) { const e = $(keep); if (e) e.focus({ preventScroll: true }); }
  }
  const log = (t, g) => { S.log.push([t, g ? 1 : 0]); S.log = S.log.slice(-30); };
  function reset() { Object.assign(S, S.start, { u: [0, 0, 0], gs: 0, log: [] }); }
  function go() { // 고른 횟수만큼 반복. 단계가 오르거나 대성공이면 멈춤
    const k = S.kit, from = S.lv, n = Math.min(S.rep, maxRep()); let i = 0, g = false;
    while (i < n && S.lv === from) { g = use(S, k); i++; }
    S.u[k] += i * NEED; if (g) { S.gs++; flash = 'gsfx'; }
    log((g ? '대성공! ' : '') + KIT[k][0] + ' ' + i * NEED + '개 · ' + (S.lv > from ? name(S.g, from) + ' → ' + S.lv + '단계' : '경험치 +' + fmt(i * KIT[k][1])), g);
  }
  function auto() {
    const t = TGT[S.tgt], from = name(S.g, S.lv), d = [0, 0, 0]; let g = 0;
    run(S, t, S.pol, null, (k, w) => { d[k] += NEED; if (w) g++; });
    d.forEach((x, i) => { S.u[i] += x; }); S.gs += g; if (g) flash = 'gsfx';
    log(from + ' → ' + name(S.g, S.lv) + ' · ' + KIT.map((k, i) => (d[i] ? k[0] + ' ' + fmt(d[i]) + '개' : '')).filter(Boolean).join(' · ') + ' · 대성공 ' + g + '번', g);
  }
  function onClick(e) {
    const k = e.target.closest('[data-cok]'), b = e.target.closest('[data-coa]'); if (!k && !b) return;
    if (k) S.kit = +k.dataset.cok;
    else { const a = b.dataset.coa;
      if (a === 'reset') reset(); else if (a === 'go') go(); else if (a === 'auto') auto();
      else if (a === 'cv') { if (S.g === 'R' && S.lv >= 15) { conv(S); log('R 15단계 → SR 5단계 변환'); } }
      else if (a === 'max') S.mx = true; else { S.mx = false; S.rep = a === 'min' ? 1 : Math.max(1, S.rep + (a === 'inc' ? 1 : -1)); } }
    save(); draw();
  }
  function onChange(e) {
    const t = e.target, st = S.start;
    if (t.id === 'co-t') S.tgt = +t.value; else if (t.id === 'co-p') S.pol = +t.value;
    else if (/^co-s[gle]$/.test(t.id)) {
      if (t.id === 'co-sg') st.g = t.value; else if (t.id === 'co-sl') st.lv = +t.value; else st.exp = Math.floor((+t.value || 0) / 100) * 100;
      st.exp = st.lv >= 15 ? 0 : Math.max(0, Math.min(REQ[st.g] - 100, st.exp)); reset();
    } else return;
    save(); draw();
  }
  function mount(el) { if (root !== el) { root = el; el.addEventListener('click', onClick); el.addEventListener('change', onChange); } draw(); }
  window.doroColl = { mount, art: () => '<span class="lb-cos">' + KIT.map((k) => '<img alt="" src="' + k[3] + '">').join('') + '</span>' };
})();
