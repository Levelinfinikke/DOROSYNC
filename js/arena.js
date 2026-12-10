/* DOROSYNC 아레나 카운터 (관리자 전용 · 개발 중)
   상대 방어 덱을 넣으면 이길 확률이 높은 공격 덱을 찾아 줌.
   - 근거: nikke-synergy 시뮬레이션 매치업(조합당 40전) → 같은 조합이면 실측 결과, 처음 보는 조합은 학습 모델
   - 보유 니케·전투력·스킬·애장품: BlaBla 연동(window.doroBL.data)
   - 스크린샷: portraits/코드.webp 와 비교해 5명 자동 인식
   데이터: js/arena-data.js · 엔진: js/arena-engine.js (탭을 처음 열 때 함께 불러옴) */
(function () {
  'use strict';
  const KEY = 'dorosync-arena-v1';
  const PH = { 0: 'Ⅰ~Ⅲ', 1: 'Ⅰ', 2: 'Ⅱ', 3: 'Ⅲ' };
  const ELC = { 1: '#ff3434', 2: '#2fe06a', 3: '#ff9a24', 4: '#e23cf5', 5: '#2f8cff' }; /* 티어표와 같은 속성 색 */
  const RANKS = { UNBALANCED: 0, SSS: 1, SS: 2, S: 3, A: 4, B: 5, 'N/A': 6 };
  const LV_TXT = { sim: '시뮬레이션 검증', near: '검증 조합과 유사', est: '추정' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(+n || 0).toLocaleString('ko-KR');
  const CH = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const cho = (t) => t.replace(/[가-힣]/g, (c) => CH[Math.floor((c.charCodeAt(0) - 44032) / 588)]);

  const CSS = '#tab-arena .ar{max-width:1180px;margin:0 auto}'
    + '#tab-arena .ar-dev{display:inline-block;font-size:12px;font-weight:700;color:var(--accent-ink);background:var(--accent);border-radius:6px;padding:2px 8px;margin-left:8px;vertical-align:middle}'
    + '#tab-arena .ar-g{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:16px;align-items:start}@media(max-width:900px){#tab-arena .ar-g{grid-template-columns:minmax(0,1fr)}}'
    + '#tab-arena .ar-slots{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}'
    + '#tab-arena .ar-s{position:relative;border:1px solid var(--line);border-radius:10px;background:var(--input);overflow:hidden;cursor:pointer;aspect-ratio:1/1.45;padding:0;color:inherit;font:inherit;text-align:left}'
    + '#tab-arena .ar-s.e{display:grid;place-items:center;border-style:dashed;color:var(--muted);font-size:13px;background:transparent}'
    + '#tab-arena .ar-s img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 8%}'
    + '#tab-arena .ar-s::after{content:"";position:absolute;inset:auto 0 0 0;height:44%;background:linear-gradient(transparent,rgba(0,0,0,.82))}'
    + '#tab-arena .ar-s .el{position:absolute;inset:0 0 auto 0;height:4px;background:var(--ec);z-index:2}'
    + '#tab-arena .ar-s .p{position:absolute;left:5px;top:7px;z-index:2;font-size:11px;font-weight:700;color:#fff;background:rgba(0,0,0,.55);border-radius:5px;padding:0 5px}'
    + '#tab-arena .ar-s .b{position:absolute;right:5px;top:7px;z-index:2;font-size:11px;font-weight:700;color:#fff;background:#141414;border:1px solid #fff;border-radius:5px;padding:0 4px}'
    + '#tab-arena .ar-s .n{position:absolute;left:5px;right:24px;bottom:4px;z-index:2;color:#fff;font-size:12px;font-weight:700;line-height:1.2;word-break:keep-all;overflow-wrap:anywhere;max-height:3.9em;overflow:hidden}'
    + '#tab-arena .ar-s .n small{display:block;font-weight:400;opacity:.85;font-size:11px}'
    + '#tab-arena .ar-s .x{position:absolute;right:2px;bottom:2px;z-index:3;border:0;background:rgba(0,0,0,.6);color:#fff;border-radius:6px;width:22px;height:22px;font-size:14px;line-height:1;cursor:pointer;padding:0}'
    + '#tab-arena .ar-s.miss{outline:2px dashed var(--bad);outline-offset:-2px}'
    + '#tab-arena .ar-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#tab-arena .ar-sp{justify-content:space-between}'
    + '#tab-arena .ar-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}#tab-arena .ar-chips button{flex:none;border:1px solid var(--line);background:transparent;color:inherit;border-radius:99px;padding:5px 12px;font:inherit;font-size:13px;cursor:pointer}'
    + '#tab-arena .ar-chips button:hover{border-color:var(--accent)}#tab-arena .ar-chips small{color:var(--muted);margin-left:4px}'
    + '#tab-arena .ar-in{min-height:40px;border:1px solid var(--input-line);background:var(--input);color:inherit;border-radius:8px;padding:6px 10px;font:inherit;font-size:16px;width:100%}'
    + '#tab-arena .ar-rc{border:1px solid var(--line);border-radius:12px;padding:14px;margin-bottom:12px;background:var(--card)}#tab-arena .ar-rc.top{border:2px solid var(--accent)}'
    + '#tab-arena .ar-rh{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:start;margin-bottom:10px}'
    + '#tab-arena .ar-pct{font-size:34px;font-weight:700;line-height:1;color:var(--accent-text);font-variant-numeric:tabular-nums;text-align:right}#tab-arena .ar-pct small{display:block;font-size:12px;color:var(--muted);font-weight:400;margin-top:4px}'
    + '#tab-arena .ar-lv{display:inline-block;font-size:12px;font-weight:700;border-radius:6px;padding:2px 8px;margin-right:6px}#tab-arena .ar-lv.sim{background:var(--ok);color:#fff}#tab-arena .ar-lv.near{background:var(--blue);color:#fff}#tab-arena .ar-lv.est{background:var(--line);color:var(--ink)}'
    + '#tab-arena .ar-why{margin:10px 0 0;padding:0;list-style:none;display:grid;gap:3px;font-size:13.5px}#tab-arena .ar-why li{padding-left:18px;position:relative}#tab-arena .ar-why li::before{content:"";position:absolute;left:3px;top:.55em;width:8px;height:8px;border-radius:50%;background:var(--ok)}#tab-arena .ar-why li.bad::before{background:var(--bad)}'
    + '#tab-arena .ar-tip{margin-top:8px;font-size:13px;background:var(--warn-bg);color:var(--warn-ink);border-radius:8px;padding:8px 10px}'
    + '#tab-arena .ar-inv{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-top:4px;font-size:11.5px;color:var(--muted);text-align:center;font-variant-numeric:tabular-nums}#tab-arena .ar-inv .lo{color:var(--bad);font-weight:700}'
    + '#tab-arena .ar-kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:10px 0 0}#tab-arena .ar-kp div{background:var(--input);border:1px solid var(--input-line);border-radius:10px;padding:8px 10px}#tab-arena .ar-kp small{display:block;color:var(--muted);font-size:12px}#tab-arena .ar-kp b{font-size:18px}'
    + '#ar-pick,#ar-shot{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:12px}#ar-pick[hidden],#ar-shot[hidden]{display:none}'
    + '.ar-box{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:14px;width:min(860px,100%);max-height:92vh;display:grid;grid-template-rows:auto auto minmax(0,1fr) auto;gap:10px;padding:14px}'
    + '.ar-pg{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(86px,1fr));gap:6px;align-content:start}'
    + '.ar-pc{position:relative;border:1px solid var(--line);border-radius:8px;overflow:hidden;aspect-ratio:1/1.3;background:var(--input);cursor:pointer;padding:0;color:inherit;font:inherit}'
    + '.ar-pc img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 8%}.ar-pc::after{content:"";position:absolute;inset:auto 0 0 0;height:45%;background:linear-gradient(transparent,rgba(0,0,0,.85))}'
    + '.ar-pc span{position:absolute;left:4px;right:4px;bottom:3px;z-index:2;color:#fff;font-size:11.5px;font-weight:700;line-height:1.2;text-align:left}.ar-pc i{position:absolute;inset:0 0 auto 0;height:3px;background:var(--ec);z-index:2}.ar-pc.own{outline:2px solid var(--ok);outline-offset:-2px}'
    + '.ar-seg{display:flex;flex-wrap:wrap;gap:6px}.ar-seg button{border:1px solid var(--line);background:transparent;color:inherit;border-radius:99px;padding:5px 12px;font:inherit;font-size:13px;cursor:pointer}.ar-seg button.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}'
    + '.ar-cv{position:relative;overflow:auto;max-height:56vh;background:#000;border-radius:10px;touch-action:none}.ar-cv canvas{display:block;max-width:100%;cursor:crosshair}'
    + '.ar-guess{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.ar-guess select{width:100%;font:inherit;font-size:13px;padding:4px;border-radius:6px;border:1px solid var(--line);background:var(--input);color:inherit}'
    + '.ar-guess .cell{display:grid;gap:4px;font-size:12px}.ar-guess canvas{width:100%;border-radius:6px;background:#000}';

  const CSS2 = '#tab-arena .sa-drop{border:2px dashed var(--line);border-radius:12px;padding:18px;text-align:center;cursor:pointer;color:var(--muted)}#tab-arena .sa-drop.on{border-color:var(--accent);color:var(--accent-text)}'
    + '#tab-arena .sa-rounds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px}@media(max-width:1180px){#tab-arena .sa-rounds{grid-template-columns:minmax(0,1fr)}}'
    + '#tab-arena .sa-r{border:1px solid var(--line);border-radius:12px;padding:10px;display:grid;gap:8px}#tab-arena .sa-r h3{margin:0;font-size:15px;display:flex;justify-content:space-between;align-items:center}'
    + '#tab-arena .sa-sides{display:grid;gap:8px 14px}#tab-arena .sa-side{display:grid;gap:6px;align-content:start}@media(min-width:680px) and (max-width:1180px){#tab-arena .sa-sides{grid-template-columns:repeat(2,minmax(0,1fr))}}#tab-arena .sa-r .ar-slots{gap:4px}#tab-arena .sa-r .ar-s .n{font-size:11px;max-height:2.5em}#tab-arena .sa-r .ar-s .n small{display:none}@media(min-width:1181px){#tab-arena .sa-r .ar-s .p{display:none}}#tab-arena .sa-cp{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px;align-items:center;font-size:12.5px;color:var(--muted)}#tab-arena .sa-cp input{min-height:34px;font-size:15px;padding:4px 8px}'
    + '#tab-arena .sa-cp input.q{border-color:var(--bad)}#tab-arena .sa-p{font-size:26px;font-weight:700;color:var(--accent-text);font-variant-numeric:tabular-nums}#tab-arena .sa-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:12px}'
    + '#tab-arena .sa-sum div{background:var(--input);border:1px solid var(--input-line);border-radius:10px;padding:10px 12px}#tab-arena .sa-sum small{display:block;color:var(--muted);font-size:12px}#tab-arena .sa-sum b{font-size:24px;font-variant-numeric:tabular-nums}#tab-arena .sa-sum b.up{color:var(--ok)}';
  const A = window.DORO_ARENA_DATA, E = window.NikkeEngine;
  E.load(A.nikke); E.loadMeta(A.meta);
  const ALL = A.nikke.nikkes, CV = A.meta.model.cv;
  const byCode = {};
  ALL.forEach((n) => { if (n.bl) (byCode[n.bl] = byCode[n.bl] || []).push(n); });

  const st = { opp: [null, null, null, null, null], mine: [null, null, null, null, null], cpT: '', mode: 'owned', rec: {}, cal: {}, sa: null, learn: {}, dig: {} };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 저장 없음 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 저장 불가 */ } };

  const img = (n) => (n && n.bl ? (window.doroBLImg ? window.doroBLImg(n.bl) : 'portraits/' + n.bl + '.webp') : '');
  const get = (id) => (id ? E.get(id) : null);
  const teamOf = (ids) => ids.map(get);
  const tKey = (t) => t.filter(Boolean).map((n) => n.id).sort().join(',');
  const recKey = (mine, theirs) => tKey(theirs) + '|' + tKey(mine);
  const $ = (q) => document.querySelector('#tab-arena ' + q);
  /* 슬롯 묶음: 'opp' · 'mine' · 스페셜 아레나 'sa0o'(1라운드 상대) · 'sa0m'(1라운드 내 덱) … */
  const arrOf = (side) => (side.startsWith('sa') ? st.sa[+side[2]][side[3] === 'o' ? 'opp' : 'mine'] : st[side]);
  const reSide = (side) => { if (side.startsWith('sa')) { renderSA(); } else { renderSlots(side); renderRes(); } };

  /* ---------- BlaBla 연동 보유 니케 ---------- */
  function synced() {
    const d = window.doroBL && window.doroBL.data;
    if (!d || !d.nikkes || !d.nikkes.length) return null;
    const own = {};
    d.nikkes.forEach((x) => { own[String(x.code)] = x; });
    const pool = [], info = {};
    Object.keys(byCode).forEach((c) => {
      const s = own[c]; if (!s) return;
      const L = byCode[c], tr = L.find((n) => n.tr), base = L.find((n) => !n.tr);
      const useTr = tr && s.fav && +s.fav.tid > 0;
      const n = useTr ? tr : base || L[0];
      pool.push(n); info[n.id] = s;
      if (tr && base && !useTr) info[tr.id] = s; /* 상대 덱에 애장품 버전이 와도 정보는 보여줌 */
    });
    return { me: d.me || {}, pool, info, at: d.at };
  }
  const invOf = (sy, n) => (sy && sy.info[n.id]) || null;
  function invLine(s) {
    if (!s) return '<span>미보유</span>';
    const sk = s.sk || [], low = sk.some((v) => v && v < 7) || (s.core || 0) < 7;
    return '<span class="' + (low ? 'lo' : '') + '">' + (sk.length ? sk.join('/') : '-') + ' · 코어 ' + (s.core || 0) + '<br>' + fmt(s.combat) + '</span>';
  }

  /* ---------- 화면 ---------- */
  let built = false;
  function show() {
    const root = document.getElementById('tab-arena'); if (!root) return;
    if (!document.getElementById('ar-css')) { const s = document.createElement('style'); s.id = 'ar-css'; s.textContent = CSS + CSS2; document.head.appendChild(s); }
    if (!built) {
      built = true;
      const metaKeys = Object.keys(A.meta.teams).sort((a, b) => A.meta.teams[b].pick - A.meta.teams[a].pick);
      root.innerHTML = '<div class="ar">'
        + '<div class="card"><div class="ar-row ar-sp"><h2 class="inline">아레나 카운터<span class="ar-dev">관리자 미리보기</span></h2><span class="muted" id="ar-data"></span></div>'
        + '<p class="muted" style="margin:6px 0 0">상대 방어 덱을 넣으면 이길 확률이 높은 공격 덱을 찾습니다. 스크린샷을 올리면 초상화로 5명을 자동 인식합니다.</p><div id="ar-sync"></div></div>'
        + '<div class="card" id="ar-sa"></div>'
        + '<div class="ar-g"><div>'
        + '<div class="card"><div class="ar-row ar-sp"><h2 class="inline">상대 방어 덱</h2><span class="ar-row"><button class="ghost sm" type="button" data-shot="opp">스크린샷으로 인식</button><button class="ghost sm" type="button" data-clr="opp">비우기</button></span></div>'
        + '<div class="ar-slots" id="ar-opp" style="margin-top:10px"></div><p class="muted" id="ar-match" style="margin:8px 0"></p>'
        + '<div class="ar-chips" id="ar-meta">' + metaKeys.map((k) => '<button type="button" data-meta="' + esc(k) + '">' + esc(A.meta.teams[k].label) + '<small>' + A.meta.teams[k].pick + '%</small></button>').join('') + '</div>'
        + '<label class="muted" style="display:grid;gap:4px;margin-top:10px">상대 전투력 (아레나 화면의 숫자)<input class="ar-in" id="ar-cpt" type="number" inputmode="numeric" min="0" placeholder="예: 1240000"></label></div>'
        + '<div class="card"><div class="ar-row ar-sp"><h2 class="inline">내 공격 덱</h2><span class="ar-row"><button class="ghost sm" type="button" data-shot="mine">스크린샷으로 인식</button><button class="ghost sm" type="button" data-clr="mine">비우기</button></span></div>'
        + '<div class="ar-slots" id="ar-mine" style="margin-top:10px"></div><div id="ar-mine-res"></div></div>'
        + '</div><div>'
        + '<div class="card"><div class="ar-row ar-sp"><h2 class="inline">추천 공격 덱</h2><span class="muted" id="ar-stat"></span></div>'
        + '<div class="ar-seg" id="ar-mode" style="margin:10px 0"><button type="button" data-m="owned">내 보유 니케로</button><button type="button" data-m="all">모든 니케로</button></div>'
        + '<div id="ar-res"></div><div id="ar-goal"></div></div>'
        + '<details class="card"><summary><b>추천 근거와 한계</b></summary><div class="muted" style="font-size:13.5px;line-height:1.7;margin-top:8px">'
        + '<p><b>시뮬레이션 검증</b>: nikke-synergy가 메타 조합 21개를 서로 40회씩(공격 20·방어 20) 돌린 결과 420건. 내 덱과 상대 덱이 모두 그 조합과 같으면 결과를 그대로 씁니다. 챔피언 아레나 규칙(1분 30초)·양쪽 같은 육성(코어 7·스킬 10/10/10) 조건이라, 5분짜리 스페셜 아레나나 내 스킬·코어가 낮은 경우(빨간 숫자)에는 달라질 수 있습니다.</p>'
        + '<p><b>처음 보는 조합</b>: 위 420건으로 학습한 모델(캐릭터 강도 + PvP 티어 + 스킬 태그 상성 + 비슷한 매치업)로 예측합니다. 승패가 갈린 경기 기준으로, 한쪽이 검증된 메타 조합이면 ' + CV.p1.acc + '%, 내 덱과 상대 덱이 모두 처음 보는 조합이면 ' + CV.p3.acc + '%를 맞췄습니다(해당 덱을 빼고 학습한 뒤 검증). 표시하는 승률은 이 검증에 맞춰 낮춰 잡은 값이라, 70%라고 나온 경기는 실제로도 약 70%를 이겼습니다. 시뮬레이션 조합이 21개뿐이라 그 밖의 니케는 정확도가 더 낮습니다.</p>'
        + '<p><b>버스트 속도·스킬 타이밍</b>: 420건에서 먼저 풀버스트한 쪽이 63.6%를 이겼고, 64프레임(약 1초) 이상 빠르면 81%를 이겼습니다. 내 버스트 Ⅲ이 상대 방어 버스트(노아 무적 3초, 블랑 불굴 10초 등) 시간에 들어가면 승률이 35%로 떨어졌습니다. 시뮬레이션 검증 덱에는 실제 프레임을, 그 밖의 덱에는 버스트 수급 계산(프레임과 상관 0.89)을 참고로 보여줍니다.</p>'
        + '<p><b>전투력</b>: 상대보다 약 15.5% 넘게 낮으면 PvP 스탯 패널티 때문에 어떤 조합도 불리합니다. 전투력 차이가 승률에 주는 영향은 데이터가 없어 경험칙으로 넣었습니다(시뮬레이션 검증 덱에도 똑같이 적용). 내 덱 전투력은 연동된 니케 전투력 합입니다.</p>'
        + '<p><b>내 기록</b>: 이겼어요·졌어요를 누르면, 예측을 4판짜리 기록으로 보고 실제 승패를 더해 승률을 고칩니다.</p></div></details>'
        + '</div></div></div>';
      root.addEventListener('click', onClick);
      $('#ar-cpt').addEventListener('change', (e) => { st.cpT = e.target.value; save(); renderRes(); });
    }
    $('#ar-cpt').value = st.cpT || '';
    $('#ar-data').textContent = '니케 ' + ALL.length + '명 · 매치업 ' + Object.keys(A.meta.results).length + '건 (' + A.meta.updated + ')';
    renderAll();
  }
  function renderAll() { renderSync(); renderSA(); renderSlots('opp'); renderSlots('mine'); renderMode(); renderRes(); }
  function renderSync() {
    const sy = synced(), el = $('#ar-sync'); if (!el) return;
    if (!sy) { el.innerHTML = '<p class="muted" style="margin:10px 0 0">BlaBla 연동을 하면 보유 니케·스킬·코어·전투력으로 추천합니다. <button class="ghost sm" type="button" data-bl>BlaBla 연동</button></p>'; return; }
    const me = sy.me;
    el.innerHTML = '<div class="ar-kp"><div><small>' + esc(me.role || '지휘관') + '</small><b>싱크로 ' + fmt(me.synchro) + '</b></div><div><small>연동 니케</small><b>' + sy.pool.length + '명</b></div><div><small>1군 전투력</small><b>' + fmt(me.top5) + '</b></div><div><small>연동 시각</small><b style="font-size:14px">' + (sy.at ? new Date(sy.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-') + '</b></div></div>';
  }
  function slotHtml(side, n, i, sy) {
    if (!n) return '<button type="button" class="ar-s e" data-slot="' + side + i + '">P' + (i + 1) + '<br>＋</button>';
    const s = side === 'mine' ? invOf(sy, n) : null, miss = side === 'mine' && sy && !s;
    return '<div class="ar-s' + (miss ? ' miss' : '') + '" role="button" tabindex="0" data-slot="' + side + i + '" style="--ec:' + (ELC[n.e] || '#888') + '" title="' + esc(n.ko) + '">'
      + (img(n) ? '<img alt="" loading="lazy" src="' + esc(img(n)) + '" onerror="this.remove()">' : '') + '<i class="el"></i><span class="p">P' + (i + 1) + '</span><span class="b">' + PH[n.b] + '</span>'
      + '<span class="n">' + esc(n.ko) + '<small>' + (s ? fmt(s.combat) : esc(n.w + ' · ' + n.rank)) + '</small></span><button type="button" class="x" data-x="' + side + i + '" aria-label="비우기">×</button></div>';
  }
  function renderSlots(side) {
    const sy = synced(), t = teamOf(st[side]), el = $('#ar-' + side); if (!el) return;
    el.innerHTML = t.map((n, i) => slotHtml(side, n, i, sy)).join('');
    if (side === 'opp') {
      const f = t.filter(Boolean), mm = f.length ? E.matchMeta(t, 3)[0] : null;
      $('#ar-match').textContent = !f.length ? '슬롯을 누르거나 아래 메타 덱을 고르세요.' : mm ? (mm.overlap === 5 ? '메타 덱 "' + mm.label + '"과 같습니다 (채용률 ' + mm.pick + '%). 시뮬레이션 결과를 씁니다.' : '메타 덱 "' + mm.label + '"과 ' + mm.overlap + '/5 일치') : '알려진 메타 덱과 3명 이상 겹치지 않습니다. 모델로 추정합니다.';
    }
  }
  function renderMode() { document.querySelectorAll('#ar-mode button').forEach((b) => b.classList.toggle('on', b.dataset.m === st.mode)); }
  const teamCP = (t, sy) => (sy ? t.reduce((a, n) => a + ((n && invOf(sy, n) && invOf(sy, n).combat) || 0), 0) : 0);

  function reasons(pr, mine, theirs) {
    const out = [];
    if (pr.exact) out.push([pr.exact.r === 'win' || pr.exact.r === 'even', '시뮬레이션: "' + A.meta.teams[pr.exact.a].label + '" vs "' + A.meta.teams[pr.exact.b].label + '" → ' + E.OUTCOME_KO[pr.exact.r]]);
    if (pr.exact && pr.exact.f) {
      const [fa, fb, aBlk, bBlk] = pr.exact.f, d = fb - fa;
      out.push([d >= 0, '풀버스트 ' + fa + 'f vs 상대 ' + fb + 'f (' + (d >= 0 ? Math.round(d) + 'f 빠름' : Math.round(-d) + 'f 늦음') + ', 60fps)']);
      if (aBlk) out.push([false, '내 버스트 Ⅲ이 상대 방어 버스트(무적·불굴·도발 등) 시간에 들어갑니다']);
      if (bBlk) out.push([true, '상대 버스트 Ⅲ이 내 방어 버스트 시간에 들어갑니다']);
    }
    else {
      /* 모델이 본 것: 세 부분의 기여(＋면 내 쪽 유리) */
      const sg = (v) => (v >= 0 ? '＋' : '－') + Math.abs(v).toFixed(1), P = pr.parts;
      out.push([P.str + P.skill + P.sim >= 0, '모델 근거: 캐릭터 강도 ' + sg(P.str) + ' · 스킬 상성 ' + sg(P.skill) + ' · 비슷한 매치업 ' + sg(P.sim)]);
      if (pr.kn) pr.kn.used.slice(0, 2).forEach((u) => out.push([u.r === 'win' || u.r === 'even', '비슷한 매치업 "' + A.meta.teams[u.a].label + '" vs "' + A.meta.teams[u.b].label + '": ' + E.OUTCOME_KO[u.r]]));
      else out.push([false, '겹치는 시뮬레이션 매치업이 없습니다.']);
      if (mine && theirs) { const gm = E.burstGauge(mine, {}, theirs, {}), gt = E.burstGauge(theirs, {}, mine, {}); out.push([gm.idx <= gt.idx, '버스트 수급(추정): 내 덱 ' + gm.label + ' · 상대 ' + gt.label + (gm.idx < gt.idx ? ' → 내가 먼저' : gm.idx > gt.idx ? ' → 상대가 먼저' : ' → 비슷')]); }
      if (pr.known < 5) out.push([false, (5 - pr.known) + '명은 시뮬레이션에 나온 적이 없어 PvP 티어로만 평가했습니다.']);
    }
    if (pr.cpWarn) out.push([false, pr.cpWarn]);
    return out;
  }
  function cardHtml(c, i, theirs, sy) {
    const pr = c.pr, k = recKey(c.team, theirs), r = st.rec[k] || { w: 0, l: 0 };
    const base = pr.exact ? '메타 덱 "' + A.meta.teams[pr.exact.a].label + '"' : c.base && A.meta.teams[c.base] ? '"' + A.meta.teams[c.base].label + '" 변형' : '보유 니케 최강 조합';
    const tip = pr.exact && pr.exact.tip && pr.exact.r !== 'win' ? '<div class="ar-tip">이기려면: ' + esc(pr.exact.tip) + '</div>' : '';
    const cp = teamCP(c.team, sy);
    return '<div class="ar-rc' + (i === 0 ? ' top' : '') + '"><div class="ar-rh"><div><span class="ar-lv ' + pr.level + '">' + LV_TXT[pr.level] + '</span><span class="muted">' + esc(base) + '</span>'
      + (cp ? '<div class="muted" style="margin-top:4px">덱 전투력 ' + fmt(cp) + '</div>' : '') + '</div><div class="ar-pct">' + Math.round(pr.p * 100) + '%<small>예상 승률</small></div></div>'
      + '<div class="ar-slots">' + c.team.map((n, j) => slotHtml('rc', n, j, null).replace('data-slot="rc' + j + '"', '').replace(/<button type="button" class="x"[^>]*>×<\/button>/, '')).join('') + '</div>'
      + (sy ? '<div class="ar-inv">' + c.team.map((n) => invLine(invOf(sy, n))).join('') + '</div>' : '')
      + (c.missing.length ? '<div class="ar-tip">없는 니케: ' + c.missing.map((n) => esc(n.ko)).join(', ') + '</div>' : '')
      + '<ul class="ar-why">' + reasons(pr, c.team, theirs).map(([ok, t]) => '<li class="' + (ok ? '' : 'bad') + '">' + esc(t) + '</li>').join('') + '</ul>' + tip
      + '<div class="ar-row ar-sp" style="margin-top:10px"><span class="muted">내 기록: ' + r.w + '승 ' + r.l + '패</span><span class="ar-row">'
      + '<button class="ghost sm" type="button" data-use="' + i + '">내 덱으로</button><button class="ghost sm" type="button" data-rec="w" data-i="' + i + '">이겼어요</button><button class="ghost sm" type="button" data-rec="l" data-i="' + i + '">졌어요</button></span></div></div>';
  }
  let last = [], timer = 0;
  function renderRes() {
    clearTimeout(timer);
    const theirs = teamOf(st.opp), res = $('#ar-res'); if (!res) return;
    const n = theirs.filter(Boolean).length;
    renderMine(theirs);
    if (n < 5) { res.innerHTML = '<p class="muted">상대 덱 5명을 채우면 추천이 나옵니다. 지금 ' + n + '/5명.</p>'; $('#ar-goal').innerHTML = ''; $('#ar-stat').textContent = ''; return; }
    $('#ar-stat').textContent = '계산 중…';
    timer = setTimeout(() => {
      const sy = synced(), useOwn = st.mode === 'owned' && sy && sy.pool.length >= 5;
      const pool = useOwn ? sy.pool : ALL;
      const cpT = +st.cpT || 0;
      const out = E.recommendTeams(pool, theirs, { top: 5, recordFor: (t) => st.rec[recKey(t, theirs)] || null, cpFor: (t) => teamCP(t, sy), cpTheirs: cpT });
      last = out.list;
      const note = st.mode === 'owned' && !useOwn ? '<p class="ar-tip" style="margin:0 0 10px">BlaBla 연동 정보가 없어 모든 니케 기준으로 추천했습니다.</p>' : '';
      res.innerHTML = note + (out.list.length ? out.list.map((c, i) => cardHtml(c, i, theirs, useOwn ? sy : null)).join('') : '<p class="muted">버스트 Ⅰ·Ⅱ·Ⅲ을 갖춘 5명 조합을 만들 수 없습니다.</p>');
      $('#ar-goal').innerHTML = useOwn && out.goals.length ? '<h3 style="margin:16px 0 8px;font-size:15px">육성 목표: 1~2명만 더 있으면 검증된 카운터</h3>' + out.goals.map((c) => '<div class="ar-rc"><div class="ar-rh"><div><span class="muted">메타 덱 "' + esc(A.meta.teams[c.base].label) + '"</span><div style="margin-top:4px"><b>' + c.team.map((x) => esc(x.ko)).join(' · ') + '</b></div><div class="ar-tip">필요: ' + c.missing.map((x) => esc(x.ko)).join(', ') + '</div></div><div class="ar-pct" style="font-size:26px">' + Math.round(c.pr.p * 100) + '%</div></div></div>').join('') : '';
      $('#ar-stat').textContent = out.searched + '개 조합 비교';
    }, 30);
  }
  function renderMine(theirs) {
    const el = $('#ar-mine-res'); if (!el) return;
    const mine = teamOf(st.mine);
    if (mine.filter(Boolean).length < 5 || theirs.filter(Boolean).length < 5) { el.innerHTML = '<p class="muted" style="margin:8px 0 0">내 덱 5명도 채우면 지금 덱의 예상 승률을 보여줍니다.</p>'; return; }
    const sy = synced(), cpm = teamCP(mine, sy), cpT = +st.cpT || 0;
    const pr = E.predict(mine, theirs, { cpMine: cpm, cpTheirs: cpT, record: st.rec[recKey(mine, theirs)] || null });
    el.innerHTML = '<div class="ar-rc" style="margin:10px 0 0"><div class="ar-rh"><div><span class="ar-lv ' + pr.level + '">' + LV_TXT[pr.level] + '</span>' + (cpm ? '<span class="muted">덱 전투력 ' + fmt(cpm) + '</span>' : '') + '</div><div class="ar-pct">' + Math.round(pr.p * 100) + '%<small>지금 덱 예상 승률</small></div></div>'
      + (sy ? '<div class="ar-inv">' + mine.map((n) => invLine(n && invOf(sy, n))).join('') + '</div>' : '')
      + '<ul class="ar-why">' + reasons(pr, mine, theirs).map(([ok, t]) => '<li class="' + (ok ? '' : 'bad') + '">' + esc(t) + '</li>').join('') + '</ul></div>';
  }

  /* ---------- 클릭 ---------- */
  function onClick(e) {
    const t = e.target;
    const x = t.closest('[data-x]'); if (x) { const s = x.dataset.x; arrOf(s.slice(0, -1))[+s.slice(-1)] = null; save(); reSide(s.slice(0, -1)); return; }
    const sl = t.closest('[data-slot]'); if (sl && sl.dataset.slot) { const s = sl.dataset.slot; openPick(s.slice(0, -1), +s.slice(-1)); return; }
    const mt = t.closest('[data-meta]'); if (mt) { st.opp = A.meta.teams[mt.dataset.meta].ids.map((i) => (i && E.get(i) ? i : null)); save(); renderSlots('opp'); renderRes(); return; }
    const cl = t.closest('[data-clr]'); if (cl) { st[cl.dataset.clr] = [null, null, null, null, null]; save(); renderSlots(cl.dataset.clr); renderRes(); return; }
    const md = t.closest('[data-m]'); if (md) { st.mode = md.dataset.m; save(); renderMode(); renderRes(); return; }
    const sh = t.closest('[data-shot]'); if (sh) { openShot(sh.dataset.shot); return; }
    if (t.closest('[data-sa-clear]')) { st.sa = null; saCells = []; save(); renderSA(); return; }
    const sap = t.closest('[data-sa-apply]'); if (sap) { const plan = saLast && saLast.best; if (plan) { plan.teams.forEach((tm, r) => { st.sa[r].mine = tm.map((n) => n.id); }); save(); renderSA(); } return; }
    const sas = t.closest('[data-sa-send]'); if (sas) { const r = st.sa[+sas.dataset.saSend]; st.opp = r.opp.slice(); st.mine = r.mine.slice(); st.cpT = r.cpO || ''; save(); renderSlots('opp'); renderSlots('mine'); $('#ar-cpt').value = st.cpT; renderRes(); document.querySelector('#tab-arena .ar-g').scrollIntoView({ behavior: 'smooth' }); return; }
    if (t.closest('[data-bl]')) { if (window.doroBLOpen) window.doroBLOpen(); return; }
    const us = t.closest('[data-use]'); if (us) { const c = last[+us.dataset.use]; if (c) { st.mine = c.team.map((n) => n.id); save(); renderSlots('mine'); renderMine(teamOf(st.opp)); } return; }
    const rc = t.closest('[data-rec]'); if (rc) { const c = last[+rc.dataset.i]; if (!c) return; const k = recKey(c.team, teamOf(st.opp)), r = st.rec[k] || { w: 0, l: 0 }; r[rc.dataset.rec]++; r.t = Date.now(); st.rec[k] = r; save(); renderRes(); }
  }

  /* ---------- 니케 고르기 ---------- */
  let pk = { side: 'opp', i: 0, ph: 'all', own: false };
  function pickBox() {
    let m = document.getElementById('ar-pick'); if (m) return m;
    m = document.createElement('div'); m.id = 'ar-pick'; m.hidden = true;
    m.innerHTML = '<div class="ar-box" role="dialog" aria-modal="true" aria-labelledby="ar-pt"><div class="ar-row ar-sp"><h2 class="inline" id="ar-pt">니케 선택</h2><button class="ghost sm" type="button" data-close>닫기</button></div>'
      + '<div style="display:grid;gap:8px"><input class="ar-in" id="ar-pq" type="search" placeholder="이름 또는 초성 (예: ㅎㄹ, 노아)"><div class="ar-seg" id="ar-pph"></div></div><div class="ar-pg" id="ar-pg"></div><p class="muted" style="margin:0">초록 테두리 = 연동된 보유 니케</p></div>';
    document.body.appendChild(m);
    m.addEventListener('click', (e) => {
      if (e.target === m || e.target.closest('[data-close]')) { m.hidden = true; return; }
      const p = e.target.closest('[data-ph]'); if (p) { if (p.dataset.ph === 'own') pk.own = !pk.own; else pk.ph = p.dataset.ph; drawPick(); return; }
      const c = e.target.closest('[data-id]'); if (!c) return;
      const arr = arrOf(pk.side), d = arr.indexOf(c.dataset.id); if (d >= 0) arr[d] = null;
      saLearn(pk.side, pk.i, c.dataset.id); arr[pk.i] = c.dataset.id; save(); m.hidden = true; reSide(pk.side);
    });
    m.querySelector('#ar-pq').addEventListener('input', drawPick);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { m.hidden = true; const s = document.getElementById('ar-shot'); if (s) s.hidden = true; } });
    return m;
  }
  function openPick(side, i) { pk.side = side; pk.i = i; const m = pickBox(); m.querySelector('#ar-pt').textContent = (side.startsWith('sa') ? (+side[2] + 1) + '라운드 ' : '') + (side === 'opp' || side[3] === 'o' ? '상대' : '내') + ' 덱 P' + (i + 1); m.querySelector('#ar-pq').value = ''; m.hidden = false; drawPick(); m.querySelector('#ar-pq').focus(); }
  function drawPick() {
    const m = pickBox(), q = m.querySelector('#ar-pq').value.trim().replace(/\s+/g, '').toLowerCase(), sy = synced();
    m.querySelector('#ar-pph').innerHTML = [['all', '전체'], ['1', 'Ⅰ'], ['2', 'Ⅱ'], ['3', 'Ⅲ']].map(([v, l]) => '<button type="button" data-ph="' + v + '" class="' + (pk.ph === v ? 'on' : '') + '">' + l + '</button>').join('') + (sy ? '<button type="button" data-ph="own" class="' + (pk.own ? 'on' : '') + '">보유만</button>' : '');
    const isCho = q && /^[ㄱ-ㅎ]+$/.test(q);
    const hit = (n) => { if (!q) return true; const nm = n.ko.replace(/\s+/g, '').toLowerCase(); return isCho ? cho(nm).includes(q) : nm.includes(q) || (n.en || '').toLowerCase().includes(q) || (n.s || []).some((s) => s.includes(q)); };
    const list = ALL.filter((n) => (pk.ph === 'all' || n.b === +pk.ph || n.b === 0) && (!pk.own || (sy && sy.info[n.id])) && hit(n)).sort((a, b) => (RANKS[a.rank] - RANKS[b.rank]) || a.ko.localeCompare(b.ko, 'ko'));
    m.querySelector('#ar-pg').innerHTML = list.map((n) => '<button type="button" class="ar-pc' + (sy && sy.info[n.id] ? ' own' : '') + '" data-id="' + esc(n.id) + '" style="--ec:' + (ELC[n.e] || '#888') + '" title="' + esc(n.ko) + '">' + (img(n) ? '<img alt="" loading="lazy" src="' + esc(img(n)) + '" onerror="this.remove()">' : '') + '<i></i><span>' + esc(n.ko) + ' ' + PH[n.b] + '</span></button>').join('') || '<p class="muted">찾는 니케가 없습니다.</p>';
  }

  /* ---------- 스크린샷 인식 ----------
     초상화(portraits/코드.webp, 흰 배경)와 비교. 흰 배경 픽셀은 빼고, 색의 밝기 차이를 없앤 뒤 상관도로 점수.
     덱 5명이 한 줄로 있는 영역을 한 번 드래그하면 5칸으로 나눠 인식. 같은 크기 스크린샷은 그 영역을 기억해 다음부터 바로 인식. */
  const PW = 64, PHh = 128; let ports = null, portsP = null;
  /* 초상화마다 합 테이블(SAT): 흰 배경이 아닌 픽셀의 r·g·b 합과 개수 → 어떤 사각형이든 평균색을 바로 계산 */
  function sat(d) {
    const W1 = PW + 1, S = new Float64Array(W1 * (PHh + 1) * 4);
    for (let y = 1; y <= PHh; y++) for (let x = 1; x <= PW; x++) {
      const p = ((y - 1) * PW + (x - 1)) * 4, R = d[p], G = d[p + 1], B = d[p + 2], fg = !(R > 232 && G > 232 && B > 232);
      const v = [fg ? R : 0, fg ? G : 0, fg ? B : 0, fg ? 1 : 0], q = (y * W1 + x) * 4, a = ((y - 1) * W1 + x) * 4, b = (y * W1 + x - 1) * 4, c = ((y - 1) * W1 + x - 1) * 4;
      for (let k = 0; k < 4; k++) S[q + k] = v[k] + S[a + k] + S[b + k] - S[c + k];
    }
    return S;
  }
  function loadPorts() {
    if (portsP) return portsP;
    const codes = Object.keys(byCode);
    portsP = Promise.all(codes.map((c) => new Promise((res) => {
      const im = new Image(); im.onload = () => { try { const cv = document.createElement('canvas'); cv.width = PW; cv.height = PHh; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PHh); g.drawImage(im, 0, 0, PW, PHh); res({ c, S: sat(g.getImageData(0, 0, PW, PHh).data) }); } catch (e) { res(null); } };
      im.onerror = () => res(null); im.src = 'portraits/' + c + '.webp';
    }))).then((L) => (ports = L.filter(Boolean)));
    return portsP;
  }
  function pGrid(S, x0, y0, w, h, gw, gh) {
    const W1 = PW + 1, v = new Float32Array(gw * gh * 3), m = new Uint8Array(gw * gh);
    const at = (x, y, k) => S[(y * W1 + x) * 4 + k];
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const xa = Math.max(0, Math.min(PW, Math.round(x0 + gx * w / gw))), xb = Math.max(xa + 1, Math.min(PW, Math.round(x0 + (gx + 1) * w / gw)));
      const ya = Math.max(0, Math.min(PHh, Math.round(y0 + gy * h / gh))), yb = Math.max(ya + 1, Math.min(PHh, Math.round(y0 + (gy + 1) * h / gh)));
      const sum = (k) => at(xb, yb, k) - at(xa, yb, k) - at(xb, ya, k) + at(xa, ya, k), n = sum(3), q = gy * gw + gx;
      if (n > (xb - xa) * (yb - ya) * 0.5) { v[q * 3] = sum(0) / n; v[q * 3 + 1] = sum(1) / n; v[q * 3 + 2] = sum(2) / n; m[q] = 1; }
    }
    return { v, m };
  }
  /* 스크린샷 쪽: (x0,y0,w,h) 영역을 gw×gh 칸 평균색으로 */
  function grid(data, W, x0, y0, w, h, gw, gh) {
    const out = new Float32Array(gw * gh * 3), mask = new Uint8Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const xa = Math.floor(x0 + gx * w / gw), xb = Math.max(xa + 1, Math.floor(x0 + (gx + 1) * w / gw)), ya = Math.floor(y0 + gy * h / gh), yb = Math.max(ya + 1, Math.floor(y0 + (gy + 1) * h / gh));
      let r = 0, g = 0, b = 0, k = 0;
      for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { const p = (y * W + x) * 4; r += data[p]; g += data[p + 1]; b += data[p + 2]; k++; }
      const q = gy * gw + gx; if (k) { out[q * 3] = r / k; out[q * 3 + 1] = g / k; out[q * 3 + 2] = b / k; mask[q] = 1; }
    }
    return { v: out, m: mask };
  }
  function corr(a, b) {
    let n = 0, sa = 0, sb = 0;
    for (let i = 0; i < a.m.length; i++) if (a.m[i] && b.m[i]) { n++; for (let c = 0; c < 3; c++) { sa += a.v[i * 3 + c]; sb += b.v[i * 3 + c]; } }
    if (n < a.m.length * 0.3) return -1;
    const ma = sa / (n * 3), mb = sb / (n * 3); let ab = 0, aa = 0, bb = 0;
    for (let i = 0; i < a.m.length; i++) if (a.m[i] && b.m[i]) for (let c = 0; c < 3; c++) { const x = a.v[i * 3 + c] - ma, y = b.v[i * 3 + c] - mb; ab += x * y; aa += x * x; bb += y * y; }
    return aa && bb ? ab / Math.sqrt(aa * bb) : -1;
  }
  /* 칸 하나 → 후보 코드 점수. 게임 카드는 초상화의 윗부분을 확대해 자른 경우가 많아 자르는 폭·위치를 여러 가지로 시도 */
  function matchCell(cellG, asp, gw, gh) {
    const out = [];
    ports.forEach((p) => {
      let best = -2;
      for (const wf of [1, 0.9, 0.8, 0.7, 0.6]) for (const yo of [0, 0.03, 0.06, 0.1, 0.15]) for (const xo of [-0.06, 0, 0.06]) {
        const w = PW * wf, h = w * asp; if (yo * PHh + h > PHh) continue;
        const s = corr(cellG, pGrid(p.S, (PW - w) / 2 + xo * PW, yo * PHh, w, h, gw, gh));
        if (s > best) best = s;
      }
      out.push({ c: p.c, s: best });
    });
    return out.sort((a, b) => b.s - a.s);
  }
  const pickVariant = (code) => { const L = byCode[code] || []; if (L.length < 2) return L[0]; const tr = L.find((n) => n.tr), bs = L.find((n) => !n.tr); return RANKS[tr.rank] < RANKS[bs.rank] ? tr : bs; };

  let shot = { side: 'opp', im: null, sel: null, g: [] };
  function shotBox() {
    let m = document.getElementById('ar-shot'); if (m) return m;
    m = document.createElement('div'); m.id = 'ar-shot'; m.hidden = true;
    m.innerHTML = '<div class="ar-box" role="dialog" aria-modal="true" aria-labelledby="ar-st"><div class="ar-row ar-sp"><h2 class="inline" id="ar-st">스크린샷 인식</h2><span class="ar-row"><label class="ghost sm" style="cursor:pointer">이미지 고르기<input type="file" id="ar-sf" accept="image/*" hidden></label><button class="ghost sm" type="button" data-close>닫기</button></span></div>'
      + '<p class="muted" id="ar-smsg" style="margin:0">덱 화면 스크린샷을 고르거나 붙여넣기(Ctrl+V) 하세요. 그다음 니케 5명이 있는 줄을 드래그합니다. 같은 크기 스크린샷은 다음부터 자동으로 인식합니다.</p>'
      + '<div class="ar-cv"><canvas id="ar-sc"></canvas></div>'
      + '<div><div class="ar-guess" id="ar-sg"></div><div class="ar-row ar-sp" style="margin-top:10px"><span class="muted" id="ar-sinfo"></span><button class="primary" type="button" id="ar-sok" disabled>이 5명 적용</button></div></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) m.hidden = true; });
    m.querySelector('#ar-sf').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) loadShot(f); e.target.value = ''; });
    document.addEventListener('paste', (e) => { if (m.hidden) return; const it = [...((e.clipboardData && e.clipboardData.items) || [])].find((x) => x.type.startsWith('image/')); if (it) loadShot(it.getAsFile()); });
    const cv = m.querySelector('#ar-sc'); let p0 = null;
    const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
    cv.addEventListener('pointerdown', (e) => { if (!shot.im) return; cv.setPointerCapture(e.pointerId); p0 = pt(e); });
    cv.addEventListener('pointermove', (e) => { if (!p0) return; const p = pt(e); shot.sel = { x: Math.min(p0.x, p.x), y: Math.min(p0.y, p.y), w: Math.abs(p.x - p0.x), h: Math.abs(p.y - p0.y) }; drawShot(); });
    cv.addEventListener('pointerup', () => { if (!p0) return; p0 = null; if (shot.sel && shot.sel.w > 30 && shot.sel.h > 10) recog(true); });
    m.querySelector('#ar-sg').addEventListener('change', (e) => { const s = e.target.closest('select'); if (s) shot.g[+s.dataset.i] = s.value; });
    m.querySelector('#ar-sok').addEventListener('click', () => { st[shot.side] = shot.g.map((id) => id || null); save(); m.hidden = true; renderSlots(shot.side); renderRes(); });
    return m;
  }
  function openShot(side) { shot.side = side; const m = shotBox(); m.querySelector('#ar-st').textContent = (side === 'opp' ? '상대' : '내') + ' 덱 스크린샷 인식'; m.hidden = false; loadPorts(); if (shot.im) { drawShot(); } }
  function loadShot(file) {
    const im = new Image(); im.onload = () => {
      shot.im = im; const m = shotBox(), cv = m.querySelector('#ar-sc'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
      const c = st.cal[calKey(im)] && st.cal[calKey(im)][shot.side];
      shot.sel = c ? { x: c.x * cv.width, y: c.y * cv.height, w: c.w * cv.width, h: c.h * cv.height } : null; drawShot();
      if (shot.sel) recog(false); else { m.querySelector('#ar-smsg').textContent = '니케 5명이 있는 줄(초상화 영역)을 드래그해 주세요.'; m.querySelector('#ar-sg').innerHTML = ''; m.querySelector('#ar-sok').disabled = true; }
    }; im.src = URL.createObjectURL(file);
  }
  const calKey = (im) => (im.naturalWidth / im.naturalHeight).toFixed(3);
  function drawShot() {
    const m = shotBox(), cv = m.querySelector('#ar-sc'), g = cv.getContext('2d'); if (!shot.im) return;
    g.drawImage(shot.im, 0, 0); const s = shot.sel; if (!s) return;
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, cv.width, s.y); g.fillRect(0, s.y + s.h, cv.width, cv.height - s.y - s.h); g.fillRect(0, s.y, s.x, s.h); g.fillRect(s.x + s.w, s.y, cv.width - s.x - s.w, s.h);
    g.strokeStyle = '#ffa31a'; g.lineWidth = Math.max(2, cv.width / 400); g.strokeRect(s.x, s.y, s.w, s.h);
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(s.x + s.w * i / 5, s.y); g.lineTo(s.x + s.w * i / 5, s.y + s.h); g.stroke(); }
  }
  let recogRun = 0;
  async function recog(remember) {
    const m = shotBox(), s = shot.sel, cv = m.querySelector('#ar-sc'); if (!s || !shot.im) return;
    const run = ++recogRun; /* 새로 드래그하면 앞선 인식 결과는 버림 */
    m.querySelector('#ar-smsg').textContent = '초상화와 비교하는 중…'; await loadPorts(); if (run !== recogRun) return;
    if (remember) { const k = calKey(shot.im); st.cal[k] = st.cal[k] || {}; st.cal[k][shot.side] = { x: s.x / cv.width, y: s.y / cv.height, w: s.w / cv.width, h: s.h / cv.height }; save(); }
    const W = 5 * 64, H = Math.max(40, Math.round(W * s.h / s.w)), tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
    const tg = tmp.getContext('2d'); tg.drawImage(shot.im, s.x, s.y, s.w, s.h, 0, 0, W, H); const data = tg.getImageData(0, 0, W, H).data;
    const cw = W / 5, used = new Set(), rows = [];
    const hh = H * 0.82, asp = hh / (cw * 0.92), gw = 14, gh = Math.max(8, Math.min(30, Math.round(gw * asp))); /* 아래쪽 레벨·이름 띠는 빼고 비교 */
    for (let i = 0; i < 5; i++) {
      const cg = grid(data, W, i * cw + cw * 0.04, 0, cw * 0.92, hh, gw, gh);
      const L = matchCell(cg, asp, gw, gh).filter((x) => !used.has(x.c)).slice(0, 6); rows.push(L); if (L[0]) used.add(L[0].c);
    }
    if (run !== recogRun) return;
    shot.g = rows.map((L) => (L[0] ? (pickVariant(L[0].c) || {}).id || null : null));
    const opts = (L, i) => { const ids = []; L.forEach((x) => (byCode[x.c] || []).forEach((n) => ids.push([n, x.s]))); return '<select data-i="' + i + '">' + ids.map(([n, sc]) => '<option value="' + esc(n.id) + '"' + (n.id === shot.g[i] ? ' selected' : '') + '>' + esc(n.ko) + ' (' + Math.round(Math.max(0, sc) * 100) + ')</option>').join('') + '<option value="">비우기</option></select>'; };
    m.querySelector('#ar-sg').innerHTML = rows.map((L, i) => '<div class="cell"><canvas width="64" height="' + Math.round(64 * H / cw) + '" data-c="' + i + '"></canvas>' + opts(L, i) + '</div>').join('');
    m.querySelectorAll('#ar-sg canvas').forEach((c) => { const i = +c.dataset.c; c.getContext('2d').drawImage(tmp, i * cw, 0, cw, H, 0, 0, c.width, c.height); });
    const conf = rows.map((L) => (L[0] && L[1] ? L[0].s - L[1].s : 0)), weak = conf.filter((d) => d < 0.03).length;
    m.querySelector('#ar-smsg').textContent = '인식했습니다. 틀린 칸은 아래 목록에서 고쳐 주세요. 영역을 다시 드래그하면 다시 인식합니다.';
    m.querySelector('#ar-sinfo').textContent = weak ? '확신이 낮은 칸 ' + weak + '개: 확인해 주세요' : '';
    m.querySelector('#ar-sok').disabled = false;
  }


  /* ---------- 스페셜 아레나: 3라운드 스크린샷 → 상대·내 덱 인식 → 지금 승률 + 겹치지 않는 3덱 추천 ----------
     화면 배치는 2000×1125 스크린샷 기준 좌표(대화창이 화면 가운데, 높이에 맞춰 커짐). 다른 해상도는 비율로 환산.
     초상화 비교는 카드 오른쪽 위 그림 부분만(왼쪽 아이콘 줄·아래 LV/이름 띠 제외), 속성 아이콘 색으로 후보를 먼저 거름.
     코스튬은 기본 초상화와 달라 틀릴 수 있음 → 칸을 고치면 그 모습을 기억(st.learn).
     전투력 숫자는 글자 틀(DIG)과 비교해 읽음. 4처럼 아직 못 본 글자는 ? → 고치면 기억(st.dig). */
  const SA = { o: [748, 278, 95, 102.5, 172], m: [745, 620, 98, 103, 166], cpo: [800, 460, 915, 492, 0], cpm: [1140, 572, 1255, 606, 1], cell: [0.22, 0.03, 0.98, 0.62] };
  const DIG = {"0":[0.68,-0.59,-1.15,-1.14,-1.16,-1.14,-1.16,-1.18,-1.1,0.23,-0.41,-1.13,-1.08,-0.92,-0.89,-0.87,-0.88,-0.98,-1.13,-0.54,-0.79,-1.1,-0.45,0.62,0.83,0.85,0.81,0.5,-0.75,-0.8,-0.83,-1.13,-0.0,1.22,1.42,1.4,1.38,1.04,-0.37,-0.85,-0.85,-1.12,0.01,1.21,1.41,1.43,1.4,1.07,-0.34,-0.86,-0.85,-1.12,0.01,1.2,1.41,1.42,1.41,1.06,-0.35,-0.85,-0.85,-1.11,0.0,1.24,1.41,1.43,1.41,1.08,-0.33,-0.85,-0.84,-1.12,0.0,1.23,1.41,1.43,1.41,1.08,-0.33,-0.87,-0.84,-1.12,0.0,1.23,1.41,1.42,1.42,1.08,-0.33,-0.87,-0.84,-1.13,-0.01,1.22,1.4,1.41,1.4,1.06,-0.34,-0.85,-0.87,-1.13,0.0,1.21,1.4,1.42,1.41,1.06,-0.33,-0.87,-0.86,-1.13,-0.01,1.25,1.4,1.43,1.39,1.04,-0.33,-0.87,-0.83,-1.15,-0.32,0.87,1.1,1.1,1.11,0.71,-0.6,-0.82,-0.59,-1.17,-1.01,-0.8,-0.72,-0.71,-0.75,-0.81,-1.13,-0.66,0.31,-0.86,-1.15,-1.13,-1.19,-1.18,-1.15,-1.16,-1.09,-0.01,1.26,0.54,0.02,-0.09,-0.08,-0.09,-0.1,-0.06,0.09,0.99],"1":[0.86,0.86,0.26,0.26,-0.56,-0.96,-1.12,-1.16,-1.1,-0.57,-0.31,-0.31,-1.03,-1.03,-1.11,-1.14,-1.17,-1.15,-1.11,-0.58,-0.55,-0.55,-0.73,-0.73,-0.53,-0.85,-1.1,-1.17,-1.12,-0.59,0.59,0.59,0.96,0.96,0.59,-0.36,-0.95,-1.15,-1.11,-0.59,1.23,1.23,1.19,1.19,0.62,-0.36,-0.95,-1.17,-1.12,-0.59,1.23,1.23,1.2,1.2,0.61,-0.38,-0.97,-1.17,-1.13,-0.58,1.24,1.24,1.19,1.19,0.61,-0.36,-0.95,-1.17,-1.13,-0.59,1.23,1.23,1.2,1.2,0.61,-0.37,-0.95,-1.17,-1.13,-0.59,1.24,1.24,1.2,1.2,0.61,-0.36,-0.95,-1.17,-1.13,-0.59,1.23,1.23,1.2,1.2,0.62,-0.37,-0.96,-1.17,-1.12,-0.59,1.23,1.23,1.2,1.2,0.61,-0.37,-0.96,-1.18,-1.13,-0.59,1.23,1.23,1.2,1.2,0.61,-0.37,-0.96,-1.18,-1.13,-0.59,1.24,1.24,1.2,1.2,0.61,-0.37,-0.95,-1.18,-1.15,-0.6,1.24,1.24,1.19,1.19,0.62,-0.36,-0.95,-1.16,-1.12,-0.59,1.26,1.26,1.2,1.2,0.62,-0.33,-0.91,-1.13,-1.11,-0.57,1.26,1.26,1.22,1.22,0.89,0.35,0.04,-0.06,-0.04,0.27],"2":[0.91,-0.36,-1.13,-1.22,-1.22,-1.2,-1.21,-1.22,-1.0,0.49,-0.1,-1.09,-1.15,-0.95,-0.88,-0.86,-0.89,-1.06,-1.21,-0.45,-0.61,-1.21,-0.59,0.5,0.8,0.8,0.76,0.15,-1.01,-0.75,-0.6,-1.12,-0.03,1.18,1.4,1.41,1.37,0.89,-0.88,-0.79,0.36,0.12,0.67,1.31,1.41,1.39,1.36,0.92,-0.91,-0.8,1.38,1.39,1.38,1.39,1.36,1.24,0.99,0.19,-1.03,-0.77,1.42,1.37,1.38,1.2,0.87,0.14,-0.61,-1.05,-1.21,-0.47,1.36,1.11,0.67,-0.15,-0.98,-1.18,-1.18,-1.14,-0.8,0.53,0.76,-0.22,-0.96,-1.21,-1.15,-0.98,-0.58,-0.01,0.75,1.29,-0.37,-1.17,-1.12,-0.87,-0.24,0.49,0.99,1.25,1.4,1.37,-0.83,-1.22,-0.47,0.79,1.27,1.37,1.37,1.43,1.43,1.41,-0.86,-1.19,0.09,1.3,1.39,1.39,1.39,1.4,1.39,1.39,-0.84,-1.2,-0.13,0.88,0.96,0.95,0.96,0.96,0.96,1.0,-0.86,-1.2,-1.0,-0.8,-0.78,-0.8,-0.79,-0.79,-0.78,-0.44,-0.79,-1.19,-1.21,-1.23,-1.2,-1.2,-1.18,-1.17,-1.17,-0.8,0.22,0.05,0.03,0.03,0.02,0.02,0.03,0.03,0.04,0.23],"3":[0.97,-0.25,-1.2,-1.28,-1.31,-1.3,-1.3,-1.27,-1.18,0.44,0.14,-1.15,-1.25,-1.06,-0.93,-0.89,-0.87,-1.01,-1.29,-0.51,-0.3,-1.26,-1.04,0.36,0.75,0.77,0.78,0.23,-1.01,-0.85,-0.28,-1.11,-0.75,1.09,1.3,1.32,1.3,0.89,-0.8,-0.91,0.61,0.26,0.45,1.27,1.27,1.32,1.28,0.92,-0.78,-0.9,1.31,1.3,1.3,1.2,1.06,1.07,1.02,0.55,-0.9,-0.8,1.32,1.28,1.28,0.63,-0.44,-0.55,-0.59,-0.8,-1.24,-0.3,1.3,1.29,1.29,0.42,-1.12,-1.3,-1.25,-1.26,-1.29,0.23,1.3,1.3,1.31,0.76,-0.14,-0.17,-0.22,-0.48,-1.11,-0.58,1.32,1.29,1.3,1.28,1.18,1.15,1.18,0.88,-0.72,-0.95,1.02,0.87,1.01,1.27,1.3,1.28,1.27,1.17,-0.59,-0.98,-0.43,-1.06,-0.4,1.22,1.28,1.29,1.3,1.13,-0.66,-1.0,-0.59,-1.29,-0.82,0.81,1.01,1.03,1.02,0.7,-0.82,-0.97,-0.29,-1.22,-1.22,-0.83,-0.77,-0.77,-0.81,-0.89,-1.25,-0.82,0.61,-0.8,-1.26,-1.3,-1.27,-1.29,-1.32,-1.29,-1.27,-0.09,1.24,0.68,0.02,-0.13,-0.13,-0.16,-0.13,-0.18,0.02,0.98],"5":[-0.9,-1.12,-1.13,-1.13,-1.13,-1.14,-1.15,-1.15,-1.15,-0.39,-0.92,-1.13,-1.03,-0.97,-0.97,-0.96,-0.96,-0.97,-0.95,-0.25,-0.9,-1.06,-0.12,0.7,0.87,0.82,0.83,0.84,0.84,1.01,-0.9,-0.98,0.21,1.31,1.49,1.48,1.49,1.49,1.5,1.49,-0.9,-1.05,0.16,1.29,1.36,1.31,1.24,1.24,1.35,1.49,-0.93,-1.04,0.1,0.8,0.15,-0.21,-0.3,-0.21,0.15,1.11,-0.89,-1.07,-0.48,-0.64,-1.01,-1.13,-1.11,-1.11,-1.05,0.06,-0.58,-1.01,-1.03,-0.76,-0.46,-0.24,-0.26,-0.66,-1.09,-0.58,0.94,0.42,0.25,0.86,1.33,1.45,1.38,0.51,-1.0,-0.73,1.49,1.45,1.45,1.45,1.5,1.5,1.47,0.65,-0.91,-0.73,1.08,1.07,1.32,1.51,1.49,1.52,1.49,0.64,-0.92,-0.72,-0.83,-0.84,0.57,1.41,1.45,1.47,1.46,0.62,-0.92,-0.71,-0.96,-1.02,0.04,1.05,1.16,1.16,1.13,0.2,-1.01,-0.67,-0.79,-1.11,-0.9,-0.69,-0.66,-0.7,-0.7,-0.87,-1.13,-0.5,0.11,-0.92,-1.11,-1.08,-1.13,-1.11,-1.11,-1.09,-0.95,0.26,1.22,0.54,0.06,-0.04,-0.06,-0.07,-0.03,0.02,0.4,1.28],"6":[1.23,-0.1,-1.04,-1.13,-1.15,-1.14,-1.13,-1.18,-0.97,0.6,0.23,-0.93,-1.08,-0.89,-0.84,-0.82,-0.79,-0.88,-1.1,-0.28,-0.18,-1.1,-0.69,0.44,0.96,1.05,1.0,0.57,-0.78,-0.56,-0.21,-1.13,-0.18,1.19,1.64,1.7,1.7,1.24,-0.28,-0.38,-0.21,-1.16,-0.26,1.19,1.68,1.63,1.63,1.5,0.92,0.93,-0.23,-1.11,-0.23,1.09,1.17,0.65,0.52,0.5,0.75,1.41,-0.23,-1.11,-0.38,0.12,-0.58,-0.9,-1.01,-0.93,-0.91,0.35,-0.23,-1.14,-0.98,-0.91,-0.86,-0.7,-0.74,-0.89,-1.04,-0.53,-0.25,-1.14,-0.86,-0.08,0.65,1.04,1.1,0.65,-0.61,-0.69,-0.21,-1.08,-0.25,1.05,1.65,1.68,1.68,1.36,-0.26,-0.7,-0.24,-1.05,-0.27,1.17,1.72,1.7,1.7,1.38,-0.13,-0.72,-0.25,-1.13,-0.24,1.15,1.66,1.73,1.7,1.37,-0.25,-0.74,-0.12,-1.13,-0.55,0.7,1.33,1.4,1.36,0.91,-0.48,-0.7,0.12,-0.97,-1.01,-0.74,-0.68,-0.64,-0.62,-0.76,-1.08,-0.58,0.97,-0.5,-1.07,-1.11,-1.12,-1.11,-1.11,-1.13,-0.99,0.11,1.55,1.05,0.34,0.13,0.09,0.08,0.05,0.06,0.31,1.25],"7":[-1.31,-1.53,-1.55,-1.55,-1.55,-1.56,-1.54,-1.53,-1.56,-1.31,-1.21,-1.44,-1.42,-1.42,-1.42,-1.42,-1.38,-1.53,-1.61,-1.22,0.36,0.34,0.34,0.34,0.34,0.34,0.18,-0.79,-1.42,-0.86,0.97,0.96,0.93,0.93,0.93,0.93,0.29,-1.02,-1.56,-0.28,0.95,0.95,0.93,0.91,0.95,0.71,-0.37,-1.45,-1.43,0.24,0.94,0.95,0.89,0.96,0.92,0.3,-1.01,-1.58,-0.97,0.66,0.92,0.92,0.99,0.92,0.84,-0.45,-1.46,-1.4,-0.25,0.95,0.92,0.98,0.89,0.95,0.28,-1.11,-1.53,-0.82,0.53,0.88,0.92,0.94,0.87,0.73,-0.6,-1.49,-1.23,-0.06,0.93,0.93,0.92,0.94,0.92,0.08,-1.22,-1.47,-0.7,0.57,0.89,0.95,0.92,0.93,0.59,-0.68,-1.57,-1.28,-0.01,0.82,0.97,0.94,0.92,0.93,0.07,-1.24,-1.52,-0.7,0.6,0.94,0.92,0.94,0.92,0.65,-0.69,-1.45,-1.29,0.08,0.92,0.92,0.91,0.94,0.87,0.03,-1.26,-1.46,-0.63,0.68,0.92,0.92,0.92,0.93,0.66,-0.79,-1.49,-1.06,0.17,0.9,0.92,0.92,0.92,0.94,0.51,-0.24,-0.45,-0.01,0.8,0.9,0.92,0.92,0.92,0.93],"8":[1.39,0.28,-0.88,-1.14,-1.13,-1.12,-1.13,-1.15,-1.04,0.34,0.79,-0.82,-1.14,-0.93,-0.75,-0.75,-0.75,-0.8,-1.11,-0.62,0.34,-1.11,-0.9,0.3,1.05,1.08,1.08,0.85,-0.4,-0.87,0.3,-1.14,-0.64,1.04,1.65,1.7,1.67,1.57,0.1,-0.85,0.28,-1.18,-0.65,1.02,1.64,1.68,1.68,1.57,0.13,-0.85,0.46,-1.08,-0.76,0.66,1.38,1.42,1.43,1.19,-0.11,-0.82,0.95,-0.56,-1.07,-0.76,-0.43,-0.35,-0.37,-0.49,-0.96,-0.45,1.4,0.04,-1.02,-1.12,-1.1,-1.12,-1.1,-1.12,-1.13,0.14,0.63,-0.83,-0.99,-0.37,0.01,0.04,-0.01,-0.09,-0.73,-0.65,0.1,-1.16,-0.58,1.03,1.49,1.5,1.54,1.38,0.16,-0.88,-0.02,-1.16,-0.47,1.43,1.64,1.67,1.69,1.57,0.39,-0.9,-0.05,-1.13,-0.49,1.39,1.63,1.67,1.67,1.55,0.4,-0.93,0.03,-1.17,-0.7,0.85,1.37,1.37,1.4,1.24,-0.01,-0.93,0.38,-1.04,-1.1,-0.78,-0.65,-0.6,-0.65,-0.64,-0.98,-0.87,1.05,-0.33,-1.09,-1.15,-1.1,-1.11,-1.17,-1.16,-1.16,-0.18,1.63,1.1,0.39,0.14,0.07,0.08,0.1,0.1,0.18,1.13],"9":[0.76,-0.55,-1.06,-1.07,-1.08,-1.1,-1.07,-1.1,-0.8,0.63,-0.4,-1.0,-0.99,-0.84,-0.8,-0.8,-0.81,-0.96,-1.08,-0.4,-0.77,-1.03,-0.25,0.74,1.01,1.01,0.96,0.38,-0.9,-0.66,-0.82,-1.0,0.36,1.46,1.7,1.67,1.6,0.94,-0.63,-0.72,-0.79,-0.95,0.34,1.52,1.69,1.69,1.62,1.03,-0.61,-0.75,-0.78,-0.98,0.24,1.49,1.69,1.65,1.58,0.88,-0.68,-0.75,-0.8,-0.99,0.01,1.1,1.36,1.33,0.9,-0.13,-0.99,-0.74,-0.52,-1.09,-1.06,-0.68,-0.66,-0.81,-0.97,-0.99,-1.03,-0.74,0.55,-0.56,-0.95,-0.99,-1.0,-0.88,-0.36,0.0,-0.7,-0.75,1.51,1.01,0.56,0.42,0.4,0.69,1.12,0.9,-0.65,-0.71,1.4,1.36,1.42,1.61,1.64,1.64,1.59,1.01,-0.64,-0.75,-0.14,-0.51,0.3,1.4,1.62,1.64,1.62,1.0,-0.65,-0.75,-0.56,-0.99,-0.36,0.89,1.32,1.33,1.29,0.58,-0.79,-0.72,-0.24,-1.05,-0.96,-0.77,-0.66,-0.64,-0.66,-0.82,-1.09,-0.55,0.74,-0.6,-1.0,-1.04,-1.1,-1.05,-1.05,-1.04,-0.88,0.26,1.55,0.89,0.17,0.08,0.02,0.04,-0.02,0.13,0.43,1.39]}, DIG_T = 26, DGW = 10, DGH = 16;
  const SA_GW = 12;
  let saCells = [], saLast = null, saRun = 0, saMsg = '';
  const frameOf = (W, H) => { const s = Math.min(W / 2000, H / 1125); return { s, ox: W / 2 - 1000 * s, oy: H / 2 - 562.5 * s }; };
  /* 화면 비율이 16:9가 아니면 대화창 크기가 높이 기준인지 너비 기준인지 알 수 없어, 둘 다 대 보고 속성 아이콘이 더 많이 잡히는 쪽을 씀 */
  function bestFrame(D) {
    const mk = (s) => ({ s, ox: D.W / 2 - 1000 * s, oy: D.H / 2 - 562.5 * s }), c = [...new Set([D.H / 1125, D.W / 2000])].map(mk);
    if (c.length < 2) return c[0];
    const hits = (f) => ['o', 'm'].reduce((a, row) => a + [0, 1, 2, 3, 4].filter((i) => { const r = cardRect(f, row, i); return r.x >= 0 && r.y >= 0 && r.x + r.w <= D.W && r.y + r.h <= D.H && elemOf(D, r); }).length, 0);
    return hits(c[0]) >= hits(c[1]) ? c[0] : c[1];
  }
  const cardRect = (f, row, i) => { const [x0, y0, w, p, h] = SA[row]; return { x: f.ox + (x0 + i * p) * f.s, y: f.oy + y0 * f.s, w: w * f.s, h: h * f.s }; };
  function hue(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return [0, 0, mx / 255]; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return [h, d / mx, mx / 255]; }
  /* 카드 왼쪽 위 속성 아이콘 색 → 가능한 속성 번호(1 작열, 2 풍압, 3 철갑, 4 전격, 5 수냉) */
  function elemOf(D, r) {
    const xa = Math.round(r.x + r.w * 0.02), xb = Math.round(r.x + r.w * 0.22), ya = Math.round(r.y + r.h * 0.02), yb = Math.round(r.y + r.h * 0.17), hs = [];
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { const p = (y * D.W + x) * 4, [h, s, v] = hue(D.d[p], D.d[p + 1], D.d[p + 2]); if (s > 0.45 && v > 0.35) hs.push(h); }
    if (hs.length < 20) return null;
    hs.sort((a, b) => a - b); const h = hs[hs.length >> 1];
    if (h >= 270 && h < 330) return [4]; if (h >= 330 || h < 15) return [1]; if (h < 40) return [3]; if (h < 65) return [1, 3]; if (h >= 95 && h < 170) return [2]; if (h >= 185 && h < 250) return [5]; return null;
  }
  const ELS = {}; ALL.forEach((n) => { if (n.bl) (ELS[n.bl] = ELS[n.bl] || new Set()).add(n.e); });
  function cellOf(D, r) { const c = SA.cell, x = r.x + r.w * c[0], y = r.y + r.h * c[1], w = r.w * (c[2] - c[0]), h = r.h * (c[3] - c[1]), asp = h / w, gh = Math.max(8, Math.round(SA_GW * asp)); return { g: grid(D.d, D.W, x, y, w, h, SA_GW, gh), asp, gh }; }
  function matchSA(cg, es) {
    const out = [];
    ports.forEach((p) => {
      if (es && !(ELS[p.c] && es.some((e) => ELS[p.c].has(e)))) return;
      let best = -2;
      for (const wf of [1, 0.9, 0.8, 0.7, 0.6, 0.5]) for (const yo of [0, 0.03, 0.06, 0.1, 0.15]) for (const xo of [-0.1, -0.05, 0, 0.05, 0.1]) {
        const w = PW * wf, h = w * cg.asp; if (yo * PHh + h > PHh) continue;
        const s = corr(cg.g, pGrid(p.S, (PW - w) / 2 + xo * PW, yo * PHh, w, h, SA_GW, cg.gh)); if (s > best) best = s;
      }
      (st.learn[p.c] || []).forEach((L) => { if (L.gh === cg.gh) { const s = corr(cg.g, { v: Float32Array.from(L.v), m: new Uint8Array(L.v.length / 3).fill(1) }) + 0.05; if (s > best) best = s; } });
      out.push({ c: p.c, s: best });
    });
    return out.sort((a, b) => b.s - a.s);
  }
  function saLearn(side, i, id) { /* 인식한 칸을 고치면 그 카드 모습을 그 니케의 견본으로 기억(코스튬 대응) */
    if (!side.startsWith('sa')) return;
    const c = saCells[+side[2]] && saCells[+side[2]][side[3]] && saCells[+side[2]][side[3]][i], n = E.get(id); if (!c || !n || !n.bl) return;
    const L = st.learn[n.bl] = (st.learn[n.bl] || []).slice(-4); L.push({ gh: c.gh, v: Array.from(c.g.v, (x) => Math.round(x)) });
  }
  /* 전투력 숫자 읽기 */
  function readNum(D, f, key) {
    const [x0, y0, x1, y1, inv] = SA[key], xa = Math.round(f.ox + x0 * f.s), xb = Math.round(f.ox + x1 * f.s), ya = Math.round(f.oy + y0 * f.s), yb = Math.round(f.oy + y1 * f.s), w = xb - xa, h = yb - ya;
    const g = new Float32Array(w * h); let mn = 255, mx = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = ((ya + y) * D.W + xa + x) * 4; let v = 0.299 * D.d[p] + 0.587 * D.d[p + 1] + 0.114 * D.d[p + 2]; if (inv) v = 255 - v; g[y * w + x] = v; mn = Math.min(mn, v); mx = Math.max(mx, v); }
    const t = (mn + mx) / 2, ink = (x, y) => g[y * w + x] < t, segs = [];
    for (let x = 0, s = -1; x <= w; x++) { let on = false; if (x < w) for (let y = 0; y < h; y++) if (ink(x, y)) { on = true; break; } if (on && s < 0) s = x; if (!on && s >= 0) { if (x - s >= 2) segs.push([s, x]); s = -1; } }
    let txt = '', glyphs = [];
    segs.forEach(([s, e]) => {
      let r0 = -1, r1 = -1; for (let y = 0; y < h; y++) { let any = false; for (let x = s; x < e; x++) if (ink(x, y)) { any = true; break; } if (any) { if (r0 < 0) r0 = y; r1 = y; } }
      if (r0 < 0 || r1 - r0 + 1 < 8 * f.s) return;
      const gh = r1 - r0 + 1, gw = e - s, v = new Float32Array(DGW * DGH);
      for (let yy = 0; yy < DGH; yy++) { const a = Math.floor(yy * gh / DGH), b = Math.max(a + 1, Math.floor((yy + 1) * gh / DGH)); for (let xx = 0; xx < DGW; xx++) { const c = Math.floor(xx * gw / DGW), d = Math.max(c + 1, Math.floor((xx + 1) * gw / DGW)); let sm = 0, k = 0; for (let y = a; y < b; y++) for (let x = c; x < d; x++) { sm += g[(r0 + y) * w + s + x]; k++; } v[yy * DGW + xx] = sm / k; } }
      let m = 0; v.forEach((x) => { m += x; }); m /= v.length; let sd = 0; v.forEach((x) => { sd += (x - m) ** 2; }); sd = Math.sqrt(sd / v.length) + 1e-6; for (let k = 0; k < v.length; k++) v[k] = (v[k] - m) / sd;
      let best = '?', bd = DIG_T;
      const test = (ch, T) => { let dd = 0; for (let k = 0; k < v.length; k++) dd += (v[k] - T[k]) ** 2; if (dd < bd) { bd = dd; best = ch; } };
      Object.keys(DIG).forEach((ch) => test(ch, DIG[ch])); Object.keys(st.dig).forEach((ch) => st.dig[ch].forEach((T) => test(ch, T)));
      txt += best; glyphs.push(Array.from(v, (x) => Math.round(x * 100) / 100));
    });
    return { txt, glyphs };
  }
  function learnDigits(r, key, val) { /* 전투력 칸을 고치면, 글자 수가 같을 때 각 글자 모양을 기억 */
    const G = saCells[r] && saCells[r]['g' + key]; val = String(val || '').replace(/\D/g, ''); if (!G || G.length !== val.length) return;
    G.forEach((v, i) => { if (!DIG[val[i]] || st.dig[val[i]]) { const L = st.dig[val[i]] = (st.dig[val[i]] || []).slice(-2); L.push(v); } });
  }
  async function saRead(files) {
    const run = ++saRun, box = $('#sa-msg'); saMsg = '스크린샷을 읽는 중…'; box.textContent = saMsg; await loadPorts(); if (run !== saRun) return;
    const rounds = [], cells = [], bad = [], sy = synced();
    for (let k = 0; k < files.length && k < 3; k++) {
      const im = await new Promise((res, rej) => { const x = new Image(); x.onload = () => res(x); x.onerror = rej; x.src = URL.createObjectURL(files[k]); });
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
      const D = { d: g.getImageData(0, 0, cv.width, cv.height).data, W: cv.width, H: cv.height }, f = bestFrame(D), R = { opp: [], mine: [], cpO: '', cpM: '' }, C = { o: [], m: [] };
      let found = 0;
      ['o', 'm'].forEach((row) => {
        const used = new Set();
        for (let i = 0; i < 5; i++) {
          const rc = cardRect(f, row, i), es = elemOf(D, rc); if (es) found++;
          const cg = cellOf(D, rc); C[row].push(cg);
          const L = matchSA(cg, es).filter((x) => !used.has(x.c)); const top = L[0];
          if (top) used.add(top.c);
          let n = top ? pickVariant(top.c) : null;
          if (n && row === 'm' && sy) { const own = (byCode[top.c] || []).find((x) => sy.pool.includes(x)); if (own) n = own; } /* 내 덱은 연동 정보로 애장품 여부를 정함 */
          (row === 'o' ? R.opp : R.mine).push(n ? n.id : null);
        }
      });
      const no = readNum(D, f, 'cpo'), nm = readNum(D, f, 'cpm'); R.cpO = no.txt; R.cpM = nm.txt; C.go = no.glyphs; C.gm = nm.glyphs;
      if (found < 6) bad.push(k + 1);
      rounds.push(R); cells.push(C);
      if (run !== saRun) return;
    }
    while (rounds.length < 3) { rounds.push({ opp: [null, null, null, null, null], mine: [null, null, null, null, null], cpO: '', cpM: '' }); cells.push(null); }
    st.sa = rounds; saCells = cells; save();
    saMsg = bad.length ? bad.join('·') + '번째 이미지에서 스페셜 아레나 대전 화면을 찾지 못했습니다. 아래에서 직접 고르거나 위의 단일 덱 인식을 써 주세요.' : '인식했습니다. 틀린 칸은 눌러서 고치면 다음부터 그 모습을 기억합니다. 전투력의 ?도 고쳐 주세요.';
    renderSA();
  }
  const pOf = (r) => { if (!r || r.opp.filter(Boolean).length < 5 || r.mine.filter(Boolean).length < 5) return null; return E.predict(teamOf(r.mine), teamOf(r.opp), { cpMine: cpNum(r.cpM), cpTheirs: cpNum(r.cpO) }); };
  const cpNum = (v) => (/\?/.test(String(v || '')) ? 0 : +String(v || '').replace(/\D/g, '') || 0); /* ?가 섞인 숫자는 모름(0)으로: 자릿수가 빠진 값으로 패널티를 잘못 매기지 않게 */
  const best2 = (a, b, c) => a * b + a * c + b * c - 2 * a * b * c; /* 3판 2선승 */
  function saPlan() {
    if (!st.sa) return null;
    const theirs = st.sa.map((r) => teamOf(r.opp));
    if (theirs.some((t) => t.filter(Boolean).length < 5)) return null;
    const sy = synced(), cur = st.sa.map((r) => teamOf(r.mine)), curOk = cur.every((t) => t.filter(Boolean).length === 5);
    /* 니케별 전투력: 연동값, 없으면 지금 덱 전투력의 1/5 */
    const cpOf = {}; st.sa.forEach((r) => { const v = cpNum(r.cpM); r.mine.forEach((id) => { if (id && v) cpOf[id] = v / 5; }); });
    const cpTeam = (t) => t.reduce((a, n) => a + ((sy && invOf(sy, n) && invOf(sy, n).combat) || cpOf[n.id] || 0), 0);
    const cpO = st.sa.map((r) => cpNum(r.cpO));
    const pr = (t, k) => { const cm = cpTeam(t); return E.predict(t, theirs[k], { cpMine: cm, cpTheirs: cm ? cpO[k] : 0 }).p; };
    const mine15 = [...new Set(cur.flat().filter(Boolean).map((n) => n.id))].map(get);
    const pool = sy && sy.pool.length >= 15 ? sy.pool : mine15;
    const key = (t) => t.map((n) => n.bl || n.id);
    const C = [0, 1, 2].map((k) => {
      const L = [], seen = new Set(), add = (t) => { const kk = t.map((n) => n.id).sort().join(','); if (seen.has(kk) || !E.chain(t).valid) return; seen.add(kk); L.push({ t, p: pr(t, k), ks: key(t) }); };
      E.recommendTeams(pool, theirs[k], { top: 5 }).owned.slice(0, 40).forEach((c) => add(c.team));
      if (curOk) add(cur[k]);
      if (mine15.length >= 10) { const ids = mine15; const rec = (s, acc) => { if (acc.length === 5) { add(E.arrange(acc, theirs[k])); return; } for (let i = s; i < ids.length; i++) { acc.push(ids[i]); rec(i + 1, acc); acc.pop(); } }; rec(0, []); }
      const top = L.sort((a, b) => b.p - a.p).slice(0, 150);
      if (curOk) { const c0 = L.find((x) => x.t === cur[k]) || { t: cur[k], p: pr(cur[k], k), ks: key(cur[k]) }; if (!top.includes(c0)) top.push(c0); } /* 지금 덱은 항상 비교 대상 */
      return top;
    });
    let best = null;
    C[0].forEach((a) => { const sa = new Set(a.ks); C[1].forEach((b) => { if (b.ks.some((x) => sa.has(x))) return; const sb = new Set(b.ks.concat(a.ks)); C[2].forEach((c) => { if (c.ks.some((x) => sb.has(x))) return; const v = best2(a.p, b.p, c.p); if (!best || v > best.v) best = { v, teams: [a.t, b.t, c.t], ps: [a.p, b.p, c.p] }; }); }); });
    const now = curOk ? cur.map((t, k) => pr(t, k)) : null;
    return { best, now, nowV: now ? best2(now[0], now[1], now[2]) : null, src: pool === mine15 ? 'mine15' : 'sync' };
  }
  function renderSA() {
    const el = $('#ar-sa'); if (!el) return;
    const head = '<div class="ar-row ar-sp"><h2 class="inline">스페셜 아레나 (3라운드)</h2>' + (st.sa ? '<button class="ghost sm" type="button" data-sa-clear>비우기</button>' : '') + '</div>'
      + '<label class="sa-drop" id="sa-drop" style="display:block;margin-top:10px">ROUND 01·02·03 대전 화면 스크린샷 3장을 한꺼번에 고르거나 여기에 끌어다 놓으세요 (붙여넣기도 됨)<input type="file" id="sa-file" accept="image/*" multiple hidden></label><p class="muted" id="sa-msg" style="margin:8px 0 0">' + esc(saMsg) + '</p>';
    if (!st.sa) { el.innerHTML = head; bindSA(); return; }
    const sy = synced();
    let html = head + '<div class="sa-rounds">' + st.sa.map((r, k) => {
      const pr = pOf(r), q = (v) => /\?/.test(String(v || '')) ? ' q' : '';
      return '<div class="sa-r"><h3>ROUND 0' + (k + 1) + (pr ? '<span class="sa-p">' + Math.round(pr.p * 100) + '%</span>' : '') + '</h3>'
        + '<div class="sa-sides"><div class="sa-side"><div class="muted" style="font-size:12px">상대</div><div class="ar-slots">' + teamOf(r.opp).map((n, i) => slotHtml('sa' + k + 'o', n, i, null)).join('') + '</div>'
        + '<label class="sa-cp">상대 전투력<input class="ar-in' + q(r.cpO) + '" data-sa-cp="' + k + 'o" value="' + esc(r.cpO || '') + '" inputmode="numeric"></label></div>'
        + '<div class="sa-side"><div class="muted" style="font-size:12px">내 덱</div><div class="ar-slots">' + teamOf(r.mine).map((n, i) => slotHtml('sa' + k + 'm', n, i, sy)).join('') + '</div>'
        + '<label class="sa-cp">내 전투력<input class="ar-in' + q(r.cpM) + '" data-sa-cp="' + k + 'm" value="' + esc(r.cpM || '') + '" inputmode="numeric"></label></div></div>'
        + (pr ? '<div class="muted" style="font-size:12px">' + esc(LV_TXT[pr.level]) + (pr.cpWarn ? ' · 전투력 패널티 주의' : '') + '</div>' : '')
        + '<button class="ghost sm" type="button" data-sa-send="' + k + '">이 라운드 자세히 보기</button></div>';
    }).join('') + '</div><div id="sa-plan"><p class="muted" style="margin:12px 0 0">추천 배치를 계산하는 중…</p></div>';
    el.innerHTML = html; bindSA();
    setTimeout(() => {
      const P = saPlan(), box = $('#sa-plan'); if (!box) return; saLast = P;
      if (!P || !P.best) { box.innerHTML = '<p class="muted" style="margin:12px 0 0">상대 3덱을 모두 채우면 지금 편성의 승률과 추천 배치를 보여줍니다.</p>'; return; }
      const pc = (v) => Math.round(v * 100) + '%', up = P.nowV != null ? P.best.v - P.nowV : 0;
      box.innerHTML = '<div class="sa-sum">' + (P.nowV != null ? '<div><small>지금 편성으로 2승 이상</small><b>' + pc(P.nowV) + '</b><small>라운드별 ' + P.now.map(pc).join(' · ') + '</small></div>' : '')
        + '<div><small>추천 배치로 2승 이상</small><b class="' + (up >= 0.03 ? 'up' : '') + '">' + pc(P.best.v) + '</b><small>라운드별 ' + P.best.ps.map(pc).join(' · ') + '</small></div></div>'
        + (P.nowV != null && up < 0.03 ? '<p class="muted" style="margin:10px 0 0">' + (up <= 0.005 ? '지금 편성이 찾은 배치 중 가장 좋습니다.' : '더 나은 배치가 있지만 차이가 ' + Math.round(up * 100) + '%p로 예측 오차보다 작아, 지금 편성을 유지해도 됩니다.') + '</p>'
          : '<div class="sa-rounds">' + P.best.teams.map((t, k) => '<div class="sa-r"><h3>추천 ROUND 0' + (k + 1) + '<span class="sa-p">' + pc(P.best.ps[k]) + '</span></h3><div class="ar-slots">' + t.map((n, i) => slotHtml('rc', n, i, null).replace(/ data-slot="[^"]*"/, '').replace(/<button type="button" class="x"[^>]*>×<\/button>/, '')).join('') + '</div></div>').join('') + '</div>'
          + '<div class="ar-row ar-sp" style="margin-top:10px"><span class="muted">' + (P.src === 'mine15' ? '지금 3덱의 니케 15명을 다시 나눈 결과입니다. BlaBla 연동을 하면 보유 니케 전체에서 찾습니다.' : '연동된 보유 니케 전체에서 같은 니케가 겹치지 않게 찾았습니다.') + '</span><button class="primary" type="button" data-sa-apply>추천 배치를 내 덱에 적용</button></div>');
    }, 30);
  }
  function bindSA() {
    const f = $('#sa-file'), d = $('#sa-drop'); if (!f || f.dataset.b) return; f.dataset.b = 1;
    f.addEventListener('change', (e) => { const L = [...(e.target.files || [])]; if (L.length) saRead(L); e.target.value = ''; });
    d.addEventListener('dragover', (e) => { e.preventDefault(); d.classList.add('on'); });
    d.addEventListener('dragleave', () => d.classList.remove('on'));
    d.addEventListener('drop', (e) => { e.preventDefault(); d.classList.remove('on'); const L = [...(e.dataTransfer.files || [])].filter((x) => x.type.startsWith('image/')); if (L.length) saRead(L.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))); });
    $('#ar-sa').querySelectorAll('[data-sa-cp]').forEach((inp) => inp.addEventListener('change', () => { const k = inp.dataset.saCp, r = +k[0]; learnDigits(r, k[1], inp.value); st.sa[r][k[1] === 'o' ? 'cpO' : 'cpM'] = inp.value.replace(/[^\d?]/g, ''); save(); renderSA(); }));
  }
  document.addEventListener('paste', (e) => { const t = document.getElementById('tab-arena'), sh = document.getElementById('ar-shot'); if (!built || !t || !t.classList.contains('on') || (sh && !sh.hidden)) return; const L = [...((e.clipboardData && e.clipboardData.items) || [])].filter((x) => x.type.startsWith('image/')).map((x) => x.getAsFile()); if (L.length) saRead(L); });

  window.addEventListener('focus', () => { const t = document.getElementById('tab-arena'); if (built && t && t.classList.contains('on')) { renderSync(); renderSlots('mine'); renderRes(); } });
  window.doroArena = { show };
})();
