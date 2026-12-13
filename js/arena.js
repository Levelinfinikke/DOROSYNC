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
    + '#tab-arena .ar-s .ar-el{position:absolute;inset:0 0 auto 0;height:4px;background:var(--ec);z-index:2}'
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
    + '#tab-arena .ar-rc{border:1px solid var(--line);border-radius:12px;padding:14px;margin-bottom:12px;background:var(--card)}#tab-arena .ar-rc.ar-first{border:2px solid var(--accent)}'
    + '#tab-arena .ar-rh{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:start;margin-bottom:10px}'
    + '#tab-arena .ar-pct{font-size:34px;font-weight:700;line-height:1;color:var(--accent-text);font-variant-numeric:tabular-nums;text-align:right}#tab-arena .ar-pct small{display:block;font-size:12px;color:var(--muted);font-weight:400;margin-top:4px}'
    + '#tab-arena .ar-lv{display:inline-block;font-size:12px;font-weight:700;border-radius:6px;padding:2px 8px;margin-right:6px}#tab-arena .ar-lv.sim{background:var(--ok);color:#fff}#tab-arena .ar-lv.near{background:var(--blue);color:#fff}#tab-arena .ar-lv.est{background:var(--line);color:var(--ink)}'
    + '#tab-arena .ar-why{margin:10px 0 0;padding:0;list-style:none;display:grid;gap:3px;font-size:13.5px}#tab-arena .ar-why li{padding-left:18px;position:relative}#tab-arena .ar-why li::before{content:"";position:absolute;left:3px;top:.55em;width:8px;height:8px;border-radius:50%;background:var(--ok)}#tab-arena .ar-why li.ar-no::before{background:var(--bad)}'
    + '#tab-arena .ar-tip{margin-top:8px;font-size:13px;background:var(--warn-bg);color:var(--warn-ink);border-radius:8px;padding:8px 10px}'
    + '#tab-arena .ar-inv{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-top:4px;font-size:11.5px;color:var(--muted);text-align:center;font-variant-numeric:tabular-nums}#tab-arena .ar-inv .lo{color:var(--bad);font-weight:700}'
    + '#tab-arena .ar-kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:10px 0 0}#tab-arena .ar-kp div{background:var(--input);border:1px solid var(--input-line);border-radius:10px;padding:8px 10px}#tab-arena .ar-kp small{display:block;color:var(--muted);font-size:12px}#tab-arena .ar-kp b{font-size:18px}'
    + '#ar-pick,#ar-shot{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:12px}#ar-pick[hidden],#ar-shot[hidden]{display:none}'
    + '.ar-box{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:14px;width:min(860px,100%);max-height:92vh;display:grid;grid-template-rows:auto auto minmax(0,1fr) auto;gap:10px;padding:14px}'
    + '.ar-pg{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));grid-auto-rows:150px;gap:8px;align-content:start;padding:2px}'
    + '#ar-pick .ar-pc{position:relative;display:block;width:100%;height:150px;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--input);cursor:pointer;padding:0;margin:0;color:inherit;font:inherit;text-align:left}'
    + '#ar-pick .ar-pc img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 8%}#ar-pick .ar-pc::after{content:"";position:absolute;inset:auto 0 0 0;height:45%;background:linear-gradient(transparent,rgba(0,0,0,.85))}'
    + '#ar-pick .ar-pc span{position:absolute;left:6px;right:6px;bottom:5px;z-index:2;color:#fff;font-size:13px;font-weight:700;line-height:1.25;text-align:left;word-break:keep-all}#ar-pick .ar-pc i{position:absolute;inset:0 0 auto 0;height:4px;background:var(--ec);z-index:2}#ar-pick .ar-pc.own{outline:2px solid var(--ok);outline-offset:-2px}#ar-pick .ar-pc:hover{border-color:var(--accent)}#tab-arena button.ar-s,#ar-pick button.ar-pc{border-radius:10px!important}#tab-arena .ar-s .x{border-radius:6px!important}' /* 사이트 공통 button 규칙(999px 알약 모양)을 카드에서는 끔 */
    + ''
    + '.ar-seg{display:flex;flex-wrap:wrap;gap:6px}.ar-seg button{border:1px solid var(--line);background:transparent;color:inherit;border-radius:99px;padding:5px 12px;font:inherit;font-size:13px;cursor:pointer}.ar-seg button.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}'
    + '.ar-cv{position:relative;overflow:auto;max-height:56vh;background:#000;border-radius:10px;touch-action:none}.ar-cv canvas{display:block;max-width:100%;cursor:crosshair}'
    + '.ar-guess{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.ar-guess select{width:100%;font:inherit;font-size:13px;padding:4px;border-radius:6px;border:1px solid var(--line);background:var(--input);color:inherit}'
    + '.ar-guess .cell{display:grid;gap:4px;font-size:12px}.ar-guess canvas{width:100%;border-radius:6px;background:#000}';

  const CSS2 = '#tab-arena .sa-watch{margin-top:10px;padding:10px 12px;border:1px solid var(--line);border-radius:12px}#tab-arena .sa-wlog{margin:8px 0 0;padding-left:18px;font-size:12px;color:var(--muted)}#tab-arena .sa-drop{border:2px dashed var(--line);border-radius:12px;padding:18px;text-align:center;cursor:pointer;color:var(--muted)}#tab-arena .sa-drop.on{border-color:var(--accent);color:var(--accent-text)}'
    + '#tab-arena .sa-rounds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px}@media(max-width:1180px){#tab-arena .sa-rounds{grid-template-columns:minmax(0,1fr)}}'
    + '#tab-arena .sa-r{border:1px solid var(--line);border-radius:12px;padding:10px;display:grid;gap:8px}#tab-arena .sa-r h3{margin:0;font-size:15px;display:flex;justify-content:space-between;align-items:center}'
    + '#tab-arena .sim-log{max-height:420px;overflow:auto;display:grid;gap:3px;font-size:13px;margin-top:8px}#tab-arena .sim-ev{display:grid;grid-template-columns:52px 1fr;gap:8px;align-items:center;padding:4px 8px;border-radius:6px;border-left:4px solid var(--blue);background:color-mix(in srgb,var(--blue) 10%,transparent)}#tab-arena .sim-ev.o{border-left-color:var(--bad);background:color-mix(in srgb,var(--bad) 10%,transparent)}#tab-arena .sim-ev b{font-variant-numeric:tabular-nums}#tab-arena .sim-cols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}@media(max-width:760px){#tab-arena .sim-cols{grid-template-columns:minmax(0,1fr)}}#tab-arena .sa-resrow{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#tab-arena .sa-rb{border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-size:13px;padding:4px 14px;cursor:pointer}#tab-arena .sa-rb.on.w{background:var(--ok);border-color:var(--ok);color:#fff}#tab-arena .sa-rb.on.l{background:var(--bad);border-color:var(--bad);color:#fff}#tab-arena .sa-ana{border-top:1px solid var(--line);padding-top:8px;display:grid;gap:8px;font-size:13.5px}#tab-arena .sa-ana h4{margin:0;font-size:14px}#tab-arena .sa-bars{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:3px 8px;align-items:center;font-size:12.5px}#tab-arena .sa-bar{height:8px;border-radius:4px;background:var(--line);overflow:hidden}#tab-arena .sa-bar i{display:block;height:100%;background:var(--accent)}#tab-arena .sa-bar.o i{background:var(--bad)}#tab-arena .sa-dead{opacity:.45;text-decoration:line-through}#tab-arena .sa-hist{margin-top:10px;font-size:13px}#tab-arena .sa-hist summary{cursor:pointer}#tab-arena .sa-sides{display:grid;gap:8px 14px}#tab-arena .sa-side{display:grid;gap:6px;align-content:start}@media(min-width:680px) and (max-width:1180px){#tab-arena .sa-sides{grid-template-columns:repeat(2,minmax(0,1fr))}}#tab-arena .sa-r .ar-slots{gap:4px}#tab-arena .sa-r .ar-s .n{font-size:11px;max-height:2.5em}#tab-arena .sa-r .ar-s .n small{display:none}@media(min-width:1181px){#tab-arena .sa-r .ar-s .p{display:none}}#tab-arena .sa-cp{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px;align-items:center;font-size:12.5px;color:var(--muted)}#tab-arena .sa-cp input{min-height:34px;font-size:15px;padding:4px 8px}'
    + '#tab-arena .sa-cp input.q{border-color:var(--bad)}#tab-arena .sa-p{font-size:26px;font-weight:700;color:var(--accent-text);font-variant-numeric:tabular-nums}#tab-arena .sa-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:12px}'
    + '#tab-arena .sa-sum div{background:var(--input);border:1px solid var(--input-line);border-radius:10px;padding:10px 12px}#tab-arena .sa-sum small{display:block;color:var(--muted);font-size:12px}#tab-arena .sa-sum b{font-size:24px;font-variant-numeric:tabular-nums}#tab-arena .sa-sum b.up{color:var(--ok)}';
  const CSS3 = '#tab-arena #ar-views{justify-content:center}#tab-arena .lg-tier{margin-top:14px}#tab-arena .lg-tier h3{margin:0 0 4px;font-size:15px}#tab-arena .lg-tier h3 small{color:var(--muted);font-weight:400;font-size:13px;margin-left:4px}'
    + '#tab-arena .lg-r{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:start;padding:7px 0;border-top:1px solid var(--line)}#tab-arena .lg-ds{display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px}'
    + '#tab-arena .lg-res{display:inline-grid;place-items:center;min-width:40px;height:26px;border-radius:6px;font-size:13px;color:#fff;background:var(--ok);margin-top:2px}#tab-arena .lg-res.l{background:var(--bad)}#tab-arena .lg-res.m{background:var(--line);color:var(--ink)}'
    + '#tab-arena .lg-d{display:inline-flex;flex-wrap:wrap;gap:3px;cursor:pointer;border-radius:8px;padding:2px;outline:1px solid transparent}#tab-arena .lg-d:hover{outline-color:var(--accent)}#tab-arena .lg-vs{color:var(--muted);font-size:12px}'
    + '#tab-arena .lg-c{display:inline-block;padding:2px 7px;border-radius:6px;border-left:3px solid var(--ec);background:var(--input);font-size:13px;white-space:nowrap}#tab-arena .lg-c.df{background:var(--warn-bg);color:var(--warn-ink);font-weight:700}#tab-arena .lg-c.uk{border-left-style:dashed}'
    + '#tab-arena .lg-m{flex-basis:100%;color:var(--muted);font-size:12px}#tab-arena .lg-add{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}@media(max-width:760px){#tab-arena .lg-add{grid-template-columns:minmax(0,1fr)}}#tab-arena .lg-x{padding:2px 9px}#tab-arena textarea.ar-in{font-size:14px;resize:vertical}'
    + '#tab-arena .ar-pk{display:inline-grid;justify-items:center;gap:2px;--cw:46px;vertical-align:top}#tab-arena .ar-pk em{font-style:normal;font-size:11px;line-height:1.2;max-width:calc(var(--cw) + 6px);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#tab-arena .ar-pk .pk{cursor:inherit;touch-action:auto;transform:none}#tab-arena .ar-pk .pk-nm{display:none}'
    + '#tab-arena .ar-pkf{display:block;width:var(--cw);aspect-ratio:9/16;position:relative;border-radius:6px;overflow:hidden;background:var(--input);border-top:3px solid var(--ec,#888)}#tab-arena .ar-pkf img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 8%}'
    + '#tab-arena .ar-pk.df .pk,#tab-arena .ar-pk.df .ar-pkf{outline:2px solid var(--accent);outline-offset:1px;border-radius:6px}#tab-arena .ar-pk.dead .pk,#tab-arena .ar-pk.dead .ar-pkf{filter:grayscale(1) brightness(.55)}#tab-arena .ar-pk.ask .ar-pkf{outline:2px dashed var(--warn-ink);outline-offset:1px}'
    + '#tab-arena .lg-tm{display:inline-flex;gap:4px;padding:6px;border-radius:10px;border:1px solid var(--line)}#tab-arena .lg-tm[data-lq-set]{cursor:pointer}#tab-arena .lg-tm.w{background:color-mix(in srgb,var(--ok) 20%,transparent);border-color:color-mix(in srgb,var(--ok) 55%,transparent)}#tab-arena .lg-tm.l{background:color-mix(in srgb,var(--bad) 18%,transparent);border-color:color-mix(in srgb,var(--bad) 50%,transparent)}'
    + '#tab-arena .lg-r{display:flex;flex-wrap:wrap;gap:8px;align-items:center;grid-template-columns:none}#tab-arena .lg-bl .lg-tm{--cw:56px;justify-content:center}#tab-arena .lg-bl .ar-pk{--cw:56px}#tab-arena .lg-cell{border:0;background:none;padding:0;margin:0;border-radius:6px!important;cursor:pointer;color:inherit;font:inherit}'
    + '#tab-arena .lg-askr{display:flex;flex-wrap:wrap;gap:4px;align-items:center}#tab-arena .lg-askr img{height:26px;border-radius:4px}#tab-arena .lg-askr button{padding:2px 8px;font-size:12px}#tab-arena .lg-bl .lg-bg{margin-top:8px;display:flex;flex-wrap:wrap;gap:10px}#tab-arena .lg-bl .lg-bs{flex:1 1 320px}#tab-arena .lg-bl .lg-tm{display:flex}#tab-arena .lg-dks{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}#tab-arena .lg-dks.n1{max-width:480px}#tab-arena .lg-fb{cursor:pointer}#tab-arena .lg-sec+.lg-sec{margin-top:18px;padding-top:14px;border-top:1px solid var(--line)}#tab-arena [hidden]{display:none!important}#tab-arena .lg-add .ar-slots{max-width:420px}#tab-arena #lg-res[hidden]{display:none}'
    + '#tab-arena .ar-s.pks{container-type:inline-size;aspect-ratio:9/16;border:0;background:none;overflow:visible}#tab-arena .ar-s.pks::after{display:none}#tab-arena .ar-s.pks .pk{--cw:100cqw;cursor:pointer;touch-action:auto;transform:none}#tab-arena .ar-s.pks .x{z-index:5}'
    + '#tab-arena .lg-bl{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-top:10px}#tab-arena .lg-bg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}@media(max-width:760px){#tab-arena .lg-bg{grid-template-columns:minmax(0,1fr)}}#tab-arena .lg-bs{display:grid;gap:6px;align-content:start}'
    + '#tab-arena .lg-bc{display:grid;grid-template-columns:54px minmax(0,1fr) auto;gap:8px;align-items:center;padding:4px;border-radius:8px}#tab-arena .lg-bc>img{width:54px;height:55px;object-fit:cover;border-radius:6px}#tab-arena .lg-bc.dead>img{opacity:.75}#tab-arena .lg-bc.ask{background:var(--warn-bg)}'
    + '#tab-arena .lg-bn{display:grid;gap:4px;min-width:0}#tab-arena .lg-bn>img{max-width:100%;height:auto;max-height:30px;justify-self:start;border-radius:4px}#tab-arena .lg-ask{font-size:13px;font-weight:700;color:var(--warn-ink)}#tab-arena .lg-sug{display:flex;flex-wrap:wrap;gap:4px}#tab-arena .lg-sug button,#tab-arena .lg-bb button{padding:2px 8px;font-size:12px}#tab-arena .lg-bb{display:grid;gap:4px}';
  const A = window.DORO_ARENA_DATA, E = window.NikkeEngine;
  E.load(A.nikke); E.loadMeta(A.meta);
  const ALL = A.nikke.nikkes, CV = A.meta.model.cv;
  const byCode = {};
  ALL.forEach((n) => { if (n.bl) (byCode[n.bl] = byCode[n.bl] || []).push(n); });

  const st = { opp: [null, null, null, null, null], mine: [null, null, null, null, null], cpT: '', mode: 'owned', rec: {}, cal: {}, sa: null, learn: {}, dig: {}, hist: [], saId: 0, view: 'counter', lq: [null, null, null, null, null], lqx: [], lw: [null, null, null, null, null], ll: [null, null, null, null, null] };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 저장 없음 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 저장 불가 */ } };

  const img = (n) => (n && n.bl ? (window.doroBLImg ? window.doroBLImg(n.bl) : 'portraits/' + n.bl + '.webp') : '');
  const get = (id) => (id ? E.get(id) : null);
  const teamOf = (ids) => ids.map(get);
  const tKey = (t) => t.filter(Boolean).map((n) => n.id).sort().join(',');
  const recKey = (mine, theirs) => tKey(theirs) + '|' + tKey(mine);
  const $ = (q) => document.querySelector('#tab-arena ' + q);
  /* 슬롯 묶음: 'opp' · 'mine' · 스페셜 아레나 'sa0o'(1라운드 상대) · 'sa0m'(1라운드 내 덱) … */
  const arrOf = (side) => (side[0] === 'b' ? blArr(side) : side[0] === 'q' ? st.lqs[+side[1]] : side.startsWith('sa') ? st.sa[+side[2]][side[3] === 'o' ? 'opp' : 'mine'] : st[side]);
  const reSide = (side) => { if (LSIDE[side] || side[0] === 'b' || side[0] === 'q') { if (side === 'lw' || side === 'll') logSync = true; renderLog(); } else if (side.startsWith('sa')) { renderSA(); } else { renderSlots(side); renderRes(); } };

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
    if (!document.getElementById('ar-css')) { const s = document.createElement('style'); s.id = 'ar-css'; s.textContent = CSS + CSS2 + CSS3; document.head.appendChild(s); }
    if (!built) { built = true; root.innerHTML = '<div class="ar"><div id="ar-vl"></div></div>'; root.addEventListener('click', onClick); }
    st.view = 'log'; renderLog();
  }
  function renderAll() { renderSync(); renderSA(); renderDef(); renderSim(); renderSlots('opp'); renderSlots('mine'); renderMode(); renderRes(); }
  function renderSync() {
    const sy = synced(), el = $('#ar-sync'); if (!el) return;
    if (!sy) { el.innerHTML = '<p class="muted" style="margin:10px 0 0">BlaBla 연동을 하면 보유 니케·스킬·코어·전투력으로 추천합니다. <button class="ghost sm" type="button" data-bl>BlaBla 연동</button></p>'; return; }
    const me = sy.me;
    el.innerHTML = '<div class="ar-kp"><div><small>' + esc(me.role || '지휘관') + '</small><b>싱크로 ' + fmt(me.synchro) + '</b></div><div><small>연동 니케</small><b>' + sy.pool.length + '명</b></div><div><small>1군 전투력</small><b>' + fmt(me.top5) + '</b></div><div><small>연동 시각</small><b style="font-size:14px">' + (sy.at ? new Date(sy.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-') + '</b></div></div>';
  }
  function slotHtml(side, n, i, sy) {
    if (!n) return '<button type="button" class="ar-s e" data-slot="' + side + i + '">P' + (i + 1) + '<br>＋</button>';
    const s = side === 'mine' ? invOf(sy, n) : null, miss = side === 'mine' && sy && !s, raw = pkRaw(n, n.ko);
    if (raw) return '<div class="ar-s pks' + (miss ? ' miss' : '') + '" role="button" tabindex="0" data-slot="' + side + i + '" title="' + esc(n.ko) + '">' + raw + '<button type="button" class="x" data-x="' + side + i + '" aria-label="비우기">×</button></div>';
    return '<div class="ar-s' + (miss ? ' miss' : '') + '" role="button" tabindex="0" data-slot="' + side + i + '" style="--ec:' + (ELC[n.e] || '#888') + '" title="' + esc(n.ko) + '">'
      + (img(n) ? '<img alt="" loading="lazy" src="' + esc(img(n)) + '" onerror="this.remove()">' : '') + '<i class="ar-el"></i><span class="p">P' + (i + 1) + '</span><span class="b">' + PH[n.b] + '</span>'
      + '<span class="n">' + esc(n.ko) + '<small>' + (s ? fmt(s.combat) : esc(n.w + ' · ' + n.rank)) + '</small></span><button type="button" class="x" data-x="' + side + i + '" aria-label="비우기">×</button></div>';
  }
  function renderSlots(side) {
    if (built && (side === 'opp' || side === 'mine')) setTimeout(() => renderSim(), 0);
    const sy = synced(), t = teamOf(arrOf(side)), el = $('#ar-' + side); if (!el) return;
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
    return '<div class="ar-rc' + (i === 0 ? ' ar-first' : '') + '"><div class="ar-rh"><div><span class="ar-lv ' + pr.level + '">' + LV_TXT[pr.level] + '</span><span class="muted">' + esc(base) + '</span>'
      + (cp ? '<div class="muted" style="margin-top:4px">덱 전투력 ' + fmt(cp) + '</div>' : '') + '</div><div class="ar-pct">' + Math.round(pr.p * 100) + '%<small>예상 승률</small></div></div>'
      + '<div class="ar-slots">' + c.team.map((n, j) => slotHtml('rc', n, j, null).replace('data-slot="rc' + j + '"', '').replace(/<button type="button" class="x"[^>]*>×<\/button>/, '')).join('') + '</div>'
      + (sy ? '<div class="ar-inv">' + c.team.map((n) => invLine(invOf(sy, n))).join('') + '</div>' : '')
      + (c.missing.length ? '<div class="ar-tip">없는 니케: ' + c.missing.map((n) => esc(n.ko)).join(', ') + '</div>' : '')
      + '<ul class="ar-why">' + reasons(pr, c.team, theirs).map(([ok, t]) => '<li class="' + (ok ? '' : 'ar-no') + '">' + esc(t) + '</li>').join('') + '</ul>' + tip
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
      const ex = saExcluded(), pool2 = ex.size ? pool.filter((n) => !ex.has(n.bl || n.id)) : pool;
      const out = E.recommendTeams(pool2, theirs, { top: 5, recordFor: (t) => st.rec[recKey(t, theirs)] || null, cpFor: (t) => teamCP(t, sy), cpTheirs: cpT, bias: realBias() });
      last = out.list;
      const note = st.mode === 'owned' && !useOwn ? '<p class="ar-tip" style="margin:0 0 10px">BlaBla 연동 정보가 없어 모든 니케 기준으로 추천했습니다.</p>' : '';
      const exNote = ex.size ? '<p class="ar-tip" style="margin:0 0 10px">스페셜 아레나 ROUND 0' + (st.saFrom + 1) + ' 추천: 다른 두 라운드 덱의 니케 ' + ex.size + '명은 다시 쓸 수 없어 뺐습니다. <button class="ghost sm" type="button" data-sa-free>빼지 않기</button></p>' : '';
      const weak = out.list.filter((c, i) => i > 0 && c.pr.p < 0.3).length; out.list = out.list.filter((c, i) => i === 0 || c.pr.p >= 0.3); last = out.list; /* 30% 미만 덱은 추천이라 보기 어려워 뺌(1번은 항상 표시) */
      res.innerHTML = exNote + note + (out.list.length ? out.list.map((c, i) => cardHtml(c, i, theirs, useOwn ? sy : null)).join('') : '<p class="muted">버스트 Ⅰ·Ⅱ·Ⅲ을 갖춘 5명 조합을 만들 수 없습니다.</p>');
      $('#ar-goal').innerHTML = useOwn && out.goals.length ? '<h3 style="margin:16px 0 8px;font-size:15px">육성 목표: 1~2명만 더 있으면 검증된 카운터</h3>' + out.goals.map((c) => '<div class="ar-rc"><div class="ar-rh"><div><span class="muted">메타 덱 "' + esc(A.meta.teams[c.base].label) + '"</span><div style="margin-top:4px"><b>' + c.team.map((x) => esc(x.ko)).join(' · ') + '</b></div><div class="ar-tip">필요: ' + c.missing.map((x) => esc(x.ko)).join(', ') + '</div></div><div class="ar-pct" style="font-size:26px">' + Math.round(c.pr.p * 100) + '%</div></div></div>').join('') : '';
      $('#ar-stat').textContent = out.searched + '개 조합 비교' + (weak ? ' · 30% 미만 ' + weak + '개 숨김' : '');
    }, 30);
  }
  function renderMine(theirs) {
    const el = $('#ar-mine-res'); if (!el) return;
    const mine = teamOf(st.mine);
    if (mine.filter(Boolean).length < 5 || theirs.filter(Boolean).length < 5) { el.innerHTML = '<p class="muted" style="margin:8px 0 0">내 덱 5명도 채우면 지금 덱의 예상 승률을 보여줍니다.</p>'; return; }
    const sy = synced(), cpm = teamCP(mine, sy), cpT = +st.cpT || 0;
    const pr = E.predict(mine, theirs, { cpMine: cpm, cpTheirs: cpT, record: st.rec[recKey(mine, theirs)] || null, bias: realBias() });
    el.innerHTML = '<div class="ar-rc" style="margin:10px 0 0"><div class="ar-rh"><div><span class="ar-lv ' + pr.level + '">' + LV_TXT[pr.level] + '</span>' + (cpm ? '<span class="muted">덱 전투력 ' + fmt(cpm) + '</span>' : '') + '</div><div class="ar-pct">' + Math.round(pr.p * 100) + '%<small>지금 덱 예상 승률</small></div></div>'
      + (sy ? '<div class="ar-inv">' + mine.map((n) => invLine(n && invOf(sy, n))).join('') + '</div>' : '')
      + '<div class="sa-resrow" style="margin-top:8px"><span class="muted">이 덱으로 싸운 결과</span><button type="button" class="sa-rb" data-mine-res="w">이김</button><button type="button" class="sa-rb" data-mine-res="l">짐</button></div>'
      + '<ul class="ar-why">' + reasons(pr, mine, theirs).map(([ok, t]) => '<li class="' + (ok ? '' : 'ar-no') + '">' + esc(t) + '</li>').join('') + '</ul></div>';
  }

  /* ---------- 클릭 ---------- */
  function onClick(e) {
    const t = e.target;
    if (logClick(t)) return;
    const x = t.closest('[data-x]'); if (x) { const s = x.dataset.x; arrOf(s.slice(0, -1))[+s.slice(-1)] = null; save(); reSide(s.slice(0, -1)); return; }
    const sl = t.closest('[data-slot]'); if (sl && sl.dataset.slot) { const s = sl.dataset.slot; openPick(s.slice(0, -1), +s.slice(-1)); return; }
    const mt = t.closest('[data-meta]'); if (mt) { st.opp = A.meta.teams[mt.dataset.meta].ids.map((i) => (i && E.get(i) ? i : null)); save(); renderSlots('opp'); renderRes(); return; }
    const cl = t.closest('[data-clr]'); if (cl) { st[cl.dataset.clr] = [null, null, null, null, null]; save(); renderSlots(cl.dataset.clr); renderRes(); return; }
    const md = t.closest('[data-m]'); if (md) { st.mode = md.dataset.m; save(); renderMode(); renderRes(); return; }
    const sh = t.closest('[data-shot]'); if (sh) { openShot(sh.dataset.shot); return; }
    const sat = t.closest('[data-sa-target]'); if (sat) { saTarget = +sat.dataset.saTarget; saMsg = '다음 붙여넣기(Ctrl+V)는 ROUND 0' + (saTarget + 1) + '에 들어갑니다.'; const b = $('#sa-msg'); if (b) b.textContent = saMsg; return; }
    const sres = t.closest('[data-sa-res]'); if (sres) { const k = +sres.dataset.saRes[0], v = sres.dataset.saRes[1]; setResult(k, st.sa[k].res === v ? null : v); renderSA(); return; }
    const sana = t.closest('[data-sa-ana]'); if (sana) { saTarget = { k: +sana.dataset.saAna, kind: 'res' }; saMsg = 'ROUND 0' + (saTarget.k + 1) + '의 전투 결과(전투 기록) 화면을 Ctrl+V로 붙여넣거나 위에서 골라 주세요.'; const b = $('#sa-msg'); if (b) b.textContent = saMsg; return; }
    const sfix = t.closest('[data-sa-fix]'); if (sfix) { const k = +sfix.dataset.saFix, r = st.sa[k]; if (r.ana && r.ana.fix) { r.mine = r.ana.fix.slice(); r.res = null; r.ana.applied = true; save(); renderSA(); } return; }
    const mres = t.closest('[data-mine-res]'); if (mres) { const mine = teamOf(st.mine), theirs = teamOf(st.opp); if (mine.filter(Boolean).length === 5 && theirs.filter(Boolean).length === 5) { addHist({ key: 'one-' + Date.now(), mine: st.mine.slice(), opp: st.opp.slice(), cpM: teamCP(mine, synced()), cpO: +st.cpT || 0, res: mres.dataset.mineRes }); save(); renderRes(); renderSA(); } return; }
    const wt = t.closest('[data-watch]'); if (wt) { if (wt.dataset.watch === 'start') watchStart(); else if (wt.dataset.watch === 'now') watchNow(); else if (wt.dataset.watch === 'pip') pipOpen(); else watchStop(); return; }
    const sm = t.closest('[data-sim]'); if (sm) { runSim(sm.dataset.sim); return; }
    const sd = t.closest('[data-sim-dur]'); if (sd) { st.simDur = +sd.dataset.simDur; save(); renderSim(); return; }
    const dm = t.closest('[data-def-mode]'); if (dm) { st.defMode = dm.dataset.defMode; save(); renderDef(); return; }
    if (t.closest('[data-hist-clear]')) { st.hist.forEach((h) => recAdj(h, -1)); st.hist = []; save(); renderSA(); renderRes(); return; }
    if (t.closest('[data-sa-clear]')) { st.sa = null; saCells = []; save(); renderSA(); return; }
    const sap = t.closest('[data-sa-apply]'); if (sap) { const plan = saLast && saLast.best; if (plan) { plan.teams.forEach((tm, r) => { st.sa[r].mine = tm.map((n) => n.id); }); save(); renderSA(); } return; }
    const sas = t.closest('[data-sa-send]'); if (sas) { const r = st.sa[+sas.dataset.saSend]; st.opp = r.opp.slice(); st.mine = r.mine.slice(); st.cpT = r.cpO || ''; st.saFrom = +sas.dataset.saSend; save(); renderSlots('opp'); renderSlots('mine'); $('#ar-cpt').value = st.cpT; renderRes(); document.querySelector('#tab-arena .ar-g').scrollIntoView({ behavior: 'smooth' }); return; }
    if (t.closest('[data-sa-free]')) { st.saFrom = null; save(); renderRes(); return; }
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
      saLearn(pk.side, pk.i, c.dataset.id); arr[pk.i] = c.dataset.id; save(); m.hidden = true; if (pk.side[0] === 'q') logQueryTouched(+pk.side[1]); if (pk.side[0] === 'b') blPicked(pk.side, pk.i); reSide(pk.side);
      if (LSIDE[pk.side] || pk.side[0] === 'b' || pk.side[0] === 'q') { const nx = arr.indexOf(null); if (nx >= 0) openPick(pk.side, nx); } /* 실전기록: 다음 빈칸으로 바로 */
    });
    m.querySelector('#ar-pq').addEventListener('input', drawPick);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { m.hidden = true; const s = document.getElementById('ar-shot'); if (s) s.hidden = true; } });
    return m;
  }
  function openPick(side, i) { pk.side = side; pk.i = i; const m = pickBox(); m.querySelector('#ar-pt').textContent = side[0] === 'q' ? '검색 덱 ' + (+side[1] + 1) + ' P' + (i + 1) : side[0] === 'b' ? '전투 기록 ' + (side.slice(-1) === 'L' ? '왼쪽' : '오른쪽') + ' P' + (i + 1) : LSIDE[side] ? LSIDE[side] + ' P' + (i + 1) : (side.startsWith('sa') ? (+side[2] + 1) + '라운드 ' : '') + (side === 'opp' || side[3] === 'o' ? '상대' : '내') + ' 덱 P' + (i + 1); m.querySelector('#ar-pq').value = ''; m.hidden = false; drawPick(); m.querySelector('#ar-pq').focus(); }
  function drawPick() {
    const m = pickBox(), q = m.querySelector('#ar-pq').value.trim().replace(/\s+/g, '').toLowerCase(), sy = synced();
    m.querySelector('#ar-pph').innerHTML = [['all', '전체'], ['1', 'Ⅰ'], ['2', 'Ⅱ'], ['3', 'Ⅲ']].map(([v, l]) => '<button type="button" data-ph="' + v + '" class="' + (pk.ph === v ? 'on' : '') + '">' + l + '</button>').join('') + (sy ? '<button type="button" data-ph="own" class="' + (pk.own ? 'on' : '') + '">보유만</button>' : '');
    const isCho = q && /^[ㄱ-ㅎ]+$/.test(q);
    const hit = (n) => { if (!q) return true; const nm = n.ko.replace(/\s+/g, '').toLowerCase(), nk = NICKS[n.id] || []; /* 실전기록 별명(스화·프바…)도 찾음 */ return isCho ? cho(nm).includes(q) || nk.some((k) => cho(k).includes(q)) : nm.includes(q) || nk.some((k) => k.includes(q)) || (n.en || '').toLowerCase().includes(q) || (n.s || []).some((s) => s.includes(q)); };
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
  async function loadShot(file) {
    try { await loadPorts(); const res = readShotSA(await imgData(file), synced()); if (res.found >= 7) { st.opp = res.R.opp; st.mine = res.R.mine; st.cpT = cpNum(res.R.cpO) ? String(cpNum(res.R.cpO)) : ''; save(); shotBox().hidden = true; $('#ar-cpt').value = st.cpT; renderSlots('opp'); renderSlots('mine'); renderRes(); $('#ar-match').textContent = '스페셜 아레나 대전 화면으로 보고 상대 덱·내 덱·상대 전투력을 한 번에 읽었습니다. ' + $('#ar-match').textContent; return; } } catch (e) { /* 일반 스크린샷: 아래 드래그 방식 */ }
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
  /* 숫자 견본: 받은 스크린샷 3장의 전투력 6개를 2000·1920·1600·1280·1024px로 줄였다가 읽은 글자 (해상도별 1개씩). 4는 아직 없음 */
  const DIG = {"0":[[0.55,-0.55,-1.06,-1.17,-1.14,-1.16,-1.12,-1.2,-1.01,0.21,-0.31,-1.14,-1.18,-0.87,-0.89,-0.93,-0.83,-0.95,-1.22,-0.53,-0.79,-1.14,-0.41,0.67,0.79,0.86,0.81,0.49,-0.68,-0.79,-0.86,-1.11,-0.04,1.22,1.4,1.43,1.36,1.05,-0.36,-0.86,-0.9,-1.09,-0.02,1.23,1.4,1.44,1.42,1.06,-0.34,-0.88,-0.81,-1.1,-0.03,1.23,1.41,1.42,1.41,1.06,-0.33,-0.85,-0.85,-1.11,-0.01,1.24,1.41,1.41,1.4,1.07,-0.33,-0.86,-0.85,-1.12,0.01,1.25,1.41,1.43,1.42,1.07,-0.33,-0.86,-0.84,-1.11,-0.02,1.22,1.4,1.42,1.41,1.07,-0.34,-0.87,-0.83,-1.12,-0.01,1.24,1.41,1.41,1.41,1.09,-0.31,-0.86,-0.86,-1.13,-0.0,1.25,1.39,1.4,1.4,1.08,-0.34,-0.87,-0.89,-1.17,-0.01,1.23,1.39,1.42,1.4,1.05,-0.36,-0.87,-0.86,-1.08,-0.3,0.82,1.12,1.18,1.08,0.68,-0.54,-0.82,-0.56,-1.25,-1.06,-0.68,-0.76,-0.78,-0.74,-0.81,-1.19,-0.67,0.28,-0.76,-1.11,-1.18,-1.19,-1.14,-1.13,-1.18,-1.07,-0.01,1.21,0.48,0.04,-0.14,-0.08,-0.09,-0.1,-0.11,0.17,0.95],[1.08,0.29,-0.29,-0.44,-0.49,-0.53,-0.49,-0.48,-0.33,0.58,0.5,-0.63,-1.13,-1.1,-1.1,-1.12,-1.11,-1.13,-1.18,-0.23,-0.25,-1.24,-1.12,-0.54,-0.38,-0.41,-0.39,-0.5,-1.08,-0.86,-0.55,-1.34,-0.51,0.6,0.98,0.94,0.99,0.73,-0.39,-1.0,-0.57,-1.31,-0.22,1.06,1.47,1.46,1.47,1.18,-0.12,-0.99,-0.58,-1.3,-0.23,1.0,1.42,1.39,1.44,1.15,-0.14,-0.98,-0.59,-1.33,-0.23,1.02,1.44,1.41,1.48,1.2,-0.09,-0.99,-0.59,-1.34,-0.28,1.03,1.46,1.39,1.46,1.2,-0.11,-0.99,-0.59,-1.3,-0.25,1.04,1.45,1.38,1.42,1.2,-0.12,-0.97,-0.6,-1.32,-0.25,1.04,1.45,1.39,1.45,1.2,-0.14,-0.99,-0.59,-1.35,-0.29,1.03,1.46,1.42,1.41,1.19,-0.13,-0.97,-0.62,-1.3,-0.25,1.0,1.42,1.42,1.44,1.17,-0.16,-1.0,-0.63,-1.31,-0.28,0.92,1.35,1.38,1.36,1.05,-0.17,-0.99,-0.51,-1.32,-0.66,0.28,0.62,0.64,0.65,0.38,-0.54,-0.96,-0.12,-1.16,-1.18,-0.82,-0.73,-0.77,-0.77,-0.83,-1.12,-0.67,0.86,-0.06,-0.53,-0.64,-0.7,-0.69,-0.69,-0.68,-0.57,0.3],[1.14,0.56,0.15,-0.09,-0.14,-0.12,-0.12,-0.11,0.18,0.95,0.36,-0.67,-1.05,-1.14,-1.18,-1.2,-1.18,-1.18,-1.03,0.03,-0.4,-1.32,-1.12,-0.64,-0.52,-0.52,-0.51,-0.75,-1.21,-0.65,-0.75,-1.25,-0.25,0.77,1.08,1.05,1.05,0.59,-0.59,-0.85,-0.77,-1.18,0.01,1.15,1.53,1.49,1.48,1.02,-0.32,-0.83,-0.77,-1.17,0.04,1.15,1.5,1.49,1.49,0.96,-0.37,-0.85,-0.78,-1.17,0.03,1.13,1.48,1.47,1.5,1.0,-0.36,-0.87,-0.81,-1.17,0.02,1.14,1.49,1.44,1.46,0.98,-0.36,-0.86,-0.8,-1.17,0.02,1.17,1.52,1.47,1.47,1.01,-0.32,-0.87,-0.75,-1.2,-0.01,1.14,1.49,1.46,1.46,0.98,-0.32,-0.9,-0.76,-1.18,-0.02,1.13,1.47,1.41,1.45,0.98,-0.32,-0.87,-0.8,-1.18,0.07,1.23,1.56,1.5,1.49,1.05,-0.29,-0.89,-0.79,-1.21,-0.04,1.09,1.45,1.41,1.38,0.89,-0.38,-0.87,-0.65,-1.29,-0.58,0.26,0.57,0.54,0.56,0.12,-0.78,-0.77,-0.2,-1.24,-1.32,-1.13,-1.07,-1.08,-1.01,-1.17,-1.36,-0.46,0.62,-0.35,-0.79,-0.97,-1.07,-1.06,-0.97,-0.93,-0.76,0.33],[1.12,0.55,-0.02,-0.31,-0.36,-0.4,-0.42,-0.33,-0.07,0.77,0.37,-0.66,-1.12,-1.09,-0.96,-0.98,-1.03,-1.05,-1.06,-0.16,-0.26,-1.34,-1.29,-0.79,-0.39,-0.37,-0.44,-0.7,-1.25,-0.8,-0.52,-1.29,-0.53,0.48,1.08,1.16,1.06,0.57,-0.6,-0.91,-0.56,-1.22,-0.19,0.96,1.57,1.63,1.54,1.09,-0.27,-0.9,-0.57,-1.22,-0.22,0.9,1.5,1.58,1.51,1.12,-0.24,-0.91,-0.58,-1.22,-0.25,0.87,1.54,1.59,1.47,1.07,-0.28,-0.91,-0.57,-1.22,-0.28,0.86,1.55,1.59,1.46,1.07,-0.3,-0.91,-0.58,-1.25,-0.24,0.85,1.47,1.55,1.49,1.13,-0.27,-0.9,-0.59,-1.25,-0.19,0.92,1.47,1.52,1.47,1.13,-0.22,-0.87,-0.58,-1.26,-0.2,0.97,1.53,1.56,1.5,1.13,-0.22,-0.9,-0.55,-1.28,-0.33,0.88,1.56,1.62,1.51,1.09,-0.28,-0.93,-0.54,-1.31,-0.46,0.62,1.24,1.3,1.18,0.74,-0.51,-0.88,-0.33,-1.27,-0.99,-0.42,-0.04,-0.02,-0.08,-0.33,-1.11,-0.8,0.17,-0.86,-1.26,-1.25,-1.13,-1.13,-1.12,-1.15,-1.31,-0.41,1.05,0.45,-0.04,-0.26,-0.31,-0.28,-0.26,-0.23,-0.1,0.7],[1.26,0.75,0.24,-0.03,-0.15,-0.08,-0.02,0.03,0.27,0.95,0.55,-0.38,-1.13,-1.18,-1.03,-0.96,-1.02,-1.17,-0.92,0.1,0.03,-0.94,-1.54,-1.21,-0.69,-0.61,-0.84,-1.25,-1.26,-0.46,-0.32,-0.91,-0.99,-0.11,0.87,0.95,0.52,-0.24,-0.72,-0.74,-0.51,-0.9,-0.67,0.52,1.65,1.76,1.31,0.41,-0.37,-0.85,-0.57,-0.91,-0.57,0.65,1.81,1.95,1.56,0.69,-0.18,-0.82,-0.53,-0.9,-0.54,0.67,1.84,1.97,1.6,0.71,-0.18,-0.8,-0.42,-0.87,-0.6,0.59,1.75,1.82,1.41,0.47,-0.37,-0.76,-0.41,-0.87,-0.61,0.56,1.71,1.76,1.36,0.4,-0.41,-0.74,-0.51,-0.87,-0.57,0.57,1.69,1.79,1.42,0.53,-0.3,-0.73,-0.57,-0.85,-0.5,0.65,1.76,1.88,1.51,0.64,-0.18,-0.76,-0.58,-0.8,-0.4,0.78,1.9,2.03,1.63,0.77,-0.1,-0.85,-0.55,-0.86,-0.62,0.44,1.56,1.71,1.25,0.39,-0.39,-0.92,-0.47,-1.04,-1.15,-0.37,0.59,0.78,0.37,-0.48,-1.06,-0.95,-0.09,-0.85,-1.28,-0.92,-0.29,-0.14,-0.4,-1.0,-1.2,-0.57,0.87,0.09,-0.62,-0.84,-0.86,-0.86,-0.85,-0.8,-0.43,0.59]],"1":[[0.87,0.87,0.25,0.25,-0.54,-0.94,-1.11,-1.13,-1.05,-0.55,0.1,0.1,-0.73,-0.73,-1.04,-1.13,-1.19,-1.14,-1.09,-0.54,-0.5,-0.5,-0.8,-0.8,-0.6,-0.87,-1.07,-1.14,-1.08,-0.57,0.27,0.27,0.51,0.51,0.36,-0.49,-0.95,-1.15,-1.11,-0.58,1.07,1.07,1.18,1.18,0.65,-0.34,-0.95,-1.15,-1.1,-0.57,1.26,1.26,1.19,1.19,0.6,-0.37,-0.95,-1.17,-1.13,-0.58,1.25,1.25,1.21,1.21,0.64,-0.36,-0.92,-1.14,-1.1,-0.56,1.26,1.26,1.2,1.2,0.6,-0.37,-0.95,-1.15,-1.07,-0.54,1.27,1.27,1.23,1.23,0.65,-0.33,-0.95,-1.17,-1.12,-0.58,1.23,1.23,1.19,1.19,0.65,-0.35,-0.95,-1.15,-1.1,-0.58,1.24,1.24,1.2,1.2,0.63,-0.36,-0.94,-1.15,-1.1,-0.57,1.27,1.27,1.21,1.21,0.64,-0.36,-0.96,-1.17,-1.14,-0.6,1.26,1.26,1.21,1.21,0.65,-0.34,-0.94,-1.17,-1.12,-0.58,1.25,1.25,1.22,1.22,0.63,-0.34,-0.93,-1.15,-1.12,-0.59,1.29,1.29,1.22,1.22,0.6,-0.34,-0.9,-1.09,-1.08,-0.57,1.27,1.27,1.24,1.24,0.79,0.19,-0.17,-0.27,-0.26,0.04],[0.63,0.63,-0.07,-0.07,-0.68,-0.84,-1.0,-1.03,-0.81,-0.53,-0.19,-0.19,-0.82,-0.82,-1.03,-1.06,-1.17,-1.17,-0.93,-0.64,-0.4,-0.4,-0.62,-0.62,-0.69,-0.85,-1.09,-1.16,-0.94,-0.66,0.48,0.48,0.6,0.6,0.07,-0.37,-0.96,-1.15,-0.98,-0.68,1.16,1.16,1.2,1.2,0.34,-0.15,-0.95,-1.14,-0.99,-0.67,1.31,1.31,1.21,1.21,0.32,-0.15,-0.96,-1.15,-0.97,-0.66,1.3,1.3,1.21,1.21,0.3,-0.14,-0.99,-1.19,-0.98,-0.67,1.3,1.3,1.22,1.22,0.35,-0.14,-1.0,-1.19,-0.97,-0.65,1.32,1.32,1.21,1.21,0.35,-0.13,-0.98,-1.17,-0.96,-0.64,1.31,1.31,1.21,1.21,0.33,-0.15,-0.99,-1.18,-0.97,-0.68,1.29,1.29,1.22,1.22,0.34,-0.14,-0.99,-1.17,-0.98,-0.67,1.31,1.31,1.22,1.22,0.35,-0.15,-1.0,-1.19,-0.99,-0.67,1.32,1.32,1.21,1.21,0.36,-0.13,-0.99,-1.19,-1.0,-0.69,1.31,1.31,1.19,1.19,0.35,-0.14,-0.97,-1.17,-1.0,-0.69,1.31,1.31,1.21,1.21,0.38,-0.12,-0.96,-1.14,-0.92,-0.62,1.31,1.31,1.26,1.26,0.71,0.4,-0.23,-0.33,-0.19,-0.01],[0.86,0.86,0.3,0.3,-0.28,-0.41,-0.64,-0.65,-0.34,-0.15,0.35,0.35,-0.35,-0.35,-0.84,-0.94,-1.06,-1.05,-0.65,-0.44,-0.46,-0.46,-1.02,-1.02,-1.24,-1.28,-1.36,-1.31,-0.87,-0.66,-0.2,-0.2,-0.25,-0.25,-0.5,-0.66,-1.08,-1.12,-0.8,-0.57,1.01,1.01,1.05,1.05,0.19,-0.14,-0.95,-1.08,-0.84,-0.59,1.43,1.43,1.31,1.31,0.2,-0.17,-1.01,-1.13,-0.85,-0.59,1.42,1.42,1.24,1.24,0.11,-0.23,-1.03,-1.13,-0.82,-0.58,1.41,1.41,1.2,1.2,0.09,-0.24,-1.03,-1.14,-0.83,-0.59,1.44,1.44,1.26,1.26,0.17,-0.18,-1.01,-1.15,-0.88,-0.61,1.4,1.4,1.19,1.19,0.16,-0.19,-1.02,-1.15,-0.89,-0.62,1.44,1.44,1.24,1.24,0.18,-0.17,-0.99,-1.13,-0.87,-0.63,1.44,1.44,1.26,1.26,0.14,-0.2,-1.04,-1.16,-0.87,-0.63,1.41,1.41,1.25,1.25,0.15,-0.2,-1.02,-1.13,-0.87,-0.61,1.41,1.41,1.24,1.24,0.15,-0.2,-1.0,-1.13,-0.87,-0.62,1.44,1.44,1.25,1.25,0.1,-0.26,-1.1,-1.22,-0.92,-0.66,1.39,1.39,1.25,1.25,0.33,0.06,-0.64,-0.73,-0.48,-0.29],[0.95,0.95,0.39,0.39,-0.19,-0.3,-0.5,-0.46,-0.05,0.11,0.84,0.84,0.29,0.29,-0.26,-0.35,-0.56,-0.49,-0.08,0.1,-0.36,-0.36,-0.91,-0.91,-1.3,-1.38,-1.35,-1.25,-0.59,-0.38,-0.3,-0.3,-0.63,-0.63,-1.07,-1.26,-1.35,-1.28,-0.67,-0.46,0.52,0.52,0.39,0.39,-0.29,-0.59,-1.03,-1.0,-0.56,-0.36,1.38,1.38,1.11,1.11,-0.02,-0.4,-1.16,-1.16,-0.66,-0.45,1.6,1.6,1.28,1.28,-0.0,-0.39,-1.23,-1.23,-0.68,-0.47,1.51,1.51,1.14,1.14,-0.08,-0.46,-1.21,-1.19,-0.64,-0.42,1.54,1.54,1.14,1.14,-0.08,-0.45,-1.18,-1.15,-0.6,-0.39,1.54,1.54,1.12,1.12,-0.09,-0.47,-1.18,-1.16,-0.64,-0.42,1.52,1.52,1.1,1.1,-0.09,-0.48,-1.2,-1.19,-0.7,-0.48,1.52,1.52,1.16,1.16,-0.02,-0.4,-1.15,-1.14,-0.64,-0.42,1.53,1.53,1.19,1.19,-0.02,-0.41,-1.17,-1.16,-0.65,-0.42,1.53,1.53,1.19,1.19,-0.07,-0.46,-1.25,-1.24,-0.71,-0.48,1.54,1.54,1.14,1.14,-0.13,-0.5,-1.27,-1.26,-0.73,-0.52,1.53,1.53,1.17,1.17,0.13,-0.13,-0.78,-0.77,-0.33,-0.17],[0.57,0.57,-0.05,-0.05,-0.53,-0.54,-0.43,-0.41,0.28,0.36,-0.33,-0.33,-1.05,-1.05,-1.47,-1.47,-1.21,-1.16,-0.19,-0.07,-0.29,-0.29,-0.97,-0.97,-1.47,-1.49,-1.28,-1.24,-0.29,-0.16,0.63,0.63,-0.05,-0.05,-0.86,-0.93,-1.02,-1.04,-0.27,-0.15,1.42,1.42,0.7,0.7,-0.5,-0.6,-0.96,-0.99,-0.34,-0.21,1.77,1.77,0.96,0.96,-0.44,-0.54,-0.99,-1.03,-0.4,-0.26,1.78,1.78,0.93,0.93,-0.49,-0.6,-1.01,-1.06,-0.39,-0.25,1.72,1.72,0.85,0.85,-0.56,-0.67,-1.05,-1.09,-0.39,-0.24,1.7,1.7,0.83,0.83,-0.58,-0.68,-1.05,-1.09,-0.37,-0.24,1.66,1.66,0.83,0.83,-0.54,-0.64,-0.99,-1.04,-0.35,-0.24,1.67,1.67,0.85,0.85,-0.51,-0.61,-0.96,-1.0,-0.32,-0.21,1.7,1.7,0.85,0.85,-0.55,-0.63,-1.01,-1.03,-0.33,-0.21,1.7,1.7,0.85,0.85,-0.59,-0.68,-1.09,-1.12,-0.41,-0.28,1.71,1.71,0.87,0.87,-0.58,-0.7,-1.13,-1.18,-0.48,-0.34,1.71,1.71,0.94,0.94,-0.37,-0.48,-0.87,-0.92,-0.27,-0.14,1.69,1.69,1.11,1.11,0.15,0.07,-0.19,-0.23,0.27,0.36]],"2":[[0.75,-0.32,-1.11,-1.21,-1.25,-1.24,-1.23,-1.23,-0.86,0.41,-0.07,-1.07,-1.22,-0.91,-0.87,-0.86,-0.82,-1.06,-1.32,-0.36,-0.57,-1.21,-0.54,0.49,0.77,0.78,0.75,0.19,-1.07,-0.71,-0.67,-1.13,-0.05,1.18,1.45,1.4,1.38,0.84,-0.84,-0.8,0.38,0.1,0.67,1.27,1.42,1.41,1.37,0.9,-0.87,-0.83,1.38,1.38,1.36,1.41,1.35,1.22,0.94,0.23,-1.04,-0.73,1.4,1.39,1.38,1.27,0.82,0.12,-0.52,-1.0,-1.29,-0.39,1.34,1.1,0.71,-0.23,-0.93,-1.16,-1.21,-1.23,-0.75,0.46,0.71,-0.19,-0.96,-1.23,-1.17,-1.0,-0.57,0.1,0.74,1.3,-0.31,-1.19,-1.12,-0.85,-0.23,0.46,0.99,1.22,1.33,1.42,-0.78,-1.22,-0.49,0.8,1.25,1.39,1.42,1.44,1.42,1.43,-0.9,-1.19,0.04,1.27,1.46,1.38,1.37,1.36,1.43,1.38,-0.91,-1.13,-0.04,0.79,0.98,0.92,0.94,0.96,0.97,1.0,-0.87,-1.2,-1.07,-0.75,-0.76,-0.81,-0.76,-0.77,-0.78,-0.42,-0.79,-1.2,-1.22,-1.18,-1.22,-1.21,-1.19,-1.15,-1.2,-0.78,0.24,0.07,0.03,0.01,0.03,0.02,0.04,0.01,0.01,0.24],[1.03,0.13,-0.52,-0.73,-0.77,-0.77,-0.81,-0.72,-0.47,0.65,0.58,-0.52,-1.07,-1.1,-1.06,-1.06,-1.05,-1.12,-1.1,0.11,-0.13,-1.21,-1.07,-0.48,-0.23,-0.24,-0.25,-0.59,-1.22,-0.56,-0.46,-1.27,-0.5,0.6,1.05,1.04,0.99,0.45,-0.82,-0.79,-0.09,-0.6,0.09,1.12,1.47,1.46,1.46,0.92,-0.67,-0.8,0.8,0.56,0.86,1.35,1.42,1.36,1.27,0.65,-0.84,-0.77,1.42,1.39,1.4,1.34,1.11,0.82,0.37,-0.28,-1.12,-0.59,1.37,1.31,1.07,0.68,0.21,-0.35,-0.88,-1.13,-1.07,-0.1,1.13,0.66,0.07,-0.56,-0.99,-1.1,-1.02,-0.72,-0.27,0.73,0.41,-0.54,-1.02,-1.09,-0.9,-0.5,-0.05,0.46,0.88,1.35,-0.36,-1.27,-1.06,-0.29,0.26,0.76,1.1,1.31,1.4,1.43,-0.7,-1.35,-0.41,0.79,1.31,1.42,1.43,1.43,1.44,1.43,-0.77,-1.29,-0.2,1.0,1.26,1.19,1.19,1.19,1.21,1.22,-0.74,-1.29,-0.66,0.1,0.27,0.19,0.19,0.24,0.24,0.43,-0.67,-1.25,-1.15,-0.96,-0.93,-0.93,-0.92,-0.9,-0.95,-0.5,-0.09,-0.49,-0.55,-0.57,-0.58,-0.55,-0.55,-0.54,-0.58,-0.22],[1.1,0.48,-0.12,-0.36,-0.41,-0.41,-0.39,-0.31,0.03,0.85,0.52,-0.57,-1.14,-1.21,-1.21,-1.25,-1.27,-1.23,-1.02,0.12,-0.21,-1.21,-1.14,-0.57,-0.36,-0.32,-0.4,-0.8,-1.28,-0.47,-0.64,-1.3,-0.4,0.69,1.06,1.1,1.06,0.29,-0.89,-0.74,-0.34,-0.72,0.23,1.23,1.51,1.51,1.56,0.81,-0.68,-0.8,0.75,0.63,0.94,1.36,1.49,1.44,1.39,0.58,-0.81,-0.82,1.39,1.43,1.48,1.48,1.33,0.95,0.46,-0.37,-1.22,-0.69,1.51,1.46,1.24,0.74,0.13,-0.4,-0.84,-1.2,-1.21,-0.1,1.14,0.66,0.08,-0.57,-1.1,-1.25,-1.18,-0.89,-0.31,0.76,0.38,-0.55,-1.17,-1.33,-1.1,-0.66,-0.12,0.44,1.01,1.39,-0.52,-1.28,-1.02,-0.3,0.4,0.9,1.22,1.4,1.49,1.43,-0.82,-1.27,-0.23,0.96,1.44,1.5,1.5,1.52,1.49,1.47,-0.85,-1.12,0.07,1.22,1.48,1.36,1.31,1.37,1.35,1.36,-0.85,-1.17,-0.46,0.25,0.43,0.35,0.35,0.42,0.38,0.58,-0.82,-1.37,-1.26,-1.08,-1.11,-1.13,-1.08,-1.07,-1.2,-0.61,-0.41,-0.92,-0.95,-0.95,-0.96,-0.94,-0.94,-0.95,-1.01,-0.47],[1.31,0.92,0.35,-0.08,-0.23,-0.16,-0.21,-0.15,0.12,0.9,1.1,0.29,-0.57,-0.94,-1.0,-0.92,-0.92,-0.93,-0.76,0.26,0.49,-0.64,-1.46,-1.3,-1.03,-0.92,-0.93,-1.15,-1.3,-0.48,0.05,-1.02,-1.36,-0.44,0.32,0.53,0.47,-0.09,-0.86,-0.8,0.14,-0.6,-0.58,0.55,1.41,1.64,1.5,0.71,-0.52,-0.96,0.73,0.41,0.46,1.03,1.47,1.59,1.45,0.62,-0.59,-0.95,1.22,1.21,1.3,1.4,1.35,1.06,0.59,-0.29,-1.18,-0.88,1.51,1.54,1.44,1.09,0.54,-0.09,-0.6,-1.16,-1.44,-0.43,1.4,1.02,0.47,-0.19,-0.91,-1.37,-1.38,-1.16,-0.66,0.51,0.85,0.04,-0.75,-1.11,-1.2,-0.96,-0.56,-0.05,0.52,1.19,0.2,-0.81,-1.45,-1.13,-0.41,0.33,0.83,1.18,1.39,1.49,-0.21,-1.04,-1.09,0.06,1.08,1.48,1.53,1.53,1.54,1.53,-0.36,-1.07,-0.87,0.42,1.34,1.46,1.34,1.27,1.24,1.27,-0.29,-1.02,-0.99,-0.13,0.45,0.4,0.33,0.35,0.37,0.57,-0.28,-1.11,-1.39,-1.19,-1.04,-1.09,-1.09,-1.08,-1.06,-0.58,0.31,-0.29,-0.56,-0.56,-0.56,-0.57,-0.56,-0.55,-0.57,-0.19],[1.23,0.88,0.53,0.26,0.1,-0.02,0.07,0.3,0.64,1.24,0.72,-0.03,-0.7,-0.99,-1.0,-1.06,-1.03,-0.95,-0.53,0.65,0.08,-0.84,-1.45,-1.39,-0.98,-0.95,-1.09,-1.43,-1.28,0.11,-0.46,-1.17,-1.31,-0.72,0.22,0.38,0.05,-0.87,-1.26,-0.29,-0.45,-0.81,-0.51,0.3,1.34,1.51,1.12,-0.21,-1.0,-0.52,0.23,0.18,0.61,1.2,1.84,1.87,1.4,-0.05,-0.95,-0.57,1.1,1.14,1.36,1.5,1.56,1.29,0.69,-0.54,-1.17,-0.4,1.66,1.59,1.41,1.08,0.52,-0.1,-0.66,-1.33,-1.37,-0.03,1.61,1.21,0.63,0.08,-0.56,-1.05,-1.28,-1.36,-0.98,0.5,0.96,0.2,-0.6,-1.02,-1.17,-1.01,-0.73,-0.35,0.14,1.11,0.11,-0.7,-1.21,-1.15,-0.68,-0.16,0.31,0.82,1.22,1.57,-0.58,-1.13,-1.01,-0.29,0.74,1.14,1.36,1.62,1.74,1.69,-0.89,-1.18,-0.63,0.33,1.43,1.63,1.62,1.62,1.62,1.51,-0.92,-1.17,-0.62,0.13,0.86,0.92,0.86,0.82,0.85,0.98,-0.82,-1.25,-1.0,-0.61,-0.21,-0.23,-0.3,-0.42,-0.33,0.32,-0.29,-0.87,-1.07,-1.05,-0.88,-0.92,-1.01,-1.13,-0.96,-0.02]],"3":[[0.85,-0.26,-1.09,-1.29,-1.32,-1.25,-1.33,-1.23,-1.11,0.39,0.13,-1.16,-1.35,-1.02,-0.91,-0.92,-0.85,-1.06,-1.33,-0.47,-0.25,-1.24,-1.11,0.42,0.72,0.74,0.81,0.28,-1.04,-0.82,-0.24,-1.16,-0.65,1.04,1.31,1.29,1.32,0.83,-0.78,-0.96,0.55,0.26,0.43,1.25,1.31,1.36,1.33,0.9,-0.73,-0.93,1.35,1.35,1.25,1.21,1.03,1.08,0.97,0.51,-0.89,-0.79,1.29,1.27,1.28,0.65,-0.4,-0.56,-0.58,-0.75,-1.24,-0.28,1.3,1.3,1.3,0.39,-1.16,-1.33,-1.27,-1.3,-1.24,0.19,1.33,1.32,1.33,0.76,-0.16,-0.13,-0.14,-0.45,-1.18,-0.55,1.38,1.23,1.36,1.34,1.11,1.19,1.14,0.87,-0.72,-0.95,1.06,0.85,0.96,1.28,1.33,1.23,1.33,1.19,-0.62,-0.99,-0.44,-1.09,-0.41,1.18,1.33,1.3,1.28,1.1,-0.62,-1.01,-0.61,-1.31,-0.75,0.77,0.95,1.0,1.09,0.64,-0.76,-0.97,-0.2,-1.28,-1.26,-0.72,-0.72,-0.88,-0.84,-0.8,-1.32,-0.78,0.58,-0.7,-1.29,-1.34,-1.19,-1.29,-1.31,-1.33,-1.24,-0.1,1.2,0.63,0.12,-0.18,-0.19,-0.16,-0.14,-0.2,0.11,0.9],[0.88,-0.01,-0.67,-0.93,-0.9,-0.97,-0.97,-0.94,-0.59,0.52,0.24,-0.91,-1.25,-1.07,-0.93,-0.98,-0.95,-1.16,-1.3,-0.44,-0.28,-1.33,-0.95,-0.09,0.33,0.39,0.33,-0.24,-1.09,-0.95,-0.21,-1.13,-0.49,0.68,1.21,1.29,1.27,0.55,-0.76,-1.06,0.53,-0.03,0.31,1.15,1.43,1.42,1.45,0.77,-0.67,-1.06,1.18,1.04,1.09,1.16,1.01,0.98,0.97,0.36,-0.82,-0.95,1.38,1.39,1.33,0.56,-0.11,-0.21,-0.26,-0.55,-1.05,-0.49,1.33,1.35,1.31,0.23,-0.81,-1.14,-1.19,-1.25,-1.28,-0.18,1.32,1.36,1.36,0.68,-0.12,-0.43,-0.35,-0.71,-1.23,-0.47,1.35,1.35,1.36,1.2,0.9,0.78,0.86,0.34,-0.86,-1.06,0.91,0.73,1.02,1.31,1.39,1.34,1.37,0.92,-0.48,-1.13,-0.09,-0.58,0.21,1.1,1.36,1.29,1.36,0.9,-0.49,-1.15,-0.61,-1.32,-0.6,0.48,0.89,0.88,0.89,0.47,-0.67,-1.08,-0.26,-1.29,-1.24,-0.64,-0.36,-0.38,-0.38,-0.58,-1.1,-0.85,0.44,-0.74,-1.25,-1.19,-1.12,-1.13,-1.18,-1.15,-1.1,-0.23,1.19,0.54,0.03,-0.19,-0.15,-0.12,-0.2,-0.2,0.02,0.77],[1.15,0.63,0.05,-0.29,-0.38,-0.41,-0.4,-0.31,0.06,0.99,0.49,-0.52,-1.22,-1.35,-1.37,-1.36,-1.35,-1.34,-1.17,0.05,-0.06,-1.18,-1.4,-0.66,-0.38,-0.32,-0.4,-0.68,-1.32,-0.62,-0.34,-1.34,-1.0,0.52,1.03,1.1,0.96,0.45,-0.92,-0.87,0.01,-0.72,-0.29,1.13,1.48,1.53,1.44,0.91,-0.73,-0.85,0.99,0.68,0.85,1.38,1.4,1.41,1.38,0.82,-0.79,-0.88,1.37,1.36,1.31,1.02,0.52,0.4,0.4,-0.03,-1.1,-0.64,1.38,1.43,1.32,0.48,-0.67,-1.01,-0.96,-1.09,-1.36,-0.09,1.29,1.35,1.26,0.37,-0.8,-1.13,-1.09,-1.16,-1.34,-0.07,1.35,1.43,1.36,0.87,0.36,0.27,0.26,-0.09,-1.02,-0.67,1.35,1.3,1.41,1.42,1.34,1.36,1.36,0.97,-0.7,-0.95,0.47,0.02,0.45,1.3,1.43,1.4,1.42,1.19,-0.59,-0.96,-0.38,-1.09,-0.41,1.09,1.37,1.34,1.34,1.01,-0.59,-0.98,-0.55,-1.42,-1.05,0.17,0.44,0.51,0.44,0.07,-0.91,-0.95,-0.01,-1.11,-1.46,-1.2,-1.16,-1.1,-1.12,-1.29,-1.41,-0.61,0.79,-0.17,-0.99,-1.04,-1.11,-1.11,-1.1,-1.07,-0.94,0.28],[1.27,0.77,0.27,-0.09,-0.27,-0.24,-0.13,-0.02,0.34,1.03,0.84,-0.11,-0.79,-1.0,-1.06,-1.0,-0.99,-1.08,-0.72,0.42,0.21,-0.9,-1.39,-1.1,-0.83,-0.72,-0.86,-1.37,-1.4,-0.26,-0.17,-1.13,-1.11,-0.09,0.59,0.79,0.55,-0.54,-1.24,-0.69,0.16,-0.6,-0.41,0.76,1.47,1.68,1.5,0.11,-1.0,-0.9,0.99,0.58,0.54,1.14,1.43,1.53,1.42,0.11,-0.96,-0.89,1.37,1.24,1.11,0.95,0.55,0.44,0.42,-0.56,-1.14,-0.52,1.44,1.48,1.33,0.59,-0.36,-0.74,-0.7,-1.26,-1.28,-0.1,1.46,1.46,1.28,0.55,-0.68,-1.31,-1.22,-1.46,-1.2,0.05,1.5,1.52,1.45,1.07,0.27,-0.06,-0.02,-0.73,-1.11,-0.49,1.21,1.23,1.28,1.34,1.23,1.33,1.29,0.11,-0.98,-0.98,0.57,0.29,0.5,1.16,1.49,1.64,1.51,0.34,-0.79,-1.03,-0.14,-0.77,-0.47,0.63,1.32,1.49,1.25,0.17,-0.87,-1.0,-0.42,-1.41,-1.33,-0.32,0.37,0.46,0.26,-0.47,-1.12,-0.83,0.15,-0.92,-1.45,-1.27,-1.16,-1.16,-1.16,-1.35,-1.33,-0.39,1.06,0.38,-0.21,-0.45,-0.5,-0.47,-0.48,-0.47,-0.12,0.79],[1.33,0.95,0.48,0.12,-0.01,0.03,0.07,0.17,0.5,1.08,0.83,-0.06,-0.69,-0.98,-1.04,-1.0,-1.04,-1.06,-0.7,0.25,0.21,-1.0,-1.42,-1.25,-1.01,-0.84,-1.03,-1.38,-1.35,-0.55,-0.23,-1.42,-1.41,-0.54,0.13,0.54,0.22,-0.55,-1.14,-1.05,-0.04,-0.94,-0.62,0.46,1.19,1.6,1.21,0.23,-0.8,-1.23,0.66,0.18,0.48,1.14,1.53,1.76,1.37,0.51,-0.62,-1.16,1.31,1.07,1.07,1.11,1.09,1.04,0.71,0.12,-0.73,-1.01,1.63,1.59,1.16,0.45,-0.16,-0.59,-0.81,-0.95,-1.12,-0.68,1.66,1.75,1.21,0.3,-0.48,-1.05,-1.27,-1.32,-1.28,-0.6,1.58,1.67,1.39,0.89,0.46,0.01,-0.37,-0.75,-1.18,-0.83,1.31,1.27,1.25,1.24,1.17,0.95,0.57,-0.01,-0.87,-1.04,0.76,0.47,0.79,1.34,1.6,1.73,1.53,0.87,-0.37,-1.23,0.24,-0.38,0.01,0.88,1.37,1.64,1.45,0.81,-0.41,-1.34,-0.25,-1.26,-1.08,-0.12,0.39,0.58,0.34,-0.2,-1.02,-1.38,-0.16,-1.33,-1.44,-0.79,-0.43,-0.35,-0.53,-0.82,-1.15,-1.03,0.8,-0.13,-0.67,-0.8,-0.89,-0.97,-0.95,-0.76,-0.47,0.14]],"5":[[-0.87,-1.15,-1.11,-1.07,-1.09,-1.12,-1.17,-1.15,-1.19,-0.36,-0.91,-1.11,-1.03,-1.01,-1.01,-0.98,-1.01,-0.92,-0.96,-0.24,-0.93,-1.08,-0.13,0.73,0.93,0.82,0.79,0.87,0.85,0.96,-0.88,-0.91,0.22,1.27,1.45,1.54,1.52,1.44,1.49,1.47,-0.91,-1.13,0.14,1.34,1.38,1.3,1.22,1.21,1.34,1.56,-0.95,-1.0,0.14,0.74,0.19,-0.26,-0.27,-0.2,0.13,1.02,-0.94,-1.09,-0.54,-0.58,-1.03,-1.15,-1.07,-1.13,-1.03,0.09,-0.47,-1.0,-1.05,-0.75,-0.47,-0.29,-0.22,-0.65,-1.2,-0.52,0.87,0.42,0.27,0.8,1.37,1.5,1.34,0.53,-0.99,-0.71,1.52,1.49,1.42,1.47,1.51,1.53,1.43,0.67,-0.97,-0.71,1.09,1.02,1.36,1.5,1.43,1.53,1.5,0.63,-0.92,-0.71,-0.81,-0.77,0.45,1.44,1.48,1.47,1.44,0.62,-0.93,-0.72,-1.02,-0.99,0.11,0.99,1.22,1.13,1.06,0.25,-0.96,-0.69,-0.69,-1.23,-0.91,-0.66,-0.72,-0.7,-0.59,-0.92,-1.19,-0.41,0.07,-0.88,-1.13,-1.05,-1.08,-1.11,-1.07,-1.13,-0.89,0.25,1.23,0.56,0.05,-0.08,-0.12,-0.1,-0.04,0.02,0.43,1.2],[-0.28,-1.01,-1.11,-1.11,-1.13,-1.15,-1.16,-1.17,-1.17,-0.58,-0.44,-1.25,-1.17,-0.87,-0.79,-0.83,-0.8,-0.79,-0.85,-0.24,-0.44,-1.12,-0.52,0.45,0.87,0.83,0.83,0.88,0.83,0.95,-0.4,-1.16,-0.34,0.99,1.59,1.6,1.59,1.59,1.62,1.54,-0.38,-1.21,-0.34,0.95,1.36,1.21,1.08,1.04,1.22,1.51,-0.49,-1.22,-0.37,0.51,0.31,-0.25,-0.44,-0.41,-0.16,0.8,-0.45,-1.22,-0.9,-0.64,-0.99,-1.27,-1.17,-1.17,-1.22,-0.22,-0.0,-0.82,-1.11,-0.85,-0.48,-0.23,-0.15,-0.45,-1.08,-0.83,1.09,0.58,0.29,0.6,1.12,1.45,1.45,0.74,-0.57,-0.91,1.6,1.49,1.45,1.53,1.57,1.58,1.62,1.04,-0.48,-0.95,1.03,0.84,1.13,1.45,1.52,1.48,1.51,0.98,-0.45,-0.9,-0.41,-0.9,0.01,1.22,1.59,1.53,1.58,1.02,-0.46,-0.92,-0.63,-1.26,-0.55,0.61,1.0,0.96,0.95,0.41,-0.72,-0.92,-0.19,-1.15,-1.18,-0.77,-0.67,-0.7,-0.64,-0.82,-1.19,-0.65,0.55,-0.6,-1.06,-1.14,-1.2,-1.19,-1.19,-1.2,-1.05,0.06,1.27,0.68,0.24,0.01,-0.08,-0.04,-0.06,-0.03,0.25,1.01],[0.02,-0.48,-0.57,-0.52,-0.5,-0.5,-0.5,-0.58,-0.66,0.05,-0.26,-0.95,-1.1,-1.1,-1.13,-1.14,-1.13,-1.18,-1.21,-0.35,-0.53,-1.22,-1.07,-0.65,-0.51,-0.53,-0.51,-0.53,-0.59,0.13,-0.43,-1.02,-0.37,0.73,1.2,1.15,1.1,1.17,1.1,1.29,-0.46,-1.09,-0.17,1.11,1.69,1.66,1.6,1.63,1.65,1.67,-0.52,-1.18,-0.13,1.04,1.29,1.0,0.81,0.82,1.04,1.47,-0.52,-1.15,-0.44,0.15,-0.12,-0.61,-0.73,-0.7,-0.36,0.69,-0.39,-1.13,-0.98,-0.78,-0.93,-1.01,-0.98,-1.1,-1.16,-0.18,0.2,-0.54,-0.7,-0.49,-0.12,0.22,0.29,-0.22,-1.05,-0.72,1.29,0.94,0.78,0.97,1.43,1.64,1.63,0.83,-0.53,-0.77,1.6,1.58,1.61,1.67,1.61,1.56,1.62,0.84,-0.55,-0.79,0.5,0.36,0.93,1.5,1.68,1.61,1.67,0.88,-0.49,-0.77,-0.53,-0.89,0.07,1.13,1.57,1.52,1.49,0.73,-0.53,-0.75,-0.65,-1.24,-0.6,0.29,0.63,0.58,0.57,-0.01,-0.86,-0.66,-0.06,-1.09,-1.25,-1.04,-0.99,-1.02,-0.96,-1.17,-1.33,-0.3,0.87,-0.15,-0.77,-0.95,-1.02,-1.0,-0.97,-0.93,-0.63,0.55],[0.77,0.25,-0.02,-0.11,-0.16,-0.19,-0.16,-0.16,-0.2,0.37,0.09,-0.79,-1.16,-1.08,-1.02,-1.07,-1.1,-1.08,-1.05,-0.2,-0.21,-1.25,-1.54,-1.0,-0.62,-0.61,-0.68,-0.68,-0.64,0.12,-0.04,-1.03,-1.08,0.15,0.97,1.13,1.05,1.0,0.99,1.28,-0.0,-0.93,-0.83,0.7,1.6,1.67,1.57,1.5,1.53,1.69,-0.13,-1.04,-0.91,0.53,1.08,0.82,0.63,0.61,0.79,1.34,-0.2,-1.16,-1.19,-0.3,-0.27,-0.75,-0.91,-0.89,-0.62,0.49,0.09,-0.92,-1.33,-0.87,-0.79,-0.87,-0.88,-1.06,-1.15,-0.29,0.7,-0.15,-0.67,-0.49,-0.06,0.36,0.38,-0.21,-1.02,-0.81,1.44,1.17,0.93,0.85,1.09,1.45,1.43,0.63,-0.64,-0.85,1.43,1.32,1.35,1.51,1.69,1.85,1.81,1.05,-0.38,-0.85,0.6,0.19,0.42,1.29,1.66,1.72,1.67,0.87,-0.46,-0.87,-0.21,-0.98,-0.69,0.64,1.32,1.41,1.29,0.48,-0.67,-0.87,-0.29,-1.28,-1.37,-0.45,0.1,0.21,0.13,-0.44,-1.15,-0.68,0.44,-0.65,-1.33,-1.27,-1.15,-1.14,-1.14,-1.27,-1.35,-0.21,1.39,0.76,0.02,-0.3,-0.32,-0.3,-0.28,-0.22,-0.05,0.89],[0.48,-0.02,-0.25,-0.19,-0.09,-0.07,-0.15,-0.31,-0.2,0.73,-0.42,-1.19,-1.34,-1.13,-0.9,-0.89,-0.98,-1.12,-0.97,0.19,-0.75,-1.51,-1.38,-0.84,-0.48,-0.45,-0.51,-0.62,-0.52,0.42,-0.54,-0.94,-0.41,0.64,1.18,1.26,1.24,1.18,1.19,1.43,-0.54,-0.82,-0.12,1.09,1.63,1.52,1.45,1.5,1.62,1.78,-0.76,-1.13,-0.54,0.53,0.84,0.36,0.11,0.33,0.78,1.48,-0.71,-1.28,-0.94,-0.11,0.11,-0.34,-0.63,-0.58,-0.17,0.88,-0.41,-1.27,-1.36,-0.83,-0.57,-0.57,-0.79,-1.22,-1.23,-0.01,0.29,-0.49,-0.73,-0.48,-0.22,-0.01,-0.19,-1.0,-1.46,-0.51,1.38,1.07,0.94,0.97,1.12,1.33,1.15,0.09,-0.88,-0.61,1.44,1.44,1.55,1.66,1.8,1.93,1.8,0.61,-0.6,-0.63,0.44,0.63,1.1,1.67,1.97,2.07,1.86,0.54,-0.64,-0.57,-0.26,-0.28,0.24,1.02,1.56,1.66,1.27,0.08,-0.9,-0.56,-0.65,-1.25,-1.01,-0.25,0.26,0.4,0.07,-0.77,-1.34,-0.59,-0.4,-1.28,-1.36,-0.87,-0.55,-0.45,-0.64,-1.05,-1.19,-0.2,0.73,-0.06,-0.5,-0.62,-0.69,-0.72,-0.66,-0.52,-0.17,0.83]],"6":[[1.14,-0.11,-0.99,-1.08,-1.12,-1.14,-1.18,-1.22,-0.9,0.6,0.19,-0.82,-1.15,-0.93,-0.89,-0.84,-0.7,-0.85,-1.14,-0.27,-0.12,-1.13,-0.67,0.47,0.97,1.0,1.02,0.53,-0.78,-0.58,-0.17,-1.16,-0.22,1.16,1.66,1.66,1.73,1.31,-0.28,-0.35,-0.18,-1.13,-0.29,1.25,1.74,1.58,1.65,1.47,0.92,0.95,-0.21,-1.13,-0.16,1.04,1.1,0.71,0.52,0.47,0.78,1.43,-0.24,-1.12,-0.4,0.01,-0.5,-0.87,-1.0,-0.95,-0.8,0.33,-0.3,-1.05,-1.01,-0.76,-0.94,-0.79,-0.73,-0.85,-1.12,-0.48,-0.32,-1.13,-0.88,0.0,0.64,1.1,1.09,0.63,-0.57,-0.7,-0.17,-1.14,-0.23,0.98,1.65,1.75,1.71,1.35,-0.27,-0.71,-0.21,-1.09,-0.22,1.22,1.67,1.61,1.64,1.38,-0.17,-0.74,-0.27,-1.14,-0.35,1.15,1.73,1.74,1.76,1.4,-0.24,-0.76,-0.09,-1.16,-0.51,0.72,1.29,1.42,1.34,0.91,-0.45,-0.7,0.2,-0.93,-1.11,-0.66,-0.66,-0.74,-0.68,-0.74,-1.0,-0.56,0.78,-0.44,-1.15,-1.15,-1.14,-1.11,-1.07,-1.08,-1.06,0.13,1.55,0.99,0.35,0.15,0.09,0.07,0.07,0.07,0.36,1.19],[1.18,0.15,-0.25,-0.49,-0.42,-0.42,-0.5,-0.38,0.08,1.18,0.08,-0.93,-1.07,-1.08,-0.93,-0.88,-0.93,-1.02,-0.97,0.41,-0.62,-1.29,-0.66,0.02,0.2,0.24,0.24,-0.44,-1.25,-0.07,-0.79,-1.23,0.13,1.27,1.44,1.48,1.44,0.43,-0.77,-0.06,-0.8,-1.14,0.45,1.62,1.78,1.77,1.73,0.96,0.17,0.58,-0.79,-1.23,0.5,1.48,1.24,0.99,0.96,0.77,0.74,1.28,-0.79,-1.26,0.15,0.64,0.04,-0.35,-0.37,-0.25,0.13,1.08,-0.78,-1.12,-0.57,-0.64,-0.82,-0.7,-0.81,-1.04,-1.03,0.28,-0.79,-1.14,-0.86,-0.39,0.05,0.25,0.23,-0.29,-1.08,-0.31,-0.76,-1.22,-0.16,0.91,1.35,1.43,1.38,0.55,-0.88,-0.4,-0.73,-1.18,0.26,1.47,1.75,1.81,1.74,0.84,-0.7,-0.5,-0.77,-1.13,0.37,1.54,1.73,1.81,1.73,0.81,-0.73,-0.48,-0.7,-1.21,0.11,1.21,1.44,1.5,1.41,0.47,-0.87,-0.5,-0.56,-1.15,-0.55,0.14,0.3,0.36,0.28,-0.38,-1.1,-0.3,-0.04,-0.83,-0.93,-0.79,-0.78,-0.8,-0.8,-0.98,-1.07,0.27,1.05,0.39,-0.07,-0.19,-0.14,-0.15,-0.17,-0.11,0.11,1.22],[1.36,0.64,0.23,0.07,0.03,0.03,0.04,0.22,0.67,1.45,0.39,-0.66,-1.06,-1.11,-1.07,-1.05,-1.12,-1.07,-0.68,0.59,-0.52,-1.21,-0.88,-0.54,-0.3,-0.21,-0.42,-0.89,-1.16,-0.07,-0.76,-1.11,0.22,1.06,1.35,1.39,1.22,0.07,-0.98,-0.39,-0.8,-0.87,0.72,1.65,1.91,1.94,1.79,0.64,-0.26,0.14,-0.85,-1.02,0.77,1.67,1.63,1.41,1.45,1.13,1.04,1.35,-0.76,-0.96,0.52,0.88,0.41,-0.1,-0.09,0.07,0.51,1.31,-0.73,-1.0,-0.4,-0.43,-0.78,-1.03,-1.03,-1.03,-0.76,0.39,-0.77,-1.19,-0.92,-0.63,-0.43,-0.25,-0.23,-0.8,-1.31,-0.42,-0.79,-1.11,-0.17,0.81,1.34,1.45,1.38,0.37,-0.9,-0.67,-0.75,-0.94,0.49,1.58,1.96,1.91,1.72,0.61,-0.76,-0.63,-0.84,-0.96,0.63,1.73,1.98,1.91,1.76,0.63,-0.79,-0.71,-0.82,-1.01,0.49,1.51,1.79,1.77,1.64,0.56,-0.82,-0.72,-0.7,-1.12,-0.19,0.54,0.83,0.84,0.71,-0.13,-1.03,-0.58,-0.34,-1.23,-1.12,-0.92,-0.87,-0.91,-0.93,-1.25,-1.21,-0.14,0.7,-0.25,-0.75,-0.82,-0.87,-0.89,-0.92,-0.87,-0.34,0.84],[1.46,0.81,0.08,-0.11,-0.15,-0.2,-0.16,0.01,0.41,1.39,0.57,-0.38,-0.95,-0.99,-0.91,-0.88,-0.85,-0.85,-0.8,0.52,-0.2,-1.22,-1.23,-0.79,-0.41,-0.3,-0.38,-0.77,-1.41,-0.27,-0.53,-1.28,-0.56,0.55,1.25,1.37,1.14,0.41,-0.88,-0.42,-0.61,-1.17,0.05,1.39,2.0,2.01,1.77,1.19,0.14,0.34,-0.58,-1.13,0.13,1.31,1.72,1.31,1.14,1.04,0.8,1.2,-0.53,-1.1,-0.1,0.43,0.38,-0.23,-0.42,-0.3,0.03,1.12,-0.49,-1.16,-0.6,-0.48,-0.56,-0.75,-0.89,-0.92,-0.85,0.28,-0.5,-1.34,-1.18,-0.71,-0.23,0.07,-0.03,-0.47,-1.23,-0.53,-0.56,-1.28,-0.67,0.36,1.18,1.47,1.26,0.54,-0.8,-0.6,-0.59,-1.11,0.06,1.31,2.01,2.06,1.83,1.1,-0.45,-0.55,-0.56,-1.06,0.04,1.32,2.06,2.06,1.87,1.15,-0.46,-0.6,-0.58,-1.14,-0.21,0.94,1.65,1.69,1.53,0.81,-0.73,-0.7,-0.33,-1.08,-0.65,-0.01,0.36,0.35,0.18,-0.33,-1.28,-0.5,0.27,-0.71,-1.12,-1.03,-0.94,-1.03,-1.09,-1.16,-1.32,0.06,1.28,0.58,-0.01,-0.13,-0.11,-0.16,-0.12,0.02,0.25,1.26]],"7":[[-1.22,-1.56,-1.44,-1.49,-1.43,-1.47,-1.49,-1.42,-1.41,-1.08,-1.15,-1.38,-1.31,-1.41,-1.35,-1.43,-1.37,-1.42,-1.56,-1.14,-0.36,-0.43,-0.39,-0.44,-0.44,-0.44,-0.48,-1.03,-1.51,-0.95,0.69,0.65,0.61,0.68,0.67,0.73,0.22,-0.84,-1.37,-0.5,1.06,0.93,1.01,1.01,0.94,0.83,-0.01,-1.15,-1.4,0.05,0.98,0.97,0.97,0.96,0.94,0.55,-0.66,-1.39,-1.13,0.48,0.97,1.03,0.94,0.98,0.98,-0.05,-1.16,-1.3,-0.58,0.84,0.94,1.01,0.97,0.97,0.68,-0.73,-1.46,-1.04,0.15,0.99,0.94,0.96,1.01,0.8,-0.05,-1.24,-1.22,-0.41,0.79,0.96,0.97,0.94,1.01,0.39,-0.86,-1.43,-0.86,0.27,1.03,0.95,1.0,0.97,0.77,-0.25,-1.32,-1.24,-0.34,0.75,0.96,0.97,0.98,0.96,0.39,-0.89,-1.41,-0.89,0.41,1.0,0.97,0.98,0.94,0.75,-0.13,-1.32,-1.27,-0.29,0.78,0.91,1.01,1.01,0.96,0.42,-0.89,-1.44,-0.82,0.45,0.97,0.96,0.97,0.98,0.78,-0.33,-1.29,-1.15,-0.15,0.79,0.97,0.98,0.95,0.96,0.62,-0.46,-0.83,-0.43,0.49,0.98,0.94,0.97,0.98,0.96],[-0.51,-0.93,-1.07,-0.99,-0.92,-0.96,-0.96,-0.95,-1.0,-0.87,-0.86,-1.4,-1.47,-1.43,-1.44,-1.43,-1.37,-1.47,-1.66,-1.47,-0.05,-0.42,-0.35,-0.3,-0.42,-0.38,-0.42,-0.93,-1.52,-1.26,0.75,0.68,0.78,0.81,0.73,0.76,0.43,-0.61,-1.48,-0.78,1.04,1.04,1.02,0.98,1.0,0.97,0.26,-0.97,-1.55,-0.29,0.96,1.0,0.91,0.92,1.03,0.7,-0.39,-1.45,-1.41,0.17,0.91,0.98,0.93,1.02,0.96,0.21,-1.03,-1.61,-0.94,0.64,0.97,0.94,0.96,1.03,0.68,-0.47,-1.49,-1.31,-0.16,0.89,0.97,1.0,1.0,0.91,0.2,-1.01,-1.55,-0.76,0.4,0.94,0.97,0.96,0.93,0.56,-0.57,-1.41,-1.17,-0.1,0.8,0.99,0.91,1.0,0.91,0.08,-1.18,-1.59,-0.73,0.41,0.92,0.94,0.99,1.01,0.61,-0.61,-1.54,-1.3,-0.13,0.79,0.96,0.98,0.95,0.9,0.04,-1.23,-1.59,-0.71,0.46,0.96,0.96,0.98,0.97,0.6,-0.59,-1.5,-1.26,-0.06,0.82,0.97,0.92,0.93,0.92,-0.01,-1.17,-1.47,-0.63,0.49,0.95,0.97,0.96,0.93,0.78,-0.2,-0.77,-0.58,0.26,0.85,0.93,0.93,0.95,0.96],[-0.92,-1.29,-1.31,-1.29,-1.3,-1.31,-1.26,-1.27,-1.35,-0.98,-0.92,-1.29,-1.31,-1.29,-1.3,-1.31,-1.26,-1.27,-1.35,-0.98,-0.83,-1.22,-1.2,-1.15,-1.15,-1.2,-1.19,-1.44,-1.72,-1.23,0.65,0.51,0.51,0.58,0.64,0.57,0.26,-0.71,-1.4,-0.6,1.04,1.02,1.0,1.04,1.08,0.93,0.21,-0.94,-1.38,-0.14,1.09,1.09,1.04,1.09,1.11,0.78,-0.41,-1.38,-1.2,0.34,1.08,0.98,0.99,1.08,0.95,0.27,-1.12,-1.48,-0.67,0.77,1.06,0.9,1.02,1.08,0.64,-0.42,-1.49,-1.12,0.03,1.02,1.05,0.95,1.1,0.97,0.17,-1.06,-1.38,-0.43,0.59,1.03,0.94,0.99,1.02,0.51,-0.57,-1.55,-1.0,0.21,0.9,1.01,1.01,1.09,0.82,-0.11,-1.12,-1.41,-0.34,0.72,1.09,1.09,0.98,1.08,0.46,-0.72,-1.46,-0.98,0.28,0.95,1.09,1.05,0.98,0.92,-0.07,-1.17,-1.41,-0.41,0.74,1.03,1.02,1.01,1.01,0.55,-0.73,-1.39,-0.93,0.24,0.99,1.06,1.0,1.04,0.83,-0.27,-1.33,-1.29,-0.27,0.91,1.0,1.01,0.98,1.04,0.61,-0.5,-1.08,-0.65,0.34,1.08,1.01,1.0,0.96,1.03],[-0.29,-0.75,-0.81,-0.83,-0.87,-0.75,-0.77,-0.74,-0.72,-0.63,-0.29,-0.75,-0.81,-0.83,-0.87,-0.75,-0.77,-0.74,-0.72,-0.63,-0.71,-1.27,-1.44,-1.48,-1.49,-1.35,-1.39,-1.58,-1.65,-1.38,-0.03,-0.44,-0.59,-0.6,-0.55,-0.5,-0.77,-1.38,-1.75,-1.31,1.14,1.03,0.97,1.02,1.11,0.97,0.35,-0.68,-1.29,-0.69,1.16,1.1,1.09,1.15,1.17,0.76,-0.08,-1.01,-1.27,-0.25,1.14,1.09,1.05,1.12,1.08,0.33,-0.68,-1.29,-1.0,0.28,1.14,1.09,1.05,1.04,0.81,-0.14,-1.18,-1.29,-0.44,0.82,1.13,1.1,1.16,0.96,0.29,-0.68,-1.37,-0.9,0.21,1.02,1.12,1.11,1.09,0.66,-0.32,-1.09,-1.2,-0.33,0.7,1.11,1.12,1.09,0.85,0.16,-0.9,-1.29,-0.71,0.3,0.97,1.12,1.08,1.03,0.59,-0.34,-1.28,-1.21,-0.17,0.74,1.1,1.08,1.04,0.9,0.17,-0.86,-1.36,-0.82,0.32,0.96,1.13,1.07,1.04,0.62,-0.43,-1.32,-1.13,-0.17,0.7,0.99,1.1,1.11,0.89,0.04,-1.06,-1.43,-0.63,0.43,0.98,1.03,1.07,1.11,0.75,-0.23,-1.06,-0.96,0.01,0.86,1.11,1.03,1.03,1.09],[-0.59,-0.99,-0.81,-0.61,-0.61,-0.7,-0.95,-1.05,-0.81,-0.41,-0.88,-1.37,-1.25,-1.06,-0.97,-1.06,-1.5,-1.77,-1.63,-1.17,-0.41,-0.83,-0.77,-0.65,-0.56,-0.72,-1.45,-1.88,-1.7,-1.19,0.79,0.66,0.66,0.63,0.64,0.32,-0.77,-1.41,-0.99,-0.46,1.21,1.21,1.21,1.21,1.06,0.53,-0.72,-1.34,-0.59,0.12,1.21,1.17,1.21,1.21,0.68,-0.06,-1.26,-1.68,-0.5,0.55,1.17,1.12,1.17,1.03,0.17,-0.66,-1.39,-1.41,-0.14,0.9,1.21,1.17,1.06,0.64,-0.48,-1.25,-1.1,-0.54,0.48,1.13,1.21,1.15,0.81,0.17,-0.95,-1.5,-0.74,0.17,0.86,1.21,1.21,1.06,0.37,-0.41,-1.26,-1.45,-0.3,0.68,1.03,1.12,1.21,0.97,-0.08,-0.97,-1.37,-1.12,0.1,1.03,1.13,1.08,1.21,0.84,-0.61,-1.55,-1.28,-0.56,0.5,1.17,1.21,1.13,0.92,0.24,-1.05,-1.7,-0.9,0.08,0.83,1.21,1.21,1.08,0.17,-0.79,-1.45,-1.43,-0.21,0.83,1.13,1.21,1.13,0.93,-0.12,-1.08,-1.25,-0.86,0.32,1.19,1.19,1.13,1.1,0.95,0.08,-0.63,-0.46,-0.01,0.72,1.19,1.06,0.97,1.08,1.13]],"8":[[1.34,0.22,-0.83,-1.19,-1.18,-1.11,-1.19,-1.16,-0.96,0.3,0.76,-0.71,-1.17,-0.92,-0.7,-0.8,-0.75,-0.76,-1.14,-0.57,0.36,-1.09,-0.92,0.25,1.04,1.09,1.11,0.88,-0.43,-0.86,0.31,-1.16,-0.59,1.03,1.67,1.71,1.66,1.54,0.06,-0.84,0.32,-1.2,-0.65,1.07,1.61,1.69,1.6,1.62,0.19,-0.87,0.44,-1.11,-0.79,0.66,1.34,1.49,1.35,1.22,-0.13,-0.83,0.97,-0.48,-1.13,-0.72,-0.4,-0.37,-0.34,-0.43,-1.03,-0.42,1.35,-0.0,-0.96,-1.13,-1.11,-1.16,-1.13,-1.13,-1.16,0.11,0.62,-0.78,-1.01,-0.33,-0.03,0.06,0.08,-0.13,-0.77,-0.58,0.11,-1.21,-0.61,1.04,1.48,1.53,1.5,1.39,0.23,-0.93,-0.02,-1.11,-0.48,1.38,1.7,1.62,1.7,1.55,0.4,-0.9,-0.05,-1.15,-0.49,1.38,1.65,1.66,1.71,1.54,0.37,-0.93,0.07,-1.22,-0.68,0.8,1.33,1.37,1.4,1.2,0.08,-0.94,0.47,-1.03,-1.21,-0.63,-0.58,-0.71,-0.6,-0.62,-1.04,-0.83,1.0,-0.27,-1.06,-1.17,-1.15,-1.08,-1.15,-1.21,-1.17,-0.13,1.59,1.01,0.44,0.14,0.07,0.11,0.13,0.08,0.23,1.09],[1.39,0.39,-0.41,-0.68,-0.72,-0.72,-0.71,-0.66,-0.45,0.73,1.0,-0.2,-0.91,-1.01,-0.94,-0.94,-0.97,-0.99,-0.88,0.35,0.35,-0.93,-1.08,-0.52,-0.15,-0.14,-0.13,-0.4,-0.94,-0.4,0.04,-1.12,-0.61,0.65,1.32,1.31,1.31,0.79,-0.42,-0.7,0.0,-1.1,-0.27,1.22,1.83,1.82,1.84,1.3,-0.1,-0.71,0.0,-1.06,-0.26,1.13,1.65,1.69,1.7,1.19,-0.18,-0.68,0.3,-0.84,-0.59,0.38,0.9,0.91,0.85,0.39,-0.66,-0.49,0.81,-0.46,-1.03,-0.83,-0.57,-0.58,-0.58,-0.76,-1.09,-0.03,0.94,-0.45,-1.11,-0.95,-0.77,-0.76,-0.76,-0.82,-0.95,0.16,0.22,-0.99,-0.73,0.17,0.51,0.47,0.48,0.24,-0.54,-0.4,-0.19,-1.15,-0.18,1.24,1.65,1.65,1.64,1.22,-0.03,-0.78,-0.28,-1.13,-0.02,1.48,1.87,1.78,1.81,1.42,0.18,-0.82,-0.29,-1.12,-0.06,1.32,1.69,1.63,1.63,1.21,-0.0,-0.85,-0.06,-1.02,-0.48,0.43,0.73,0.71,0.74,0.39,-0.55,-0.8,0.35,-0.76,-1.02,-0.8,-0.65,-0.68,-0.69,-0.83,-1.12,-0.36,1.1,0.21,-0.39,-0.6,-0.62,-0.61,-0.62,-0.6,-0.45,0.64],[1.68,1.09,0.41,-0.06,-0.14,-0.07,-0.09,-0.06,0.21,1.11,1.11,-0.11,-1.01,-1.23,-1.27,-1.22,-1.19,-1.19,-1.12,-0.05,0.51,-0.83,-1.22,-0.57,-0.12,-0.11,-0.1,-0.36,-0.95,-0.69,0.21,-1.05,-0.86,0.56,1.38,1.4,1.47,1.06,-0.13,-0.86,0.17,-1.08,-0.68,1.05,1.83,1.85,1.96,1.6,0.29,-0.85,0.18,-1.05,-0.69,1.0,1.88,1.82,1.86,1.44,0.16,-0.87,0.57,-0.75,-0.98,-0.03,0.68,0.73,0.75,0.41,-0.45,-0.64,1.1,-0.23,-1.09,-1.03,-0.82,-0.75,-0.73,-0.87,-1.06,-0.17,1.06,-0.29,-1.09,-1.03,-0.92,-0.86,-0.88,-0.97,-1.11,-0.19,0.38,-0.88,-0.95,0.04,0.55,0.63,0.61,0.31,-0.47,-0.71,-0.05,-1.06,-0.52,1.07,1.71,1.77,1.8,1.47,0.35,-0.88,-0.17,-1.17,-0.42,1.41,1.87,1.8,1.9,1.67,0.5,-0.91,-0.13,-1.15,-0.52,1.2,1.76,1.73,1.83,1.53,0.4,-0.93,0.08,-1.06,-0.91,0.21,0.72,0.77,0.82,0.53,-0.27,-0.96,0.53,-0.77,-1.33,-1.13,-0.96,-0.96,-0.97,-1.1,-1.28,-0.69,1.21,0.19,-0.64,-0.94,-0.92,-0.92,-0.97,-0.98,-0.79,0.37],[1.74,1.11,0.52,0.12,0.04,0.11,0.11,0.19,0.58,1.53,1.18,0.14,-0.64,-0.88,-0.88,-0.83,-0.83,-0.87,-0.55,0.84,0.52,-0.75,-1.29,-0.96,-0.66,-0.59,-0.66,-1.08,-1.26,0.07,0.12,-1.0,-0.85,0.3,1.02,1.16,0.93,-0.02,-0.98,-0.3,-0.02,-1.06,-0.53,1.13,2.01,2.18,1.94,0.7,-0.72,-0.42,0.06,-1.06,-0.66,1.01,1.86,1.97,1.77,0.65,-0.7,-0.35,0.42,-0.8,-0.94,-0.02,0.71,0.89,0.62,-0.17,-0.87,-0.0,0.84,-0.47,-1.14,-0.99,-0.52,-0.34,-0.62,-1.03,-1.07,0.39,0.95,-0.31,-1.13,-1.11,-0.97,-0.94,-1.02,-1.22,-1.13,0.41,0.37,-0.65,-0.85,-0.09,0.35,0.42,0.25,-0.34,-0.91,-0.04,-0.16,-0.95,-0.51,0.96,1.72,1.82,1.56,0.59,-0.62,-0.43,-0.26,-0.99,-0.34,1.4,2.05,2.05,1.94,1.0,-0.39,-0.58,-0.29,-1.12,-0.54,1.15,1.8,1.8,1.72,0.8,-0.54,-0.62,-0.1,-1.14,-1.0,0.16,0.67,0.67,0.62,-0.05,-0.9,-0.43,0.46,-0.77,-1.33,-1.12,-0.92,-0.94,-0.99,-1.18,-1.24,-0.0,1.45,0.68,0.06,-0.24,-0.26,-0.24,-0.23,-0.14,0.16,1.18],[1.69,1.26,0.78,0.42,0.44,0.45,0.49,0.68,1.05,1.7,1.03,0.17,-0.48,-0.95,-1.04,-1.1,-1.12,-0.9,-0.41,1.09,0.45,-0.62,-0.94,-1.08,-0.89,-0.88,-1.08,-1.27,-1.17,0.55,-0.1,-1.08,-0.6,0.03,0.89,1.09,0.61,-0.43,-1.27,0.08,-0.28,-1.24,-0.35,0.69,1.89,2.21,1.6,0.11,-1.24,-0.13,-0.12,-1.07,-0.18,0.89,2.13,2.49,1.88,0.36,-1.06,-0.1,0.15,-0.86,-0.35,0.4,1.35,1.62,1.14,-0.01,-1.02,0.18,0.55,-0.65,-0.84,-0.82,-0.45,-0.38,-0.63,-1.02,-1.07,0.67,0.54,-0.61,-0.97,-1.12,-0.92,-0.92,-1.1,-1.26,-1.05,0.75,0.13,-0.77,-0.73,-0.56,-0.07,0.01,-0.28,-0.74,-0.94,0.43,-0.14,-0.86,-0.35,0.23,0.93,1.09,0.72,-0.1,-0.83,0.1,-0.29,-0.86,0.2,1.22,2.1,2.34,1.94,0.66,-0.71,-0.22,-0.34,-0.96,0.15,1.27,2.2,2.46,2.0,0.64,-0.84,-0.37,-0.3,-1.14,-0.48,0.32,1.24,1.45,0.93,-0.19,-1.18,-0.33,0.03,-0.96,-0.82,-0.46,0.14,0.25,-0.1,-0.77,-1.19,-0.03,0.9,-0.03,-0.5,-0.8,-0.96,-0.98,-0.92,-0.77,-0.39,0.87]],"9":[[0.94,-0.1,-0.98,-1.19,-1.12,-1.13,-1.15,-1.23,-1.04,0.33,0.14,-0.95,-1.23,-0.88,-0.82,-0.88,-0.81,-0.84,-1.23,-0.47,-0.18,-1.2,-0.71,0.51,0.91,0.95,0.89,0.62,-0.57,-0.85,-0.41,-1.17,-0.35,1.28,1.62,1.65,1.59,1.25,-0.3,-0.76,-0.4,-1.06,-0.4,1.35,1.65,1.58,1.6,1.38,-0.17,-0.81,-0.34,-1.14,-0.45,1.29,1.66,1.64,1.56,1.21,-0.34,-0.82,-0.38,-1.17,-0.53,0.84,1.25,1.35,0.92,0.23,-0.84,-0.81,0.01,-1.06,-1.19,-0.81,-0.64,-0.74,-0.96,-1.02,-1.07,-0.82,0.82,-0.25,-0.94,-1.13,-0.96,-1.15,-0.7,-0.01,-0.47,-0.78,1.5,1.13,0.58,0.37,0.31,0.57,0.95,1.19,-0.2,-0.84,1.46,1.28,1.32,1.55,1.53,1.55,1.55,1.21,-0.24,-0.8,0.24,-0.56,-0.22,1.22,1.57,1.52,1.64,1.36,-0.29,-0.81,-0.01,-1.04,-0.8,0.47,1.25,1.27,1.26,0.9,-0.43,-0.8,0.23,-1.02,-1.15,-0.78,-0.73,-0.79,-0.67,-0.7,-1.12,-0.67,1.03,-0.16,-0.93,-1.17,-1.14,-1.08,-1.11,-1.13,-1.08,0.05,1.62,1.09,0.3,0.02,0.03,0.0,-0.1,-0.05,0.25,1.18],[1.4,0.68,-0.01,-0.29,-0.34,-0.33,-0.37,-0.37,-0.19,0.74,0.73,-0.48,-1.12,-1.15,-1.05,-1.09,-1.11,-1.11,-1.22,-0.35,0.12,-1.09,-1.17,-0.52,-0.15,-0.19,-0.17,-0.24,-0.87,-0.93,-0.17,-1.25,-0.75,0.57,1.23,1.25,1.27,0.95,-0.18,-1.03,-0.23,-1.28,-0.59,1.01,1.7,1.68,1.73,1.39,0.06,-1.02,-0.22,-1.27,-0.58,1.06,1.69,1.63,1.71,1.37,0.09,-1.01,-0.15,-1.25,-0.73,0.76,1.39,1.37,1.31,0.82,-0.29,-1.0,-0.03,-1.17,-1.03,-0.05,0.53,0.59,0.38,-0.18,-0.89,-1.07,0.45,-0.67,-1.14,-1.05,-0.89,-0.91,-0.94,-0.82,-0.89,-1.04,1.22,0.25,-0.42,-0.61,-0.68,-0.56,-0.13,0.28,-0.2,-0.96,1.54,1.18,0.88,0.78,0.71,0.75,1.05,1.15,0.1,-1.04,1.1,0.63,0.71,1.21,1.58,1.6,1.63,1.41,0.13,-1.02,0.39,-0.72,-0.54,0.62,1.4,1.44,1.46,1.18,-0.08,-1.01,0.27,-1.05,-1.13,-0.2,0.46,0.53,0.57,0.31,-0.55,-0.94,0.71,-0.56,-1.14,-1.07,-0.85,-0.77,-0.74,-0.82,-1.06,-0.58,1.45,0.62,-0.08,-0.38,-0.42,-0.39,-0.44,-0.42,-0.27,0.57],[1.31,0.52,-0.08,-0.34,-0.35,-0.41,-0.37,-0.27,-0.1,0.89,0.88,-0.27,-0.96,-1.07,-1.1,-1.17,-1.14,-1.07,-0.97,0.15,0.05,-1.05,-1.3,-0.76,-0.47,-0.49,-0.51,-0.68,-1.14,-0.56,-0.31,-1.18,-0.63,0.69,1.22,1.21,1.25,0.78,-0.45,-0.83,-0.35,-1.17,-0.3,1.26,1.74,1.75,1.8,1.22,-0.14,-0.82,-0.43,-1.22,-0.32,1.27,1.73,1.79,1.83,1.26,-0.12,-0.82,-0.42,-1.16,-0.35,1.19,1.73,1.75,1.61,0.92,-0.36,-0.83,-0.22,-1.12,-0.75,0.33,0.76,0.6,0.33,-0.17,-0.89,-0.84,0.24,-0.91,-1.27,-1.02,-0.87,-1.02,-1.01,-0.94,-0.99,-0.82,1.13,0.23,-0.52,-0.86,-0.8,-0.65,-0.14,0.16,-0.36,-0.83,1.71,1.41,1.08,0.94,0.93,1.0,1.3,1.09,-0.06,-0.79,1.06,0.66,0.89,1.46,1.78,1.76,1.81,1.34,-0.09,-0.79,0.2,-0.67,-0.17,1.0,1.61,1.65,1.71,1.15,-0.23,-0.81,0.01,-1.21,-1.02,0.06,0.59,0.7,0.75,0.31,-0.67,-0.77,0.56,-0.8,-1.34,-1.15,-1.08,-1.04,-0.99,-1.13,-1.34,-0.46,1.27,0.3,-0.52,-0.92,-0.91,-0.93,-0.94,-0.92,-0.67,0.54],[1.39,0.78,0.23,-0.08,-0.28,-0.32,-0.29,-0.16,0.23,1.09,0.69,-0.25,-0.9,-0.9,-0.96,-0.97,-0.95,-1.06,-0.89,0.06,0.09,-0.89,-1.26,-0.63,-0.36,-0.28,-0.29,-0.82,-1.21,-0.67,-0.25,-0.99,-0.77,0.61,1.25,1.42,1.36,0.39,-0.65,-0.87,-0.28,-0.93,-0.52,1.16,1.86,1.97,1.81,0.8,-0.39,-0.82,-0.28,-0.97,-0.57,1.19,1.89,1.96,1.72,0.69,-0.49,-0.8,-0.29,-1.05,-0.77,0.87,1.63,1.65,1.21,0.14,-0.89,-0.88,-0.05,-1.06,-1.32,-0.41,0.08,0.08,-0.19,-0.71,-1.15,-0.85,0.61,-0.44,-1.15,-1.17,-1.04,-0.83,-0.68,-0.81,-1.03,-0.8,1.5,0.86,0.14,-0.3,-0.35,-0.0,0.39,0.07,-0.56,-0.78,1.54,1.15,0.96,1.03,1.03,1.24,1.39,0.7,-0.31,-0.82,0.95,0.44,0.58,1.46,1.78,1.92,1.84,0.88,-0.38,-0.92,0.18,-0.67,-0.67,0.58,1.27,1.55,1.41,0.47,-0.66,-0.95,0.23,-0.92,-1.43,-0.71,-0.13,0.05,-0.08,-0.66,-1.19,-0.76,0.84,-0.29,-1.19,-1.23,-1.06,-1.06,-1.15,-1.24,-1.13,-0.1,1.64,0.94,0.25,-0.04,-0.09,-0.12,-0.16,-0.03,0.35,1.15],[1.66,1.06,0.33,-0.11,-0.23,-0.28,-0.25,-0.14,0.19,1.08,1.06,-0.1,-1.02,-1.28,-0.9,-0.8,-0.9,-1.13,-1.01,0.12,0.59,-0.74,-1.46,-1.32,-0.49,-0.27,-0.45,-1.07,-1.29,-0.45,0.21,-0.88,-0.97,-0.21,1.01,1.34,1.1,0.07,-0.67,-0.65,-0.0,-0.98,-0.7,0.44,1.81,2.07,1.87,0.63,-0.38,-0.74,-0.03,-1.03,-0.67,0.58,2.03,2.26,1.96,0.61,-0.42,-0.7,0.11,-1.03,-0.92,0.09,1.45,1.71,1.27,0.11,-0.71,-0.72,0.45,-0.97,-1.45,-1.06,-0.1,0.07,-0.23,-0.9,-1.28,-0.8,1.0,-0.26,-1.09,-1.22,-0.72,-0.48,-0.59,-1.05,-1.27,-0.77,1.74,1.08,0.19,-0.4,-0.4,0.07,0.18,-0.34,-0.72,-0.66,1.83,1.43,0.73,0.31,0.41,0.9,0.94,0.21,-0.4,-0.64,1.27,0.78,0.53,0.91,1.69,2.02,1.74,0.63,-0.29,-0.72,0.91,0.14,-0.12,0.48,1.6,1.88,1.48,0.35,-0.54,-0.75,0.73,-0.47,-1.23,-0.99,0.13,0.47,0.17,-0.64,-1.13,-0.71,0.95,-0.33,-1.29,-1.42,-0.67,-0.42,-0.6,-1.06,-1.15,-0.24,1.73,0.98,0.17,-0.35,-0.48,-0.51,-0.49,-0.49,-0.16,1.05]]}, DIG_T = 55, DGW = 10, DGH = 16;
  const SA_GW = 12;
  let saCells = [], saLast = null, saRun = 0, saMsg = '';
  const frameOf = (W, H) => { const s = Math.min(W / 2000, H / 1125); return { s, ox: W / 2 - 1000 * s, oy: H / 2 - 562.5 * s }; };
  /* 화면 위치 자동 맞춤: 대전 창에서 늘 같은 부분(창 테두리·제목·VS·버튼, 카드 그림은 뺌)을 70×106칸으로 줄인 견본 DLG와
     가장 잘 겹치는 크기·위치를 찾음. 해상도·화면 비율·창 제목줄이 달라도 맞음. 결과의 h = 속성 아이콘이 잡힌 카드 수(10장 중) */
  const DLG = {"box":[720,130,1280,978],"cw":70,"ch":106,"t":[36,37,37,37,37,37,38,39,40,42,45,49,53,57,60,62,63,65,66,66,66,66,65,64,64,63,63,62,61,60,59,58,58,58,57,57,56,56,55,54,53,53,53,52,52,51,50,50,49,49,48,48,47,47,47,46,46,45,45,44,44,43,43,42,42,41,41,40,40,38,37,37,38,38,38,38,39,39,40,43,45,48,52,55,59,62,64,65,66,67,68,68,67,67,67,66,65,64,64,63,62,61,61,60,59,59,59,59,58,56,56,56,55,54,53,53,53,52,51,51,50,49,49,49,48,48,47,47,46,45,45,44,44,43,43,43,42,41,40,40,38,38,38,38,38,39,40,41,41,43,45,48,51,54,58,61,64,65,67,68,68,68,69,69,68,68,68,67,67,67,66,65,63,63,62,62,61,61,60,59,58,58,57,57,55,55,54,54,53,52,52,51,51,50,49,49,48,48,47,47,46,45,45,44,44,44,44,43,41,41,39,40,40,40,40,40,41,41,42,43,45,48,51,54,57,60,63,65,66,68,69,69,70,70,70,70,70,69,69,69,68,67,66,66,65,65,64,63,63,61,61,60,59,59,58,57,56,56,55,54,54,53,52,52,51,51,50,49,49,48,47,47,46,46,76,106,133,44,42,42,40,40,41,41,41,41,40,42,43,44,45,48,51,54,56,59,62,65,67,69,70,71,71,72,72,72,73,72,73,72,71,71,70,69,69,68,68,67,66,65,64,63,62,61,61,60,58,58,57,56,56,55,54,54,53,52,51,51,50,49,48,48,47,47,51,169,112,45,43,42,40,41,42,42,42,42,42,43,44,45,46,49,51,53,56,59,62,64,67,69,70,72,72,73,74,98,117,86,158,152,155,96,132,168,76,100,165,133,105,162,136,135,126,65,136,62,61,60,59,58,58,57,56,55,54,54,53,53,52,51,50,49,49,48,73,69,92,46,44,43,42,42,42,42,43,43,44,45,45,46,48,49,51,54,57,59,62,65,67,70,71,73,74,75,78,173,182,88,196,203,195,148,170,199,80,149,133,197,160,194,202,170,170,69,185,91,64,63,62,61,60,59,58,58,56,56,55,54,54,53,53,51,51,50,49,48,48,47,45,44,43,44,44,44,45,45,46,46,47,48,49,51,52,54,57,60,63,66,68,71,73,75,76,78,108,152,147,138,225,201,195,134,203,211,83,140,183,184,132,191,187,171,182,158,184,69,67,66,65,64,63,62,61,60,60,59,58,57,56,55,55,54,53,52,50,50,49,47,46,45,45,45,45,46,46,46,47,47,48,49,50,51,53,55,57,60,63,66,68,70,73,75,76,76,91,108,109,99,89,100,117,104,137,136,85,82,93,99,93,88,101,105,75,73,105,71,69,68,67,66,65,64,63,62,61,60,60,59,59,58,56,55,55,53,52,51,50,49,48,47,45,46,47,47,47,47,48,48,49,50,52,53,54,57,59,61,64,67,70,72,75,77,79,80,81,83,84,84,85,85,85,85,85,84,84,84,83,83,82,81,80,78,78,77,76,74,73,72,70,69,68,67,66,65,64,63,62,61,60,59,57,56,56,54,53,52,51,49,48,48,48,49,49,49,49,50,50,50,51,52,53,54,55,57,58,61,63,65,68,70,71,73,74,75,74,74,74,73,72,71,71,71,70,70,69,70,70,69,68,68,68,67,68,67,68,67,67,67,67,68,67,67,66,65,65,64,63,63,63,61,60,59,58,56,55,54,53,52,50,49,49,48,49,49,49,48,49,49,49,50,51,53,54,57,59,59,61,110,138,107,129,110,114,102,125,85,123,93,96,103,53,80,48,51,59,71,47,47,47,72,63,51,51,68,56,54,78,58,55,54,52,54,53,55,55,56,55,56,57,56,57,56,57,56,55,53,54,53,52,51,47,48,48,47,48,48,49,48,50,50,51,53,55,58,61,64,66,139,197,132,175,152,156,150,180,139,169,151,156,167,101,105,49,52,120,120,53,49,58,77,75,109,100,62,95,78,107,82,63,65,67,66,64,61,58,55,53,51,51,50,49,48,48,47,47,48,48,47,48,48,44,46,48,47,48,48,50,50,53,56,57,58,60,63,64,66,66,104,140,96,124,106,113,100,113,69,92,62,63,81,53,75,45,44,51,62,45,45,48,73,46,58,59,74,69,63,91,69,69,69,70,70,70,72,71,70,67,65,62,58,54,52,49,47,46,46,45,44,43,42,44,46,48,50,51,53,57,59,60,61,62,63,64,65,67,69,72,74,76,77,79,81,83,83,83,84,84,84,70,68,68,67,68,69,76,69,68,68,67,65,65,65,65,65,65,72,81,83,82,80,80,79,79,77,76,75,73,72,71,70,68,64,60,56,52,49,46,45,43,42,46,52,52,50,57,60,61,63,64,64,63,64,66,67,70,72,74,76,78,81,83,85,88,90,92,94,96,96,92,90,89,88,90,93,95,89,89,88,88,87,88,88,90,90,93,93,91,90,89,88,86,84,82,80,79,78,76,74,73,73,72,70,68,67,62,55,53,48,43,42,47,53,51,52,60,64,65,66,67,66,68,68,69,70,72,75,77,79,81,83,85,87,90,92,94,96,97,98,100,102,105,105,105,106,106,106,106,106,106,103,100,100,99,97,96,95,94,92,91,90,89,87,86,84,82,81,79,79,77,77,76,75,72,71,67,64,55,54,44,43,51,54,58,136,176,179,181,182,182,182,180,182,183,183,184,184,184,185,186,188,188,189,189,190,191,192,193,193,194,194,193,193,193,195,195,196,195,194,194,194,194,193,193,193,193,192,191,191,191,191,190,188,188,187,188,187,187,187,186,184,185,184,183,182,180,178,135,51,46,43,54,59,143,248,247,248,248,248,247,246,242,239,236,237,247,248,248,247,248,245,244,244,242,239,241,245,245,247,249,248,246,224,191,230,230,233,230,231,235,218,243,249,238,241,247,248,243,246,245,248,247,247,247,248,248,248,247,247,247,246,239,236,238,230,220,218,246,135,48,44,57,62,188,246,178,149,235,248,248,247,222,211,204,205,228,246,236,146,165,239,240,218,233,240,244,245,235,246,245,221,127,146,186,208,213,229,238,244,239,226,240,247,194,128,215,248,243,234,245,248,247,245,246,244,245,177,150,236,227,231,233,213,212,209,178,193,243,183,49,44,57,63,187,238,89,93,190,239,206,183,170,183,164,201,197,236,201,66,60,203,180,161,156,192,223,239,234,228,232,147,89,84,192,214,231,246,244,220,236,229,223,238,110,88,131,237,226,201,222,213,223,231,239,230,232,95,94,179,168,210,201,177,172,192,185,212,235,183,50,45,55,61,187,244,146,120,206,184,172,169,169,163,158,158,156,230,224,104,110,158,136,142,141,151,194,224,226,218,230,190,87,143,198,194,185,178,175,185,213,205,210,235,178,98,163,192,206,201,184,187,209,211,209,219,238,134,100,147,132,163,171,175,178,192,228,219,234,183,51,48,64,66,189,244,212,207,169,161,141,124,126,125,128,136,167,231,224,201,181,122,120,146,164,169,165,203,211,222,227,207,188,187,177,168,153,147,152,135,153,150,185,230,220,201,196,211,215,197,171,175,162,187,203,223,238,194,183,124,186,209,183,208,226,208,199,194,233,187,63,60,64,67,189,236,207,220,154,154,155,149,124,119,127,125,176,234,214,219,211,99,119,133,144,165,173,175,196,238,226,215,206,190,165,161,150,147,128,112,111,142,204,229,204,207,194,212,197,203,199,178,159,185,228,234,228,201,211,148,183,206,228,213,202,191,172,171,233,189,66,62,65,68,190,245,215,191,157,171,160,156,149,134,130,123,161,232,224,186,127,103,120,152,151,160,166,166,165,237,226,188,166,125,131,149,160,171,140,130,130,154,215,229,213,191,181,198,194,200,192,186,170,180,228,235,236,168,166,165,180,195,184,197,202,195,199,189,235,188,66,62,67,71,191,246,179,137,160,165,155,160,183,158,131,152,178,233,226,139,95,103,115,125,160,158,151,151,175,222,226,180,128,115,130,163,153,160,159,160,130,143,210,229,191,140,170,193,196,201,194,170,162,156,212,231,238,133,123,166,172,165,193,176,179,185,189,159,233,189,69,65,66,69,190,245,98,138,135,181,195,201,188,162,140,197,211,234,210,107,69,114,136,157,170,168,137,140,176,228,227,160,204,133,139,158,195,204,192,181,135,146,194,229,135,155,130,170,190,214,224,198,144,149,198,228,238,109,158,156,177,203,217,204,166,158,155,126,232,189,68,62,65,69,190,246,186,136,129,164,201,209,205,177,163,201,207,234,236,127,98,103,162,200,207,206,150,128,195,235,226,203,120,150,141,192,220,216,204,149,123,143,192,229,192,124,160,167,200,230,237,205,128,153,201,222,235,131,116,162,193,224,195,198,189,167,158,135,231,188,65,61,64,68,190,242,193,179,135,158,202,205,193,175,169,197,203,234,215,169,153,99,142,197,188,197,139,122,144,218,225,175,87,121,147,161,211,215,198,133,138,151,187,229,172,135,152,125,195,220,227,166,122,142,191,224,232,137,131,148,165,201,215,218,152,156,154,139,231,188,65,60,61,66,189,224,177,171,139,128,153,170,135,122,171,201,207,227,198,170,178,127,122,153,179,147,153,163,170,192,222,136,102,84,123,148,132,126,120,112,145,170,188,222,143,135,151,128,154,182,155,119,148,190,224,221,216,131,131,138,130,152,148,133,138,171,141,138,225,187,61,57,59,64,188,216,172,147,118,143,137,127,113,120,157,191,177,213,185,163,160,152,147,149,165,159,160,184,179,163,218,163,101,141,146,124,137,122,92,104,152,155,170,215,162,136,169,143,165,165,169,150,159,183,191,206,210,149,131,132,137,143,128,140,166,154,161,130,215,187,61,57,65,68,190,206,148,127,150,140,118,124,157,140,174,163,158,194,171,151,148,140,149,158,161,171,185,204,179,170,210,160,145,154,150,151,160,158,126,134,166,176,148,210,167,161,193,173,167,173,161,162,158,177,188,184,201,136,125,129,135,167,176,166,149,190,154,128,196,188,66,62,66,69,190,197,138,118,144,128,135,150,141,160,131,131,144,178,167,171,140,132,146,193,180,173,193,192,186,147,203,149,135,119,130,199,208,192,174,127,184,173,136,205,181,185,183,188,201,195,190,155,135,170,171,163,187,134,127,126,154,176,149,126,112,167,156,117,180,188,65,62,68,71,190,187,128,119,100,133,169,160,120,158,129,96,105,159,163,178,158,148,179,192,184,187,180,150,122,90,195,135,106,136,139,171,188,188,159,134,130,110,101,200,168,197,188,208,198,205,177,145,128,117,113,128,179,150,175,173,180,166,154,117,99,139,109,84,162,189,67,63,70,72,190,176,116,108,93,89,118,108,115,112,103,94,86,147,161,202,161,154,168,161,152,135,122,107,93,82,191,107,114,112,114,140,138,121,113,107,112,79,76,195,179,181,170,163,164,140,136,133,114,108,89,112,170,186,222,163,165,146,127,114,108,106,103,73,152,190,68,64,71,74,191,163,80,82,70,65,65,69,107,105,110,102,83,142,139,157,115,96,84,71,85,107,120,112,105,78,189,104,111,64,59,57,54,81,96,101,104,90,72,189,124,123,108,83,73,70,98,115,115,104,95,105,158,153,157,95,81,64,68,98,115,100,92,83,147,190,70,65,71,74,192,155,112,106,92,53,46,75,94,122,130,108,96,139,105,127,102,98,51,53,99,97,128,116,121,94,187,84,111,94,84,50,57,122,136,128,123,119,77,184,104,111,96,72,51,71,95,120,138,131,138,108,145,117,112,94,56,51,121,129,128,131,132,91,148,190,71,66,72,76,192,154,126,140,165,68,42,52,69,79,91,84,80,137,106,124,157,166,49,46,69,73,89,85,81,75,187,98,133,150,127,49,59,69,87,90,85,70,64,184,108,121,166,106,45,51,64,78,100,89,91,103,143,127,148,161,65,46,60,85,90,98,81,69,142,190,72,67,72,77,193,194,159,169,176,152,146,145,130,121,134,140,142,156,156,160,177,185,150,147,145,127,126,139,140,129,195,141,175,175,160,149,162,155,141,133,146,131,127,200,139,174,180,165,147,146,137,125,126,150,164,133,185,163,173,173,146,145,149,142,132,150,139,144,162,190,73,67,73,77,193,221,199,198,198,208,209,209,183,169,173,170,167,188,202,198,197,197,208,208,205,169,173,170,167,169,208,199,198,197,200,208,200,194,172,170,176,173,163,212,201,198,198,203,209,209,191,171,171,175,173,171,214,198,198,198,205,205,205,180,172,173,169,167,190,191,73,69,74,79,190,234,211,211,211,211,212,212,211,211,211,211,210,226,224,211,211,211,211,211,211,211,211,211,210,210,235,216,211,211,211,211,210,210,210,210,210,210,212,237,212,211,211,211,211,211,211,210,210,210,209,218,231,211,210,210,211,211,210,210,209,209,209,208,222,131,74,69,75,79,190,249,250,251,251,250,251,251,251,251,251,251,251,251,251,251,251,251,251,251,251,251,251,251,204,186,187,187,188,189,189,190,191,191,190,190,191,191,191,190,190,190,190,190,189,188,187,186,185,184,182,181,179,178,176,175,173,171,170,168,166,163,162,159,125,79,74,71,75,80,191,250,234,202,195,250,251,251,251,251,251,233,212,190,180,196,186,198,175,176,184,198,251,251,167,135,137,138,140,141,141,142,144,144,144,144,144,144,144,144,143,142,142,141,141,140,138,136,134,131,128,126,123,120,118,115,112,110,106,103,99,95,92,88,84,80,77,73,76,80,191,250,243,163,186,251,251,251,250,251,251,235,216,184,175,177,188,193,190,169,176,181,251,246,154,135,136,138,139,140,141,142,143,144,144,144,144,144,144,144,143,143,142,141,141,140,138,136,134,131,129,126,124,121,118,116,113,110,107,104,100,96,93,90,86,83,85,98,76,80,190,249,236,234,229,250,251,251,251,251,251,248,243,234,226,233,233,233,243,219,233,231,246,167,135,136,138,139,140,140,142,143,144,145,145,145,145,145,145,145,144,143,143,142,141,141,139,136,134,132,130,127,124,121,118,116,113,110,107,104,109,128,148,170,195,219,238,247,76,80,190,249,249,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,245,164,133,134,135,137,138,141,140,140,142,143,143,145,144,143,143,143,142,142,141,140,140,139,138,136,134,132,131,129,126,124,124,132,150,170,189,213,233,246,251,252,252,251,250,248,247,73,77,103,118,120,123,124,126,129,131,133,135,137,140,141,143,145,147,148,149,151,151,152,145,132,133,135,136,138,137,240,234,140,143,144,163,251,197,142,144,144,143,143,143,142,142,141,140,139,143,153,169,188,206,224,239,250,252,252,252,252,252,252,252,252,252,251,249,248,247,72,75,79,83,86,89,92,95,98,101,104,107,109,113,116,118,121,123,125,128,130,131,132,133,135,137,138,140,141,139,177,251,180,146,143,222,246,141,146,147,147,147,149,154,168,184,202,217,233,246,252,252,252,252,252,252,252,253,252,252,252,252,252,252,252,251,249,248,248,246,78,80,83,87,90,93,95,98,100,103,106,108,111,114,117,120,122,124,127,128,130,132,133,135,137,138,140,141,142,143,134,235,237,145,170,252,193,190,227,225,200,223,238,250,251,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,251,250,248,248,248,246,79,82,88,94,91,104,101,101,107,105,108,111,114,117,120,122,125,127,130,131,133,135,137,139,140,142,143,144,145,147,150,181,252,201,231,246,202,218,216,213,243,251,251,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,251,250,249,248,248,247,246,83,86,90,93,93,97,99,102,105,107,110,112,114,117,120,122,125,127,129,131,132,134,136,141,151,167,185,200,218,234,245,223,237,250,252,216,233,230,230,238,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,250,250,251,248,247,247,246,247,246,82,84,86,90,93,95,98,101,104,106,109,112,115,118,121,124,126,133,149,166,184,206,223,237,246,248,249,249,248,249,249,247,214,252,244,208,218,215,242,238,251,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,230,217,249,180,223,230,211,246,246,83,85,89,91,94,96,99,102,105,107,112,122,141,162,185,206,225,240,247,248,248,248,249,249,249,249,249,249,249,249,249,249,228,234,214,236,233,230,243,231,249,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,251,251,244,243,248,240,241,241,239,246,246,83,86,90,93,98,114,136,162,184,207,229,243,247,247,248,248,248,248,248,249,249,249,249,249,249,249,249,249,249,249,249,249,247,217,207,225,226,225,223,216,251,252,252,252,252,251,250,249,249,249,249,249,249,249,249,249,249,249,248,247,247,246,244,244,244,244,243,243,246,246,133,161,184,211,233,243,246,247,246,247,247,247,247,248,248,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,247,242,222,221,221,229,248,252,252,252,252,246,131,95,93,93,93,93,93,93,93,93,93,92,93,93,93,92,92,92,92,92,92,92,94,235,246,244,245,246,246,246,246,247,247,247,247,247,247,247,248,248,248,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,250,251,251,251,251,252,247,136,88,86,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,88,235,246,246,247,247,247,247,248,247,247,247,248,248,248,248,248,248,248,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,250,250,250,250,250,250,251,251,252,143,88,86,121,99,121,85,84,84,84,84,84,93,130,136,133,134,147,128,131,146,134,136,85,87,236,246,248,248,248,248,248,248,248,248,248,248,249,248,249,248,249,249,249,249,250,250,250,249,250,250,249,249,249,249,249,249,249,249,250,250,250,250,250,250,251,251,251,251,251,97,86,85,110,193,114,84,83,83,83,83,83,91,134,132,144,167,147,151,153,146,164,161,85,87,237,248,248,248,248,170,105,104,104,104,105,104,105,104,105,105,105,105,105,105,105,105,105,105,106,105,106,105,106,106,106,106,106,106,106,106,106,106,106,106,106,106,106,106,105,86,84,84,107,123,108,83,83,83,83,83,83,86,113,132,120,124,140,125,126,141,125,134,84,86,221,247,248,248,171,87,85,84,84,84,84,84,84,84,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,84,83,83,83,83,83,83,83,83,83,83,83,83,83,84,84,83,83,84,84,85,84,84,84,86,203,248,247,226,88,84,83,83,82,82,82,82,82,84,88,83,83,84,84,83,83,84,83,82,81,84,83,90,84,84,84,85,90,84,84,88,94,88,84,84,84,84,84,84,83,85,83,82,81,82,85,90,88,88,87,84,82,81,90,95,84,85,84,87,91,100,105,101,89,85,202,247,248,225,86,85,74,77,85,83,83,84,83,101,84,93,103,86,91,73,80,87,83,86,79,82,84,101,95,105,84,92,72,85,83,88,108,100,98,89,83,98,102,82,83,71,80,83,101,85,100,134,125,106,111,98,81,76,71,88,82,84,93,112,143,133,141,164,119,85,202,248,248,225,87,86,75,67,95,127,114,123,127,160,196,203,197,91,82,87,72,83,124,155,132,126,152,170,202,199,83,74,81,69,104,130,165,163,167,183,195,206,184,78,68,80,72,130,118,133,155,150,132,172,202,170,79,55,67,73,124,126,154,177,184,166,202,208,165,84,202,248,248,225,87,115,110,126,165,144,147,135,138,140,185,191,181,85,122,104,127,176,183,172,153,167,188,188,190,178,79,125,96,151,182,193,173,164,135,172,192,195,163,79,120,86,134,151,157,192,177,174,167,147,198,145,84,126,91,141,189,203,202,192,192,191,187,205,141,84,203,248,248,225,86,160,204,183,128,148,158,159,138,115,134,152,157,85,176,206,181,171,152,129,130,142,123,122,131,184,78,189,194,204,190,190,165,152,141,120,174,165,163,81,184,192,162,165,190,172,128,135,131,136,158,156,94,190,205,183,218,220,214,206,202,182,151,144,136,83,203,248,247,224,86,146,219,206,136,153,144,140,172,136,131,129,156,85,164,220,196,157,175,168,169,144,146,106,120,177,78,180,202,196,197,189,169,160,152,125,164,179,185,81,185,204,179,172,171,165,146,131,127,159,177,172,94,198,205,201,195,188,183,176,167,167,161,171,149,83,202,247,248,225,87,160,188,150,133,141,130,165,169,124,115,130,179,86,186,212,168,168,184,169,176,146,145,119,130,167,78,188,202,174,162,173,173,182,169,141,165,205,187,81,182,180,146,161,176,169,169,159,161,157,174,172,94,180,175,142,149,180,188,192,169,165,169,144,152,83,203,248,247,225,87,159,127,118,142,111,139,190,167,133,134,114,184,86,176,148,148,156,175,150,183,180,178,148,175,161,78,176,143,154,181,190,190,189,168,141,146,199,186,81,165,129,134,155,166,174,162,149,149,141,159,160,93,157,129,148,168,188,193,163,169,188,162,147,139,83,202,247,248,225,87,128,116,89,144,146,204,211,175,130,121,112,191,86,126,169,123,152,172,214,215,195,184,165,197,186,78,126,197,140,187,183,200,222,208,164,135,191,180,80,120,210,113,133,154,194,195,178,132,130,128,144,92,119,205,126,145,172,220,224,214,199,166,143,129,83,202,248,248,225,87,149,116,114,149,170,214,218,211,178,117,133,199,87,184,146,134,133,194,223,227,220,191,154,182,197,78,185,135,197,193,214,231,227,213,155,142,187,176,79,173,112,116,120,156,214,219,207,130,135,134,140,92,160,122,161,147,212,226,225,214,173,142,122,118,83,203,248,247,224,87,139,126,123,144,134,206,213,195,140,97,118,203,86,149,92,101,130,184,223,217,199,167,152,178,194,78,165,134,167,180,201,223,219,189,147,149,157,161,79,137,82,100,93,159,210,219,182,121,133,178,172,91,143,128,139,133,170,229,222,186,136,131,116,123,82,202,248,248,225,87,126,131,128,114,96,141,136,119,107,92,112,188,86,108,97,82,123,158,161,155,126,134,149,163,177,78,139,134,140,173,197,197,178,167,147,173,183,168,78,103,102,92,123,133,158,158,131,148,163,221,169,90,132,130,124,129,112,124,155,109,99,130,152,129,82,203,248,247,225,86,126,133,123,115,101,106,116,120,131,100,114,194,84,142,114,108,114,155,152,133,103,130,131,149,147,77,163,155,188,179,161,197,180,149,149,182,185,156,77,146,108,135,143,152,144,148,169,160,150,164,155,88,121,116,130,130,107,125,131,104,111,133,146,122,82,202,247,248,225,86,124,156,135,130,123,123,146,118,112,115,148,161,83,135,136,118,136,125,136,146,141,140,133,133,128,75,155,181,189,144,167,163,164,117,155,169,181,154,76,168,165,181,179,152,142,150,188,137,138,159,138,86,111,92,114,140,127,125,146,123,119,146,144,110,82,202,248,248,225,86,123,172,162,158,144,152,174,120,102,123,135,135,80,130,140,114,119,123,166,148,141,131,104,115,109,74,157,180,159,158,197,182,161,152,119,148,155,135,75,162,160,140,157,162,172,169,191,157,160,155,125,84,104,83,105,121,151,140,134,94,76,140,126,103,82,202,248,248,224,86,118,167,164,150,188,218,200,160,130,138,112,97,74,124,127,100,94,158,164,143,119,130,117,90,88,73,157,190,160,155,178,179,186,167,156,129,123,97,74,144,155,154,169,166,185,166,153,137,128,97,79,82,97,82,88,110,123,142,139,139,121,99,90,81,82,201,247,248,225,86,113,167,144,145,154,157,145,127,109,109,99,80,71,112,101,95,72,93,109,105,110,105,100,90,74,71,155,187,136,137,142,144,139,127,115,111,94,79,73,125,150,137,148,142,131,119,123,108,107,75,64,80,90,68,70,93,109,102,105,120,103,103,72,68,81,202,248,247,224,86,94,103,93,87,77,66,87,104,123,113,105,73,69,87,69,65,57,60,62,81,105,113,115,90,71,70,127,138,99,74,65,64,92,106,107,105,102,71,72,96,93,93,80,67,64,89,105,100,97,95,61,77,71,58,46,54,55,58,85,100,96,92,92,64,81,201,247,248,225,86,62,90,82,73,46,46,146,130,133,120,135,66,67,63,84,79,67,41,45,92,106,146,135,136,86,70,70,86,83,67,44,62,145,154,130,117,128,66,70,70,84,81,65,47,78,136,153,140,120,118,69,70,71,81,73,57,45,82,114,133,145,119,121,69,81,202,248,248,225,86,61,92,103,79,45,43,62,76,74,79,80,60,67,66,84,97,77,38,43,56,73,81,74,76,58,70,73,82,90,78,42,47,58,81,84,84,72,54,70,74,83,87,75,43,53,60,72,85,81,67,54,69,78,81,93,62,45,52,60,72,86,75,62,55,81,202,247,248,225,86,118,132,136,140,145,142,139,120,114,116,116,108,75,122,135,125,146,150,143,144,115,116,114,116,106,72,129,139,120,148,143,142,131,114,115,130,112,104,76,128,138,127,147,148,143,140,121,115,123,113,94,85,123,140,132,145,144,137,125,115,108,114,116,89,81,202,248,248,225,86,166,195,194,204,209,210,207,172,177,175,171,168,88,180,194,195,205,210,211,205,172,176,172,172,168,79,193,194,195,206,207,207,198,173,176,174,172,161,80,200,194,196,208,210,209,199,174,173,174,169,148,94,199,194,197,209,205,200,191,174,173,177,173,138,82,202,248,247,224,87,78,75,76,76,77,76,77,76,76,75,75,74,79,76,75,76,77,77,77,77,76,76,76,75,74,79,75,75,76,76,77,77,77,76,76,76,76,75,80,75,75,76,77,77,77,76,76,76,76,75,75,80,74,75,76,76,77,76,76,76,76,75,75,75,84,201,247,248,225,87,84,84,84,84,84,84,84,83,83,83,83,83,83,83,84,84,84,84,84,83,83,83,83,83,82,82,83,84,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,85,202,248,248,224,86,84,78,73,75,74,76,73,72,73,72,75,73,74,72,72,72,72,72,72,72,72,72,72,72,77,82,82,82,77,73,73,73,74,75,74,75,74,73,73,79,77,73,73,73,73,75,73,74,74,73,73,78,77,73,73,73,73,74,73,74,74,73,73,79,84,202,247,248,225,86,84,58,51,57,48,61,50,50,51,51,61,49,56,52,48,48,48,48,48,48,48,48,48,48,55,82,82,81,69,68,68,68,69,73,73,78,94,74,68,71,69,67,68,68,68,72,73,76,90,83,68,70,69,68,68,68,68,71,74,73,90,87,69,71,82,202,248,248,225,86,84,60,58,48,48,61,49,47,49,91,138,92,97,97,134,98,109,48,47,47,47,47,47,47,54,82,82,81,68,68,125,140,130,143,133,131,170,100,70,69,68,67,116,146,135,142,139,126,162,144,70,69,68,67,108,146,141,145,140,115,169,152,71,70,82,202,248,248,224,86,84,58,56,51,48,55,58,51,51,112,142,112,122,107,134,113,125,48,48,48,48,48,48,48,54,82,82,81,68,68,134,142,141,153,136,129,160,99,72,69,68,67,126,146,146,152,143,126,176,106,73,69,69,67,116,146,154,154,144,117,153,146,74,70,82,202,247,248,225,86,84,58,48,56,52,49,60,63,63,66,62,57,65,52,62,53,55,48,48,48,48,48,48,48,54,82,82,81,68,68,74,78,77,78,82,95,114,83,68,69,68,67,72,78,76,77,82,90,125,103,68,69,69,67,72,78,77,76,83,85,122,115,69,70,82,202,248,247,225,86,84,64,52,53,59,54,54,63,63,56,53,60,52,52,52,52,52,52,52,52,52,52,52,52,60,83,83,82,71,68,69,69,70,73,71,72,72,69,68,71,71,67,68,68,69,72,70,71,72,68,67,71,71,68,68,68,68,72,71,71,73,69,68,72,83,202,247,248,225,87,85,83,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,83,84,84,84,81,77,76,76,76,76,76,76,76,76,76,79,80,76,76,75,75,75,75,75,75,75,75,79,80,77,75,75,75,75,75,75,75,75,76,80,85,203,248,248,226,90,88,86,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,85,86,85,85,85,85,85,85,86,86,85,85,86,86,86,86,87,89,203,248,248,248,228,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,215,213,203,205,213,214,214,204,209,214,203,197,199,199,197,202,212,209,205,214,214,213,205,203,213,215,216,216,228,248,248,249,248,249,248,249,248,249,248,248,249,249,249,249,248,249,248,249,248,249,249,248,248,248,249,249,248,249,248,249,249,248,249,249,249,249,248,248,249,248,247,247,244,231,235,245,247,245,234,239,231,229,242,243,229,228,237,233,245,247,245,235,230,244,247,248,248,249,249,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,245,243,243,243,241,241,240,236,222,225,237,238,229,226,227,235,240,241,234,225,225,228,237,237,225,221,234,243,246,247,248,248,248,248,248,249,249,249,249,249,249,249,249,249,249,249,249,248,228,222,219,210,242,214,228,206,228,249,249,249,249,249,249,249,249,249,249,249,248,245,143,128,127,127,127,126,126,126,123,122,123,124,122,123,122,124,125,125,124,121,122,121,123,123,121,123,125,208,244,248,249,248,248,248,248,248,248,248,248,248,248,249,249,249,249,249,249,247,112,133,154,147,234,159,178,127,191,249,249,249,248,248,248,248,249,249,249,248,248,242,122,105,105,106,105,105,105,105,105,106,105,105,105,105,104,105,104,105,105,104,105,105,104,105,105,105,105,182,240,248,248,248,248,248,248,248,248,248,249,249,249,249,249,249,249,249,248,248,206,190,194,203,248,185,207,191,230,249,249,249,249,249,249,249,249,249,249,249,248,242,124,108,107,107,107,107,107,130,135,135,126,149,140,108,125,135,137,117,138,132,109,107,107,106,107,107,107,180,241,248,248,248,248,248,243,249,248,249,249,249,249,249,249,249,248,248,248,248,248,248,248,248,248,248,248,248,248,248,249,249,249,249,249,249,248,249,249,249,249,242,125,111,109,109,109,109,109,160,188,191,169,185,164,110,138,201,176,174,183,180,116,108,109,108,108,110,110,180,241,248,249,248,248,248,247,243,248,249,249,249,249,249,239,149,146,146,146,146,146,146,145,146,184,218,218,219,219,219,219,219,219,207,249,249,248,249,249,249,248,241,127,113,112,111,111,111,112,164,152,172,166,204,190,119,159,153,177,128,181,179,117,111,112,111,111,112,113,179,240,247,248,248,248,248,248,248,244,244,244,240,249,249,235,139,137,139,182,188,172,168,137,138,204,252,252,252,252,252,252,252,252,219,249,249,249,249,249,249,249,242,129,115,114,114,114,114,114,149,170,157,115,163,115,115,139,174,161,127,193,195,119,114,114,113,114,115,114,173,238,248,249,249,249,249,248,248,248,248,248,249,249,249,235,139,137,138,175,177,154,163,137,138,204,252,252,252,252,252,252,252,252,219,249,249,249,249,249,249,248,241,131,117,117,117,116,115,116,116,117,116,117,116,116,116,116,117,117,117,118,116,116,117,116,116,116,116,116,168,227,246,248,248,248,248,248,249,248,249,249,249,249,249,236,139,138,138,137,137,137,137,138,138,193,238,237,237,237,237,237,237,237,211,249,249,248,249,249,249,248,243,132,118,118,118,117,117,117,117,117,117,117,117,117,116,116,117,117,117,117,117,116,117,117,117,117,117,118,172,221,237,248,248,248,248,248,240,241,240,240,243,240,242,240,225,228,228,228,228,228,228,228,229,229,229,229,229,229,229,229,230,229,238,249,249,248,249,248,249,248,246,216,205,204,202,197,187,184,187,196,186,183,182,183,182,181,185,194,194,184,179,179,181,178,178,180,190,183,202,226,243,248,248,248,248,248,237,243,242,241,243,242,241,242,243,242,243,244,246,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,247,245,245,245,244,239,225,223,230,224,223,223,233,229,225,235,242,242,235,225,228,232,224,222,223,231,223,227,242,247,248,248,248,247,243,245,246,244,244,244,245,245,245,246,244,244,245,247,248,248,248,248,248,249,249,248,248,248,249,248,248,248,248,248,249,248,248,248,248,248,248,248,248,248,247,246,241,232,228,226,231,226,231,243,245,246,246,247,246,245,243,231,227,231,226,228,234,241,247,247,248,248,248,242],"w":[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,1,1,1,1,1,1,0,1,1,1,1,0,1,1,1,1,0,0,0,0,0,1,1,1,0,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,1,1,0,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,1,1,0,1,1,1,0,1,0,0,0,1,1,0,1,0,0,1,1,0,1,1,0,0,0,0,0,0,1,1,1,0,0,0,1,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,1,0,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,1,1,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,1,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,1,0,0,1,0,1,0,0,1,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,1,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,1,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,1,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,1,0,0,0,0,0,0,0,1,0,1,1,1,1,0,0,0,0,0,0,0,1,0,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,1,0,0,0,0,0,0,1,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,1,0,0,1,1,1,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1,0,0,0,0,1,1,0,0,0,1,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,0,0,0,1,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,1,0,0,0,1,1,0,0,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,1,1,1,1,0,1,0,1,1,0,0,0,0,0,1,0,0,1,1,1,0,1,0,0,0,1,0,0,1,0,0,0,0,1,1,0,0,0,0,0,0,0,1,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,1,1,0,0,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,1,0,1,1,1,1,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,1,0,1,1,0,0,0,0,1,0,0,0,1,0,0,1,1,1,1,1,1,1,1,0,0,1,1,1,0,1,1,1,0,1,1,1,0,0,0,0,0,0,1,1,1,0,1,1,0,0,0,0,0,0,1,0,1,1,1,1,1,0,0,0,0,0,0,0,1,1,1,0,1,1,0,0,0,0,0,0,0,1,1,1,0,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,0,0,1,1,1,1,0,0,0,1,1,1,1,0,0,1,1,1,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,1,1,0,1,1,0,0,1,1,0,1,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,1,1,1,1,1,1,1,0,0,1,0,0,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,0,1,0,0,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,0,0,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,0,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,0,1,0,1,1,0,0,0,1,1,1,1,1,1,1,1,1,0,1,0,0,0,0,0,1,1,1,0,0,1,1,0,0,0,0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,1,0,1,0,0,1,0,1,1,1,1,1,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,1,1,0,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,1,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,1,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1,1,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,1,0,0,0,1,1,0,0,0,0,0,0,0,1,1,0,0,1,1,0,0,0,0,0,1,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,1,1,1,1,0,0,0,0,1,0,0,1,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,1,1,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,1,0,1,0,1,1,0,1,0,1,0,0,0,1,0,0,0,0,0,1,1,0,0,0,0,0,1,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,1,0,0,1,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,1,1,0,0,0,0,1,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,1,0,0,1,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,1,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,1,1,0,1,1,1,0,1,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,0,1,1,0,1,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,0,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,1,1,0,1,1,1,1,0,1,1,1,0,0,0,0,0,1,1,0,0,1,1,1,1,0,0,0,0,0,1,1,1,1,1,1,1,1,0,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]};
  function alignFrame(D) {
    const al = alignTo(D, DLG), f = al.f;
    let h = 0; ['o', 'm'].forEach((row) => { for (let i = 0; i < 5; i++) { const r = cardRect(f, row, i); if (r.x >= 0 && r.y >= 0 && r.x + r.w <= D.W && r.y + r.h <= D.H && elemOf(D, r)) h++; } });
    return { f, h, sc: al.sc };
  }
  const cardRect = (f, row, i) => { const [x0, y0, w, p, h] = SA[row]; return { x: f.ox + (x0 + i * p) * f.s, y: f.oy + y0 * f.s, w: w * f.s, h: h * f.s }; };
  function hue(r, g, b) { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return [0, 0, mx / 255]; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return [h, d / mx, mx / 255]; }
  /* 카드 왼쪽 위 속성 아이콘 색 → 가능한 속성 번호(1 작열, 2 풍압, 3 철갑, 4 전격, 5 수냉) */
  function elemOf(D, r) {
    const xa = Math.round(r.x + r.w * 0.02), xb = Math.round(r.x + r.w * 0.22), ya = Math.round(r.y + r.h * 0.02), yb = Math.round(r.y + r.h * 0.17), hs = [];
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { const p = (y * D.W + x) * 4, [h, s, v] = hue(D.d[p], D.d[p + 1], D.d[p + 2]); if (s > 0.45 && v > 0.35) hs.push(h); }
    const tot = (xb - xa) * (yb - ya); if (hs.length < 20 || hs.length > tot * 0.8) return null;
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
    const [x0, y0, x1, y1, inv] = SA[key], w = x1 - x0, h = y1 - y0, sx = f.ox + x0 * f.s, sy = f.oy + y0 * f.s;
    let px;
    if (D.cv) { /* 기준 크기(2000px 화면)로 다시 그려서 읽음: 해상도가 달라도 글자 모양이 견본과 같아지도록 */
      const c = document.createElement('canvas'); c.width = w; c.height = h; const cx = c.getContext('2d'); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
      cx.drawImage(D.cv, sx, sy, w * f.s, h * f.s, 0, 0, w, h); px = cx.getImageData(0, 0, w, h).data;
    }
    const g = new Float32Array(w * h); let mn = 255, mx = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let r, gg, b;
      if (px) { const p = (y * w + x) * 4; r = px[p]; gg = px[p + 1]; b = px[p + 2]; } else { const p = ((Math.round(sy + y * f.s)) * D.W + Math.round(sx + x * f.s)) * 4; r = D.d[p]; gg = D.d[p + 1]; b = D.d[p + 2]; }
      let v = 0.299 * r + 0.587 * gg + 0.114 * b; if (inv) v = 255 - v; g[y * w + x] = v; mn = Math.min(mn, v); mx = Math.max(mx, v);
    }
    const t = (mn + mx) / 2, ink = (x, y) => g[y * w + x] < t, segs = [];
    for (let x = 0, s = -1; x <= w; x++) { let on = false; if (x < w) for (let y = 0; y < h; y++) if (ink(x, y)) { on = true; break; } if (on && s < 0) s = x; if (!on && s >= 0) { if (x - s >= 2) segs.push([s, x]); s = -1; } }
    let txt = '', glyphs = [];
    segs.forEach(([s, e]) => {
      let r0 = -1, r1 = -1; for (let y = 0; y < h; y++) { let any = false; for (let x = s; x < e; x++) if (ink(x, y)) { any = true; break; } if (any) { if (r0 < 0) r0 = y; r1 = y; } }
      if (r0 < 0 || r1 - r0 + 1 < 8) return;
      const gh = r1 - r0 + 1, gw = e - s, v = new Float32Array(DGW * DGH);
      for (let yy = 0; yy < DGH; yy++) { const a = Math.floor(yy * gh / DGH), b = Math.max(a + 1, Math.floor((yy + 1) * gh / DGH)); for (let xx = 0; xx < DGW; xx++) { const c = Math.floor(xx * gw / DGW), d = Math.max(c + 1, Math.floor((xx + 1) * gw / DGW)); let sm = 0, k = 0; for (let y = a; y < b; y++) for (let x = c; x < d; x++) { sm += g[(r0 + y) * w + s + x]; k++; } v[yy * DGW + xx] = sm / k; } }
      let m = 0; v.forEach((x) => { m += x; }); m /= v.length; let sd = 0; v.forEach((x) => { sd += (x - m) ** 2; }); sd = Math.sqrt(sd / v.length) + 1e-6; for (let k = 0; k < v.length; k++) v[k] = (v[k] - m) / sd;
      let best = '?', bd = DIG_T;
      const test = (ch, T) => { let dd = 0; for (let k = 0; k < v.length; k++) dd += (v[k] - T[k]) ** 2; if (dd < bd) { bd = dd; best = ch; } };
      Object.keys(DIG).forEach((ch) => DIG[ch].forEach((T) => test(ch, T))); Object.keys(st.dig).forEach((ch) => st.dig[ch].forEach((T) => test(ch, T)));
      txt += best; glyphs.push(Array.from(v, (x) => Math.round(x * 100) / 100));
    });
    return { txt, glyphs };
  }
  function learnDigits(r, key, val) { /* 전투력 칸을 고치면, 글자 수가 같을 때 각 글자 모양을 기억 */
    const G = saCells[r] && saCells[r]['g' + key]; val = String(val || '').replace(/\D/g, ''); if (!G || G.length !== val.length) return;
    G.forEach((v, i) => { const L = st.dig[val[i]] = (st.dig[val[i]] || []).slice(-2); L.push(v); });
  }
  async function imgData(file) {
    const im = await new Promise((res, rej) => { const x = new Image(); x.onload = () => res(x); x.onerror = rej; x.src = URL.createObjectURL(file); });
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
    return { d: g.getImageData(0, 0, cv.width, cv.height).data, W: cv.width, H: cv.height, cv };
  }
  /* 대전 화면 한 장 → 상대·내 덱, 전투력. found = 속성 아이콘이 잡힌 카드 수(10장 중) */
  function readShotSA(D, sy) {
    const al = alignFrame(D), f = al.f, R = { opp: [], mine: [], cpO: '', cpM: '' }, C = { o: [], m: [] };
    ['o', 'm'].forEach((row) => {
      const used = new Set();
      for (let i = 0; i < 5; i++) {
        const rc = cardRect(f, row, i), es = elemOf(D, rc), cg = cellOf(D, rc); C[row].push(cg);
        const top = matchSA(cg, es).filter((x) => !used.has(x.c))[0]; if (top) used.add(top.c);
        let n = top ? pickVariant(top.c) : null;
        if (n && row === 'm' && sy) { const own = (byCode[top.c] || []).find((x) => sy.pool.includes(x)); if (own) n = own; } /* 내 덱은 연동 정보로 애장품 여부를 정함 */
        (row === 'o' ? R.opp : R.mine).push(n ? n.id : null);
      }
    });
    /* 전투력: 맞춘 위치에서 읽고, ?가 남거나 자릿수가 이상하면 위아래로 조금씩 옮겨 다시 읽음 */
    const num = (key) => { let best = null; [0, -1, 1, -2, 2].some((dy) => { const r = readNum(D, { s: f.s, ox: f.ox, oy: f.oy + dy * 2 * f.s }, key), good = /^\d{6,8}$/.test(r.txt); if (!best || (good && !/^\d{6,8}$/.test(best.txt)) || (r.txt.split('?').length < best.txt.split('?').length && r.txt.length >= 6)) best = r; return good; }); return best; };
    const no = num('cpo'), nm = num('cpm'); R.cpO = no.txt; R.cpM = nm.txt; C.go = no.glyphs; C.gm = nm.glyphs;
    return { R, C, found: al.h };
  }
  const emptyRound = () => ({ opp: [null, null, null, null, null], mine: [null, null, null, null, null], cpO: '', cpM: '' });
  let saTarget = null;
  /* 스크린샷을 라운드에 넣음. start: 첫 장을 넣을 라운드(0~2), 나머지는 다음 라운드로 */
  async function saRead(files, start) {
    const run = ++saRun, box = $('#sa-msg'); saMsg = '스크린샷을 읽는 중…'; if (box) box.textContent = saMsg; await loadPorts(); if (run !== saRun) return;
    if (!st.sa) { st.sa = [emptyRound(), emptyRound(), emptyRound()]; st.saId = Date.now(); }
    const sy = synced(), bad = [], done = [];
    for (let j = 0; j < files.length && start + j < 3; j++) {
      const r = start + j, res = readShotSA(await imgData(files[j]), sy); if (run !== saRun) return;
      if (res.found < 6) { bad.push(r + 1); continue; }
      st.sa[r] = res.R; saCells[r] = res.C; done.push(r + 1);
    }
    save();
    const next = st.sa.findIndex((x) => !x.opp.some(Boolean));
    saMsg = (done.length ? 'ROUND 0' + done.join('·0') + '에 넣었습니다. ' : '') + (bad.length ? 'ROUND 0' + bad.join('·0') + ' 이미지에서 스페셜 아레나 대전 화면을 찾지 못했습니다. ' : '')
      + (next >= 0 ? '다음 붙여넣기(Ctrl+V)는 ROUND 0' + (next + 1) + '에 들어갑니다.' : '틀린 칸은 눌러서 고치면 다음부터 그 모습을 기억합니다. 전투력의 ?도 고쳐 주세요.');
    renderSA();
  }
  /* 붙여넣기 한 장: 고른 라운드 → 빈 라운드 → (3라운드가 다 찼으면) 새 경기로 보고 1라운드부터 */
  function saPasteTarget() {
    if (saTarget != null && typeof saTarget === 'number') { const t = saTarget; saTarget = null; return t; }
    if (!st.sa) return 0;
    const e = st.sa.findIndex((x) => !x.opp.some(Boolean)); if (e >= 0) return e;
    st.sa = [emptyRound(), emptyRound(), emptyRound()]; st.saId = Date.now(); saCells = []; return 0;
  }
  const pOf = (r) => { if (!r || r.opp.filter(Boolean).length < 5 || r.mine.filter(Boolean).length < 5) return null; return E.predict(teamOf(r.mine), teamOf(r.opp), { cpMine: cpNum(r.cpM), cpTheirs: cpNum(r.cpO), record: st.rec[recKey(teamOf(r.mine), teamOf(r.opp))] || null, bias: realBias() }); };
  /* 단일 덱 추천을 스페셜 아레나 라운드에서 열었으면, 다른 두 라운드 내 덱의 니케(캐릭터 기준)는 제외 */
  function saExcluded() {
    const ex = new Set(); if (st.saFrom == null || !st.sa) return ex;
    st.sa.forEach((r, k) => { if (k !== st.saFrom) r.mine.forEach((id) => { const n = get(id); if (n) ex.add(n.bl || n.id); }); });
    return ex;
  }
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
    const pr = (t, k) => { const cm = cpTeam(t); return E.predict(t, theirs[k], { cpMine: cm, cpTheirs: cm ? cpO[k] : 0, record: st.rec[recKey(t, theirs[k])] || null, bias: realBias() }).p; };
    const mine15 = [...new Set(cur.flat().filter(Boolean).map((n) => n.id))].map(get);
    const pool = sy && sy.pool.length >= 15 ? sy.pool : mine15;
    const key = (t) => t.map((n) => n.bl || n.id);
    const C = [0, 1, 2].map((k) => {
      const L = [], seen = new Set(), add = (t) => { const kk = t.map((n) => n.id).sort().join(','); if (seen.has(kk) || !E.chain(t).valid) return; seen.add(kk); L.push({ t, p: pr(t, k), ks: key(t) }); };
      E.recommendTeams(pool, theirs[k], { top: 5, bias: realBias(), recordFor: (t) => st.rec[recKey(t, theirs[k])] || null }).owned.slice(0, 40).forEach((c) => add(c.team));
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
    if (built) setTimeout(renderDef, 0); /* 라운드 덱이 바뀌면 방어 덱 후보(알고 있는 내 니케)도 바뀜 */
    const el = $('#ar-sa'); if (!el) return;
    const head = '<div class="ar-row ar-sp"><h2 class="inline">스페셜 아레나 (3라운드)</h2>' + (st.sa ? '<button class="ghost sm" type="button" data-sa-clear>비우기</button>' : '') + '</div>'
      + '<label class="sa-drop" id="sa-drop" style="display:block;margin-top:10px">ROUND 01·02·03 대전 화면 스크린샷을 한 장씩 Ctrl+V로 붙여넣거나, 3장을 한꺼번에 고르거나 끌어다 놓으세요<input type="file" id="sa-file" accept="image/*" multiple hidden></label><p class="muted" id="sa-msg" style="margin:8px 0 0">' + esc(saMsg) + '</p><div id="sa-watch" class="sa-watch">' + watchHtml() + '</div>' + histHtml();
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
        + '<div class="sa-resrow"><span class="muted">결과</span><button type="button" class="sa-rb' + (r.res === 'w' ? ' on w' : '') + '" data-sa-res="' + k + 'w">이김</button><button type="button" class="sa-rb' + (r.res === 'l' ? ' on l' : '') + '" data-sa-res="' + k + 'l">짐</button><button class="ghost sm" type="button" data-sa-ana="' + k + '">전투 결과 분석</button></div>'
        + (r.ana ? anaHtml(r, k) : '')
        + '<div class="ar-row"><button class="ghost sm" type="button" data-sa-send="' + k + '">이 라운드 자세히 보기</button><button class="ghost sm" type="button" data-sa-target="' + k + '">이 라운드에 다시 붙여넣기</button></div></div>';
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
    f.addEventListener('change', (e) => { const L = [...(e.target.files || [])]; if (L.length) routeShots(L); e.target.value = ''; });
    d.addEventListener('dragover', (e) => { e.preventDefault(); d.classList.add('on'); });
    d.addEventListener('dragleave', () => d.classList.remove('on'));
    d.addEventListener('drop', (e) => { e.preventDefault(); d.classList.remove('on'); const L = [...(e.dataTransfer.files || [])].filter((x) => x.type.startsWith('image/')); if (L.length) routeShots(L.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))); });
    $('#ar-sa').querySelectorAll('[data-sa-cp]').forEach((inp) => inp.addEventListener('change', () => { const k = inp.dataset.saCp, r = +k[0]; learnDigits(r, k[1], inp.value); st.sa[r][k[1] === 'o' ? 'cpO' : 'cpM'] = inp.value.replace(/[^\d?]/g, ''); save(); renderSA(); }));
  }
  document.addEventListener('paste', (e) => {
    const t = document.getElementById('tab-arena'), sh = document.getElementById('ar-shot'), pk = document.getElementById('ar-pick');
    if (!built || !t || !t.classList.contains('on') || (sh && !sh.hidden) || (pk && !pk.hidden)) return;
    const L = [...((e.clipboardData && e.clipboardData.items) || [])].filter((x) => x.kind === 'file' && x.type.startsWith('image/')).map((x) => x.getAsFile()).filter(Boolean);
    if (!L.length) return; e.preventDefault(); logImages(L);
  });


  /* ---------- 실전 기록 · 실전 보정 ----------
     st.hist: { key, t, mine, opp, cpM, cpO, p(보정 전 예측), res: 'w'|'l' }. 같은 key는 덮어씀(라운드 결과를 고쳐도 한 판) */
  function addHist(h) {
    const mine = teamOf(h.mine), opp = teamOf(h.opp);
    h.p = E.predict(mine, opp, { cpMine: h.cpM || 0, cpTheirs: h.cpO || 0 }).p; h.t = h.t || Date.now();
    const old = st.hist.findIndex((x) => x.key === h.key);
    if (old >= 0) { recAdj(st.hist[old], -1); st.hist.splice(old, 1); }
    if (h.res) { st.hist.push(h); recAdj(h, 1); }
    st.hist = st.hist.slice(-300);
  }
  function recAdj(h, d) { const k = recKey(teamOf(h.mine), teamOf(h.opp)), r = st.rec[k] = st.rec[k] || { w: 0, l: 0 }; r[h.res] = Math.max(0, (r[h.res] || 0) + d); r.t = Date.now(); }
  function setResult(k, v) {
    const r = st.sa[k]; r.res = v;
    addHist({ key: 'sa-' + (st.saId || 0) + '-' + k, mine: r.mine.slice(), opp: r.opp.slice(), cpM: cpNum(r.cpM), cpO: cpNum(r.cpO), res: v });
    save();
  }
  /* 실전 기록 전체의 치우침: 예측 평균과 실제 승률의 로짓 차이. 판 수가 적으면 0 쪽으로 줄임(15판이면 절반) */
  function realBias() {
    const H = st.hist.filter((h) => h.res && h.p); if (H.length < 3) return 0;
    const w = H.filter((h) => h.res === 'w').length, n = H.length, mp = H.reduce((a, h) => a + h.p, 0) / n;
    const lg = (q) => Math.log(q / (1 - q)), act = (w + 1) / (n + 2);
    return (lg(act) - lg(Math.max(0.02, Math.min(0.98, mp)))) * n / (n + 15);
  }
  function histHtml() {
    const H = st.hist.filter((h) => h.res); if (!H.length) return '';
    const w = H.filter((h) => h.res === 'w').length, mp = H.reduce((a, h) => a + (h.p || 0), 0) / H.length, b = realBias();
    const hit = H.filter((h) => (h.p >= 0.5) === (h.res === 'w')).length;
    const line = '실전 기록 ' + H.length + '판 ' + w + '승 ' + (H.length - w) + '패 · 예측 평균 ' + Math.round(mp * 100) + '% / 실제 ' + Math.round(w / H.length * 100) + '% · 예측 적중 ' + hit + '/' + H.length
      + (b ? ' · 예측을 ' + (b > 0 ? '올려' : '낮춰') + ' 보정 중(50% 예측 → ' + Math.round(100 / (1 + Math.exp(-b))) + '%)' : (H.length < 3 ? ' · 3판부터 예측을 보정' : ''));
    const rows = H.slice(-12).reverse().map((h) => '<li>' + new Date(h.t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' · ' + (h.res === 'w' ? '이김' : '짐') + ' · 예측 ' + Math.round(h.p * 100) + '% · ' + teamOf(h.mine).map((n) => (n ? esc(n.ko) : '?')).join('/') + ' vs ' + teamOf(h.opp).map((n) => (n ? esc(n.ko) : '?')).join('/') + '</li>').join('');
    return '<details class="sa-hist"><summary>' + esc(line) + '</summary><ul style="margin:6px 0;padding-left:18px">' + rows + '</ul><button class="ghost sm" type="button" data-hist-clear>실전 기록 지우기</button></details>';
  }

  /* ---------- 전투 결과(전투 기록) 화면 읽기 ----------
     2000×1125 기준: 왼쪽 열 = 나, 오른쪽 열 = 상대, 위에서부터 P1~P5(덱 순서와 같음). 초상화가 어두우면(DISCONNECTED) 전투불능.
     숫자 아래 막대 길이가 양쪽 전체 최대값(딜·받은 피해·회복 공통 눈금)에 비례 → 작은 숫자를 읽지 않고 막대 길이로 비율을 씀 */
  const RDLG = {"box":[708,132,1292,898],"cw":70,"ch":92,"t":[95,95,93,93,93,94,94,94,94,96,98,98,98,100,100,100,100,102,104,104,103,104,104,103,101,99,97,96,96,97,103,107,105,102,98,92,86,90,105,106,107,107,107,108,108,108,105,101,101,102,102,103,103,104,104,104,104,105,105,105,107,110,111,111,111,108,108,106,105,102,97,96,95,94,93,94,94,94,96,98,98,98,100,100,100,100,100,99,101,103,103,103,104,102,101,101,100,101,100,101,102,104,106,105,102,96,92,88,91,105,107,107,108,108,107,104,101,101,101,102,103,104,104,103,103,104,104,105,105,108,110,111,110,110,110,111,109,108,108,107,96,96,98,99,95,94,94,96,98,98,98,100,100,100,100,100,99,96,96,100,103,103,102,101,101,101,102,102,102,102,102,99,100,105,104,102,99,97,97,98,105,108,108,107,103,101,101,101,101,103,104,104,104,105,108,106,105,105,108,110,111,110,110,110,121,112,112,122,108,108,97,99,100,100,101,98,97,98,98,98,100,100,100,100,100,97,95,97,97,97,99,101,101,101,101,102,102,102,102,101,99,99,99,100,104,106,105,104,103,99,100,105,106,101,101,101,101,101,103,104,104,104,106,108,108,108,108,109,111,111,110,110,110,111,121,148,147,119,113,112,99,100,100,101,101,101,99,98,98,100,100,100,100,99,96,95,96,97,97,97,97,98,100,101,102,102,102,102,101,99,99,99,99,100,100,104,106,105,101,101,101,101,101,101,101,101,101,103,104,104,104,107,108,108,109,109,109,111,111,110,110,110,111,112,114,156,156,115,115,115,100,100,101,101,101,100,99,95,97,100,100,100,99,97,96,96,97,97,97,97,97,97,100,102,102,102,102,100,99,99,99,99,99,100,100,100,102,100,101,101,101,101,101,101,101,101,103,104,104,105,107,108,108,109,109,109,110,111,111,111,111,112,112,112,136,116,121,133,115,116,96,100,101,101,101,100,98,92,87,94,100,98,95,96,96,97,97,97,97,97,98,100,102,102,102,102,100,99,99,99,99,100,101,101,100,102,104,105,103,102,101,101,101,101,103,103,103,104,105,108,108,108,109,109,109,111,111,111,113,114,113,112,113,114,114,114,114,115,116,117,89,97,101,101,101,100,97,93,86,82,87,95,96,97,97,97,97,97,97,98,101,102,102,102,102,101,99,99,99,99,141,182,168,200,137,126,162,166,209,159,101,101,101,105,107,107,105,106,108,108,108,109,109,110,110,111,111,113,114,114,114,114,114,114,114,115,115,116,117,116,97,97,100,101,100,100,98,96,90,86,83,87,95,97,97,97,97,97,99,101,102,102,102,102,102,102,102,100,99,100,141,135,152,191,142,137,134,172,207,164,103,102,106,107,107,107,107,108,108,108,109,109,109,110,110,112,113,114,114,114,114,114,114,114,115,115,116,117,115,107,101,101,101,101,100,100,100,98,96,92,90,90,93,97,97,97,97,99,102,102,102,102,102,102,102,103,104,105,101,100,110,138,117,120,105,106,107,118,105,121,106,102,106,107,107,107,107,108,107,108,109,110,111,110,111,114,114,114,114,114,114,114,114,114,114,116,117,114,105,104,101,101,101,100,98,98,99,99,98,98,97,98,99,101,99,97,100,101,102,102,102,102,102,102,104,105,105,106,106,103,102,106,106,106,106,106,106,106,106,105,99,98,100,106,107,108,108,108,107,101,106,110,111,112,114,114,114,114,114,114,114,114,113,113,113,114,112,104,103,103,101,101,99,98,96,91,95,100,99,100,102,102,102,103,103,103,101,102,102,102,102,102,102,103,105,106,106,107,107,107,106,106,106,106,106,106,106,106,103,97,97,99,97,95,105,108,108,105,100,99,99,106,112,114,114,114,114,114,114,114,114,113,113,113,113,113,112,105,103,103,100,99,99,98,96,90,86,88,100,103,103,103,103,103,104,104,104,102,102,102,102,102,103,106,107,107,107,107,107,107,106,104,104,106,106,106,106,102,97,97,98,99,97,93,90,99,104,99,99,99,99,100,105,113,114,114,114,114,114,114,113,113,113,113,113,114,114,111,105,105,100,99,99,99,97,93,87,84,86,100,103,103,103,104,104,104,104,103,102,102,102,104,106,106,107,107,107,107,107,107,106,101,96,100,106,106,100,97,97,98,98,99,98,95,91,88,92,98,99,99,100,102,101,101,111,114,114,114,113,113,113,113,113,113,114,114,114,110,103,101,100,99,99,99,99,96,92,89,87,89,100,103,103,104,104,104,103,102,102,102,103,106,106,106,107,107,107,107,107,107,106,102,96,89,95,98,97,96,98,98,98,99,99,98,98,98,95,98,99,100,102,101,101,98,96,107,114,113,113,113,113,113,113,114,114,114,113,108,103,97,99,99,99,99,100,98,98,98,97,97,97,103,104,104,103,103,102,102,102,103,105,106,106,107,107,107,107,107,108,108,107,105,100,94,89,91,96,98,98,98,98,98,100,106,107,106,105,106,106,103,101,102,104,102,97,92,101,112,113,113,113,114,114,114,114,112,111,110,106,102,98,99,99,100,100,102,103,102,102,102,102,103,104,104,102,102,102,102,103,104,104,105,106,107,107,107,107,108,108,108,109,107,104,101,98,96,99,99,98,98,98,101,110,111,111,111,110,110,111,112,106,105,107,105,101,96,94,99,112,113,113,114,114,114,112,111,112,112,109,108,144,144,144,144,144,145,145,146,145,145,145,145,145,145,144,144,144,145,145,145,145,145,143,146,147,147,148,148,148,148,148,148,147,146,146,146,146,146,142,141,143,149,150,150,151,151,151,151,151,151,151,149,147,146,146,144,143,142,146,151,151,152,152,150,150,150,151,152,150,151,218,218,218,220,244,244,245,245,244,245,244,244,245,244,245,244,244,244,244,245,244,244,245,245,245,245,245,244,245,244,244,245,245,244,220,217,241,244,244,244,244,245,245,245,245,245,245,245,245,245,245,244,244,245,245,245,245,245,245,244,245,245,245,245,245,245,226,218,218,218,218,218,218,225,255,255,255,255,255,255,255,255,241,233,245,235,240,242,232,241,235,240,242,242,252,243,255,255,255,255,255,255,255,255,224,216,255,255,255,255,255,255,255,255,255,255,255,251,242,255,255,254,255,255,248,255,255,255,255,255,255,255,255,255,255,255,234,218,218,218,218,218,218,225,254,255,255,255,255,255,255,255,177,179,182,185,176,203,173,200,197,210,178,202,222,216,255,255,255,255,255,255,255,255,224,216,255,254,255,255,255,255,255,255,255,255,252,221,219,214,214,238,229,236,192,242,255,255,255,255,255,255,255,255,255,255,234,218,218,218,218,218,218,224,255,255,255,255,255,255,255,255,214,196,229,219,220,224,207,219,219,242,224,226,225,223,255,255,255,255,255,255,255,255,224,216,255,255,255,255,255,255,255,255,255,255,255,221,248,243,236,240,232,253,220,255,255,255,255,255,255,255,255,255,255,255,234,218,218,218,218,218,218,224,255,239,232,232,232,232,232,232,232,232,232,232,238,255,254,254,255,255,255,255,255,254,254,255,255,255,255,255,255,255,224,216,255,254,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,252,237,222,229,238,235,248,248,248,248,248,248,255,234,218,218,218,219,218,218,224,255,121,39,38,38,38,39,37,37,38,37,40,117,249,249,249,249,249,249,249,249,249,249,249,249,249,249,250,254,254,224,216,255,255,251,249,249,249,249,249,249,249,249,249,249,249,249,249,249,209,84,81,73,101,83,82,81,82,82,82,123,254,234,218,218,218,219,218,218,224,254,98,18,25,52,22,16,15,14,13,17,16,107,239,207,202,195,238,239,239,239,239,239,239,239,239,239,239,244,254,224,216,255,247,240,239,239,239,239,239,239,239,239,226,239,210,212,209,239,188,109,119,79,80,80,55,35,34,34,34,93,254,234,218,218,218,219,218,218,224,254,95,22,24,26,22,23,21,18,11,6,7,97,237,180,163,157,237,238,238,238,238,238,238,238,238,238,238,240,254,224,216,255,242,238,238,238,238,238,238,238,238,238,189,178,177,168,172,238,168,113,106,99,90,113,76,52,35,34,34,93,254,234,218,218,218,219,218,218,224,254,94,19,15,24,31,30,29,24,25,8,5,78,231,229,221,213,231,231,231,230,230,230,230,230,230,230,233,240,254,224,216,254,241,234,230,230,230,230,230,230,230,230,228,228,228,223,229,230,193,133,93,99,93,89,60,63,41,34,34,92,254,233,218,218,218,219,218,218,224,254,97,13,29,40,43,38,42,39,40,31,22,79,229,202,229,217,192,204,203,236,237,237,237,237,237,237,237,240,254,224,216,254,241,238,236,237,237,236,236,237,222,201,203,201,221,200,222,237,206,120,111,71,54,54,45,38,50,29,34,92,254,233,218,218,218,218,218,218,224,254,88,13,79,74,64,90,92,57,64,54,22,79,219,149,220,219,205,217,215,238,238,238,238,238,238,238,238,239,254,224,216,254,241,238,238,238,238,238,238,238,228,214,212,218,226,156,205,239,212,111,84,41,102,57,40,52,58,32,33,93,254,233,218,218,218,218,218,218,224,254,86,16,18,22,18,24,25,25,24,18,24,80,238,237,239,220,235,236,234,237,238,238,238,238,238,238,238,239,254,224,216,254,241,238,238,238,238,238,238,238,234,229,228,224,222,235,236,239,207,111,47,55,132,116,69,82,61,31,32,93,254,233,218,218,218,218,218,218,224,254,85,24,26,31,32,32,28,21,29,14,26,80,226,142,198,173,180,169,153,213,238,238,238,238,238,238,238,239,254,224,216,254,241,238,238,238,238,238,238,238,218,191,194,175,219,178,193,239,203,104,41,64,100,159,147,134,72,34,33,93,254,233,218,218,218,218,218,218,224,254,106,24,11,29,31,30,31,25,27,16,26,80,238,174,221,195,180,178,233,236,238,238,238,238,238,238,238,239,254,224,216,254,241,238,238,238,238,238,238,238,238,237,238,231,226,218,216,239,200,99,47,69,156,172,171,163,93,38,34,93,254,233,218,218,218,218,218,218,223,254,105,44,11,15,26,27,26,13,22,30,21,77,238,220,237,221,239,238,238,238,238,238,238,238,238,238,238,239,253,224,216,254,242,238,238,238,238,238,238,238,233,200,202,197,221,218,223,239,192,68,26,59,124,145,142,106,67,34,29,78,254,233,218,218,218,218,218,218,223,233,91,45,5,5,9,9,5,5,10,12,10,71,233,140,201,216,238,239,238,238,238,238,238,238,238,238,238,239,253,224,216,253,242,238,238,238,238,238,238,238,230,207,207,200,224,162,173,239,166,39,46,33,27,60,55,21,30,25,29,53,195,233,218,218,218,218,218,218,223,191,106,77,64,64,65,66,66,64,63,63,63,107,237,224,237,237,237,237,237,237,237,237,237,236,236,236,237,243,253,224,216,254,245,237,236,236,237,237,237,237,237,237,237,232,223,234,235,237,167,123,200,199,199,201,201,201,201,200,102,58,100,233,218,218,218,218,218,218,223,240,138,194,241,244,225,203,250,252,250,250,250,251,251,251,251,251,251,251,251,251,251,251,251,250,250,250,250,253,253,224,216,254,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,253,253,253,253,253,215,110,201,233,218,218,218,218,218,218,224,253,124,70,68,65,57,33,52,67,68,68,70,134,250,250,250,250,250,250,250,250,250,250,250,250,250,250,251,253,253,224,215,253,253,252,251,250,250,250,250,250,250,250,250,250,250,250,250,250,230,123,120,120,121,121,121,121,121,121,121,150,254,233,218,218,218,218,218,218,223,252,91,15,22,15,22,12,14,7,9,14,17,107,239,226,224,223,228,227,240,219,227,239,239,239,240,240,239,246,252,223,215,253,248,240,238,239,239,239,239,239,239,239,228,213,229,225,229,238,220,38,33,55,139,75,63,62,37,34,34,93,253,232,218,218,218,218,218,218,223,252,87,5,14,15,16,15,16,21,11,7,6,96,229,155,161,165,169,190,223,151,193,238,238,238,238,238,238,239,252,223,216,253,241,238,238,238,238,238,238,238,238,238,194,152,157,150,183,233,220,39,58,173,97,76,78,82,97,37,34,92,253,233,218,218,218,218,218,218,223,251,86,9,10,12,9,6,13,16,17,9,4,80,237,232,224,223,210,225,237,209,224,238,238,238,238,238,238,239,252,223,216,252,241,238,238,238,238,238,238,238,238,238,237,222,236,222,224,236,220,76,195,109,93,92,80,84,100,80,34,92,253,232,218,218,218,218,218,218,223,252,87,14,12,9,8,18,15,18,10,7,6,78,229,222,228,216,201,206,208,228,230,229,229,229,229,229,232,238,252,223,215,252,241,234,230,230,230,230,230,230,225,199,205,194,217,203,219,229,213,224,130,95,102,95,96,90,77,92,37,93,252,232,218,218,218,218,218,218,223,251,87,14,75,65,54,85,84,52,61,51,11,79,219,147,220,213,195,196,191,231,238,238,238,238,238,238,238,239,252,223,215,252,241,238,238,238,238,238,238,238,234,203,204,196,228,156,202,237,232,147,102,111,152,126,121,74,62,56,43,93,251,232,218,218,218,218,218,218,223,252,88,16,29,25,30,27,32,35,25,27,13,80,233,214,232,216,238,238,238,238,238,238,238,238,238,238,238,238,252,223,216,252,241,238,238,238,238,238,238,238,238,237,237,237,228,226,235,238,220,53,84,98,114,127,88,59,57,56,53,93,251,232,218,218,218,218,218,218,223,252,87,16,11,11,20,23,16,21,21,19,12,79,227,155,207,180,183,182,157,217,238,238,238,238,238,238,238,239,252,223,215,252,241,238,238,238,238,238,238,238,210,198,185,183,220,175,205,238,220,45,76,83,138,105,108,71,65,65,52,93,251,232,218,218,218,218,218,218,223,252,87,14,14,22,27,29,28,26,19,18,18,79,235,149,206,197,192,180,215,229,238,238,238,238,238,238,238,238,252,223,215,251,241,238,238,238,238,238,238,238,236,222,222,207,223,211,197,238,218,38,74,85,184,210,196,159,70,69,45,93,251,232,218,218,218,218,218,218,223,252,87,16,14,16,25,25,25,19,18,19,22,77,238,228,238,214,219,219,238,238,238,238,238,238,238,238,238,238,252,223,215,251,241,238,238,238,238,238,238,238,238,238,238,234,226,230,233,239,195,57,57,54,185,193,183,117,42,62,49,87,251,232,218,218,218,218,218,218,223,240,75,22,10,10,11,13,8,9,8,6,12,72,233,139,203,208,239,239,238,238,238,238,238,238,238,238,238,238,252,223,215,252,241,238,238,238,238,238,238,238,238,238,238,233,218,159,169,239,178,60,46,31,49,99,88,46,21,40,40,57,223,232,218,218,218,218,218,218,223,171,46,36,28,28,28,28,27,28,27,28,28,83,238,207,231,239,240,240,239,239,239,239,239,239,239,239,239,239,251,223,215,252,241,238,239,239,239,239,239,239,239,239,239,239,239,227,230,239,161,44,36,36,124,148,149,139,138,142,73,51,97,232,218,218,218,218,218,218,223,210,66,122,220,210,200,198,214,220,218,218,218,224,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,249,251,223,215,252,251,244,243,244,244,244,244,244,244,244,244,244,244,244,244,244,232,212,210,209,231,240,230,238,229,247,173,52,153,232,218,218,218,218,218,218,222,250,151,122,120,97,93,90,108,124,124,125,125,168,251,251,251,251,251,251,251,251,251,251,251,251,251,251,251,251,251,223,215,251,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,222,165,165,153,138,128,126,127,120,167,172,180,250,231,218,218,218,218,218,218,222,250,123,83,33,10,22,23,13,15,15,16,18,107,239,239,239,238,239,239,239,239,239,239,239,239,239,239,240,247,251,223,215,250,248,241,239,239,238,239,239,239,238,239,238,239,239,238,238,239,228,186,167,197,196,169,89,63,54,50,80,107,250,231,218,218,218,218,218,218,222,250,106,36,39,27,24,18,13,14,16,19,16,107,237,146,158,153,237,239,238,238,238,238,238,238,238,238,238,239,251,223,215,250,241,238,238,238,238,238,238,183,162,150,202,228,181,169,168,237,233,232,232,201,232,242,234,216,179,155,146,126,250,231,218,218,218,218,218,218,222,251,90,29,25,30,30,30,26,9,10,12,15,106,238,173,200,189,238,238,238,238,238,238,238,238,238,238,238,238,251,223,215,250,240,238,238,238,238,238,238,202,192,199,221,231,202,196,177,238,228,232,245,253,228,229,245,241,234,219,207,146,250,231,218,218,218,219,218,218,222,251,97,32,30,31,31,31,30,24,4,3,8,104,229,229,228,222,215,218,217,228,228,228,228,228,228,228,231,238,251,223,215,251,240,233,227,228,228,228,228,228,213,201,200,198,218,227,228,229,181,102,101,131,176,193,209,238,239,234,223,149,251,231,218,218,218,219,218,218,222,250,98,27,68,63,57,70,72,51,51,38,3,92,221,160,222,200,181,189,182,238,238,238,238,238,238,238,238,238,250,223,215,250,240,238,237,238,238,238,238,238,185,157,150,156,206,109,185,238,212,128,104,115,114,128,109,104,114,153,184,149,250,231,218,218,218,218,218,218,222,249,98,28,56,51,49,56,55,42,36,28,4,80,230,200,232,228,236,234,236,238,238,238,238,238,238,238,238,238,250,223,215,250,240,227,174,174,174,174,174,174,174,173,173,174,216,181,215,238,201,112,88,111,109,169,153,124,55,45,38,98,250,231,218,218,218,218,218,218,222,250,98,33,31,31,30,30,31,24,18,5,4,80,233,201,224,222,200,209,196,238,238,238,238,238,238,238,238,238,250,223,215,250,240,238,238,238,238,238,238,238,225,201,199,189,220,194,212,238,183,108,142,228,207,178,152,148,106,87,57,98,250,231,218,218,218,218,218,218,222,249,98,32,31,33,22,25,32,29,22,8,12,80,233,169,211,218,199,208,198,238,238,238,238,238,238,238,238,238,250,223,215,249,239,238,238,238,238,238,238,238,227,213,217,205,230,193,191,238,186,96,163,238,238,232,189,115,104,121,74,109,249,231,218,218,218,218,218,218,222,250,95,31,30,26,27,29,25,23,18,13,15,79,238,229,237,214,221,233,236,238,238,238,238,238,238,238,238,238,249,223,215,249,239,238,238,238,238,238,238,238,238,239,239,230,219,233,235,238,185,77,69,195,229,224,217,111,90,92,42,103,249,231,218,218,218,218,218,218,222,249,104,29,18,10,18,18,18,14,12,8,14,76,235,160,216,205,195,165,213,238,238,238,238,238,238,238,238,238,249,223,215,249,239,238,238,238,238,238,238,238,238,238,238,230,211,176,186,238,177,89,55,73,132,134,97,49,63,46,52,75,245,230,218,218,218,218,218,218,222,201,82,77,22,19,22,21,20,20,20,17,17,79,235,174,217,228,231,229,235,238,238,238,238,238,238,238,239,238,250,223,215,249,238,239,238,238,238,238,238,238,238,238,238,238,237,202,208,238,162,50,33,76,79,89,87,89,96,92,59,46,113,230,218,218,218,218,218,218,222,208,70,113,175,176,176,177,177,174,172,172,172,189,239,239,239,239,239,239,239,239,239,239,239,239,239,239,239,244,248,222,215,249,246,240,241,241,241,241,241,241,241,241,241,241,241,241,241,241,214,174,173,232,241,236,236,243,244,244,144,43,128,231,218,218,218,218,218,218,222,249,184,161,168,172,171,171,171,171,171,171,171,194,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,222,215,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,239,218,218,218,218,190,200,218,219,207,180,188,248,231,218,218,218,218,218,218,222,248,113,35,16,16,16,16,16,16,19,16,19,107,241,241,241,241,241,241,242,242,242,242,242,242,242,241,242,247,248,222,215,249,248,243,242,242,242,242,242,242,242,242,242,242,242,242,242,242,222,39,35,35,35,77,131,36,41,140,131,136,248,230,218,218,218,218,218,218,222,248,110,22,15,12,17,20,20,15,19,14,9,83,235,180,198,197,178,206,238,238,238,238,238,238,238,238,238,239,248,222,215,248,240,238,238,238,238,238,238,238,238,238,238,237,161,180,175,236,219,38,34,34,35,97,159,145,147,221,166,100,248,230,218,218,218,218,218,218,222,248,88,10,17,28,28,23,23,24,18,17,5,79,237,192,183,204,190,208,238,238,238,238,238,238,238,238,238,237,248,222,215,248,238,238,238,238,238,238,238,238,238,238,238,237,149,187,175,238,220,38,34,38,148,215,216,212,178,216,82,93,248,230,218,218,218,218,218,218,222,248,89,19,26,28,29,20,14,15,13,17,5,78,228,227,227,228,228,228,228,228,228,228,228,228,228,228,232,237,248,222,215,248,239,233,228,227,227,227,227,227,227,226,226,226,226,227,227,228,214,38,33,125,237,247,241,249,221,247,200,93,248,230,218,218,218,218,218,218,221,247,89,21,52,49,46,52,53,39,46,38,3,80,225,180,225,215,182,189,190,238,238,238,238,238,238,238,238,237,247,222,215,248,239,238,238,238,238,238,238,238,238,205,184,171,209,169,206,237,219,38,46,199,229,243,239,243,244,249,246,112,248,230,218,218,218,218,218,218,221,247,87,22,63,56,55,67,66,48,53,43,3,80,226,180,227,207,217,223,227,238,238,238,238,238,238,238,238,237,247,222,215,248,239,238,238,238,238,238,238,238,238,235,231,233,232,191,220,238,220,39,81,189,217,238,226,230,245,247,246,140,248,230,218,218,218,218,218,218,221,247,86,26,23,25,28,27,16,22,19,15,12,79,238,223,233,227,213,219,223,238,238,238,238,238,238,238,238,237,247,222,215,248,239,238,238,238,238,238,238,238,238,219,212,212,227,218,220,239,220,38,110,146,216,233,223,227,237,247,245,135,248,230,218,218,218,218,218,218,221,247,85,21,22,23,31,32,27,25,16,17,15,80,230,165,208,222,199,201,205,238,238,238,238,238,238,238,238,237,247,222,215,248,239,238,238,238,238,238,238,238,238,210,199,206,228,181,193,239,221,35,133,194,239,218,164,219,231,246,242,107,248,230,218,218,218,218,218,218,221,247,87,13,20,26,30,30,30,16,16,22,18,79,239,217,236,214,207,238,239,238,238,238,238,238,238,238,238,237,247,222,215,248,239,238,238,238,238,238,238,238,238,238,238,237,235,231,232,239,212,51,128,180,199,232,215,220,215,240,207,91,248,230,218,218,218,218,218,218,221,247,86,14,13,11,21,21,20,7,14,14,12,74,236,188,222,211,192,202,207,238,238,238,238,238,238,238,238,237,247,222,215,247,238,238,238,238,238,238,238,238,222,171,172,163,203,175,186,238,193,91,98,119,147,170,154,100,144,177,114,70,247,230,218,218,218,218,218,218,221,201,57,35,16,16,16,17,17,13,15,12,12,78,235,156,214,220,218,217,225,238,238,238,238,238,238,238,238,237,247,221,215,247,237,239,238,238,238,238,238,238,237,216,213,187,210,174,184,238,177,46,60,78,73,85,97,67,87,103,77,77,166,229,218,218,218,218,218,218,221,182,48,59,130,131,129,134,136,133,130,130,130,157,236,236,236,233,236,236,236,236,236,236,236,236,236,236,236,241,246,221,215,247,243,237,237,237,238,238,238,237,238,238,238,238,238,237,238,238,228,236,236,236,237,240,240,240,240,240,147,81,124,229,218,218,218,218,218,218,221,245,151,169,146,147,145,155,150,142,145,148,153,197,246,246,246,246,246,246,246,246,246,246,246,246,246,246,246,246,246,221,215,247,247,247,246,247,247,247,247,247,247,247,247,247,247,247,247,247,243,238,237,237,237,237,238,238,237,237,232,180,237,228,218,218,218,218,218,218,221,246,102,26,18,20,21,28,35,42,43,41,42,94,243,242,242,242,243,242,242,242,242,242,242,242,243,243,243,246,246,221,215,247,246,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,223,72,69,72,67,72,71,69,69,69,69,115,246,229,218,218,218,218,218,218,221,246,85,15,18,20,25,32,36,34,33,39,36,82,239,182,202,187,231,234,199,208,207,238,238,238,237,238,238,239,246,221,215,247,241,239,238,238,238,238,238,238,238,238,238,237,194,195,188,238,221,38,33,49,66,80,49,50,81,78,47,93,247,229,218,218,218,218,218,218,221,246,92,27,30,33,32,33,30,30,34,32,29,80,238,144,173,163,224,214,171,165,186,238,238,238,238,238,238,236,246,221,215,247,238,238,238,238,238,238,238,238,238,238,238,236,172,162,162,239,221,39,72,137,176,181,180,101,114,138,60,100,247,229,218,218,218,218,218,218,221,246,94,30,31,33,32,27,31,30,26,20,15,77,230,217,225,217,228,227,217,218,220,228,228,228,228,228,232,236,246,221,215,247,238,233,228,228,228,228,228,228,228,228,228,227,226,220,216,229,200,67,179,174,225,238,238,186,93,222,150,93,247,229,218,218,218,218,218,218,221,246,94,27,42,42,40,33,34,31,34,29,19,80,228,191,227,214,179,191,195,238,238,238,238,238,238,238,238,236,245,221,215,246,238,238,238,238,238,238,238,238,235,192,190,190,215,189,218,238,184,101,219,202,243,239,220,230,159,171,229,133,246,229,218,218,218,218,218,218,221,245,81,6,71,61,58,85,85,50,57,53,19,80,215,132,218,216,202,206,212,238,238,238,238,238,238,238,238,236,245,221,215,246,238,238,238,238,238,238,238,238,238,218,215,217,221,161,202,238,178,128,227,191,224,225,224,222,172,148,186,141,246,228,218,218,218,218,218,218,220,244,75,8,9,15,18,18,16,20,14,11,14,80,238,229,236,197,206,225,218,233,238,238,238,238,238,238,238,236,244,221,215,246,237,238,238,238,238,238,238,238,231,222,220,217,222,228,230,239,193,130,220,197,220,219,162,169,177,124,158,135,246,228,218,218,218,218,218,218,220,244,77,15,15,15,20,28,31,32,29,16,12,79,223,136,192,178,184,171,158,214,238,238,238,238,238,238,238,236,244,221,215,246,237,238,238,238,238,238,238,238,220,193,198,177,220,177,192,239,196,130,207,143,178,242,241,218,150,94,149,131,246,228,218,218,218,219,218,218,220,244,83,13,17,17,29,31,31,31,18,14,13,79,238,177,223,198,182,181,236,238,238,238,238,238,238,238,238,236,244,221,215,245,237,238,238,238,238,238,238,238,238,238,238,230,224,219,219,239,203,144,158,192,234,238,236,239,62,87,152,137,245,228,218,218,218,219,218,218,220,244,79,9,11,9,20,26,26,22,9,10,13,76,237,210,231,218,238,239,239,238,238,238,238,238,238,238,238,236,244,221,215,245,237,238,238,238,238,238,238,238,238,238,238,233,219,207,212,239,190,112,76,75,173,196,195,113,51,64,134,111,245,228,218,218,218,219,218,218,220,209,60,24,7,7,4,7,7,5,4,10,10,71,233,141,204,219,238,239,238,238,238,238,238,238,238,238,238,236,244,220,214,245,237,238,238,238,238,238,238,238,238,238,238,235,226,175,185,239,167,59,61,26,24,52,62,31,50,42,85,82,188,228,218,218,218,219,218,218,220,167,45,43,78,78,78,78,78,76,75,75,75,116,235,224,235,236,235,235,236,235,235,235,236,235,235,235,234,235,243,220,214,245,238,234,234,235,235,235,235,235,235,235,235,235,235,235,235,236,170,74,108,208,209,212,211,211,212,211,123,114,121,228,218,218,218,218,218,218,220,230,139,189,243,243,243,243,243,242,241,241,241,241,241,241,241,241,241,241,241,241,241,241,241,241,241,241,241,243,243,221,215,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,224,148,213,228,218,218,218,218,218,218,220,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,221,215,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,244,228,218,218,218,219,218,218,216,241,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,241,217,214,238,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,243,222,218,218,218,212,218,218,216,206,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,207,216,217,208,206,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,205,206,213,218,218,213],"w":[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]};
  function alignTo(D, TPL, hint, crop) { /* hint: 이전에 찾은 위치 → 그 주변만 빠르게 확인. crop: 창만 잘라 낸 이미지도 찾음 */
    const W = D.W, H = D.H, W1 = W + 1;
    if (!D.ii) { const ii = new Float64Array(W1 * (H + 1)); for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { const p = (y * W + x) * 4; row += 0.299 * D.d[p] + 0.587 * D.d[p + 1] + 0.114 * D.d[p + 2]; ii[(y + 1) * W1 + x + 1] = ii[y * W1 + x + 1] + row; } } D.ii = ii; }
    const ii = D.ii, [bx0, by0, bx1, by1] = TPL.box, CW = TPL.cw, CH = TPL.ch;
    const score = (s, ox, oy, step) => {
      const X0 = ox + bx0 * s, Y0 = oy + by0 * s, cw = (bx1 - bx0) * s / CW, ch = (by1 - by0) * s / CH;
      if (X0 < -cw || Y0 < -ch || X0 + CW * cw > W + cw || Y0 + CH * ch > H + ch) return -2;
      let n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
      for (let cy = 0; cy < CH; cy += step) {
        const ya = Math.max(0, Math.min(H, Math.round(Y0 + cy * ch))), yb = Math.max(ya + 1, Math.min(H, Math.round(Y0 + (cy + 1) * ch)));
        for (let cx = 0; cx < CW; cx += step) {
          const k = cy * CW + cx; if (!TPL.w[k]) continue;
          const xa = Math.max(0, Math.min(W, Math.round(X0 + cx * cw))), xb = Math.max(xa + 1, Math.min(W, Math.round(X0 + (cx + 1) * cw)));
          if (yb > H || xb > W) continue;
          const v = (ii[yb * W1 + xb] - ii[ya * W1 + xb] - ii[yb * W1 + xa] + ii[ya * W1 + xa]) / ((yb - ya) * (xb - xa)), t = TPL.t[k];
          n++; sa += v; sb += t; saa += v * v; sbb += t * t; sab += v * t;
        }
      }
      if (n < 50) return -2;
      const va = saa - sa * sa / n, vb = sbb - sb * sb / n; return va > 0 && vb > 0 ? (sab - sa * sb / n) / Math.sqrt(va * vb) : -2;
    };
    let best = null;
    const tryF = (s, ox, oy, step) => { const sc = score(s, ox, oy, step); if (!best || sc > best.sc) best = { s, ox, oy, sc }; };
    if (hint) { for (let k = -1; k <= 1; k++) { const s = hint.s * (1 + k * 0.005); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) tryF(s, hint.ox + dx * 2 * s, hint.oy + dy * 2 * s, 2); } return { f: { s: best.s, ox: best.ox, oy: best.oy }, sc: best.sc }; }
    const seeds = [[H / 1125, 1000, 562.5], [W / 2000, 1000, 562.5]];
    if (crop) { const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2; seeds.push([W / (bx1 - bx0), cx, cy], [H / (by1 - by0), cx, cy]); }
    seeds.forEach(([s0, cx, cy]) => { for (let k = 0.86; k <= 1.1401; k += 0.02) { const s = s0 * k, ox0 = W / 2 - cx * s, oy0 = H / 2 - cy * s; for (let dy = -12; dy <= 12; dy++) for (let dx = -10; dx <= 10; dx++) tryF(s, ox0 + dx * 10 * s, oy0 + dy * 10 * s, 2); } });
    const c = best; best = null;
    for (let k = -4; k <= 4; k++) { const s = c.s * (1 + k * 0.005); for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) tryF(s, c.ox + dx * 2 * s, c.oy + dy * 2 * s, 1); }
    return { f: { s: best.s, ox: best.ox, oy: best.oy }, sc: best.sc };
  }
  function readResult(D, al) {
    al = al || alignTo(D, RDLG);
    const f = al.f, X = (x) => f.ox + x * f.s, Y = (y) => f.oy + y * f.s;
    const lum = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= D.W || y >= D.H) return 255; const p = (y * D.W + x) * 4; return 0.299 * D.d[p] + 0.587 * D.d[p + 1] + 0.114 * D.d[p + 2]; };
    const bright = (x0, y0) => { let t = 0, n = 0; for (let y = 0; y < 92; y += 2) for (let x = 0; x < 90; x += 2) { const px = Math.round(X(x0 + x)), py = Math.round(Y(y0 + y)); if (px < 0 || py < 0 || px >= D.W || py >= D.H) continue; const p = (py * D.W + px) * 4; t += Math.max(D.d[p], D.d[p + 1], D.d[p + 2]) / 255; n++; } return n ? t / n : 0; };
    /* 막대: 기준 위치(왼쪽 x=877부터 오른쪽으로 / 오른쪽 x=1120부터 왼쪽으로)에서 어두운 화소가 이어지는 길이(기준 px) */
    const step = 0.5 / Math.max(0.5, f.s);
    const bar = (side, y) => {
      let best = 0;
      for (let dy = -3; dy <= 3; dy++) {
        const yy = Y(y + dy);
        for (let s0 = 0; s0 <= 6; s0++) {
          let n = 0; const dir = side === 'L' ? 1 : -1, x0 = side === 'L' ? 874 + s0 : 1123 - s0;
          for (let x = x0; Math.abs(x - x0) < 120; x += dir * step) { if (lum(X(x), yy) < 170) n += step; else break; }
          if (n > best) best = n;
          if (n) break;
        }
      }
      return Math.round(best * 10) / 10;
    };
    const side = (S, px) => { const o = { dead: [], dealt: [], taken: [], heal: [] }; for (let i = 0; i < 5; i++) { o.dead.push(bright(px, 324 + 110 * i) < 0.2); o.dealt.push(bar(S, 372 + 110 * i)); o.taken.push(bar(S, 395 + 110 * i)); o.heal.push(bar(S, 417 + 110 * i)); } return o; };
    return { sc: al.sc, mine: side('L', 754), opp: side('R', 1157) };
  }
  /* 붙여넣은 화면 종류를 가려서 처리: 대전 화면(덱·전투력)이면 라운드에, 전투 결과 화면이면 분석에 */
  async function routeShots(files) {
    const box = $('#sa-msg'); saMsg = '스크린샷을 읽는 중…'; if (box) box.textContent = saMsg;
    await loadPorts();
    const fs = [];
    for (const file of files) { const D = await imgData(file), ra = alignTo(D, RDLG), da = alignTo(D, DLG); fs.push({ file, D, ra, isRes: ra.sc > da.sc && ra.sc > 0.5 }); }
    const res = fs.filter((x) => x.isRes), deck = fs.filter((x) => !x.isRes);
    if (deck.length) { if (deck.length > 1) { st.sa = null; saCells = []; } await saRead(deck.map((x) => x.file), deck.length > 1 ? 0 : saPasteTarget()); }
    for (const x of res) applyResult(readResult(x.D, x.ra));
  }
  /* 전투 결과 한 장을 라운드에: [전투 결과 분석]으로 고른 라운드 → 아직 분석 안 된 첫 라운드. 돌려주는 값 = 안내 문구(못 붙이면 null) */
  function applyResult(R) {
    let k = saTarget && saTarget.kind === 'res' ? saTarget.k : -1; saTarget = null;
    if (k < 0 && st.sa) k = st.sa.findIndex((r) => r.mine.some(Boolean) && !r.ana);
    if (k < 0) k = 0;
    if (!st.sa || !st.sa[k] || !st.sa[k].mine.some(Boolean)) { saMsg = '전투 결과를 붙일 라운드가 없습니다. 먼저 그 경기의 대전 화면을 넣어 주세요.'; renderSA(); return null; }
    const r = st.sa[k];
    r.ana = analyze(r, R, k);
    if (r.ana.res && r.res !== r.ana.res) setResult(k, r.ana.res);
    saMsg = 'ROUND 0' + (k + 1) + ' 전투 결과를 분석했습니다' + (r.ana.res ? ' (' + (r.ana.res === 'w' ? '이김' : '짐') + ')' : '') + '. 다른 라운드 결과는 그 라운드의 [전투 결과 분석]을 누른 뒤 붙여넣어 주세요.'; save(); renderSA();
    return 'ROUND 0' + (k + 1) + ' 전투 결과' + (r.ana.res ? ': ' + (r.ana.res === 'w' ? '이김' : '짐') : '') + ' — 기록에 넣었습니다.';
  }

  /* ---------- 게임 화면 인식 ----------
     브라우저 화면 공유로 NIKKE 창을 받아 1초마다 작게 줄여 비교. 화면이 바뀌었다가 멈추면(연속 두 번 거의 같음) 그때만 판별:
       대전 화면 → 라운드에 넣고 추천 계산 / 전투 결과 화면 → 그 라운드 승패·분석
     게임에는 아무 입력도 보내지 않음(읽기만). 탭이 뒤로 가도 멈추지 않게 박자는 Worker 타이머, 화면은 ImageCapture로 받음 */
  const WATCH = { on: false, stream: null, cap: null, video: null, worker: null, busy: false, prev: null, changed: true, lastRes: '', log: [], n: 0, hint: {} };
  function watchHtml() {
    return '<div class="ar-row" style="gap:8px;align-items:center">' + (WATCH.on ? '<button class="ghost sm" type="button" data-watch="stop">인식 멈추기</button><button class="ghost sm" type="button" data-watch="now" title="단축키 C (이 창이 앞에 있을 때)">지금 화면 읽기 (C)</button>' + (window.documentPictureInPicture && !(WATCH.pip && !WATCH.pip.closed) ? '<button class="ghost sm" type="button" data-watch="pip">상태 창 다시 열기</button>' : '') + '<span class="ar-dev">인식 중</span>' : '<button class="primary sm" type="button" data-watch="start">게임 화면 인식</button>') + '<label class="ghost sm lg-fb">이미지 불러오기<input type="file" id="lg-file" accept="image/*" multiple hidden></label>'
      + '</div>'
      + (WATCH.log.length ? '<ul class="sa-wlog">' + WATCH.log.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '');
  }
  function watchLog(msg, ping, kind) {
    const tm = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    WATCH.log.unshift(tm + ' · ' + msg); WATCH.log = WATCH.log.slice(0, 6);
    WATCH.pl = [{ t: tm, m: msg, k: kind || 'i' }].concat(WATCH.pl || []).slice(0, 5); pipPaint(true);
    ['#sa-watch', '#lg-watch'].forEach((q) => { const b = $(q); if (b) b.innerHTML = watchHtml(); });
    if (ping && document.hidden && typeof Notification !== 'undefined' && Notification.permission === 'granted') { try { new Notification('DOROSYNC 아레나', { body: msg, tag: 'doro-arena-' + (++WATCH.n) }); } catch (e) { /* 알림 실패는 무시 */ } }
  }
  function frameOfSrc(src, maxW) {
    const sw = src.videoWidth || src.displayWidth || src.width, sh = src.videoHeight || src.displayHeight || src.height; if (!sw || !sh) return null;
    const k = Math.min(1, maxW / sw), cv = document.createElement('canvas'); cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, cv.width, cv.height);
    return { d: g.getImageData(0, 0, cv.width, cv.height).data, W: cv.width, H: cv.height, cv };
  }
  /* 화면 한 장 { img, own(다 쓰면 닫을 것) }:
     ① 트랙에서 직접 받은 마지막 프레임(MediaStreamTrackProcessor, 탭이 뒤로 가도 계속 옴) ② 비디오 요소 ③ grabFrame(화면이 멈춰 있으면 안 끝나므로 1초 제한) */
  async function watchGrab() {
    if (WATCH.frame) return { img: WATCH.frame };
    const v = WATCH.video; if (v && v.videoWidth && v.readyState >= 2) return { img: v };
    if (WATCH.cap) { try { const b = await Promise.race([WATCH.cap.grabFrame(), new Promise((res) => setTimeout(() => res(null), 1000))]); if (b) return { img: b, own: true }; } catch (e) { /* 프레임이 아직 없음 */ } }
    return null;
  }
  async function watchTick() {
    if (!WATCH.on || WATCH.busy) return; WATCH.busy = true; let got = null, src = null;
    try {
      got = await watchGrab(); if (!got) return; src = got.img;
      const th = frameOfSrc(src, 64); if (!th) return;
      const L = new Float32Array(th.W * th.H); for (let i = 0; i < L.length; i++) L[i] = 0.299 * th.d[i * 4] + 0.587 * th.d[i * 4 + 1] + 0.114 * th.d[i * 4 + 2];
      let diff = 999; const P = WATCH.prev; if (P && P.length === L.length) { diff = 0; for (let i = 0; i < L.length; i++) diff += Math.abs(L[i] - P[i]); diff /= L.length; }
      WATCH.prev = L;
      if (diff > 3) { WATCH.changed = true; WATCH.still = 0; return; } /* 아직 움직이는 중 */
      WATCH.still = (WATCH.still || 0) + 1;
      if (!WATCH.changed || WATCH.still < 2) return; WATCH.changed = false; /* 0.5초 멈춰 있으면 판별(전투 기록 창은 1초쯤만 떠 있음) */
      const full = src; if (watchClassify(frameOfSrc(src, 960), () => frameOfSrc(full, 3840)) === 'later') WATCH.changed = true; /* 이름 글자는 원래 해상도로 읽어야 잘 맞음 */
    } catch (e) { watchLog('화면을 읽다 문제가 생겼습니다: ' + (e && e.message || e)); }
    finally { if (got && got.own && src.close) src.close(); WATCH.busy = false; }
  }
  /* Ds = 작게 줄인 화면(종류 판별용), full() = 원래 크기 화면(읽기용, 필요할 때만 만듦) */
  function watchClassify(Ds, full) {
    if (!Ds || Ds.W < 400) return;
    full = full || (() => Ds);
    /* 창 위치 찾기는 무거움(약 0.3초씩): 한 번 찾은 위치(같은 화면 크기)는 기억해 그 주변만 보고, 전체 탐색은 1.2초에 한 번까지.
       미룬 경우 'later'를 돌려주면 같은 화면을 다음 박자에 다시 봄 */
    const H = WATCH.hint, now = Date.now(), fresh = H.W === Ds.W && H.H === Ds.H;
    if (!fresh) { H.W = Ds.W; H.H = Ds.H; H.r = H.d = null; H.t = 0; }
    const look = (TPL, key) => (H[key] ? alignTo(Ds, TPL, H[key]) : { sc: -1 });
    let ra = look(RDLG, 'r'), da = look(DLG, 'd');
    /* 실제 대전·결과 화면은 제 견본과 0.95 이상, 관계없는 화면은 0.5 안팎 → 0.75 기준 */
    if (Math.max(ra.sc, da.sc) < 0.75) {
      if (now - H.t < 1200) return 'later';
      H.t = now;
      if (ra.sc < 0.75) { ra = alignTo(Ds, RDLG); if (ra.sc >= 0.75) H.r = ra.f; }
      if (da.sc < 0.75) { da = alignTo(Ds, DLG); if (da.sc >= 0.75) H.d = da.f; }
    }
    if (ra.sc > da.sc && ra.sc >= 0.75 && !blReal(Ds, ra.f)) ra = { sc: -1 }; /* 윤곽만 비슷한 다른 창 */
    if (ra.sc > da.sc && ra.sc >= 0.75) { /* 실전기록 탭: 전투 기록 창을 기록으로 */
      const F = full(), k = F.W / Ds.W; let al = alignTo(F, RDLG, { s: ra.f.s * k, ox: ra.f.ox * k, oy: ra.f.oy * k });
      if (al.sc < 0.75) al = alignTo(F, RDLG, null, true);
      const sig = blSig(readResult(F, al)); if (sig === WATCH.lastRes) return; WATCH.lastRes = sig;
      blWatch(F, al); return 'res';
    }
    if (ra.sc > da.sc && ra.sc >= 0.75) {
      const F = full(), k = F.W / Ds.W; let al = alignTo(F, RDLG, { s: ra.f.s * k, ox: ra.f.ox * k, oy: ra.f.oy * k }); if (al.sc < 0.75) al = alignTo(F, RDLG, null, true);
      const R = readResult(F, al), sig = JSON.stringify([R.mine.dead, R.opp.dead, R.mine.dealt.map(Math.round), R.opp.dealt.map(Math.round)]);
      if (sig === WATCH.lastRes) return; WATCH.lastRes = sig;
      const m = applyResult(R); watchLog(m || '전투 결과 화면을 봤지만 붙일 라운드가 없습니다(먼저 대전 화면을 열어 주세요).', !!m, m ? 'ok' : 'w'); return 'res';
    }
    if (da.sc < 0.75) return;
    if (st.ltab === 'add') return; /* 대전 화면(상대 덱)은 기록 검색에서만 씀 */
    const res = readShotSA(full(), null); if (res.found < 6) return;
    searchDeck(res.R.opp, true);
    return 'deck';
  }
  /* [지금 화면 읽기]·C 키: 화면이 움직이는 중이든 방금 본 화면이든 지금 화면을 바로 판별 */
  async function watchNow() {
    if (!WATCH.on || WATCH.busy) return; WATCH.busy = true; let got = null;
    try {
      got = await watchGrab(); if (!got) { watchLog('화면을 아직 받지 못했습니다.'); return; }
      const src = got.img; WATCH.hint.t = 0; WATCH.lastRes = '';
      const r = watchClassify(frameOfSrc(src, 960), () => frameOfSrc(src, 3840));
      if (!r) watchLog('지금 화면에서 전투 기록 창이나 대전 화면을 찾지 못했습니다.');
    } catch (e) { watchLog('화면을 읽다 문제가 생겼습니다: ' + (e && e.message || e)); }
    finally { if (got && got.own && got.img.close) got.img.close(); WATCH.busy = false; }
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'c' && e.key !== 'C' && e.key !== 'ㅊ') return;
    if (e.ctrlKey || e.metaKey || e.altKey || !WATCH.on) return;
    const t = document.getElementById('tab-arena'), a = document.activeElement;
    if (!t || !t.classList.contains('on') || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || (a && a.isContentEditable)) return;
    e.preventDefault(); watchNow();
  });
  /* 대전 화면 한 장: 이미 넣은 상대(4명 이상 같음)면 그 라운드의 내 덱만 갱신, 새 상대면 빈 라운드에, 3라운드가 다 찼으면 새 경기로 */
  function watchDeck(res) {
    const R = res.R, same = (a, b) => a.filter((x) => x && b.includes(x)).length >= 4;
    if (R.opp.filter(Boolean).length < 4) return null;
    if (!st.sa) { st.sa = [emptyRound(), emptyRound(), emptyRound()]; st.saId = Date.now(); saCells = []; }
    let k = st.sa.findIndex((r) => r.opp.some(Boolean) && same(r.opp, R.opp)), msg;
    if (k >= 0) {
      const r = st.sa[k];
      if (R.mine.filter(Boolean).length < 4 || same(r.mine, R.mine)) return null; /* 바뀐 것 없음 */
      r.mine = R.mine; if (R.cpM && !/\?/.test(R.cpM)) r.cpM = R.cpM; r.res = r.res || null; saCells[k] = res.C;
      msg = 'ROUND 0' + (k + 1) + ' 내 덱이 바뀐 것을 반영했습니다.';
    } else {
      k = st.sa.findIndex((r) => !r.opp.some(Boolean));
      if (k < 0) { st.sa = [emptyRound(), emptyRound(), emptyRound()]; st.saId = Date.now(); saCells = []; k = 0; }
      st.sa[k] = R; saCells[k] = res.C;
      msg = 'ROUND 0' + (k + 1) + ' 상대 덱을 읽었습니다: ' + teamOf(R.opp).map((n) => (n ? n.ko : '?')).join(' · ');
    }
    saMsg = msg; save(); renderSA();
    if (st.sa.every((r) => r.opp.filter(Boolean).length === 5)) setTimeout(() => { const P = saLast; if (P && P.best) watchLog('상대 3덱을 모두 읽었습니다. 추천 배치로 2승 이상 ' + Math.round(P.best.v * 100) + '%' + (P.nowV != null ? ' (지금 편성 ' + Math.round(P.nowV * 100) + '%)' : ''), true); }, 400);
    return msg;
  }
  async function watchStart() {
    const md = navigator.mediaDevices;
    if (!md || !md.getDisplayMedia) { watchLog('이 브라우저는 화면 공유를 지원하지 않습니다. PC용 Chrome이나 Edge에서 열어 주세요.'); return; }
    const ask = md.getDisplayMedia({ video: { frameRate: 5 }, audio: false, selfBrowserSurface: 'exclude', surfaceSwitching: 'exclude' });
    try { if (typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* 알림 권한은 선택 */ }
    const pipP = pipOpen(true); /* 상태 창: 누른 직후(권한이 살아 있을 때) 같이 엶 */
    let stream; try { stream = await ask; } catch (e) { pipP.then(pipClose); watchLog('화면 공유를 취소했습니다.'); return; }
    await pipP;
    const tr = stream.getVideoTracks()[0]; if (!tr) return;
    WATCH.stream = stream; WATCH.cap = typeof ImageCapture !== 'undefined' ? new ImageCapture(tr) : null;
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = stream; v.play().catch(() => {}); WATCH.video = v;
    if (typeof MediaStreamTrackProcessor !== 'undefined') { /* 마지막 프레임 하나만 들고 있음(이전 것은 바로 닫음) */
      try {
        WATCH.clone = tr.clone(); const rd = new MediaStreamTrackProcessor({ track: WATCH.clone }).readable.getReader(); WATCH.reader = rd;
        (async () => { for (;;) { const { value, done } = await rd.read(); if (done) break; if (WATCH.reader !== rd) { value.close(); break; } const old = WATCH.frame; WATCH.frame = value; if (old) old.close(); } })().catch(() => {});
      } catch (e) { WATCH.reader = null; }
    }
    tr.addEventListener('ended', () => watchStop('화면 공유가 끝나 인식을 멈췄습니다.'));
    await loadPorts();
    WATCH.on = true; WATCH.prev = null; WATCH.changed = true; WATCH.lastRes = '';
    try { WATCH.worker = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},250)'], { type: 'text/javascript' }))); WATCH.worker.onmessage = watchTick; }
    catch (e) { WATCH.worker = { terminate: clearInterval.bind(null, setInterval(watchTick, 250)) }; }
    watchLog('인식을 시작했습니다' + (tr.label ? ': ' + tr.label.slice(0, 40) : '') + '. 이 탭은 닫지 말고 뒤로 두면 됩니다.');
  }
  /* ---------- 상태 창: Chrome·Edge 문서 PIP(항상 위에 떠 있는 작은 창) ----------
     게임 위에서 인식 결과를 바로 보게 함. 창 안의 버튼·C 키로 지금 화면 읽기 */
  const PIP_CSS = 'html,body{margin:0;background:#14171d;color:#e8edf6;font:13px/1.45 "Malgun Gothic","Apple SD Gothic Neo",sans-serif}body{padding:8px 10px;display:flex;flex-direction:column;gap:6px;height:100vh;box-sizing:border-box}'
    + '#h{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;font-size:12px;color:#9aa5b8}#h b{color:#e8edf6}#h b.on{color:#2fe06a}#h .w{color:#ffb02e;font-weight:700}'
    + '#l{list-style:none;margin:0;padding:0;display:grid;gap:3px;overflow:auto;flex:1}#l li{padding:4px 7px;border-radius:6px;background:#1d2129;border-left:3px solid #4a5263;word-break:keep-all}#l li small{color:#9aa5b8;margin-right:6px}'
    + '#l li.ok{border-left-color:#2fe06a}#l li.w{border-left-color:#ffb02e}#l li.new{animation:f 1.6s ease-out}@keyframes f{from{background:#2a3a2e}to{background:#1d2129}}#l li.w.new{animation-name:g}@keyframes g{from{background:#3d3220}to{background:#1d2129}}'
    + '#b{display:flex;gap:6px}#b button{flex:1;border:1px solid #3a4150;background:#1d2129;color:#e8edf6;border-radius:8px;padding:5px 8px;font:inherit;cursor:pointer}#b button:hover{border-color:#ffa31a}#b button:disabled{opacity:.45;cursor:default}';
  function pipClose() { const w = WATCH.pip; WATCH.pip = null; if (w && !w.closed) { try { w.close(); } catch (e) { /* 무시 */ } } }
  async function pipOpen(quiet) {
    const P = window.documentPictureInPicture;
    if (!P) return;
    if (WATCH.pip && !WATCH.pip.closed) { try { WATCH.pip.focus(); } catch (e) { /* 무시 */ } return; }
    let w; try { w = await P.requestWindow({ width: 380, height: 230 }); } catch (e) { if (!quiet) watchLog('상태 창을 열지 못했습니다: ' + (e && e.message || e)); return; }
    WATCH.pip = w; const d = w.document;
    d.title = 'DOROSYNC 인식';
    const st0 = d.createElement('style'); st0.textContent = PIP_CSS; d.head.appendChild(st0);
    d.body.innerHTML = '<div id="h"></div><ul id="l"></ul><div id="b"><button type="button" data-p="now" title="단축키 C">지금 읽기 (C)</button><button type="button" data-p="stop">인식 멈추기</button></div>';
    d.body.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; if (b.dataset.p === 'now') watchNow(); else if (b.dataset.p === 'stop') watchStop(); });
    d.addEventListener('keydown', (e) => { if ((e.key === 'c' || e.key === 'C' || e.key === 'ㅊ') && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); watchNow(); } });
    w.addEventListener('pagehide', () => { if (WATCH.pip === w) { WATCH.pip = null; ['#sa-watch', '#lg-watch'].forEach((q) => { const b = $(q); if (b) b.innerHTML = watchHtml(); }); } });
    pipPaint(false);
  }
  function pipPaint(fresh) {
    const w = WATCH.pip; if (!w || w.closed) return; const d = w.document, h = d.getElementById('h'), l = d.getElementById('l'); if (!h || !l) return;
    const pend = BLQ.filter((q) => !q.err && !q.added && !q.dup).length;
    h.innerHTML = (WATCH.on ? '<b class="on">● 인식 중</b>' : '<b>인식 꺼짐 · DOROSYNC 탭에서 다시 켜 주세요</b>') + (st.ltab === 'add' ? '<span>기록 추가</span>' : '<span>기록 검색</span>')
      + '<span>이번에 기록 <b>' + (WATCH.added || 0) + '</b>판</span>' + (pend ? '<span class="w">확인 필요 ' + pend + '판</span>' : '');
    l.innerHTML = (WATCH.pl || []).map((x, i) => '<li class="' + x.k + (fresh && i === 0 ? ' new' : '') + '"><small>' + esc(x.t) + '</small>' + esc(x.m) + '</li>').join('') || '<li>게임에서 전투 기록 창을 열면 여기에 결과가 나옵니다.</li>';
    d.querySelectorAll('#b button').forEach((b) => { b.disabled = !WATCH.on; });
  }
  function watchStop(msg) {
    WATCH.on = false; pipClose();
    if (WATCH.worker) { WATCH.worker.terminate(); WATCH.worker = null; }
    if (WATCH.stream) WATCH.stream.getTracks().forEach((t) => t.stop());
    if (WATCH.reader) { WATCH.reader.cancel().catch(() => {}); WATCH.reader = null; }
    if (WATCH.clone) { WATCH.clone.stop(); WATCH.clone = null; }
    if (WATCH.frame) { WATCH.frame.close(); WATCH.frame = null; }
    WATCH.stream = WATCH.cap = WATCH.video = null;
    watchLog(typeof msg === 'string' ? msg : '인식을 멈췄습니다.');
  }
  /* 왜 졌는지(이겼는지) + 고친 덱 */
  const DEF = { pick: ['TAUNT', 'DMG_SHARE', 'INVULN'], aoe: ['INVULN', 'DMG_REDUCE', 'SHIELD', 'REVIVE'], dps: ['STUN', 'INVULN', 'DMG_REDUCE'] };
  const DEF_KO = { TAUNT: '도발', DMG_SHARE: '피해 분배', INVULN: '무적', DMG_REDUCE: '받는 피해 감소', SHIELD: '보호막', REVIVE: '부활', STUN: '기절' };
  function analyze(r, R, k) {
    const mine = teamOf(r.mine), opp = teamOf(r.opp), out = [];
    const aliveM = R.mine.dead.filter((d) => !d).length, aliveO = R.opp.dead.filter((d) => !d).length;
    const res = aliveM === 0 ? 'l' : aliveO === 0 ? 'w' : aliveM > aliveO ? 'w' : aliveM < aliveO ? 'l' : null;
    out.push([res !== 'l', '생존: 내 덱 ' + aliveM + '명 · 상대 ' + aliveO + '명' + (res ? ' → ' + (res === 'w' ? '승리' : '패배') : ' → 화면만으로는 승패를 모르겠습니다. 결과 버튼을 눌러 주세요')]);
    const sum = (a) => a.reduce((x, y) => x + y, 0), dM = sum(R.mine.dealt), dO = sum(R.opp.dealt), all = dM + dO || 1;
    const all10 = mine.map((n, i) => ({ n, side: 'm', v: R.mine.dealt[i] })).concat(opp.map((n, i) => ({ n, side: 'o', v: R.opp.dealt[i] })));
    const top = all10.slice().sort((a, b) => b.v - a.v)[0];
    if (top && top.n && top.v > 0) out.push([top.side === 'm', (top.side === 'o' ? '상대 ' : '내 ') + top.n.ko + ' 한 명이 양쪽 전체 딜의 ' + Math.round(top.v / all * 100) + '%를 넣었습니다']);
    out.push([dM >= dO, '딜 합계: 내 덱 ' + Math.round(dM / all * 100) + '% · 상대 ' + Math.round(dO / all * 100) + '%']);
    const tk = R.mine.taken.map((v, i) => ({ v, n: mine[i] })).sort((a, b) => b.v - a.v)[0];
    if (tk && tk.n && tk.v > 0) out.push([true, '가장 많이 맞은 내 니케: ' + tk.n.ko]);
    /* 가장 위협적인 상대 니케의 공격 방식과, 내 덱에 그걸 막을 수단이 있었는지 */
    let threat = null;
    const oTop = opp.map((n, i) => ({ n, v: R.opp.dealt[i] })).sort((a, b) => b.v - a.v)[0];
    if (oTop && oTop.n && oTop.v / (dO || 1) >= 0.4) {
      const t = oTop.n.t || {}; threat = t.NUKE_AOE ? 'aoe' : t.NUKE_PICK ? 'pick' : 'dps';
      const has = mine.filter((n) => n && DEF[threat].some((x) => n.t && n.t[x])).map((n) => n.ko + '(' + DEF[threat].filter((x) => n.t && n.t[x]).map((x) => DEF_KO[x]).join('·') + ')');
      out.push([has.length > 0 && res !== 'l', '상대 ' + oTop.n.ko + '은(는) ' + { aoe: '광역 버스트', pick: '단일·소수 저격 버스트', dps: '지속 딜' }[threat] + ' 위주입니다. ' + (has.length ? '내 덱의 대응 ' + has.join(', ') + '이(가) 있었지만 막지 못했습니다(버스트 순서가 늦었을 가능성).' : '내 덱에 이를 막을 ' + DEF[threat].map((x) => DEF_KO[x]).join('·') + ' 니케가 없었습니다.')]);
    }
    const gm = E.burstGauge(mine, {}, opp, {}), go = E.burstGauge(opp, {}, mine, {});
    out.push([gm.idx <= go.idx, '버스트 수급(추정): 내 덱 ' + gm.label + ' · 상대 ' + go.label + (gm.idx > go.idx ? ' → 상대가 먼저 풀버스트했을 가능성이 큽니다' : gm.idx < go.idx ? ' → 내가 먼저' : ' → 비슷')]);
    const cm = cpNum(r.cpM), co = cpNum(r.cpO); if (cm && co) out.push([cm >= co, '전투력: 내 덱이 상대의 ' + Math.round(cm / co * 100) + '%' + (cm >= co && res === 'l' ? ' (전투력이 높아도 졌으니 조합·버스트 순서 문제일 가능성이 큽니다)' : '')]);
    /* 고친 덱: 이 라운드 상대에게, 다른 두 라운드 니케는 빼고, 위협을 막을 니케·먼저 버스트하는 덱에 가산점 */
    let fix = null, fixWhy = '';
    if (res === 'l' && opp.filter(Boolean).length === 5) {
      const sy = synced(), ex = new Set(); st.sa.forEach((x, j) => { if (j !== k) x.mine.forEach((id) => { const n = get(id); if (n) ex.add(n.bl || n.id); }); });
      const pool = ((sy && sy.pool.length >= 5) ? sy.pool : ALL).filter((n) => !ex.has(n.bl || n.id));
      const rec = (t) => { const kk = recKey(t, opp), base = st.rec[kk] || { w: 0, l: 0 }; return t.map((n) => n && n.id).sort().join(',') === mine.map((n) => n && n.id).sort().join(',') ? { w: base.w, l: Math.max(1, base.l) } : base; };
      const cands = E.recommendTeams(pool, opp, { top: 5, bias: realBias(), recordFor: rec }).owned.slice(0, 60);
      const lost = mine.map((n) => n && n.id).sort().join(',');
      const sc = (c) => { const def = threat ? c.team.filter((n) => DEF[threat].some((x) => n.t && n.t[x])).length : 0, g = E.burstGauge(c.team, {}, opp, {}).idx; return c.pr.p + 0.04 * Math.min(2, def) + (g < go.idx ? 0.05 : g === go.idx ? 0.02 : 0); };
      const best = cands.filter((c) => c.key !== lost).sort((a, b) => sc(b) - sc(a))[0];
      if (best) {
        fix = best.team.map((n) => n.id);
        const same = (a, b) => (a.bl || a.id) === (b.bl || b.id);
        const outN = mine.filter((n) => n && !best.team.some((x) => same(x, n))).map((n) => n.ko), inN = best.team.filter((n) => !mine.some((x) => x && same(x, n))).map((n) => n.ko);
        fixWhy = '예상 승률 ' + Math.round(best.pr.p * 100) + '%' + (outN.length ? ' · 빼기: ' + outN.join(', ') + ' · 넣기: ' + inN.join(', ') : '') + (sy ? '' : ' · BlaBla 연동이 없어 보유 여부는 확인하지 못했습니다');
      }
    }
    return { res, out, bars: R, fix, fixWhy, t: Date.now() };
  }
  function anaHtml(r, k) {
    const a = r.ana, mine = teamOf(r.mine), opp = teamOf(r.opp), mx = Math.max(1, ...a.bars.mine.dealt, ...a.bars.opp.dealt);
    const rows = (L, B, cls) => L.map((n, i) => '<span class="' + (B.dead[i] ? 'sa-dead' : '') + '">' + (n ? esc(n.ko) : '?') + '</span><span class="sa-bar ' + cls + '"><i style="width:' + Math.round(B.dealt[i] / mx * 100) + '%"></i></span><span class="muted">' + (B.dead[i] ? '전투불능' : '생존') + '</span>').join('');
    return '<div class="sa-ana"><h4>전투 결과 분석</h4><div class="muted" style="font-size:12px">딜량 (막대 길이 비교 · 줄 그은 이름은 전투불능)</div><div class="muted" style="font-size:12px">내 덱</div><div class="sa-bars">' + rows(mine, a.bars.mine, '') + '</div><div class="muted" style="font-size:12px">상대</div><div class="sa-bars">' + rows(opp, a.bars.opp, 'o') + '</div>'
      + '<ul class="ar-why">' + a.out.map(([ok, t]) => '<li class="' + (ok ? '' : 'ar-no') + '">' + esc(t) + '</li>').join('') + '</ul>'
      + (a.fix ? '<div><b>고친 덱 제안</b> <span class="muted">' + esc(a.fixWhy) + '</span></div><div class="ar-slots">' + teamOf(a.fix).map((n, i) => slotHtml('rc', n, i, null).replace(/ data-slot="[^"]*"/, '').replace(/<button type="button" class="x"[^>]*>×<\/button>/, '')).join('') + '</div>'
        + (a.applied ? '<p class="muted" style="margin:0">이 라운드 내 덱에 적용했습니다. 다음 경기 결과도 기록해 주세요.</p>' : '<button class="primary" type="button" data-sa-fix="' + k + '">이 덱으로 바꾸기</button>') : '') + '</div>';
  }

  /* ---------- 방어 덱 추천 ----------
     공격하는 쪽은 내 방어 덱을 보고 카운터를 골라 옴 → 메타 공격 덱 중 상위 카운터 3개에 대한 방어 확률을 중심으로 고름.
     스페셜 아레나: 니케가 겹치지 않는 3덱, 공격 측이 2승할 확률이 가장 낮은 조합 */
  let defCache = { key: '', D: null, S: null };
  function defPool() {
    const sy = synced();
    if (sy && sy.pool.length >= 15) return { pool: sy.pool, src: 'sync' };
    const known = new Set(); (st.sa || []).forEach((r) => r.mine.forEach((id) => { if (id) known.add(id); })); st.mine.forEach((id) => { if (id) known.add(id); });
    const L = [...known].map(get).filter(Boolean);
    if (L.length >= 10) return { pool: L, src: 'known' };
    return { pool: ALL, src: 'all' };
  }
  function renderDef() {
    const el = $('#ar-def'); if (!el) return;
    const mode = st.defMode || 'sa';
    const head = '<div class="ar-row ar-sp"><h2 class="inline">방어 덱 추천</h2><div class="ar-seg"><button type="button" data-def-mode="sa" class="' + (mode === 'sa' ? 'on' : '') + '">스페셜 아레나 3덱</button><button type="button" data-def-mode="one" class="' + (mode === 'one' ? 'on' : '') + '">한 덱</button></div></div>'
      + '<div style="height:10px"></div>';
    el.innerHTML = head + '<p class="muted">계산 중…</p>';
    setTimeout(() => {
      const P = defPool(), key = P.src + ':' + P.pool.map((n) => n.id).sort().join(',') + ':' + realBias().toFixed(2);
      if (defCache.key !== key) { const D = E.defenseTeams(P.pool, { exhaustive: P.src === 'known', bias: realBias() }); defCache = { key, D, S: null }; }
      const D = defCache.D, L = P.src === 'all' ? D.all : D.owned;
      const pc = (v) => Math.round(v * 100) + '%', lab = (k) => A.meta.teams[k].label;
      const src = { sync: 'BlaBla 연동 보유 니케 기준', known: '스크린샷에 나온 내 니케 ' + P.pool.length + '명 기준 (BlaBla 연동을 하면 보유 니케 전체에서 찾습니다)', all: '모든 니케 기준 (보유 니케를 모름)' }[P.src];
      const card = (c, title) => '<div class="ar-rc"><div class="ar-rh"><div>' + (title ? '<b>' + title + '</b> ' : '') + '<span class="muted">' + (c.base && A.meta.teams[c.base] ? (c.src === 'meta' ? '메타 덱 "' + esc(lab(c.base)) + '"' : '"' + esc(lab(c.base)) + '" 변형') : '보유 니케 조합') + '</span></div><div class="ar-pct">' + pc(1 - c.ev.counter) + '<small>카운터 상대 방어</small></div></div>'
        + '<div class="ar-slots">' + c.team.map((n, i) => slotHtml('rc', n, i, null).replace(/ data-slot="[^"]*"/, '').replace(/<button type="button" class="x"[^>]*>×<\/button>/, '')).join('') + '</div>'
        + '<ul class="ar-why"><li>메타 평균(채용률 가중) 방어 ' + pc(1 - c.ev.mean) + '</li><li class="' + (c.ev.worst.p >= 0.6 ? 'ar-no' : '') + '">가장 위험한 공격 덱: "' + esc(lab(c.ev.worst.key)) + '" (공격 성공 ' + pc(c.ev.worst.p) + ')</li>'
        + (c.missing.length ? '<li class="ar-no">없는 니케: ' + c.missing.map((n) => esc(n.ko)).join(', ') + '</li>' : '') + '</ul></div>';
      let body = '<p class="muted" style="margin:0 0 10px">' + esc(src) + '</p>';
      if (mode === 'sa') {
        if (!defCache.S) defCache.S = E.defenseSA(L);
        const S = defCache.S;
        body += S ? '<div class="sa-sum" style="margin:0 0 12px"><div><small>상대가 2승할 확률(각 덱의 카운터 기준)</small><b>' + pc(S.v) + '</b><small>방어 성공 ' + pc(1 - S.v) + '</small></div></div><div class="sa-rounds" style="margin-top:0">' + S.teams.map((c, i) => '<div>' + card(c, '방어 ' + (i + 1)) + '</div>').join('') + '</div>'
          + '<p class="muted" style="margin:8px 0 0">3판 2선승이라, 한 덱을 버리더라도 두 덱을 확실히 단단하게 만드는 배치가 나올 수 있습니다.</p>'
          : '<p class="muted">니케가 겹치지 않는 방어 3덱을 만들 수 없습니다(버스트 Ⅰ·Ⅱ·Ⅲ를 갖춘 15명이 필요).</p>';
      } else {
        const picked = []; L.forEach((c) => { if (picked.length >= 5) return; const ids = c.key.split(','); if (picked.some((q) => ids.filter((x) => q.key.split(',').includes(x)).length >= 4)) return; picked.push(c); });
        body += picked.map((c, i) => card(c, i === 0 ? '추천' : '')).join('') || '<p class="muted">만들 수 있는 방어 덱이 없습니다.</p>';
      }
      el.innerHTML = head + body;
    }, 30);
  }

  /* ---------- 전투 시뮬레이터 (js/arena-sim.js) ----------
     위 "상대 방어 덱"과 "내 공격 덱"으로 실제 전투를 프레임 단위로 돌림: 한 판(배틀 로그·전투 기록) 또는 여러 판(승률) */
  const EVK = { b1: 'Ⅰ 버스트', b2: 'Ⅱ 버스트', b3: 'Ⅲ 버스트', b0: '버스트', fb: '풀버스트 시작', inv: '무적', undy: '불굴', stun: '기절', revive: '부활', dispel: '버프 해제', dead: '전투불능' };
  function renderSim(html) {
    const el = $('#ar-sim'); if (!el) return;
    const mine = teamOf(st.mine), opp = teamOf(st.opp), ok = mine.filter(Boolean).length === 5 && opp.filter(Boolean).length === 5, dur = st.simDur || 90;
    el.innerHTML = '<div class="ar-row ar-sp"><h2 class="inline">전투 시뮬레이터</h2><div class="ar-seg"><button type="button" data-sim-dur="90" class="' + (dur === 90 ? 'on' : '') + '">챔피언 1분 30초</button><button type="button" data-sim-dur="300" class="' + (dur === 300 ? 'on' : '') + '">스페셜·루키 5분</button></div></div>'
      + '<div style="height:10px"></div>'
      + (ok ? '<div class="ar-row"><button class="primary" type="button" data-sim="one">한 판 보기</button><button class="ghost sm" type="button" data-sim="many">100판 돌리기</button></div>' : '<p class="muted">위 상대 덱과 내 덱 5명씩을 채우면 돌릴 수 있습니다. 스페셜 아레나 라운드는 [이 라운드 자세히 보기]로 넘겨 주세요.</p>')
      + '<div id="sim-out">' + (html || '') + '</div>';
  }
  function simOpts(extra) {
    const sy = synced(), mine = teamOf(st.mine), cpA = teamCP(mine, sy), cpB = +st.cpT || 0;
    return Object.assign({ duration: st.simDur || 90, cpA: cpA && cpB ? cpA : 0, cpB: cpA && cpB ? cpB : 0 }, extra || {});
  }
  function runSim(kind) {
    const Sim = window.NikkeSim, mine = teamOf(st.mine), opp = teamOf(st.opp); if (!Sim) return;
    const nm = (id) => { const n = get(id); return n ? n.ko : '?'; };
    if (kind === 'many') {
      const t0 = performance.now(), r = Sim.series(mine, opp, simOpts({ n: 100, both: false })), ms = Math.round(performance.now() - t0);
      renderSim('<div class="sa-sum"><div><small>공격 100판 (크리티컬·무작위 대상만 다름)</small><b>' + Math.round(r.attack * 100) + '승</b><small>' + ms + 'ms</small></div></div>'
        + '<p class="muted" style="margin:8px 0 0">시뮬레이터는 크리티컬 말고는 거의 같은 흐름으로 흘러가서, 결과가 0이나 100 쪽으로 쏠리기 쉽습니다.</p>');
      return;
    }
    st.simSeed = (st.simSeed || 0) + 1; save();
    const r = Sim.simulate(mine, opp, simOpts({ seed: st.simSeed }));
    const evs = r.log.filter((e) => EVK[e.e]).map((e) => '<div class="sim-ev' + (e.side === 'B' ? ' o' : '') + '"><b>' + e.t.toFixed(1) + '초</b><span>' + (e.who ? (e.side === 'B' ? '상대 ' : '내 ') + esc(nm(e.who)) + ' · ' : (e.side === 'B' ? '상대 ' : '내 덱 ')) + EVK[e.e] + (e.tg && e.e !== 'dead' ? ' → ' + esc(nm(e.tg)) : '') + (e.e === 'dead' && e.tg ? ' (처치: ' + (e.side === 'B' ? '내 ' : '상대 ') + esc(nm(e.tg)) + ')' : '') + '</span></div>').join('');
    const side = (L, label, cls) => { const mx = Math.max(1, ...r.A.concat(r.B).map((x) => x.dealt)); return '<div><div class="muted" style="font-size:12px">' + label + '</div><div class="sa-bars">' + L.map((x) => '<span class="' + (x.dead ? 'sa-dead' : '') + '">' + esc(nm(x.id)) + '</span><span class="sa-bar ' + cls + '"><i style="width:' + Math.round(x.dealt / mx * 100) + '%"></i></span><span class="muted">' + (x.dead ? '전투불능' : '체력 ' + Math.round(x.hp * 100) + '%') + '</span>').join('') + '</div></div>'; };
    renderSim('<div class="sa-sum"><div><small>결과 (' + st.simSeed + '번째 판)</small><b class="' + (r.winner === 'A' ? 'up' : '') + '">' + (r.winner === 'A' ? '승리' : '패배') + '</b><small>' + r.time.toFixed(1) + '초' + (r.timeout ? ' · 시간 종료(방어 측 승리로 처리)' : '') + '</small></div></div>'
      + '<div class="sim-cols" style="margin-top:10px"><div><b>배틀 로그</b><div class="sim-log">' + (evs || '<p class="muted">기록할 사건이 없습니다.</p>') + '</div></div><div><b>전투 기록</b> <span class="muted">딜량 막대</span>' + side(r.A, '내 덱', '') + side(r.B, '상대', 'o') + '</div></div>');
  }

  /* ---------- 실전기록: 내 PvP 대전 기록 검색 ----------
     기록 { w: 이긴 덱, l: 진 덱, m: 메모, t, s(처음 넣은 기록) } — 덱은 니케 id 목록, 데이터에 없는 니케는 '?이름'.
     검색: 순서 상관없이 검색한 니케가 몇 기 빠졌는지로 같은 조합 → 1기 다름 → 2기 다름.
     저장: localStorage(dorosync-…)라 계정 로그인 시 다른 기기와 함께 동기화됨 */
  const LOGK = 'dorosync-arena-log-v1';
  const LSIDE = { lq: '검색할 니케', lw: '이긴 덱', ll: '진 덱' };
  /* 기록에 쓰는 별명 → 니케 이름(데이터의 ko). null = 데이터에 없는 니케 */
  const AL = { 아니스: '아니스 : 스타', SR아니스: '아니스', 센티: '센티 +', 프바: '프리바티 +', 리버: '리버렐리오', 베스티: '베스티 : 택티컬 업', 노아: '노아', 트리나: '트리나',
    드레이크빌런: '드레이크 : 그레이트 빌런', 드레이크: '드레이크 +', 클이든: '메이든 : 아이스 로즈', 세이렌: '리틀 머메이드', 목단: '목단 +', 홍련: '홍련 : 신살', 헬름: '헬름 +',
    스화: '스노우 화이트 : 헤비암즈', 자칼: '자칼', 블랑: '블랑', 비스킷: '비스킷', 네온: '네온 : 비전 아이', 루마니: '루마니', 라플: '라플라스 : 얼티밋 히어로', 애라플: '라플라스 +',
    마리안: '마리안 : 퀸', 신데: '신데렐라', 길티: '길티', 노이즈: '노이즈', 미하라: '미하라 : 본딩 체인', 소다: '소다', 나유타: '나유타', 레후: '레드 후드', 로산나: '로산나 +',
    브래디: '브래디 : 산타 슈톨렌', 에이드: '에이드 : 에이전트 바니', 마나: '마나', 라푼젤: '라푼젤', 삼푼젤: '라푼젤 : 생츄어리', 푼젤: '라푼젤 : 생츄어리', 플로라: '플로라 +',
    신: '신데렐라', 센: '센티 +', 푸바: '프리바티 +', 트니라: '트리나' };
  /* 사용자 별명 목록(2026-12-13). 앞에서 이미 정한 별명(홍련·라플·신데 등)은 그대로 둠 */
  Object.entries({ '라피 : 레드 후드': '라피', '엠마 : 택티컬 업': '택엠마', '베스티 : 택티컬 업': '택스티', '은화 : 택티컬 업': '택은화', '네온 : 비전 아이': '네네온', '라플라스 : 얼티밋 히어로': '풍플라스 풍플',
    '드레이크 : 그레이트 빌런': '풍드황 풍드끼', '아니스 : 스파클링 서머': '수니스', '아니스 : 스타': '돌니스', '레드 후드': '레드호동 레듀듀', '스노우 화이트 : 헤비암즈': '각스화 각설 수화 백설',
    '신데렐라': '렐루 선데', '신데렐라 : 크리스탈 웨이브': '수렐루 비데', '도로시 : 세렌디피티': '수로시 수도세', '홍련': '홍북이', '홍련 : 흑영': '흑련 흑북이', '홍련 : 신살': '홍삼 삼북이 갑북이',
    '리버렐리오': '해파리 버렐리 버렐루 버', '에밀리아': '에밀 에미 애미', '앵커 : 이노센트 메이드': '메앵', '솔린 : 프로스트 티켓': '프솔린', '미하라 : 본딩 체인': '마허라', '마리안 : 퀸': '모앵 모앵이 모엥 모엥이',
    '드레이크 +': '드끼 드황', '앨리스': '앨끼 핑그림', '소다 : 트윙클링 바니': '바소다' }).forEach(([ko, L]) => L.split(' ').forEach((k) => { if (!(k in AL)) AL[k] = ko; }));
  const TYPO = new Set(['신', '센', '푸바', '트니라']); /* 줄임·오타: 읽기만 하고 표시에는 안 씀 */
  const byKo = {}; ALL.forEach((n) => { byKo[n.ko] = n; });
  const NICK = {}, NICKS = {}; Object.keys(AL).forEach((k) => { const n = AL[k] && byKo[AL[k]]; if (n && !TYPO.has(k)) { if (!NICK[n.id]) NICK[n.id] = k; (NICKS[n.id] = NICKS[n.id] || []).push(k.toLowerCase()); } });
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function tokOf(w) {
    w = String(w || '').trim(); if (!w) return null;
    if (hasOwn(AL, w)) { const n = AL[w] && byKo[AL[w]]; return n ? n.id : '?' + w; }
    const flat = w.replace(/\s+/g, '').toLowerCase();
    const n = byKo[w] || E.get(w) || ALL.find((x) => x.ko.replace(/\s+/g, '').toLowerCase() === flat || (x.en || '').replace(/\s+/g, '').toLowerCase() === flat);
    if (n) return n.id;
    if (/^[ㄱ-ㅎ]+$/.test(w)) { /* 초성: 별명이나 이름 하나로만 정해질 때 */
      const hit = new Set();
      Object.keys(AL).forEach((k) => { const m = AL[k] && byKo[AL[k]]; if (m && !TYPO.has(k) && cho(k) === w) hit.add(m.id); });
      if (!hit.size) ALL.forEach((x) => { if (cho(x.ko.replace(/[^가-힣]/g, '')) === w) hit.add(x.id); });
      if (hit.size === 1) return [...hit][0];
    }
    return '?' + w;
  }
  const deckOf = (s) => s.replace(/\(.*?\)/g, ' ').trim().split(/\s+/).map(tokOf).filter(Boolean);
  function parseLine(l) {
    if (!l || l.indexOf('>') < 0) return null;
    const i = l.indexOf('>'), w = deckOf(l.slice(0, i)), lo = deckOf(l.slice(i + 1));
    if (!w.length || !lo.length) return null;
    return { w, l: lo, m: (l.match(/\((.*?)\)/g) || []).map((x) => x.slice(1, -1).trim()).filter(Boolean).join(', ') };
  }
  const nameOf = (tok) => { if (tok[0] === '?') return tok.slice(1); const n = E.get(tok); return n ? NICK[tok] || n.ko : tok; };
  const lineOf = (r) => r.w.map(nameOf).join(' ') + '>' + r.l.map(nameOf).join(' ') + (r.m ? ' (' + r.m + ')' : '');

  function logGet() {
    let L = null; try { L = JSON.parse(localStorage.getItem(LOGK) || 'null'); } catch (e) { /* 깨진 저장 */ }
    if (!L || !Array.isArray(L.recs)) { const t0 = Date.UTC(2026, 11, 13); L = { v: 1, recs: SEED.split('\n').map(parseLine).filter(Boolean).map((r, i) => Object.assign(r, { t: t0 + i, s: 1 })) }; logSave(L); }
    return L;
  }
  function logSave(L) { L.recs.forEach((r) => { delete r.h; }); try { localStorage.setItem(LOGK, JSON.stringify(L)); } catch (e) { /* 저장 불가 */ } }


  /* 비교용: 애장품 있는 버전과 없는 버전은 같은 니케로(초상화 코드가 같음) */
  const canon = (tok) => { if (tok[0] === '?') { const t = tokOf(tok.slice(1)); if (t[0] === '?') return tok; tok = t; } /* 글자로 저장된 이름도 나중에 별명이 생기면 같은 니케로 */ const n = E.get(tok); return n && n.bl ? 'c' + n.bl : tok; };
  const inDeck = (deck, x) => deck.some((t) => canon(t) === canon(x));
  function logSearch(Q) {
    const out = [[], [], []];
    logGet().recs.forEach((r) => {
      const dw = Q.filter((x) => !inDeck(r.w, x)).length, dl = Q.filter((x) => !inDeck(r.l, x)).length;
      if (dw === dl && dw <= 2) { out[dw].push({ r, me: r.w, op: r.l, res: 'm' }); return; } /* 양쪽 다 비슷하면(미러) 한 줄로 */
      if (dw <= 2) out[dw].push({ r, me: r.w, op: r.l, res: 'w' });
      if (dl <= 2) out[dl].push({ r, me: r.l, op: r.w, res: 'l' });
    });
    out.forEach((L) => L.sort((a, b) => b.r.t - a.r.t));
    return out;
  }
  /* 니케 한 기: 니슬렁 탭 카드(포커레이드 카드) 모양. 그쪽 자료가 없으면 간단한 초상화 카드 */
  let dexMap = null;
  function pkRaw(n, label) {
    if (!n || !window.doroRaid || !window.doroRaidData) return '';
    if (!dexMap) { const m = {}; try { (window.doroRaidData().list || []).forEach((x) => { if (x.code) m[String(x.code)] = x; }); } catch (e) { /* 아직 준비 전 */ } if (Object.keys(m).length) dexMap = m; else return ''; }
    const x = dexMap[String(n.bl)]; if (!x) return '';
    try { return window.doroRaid.card(Object.assign({}, x, { cnt: 0, t: '', n: label || x.n })); } catch (e) { return ''; }
  }
  function pkCard(tok, cls) {
    const n = tok && tok[0] !== '?' ? E.get(tok) : null, nm = nameOf(tok), raw = pkRaw(n);
    return '<span class="ar-pk ' + (cls || '') + '" title="' + esc(n ? n.ko : nm) + '">' + (raw || '<span class="ar-pkf" style="--ec:' + (n ? ELC[n.e] || '#888' : '#888') + '">' + (n && img(n) ? '<img alt="" loading="lazy" src="' + esc(img(n)) + '" onerror="this.remove()">' : '') + '</span>') + '<em>' + esc(nm) + '</em></span>';
  }
  const chip = (tok, hl) => { const n = tok[0] === '?' ? null : E.get(tok); return '<span class="lg-c' + (hl ? ' df' : '') + (n ? '' : ' uk') + '" style="--ec:' + (n ? ELC[n.e] || '#888' : '#888') + '" title="' + esc(n ? n.ko : '니케 데이터에 없는 이름') + '">' + esc(nameOf(tok)) + '</span>'; };
  const teamHtml = (toks, cls, Q) => '<span class="lg-tm ' + cls + '" role="button" tabindex="0" data-lq-set="' + esc(toks.join(',')) + '" title="이 조합으로 검색">' + toks.map((t) => pkCard(t, Q && !inDeck(Q, t) ? 'df' : '')).join('') + '</span>';
  /* 한 판: 왼쪽 = 검색한 쪽. 이긴 덱은 초록, 진 덱은 빨강 배경 */
  function rowHtml(h, Q) {
    const me = Q.map((x) => h.me.find((t) => canon(t) === canon(x))).filter(Boolean).concat(h.me.filter((x) => !inDeck(Q, x))), gone = Q.filter((x) => !inDeck(h.me, x));
    const a = h.res === 'l' ? 'l' : 'w', note = [h.res === 'm' ? '양쪽 다 비슷한 조합' : '', gone.length ? '빠짐: ' + gone.map(nameOf).map(esc).join(', ') : '', esc(h.r.m || '')].filter(Boolean).join(' · ');
    return '<div class="lg-r">' + teamHtml(me, a, Q) + teamHtml(h.op, a === 'w' ? 'l' : 'w', null) + (note ? '<small class="lg-m">' + note + '</small>' : '') + '</div>';
  }

  let logT = 0, logBuilt = false, logSync = false, bulkT = 0, logMsg = { add: '', bulk: '' };
  const E5 = () => [null, null, null, null, null];
  function logState() { /* 검색 덱 5개(1덱 루키 · 3덱 스페셜 · 5덱 챔피언) */
    if (!Array.isArray(st.lqs) || st.lqs.length !== 5) { st.lqs = [E5(), E5(), E5(), E5(), E5()]; st.lqxs = [[], [], [], [], []]; if (Array.isArray(st.lq)) st.lqs[0] = st.lq.slice(0, 5); }
    if (![1, 3, 5].includes(st.lmode)) st.lmode = 1;
    if ((st.hist && st.hist.length) || st.sa || (st.rec && Object.keys(st.rec).length)) { st.hist = []; st.sa = null; st.rec = {}; save(); } /* 예전 카운터 화면이 남긴 전투력·승패 보정 자료는 지움 */
    if (st.ltab !== 'add') st.ltab = 'search';
  }
  const logQuery = (k) => { const seen = new Set(); return st.lqs[k].filter(Boolean).concat(st.lqxs[k] || []).filter((x) => !seen.has(canon(x)) && seen.add(canon(x))); };
  function logQueryTouched(k) { st.lqxs[k] = []; const q = document.querySelector('#tab-arena .lg-q[data-qk="' + k + '"]'); if (q) q.value = ''; }
  /* 화면·이미지에서 읽은 상대 덱 → 검색 덱에. 1덱이면 그 칸을, 3·5덱이면 빈 칸부터(다 차면 처음부터 다시) */
  function searchDeck(toks, ping) {
    const ids = (toks || []).filter((x) => x && x[0] !== '?'), uk = (toks || []).filter((x) => x && x[0] === '?'); if (ids.length + uk.length < 4) return;
    const N = st.lmode, same = (a) => ids.filter((x) => a.some((y) => y && canon(y) === canon(x))).length >= 4;
    for (let k = 0; k < N; k++) if (same(st.lqs[k])) return;
    let k = 0; if (N > 1) { k = st.lqs.slice(0, N).findIndex((a) => !a.some(Boolean)); if (k < 0) { for (let j = 0; j < N; j++) { st.lqs[j] = E5(); logQueryTouched(j); } k = 0; } }
    logQueryTouched(k); st.lqs[k] = [0, 1, 2, 3, 4].map((i) => ids[i] || null); st.lqxs[k] = uk; save(); renderLog();
    if (ping) watchLog('인식 완료 · ' + (N > 1 ? '덱 ' + (k + 1) + ' ' : '') + '검색: ' + ids.concat(uk).map(nameOf).join(' '), true, 'ok');
  }
  /* 이미지: 기록 추가 탭이면 전투 기록 창 → 기록, 기록 검색 탭이면 대전 화면·전투 기록 창의 상대 덱 → 검색 */
  async function logImages(files) {
    if (st.ltab === 'add') return blRead(files);
    blMsg = '이미지를 읽는 중…'; renderLog(); await loadPorts(); let n = 0;
    for (const file of files) {
      let D; try { D = await imgData(file); } catch (e) { continue; }
      const ra = alignTo(D, RDLG, null, true);
      if (ra.sc >= 0.6 && blReal(D, ra.f)) { const q = blProcess(D, '', ra, true); if (!q.err) { searchDeck(q.R); n++; } continue; }
      const res = readShotSA(D, null); if (res.found >= 6) { searchDeck(res.R.opp); n++; }
    }
    blMsg = n ? '' : '덱을 읽지 못했습니다(대전 화면이나 전투 기록 창 이미지를 넣어 주세요).'; renderLog();
  }
  function buildLog() {
    const el = $('#ar-vl'); if (!el || logBuilt) return; logBuilt = true; logState();
    el.innerHTML = '<div class="card" id="lg-main"><div class="ar-row ar-sp"><div class="subtabs" id="lg-tabs" style="margin:0"><button type="button" data-ltab="search">기록 검색</button><button type="button" data-ltab="add">기록 추가</button></div><span class="muted" id="lg-n"></span></div>'
      + '<div class="sa-watch" id="lg-watch"></div><p class="muted" id="lg-blm" style="margin:6px 0 0"></p>'
      + '<div id="lg-ps"><div class="ar-seg" id="lg-mode" style="margin:10px 0"><button type="button" data-lmode="1">1덱 · 루키</button><button type="button" data-lmode="3">3덱 · 스페셜</button><button type="button" data-lmode="5">5덱 · 챔피언</button></div><div id="lg-decks"></div></div>'
      + '<div id="lg-pa"><div class="lg-add" style="margin-top:10px"><div class="lg-tm w" style="display:block"><div class="ar-row ar-sp"><b>이긴 덱</b><button class="ghost sm" type="button" data-lclr="lw">비우기</button></div><div class="ar-slots" id="ar-lw" style="margin-top:6px"></div></div>'
      + '<div class="lg-tm l" style="display:block"><div class="ar-row ar-sp"><b>진 덱</b><button class="ghost sm" type="button" data-lclr="ll">비우기</button></div><div class="ar-slots" id="ar-ll" style="margin-top:6px"></div></div></div>'
      + '<textarea class="ar-in" id="lg-bulk" rows="2" style="margin-top:10px" placeholder="이긴 덱>진 덱 · 한 줄에 한 판 (예: 노이즈 블랑 홍련 자칼 스화>목단 나유타 베스티 네온 트리나)"></textarea>'
      + '<div class="ar-row" style="margin-top:6px"><button class="primary" type="button" data-log-add>기록 추가</button><span class="muted" id="lg-bm"></span></div><div id="lg-blq"></div></div></div>'
      + '<div class="card" id="lg-res" hidden></div>'
      + '<details class="card" id="lg-allw"><summary><b>전체 기록</b> <span class="muted" id="lg-alln"></span></summary><div class="ar-row" style="margin:10px 0"><button class="ghost sm" type="button" data-log-copy>전체를 글로 복사</button><span class="muted" id="lg-cm"></span></div><div id="lg-all"></div></details>';
    el.addEventListener('input', (e) => {
      const t = e.target;
      if (t.classList.contains('lg-q')) { /* 슬롯은 바로, 검색은 타자가 멈추고 1초 뒤(다시 치면 취소). Enter는 바로 */
        const k = +t.dataset.qk, toks = t.value.trim() ? deckOf(t.value) : [], ids = toks.filter((x) => x[0] !== '?');
        st.lqs[k] = [0, 1, 2, 3, 4].map((i) => ids[i] || null); st.lqxs[k] = toks.filter((x) => x[0] === '?'); save(); renderSlots('q' + k);
        clearTimeout(logT); $('#lg-res').style.opacity = '.4'; logT = setTimeout(renderLog, 1000);
      } else if (t.id === 'lg-bulk') { /* 글로 넣는 첫 줄을 이긴 덱·진 덱 칸에 반영(0.25초 쉬면) */
        clearTimeout(bulkT); bulkT = setTimeout(() => {
          const line = t.value.split(/\r?\n/).find((x) => x.trim()) || '', i = line.indexOf('>'), side = (x) => { const ids = deckOf(x).filter((v) => v[0] !== '?'); return [0, 1, 2, 3, 4].map((j) => ids[j] || null); };
          st.lw = side(i < 0 ? line : line.slice(0, i)); st.ll = side(i < 0 ? '' : line.slice(i + 1)); save(); renderSlots('lw'); renderSlots('ll');
        }, 250);
      }
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('lg-q')) { clearTimeout(logT); renderLog(); } });
    el.addEventListener('change', (e) => { if (e.target.id === 'lg-file') { const L = [...(e.target.files || [])]; e.target.value = ''; if (L.length) logImages(L); } });
    $('#lg-allw').addEventListener('toggle', () => renderLog());
    const dz = $('#lg-main');
    dz.addEventListener('dragover', (e) => { e.preventDefault(); });
    dz.addEventListener('drop', (e) => { e.preventDefault(); const L = [...(e.dataTransfer.files || [])].filter((x) => x.type.startsWith('image/')); if (L.length) logImages(L); });
  }
  function renderLog() {
    buildLog(); const el = $('#ar-vl'); if (!el) return; logState();
    const L = logGet(), N = st.lmode, add = st.ltab === 'add';
    el.querySelectorAll('#lg-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.ltab === st.ltab));
    el.querySelectorAll('#lg-mode button').forEach((b) => b.classList.toggle('on', +b.dataset.lmode === N));
    $('#lg-ps').hidden = add; $('#lg-pa').hidden = !add;
    const dk = $('#lg-decks');
    if (+dk.dataset.n !== N) { /* 입력칸은 덱 수가 바뀔 때만 다시 만듦(치는 중에 초점을 잃지 않게) */
      dk.dataset.n = N; dk.className = 'lg-dks n' + N;
      dk.innerHTML = Array.from({ length: N }, (_, k) => '<div class="lg-dk"><div class="ar-row" style="gap:6px;flex-wrap:nowrap">' + (N > 1 ? '<b style="white-space:nowrap">덱 ' + (k + 1) + '</b>' : '') + '<input class="ar-in lg-q" data-qk="' + k + '" type="search" autocomplete="off" placeholder="니케 5기 (예: 노이즈 블랑 홍련 자칼 스화)"><button class="ghost sm" type="button" data-qclr="' + k + '">비우기</button></div><div class="ar-slots" id="ar-q' + k + '" style="margin-top:8px"></div><small class="muted" data-qm="' + k + '"></small></div>').join('');
    }
    for (let k = 0; k < N; k++) { renderSlots('q' + k); const m = dk.querySelector('[data-qm="' + k + '"]'); if (m) m.textContent = (st.lqxs[k] || []).length ? '선택 창에 없는 이름: ' + st.lqxs[k].map((x) => x.slice(1)).join(', ') : ''; }
    if (logSync) { logSync = false; const ta = $('#lg-bulk'); if (ta.value.split(/\r?\n/).filter((x) => x.trim()).length <= 1) ta.value = st.lw.concat(st.ll).some(Boolean) ? st.lw.filter(Boolean).map(nameOf).join(' ') + '>' + st.ll.filter(Boolean).map(nameOf).join(' ') : ''; }
    renderSlots('lw'); renderSlots('ll');
    $('#lg-n').textContent = '기록 ' + L.recs.length + '판';
    let h = '';
    if (!add) for (let k = 0; k < N; k++) {
      const Q = logQuery(k); if (!Q.length) continue;
      const T = logSearch(Q), lab = [Q.length >= 5 ? '같은 조합' : '검색한 니케 모두 포함', '1기 다른 조합', '2기 다른 조합'], cap = N === 1 ? 300 : 12;
      h += '<div class="lg-sec">' + (N > 1 ? '<h2 class="inline">덱 ' + (k + 1) + '</h2>' : '') + T.map((R, j) => {
        if (j >= Q.length) return ''; /* 1기만 검색했는데 '1기 다른 조합'은 전체 기록이 됨 */
        const w = R.filter((x) => x.res === 'w').length, l = R.filter((x) => x.res === 'l').length;
        return '<div class="lg-tier"><h3>' + lab[j] + ' <small>' + (R.length ? R.length + '판 · ' + w + '승 ' + l + '패' : '없음') + '</small></h3>' + R.slice(0, cap).map((x) => rowHtml(x, Q)).join('') + (R.length > cap ? '<small class="lg-m">외 ' + (R.length - cap) + '판 (1덱으로 검색하면 모두 보입니다)</small>' : '') + '</div>';
      }).join('') + '</div>';
    }
    $('#lg-res').innerHTML = h; $('#lg-res').hidden = !h; $('#lg-res').style.opacity = '';
    $('#lg-blm').textContent = blMsg; $('#lg-blq').innerHTML = blHtml(); $('#lg-watch').innerHTML = watchHtml(); pipPaint(false);
    $('#lg-bm').textContent = logMsg.bulk;
    $('#lg-alln').textContent = L.recs.length + '판';
    const all = $('#lg-all');
    all.innerHTML = $('#lg-allw').open ? L.recs.slice().sort((a, b) => b.t - a.t).map((r) => '<div class="lg-r">' + teamHtml(r.w, 'w', null) + teamHtml(r.l, 'l', null)
      + '<small class="lg-m" style="flex:1 1 80px">' + esc(r.m || '') + (r.m && !r.s ? ' · ' : '') + (r.s ? '' : new Date(r.t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })) + '</small><button class="ghost sm lg-x" type="button" data-log-del="' + r.t + '" aria-label="이 기록 지우기">×</button></div>').join('') : '';
  }
  function logClick(t) {
    if (blClick(t)) return true;
    const tb = t.closest('[data-ltab]'); if (tb) { st.ltab = tb.dataset.ltab; save(); renderLog(); return true; }
    const md = t.closest('[data-lmode]'); if (md) { st.lmode = +md.dataset.lmode; save(); renderLog(); return true; }
    const x = t.closest('[data-x]'); if (x && x.dataset.x[0] === 'q') logQueryTouched(+x.dataset.x[1]);
    const set = t.closest('[data-lq-set]'); if (set) { const toks = set.dataset.lqSet.split(','), ids = toks.filter((v) => v[0] !== '?'); logQueryTouched(0); st.lqs[0] = [0, 1, 2, 3, 4].map((i) => ids[i] || null); st.lqxs[0] = toks.filter((v) => v[0] === '?'); st.ltab = 'search'; save(); renderLog(); $('#ar-vl').scrollIntoView({ behavior: 'smooth' }); return true; }
    const qc = t.closest('[data-qclr]'); if (qc) { const k = +qc.dataset.qclr; st.lqs[k] = E5(); logQueryTouched(k); save(); renderLog(); return true; }
    const cl = t.closest('[data-lclr]'); if (cl) { st[cl.dataset.lclr] = E5(); logSync = true; save(); renderLog(); return true; }
    if (t.closest('[data-log-add]')) { /* 글 칸의 줄마다 한 판(칸으로 고른 덱도 글 칸에 들어가 있음) */
      const ta = $('#lg-bulk'), lines = ta.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean), amb = new Set();
      if (!lines.length) { logMsg.bulk = '이긴 덱과 진 덱을 5기씩 넣어 주세요.'; renderLog(); return true; }
      const rs = lines.map((s) => { const r = parseLine(s); if (!r || r.w.length !== 5 || r.l.length !== 5) return null; const a = r.w.concat(r.l).filter((v) => /^\?[ㄱ-ㅎ]+$/.test(v)); a.forEach((v) => amb.add(v.slice(1))); return a.length ? null : r; }), bad = lines.filter((s, i) => !rs[i]); /* 5기씩이 아니거나 정해지지 않는 초성이 있는 줄은 넣지 않음 */
      const ok = rs.filter(Boolean), uk = new Set(), t0 = Date.now(); ok.forEach((r) => r.w.concat(r.l).forEach((v) => { if (v[0] === '?') uk.add(v.slice(1)); }));
      if (ok.length) { const L = logGet(); ok.forEach((r, i) => { r.t = t0 + i; L.recs.push(r); }); logSave(L); }
      ta.value = bad.join('\n'); if (!bad.length) { st.lw = E5(); st.ll = E5(); save(); }
      logMsg.bulk = (ok.length ? ok.length + '판 추가.' : '') + (bad.length ? ' 못 넣은 ' + bad.length + '줄이 남았습니다(이긴 덱 5기>진 덱 5기' + (amb.size ? ', 여러 니케에 맞는 초성: ' + [...amb].join(', ') : '') + ').' : '') + (uk.size ? ' 선택 창에 없는 이름은 글자 그대로 저장: ' + [...uk].join(', ') : '');
      renderLog(); return true;
    }
    const del = t.closest('[data-log-del]'); if (del) {
      const L = logGet(), k = L.recs.findIndex((r) => String(r.t) === del.dataset.logDel); if (k < 0) return true;
      if (!window.confirm('이 기록을 지울까요?\n' + lineOf(L.recs[k]))) return true;
      L.recs.splice(k, 1); logSave(L); renderLog(); return true;
    }
    if (t.closest('[data-log-copy]')) {
      const txt = logGet().recs.slice().sort((a, b) => a.t - b.t).map(lineOf).join('\n'), m = $('#lg-cm');
      const done = (ok) => { if (m) m.textContent = ok ? '복사했습니다.' : '복사하지 못했습니다.'; };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => done(true), () => done(false)); else done(false);
      return true;
    }
    return false;
  }
  /* 처음 넣어 둔 기록(사용자 제공). 왼쪽 덱이 이김 */
  const SEED = `아니스 센티 프바 리버 베스티>노아 트리나 드레이크빌런 클이든 세이렌
목단 노아 홍련 헬름 트리나>센티 아니스 프바 헬름 스화
자칼 블랑 스화 비스킷 네온>목단 홍련 블랑 루마니 자칼
아니스 센티 프바 라플 베스티>아니스 센티 프바 리버 베스티
목단 노아 홍련 헬름 트리나>노아 트리나 루마니 홍련 헬름
블랑 자칼 드레이크빌런 스화 네온>자칼 블랑 스화 비스킷 네온
목단 노아 홍련 헬름 트리나>아니스 센티 프바 라플 베스티
루마니 노아 트리나 홍련 헬름>아니스 센티 프바 리버 베스티
블랑 자칼 드레이크빌런 스화 네온>자칼 블랑 스화 비스킷 네온
루마니 노아 트리나 홍련 헬름>자칼 블랑 스화 비스킷 네온
아니스 센티 프바 리버 베스티>블랑 자칼 드레이크빌런 스화 네온
목단 노아 스화 헬름 트리나>루마니 노아 트리나 홍련 헬름
자칼 블랑 마리안 비스킷 홍련>네온 드레이크빌런 자칼 블랑 스화
센티 프바 라플 베스티 아니스>아니스 센티 프바 리버 베스티
목단 노아 스화 헬름 트리나>루마니 노아 트리나 헬름 홍련
자칼 블랑 마리안 비스킷 홍련>네온 자칼 블랑 마리안 스화
목단 노아 스화 헬름 트리나>루마니 노아 홍련 헬름 스화
자칼 블랑 마리안 비스킷 홍련>네온 자칼 블랑 클이든 트리나
목단 노아 스화 헬름 트리나>루마니 노아 헬름 홍련 스화
자칼 블랑 마리안 비스킷 홍련>네온 클이든 블랑 자칼 트리나
목단 노아 스화 헬름 트리나>목단 노아 스화 홍련 헬름
자칼 블랑 마리안 비스킷 홍련>네온 블랑 마리안 자칼 트리나
목단 노아 스화 헬름 트리나> 노아 목단 홍련 스화 헬름
자칼 블랑 마리안 비스킷 홍련>네온 자칼 블랑 마리안 트리나
목단 노아 스화 헬름 트리나> 노아 트리나 소다 홍련 헬름
자칼 블랑 마리안 비스킷 홍련>목단 블랑 네온 비스킷 드레이크빌런
센티 프바 라플 베스티 아니스>아니스 센티 리버 드레이크 클이든
목단 노아 스화 헬름 트리나> 목단 블랑 홍련 마리안 헬름
자칼 블랑 마리안 비스킷 홍련>노아 자칼 신 길티 스화
목단 노아 스화 헬름 트리나> 목단 노아 드레이크빌런 비스킷 스화
자칼 블랑 마리안 비스킷 홍련>노이즈 네온 블랑 헬름 자칼
목단 노아 스화 헬름 트리나> 목단 노아 스화 비스킷 드레이크빌런
자칼 블랑 마리안 비스킷 홍련>미하라 네온 블랑 헬름 자칼
목단 노아 스화 헬름 트리나> 노아 트리나 소다 홍련 스화
자칼 블랑 마리안 비스킷 홍련>미하라 네온 헬름 블랑 자칼
목단 노아 스화 헬름 트리나> 노아 트리나 소다 홍련 헬름
자칼 블랑 마리안 비스킷 홍련>미하라 네온 스화 블랑 자칼
아니스 센티 리버 드레이크 클이든>센티 프바 라플 베스티 아니스
목단 노아 스화 헬름 트리나> 나유타 헬름 스화 레후 센티
노이즈 홍련 루마니 블랑 자칼>자칼 블랑 마리안 비스킷 홍련
노아 아니스 프바 비스킷 클이든>아니스 센티 리버 드레이크 클이든
소다 센티 라플 헬름 스화>목단 노아 스화 헬름 트리나
노이즈 홍련 루마니 블랑 자칼>자칼 블랑 마리안 비스킷 홍련
아니스 센티 프바 리버 베스티>노아 아니스 프바 비스킷 클이든
자칼 마리안 블랑 비스킷 홍련>노이즈 홍련 루마니 블랑 자칼
소다 센티 라플 헬름 스화>자칼 마리안 블랑 비스킷 홍련
아니스 노아 스화 헬름 클이든>노이즈 홍련 루마니 블랑 자칼
노아 아니스 프바 비스킷 클이든>목단 센티 트리나 베스티 리버
노이즈 루마니 홍련 블랑 자칼>자칼 마리안 블랑 비스킷 홍련
아니스 센티 프바 리버 베스티>노아 아니스 프바 비스킷 라플
센티 소다 라플 헬름 스화>목단 노아 스화 헬름 트리나
아니스 블랑 프바 비스킷 클이든>노이즈 루마니 홍련 블랑 자칼
노아 트리나 아니스 프바 애라플>목단 노아 베스티 헬름 트리나
센티 소다 라플 헬름 스화>자칼 센티 스화 홍련 리버
아니스 블랑 프바 비스킷 클이든>노이즈 루마니 홍련 블랑 자칼
노아 트리나 아니스 프바 애라플>목단 센티 로산나 홍련 리버
센티 소다 라플 헬름 스화>자칼 노아 스화 베스티 헬름
목단 센티 로산나 홍련 스화>노아 트리나 아니스 프바 애라플
센티 소다 라플 헬름 스화>나유타 자칼 세이렌 네온 헬름
노아 아니스 프바 헬름 스화>나유타 자칼 베스티 네온 리버
목단 센티 로산나 홍련 스화>자칼 홍련 신데 블랑 드레이크빌런
아니스 블랑 마리안 비스킷 헬름>루마니 브래디 센티 애라플 트리나
트리나 소다 센티 라플 헬름>목단 센티 헬름 트리나 클이든
노아 SR아니스 아니스 프바 스화>아니스 노아 베스티 스화 리버
자칼 홍련 신데 블랑 드레이크빌런>자칼 블랑 마리안 비스킷 홍련
노아 아니스 프바 헬름 스화>아니스 블랑 스화 비스킷 헬름
자칼 홍련 신데 블랑 드레이크빌런>목단 센티 로산나 홍련 클이든
트리나 소다 센티 라플 헬름>나유타 자칼 베스티 네온 리버
노아 아니스 프바 헬름 스화>아니스 노아 비스킷 네온 센티
자칼 마리안 로산나 블랑 홍련>자칼 홍련 신데 블랑 드레이크빌런
나유타 목단 헬름 스화 트리나>트리나 소다 센티 라플 루마니
노아 아니스 헬름 애라플 스화>목단 노아 로산나 스화 트리나
나유타 아니스 헬름 베스티 센티>에이드 아니스 네온 로산나 마나
자칼 블랑 마리안 비스킷 홍련>자칼 홍련 신데 블랑 센티
아니스 노아 베스티 리버 센티>노아 SR아니스 아니스 프바 스화
자칼 블랑 마리안 비스킷 홍련>자칼 홍련 신데 블랑 드레이크빌런
목단 나유타 스화 헬름 트리나>트리나 소다 센티 라플 헬름
아니스 노아 프바 드레이크빌런 센티>아니스 노아 베스티 리버 센티
자칼 블랑 마리안 비스킷 홍련>블랑 자칼 비스킷 마리안 신데
목단 나유타 홍련 스화 헬름>목단 나유타 스화 헬름 트리나
자칼 블랑 마리안 비스킷 홍련>아니스 노아 프바 드레이크빌런 센
목단 노아 스화 로산나 트리나>블랑 마리안 신데 비스킷 자칼
아니스 센티 프바 헬름 클이든>목단 나유타 홍련 스화 헬름
아니스 센티 프바 헬름 클이든>아니스 노아 신데 스화 트리나
목단 노아 로산나 스화 트리나>목단 블랑 마리안 비스킷 홍련
자칼 센티 프바 헬름 클이든>자칼 블랑 마리안 비스킷 홍련
아니스 블랑 스화 리버 홍련>아니스 센티 프바 헬름 클이든
목단 노아 마리안 비스킷 트리나>목단 노아 로산나 스화 트리나
자칼 센티 프바 헬름 클이든>자칼 블랑 마리안 비스킷 홍련
아니스 블랑 스화 리버 홍련>루마니 노아 홍련 스화 헬름
센티 트리나 프바 베스티 아니스>목단 노아 마리안 비스킷 트리나
자칼 센티 프바 헬름 클이든>에이드 로산나 SR아니스 라플 마나
목단 노아 홍련 스화 헬름>아니스 블랑 스화 리버 홍련
센티 트리나 프바 베스티 아니스>목단 노아 마리안 비스킷 트리나
자칼 센티 프바 헬름 클이든>소다 로산나 SR아니스 라플 마나
아니스 센티 프바 헬름 클이든>아니스 노아 마리안 리버 트리나
목단 블랑 비스킷 홍련 스화>목단 노아 로산나 스화 트리나
자칼 센티 프바 헬름 클이든>자칼 블랑 마리안 비스킷 홍련
센티 트리나 프바 베스티 아니스>아니스 노아 마리안 비스킷 리버
목단 블랑 홍련 트리나 스화>라플 에이드 라푼젤 로산나 삼푼젤
목단 노아 홍련 스화 헬름>자칼 센티 프바 헬름 클이든
아니스 노아 마리안 리버 트리나>루마니 노아 자칼 스화 트리나
목단 블랑 비스킷 홍련 스화>미하라 블랑 노이즈 홍련 로산나
아니스 센티 프바 헬름 클이든>자칼 센티 프바 헬름 클이든
목단 블랑 홍련 트리나 스화>목단 노아 홍련 스화 헬름
아니스 센티 프바 헬름 클이든>라플 미하라 SR아니스 로산나 삼푼젤
자칼 노아 마리안 비스킷 리버>센티 트니라 프바 베스티 아니스
목단 블랑 홍련 트리나 스화>트리나 블랑 목단 홍련 스화
아니스 센티 프바 헬름 베스티>아니스 센티 프바 헬름 클이든
자칼 노아 마리안 비스킷 리버>루마니 노아 자칼 마리안 애라플
목단 블랑 홍련 트리나 스화>트리나 목단 블랑 홍련 스화
아니스 센티 프바 헬름 베스티(차지속도 증가됨)>아니스 센티 프바 헬름 베스티
루마니 노아 자칼 마리안 네온>자칼 노아 마리안 비스킷 리버
목단 블랑 스화 플로라 홍련>아니스 센티 로산나 헬름 클이든
아니스 센티 프바 헬름 베스티>자칼 노아 마리안 리버 트리나
목단 블랑 비스킷 홍련 스화>루마니 노아 자칼 마리안 네온
목단 블랑 스화 플로라 홍련>트리나 센티 로산나 베스티 자칼
아니스 센티 프바 헬름 베스티>아니스 노아 마리안 헬름 클이든
목단 블랑 스화 플로라 홍련>자칼 트리나 프바 베스티 드레이크
아니스 센티 프바 헬름 베스티>아니스 노아 마리안 헬름 스화
목단 블랑 비스킷 홍련 센티>루마니 노아 자칼 마리안 네온
아니스 노아 마리안 헬름 스화>목단 블랑 스화 플로라 홍련
아니스 센티 프바 헬름 베스티>자칼 트리나 프바 베스티 드레이크
아니스 센티 프바 헬름 베스티>아니스 노아 마리안 헬름 스화
자칼 센티 푸바 베스티 드레이크>루마니 자칼 노아 마리안 네온
목단 블랑 비스킷 트리나 홍련>목단 트리나 블랑 스화 홍련
아니스 센티 프바 헬름 베스티>목단 노아 프바 헬름 스화
자칼 센티 마리안 홍련 리버>루마니 자칼 네온 마리안 노아
아니스 블랑 베스티 네온 비스킷>목단 블랑 트리나 스화 홍련
루마니 자칼 노아 마리안 애라플>자칼 센티 마리안 홍련 리버
아니스 블랑 베스티 네온 비스킷>목단 스화 블랑 트리나 홍련
아니스 센티 프바 헬름 베스티>목단 노아 베스티 트리나 클이든
나유타 네온 스화 아니스 헬름>노아 소다 트리나 라플 자칼
자칼 블랑 마리안 비스킷 홍련>목단 블랑 스화 플로라 홍련
아니스 센티 프바 헬름 베스티>아니스 노아 프바 스화 헬름
루마니 자칼 노아 마리안 라플>목단 센티 베스티 트리나 클이든
노이즈 블랑 트리나 홍련 스화>자칼 블랑 마리안 비스킷 홍련
노이즈 블랑 홍련 자칼 스화>목단 나유타 베스티 네온 트리나
아니스 노아 센티 마리안 헬름>아니스 센티 프바 헬름 베스티
자칼 블랑 스화 비스킷 홍련>루마니 노아 트리나 마리안 애라플
목단 블랑 홍련 트리나 스화>노이즈 블랑 트리나 홍련 스화
아니스 센티 프바 헬름 베스티>자칼 센티 프바 베스티 리버
아니스 노아 비스킷 마리안 헬름>루마니 자칼 노아 마리안 애라플
목단 블랑 홍련 트리나 스화>노이즈 블랑 트리나 네온 스화
아니스 노아 비스킷 마리안 헬름>루마니 자칼 노아 홍련 애라플
아니스 노아 비스킷 마리안 헬름>나유타 자칼 센티 네온 베스티
목단 블랑 홍련 트리나 스화>미하라 목단 블랑 홍련 스화
아니스 노아 비스킷 마리안 헬름>루마니 센티 프바 베스티 애라플
아니스 센티 프바 베스티 애라플>나유타 자칼 센티 네온 베스티
목단 블랑 홍련 트리나 스화>미하라 블랑 목단 홍련 스화
아니스 노아 비스킷 마리안 헬름>루마니 노아 비스킷 마리안 헬름`;

  /* ---------- 실전기록: 전투 기록(BATTLE LOG) 스크린샷 → 10기·승패 ----------
     창 위치는 전투 결과 견본(RDLG)으로 맞춤(창만 잘라 낸 이미지도 됨). 좌표는 2000×1125 화면 기준.
     ① 속성 아이콘 색으로 후보를 거르고 ② 이름 글자를 브라우저 글꼴로 그린 이름들과 모양 비교
     ③ 이름이 잘렸거나(긴 이름은 흘러가며 보임) 애매하면 초상화 비교 → 그래도 애매하면 직접 고르게 함.
     전투불능(DISCONNECTED) 5기인 쪽이 진 쪽. 고른 결과로 이름 모양·스킨 초상화를 기억(LOGM, 계정 동기화) */
  const LOGM = 'dorosync-arena-logmem-v1';
  const BLG = { nx: [852, 1018], ny: 12, nw: 126, nh: 21, ix: [744, 1236], iy: 84, iw: 22, ih: 23, px: [754, 1157], pw: 90, ph: 92, row: (i) => 324 + 110 * i };
  /* 게임 화면에서 읽은 이름 모양(받은 스크린샷·영상 2560×1440에서). 브라우저 글꼴보다 훨씬 잘 맞음 → 처음부터 넣어 둠 */
  const BLNM0 = {"목단":[{"w":31,"v":"JVR9goB+fn5+f4F+ajwXJ1BgYmFhYVY4ITdmg2s4GilllpSDeHd3eH+OlYFIGDV3jo2Jh4d3Syc7b5B1PBspZpWHZ1JQUFFee5GDSBg5gpWEcWlpXTwjOnCRe0cnKmeViWlWVFRVYX2Rg0gYOYSNakQ0NC8iHDpwlIpkQylklZSGfn9/foOPlIBHGTmDiVwuGhoZFxo6cJaahGMjUHl/f4mXmo2Bf3pnOxg6hIpfMyEjJSgqQnKWmIFfL0hdYGR4kpiAaGFdUz0mP4SSdllNUFRYT1V3k4ZePFRjaGltfpSZhXBpZ2VdR0d8kop+eXl5d2VfeZF5RCN0g4SEhoyVl4+GhIOCfmJHYnZ3dHFsZVxLUHWQdTwbYHB1dnV1dXV1dXV0cmpRMjhJU1NIOjMsJz9xkHU8GzlTZmlpaWhoaGhoZl5GKxsgOlRXORwWFRg0Y39oNhouWHl+fn5+fn5/g4N0RRwUIklzeUkaEhIVJ0ZXSCkXJkxrcHBwb3Bxd4eThUoYEyRSg4pVIBgXGB8qLykdFBosOzw9PTw9Pkxvj4lOGRMlVIaSaUA5ODg5OjkzJhgSFRcWFhcXFxktXIiJTxoUJVKElYNva2pqa2tpXD8hEhIREREREREUJU92d0YZEiBEbX98d3Z1dXZ2dGZFIw=="}],"비스킷":[{"w":44,"v":"TEYsGx04TEApMF6BdUAWERISExs6XmJDIBMRERETH0FfZmdnaGdePSpHeIqBdkQjJlqCazw0Y4d7QxYREREUIVGGil8rFBERERMjUHmBg4eQl4pULkp+kI2ASSUoYY11QTVjiXxCFRERERYpXpOWbzcXERERFCZIZGlsdIeWiVArSX+SjoRPKy5mkHZCNmOIe0IVERETHTxynJ2DSx8UEhEYOFhqbnF7jZR7QidIfpKQkXBZW36Vd0I2Y4h7QhUSFBszXoqdnZNrOiAVEhtJcYGFipOckWYxI0h+kZKci4CBkph3QjZjiHtCGR8pO1uBj4WDjYdlQy0gHkBkdoKPnZyASyEhSH6RkZZ8bG2Il3dCNmOIe0IiPFVsgIl2WFVshYVxWkInLkdddIuXiGAyFyBIf5KPil9CRXOTd0I2Y4d7QytdgI2Ib0kuKz5kg4yEaDYyU3CEkYhlPCAUIEh+kY+DTisuZ5F3QjZkiHtDKF1+eF8+IxcVHTRUcH5oNkFuiot8XTsoIR0lSX6RkIldQENxkndCNmSIe0IeO01CLBsUEhITFyU6S0EmO2NzZUouKTlGQDZHb3+Rl35sboiWd0I2ZIh7QhoiKCMcGBcWFhYXGiAmJBslOkAyJB41XnhuT0FPV4uakoyMlZNyPzVjiHtDICksKysrKysrKysrKysrIBkdHhkXIkp8lo5nPjAtWWRkY2NkX0ouMmOIe0Q3XGdnZ2dnZ2dnZ2dnZ2RAGhQWGyZCbY6ZmH9UMR8iJiYlJSUkHxswY4l8REJ2hYWFhYWFhYWFhYWFgVAeHCs+U2+Eg3l/h3ZbQxQVFRUVFBQTFi9jiXxEM1JcXFxbW1xcXFxcXFtZOhslR2h6f3NbRk9se3tvERISEhEREREULF6CdkEgKCsrKysrKysrKysrKyofFyVLbXJfRTAiJz1Va3I="}],"로산나":[{"w":46,"v":"IT9XWlpbW1tbW1xcVTcaExIYLkxYRCUVFjZqiHA7HSs6NSMVERERER9HeotjMCdPcHV1dXV1dXiBioJRIBMSHUBxhmQyGBY4bo92PSJIal42GBIREREgSoCSaDIgPVRYV1dXV1hfd5KQWiITEiFKgZlyOBkWOG+QeEEnWYV0QBkSERERIEqAkmgzHTZKTU1NTU1NVXGQkFoiFBMmU4idekAdFzlvkoJVNl+MekIaEhERESBKgJJoMyVOcHJvbm1tbnKBkYpWIRQYNGWRoYZUKxs5cJWSdExhjHtDGhIREREgSoCUcUEtZZCKe3NzcnJ0eHpwRh0ZLFB6kpiNcEkuQXKXl39UYYx7QxoSERERIEqBmoRhL22Wg2FPTU1NTU1LRS4aKFN2iYJ6g4ZzU1V4lYpmQl+Me0MaEhERESBKgZ+XgS9tl4RkUlBQUFBQUEs3JEJ9joBcSWGDjHNmfZN8SC1djHtDGhMSEhMiSoGdj3MtZ5OOgXx/gH15eHdwUi9FenlcNiQ5XXRnX3qSdz8mXI1+SiUgISQnMlKClndKJ1J0d3aAkpWHd3Jwak4rLk5SQzAgIDFBPklzkHY9JV2PiGJIRklPVFRihpNrNx0wP0JHY4qTck9DQD0wHhssQFBPMhkYHiA6bIpxOyRbj5WGe3p8f35ycImSaDIeIyUmLE+BjWQ3KCUkIhwXIkdwd0kbExIVKkxgUCwgUYCLiYWBfHVpXWWGkmgyRE1NTlJqjJN3WU9NTUo9IiNQgotZJh0dHSQvNi8gGjdSWVhVT0c+MTJRgZJoMml3d3d4gIqMg3p3d3ZzXCwkUYWTbUY/Pz9AQkM8KxkbIiQkIyEfHBgkS4CSaDJUXl5eXl9gX19eXl5eW0omI1CEmIp4dXV1dHRyZUUdERERERERERERIEl+kGcyKSwsLCwsLCwsLCwtLCslGiFGcoeIhYWFhYSEgXJNHxERERERERERER9Fd4hiLw=="}],"베스티 : 택티컬 업":[{"w":128,"v":"OUMzJzNCP0Bde3FkeIFaJxERERIaOVxfQSATERERERU+U1ZVVVZVUkEyRXGGYjAXERERERISEhERERERERs2VGJgXlNHU3JwW26HbzwfKEJVVVVVVVA9MEt4fFEmFy5ScHF1eXNVLiNJenlHHBIRERMcMU1kcHNtWj0iFzFig3Fbb1M8U29mV26MgG+DjGEpERERFCBNf4NaKhQREhIRGGGFh4SCgoF7X0JNfJNsNBcREREREhQUEhERERERIEp5h4B8a1hgg4FnepR5QSQ6Z4WCgoKBeVg8U4SIWSoZMVd2e4aTj2g6LVSHhk0dExERFy1XfIaBf4WCZjsiO26Re3CIZEdliXxhcY2Ab4OMYSkREhIWKF2Tlm42FxISEhIac5iMd2tramVPO0x8k2w1GBERERIYISQcExEREREiU4mCbmVXS12EiHKCl3pCJkN6hnJsa2pjSjdShIhZKyA8XXZ8ipmTc1lWcpOJTh0TEREeQ3eRfF5VbImGaE9egZZ8c41uVG6Of2NzjYBvg4xhKRESFB48cpydgk0iFRESEhp0k3VLNTQzMSgpSHyTbDUYERERFSlETjcbExERESJTiX5oXlBEWoWTiJGbe0MmQ3xrQzY0MzAnKk+EiFksJ0lqgYmUm4hyc32PnotOHRMRESRShY1iNilJepONgIWVnHx0koJxgpaFbnuQgG+DjGEpEhUfNl6HmZmRbD4jFxIRGXSTdkw2NTMvISFGfJNsNRgRERIXNmBvTCEUERERIlOJjoF6ZlBdhpmUmZ57QyZEfGxENjQzKx8mToSIWCslRWaGlJmQbldhcYibi04dExERJVKFjWM5LEp7k4t9hJWdfHSXlo2Wn5SHjpeAb4OMYSoYJDtego+EgY6JaEQpGhQac5mLcmVkYFMxIkV8k2w0FxEREhYvVGBBHRMREREiU4mFc2tcTV2GkoaPm3tDJkN8hGxlY2BLLChOhIhYKiA5WIeWj3NIMDZEaY+HTR0TEREfRXmRelxSaYeIaE5dgJd8dJWNgI2dn5mcnYFvg4xhLjpTboaPeVdTb4yLdVpAKSF0nZiLg4N9bD0jRXyUbDQXEREREx4uMyUVEhERESJTiIBtZl9XZYeHcYCWekImQ3yViIODfmI3KU2EiFgqI0NnioRrRiYXGCRQgYBKHRMRERcuWoGLhIGIh2o+JDxvknxzj3RcdJSWi5GZgW+DjGEwXICLhnJNLSpCZ4KKg2Y9KHSZim9hYFxQMCFEfJRsNBcRERERExYXFBIRERERIVCEi4B9dmpuh4FneZN5QSZEfINqYWFdSiwnTYSIWCskSXCAbVI5LCkpMVJ2cUMbEhISExwzVnJ+gHhiQSQYMmGCcHONbVFsjoZve5GAb4ONYi5YdXJeQScZGCE4VWx1YTkmdJN0SDEvLywjJEZ9lGw1FxERERIWHB4ZExEREREeQ2x/fHlwZGZ8d19xiXE+JUR8aT8xMC8rISdPhIhYKhwyTm5sYltXV1dbaXhrPxoSEhMSFBsvS2BhTTMiGBYsVXBhc491XXSQfmNyjYBvg41iKzZEPS4fFRISFRwpOEI6JSB0knNGLy8xNTQ2TX6UbTUYEREREyE2PSwXEhERERcpPVVaWVRQV2lmWGV2YDYjRHxnPS8vMjUxM1SEh1gpFhwsbH6AgIB/gIKJj3xGHBISEhERFCVLamdEJR4dHzVdeWd0lYyAjJh+YnGNgXCDjWIrHB4bGBUUFBQVFhcaHRwXHHSYiW9iY2drZ1lbgJRsNRgRERIXM1xqSSAUEREREhYdT2FnZmZtdnVwdnphNiNDfIJpYmRoa15OXISHWCkTEhtgdnl6enp6fo2biU0dEhESEREUKlqChmlRTk5QYH2PdWeFi4iLiW5ab42Ab4OMYjEuMzIyMTExMTEyMjIyMSklZ42NhoGBgoF4Y1+BlGw1GBEREhc2YnJOIhQREREREhheeYGBgYKDg4aOkHA9Iz1vi4SBgYKBbldfhIhYKRMRGl1zdXNzc3R4h5eHTB0SERERERQrXoyYiX17e32FlZx7RVleXl5bSkprjYBvg4xjO1hjY2NjY2NjY2NjY2JgTTNKY2dlY2FeWVBHVH+UbDUYERERFCdBSjQZEhERERERFUpdY2NjY2NlcYuZeEAiL09nZGNhXVhKQViEiFgpExEddZCMhIGCgoSJjXpGHBIRERERFSxejJaFdnR0dX+SnHwjKSsrKyomOGaLf26DjWRAcH5+fn5+fn5+fn5+fXpgOicwMjIxLywpJCpJfZRsNBcRERESFyAkHBMRERERERESKDAxMTExMTRKepl6QR8dKTIxMC4rKCMrUYSIWCkTEh+AmYt5cXJzcnJyYz0cEhEREREVLF6LkHdiXl5gb4mYexISEhITExQuX4R5bIOOZDlSXFxcXFxcXFxcXFxbWEcsFBQUFRQTEhIRHkV8lGw0FxEREREREhISEREREREREREUFRQUFBQUFzJvl3pBHRMUFBQUExIRESFOhIhYKRMSH3+akIF7e3x7e3ttRyETERIRERUsXoyWhXd0dHWAkpp6ERERERISEyVGYFpXcXxXKiQoKCgoKCgoKCgoKCcmIBgSEhISEhEREREcPm2BYC8WERERERERERERERERERERERESEhISEhIVLWKFbDobExMSEhERERERHkV0d08mExIcbIeHg4KCgoKCgnRMJBMREhERFCdReYiGhIOCgoWIhmg="}],"트리나":[{"w":46,"v":"IkhnamloaGhoaGhmXDkYHUFZXV1dXVxSMyNBc4ZhKi9COyUUERERER9FdYVfLyxmk5SMiIeHh4eHhHZHGyRcgYaHiIyNfkooR32SaTFLcGI3FxIREREgSoCSaDMvbJqQeWxqampqamdbOBggTGltb3WHlo1TKkd9k2o0Woh4QRkSERERIEp/kmkzLmyZimtZV1dXV1ZSRSoVFys4Oj1KbI6OVCpHfZNqNV2Me0MaEhERESBJf5JqNC5sm5aDd3Z2dnZ2bVUvFRYjLC4xP2aMjVMpR32TajRdjHtDGhIREREgSX+Tbz0vbJyai4KBgYGBgXhcMRUeRV9jY2uBlIxTKkd9k2o0XYx7QxoSERERIEmAmYNfLmyajnNjYGBgYGBbSSoVJ2mRj4WBhYV4RyhHfZNqNF2Me0MaEhERESBJgZ6UfC5smYttW1lZWVlZVkwxGSlvloVoWFZUTDElR32TajRcjHtDGhMSExQjS4GcjG4taZiUhXx7e3t7e3ltRh8pcJN2SC4sKykiJkl+k2o0XIx8RiAbHB4hLlCClndMJ1Z9gH59fX19fX17b0cgKnGUeEw0MzU5PEBWgZNqNFyOhV5DQkVMUVNihZJqNR01SUtLS0tLS0tLSkQvGSlymo1zZmdpa2tiZYSTajRbjpKAcnFzdndubYiSaDIpMzg5OTk5OTk5OTk3MSUrZIuKgn19e3hxZGWEk2oyTXiBfnh0cGtjW2SGkmgyXGhoaGhoaGhoaGhoaGRPMEBWWFVTUU1JREJVgZNpLS5DSEhGQ0A6NDdUgpJoMnqKioqKioqKioqKiomFaTEfJSUjIiAeHBslSH6TaigXGxwbGhoZFxUiSn+RaDJcZ2dnZ2dnZ2dnZ2dnY08mExQUFBMTExMSH0Z9k2ooEhITEhISEhISIEp/kWgzLjIyMjIyMjIyMjIyMzEpGRESEhIRERERERw+boFeJBERERERERERER5Cb39cLg=="}],"미하라 : 본딩 체인":[{"w":126,"v":"RUxLS0tMRDMjOWyBZTMZGyVJd39XLR8eO2t/YzEWHDtRUlJSUUk0JEBzg1ckFRERERERERERERISEhERERdAb1ExJCIjKEJnckocExk4WFtbW1tXPSU2ZYl2Qx4SEhESFB88aXdXLx05Z39cUnhSGBknPlVfXlE5IxceRnd/e4R9fH+FeVUvPXOIazckOkxpjZR0UkU8THSHaDMYJFl9gIGHi3xUMEV6i1wlFhIREREREhQTEhESERERERhLjXZbUVBQVGqIjVggFSBakpCKiYmDWS46a5F9Rx8REREUIjtbhJF0TzlMdYtjVn5WHi1Oc4mNjYZsRSYiSn+Ijo12cHuRjWM1PnSKbDkvWXJ+jpGDdWtaW3iIaTQYIEpmaWt9koldNEZ7i1wlFhIRERIUHSclGhIRERERERlNl4l4cnFxc4KVklogFSFfk31qZWVhRCg6bJN+Rx8RERIYNV99lZ2NdWBifI1lV4BYKEh0i4FycYOHaTwnTICJkYBTR1yHkWY2P3SKbDgsUGZrcHFsZ19SVneIajQXGSs4OT1fiYlgNUZ7i10mFhIRERMYMk9LLRYSERERERlNknxjWVdXW3GOkVogFSJfi107MjEwJiA4bZN+Rx8RERIaPGuJm6CUg25qfo5lV4BZMl2JhV1BP2SIfU4uTYCJkHQ7LEZ+j2Y2PnSKbDcfMUdXZGZbSjsxRnSJbDkdGSIpKi9WhYhfNEZ7jWMvHRUSERMcQ29pPBoSERERERlNknxjWlhYXHKOkVogFiJfhk4lGRgZGR45bZN+SCAREREWKUlrjpiAYlBdfI5lV4BZN2iPeUEiIEt/g1cyTYCJkHM3KEN9j2Y2PnSKbDYZK1JreHpvWDsnPnOOfFY6MEJVVVhwjYddM0Z8k3hQOCITEhMaOl9bNhgSEREREhhIjod+f4KAfYONh1MeFiJfils5MDAyNTdHcZN+SCASERESFCVOg5FwSENjhZFlV4BZNWSNf04yMFeDgVQwTYCJkHM3J0N9kGY2PnSKbDUbQnuDeXeBfl44QXWUkHpfTWqIgHd7gXRQL0V9mI1xVC0UERIVJDY0IhQSEhISFBk8cHJ3iZaOfHJyaUMeFyJfknpmYmJlZ15cd5N+RyASEREREiRTiJV2Ulh8k5VlV4BZLlSCjXReXXmNdkYrTICJkHM3J0N8j2Y2PnSKbDUgWI12U0xti3lNSXWVk39kU3iTd1xRT0Y0JkV9loZmSikUERESFhsaFRISExMVGiU4T1Jgf5WIaFVQTDwpICRak5GKiIiIgm9jeZJ8RyASERERFSxgkJqAWlV1j5RlV4BYIztpi5CJiJCEXDIkS4CJkHQ5KkV9j2Y2PnSKbDUkZIxgMCZThoRaTnWPf1pAP3WMYDcmJiQhIUV8kG5AKxsTERESFRgXFBISEhMbMVBka2x1ipmQe25ramhZPik+YWdnaGhmX1NTbohzQR4SERERGjtxl52JYUVXf5BlWIBXGiE8X3mDgXNXNR4fS4CJkX1NQVeFkGY2PnSJazUkYoxlOTBZh4JYTXSJazgeLXGOZ0I0Njk6NUx9jF8pFxISEREUIzMxIRUSERIePWeDiYiHiouKh4WFhYRyTSkeKjdDTFBQT05VaXJaMxkREREWK1SBj4qJdFJUeY5lV4BXFxQbNlZhVz4nGhUeS4CJlI9zbHmUkmY2PnSJazUfVo19YFp2jHZKR3OIaTMZKnGXgmxlaGtqVFh/jFwlFRERERIYN1pVMxgSERIZLUpodWlfXFtbW1tbW1pPOCAWJ0pkb29ubm9zdmtKKBURERIfQ2+GcmJ1g3NqgI5lV4BXFxEWOFxcQSQXExMcQnB3jpeNio+YjGEzPnSJazUaP3yNh4WNg1s1QHOIaTQZKWyYk4uJiYV7XVuAjFwlFRERERIZPmdiOBgSEREUGipUcFE2LSwsLCwsLCsnHhYUNnGJgW1hXmd4h4NeMBcRERMlUXp2TDhUeXxygo5lV4BXFxEYR3dxRiAUEhIXLEVJVFxbWltcUzslPHOJazUWJE1qeHpvVDQiPHOIaTQYIEhjY2FfW1VNPk99jFwlFREREREVKkI/JxUSEREREhtSfFAoGxkZGRkZGRcUEhIURYqNaEY1Mz9bgpV3QBwRERIfQVxNKh0uTFRbe41lV4BXFxEZUImCUSYYFhYXHSQlGhsaGhoaGRYYO3OJbDUVFCEyQEM2JBkZPHKIaTQWFR8lJCIgHRoaH0R7jFwlFREREBESFRkZFRIREREREhpVi2dFOjg4ODg4NicWEhEURoqHXj8yMTpUfZR3QR0REREVIy4lFxMYIidBdI5lV4BXFxIZUIuLZkM5ODg4ODk3EREREREREREWO3SJazQVERQYHB0ZFRMXO3KIaTQWEhMUFBMTEhESGkN7i1wlFREREBEREhISEREREREREhpTk4Fwa2pqampqZUIdExETOXeHeWdfXmRzhINgMxkSEhESFRgVEhESFRk2Zn9dVoBXFxIZTomSgnFramtra2pmEREREREREREXOm6CZjIVERERERERERIWOG2BZDIVERERERERERESGUB1hFgkFRIRERERERIREREREREREhlJhoJ+fHx8fHx8dkwfFBESJk5tf4SFhYWAclk5IBUSERERERERERERERQnRFNDT3pTFxIYRXmHhYB+fn9/f354"}],"블랑":[{"w":30,"v":"LFuBf2JQSUlNXHeJcUEeLk1dYWFjZGBGL0FzhmMyL2KPl4V6dnZ4gZGbfUYgNl90eXyEjotkO0Z6kG07L2ORmIN2cnN1fpGcf0cfLk5eYWh6lJluP0d7lXpRL2OQmYl/fHx9hZScfkcgMlZpbXKBlZhtP0d7nJF5Ml6Dko6LioqLjZGQdUYkQnaPjYeKjollPUd7npmIR2J4goKBgIGBgoKAcFE0R32Vh3V0dnRdRE58mYhqcX6FiYmIiIiJiYmIgnFTSX6WhXFwcnRrXF2AlHRHfISGh4aGhYaGh4eGhXlbSHyXkYaGhoeBcmmCkWo1WWp0eHh4eHh4eXh3cF1BO2R6f4CCg4J4aGF3gV4wNlRqcnNzc3N0dnp7aUYnJTtJVWFqb29nXl5raEkmKEtlb29vcHBxeIaPd0YgFyI0UGt5f4B+e3l2YTwfK1Nwe3t6enp8hJSeg0whFCVJc4eFfHV1fIaLdUslMWGFjYeEg4OFiJCTeUcgFzNmkI9yVUVGU26NjGMwNGqSlYeCgICBgYODbEMhGTVpkotnSTs8R2GIj2UyNWyVmYqFhISEhISCb0klFitXg459a2JianqNg1YqMmWLlI2LioqKioqJd1EoExw0V3SChoaGh4R3WTYc"}],"홍련 : 신살":[{"w":76,"v":"PFVbXF1ofYt+Z15cW1E5KURXXl5eYF1AIyc9aoNpKxIRERERERERERESEhEREREUJUxkUi4WEhw6bYJiJxIRFzxnaUciExs6bYFhNE1xen1/hY6Uj4WAfXpqSTRbdoCBhYyLXjhGYIWUdC4SERERERITFBMRERERERERFy5miXA8GRIdQHmPbCoRERpNhoZbKhQcQHmSc0U7V2d1gYmOkI+LgXRmUjgrSl9maXiRm21NaoSYmXUvExERERIXICUeFRIRERERERk2c5h9RRwTHUB6kWwqERQlXpaVbjgYHUB6molrHzZVcH+Cg4SEg35wVDYhIT1NUlVqiphsSmV/lZl2LxMREREVJUFQPiIUERERERIfRX6dhlEkFBxAepFsKhUhP3adnIVXLSZCe56YhBk6a4uKeXBtb3qIim0+HiVVbnNyfI6UZTxLZIeWdi8SERESGDFddVosFREREREXLlyNoJBmNxsfQHqSbS0kP2aKlZCPfFVATHybjXEZPnaUi3FjXmFxiZR6Rh8rbIuKfXp/fVg+UmyMl3YvExISExgtVGpQKBQREREUJEd3lpuUgVoxKEN6km00QGiHjHhtfo18Ylx+lHdMFzFcfYN9e3t5fIJ8XjUaLnSQgWJUU1RHTG6HmZl2LxMSExMUHi85LhsSERETIkpvjIl5foyCXkZOfJJtNk55hGxIPVJzeWdee41pNSY1SmN2hZWdlIR2Y0ozJTR0j39gUlNXVVhoe5KXdS4SERISEhQWGBYSEREREzBshYNiR1NzinlaVnySbTI9XmNMNC86Ul1WVnF+XTBMWmJqcn+RnZJ+c2phV0c/b4yMgHt7eW1UQ1F9lHUuEhERERIWGx4aFBERERItY29dOiUuSGViTVB8km0tJTxQVlJRVFxgYGRzdFUsant/gYOIkZaRiIOAfnlkQ1pze3l2cGhZPCk5cZJ1LhIREREUHzM9MBwSERERHjpCOSogHSQyNTJHepFsKxszWnZ+f3+AgIGEjINeMFVjaXF6gYWHhYB4b2hgTzA0SFtlXUk4LSEdM2uNcS4SERERFy9YblMpFRERERMdLUFMPyYYFhcgP3SKZykYLlVzenx7e3t+h5eRaDQqOlBkc3t/gX96cWNNOCgaGjBUbmA7HhQTFypUblonEhERERgyX3dbLBYRERERGjZifWU3GhISGjFWZk4iFytRbHNzcnJydoGUkWk0HDpngoV+enl6f4SBZjwfExgzZIh4SSYZGh0mOkU6HhIREREVJUBOPSEUEhERERo7cJF3RCQaGh0mNTsvGhgzZImPiYSDg4WJj4VhMRxHf5J9YlhVV2Z+kIBOIREYNmuUiGBCODg5O0BBOB8SERESExggJR8WEhEREREbPHSYhFo/ODg4Ojw7MRsZOG6WloZ6dnZ2dndtUiwbRXySgWlhXmBtg5F+SyARGDVrlJWDdnBwcHFwbFstEhERERISExMSERERERERGjtymJSBdHBwcXBwa1YoGjhvmJmLf3x8fHx8dVs0Fi9YdX16eXh5e3x0VzAZERYuWXuDgoB/f3+Af3tnMhMRERERERITEhERERERERgyXn6EgoGAgIGAgHpiLBkxYISLhoKCgoGBgntiOA=="}],"아니스 : 스타":[{"w":92,"v":"HDFOYWNRNiAYLVt8cD0XGzhDMx4TERERERs8b4dlJxERERIVKk9pYTweEhERERERERERERERERERERERERERERIVKk9pYTweEhERERo5UVxeXl1cVDwxUX16TyQ3YIGPkINiOiEwY4h6QhglXHFTKhQSERERHEB5lG4pEhIRERY1ao2BUCUTEREREREREREREhMTEhERERIRERIRERY1ao2BUCUTERERIVN8jYyJiIV5VDxZiIZWJlyGjoJ/ioJaMDJkiHtDGCpximQwFBIREREcQHmUbikSEhESGj51l45dLBUREhIRERERERQcKCkeFREREhESEhESGj51l45dLBUREhIjXIqXhHJvbWNHN1iJh1Ynd492VU5uh3FBNmSIfEQZLHSOZzEUEhERERxAeZRuKRISEhUmUYOdmHA8HBMSEhERERERGjJQUTUdEhERERISEhUmUYOdmHA8HBMSEiNeio1kPzo5NSksV4mHViiGilwyKlGBgFA8ZYmATSMwdI5nMRQSERERHEB5lG4qEhMWIEBuj5mZhFcuGRQSEREREREgRnBySCITEREREhMWIEBuj5mZhFcuGRQSIl6JilsyKysnHydWiYhcMoyDTSMbQXmGWkFljY5tST90jmcxFBIREREcQHmUbisWHStEa4iJeYGNelY1IhgRERERER09YWI+HxMREBAUHStEa4iJeYGNelY1IhkkXouUeWFdW1A3L1eKknZYjYJJIRo+doddQ2aPmYhoS3OOZzEUEhERERtAeZRuLShAWXWKhWhKVHmIgGdMMxIRERERFiM1NSQXEhERESFAWXWKhWhKVHmIgGdMMytdjJuNfnx5aUY1WIybjXiMhE0kHEJ5hlpBZo6Ue1lFc41nMhUTExQUHkF5lG4vOmR+h35hPyguTm+DhnNPFBIRERITFhsbFhIRERESLWR+h35hPyguTm+DhnNQMl2LlHZbV1VKNC9YjJiEa4iJWS4lToCCUj1li4ZbMzZ0j2o3HRwfIiQqRnqUbi44YnRqTzMfFhgoQF11cU4TERESEhIVGRkVEhERERIsYnRqTzMfFhgoQF11cU4xXYmLXDItLCggKVeKjmlFfZFxTUZqiXZEN2WJfUUaLHSUe1dFR01UWFFWfZRuKyQ6QTYjFxIREhUdLT9CMRIREhMSFiU4OSYXEhERER45QTYkFxIREhUdLT9CMSpeiYtbMi4vMS42XImHWCtjiYl5dYaGXzMzZIl7QhgrcpiQf3Z3en18aWGAlG4qGB0eHBkXFhYWFhgaHR4cExEREhIdPGFiPR4SERERFhweHBkXFhYWFhgaHR4cJ16LlHhgX2FkW1JliodWKD9ngIaGgWhAJDBkiXtCGCZfgYJ8eHRwa2JUWH+UbTApNDU0NDQ0NDMzNDQ0NDEZEhEREh4/Z2hBHxIRERQjMjQ0NDQ0NDMzNDQ0NDEuVn+NhXx7e3prW2iKh1YnIThRYGJTOiMZMGSJe0IXGzdISUdFQj45MjFJe5RtPFJrb29vb29vbm5vb29vZCMTERERGCk/PyoZEhERGEFrb29vb29vbm5vb29vZD89VWBfXVlUT0RCYIqHVicTGSMtLiUaFBYwZIl7QhcTGhwcGxoZGRcVHkB5lG5BY4OIiIiIiIiIiIiIiIh6JxMQEBASFhsbFhMREREaToOHiIiIiIiIiIiIiIh6QiIoLS0rKCMfHClXiYdWKBESExUVFBISFjBkiXtCFxETExISEhISEhIcQHiTbTlIXWBgYGBgYGBgYGBgYFcfEhAQEBERExMSERERERc5XV9gYWFhYWFhYWFhYVcwFRQWFRQUExMSI1WJhlYoERISEhISEREVK1h4bDsXERISERERERERERo5aoBgLCUtLi4uLi4uLi4uLi4uKxYREBAREREREhEREREREyAtLi4vLy8vLy8vLy8vLBwSERISEREREREgTHh2TCU="}],"노아":[{"w":30,"v":"IkBPPSITERERERERERERFB40TFpYRS0cGTpuiW04MmqGZDEUEhERERERERERHzxkgY2MeVYxHjxzkHI6NXGQazQVEhERERERERERNGKDg3l8hXhPLD50knQ7NXKQazQVEhISEhISEhERTYCIZ0pPcoVtP0J0kXQ8NXKQazYXFBQUFBQUFBMUYpB/SygsWYSBUEV0knlGNXKTdUgvLCsrKysrKCAabZV4Px4hTICKWkh1lYllNXKYiW5eXFtbXFtaUjghb5V2PBwdSH6MXUl2mJaAM22XloyJi4yJhoWCdkwlbZR4Px0fS4CLW0h1l5BzJ0xpbG59k5mGcmtoXj4fZJF+SSUoVoOEUkR0lH9RGCQuMDVUgo5pPzEuKh8VUIOIZEVJb4ZyQkF0knU9EhUXGSBFe4pfLRsXFhQSNmeHgnR3hn1WLz5zkXQ7GRobHCJGfIpgMB4bGhsYIUNth46Pg2A2ID10kXQ7TlhYWFxwjpZ/ZFpYWFZFHCM+WmloUzYeGTx0kXQ7dYSEhISIjpCLhoWFhYBlHRUbJS4tIhkUGDx0kXQ7WGNjY2NjZGRjY2NjY2BMGhITFRcWFBMTGDx0kXQ7LDAxMTAwMTEwMDAwMC4nFRERERERERITGDluim45"}],"센티":[{"w":29,"v":"EyA5S0InGjVsh3l1iH89IjdJS0tLSkpIOjBHdosVLFl2aTskQHeQgHqOhEEyYIGBe3d3d3JZP018kxYyZ4l6SzlYhZOBe4+FQThylohwY2JiX0o4S3yUFzdtj4RdVniWl4J7j4VBOHSTdUo0MTEwJyhHfZQcQ3qXkW9lgJiXgnuPhUE5dJJ0STIvLiseIEV9lC5cipyafWRui5SBe4+FQTl0mIdrXFtYTC4iRX2UTnuSlZiMcGiCkoJ7j4VBOHOcloZ9fXhnOyRFfZR0kIRzf4+Ab4ORgnuPhEI5dJiFaFhXVUotIUV8lHmAX0ZTcHBogZGBe4+FQjl0kW4+JSQlJB4kR32UVFZBNjpGRk95kYF7j4VCOXSSdEo0MzY5ODlPfpQqMz5NTTkoPG6Ie3eLgkA4cpeJcWVmaWxoW12BkxYnTnJxQhwmRVRSWnBqNzVtlZWOioqLiX5oYoKTFChYhIVRIx8lKC07TEgqK1BtcW9ubGpkWExXgJQUKFqIj2dDPz9AQkZKRSodKTM1NDMwLSolKkl9lBQpWYiXh3d1dXV1dXNpOxcVFxcXFhUUExEdRHySFCVOdoiIhYWFhYWEgndBFhEREhISEhISER1BdYk="}],"마리안 : 퀸":[{"w":75,"v":"N0VKSkpKSkAuKVJ+dEEaIDtQVFRUVVVLMR42ZoNrHBgoQFRfYFVBKh02ZoNrGxERERISEhESEhIREREREx08XGZoaGlsbFlBSHGIW3d/fX1/gG1IM1mKfkYbKVZ3fn+Ag4h5SSQ6b5B1IShOcoKGh4NxTy48b5B1HBERERISEhITFBMRERERFB9Fa3d6e4CLkXlTUXuUcZGOeneFloZXOFqLfkYaJEhiaGpugJeNVSc7b5B1KUV2jYJycYOKd0pEcZB2HxMSEREREhkhJBwTEREREx07WWNnanaNnIRYU3yVc5B6UElljIdZOVqLf0ccGScxNDY+YIuLVic7b490M1+Oh2A/PF2EjGJOc5KCNh8TERISFShETTYaExERFB9AX2ZpbHmOnIJWUnuUc45vOzFVhoZZOVqMhFUtHyo0NzlAYoyMVig7cI90N2mUgE0pJEl8kGxWdpWTVi4WEhISFzVgbkshFBERFSNOdXt7e4SVnX5SUXuUc41rNSpRhYZZOVqNkHNVNExla2tugJaMVCc7b491NWWSglMwK1B/j2lTdZaYYDMXExITFzBUYEIeFBIRFSJDXmFdW2uJmHxSU32Uc41rNCpQhYZZOVqPmo95R2qPk4uFiI59SyU6b491LVCCjXZfXXWLg1ZJcpOKRSYWEhETFB4uMyYWEhIRHDNLV1hWV2qJmolnY4OVc45rMylQhYZZOVqOloRrRnGZj3RhXF1SNSA6cI90JDRggYmHh4qAYjo/b5B5JhcTERESEhMVFhQSERERJ1Fwd3l7f4mUl4x3cYiVc49vOjBUhoZZOVqMiWA7OnGZhFY4Ly8uKCQ/cpB0Hh44WHB7eW1WOCM6bo91HRISEREREhYcHhkTERERJ1R0en6JlpeKem1iZ4aVc5F6T0dkjIdZOVqLgEogMm+ZhVk8MzY7QD9PdpB1HBQfNUtVTDsqHBk4bo5zGxISERESFCI2PSwXEhIRHDRGS1h0k49sSjg6Un+Uc5SPeXWEmIhZOVqKfkYaMW+blX1tam1ydGhlfJF1HBIbNlRaPR0VExc2aYduGhISERESFzRcakkgFBIRExkkNE1vin9TKhcgRHqSYoCHg4KFiHRMNVmKfkYbLGOKjYeDgoOCfWtmfZF1GxMhSnZ9TRwTEhYrTWJRGBERERESFzZick4iFBERERQmSmx8dFk6HxMbOGV5QFFWVlZWVko0LVmLfkYbI0VeYV9eXFpVT0RQdpB1GxMjUYGLWSYcGx0lMTgwFhIRERERFCZBSjQaExERERUtXIF/WDQnIBwgMElUHyQmJicnJyMeJ1qLf0YbGCQtLi0sKyknJCM+cZB1GxMkUoWTbEM7Ozs9Pj43GhMREREREhcfIhsTERERERYvY4qHX0E8PDs8QUhKERERERESEhIVJFmLfkYbEhMTExMTExISEhY4b491GxMjUYWZiXZzcnJzc3FjIxQRERERERESEREREREREhYvYo2VhHVzc3Nzc3JvEREREREREREUIU95bz8ZERERERESEhEQERUyYn5nGhMfQ26Cg4CAgICBgX5uJRQRERERERESEREREREREhUqUnaEg4B/gICAgH98"}],"헬름":[{"w":30,"v":"XHKGjoFtWFFsgnl0g3lJFy9aeYODg4SEhYeNjG89d4qSlZCGcWR+lYqAkIRPFy1Vcnx8fH1+foaWnX5FZoCMjol8aWaDl4qBkIVQFitSbXV0cnJzdH2Ol3pEXoCMjIp8bXOOm4qAkIVQFjJjhIl/enp6en6Fhmw+bomAeIWLgoWXnYqAkYVQFzVsjot3bGpqamtsalg3fY1wYXuTh3qMmoqBkYVQFzVqjpCBeXh4eHh4dmRAcYd2bH6JbVp6loqBkYVQIDtkg4yKiYmJiYmJh3VQUXF7e31vT0ZriYB5h3xNOlVre4CAgICAgICAfnVeKkJXYF5QP0BabWlncWZEWnqFiouLjIyMjIyLi4h5FihJZGxpZmlyeHh6fWtHWHR8gICAgYGBgYGBgH9xFChReIiJiYmKio6VmYFQNkxgbnJyc3Nzc3NzcmhRFCZNcoCBgYGBgYaTnIRQHzdffISBf39/f4GEhG5GFSlVfY2LiIiIiIuTl35MFzRojI+DfXx8fIKOlnxIFSxei5iMgYCAgICCgW1FGDZukYx1aGdnZ3KKm4NLFS1gjpmKfnx8fHx9e21LGTZtkI15b21tbXeLmYFKFSlUe4iDfn19fX19e3BPGjFdfYN9enl5eXyChW1A"}],"프리바티":[{"w":61,"v":"Jj5ISkpJSElJSUlIQjQhHjVDSEhJSUk/Kh4/dH1XKDFDPykaHzdFOChHeXxSHxwwQkpLS0tKSUQuLleAfzhjeoOEfnl4fIKEfm1SLiZRbHZ3eoCEcEYnQnqFXDFSdW1AJC9gfGE6TYKEVyEnUHeDgHt4eHduRDJbiIcxWnyUmIZyanmQmYRjSCkiRl1maHKHmIVTLEN7hl01YIqASik3cpJyQU+EhlciK1+OlIJwZ2dnXzwxXImJHzhhjJNySzxYg5RuPCkaFycxNThKcZSIVS1De4ZdNWCLg1ExPXWUc0FPhIZYIyxhkI1oRTY1NTEkLlyJiRQkUIWOZDMgRHqPXyQWEhYlLjE0Rm+TiFUtQ3uGXTVgjI5rVFyElXJAT4SJYzEyYpCMZD8vLiohGSxciYkSIU2EjWIwHEF5j10gExEeQlhfX2mBl4ZTLEN7hl01YI6ZhXl9lJhyQE+FkntRQWWRlXxkWVhONB4tXImJEyVRho9mNiNGe5BgJhgUJ1+CiICAh415SylCe4ZdNWCNlXxsco+XcUBPh5qTcVFqkp2Qg318bUYkLlyJiSdIb5KXfV5SaYuYek84Iixsk4hoW1hXSjEhQnuGXTVgjIlfRE5+lXJBT4aWhmBJaJGVfWZcWlA2Hy1ciYk6aYeVlo2DgIiTl412Vi4tbZF2Qi0oKCciIUV7hl01YIuDUDA8dZRzQU+Ei2c1NWOQil85KCgmIh0wXYmINVxwdnZzcXFzdXZ0aE0rLW6SfE48ODo+PTdPfYZdNWCMiV5DTX2Vc0JPg4ZaJS5ikIxlQjM0Nzk2P2KKiCQ2PkBAQEBAQEBAQDsvHyxsk451bGtvc25aXn+GXTVfjZV9b3WPlnJBT4OFViEsYZGWgGtjZWlsYlppiogkKCoqKisrKioqKyoqJyEsZoyWj4yMjIl6YGB/hl0zWoeXkY2PlpBsPk6EhlYhKVyLmJKLiYqKhnZka4qJTVJTU1RUVVRUVFVUVE9BL0pjbGtqaGRdTz9SfYZdLkJgbW1tbW5mTTJNg4VXICJEZXFxb21rZ2BTT2aKiW93eXl5eXl5eXl5eHhxWi0kKy0tLSspJiEhRnyFXCYhKzAwMDAwLSUhS4OFVx8YJDA1NDMxLysoJjZfiohWXF1dXV1dXV1dXVxcV0YjExMTExMTEhERF0J6hFsiExQUFRUVFBQTGUmBhFYfEhQWFxcWFRQSEhQsXImHKCorKysrKysrKyoqKigjFxERERERERERERc/dH1XIBERERERERERERhFenxRHRERERISEhEREREUK1iCfw=="}],"자칼":[{"w":30,"v":"P0lKSkpKSkhDQl19cz8XJ1V6gICAgn5pPzllg2w5aHt9gIKBfnltW2iJfkQYKld8gYKKl5Z5RD1vkHtIZXiCk52WhXhqWWiJfkQZN1txdXiCk5FrOTxvk4pmOkZdgpmIYkk+Q2WJfkYaTHB9g4qSl4VUKztvlZeAHCNEeJaATCkgNGOJgU0jSmh0gJKckW08HzlvlJJ1ExpBe5mETSMXL2KLjWtHQ1dsgpWVd0smGThvkYFUEyFNhJ6OXSwZLmKOl4ZoTGF5hYRxTSsZFzZohm88GDFhjZyVcT0gL2KOlH1dT2yAe2pSOywmKD9keGE0I0t6jouPhFgxNWSLh143NFFsdW9kXFhXWWNzeV4yQXCKfWV1jXpWSmuKfkccGzNZd4KDg4KCgoeNi2k4aYuDXT1Pe4l6ZXOLfEMYFipRdIOGhoaFho2ZmnQ9eYVmPCQtU3F2aXOLfUQYFCdOcX+BgH9/gImWmHQ8YV07IhYZLEJMT2qKfUQYFCpXgZCNiIeHiIyRj2w5Mi4cFBESFx0jN2OIfUQXFCxfjJiKfHt7e3t7dl01FRUUEhESEhIWL2KIfUQYFS1fi5aGeHZ2dnZ2c2A9ERISEREREREUKld4bz0XFChSeIWAe3p6enp6d2VC"}],"리버렐리오":[{"w":77,"v":"SlRUVFVVTDciK1h8dEEdN1A9IxosR0owGzJihHNAMFZrb3NxWT1FbXZjcohvPCZAT1RUVVVURSwnSnp9UR8TGSg9UmBoa2pjV0MsHBNvf3+Ag4h6VCwuX4d+RSFSfVwvIEBuckUfNWqQfkU0X3Z/jpN3V12Eh29+lHlBMF54gICCh4ZtQC5QhYhYIRcrTnB/f3p2eX6AdVYxGVtoaW18lJBjMS5fh35FI1+SazUjSYGGTyE1apF+RTNdc3+UnolzfJSKcH+WekEsTmNpanaMmoFKMVCFiFgiI0l3jX9mU0tPYHiLfVAmLjM0PVmFkGUyLV+If0YkX5VzQzJVhohTJzpskX5FN2qBh5CUhXiFmopwf5Z6QSEqMTQ2TXeVg0sxUYWIWCMwY4uHXDYjHSAuTHuNajUxNzdAW4aQZTIuX4d/RiRgmYRlWnGRkGZDUnmVf0U9fJSNhH9yZnKOiXB/lXpBISw1NzlQeJaDTDJRhohYJDdtkHxHIxUTFBsya490PF5ram58k49jMi5fh35GJGGdloeCjZ2ch3Z9kZx+RUCCmIp4cmpeYoOHcH6VeUEsUWVranaMmoFKMVGFiFgkNmuPfkokFRQVHDRtj3M7hZWNh4eMf1guLl+HfkUkYJyOd2+AmJ6RhYqYnn9FPn6Xj4SAeWlhfYRufZN4QTZxjo+HhouLcUIvUIWHWCIsXIiNaUUvKCw8WoKKYzGNlnxlXV1TPCUuX4d+RSRglnhMPV2Kk3ddZ4WZf0Y1YnuBgX91Zl5yd2d1h248OHiSgmhdXFtLMCpQhYdXIR9Aa4iFcmJbX22AiHJHI42OYz8xMC4pJjRhh35FJGCVcj8uUoWKWzJDcZN+RiY4TWBrbWZfYG5yanN8Yzc3eY1uQzEvMC0mLFOFh1chFyVBYnaAiY+LgnpoSSoYjo9mQjY3Oz9CR2WIfkUkYJZ4TDxciYhQIjVqkH5GHR43XniAfnx+hIWEiIlrOzh5jm9GNTU4Pj1AW4aHVyETFiEyRmGHnY1qTDYlGBOQm4VybG5ydG9gbIl+RSNgm411bH6Xi08hNWqQfkUaFS1VcHl5eXl6e4GRmHZAOXqViXNrbHB0bF9oh4dXIRMTFBchP3eZf0wnGBUTE3+Pi4aEhIN+c2FtiX5FIlWMjIaDh458Rh80apF+RRoVK1BpcXBvb3Bxe4+ZeEA1a4iLhoSEg4FzYmmIiFcnJistLTFJepqCVDYtLSwqVmFhX11aV09GR2aIfkUePF5hYF9fYVQzGzRqkX5FGhYzZIaOh4OBgoKGjo5vPCpKXGFfXltYUkZDXIeIWDNKWV5eYG2KnI5zYl5eXFUpLS0sKygmIyIzYYd/RRogLC4uLS0tKR0XM2qRf0YbFzhulJWEenZ3d3h4dl43HiUsLS0sKickICpThodYPGN4f3+AhIySjoWAf4B9cxMTExISERERFCxfh39GGBITExMTExMSEhUzaZB+RRsXOXGWmYmAfX19fX17Z0AcExMTExISERERIU+FiFg1TVtfX2BgYF9gYGBgYV9XEREREREREREUKFR3cD8XERERERESERERFC9dfm49GRYzYoOLhYKBgYGBgH9rRR0REREREREREREfRnV4TiUkKCkpKSkpKSkpKSkqKSc="}],"소다":[{"w":31,"v":"ERISEyE+X2tOJRQSERESHjlER0ZHRkM1LUZ2hmIxFhEREhQpVoWVbDIWEREREi1mfHx3d3VwVjxMfY5oMxYRERIWMGKQnng9HBIRERI0epKDb21rZk85TH6PaTQWERITGz5zmKKDTiYUEhESNoCTbEI8PDovLEl+kGo1FxMVHDNeh5idkWo9HxYTEzZ/jlggGBgYFyJHf5JvPiEiLkBggIl8fIqCZEQwJBs3fo1UGxMTEhIfR4CYgmFFQFtyhYVsTEpof4N1X0UqOX6NVBsTEhERH0eAnZJ+Yll+joVoRi4sQWB/joNjODt/jVUbExITEyBHf5mHak5MbGxTPjxIT0Q8TWlwWjQ6f45XHhcXGRsmSn+SckUoKTkyIihKdYVfLR8vOzMiN4CSaDs2OTw9QFaBj2k2GBkdGxcmT4KVaS0XGh0bFzZ/mIVta21vaWBkg5BpNBYhIiIiMlmHmXA4IyIiIB02eJORiYaEf3JiZIOQaTQWXWFhYWl9lZ6JbGFhYFlGMkhXW1lWU05EQVWAj2k0FoKIiIiJi46PjYmHh4d9YCkYGxwbGhkYGCNIfo9pNBZeYmJiYmJiYmJhYWFhW0cgERESEREREREeRn6PaTQWLS8vLy8vLy8vLy8vLywlFxERERERERERHUN4iGMyFg=="}],"루마니":[{"w":45,"v":"N2J9gYKCgoKDhoqGaTkaKzpCQkJCQjwuJEd6fFEjGis6NiUXERERERMoU3+DNV12e3x8fHx9hJSXd0AcSmt5dXJ0eW9RMkyChFUlJUprZD8fERERERMpWIeKL1Jna2xra2ttd5CaekEdW4eQfXN6joxmOk6EhlcmKlyIfk8kEhERERMqWYiLNmB7fn18e3t9g5SXdkAdYI2KYkxchpJsPU6EhlgnLGGQhlMmEhERERMqWYiLQHeZlYmCgYGBgoV/ZDgcYIuBTDBEe5FsPU+EiWI3MmOQhlMmEhERERMqWYiLQnyekntvbGxsbW1oVTQdYIuASSs/eZBsPU+FkXlaQmaQhlQmEhERERMqWYiLQnudloV8enp6e3p2ZEAhYIuASSo/eZFsPU6GmpKBUWqQhlQmEhERERMqWYiLPnGRko2KioqKioqGc0klYIuASSo/epFsPU6GmIpzS2mQhlQmExISEhUrWoiLQGF1eHd3d3d3eHh1aEstYYqBTTBEfJFsPU6FjWtEOGSQiFoxICEjJyk5XomLVmVrbGtra2tsbGxrZ11DZIyIYEpZhZNsPU6Eh1stL2KRkG9RR0pPVFVVZ4mLdoGCgoOFiIiGgoGBgXxbZYyVgXZ9k5NrPE6DhVYlK2CQmYyAe31/gXttboqLWmNjZG6DmZeBbGNjY19IWn+Pi4iKj4VhOE2DhVYmKFV/jYuHg312bmFaaYmLJCYmKTtmj4xhOScmJiUgO1NfX19fYFhBLEyDhVYmHjlRWVlWUUlANSs2XYiLFBUVGC1djYhZKxYVFRUUHCMmJiYmJiQeHkqDhVYlFBshIyQjIh8dGhgsWoiLERERFCpbi4dWKBMRERERERERERERERERGEmBg1UlEREREREREREREhQqWIeKERISFChXhIBSJxMRERERERERERERERERGEV6fFAjEREREREREREREhQoVH+C"}]};
  const BLCL0 = {"스노우 화이트 : 헤비암즈":[{"w":128,"v":"ERERERYsT1k9IRERERERERovR0IjERERERERERERERERGSpIXGlvcWxiUzkhFBERERIUGSUtNGN4bEYwKjhZgmg8FRITHC1ESUIxGRIZM315UBwTHTJLTk9PTk5PT05OPCcVEhISERERERERERERERMUGTBgZDgaIEJvdGZtgFARERERGkOClGIvERERERERJVOJfzoRERERERERERERERUtWImUlJKSk5WSdkEdEREREhYoTWJoiZmQdGVZWm6bekUWEho3ZIqRhWYvGhs6ko5dHhUrWY6UkpCQkJCQj45pPBYSERERERISEhERERERGCEuSoSJVTEzWI6TfYKYXhEREREcS5CgcDoTEREREREoW5eMPhERERERERERERERIk6JmHpcSkhSa4uZbTsUERERFjNwkZOYmpmUkIF0cpx6RRcUMGCUlJCTlm02IDmTj18fFS5hm5yFdnV1dXRzc1YzFRISEhETFRcYEhEREREuVn+Km52PgGxzkpR8gZldEREREitem6WBTBgSEREREilcmY4/EREREhIQERISEREqXZeQVi0iISdDcp19RxYSEREUJEZhcH+Fg3hjUlRtnHpFFhhJepRkWW2RjVItOZSPXh4VLmKdnHRbWVlZWVlXPyUSEhIRERQtREsfFBEREipLbXR8fXZvYW6RlHyBmV0RERMeSnmfoJBoMBgSERETKVyZjj8RERESEhAREhIREilblpFcNCclLUl2nXtGFRERERIXLEtugIWDeV06PWibe0YYHlyHhDkqSICbZjo5lJBeHRQuYp6ff2tqampqaWVDJBESERESFkBodCgVERETHzNNand3a09KZZKVfYKZXRQZIj10kpKJlYhcLBwWExMpXJmPRRoaGhoaGhoZFhITIEqFmYVqVVFfd5KXaDYTERERERQzY5WSjpGXik09Z5yAUCYlaIlwIxQzb5xxRDqUkF4dFC5inqWakpKRkpKRjFosERERERIWQ257KBQRERMVIkF/kI9+RURnl5V9gpldJz9bg5WFW0NvkZNvTjIdFClcm5lqTk1NTU1NTUEsFRIWKUt3ipGTkZKOg2U5HBERERESFUV5mFtCU4ObaVBmnZZ8WzNuimkhEi9pm3RIO5SQXh0ULmKdnHNaV1hYWFdVOiERExIRERIgLDAWExIQERtAepaOjpeIgIyjl32CmV1Ba4mNeFYvIkBlhY1+WiwXJlSNkoN9g4aBfHl4Yz8ZFhsjMEdYZGprZ15ROykdGBMRERIVRHmaZE1bhZxnTmaemYJiM2uJbSMUMW2bckY6lJBeHRQuYp2cdFtZWllZWVdCKRQSEREREBQYGRIRERERI1KOjWJhjJiEhZuWfYKZXUBmeWVHLBcTIDdVcXRZKhUeO19laHiToIlyZmVUNxonQE1OVFxjZ2hlX1hQTkc4GxMRERQ2ZpGBd3yNhVFCZp2NbEcqYoh9LR48eJpqPjqUkF4dFC5gmp2GeHd3d3Z2dVk2FhERERERFBcYExIREREoW5WERUOAmXp2k5V9gpldJDI1IxkTEBATFhwrODAZERMYHiAnSH+bazshIR0YGT50kI+PkZOWl5SSkI+PhGUlFhIREyFDdZminYtcMTVnm3xIGxtSg5NHOFSIlFkxOZSQXx0UKVWIjo6Ojo+Ojo6Maj4WERISERMfKi0YExIRECZYlIdJRoGVbWmPlH2CmV0VFxgWFRQTExQVFhcZGBQRERETExtAe5llMRMTExIWNWB3d3d6iJuhj393d3dtVSIUERIXHyg7e5WHWTowQWqbekUXFTptmYqCi5p+QCM6k49eHRIZKDg7Ozs6Ojk5OjovIRMTEhESF0RvfCkWEhESH0mFl3x7lYtcXo+UfYKZXTM+P0A/P0BAQEBAQEA8MyYuNDQ0OVWFnHRLMzQ0MCsnND09PUNhj51zTz09PTguGRIQFjJSY2qOnZV8b2ZldJ16RRYUJEVvg4aBc0klHTmTj14fITE8QUFBQUFBQEBAQT42KBUREREWPGBrJRQRERIXLlZ8gYF8WT9VjpR9gpldW3J0dHNzc3Nzc3N1dGtZQVhoaGhqepOgi3VoaGhgTSMZGBgYIUmGmWEwGBgYFxYTEREXO2iAgYqMhnx1Z2R0nXpFFhMXJT1VW1RBIhUaOZOPXiI2WGtsa2tra2xsa2tsbGBGGBERERQnOj8bEhERERIbLUxbW0wtKlCOlH2CmV1ykZOSkZGSkZKSkpOSh3FVepOTkpOUl5iWlZOTk4hqKBYREREcRoSZXioRERAQERERERUsUmVjYFpTSj4vPWqce0UVEhITFRscGhYSERo5lI9dJEZ4k5OTk5OTlZSTk5WUg14bEREQERMUFRIRERERERIUGB0eGRQiT42SfIKZXTxJSUlJSUlJSUlJSUhEPDNIVlZWVlZXV1dWVlVVT0AeFBEQERxGhJlfKxMREREREREREhUaHR0cGxoZFxUwZpt6RBUSERESEhMSEhEQGjmUj18iLUVSU1NTU1NTU1NTU1NMORgREBERERESERERERERERESExIRESBKg4h3gZldHiEhISEhISEhISEhIiEeGyInJycnJycnJycnJiclIBUSERIRGThmdUokEREREREREREREREREREREREQEidPdl43FBESEhEREREREBEYL3FuShwbISUmJiYmJiYmJiYmJyQdExISERERERERERERERERERERERERGS9MUFBgdEk="}],"메이든 : 아이스 로즈":[{"w":128,"v":"LjMzMzIsLkF1aWBpgFInERQjN0pLOycUEiVPgHU3EhQkVXFwb3BwcHBwcGg4HRISEBARERERERERERERERYkOElJPCcWFzRmhF0wERATHS5GSkIwGRIZM315TxsSERERERs0VFg4HREREREREBERERMhOVRVVlZXV1dXVlRAKBNmb3BvcV9PUpaEdXyXXioTH0pzkJF5UCIVKlyXij8SFS96oZuTk5OSkpKSh0QhEhEPEBEREhISERERERESIkZ2jY96UiQcPHmcbTYQERs3ZYyRg2UvGRs7k41cHBMRERERI1GMkVgoEREREREQEREREy9ci5KRkpOTk5SXlm0+F46Xk5Gcg2NUl4V1fJdfLBtGfJaRj5V+SxwqXJmLPxIVL3yYeFFJSEdHR0dDJhcREBEQERMXGRYREREREhZCdJqPkJSMTSo8eJ1uNxASM2OUlZGTlWs0HjmTjVscExEREREpW5icYy8RERERERARERETJkVobGxsbmxseI6edUEWlY13bJaGZ1WYhXV8l14vKWyLgVpWeohwKy1cmYw/ERUufJh1Rz49PT09PTolFxARERESGkFKORkSEhITH16HhVhbdpR4QUF5nW43EhhKe5NjWGyQjFAsOpSNXBwTERESEzhtoKFzPxYREBERERERERMiOlRXWFhYV1doh6B3QhaVgl5MjYduX5mFdXyXXjQ4hYxmLSlahIk5MlyajD4RFS58nodnYWFhYWFhWzsfERESERIgZHJVHxISEhUrc4tmLDBYjpFUSXmdcDwZHlyGgzgpR3+aZDo7lI5cHBIREhYhVIKdnoZcKBUREBERERERFCdHaW1tbGxrbHiNnnVBF5V/VkKKj4B0nYZ1fJdeOkWQhVQbFkN5l0U3XZqLPhEWLnadmZWUlJSUlJSLVikTEhISEyFqeFkgExERFzl+hkwbHEWDl19QeJ58UTEnaIlvIxU0b5tvQzuUjlwcExQZJEN4kYmJk35NJxoVEREREREUM2Wan5eSkZGSkpORaz0WlX9WQoqcnpyniXd9l188SpODUBgUQHiaSjlcmYs/FBkpVGxqampqampqamRDJRUTERERFSgwJxUSERIZQICDSBkZQH6YZVR4oZ+UfzhuiGYhFDFsmnNGO5SOXB0XKUNjjJR5SUR1lI5mRy0ZEhERERQ0Z5yWa1FQUVFRUVA9JxSVflZDjJSKg6CHd3yYXzpHkYVTGRRDephHOF2Zi0EiPFVmbW1tbW5ubm5ubGBILBURERERFhkXEhESEhg6foZMGhtDgZdiU3igkntiMGqIaiIVNG+bcEQ7lI5cHhxIc42NckwmIkduiY14UCETERERFDNnnphxWVlaWllZWEgvFpV/WEWNinRmmYZ2fJhfNz2Jil8iHVGCkD00XZmLQi5Ze4CAgYGBgYGBgYGBgGY/FxIREREWGBYSERISFTB3ilwiJE6KlFlMeJ59VDUkYYd6Kx0+eptoPTuUjlweG0hsd2BBJxYUJD1bdXBPIBMRERETMmWbmoZ7fX17eXh4Y0AZlIRiUJCFZ1aXhXV8l18xLXqPczw3a4t+MC9cmYpDMFyAiouJh4aGhoaGhoaFakIYEhISFSgtJRYTEhEUJGqNeDk9ZJWJSkJ4nW44FBpSg49FN1WLlloxOpSOXB4WKDMvHxcTExMTFh4rNCsWERISERMtWIeMj5aio5eOi4tzSBmSmI+Hn4hmVJeFdXyXXiwfVoaTgn+SiFohK1yZij8XICxCRzknJCQjIyMjIyMgGhIRERIhaXlZHxUSEhQbT4CYf4OQlWIzPHidbjgTFT1vmY2Cipt+QCM6lI5cHRMWGRgWFRQUFBQUFRcZGBMRERERERklMzQ/YpOYaUQ0NC0hFGx2dXN5ZlNSl4V1fJhfKxYvWXiFhXtfNBcpXJmLPhIWKl1pRRsSEhISEhISEhISEhIREh5baE4dExISEhQwVnuEhXtlNyI8eJ1uOBMSJUdvhIV/cUglHTqUjlwgJTdAQEBAQEBAQEBAQEA6LBQRERMgLjg7O0VmlZpuSjs7OTIoPUNEREQ6OlCWhXV9mF8qERcvSFtcTDQcEylcmYw+ERYyeYlZIhgXFxcXFxcVEhESEhERGDc+MRcSEhIRERouSVtaTDUbGTt4nW44ExEWJT1VW1M+IRYbOpSOXCM7YHRzc3Nzc3Nzc3R0c2dLGRERFjZXaGdnbYGcoIZxaGdnXEcTFBQUFBQlTZSEdXyXXysRERQYHBwYFBMUKl2ZjT8RFjN+lGo5MTExMTExLyQXERERERARExQUEREREREREhQWHBwZFRIXO3idbjgTERESFBocGxUREhw6lI5cJUh4kpKSkpKSkpKSkpKRgl4cERIaSHqTkpKTlpmamJWTk5OCYBERERERESFHh3pxfJdfKhARERITExIREREpXZmLPxIWM3ufmI6Mi4yMjIyEVykSEBISERERERERERERERERERITFBMSERc7d51uNxEREREREhMSEhERGzuTjVwgKj1HSElJSUlJSUlJSUhBMRYRERUuSlhYWFhYWVlZWFhZWE48ERERERERGS1OSUteckkjERERERERERERECJIdWoyERQnVnBvbm1tbW1tbWhHJBEREhERERERERERERERERERERERERERFjBcd1UtEREREREREREREREZMHFtSRwZHyEgISEhISEhISEhIh8aEhEREhskKCgoKCgoKCgoKCgoJR8="}]}; /* 잘린 이름의 보인 부분(같은 화면들에서) */
  const NH = 16, FONT = 'bold 40px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  const DISP = {}; ALL.forEach((n) => { const k = n.ko.replace(/ \+$/, ''); (DISP[k] = DISP[k] || []).push(n); }); /* 게임 화면 이름(애장품 + 없음) → 니케 */
  const dispOf = (n) => n.ko.replace(/ \+$/, '');
  const idOfDisp = (k) => { const L = DISP[k] || []; const tr = L.find((n) => n.tr); return (tr || L[0] || {}).id || null; }; /* 이름만으로는 애장품 여부를 모름 → 기록 별명처럼 애장품 버전 */
  const DEL = {}; Object.keys(DISP).forEach((k) => { DEL[k] = new Set(DISP[k].map((n) => n.e)); });
  let BLQ = [], blRun = 0, blMsg = '';
  const lmGet = () => { let m = null; try { m = JSON.parse(localStorage.getItem(LOGM) || 'null'); } catch (e) { /* 없음 */ } return m && m.nm && m.pt ? m : { nm: {}, pt: {}, cl: {} }; };
  const lmSave = (m) => { try { localStorage.setItem(LOGM, JSON.stringify(m)); } catch (e) { /* 용량 초과 */ } };
  const b64 = (a) => { let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(Math.max(0, Math.min(255, Math.round(a[i])))); return btoa(s); };
  const sigC = new Map(), memSig = (m) => { let r = sigC.get(m.v); if (!r) { r = { w: m.w, v: unb64(m.v) }; sigC.set(m.v, r); } return r; };
  const unb64 = (s) => { const t = atob(s), a = new Float32Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };

  /* 이름 칸 → 글자 모양(높이 NH로 맞춘 잉크 진하기) */
  function inkSig(g, W, H, dark) {
    let mn = 255, mx = 0; for (let i = 0; i < g.length; i++) { if (g[i] < mn) mn = g[i]; if (g[i] > mx) mx = g[i]; }
    if (mx - mn < 40) return null;
    const t = (mn + mx) / 2, ink = (x, y) => (dark ? g[y * W + x] < t : g[y * W + x] > t);
    let x0 = W, x1 = -1, y0 = H, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ink(x, y)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0 || y1 - y0 < 4) return null;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, w = Math.max(4, Math.round(bw * NH / bh)), v = new Float32Array(w * NH);
    for (let yy = 0; yy < NH; yy++) for (let xx = 0; xx < w; xx++) {
      const ya = Math.floor(y0 + yy * bh / NH), yb = Math.max(ya + 1, Math.ceil(y0 + (yy + 1) * bh / NH)), xa = Math.floor(x0 + xx * bw / w), xb = Math.max(xa + 1, Math.ceil(x0 + (xx + 1) * bw / w)); let s = 0, k = 0;
      for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { s += dark ? 255 - g[y * W + x] : g[y * W + x]; k++; }
      v[yy * w + xx] = s / k;
    }
    return { v, w, ink: bw };
  }
  const rCache = {};
  function rendered(txt) {
    if (rCache[txt]) return rCache[txt];
    const c = document.createElement('canvas'); c.width = 1000; c.height = 80; const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 80); g.fillStyle = '#000'; g.font = FONT; g.textBaseline = 'middle'; g.fillText(txt, 10, 40);
    const d = g.getImageData(0, 0, 1000, 80).data, gg = new Float32Array(80000); for (let i = 0; i < gg.length; i++) gg[i] = d[i * 4];
    return (rCache[txt] = inkSig(gg, 1000, 80, true));
  }
  function pear(a, b, n) { let sa = 0, sb = 0; for (let i = 0; i < n; i++) { sa += a[i]; sb += b[i]; } const ma = sa / n, mb = sb / n; let ab = 0, aa = 0, bb = 0; for (let i = 0; i < n; i++) { const x = a[i] - ma, y = b[i] - mb; ab += x * y; aa += x * x; bb += y * y; } return aa && bb ? ab / Math.sqrt(aa * bb) : 0; }
  const rsmp = (a, w) => { const v = new Float32Array(w * NH); for (let y = 0; y < NH; y++) for (let x = 0; x < w; x++) v[y * w + x] = a.v[y * a.w + Math.min(a.w - 1, Math.floor(x * a.w / w))]; return v; };
  function txtSame(o, r) { if (!o || !r) return -1; const ra = Math.log(o.w / r.w); if (Math.abs(ra) > 0.3) return -1; const w = Math.round((o.w + r.w) / 2); return pear(rsmp(o, w), rsmp(r, w), w * NH) - Math.abs(ra) * 0.5; }
  function txtPart(o, r) { /* 잘린 이름: o가 r의 어느 부분과 같은지 */
    if (!o || !r || o.w > r.w * 1.05) return -1; let best = -1; const b = new Float32Array(o.w * NH);
    for (let dx = 0; dx <= r.w - o.w; dx++) { for (let y = 0; y < NH; y++) for (let x = 0; x < o.w; x++) b[y * o.w + x] = r.v[y * r.w + dx + x]; const s = pear(o.v, b, o.w * NH); if (s > best) best = s; }
    return best;
  }
  /* 흘러가는 긴 이름: 두 모양이 서로 다른 위치를 보여도 겹치는 부분(짧은 쪽의 60% 이상)끼리 비교 */
  function txtOverlap(a, b) {
    if (!a || !b) return -1; const mn = Math.min(a.w, b.w), need = Math.round(mn * 0.6); let best = -1;
    for (let dx = -(b.w - need); dx <= a.w - need; dx++) {
      const x0 = Math.max(0, dx), x1 = Math.min(a.w, dx + b.w), w = x1 - x0; if (w < need) continue;
      const va = new Float32Array(w * NH), vb = new Float32Array(w * NH);
      for (let y = 0; y < NH; y++) for (let x = 0; x < w; x++) { va[y * w + x] = a.v[y * a.w + x0 + x]; vb[y * w + x] = b.v[y * b.w + x0 + x - dx]; }
      const sc = pear(va, vb, w * NH); if (sc > best) best = sc;
    }
    return best;
  }
  function blElem(D, f, s, y) {
    const hs = [], X0 = Math.round(f.ox + BLG.ix[s] * f.s), Y0 = Math.round(f.oy + (y + BLG.iy) * f.s), X1 = Math.round(f.ox + (BLG.ix[s] + BLG.iw) * f.s), Y1 = Math.round(f.oy + (y + BLG.iy + BLG.ih) * f.s);
    for (let yy = Math.max(0, Y0); yy < Math.min(D.H, Y1); yy++) for (let x = Math.max(0, X0); x < Math.min(D.W, X1); x++) { const p = (yy * D.W + x) * 4, [h, sat, v] = hue(D.d[p], D.d[p + 1], D.d[p + 2]); if (sat > 0.5 && v > 0.35) hs.push(h); }
    if (hs.length < 15) return null;
    hs.sort((a, b) => a - b); const h = hs[hs.length >> 1];
    return h >= 270 && h < 335 ? 4 : h >= 335 || h < 15 ? 1 : h < 45 ? 3 : h >= 95 && h < 170 ? 2 : h >= 185 && h < 250 ? 5 : null;
  }
  function blPort(D, f, s, y) { /* 초상화(아래 속성 아이콘 쪽은 뺌) */
    const x = f.ox + (BLG.px[s] + BLG.pw * 0.04) * f.s, yy = f.oy + (y + BLG.ph * 0.02) * f.s, w = BLG.pw * 0.92 * f.s, h = BLG.ph * 0.8 * f.s, asp = h / w, gh = Math.max(8, Math.round(SA_GW * asp));
    return { g: grid(D.d, D.W, x, yy, w, h, SA_GW, gh), asp, gh };
  }
  function matchBL(cg, el, mem) {
    const out = [];
    ports.forEach((p) => {
      if (el && !(ELS[p.c] && ELS[p.c].has(el))) return;
      let best = -2;
      for (const wf of [0.9, 0.75, 0.62, 0.52, 0.44]) for (const yo of [0, 0.04, 0.08, 0.12, 0.17]) for (const xo of [-0.1, -0.05, 0, 0.05, 0.1]) {
        const w = PW * wf, h = w * cg.asp; if (yo * PHh + h > PHh) continue;
        const sc = corr(cg.g, pGrid(p.S, (PW - w) / 2 + xo * PW, yo * PHh, w, h, SA_GW, cg.gh)); if (sc > best) best = sc;
      }
      (mem.pt[p.c] || []).forEach((L) => { if (L.gh !== cg.gh) return; const v = unb64(L.v); const sc = corr(cg.g, { v, m: new Uint8Array(v.length / 3).fill(1) }) + 0.05; if (sc > best) best = sc; });
      out.push({ c: p.c, s: best });
    });
    return out.sort((a, b) => b.s - a.s);
  }
  const thumb = (D, f, x, y, w, h, k) => { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(D.cv, f.ox + x * f.s, f.oy + y * f.s, w * f.s, h * f.s, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); };

  /* 한 칸 판별 → { id, how: 'name'|'port'|'mem'|'', sug: [후보 id], o(이름 모양), cg(초상화), el, dead, ps(초상화 점수표) } */
  function blCell(D, f, s, i, dead, mem) {
    const y = BLG.row(i), el = blElem(D, f, s, y);
    const X = Math.round(f.ox + BLG.nx[s] * f.s), Y = Math.round(f.oy + (y + BLG.ny) * f.s), W = Math.round(BLG.nw * f.s), H = Math.round(BLG.nh * f.s), g = new Float32Array(W * H);
    for (let yy = 0; yy < H; yy++) for (let x = 0; x < W; x++) { const px = X + x, py = Y + yy; g[yy * W + x] = px < 0 || py < 0 || px >= D.W || py >= D.H ? 255 : (() => { const p = (py * D.W + px) * 4; return 0.299 * D.d[p] + 0.587 * D.d[p + 1] + 0.114 * D.d[p + 2]; })(); }
    const o = inkSig(g, W, H, true), names = Object.keys(DISP).filter((k) => !el || DEL[k].has(el));
    const nameScore = (k) => { let sc = txtSame(o, rendered(k)); (mem.nm[k] || []).concat(BLNM0[k] || []).forEach((m) => { const t = txtSame(o, memSig(m)) + 0.05; if (t > sc) sc = t; }); return sc; };
    const T = o ? names.map((k) => ({ k, s: nameScore(k) })).sort((a, b) => b.s - a.s) : [];
    const cell = { el, dead, o, fs: f.s, how: '', id: null, sug: [], nm: thumb(D, f, BLG.nx[s] - 2, y + BLG.ny - 2, BLG.nw + 4, BLG.nh + 4, 1.6), pt: thumb(D, f, BLG.px[s], y, BLG.pw, BLG.ph, 0.7) };
    cell.cg = blPort(D, f, s, y);
    const m0 = T[0] ? T[0].s - (T[1] ? T[1].s : 0) : 0;
    if (T[0] && ((T[0].s >= 0.4 && m0 >= 0.12) || (T[0].s >= 0.6 && m0 >= 0.08))) { cell.id = idOfDisp(T[0].k); cell.how = 'name'; cell.ts = T[0].s; return cell; }
    /* 긴 이름이 칸을 채우며 잘림: 보이는 부분이 어느 이름의 일부인지(같은 속성 안에서 뚜렷하게 1등이면 그 니케) */
    if (o && o.ink / f.s >= 95) {
      const Pt = names.map((k) => { let sc = txtPart(o, rendered(k)); (mem.cl && mem.cl[k] || []).concat(BLCL0[k] || []).forEach((m) => { const t = txtOverlap(o, memSig(m)) + 0.05; if (t > sc) sc = t; }); return { k, s: sc }; }).sort((a, b) => b.s - a.s);
      if (Pt[0] && Pt[0].s >= 0.4 && Pt[0].s - (Pt[1] ? Pt[1].s : 0) >= 0.07) { cell.id = idOfDisp(Pt[0].k); cell.how = 'part'; cell.ts = Pt[0].s; return cell; }
    }
    /* 이름이 잘렸거나 애매: 이름 일부 비교 + 초상화 */
    const P = matchBL(cell.cg, el, mem), part = {};
    if (o) names.forEach((k) => { const c = (DISP[k][0] || {}).bl; if (!c) return; const sc = Math.max(txtPart(o, rendered(k)), T.find((x) => x.k === k).s); if (!(c in part) || sc > part[c].s) part[c] = { k, s: sc }; });
    const tBest = Math.max(-1, ...Object.values(part).map((x) => x.s));
    const comb = P.map((p) => ({ c: p.c, ps: p.s, ts: part[p.c] ? part[p.c].s : -1 })).map((x) => Object.assign(x, { s: x.ps + (o ? Math.max(0, x.ts - tBest + 0.15) : 0) })).sort((a, b) => b.s - a.s);
    const top = comb[0], sec = comb[1];
    const kOf = (c) => (part[c] ? part[c].k : dispOf(pickVariant(c) || { ko: '' }));
    cell.sug = comb.slice(0, 4).map((x) => idOfDisp(kOf(x.c))).filter(Boolean);
    const textOk = !o || (top && top.ts >= tBest - 0.08); /* 보이는 글자와 어긋나지 않음 */
    if (top && !dead && top.ps >= 0.55 && top.s - (sec ? sec.s : 0) >= 0.08 && textOk) { cell.id = idOfDisp(kOf(top.c)); cell.how = 'port'; }
    return cell;
  }
  async function blRead(files) {
    if (st.ltab !== 'add') { st.ltab = 'add'; save(); }
    const run = ++blRun; blMsg = '전투 기록을 읽는 중…'; renderLog();
    await loadPorts();
    const batch = [];
    for (const file of files) {
      blMsg = '전투 기록을 읽는 중… (' + (batch.length + 1) + '/' + files.length + ')'; const m = $('#lg-blm'); if (m) m.textContent = blMsg;
      await new Promise((r) => setTimeout(r, 0));
      let D; try { D = await imgData(file); } catch (e) { continue; }
      batch.push(blProcess(D, file.name || '붙여넣은 이미지'));
      if (run !== blRun) return;
    }
    BLQ = batch.concat(BLQ); /* 이번에 올린 것을 위에, 올린 순서대로 */
    blMsg = ''; renderLog();
  }
  /* 같은 전투인지: 전투불능 칸과 딜·받은 피해·회복 막대 길이(기준 px)가 거의 같으면 같은 화면 */
  const SEEN = [];
  const blSig = (R) => [R.mine, R.opp].map((o) => o.dead.map((d) => (d ? 1 : 0)).join('')).join('') + '|' + [R.mine, R.opp].map((o) => o.dealt.concat(o.taken, o.heal).join(',')).join(',');
  const sameSig = (a, b) => { if (!a || !b || a.indexOf('|') < 0 || b.indexOf('|') < 0) return a === b; const [da, va] = a.split('|'), [db, vb] = b.split('|'); if (da !== db) return false; const x = va.split(',').map(Number), y = vb.split(',').map(Number); return x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) <= 2.5); };
  /* 화면 한 장(이미지·게임 화면) → 판별 결과 q. al: 이미 찾은 창 위치(없으면 찾음) */
  /* 창 윤곽만 비슷한 다른 창을 거름: 10칸 중 7칸 이상에서 속성 아이콘 색이 보여야 전투 기록 */
  const blReal = (D, f) => { let k = 0; for (let s = 0; s < 2; s++) for (let i = 0; i < 5; i++) if (blElem(D, f, s, BLG.row(i))) k++; return k >= 7; };
  function blProcess(D, name, al, noCommit) {
    al = al || alignTo(D, RDLG, null, true);
    if (al.sc >= 0.6 && !blReal(D, al.f)) return { name, err: '전투 기록 창이 아닌 것 같습니다(니케 속성 아이콘이 보이지 않음).' };
    if (al.sc < 0.6) return { name, err: '전투 기록 화면을 찾지 못했습니다 (일치도 ' + Math.round(al.sc * 100) + '%).' };
    const f = al.f, R = readResult(D, al), mem = lmGet(), q = { name, hash: blSig(R), L: [], R: [], cells: { L: [], R: [] } };
    ['L', 'R'].forEach((sd, s) => { for (let i = 0; i < 5; i++) { const c = blCell(D, f, s, i, (sd === 'L' ? R.mine : R.opp).dead[i], mem); q.cells[sd].push(c); q[sd].push(c.id); } });
    const dl = R.mine.dead.filter(Boolean).length, dr = R.opp.dead.filter(Boolean).length;
    q.win = dl === 5 && dr < 5 ? 'R' : dr === 5 && dl < 5 ? 'L' : null; q.winAuto = q.win;
    if (noCommit) return q;
    if (SEEN.some((h) => sameSig(h, q.hash))) q.dup = true; /* 딜량 막대는 저장하지 않고 이번에 열어 둔 동안만 기억 */
    else if (q.win && q.L.every(Boolean) && q.R.every(Boolean)) blCommit(q, true);
    return q;
  }
  /* 인식 모드: 게임에서 연 전투 기록 창 → 실전기록 */
  async function blWatch(D, al) {
    await loadPorts();
    const q = blProcess(D, '게임 화면 ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }), al, st.ltab !== 'add');
    if (q.err) return;
    if (st.ltab !== 'add') { searchDeck(q.R, true); return; } /* 기록 검색: 오른쪽(상대) 덱으로 검색 */
    if (!q.dup && BLQ.some((x) => !x.err && !x.added && sameSig(x.hash, q.hash))) { watchLog('이미 읽은 전투 기록입니다(실전기록에서 확인을 기다리는 중).'); return; }
    BLQ.unshift(q); BLQ = BLQ.slice(0, 20); renderLog();
    const need = q.L.concat(q.R).filter((x) => !x).length, deck = (a) => a.map((x) => (x ? nameOf(x) : '?')).join(' ');
    if (q.dup) watchLog('이미 기록한 전투입니다.');
    else if (q.added) { WATCH.added = (WATCH.added || 0) + 1; watchLog('인식 완료 · 기록함: ' + deck(q[q.win]) + ' > ' + deck(q[q.win === 'L' ? 'R' : 'L']), true, 'ok'); }
    else watchLog('전투 기록을 읽었습니다. ' + (need ? '확인이 필요한 칸 ' + need + '개' : '') + (need && !q.win ? ', ' : '') + (!q.win ? '승패 선택' : '') + ' — 실전기록에서 골라 주세요.', true, 'w');
  }
  function blCommit(q, auto) {
    const w = q[q.win], l = q[q.win === 'L' ? 'R' : 'L'], L = logGet(), t = Date.now();
    L.recs.push({ w: w.slice(), l: l.slice(), m: '', t }); logSave(L); q.added = t; q.auto = auto; SEEN.push(q.hash);
    /* 기억: 이름을 못 읽었는데 사람이 고른 칸은 그 이름 모양을, 살아 있는 칸에서 초상화가 약했으면(스킨 등) 그 모습을 */
    const mem = lmGet();
    ['L', 'R'].forEach((sd) => q.cells[sd].forEach((c, i) => {
      const id = q[sd][i], n = id && id[0] !== '?' ? E.get(id) : null; if (!n) return;
      const k = dispOf(n);
      /* 이름 모양: 잘리지 않은 이름이고, 기억해 둔 모양과 아직 많이 다르면(해상도·글꼴 차이) 하나 더 기억(이름당 2개까지, 0.8 미만일 때만) */
      const clip = c.o && (c.how === 'part' || (c.o.ink / (c.fs || 1) >= 95 && txtSame(c.o, rendered(k)) < 0.3)); /* 칸을 채운 채 전체 이름과 안 맞으면 잘린 것 */
      if (c.o && !clip && txtSame(c.o, rendered(k)) > 0.2) {
        const best = Math.max(-1, ...(mem.nm[k] || []).concat(BLNM0[k] || []).map((m) => txtSame(c.o, memSig(m))));
        if (best < 0.8) { const A = mem.nm[k] = (mem.nm[k] || []).slice(-1); A.push({ w: c.o.w, v: b64(c.o.v) }); }
      }
      if (clip) { /* 잘린 이름: 보인 부분을 기억(3개까지) */
        mem.cl = mem.cl || {};
        const best = Math.max(-1, ...(mem.cl[k] || []).concat(BLCL0[k] || []).map((m) => txtOverlap(c.o, memSig(m))));
        if (best < 0.8) { const A = mem.cl[k] = (mem.cl[k] || []).slice(-2); A.push({ w: c.o.w, v: b64(c.o.v) }); }
      }
      if (!c.dead && n.bl) { const P = matchBL(c.cg, null, { nm: {}, pt: {} }).find((x) => x.c === n.bl); if (!P || P.s < 0.6) { const A = mem.pt[n.bl] = (mem.pt[n.bl] || []).slice(-2); A.push({ gh: c.cg.gh, v: b64(c.cg.g.v) }); } }
    }));
    lmSave(mem);
  }
  const blArr = (side) => { const q = BLQ[+side.slice(1, -1)]; return q ? q[side.slice(-1)] : [null, null, null, null, null]; };
  function blPicked(side, i) { const q = BLQ[+side.slice(1, -1)]; if (q) { const c = q.cells[side.slice(-1)][i]; if (c) c.how = 'user'; } }
  function blHtml() {
    return BLQ.map((q, k) => {
      const close = '<button class="ghost sm" type="button" data-bl-x="' + k + '" aria-label="닫기">×</button>';
      if (q.err) return '<div class="lg-bl"><div class="ar-row ar-sp"><span class="muted">' + esc(q.name) + ' · ' + esc(q.err) + '</span>' + close + '</div></div>';
      const need = ['L', 'R'].reduce((a, sd) => a + q[sd].filter((x) => !x).length, 0), lock = q.added || q.dup;
      const st0 = q.added ? '기록함' : q.dup ? '이미 기록한 전투' : need ? need + '칸 확인 필요' : !q.win ? '이긴 쪽을 골라 주세요' : '';
      const side = (sd) => {
        const cells = q.cells[sd].map((c, i) => { const id = q[sd][i];
          const inner = id ? pkCard(id, c.dead ? 'dead' : '') : '<span class="ar-pk ask"><span class="ar-pkf"><img alt="" src="' + c.pt + '"></span><em>?</em></span>';
          return lock ? inner : '<button type="button" class="lg-cell" data-slot="b' + k + sd + i + '" title="눌러서 고르기">' + inner + '</button>'; }).join('');
        const asks = lock ? '' : q.cells[sd].map((c, i) => (q[sd][i] ? '' : '<div class="lg-askr"><img alt="" src="' + c.nm + '">' + c.sug.map((s) => '<button type="button" class="ghost sm" data-bl-sug="' + k + sd + i + ':' + esc(s) + '">' + esc(nameOf(s)) + '</button>').join('') + '<button type="button" class="ghost sm" data-bl-type="' + k + sd + i + '">직접 입력</button></div>')).join('');
        return '<div class="lg-bs"><div class="lg-tm ' + (q.win ? (q.win === sd ? 'w' : 'l') : 'u') + '">' + cells + '</div>' + asks + '</div>';
      };
      return '<div class="lg-bl"><div class="ar-row ar-sp"><span class="' + (need && !lock ? 'lg-ask' : 'muted') + '">' + st0 + '</span><span class="ar-row" style="gap:6px">'
        + (lock ? '' : (q.winAuto ? '' : '<span class="ar-seg"><button type="button" class="' + (q.win === 'L' ? 'on' : '') + '" data-bl-win="' + k + 'L">왼쪽 승</button><button type="button" class="' + (q.win === 'R' ? 'on' : '') + '" data-bl-win="' + k + 'R">오른쪽 승</button></span>') + '<button class="primary sm" type="button" data-bl-add="' + k + '"' + (need || !q.win ? ' disabled' : '') + '>기록 추가</button>')
        + (q.added ? '<button class="ghost sm" type="button" data-bl-undo="' + k + '">되돌리기</button>' : '') + close + '</span></div><div class="lg-bg">' + side('L') + side('R') + '</div></div>';
    }).join('');
  }
  function blClick(t) {
    const at = (s) => { const m = /^(\d+)([LR])(\d)/.exec(s); return m ? { q: BLQ[+m[1]], sd: m[2], i: +m[3] } : null; };
    const x = t.closest('[data-bl-x]'); if (x) { BLQ.splice(+x.dataset.blX, 1); renderLog(); return true; }
    const sg = t.closest('[data-bl-sug]'); if (sg) { const [a, id] = sg.dataset.blSug.split(':'), p = at(a); if (p && p.q) { p.q[p.sd][p.i] = id; p.q.cells[p.sd][p.i].how = 'user'; renderLog(); } return true; }
    const ty = t.closest('[data-bl-type]'); if (ty) { const p = at(ty.dataset.blType); if (p && p.q) { const v = window.prompt('니케 이름이나 별명 (선택 창에 없는 니케도 됨)'); const tok = v && tokOf(v); if (tok) { p.q[p.sd][p.i] = tok; p.q.cells[p.sd][p.i].how = 'user'; renderLog(); } } return true; }
    const wn = t.closest('[data-bl-win]'); if (wn) { const q = BLQ[+wn.dataset.blWin.slice(0, -1)]; if (q) { q.win = wn.dataset.blWin.slice(-1); renderLog(); } return true; }
    const ad = t.closest('[data-bl-add]'); if (ad) { const q = BLQ[+ad.dataset.blAdd]; if (q && q.win && q.L.every(Boolean) && q.R.every(Boolean)) { blCommit(q, false); renderLog(); } return true; }
    const un = t.closest('[data-bl-undo]'); if (un) { const q = BLQ[+un.dataset.blUndo]; if (q && q.added) { const L = logGet(), j = L.recs.findIndex((r) => r.t === q.added); if (j >= 0) { L.recs.splice(j, 1); logSave(L); } const si = SEEN.indexOf(q.hash); if (si >= 0) SEEN.splice(si, 1); q.added = null; q.auto = false; renderLog(); } return true; }
    return false;
  }


  window.doroArena = { show, _test: { pip: () => WATCH.pip, pipOpen: () => pipOpen(), dbg: () => ({ txtOverlap, blCell, blElem, rendered, txtSame, txtPart, DISP, DEL, matchBL, lmGet, BLG, inkSig, loadPorts, RDLG, alignTo, readResult }), blRead: (L) => blRead(L), view: () => st.view, st: () => st, logImages: (L) => logImages(L), blq: () => BLQ, lm: () => lmGet(), readResult: (D, al) => readResult(D, al), alignTo: (D, w, crop) => alignTo(D, w === 'res' ? RDLG : DLG, null, crop), alignFrame: (D) => alignFrame(D), imgData: (f) => imgData(f), readShotSA: (D) => readShotSA(D, null), watchClassify: (D, F) => watchClassify(D, F), watchState: () => WATCH, elemOf: (D, r) => elemOf(D, r), cardRect: (f, row, i) => cardRect(f, row, i) } }; /* _test: 인식 점검용 */
})();
