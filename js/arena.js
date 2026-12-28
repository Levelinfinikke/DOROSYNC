/* DOROSYNC 아레나: 상대 덱을 넣으면 그 덱을 실제로 이긴 카운터 덱을 찾아 줌
   유저들이 올린 PvP 대전 기록이 근거. 등록은 로그인한 유저만
   기록 넣기: 게임 화면 인식(화면 공유) · 전투 기록 창 이미지 · 직접 입력
   데이터: js/arena-data.js(니케 이름·속성·초상화 코드). 탭을 처음 열 때 함께 불러옴 */
(function () {
  'use strict';
  const KEY = 'dorosync-arena-v1';
  const PH = { 0: 'Ⅰ~Ⅲ', 1: 'Ⅰ', 2: 'Ⅱ', 3: 'Ⅲ' };
  const ELC = { 1: '#ff3434', 2: '#2fe06a', 3: '#ff9a24', 4: '#e23cf5', 5: '#2f8cff' }; /* 티어표와 같은 속성 색 */
  const RANKS = { UNBALANCED: 0, SSS: 1, SS: 2, S: 3, A: 4, B: 5, 'N/A': 6 };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CH = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const cho = (t) => t.replace(/[가-힣]/g, (c) => CH[Math.floor((c.charCodeAt(0) - 44032) / 588)]);

  const CSS = [
    /* 공통 */
    '#tab-arena .ar{max-width:1720px;margin:0 auto}',
    '#tab-arena [hidden]{display:none!important}',
    ':is(#tab-arena,#ar-pick) .ar-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
    ':is(#tab-arena,#ar-pick) .ar-sp{justify-content:space-between}',
    '.ar-seg{display:flex;flex-wrap:wrap;gap:6px}',
    '.ar-seg button{border:1px solid var(--line);background:transparent;color:inherit;border-radius:99px;padding:5px 12px;font:inherit;font-size:13px;cursor:pointer}',
    '.ar-seg button.on{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}',
    '#tab-arena :is(.ar-s,.lg-tm,.lg-ib,.lg-tb,.lg-pl,.lg-lk,.lg-cell):focus-visible{outline:2px solid var(--accent);outline-offset:2px}',
    /* 패널 */
    '#tab-arena .lg{max-width:860px;margin:20px auto 60px;padding:22px 22px 18px;background:var(--card);border:1px solid var(--line);border-radius:20px}',
    '@media(max-width:600px){#tab-arena .lg{padding:14px 12px;margin-top:10px;border-radius:14px}}',
    '#tab-arena .lg-hd{position:relative;margin:0 0 14px}',
    '#tab-arena #lg-tabs{justify-content:center;margin:0}',
    '#tab-arena #lg-tabs button{padding:7px 20px;font-size:15px}',
    '#tab-arena .lg-q{position:absolute;right:0;top:50%;transform:translateY(-50%);width:36px;height:36px;border-radius:50%!important;border:1px solid var(--line);background:none;color:var(--ink);font:inherit;font-size:16px;font-weight:800;cursor:pointer;padding:0}',
    '#tab-arena .lg-q:hover{border-color:var(--accent);color:var(--accent-text)}',
    '#tab-arena .lg-q.new{border-color:var(--accent);background:var(--accent);color:var(--accent-ink)}',
    'main.wrap:has(>#tab-arena.on){max-width:1720px}',
    '#tab-arena .lg.wide{max-width:none}',
    '@media(min-width:1100px){#tab-arena #lg-res.cols{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:0 22px;align-items:start}#tab-arena #lg-res.cols .lg-plan{grid-column:1/-1;margin-bottom:22px;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:0 22px}#tab-arena #lg-res.cols .lg-plan .lg-hh{grid-column:1/-1}#tab-arena #lg-res.cols .lg-plan .lg-cd{margin:0 0 10px}#tab-arena #lg-res.cols .lg-sec+.lg-sec{margin-top:0;padding-top:0;border-top:0}#tab-arena #lg-res.cols .lg-sec:nth-child(n+5){margin-top:18px}}',
    /* 검색창 */
    '#tab-arena .lg-bar{display:flex;align-items:center;gap:6px;padding:6px 8px 6px 16px;border:1px solid var(--line);border-radius:26px;background:color-mix(in srgb,var(--ink) 7%,var(--card));color:var(--muted)}',
    '#tab-arena .lg-bar:focus-within{border-color:var(--accent)}',
    '#tab-arena #lg-q{flex:1;min-width:0;border:0;outline:0;background:none;color:var(--ink);font:inherit;font-size:17px;line-height:1.5;resize:none;padding:4px 6px;height:34px;max-height:160px;border-radius:0!important;box-shadow:none}',
    '#tab-arena .lg-ib{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%!important;border:0;background:none;color:var(--muted);cursor:pointer;padding:0}',
    '#tab-arena .lg-ib:hover{background:color-mix(in srgb,var(--ink) 10%,transparent);color:var(--ink)}',
    '#tab-arena .lg-ib.on{background:var(--accent);color:var(--accent-ink)}',
    '#tab-arena .lg-st:has(>span:empty){display:none}',
    '#tab-arena .lg-st{margin:8px 16px 0;font-size:12.5px;color:var(--muted);display:flex;justify-content:space-between;gap:10px;align-items:center}',
    '#tab-arena .lg-lk{border:0;background:none;color:var(--muted);font:inherit;font-size:13px;cursor:pointer;padding:2px 4px;border-radius:6px!important}',
    '#tab-arena .lg-lk:hover,#tab-arena .lg-lk.on{color:var(--accent-text)}',
    '#tab-arena [data-more]{display:block;margin-top:6px}',
    /* 니케 카드(결과·추천): 니슬렁 카드 + 아래 이름 */
    ':is(#tab-arena,#ar-help) .ar-pk{display:inline-grid;justify-items:center;gap:2px;--cw:46px;vertical-align:top}',
    ':is(#tab-arena,#ar-help) .ar-pk em,#tab-arena .lg-sl em{font-style:normal;font-size:11px;line-height:1.2;max-width:calc(var(--cw,56px) + 6px);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--ink)}',
    ':is(#tab-arena,#ar-help) .ar-pk .pk{cursor:inherit;touch-action:auto;transform:none}',
    ':is(#tab-arena,#ar-help) :is(.ar-pk,.ar-s) .pk-nm{display:none}',
    ':is(#tab-arena,#ar-help) .ar-pkf{display:block;width:var(--cw);aspect-ratio:9/16;position:relative;border-radius:6px;overflow:hidden;background:var(--input);border-top:3px solid var(--ec,#888)}',
    ':is(#tab-arena,#ar-help) .ar-pkf img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 8%}',
    '#tab-arena .ar-pk:is(.df,.sub,.ask) :is(.pk,.ar-pkf){outline:2px solid var(--accent);outline-offset:1px;border-radius:6px}',
    '#tab-arena .ar-pk:is(.sub,.ask) :is(.pk,.ar-pkf){outline:2px dashed var(--warn-ink)}',
    '#tab-arena .ar-pk.dead :is(.pk,.ar-pkf){filter:grayscale(1) brightness(.55)}',
    /* 슬롯(고르는 칸) */
    '#tab-arena .ar-slots{display:flex;gap:5px}',
    '#tab-arena .lg-sl{display:inline-grid;justify-items:center;gap:2px;width:56px;vertical-align:top}',
    '#tab-arena .ar-s{position:relative;display:block;width:56px;flex:none;aspect-ratio:9/16;border:1px solid var(--line);border-radius:8px!important;background:var(--input);overflow:hidden;cursor:pointer;padding:0;margin:0;color:inherit;font:inherit}',
    '#tab-arena .ar-s.e{display:grid;place-items:center;border-style:dashed;background:none;font-size:0}',
    '#tab-arena .ar-s.e::before{content:"+";font-size:16px;color:var(--muted)}',
    '#tab-arena .ar-s.e:hover{border-color:var(--accent)}',
    '#tab-arena .ar-s:not(.pks)>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 8%}',
    '#tab-arena .ar-s .ar-el{position:absolute;inset:0 0 auto 0;height:4px;background:var(--ec);z-index:2}',
    '#tab-arena .ar-s.pks{container-type:inline-size;border:0;background:none;overflow:visible}',
    '#tab-arena .ar-s.pks .pk{--cw:100cqw;cursor:pointer;touch-action:auto;transform:none}',
    '#tab-arena .ar-s .x{position:absolute;right:3px;top:3px;z-index:6;width:16px;height:16px;border:0;border-radius:50%!important;background:rgba(0,0,0,.7);color:#fff;font-size:11px;line-height:16px;cursor:pointer;padding:0}',
    /* 검색 덱 줄 */
    '#tab-arena #lg-decks{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center;justify-content:center;margin:16px 0 0}',
    '#tab-arena #lg-decks:empty{display:none}',
    '@media(max-width:600px){#tab-arena{--sl:min(56px,calc((100vw - 92px)/5))}#tab-arena .ar-slots{gap:4px}#tab-arena :is(.lg-sl,.ar-s){width:var(--sl)}#tab-arena .lg-tm .ar-slots{--sl:min(54px,calc((100vw - 84px)/5))}#tab-arena .lg-dk{gap:2px}#tab-arena .ar-s .x{width:22px;height:22px;line-height:22px;font-size:14px;right:0;top:0}#tab-arena .lg-pl{width:40px;height:40px}}',
    '#tab-arena .lg-dk{display:flex;align-items:center;gap:4px}',
    '#tab-arena .lg-tb{border:0;background:none;color:var(--muted);padding:4px;cursor:pointer;border-radius:6px!important;display:inline-grid;place-items:center}',
    '#tab-arena .lg-tb:hover{color:var(--bad)}',
    '#tab-arena .lg-pl{width:34px;height:34px;border-radius:50%!important;border:1px dashed var(--line);background:none;color:var(--muted);display:inline-grid;place-items:center;cursor:pointer;padding:0}',
    '#tab-arena .lg-pl:hover{color:var(--ink);border-color:var(--accent)}',
    '#tab-arena .lg-pl.sm{width:24px;height:24px}',
    '#tab-arena .lg-pl.sm svg{width:14px;height:14px}',
    /* 덱 묶음·전투 한 줄 */
    '#tab-arena .lg-tm{display:inline-flex;gap:4px;padding:6px;border-radius:10px;border:1px solid var(--line)}',
    '#tab-arena .lg-tm[data-lq-set]{cursor:pointer}',
    '#tab-arena .lg-tm.w{background:color-mix(in srgb,var(--ok) 20%,transparent);border-color:color-mix(in srgb,var(--ok) 55%,transparent)}',
    '#tab-arena .lg-tm.l{background:color-mix(in srgb,var(--bad) 18%,transparent);border-color:color-mix(in srgb,var(--bad) 50%,transparent)}',
    '#tab-arena .lg-r{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:4px 0}',
    '#tab-arena .lg-ar{color:var(--muted);font-size:18px;line-height:1}',
    '#tab-arena .lg-ar.un{opacity:.5}',
    '#tab-arena .lg-m{flex-basis:100%;color:var(--muted);font-size:12px}',
    '#tab-arena :is(.lg-rec,.lg-pop) .lg-m{flex:1 1 150px}',
    '#tab-arena .lg-rec .lg-no{width:18px;text-align:center;color:var(--muted);font-size:13px}',
    '#tab-arena .lg-est{color:var(--warn-ink)}',
    /* 카운터 덱 */
    '#tab-arena .lg-hh{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px}',
    '#tab-arena .lg-hh h2{margin:0;font-size:19px;font-weight:800}',
    '#tab-arena .lg-hh h2 small{margin-left:8px;font-size:13px;font-weight:600;color:var(--muted)}',
    '#tab-arena .lg-cd{--cw:58px;display:flex;align-items:center;gap:14px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:color-mix(in srgb,var(--ink) 3%,transparent)}',
    '#tab-arena .lg-cd+.lg-cd{margin-top:10px}',
    '#tab-arena .lg-cd.top{border-color:color-mix(in srgb,var(--ok) 60%,transparent);background:color-mix(in srgb,var(--ok) 10%,transparent)}',
    '#tab-arena .lg-cd .ar-pk{--cw:inherit}',
    '#tab-arena .lg-cd .lg-no{flex:none;width:20px;text-align:center;font-size:18px;color:var(--muted)}',
    '#tab-arena .lg-cd.top .lg-no{color:var(--ok)}',
    '#tab-arena .lg-cd .lg-tm{padding:0;border:0;gap:5px}',
    '#tab-arena .lg-evs{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;min-width:0;font-size:13px;color:var(--muted)}',
    '#tab-arena .lg-ev{white-space:nowrap}',
    '#tab-arena .lg-ev b{color:var(--ink);font-size:14px}',
    '#tab-arena .lg-ev.e0{flex-basis:100%;font-size:14px}',
    '#tab-arena .lg-ev.e0 b{color:var(--ok);font-size:20px;font-weight:800}',
    '#tab-arena .lg-cd .lg-est{flex-basis:100%;font-size:12.5px}',
    '#tab-arena .lg-none{margin:0;padding:18px 14px;border:1px dashed var(--line);border-radius:14px;text-align:center;color:var(--muted);font-size:14px}',
    '#tab-arena .lg-dt{margin-top:14px}',
    '#tab-arena .lg-dt>summary{cursor:pointer;padding:8px 2px;font-size:14px;color:var(--muted)}',
    '#tab-arena .lg-dt>summary:hover{color:var(--ink)}',
    '#tab-arena .lg-pops{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}',
    '#tab-arena .lg-pp{--cw:min(50px,calc((100vw - 96px)/5));display:grid;gap:8px;justify-items:center;padding:12px 10px 10px;border:1px solid var(--line);border-radius:14px;cursor:pointer}',
    '#tab-arena .lg-pp:hover,#tab-arena .lg-pp:focus-visible{border-color:var(--accent);outline:0}',
    '#tab-arena .lg-pp .ar-pk{--cw:inherit}',
    '#tab-arena .lg-pp>span{display:flex;gap:4px}',
    '#tab-arena .lg-pp small{font-size:12.5px;color:var(--muted)}',
    '@media(max-width:600px){#tab-arena .lg-pops{grid-template-columns:1fr}#tab-arena .lg-cd{--cw:min(56px,calc((100vw - 92px)/5));position:relative;display:grid;justify-items:center;gap:8px;padding:12px 8px 10px}#tab-arena .lg-cd .lg-no{position:absolute;left:-1px;top:-1px;z-index:7;width:26px;height:26px;line-height:26px;font-size:14px;border-radius:14px 0 10px 0;background:var(--line);color:var(--ink)}#tab-arena .lg-cd.top .lg-no{background:var(--ok);color:var(--card)}#tab-arena .lg-evs{justify-content:center;text-align:center}#tab-arena .lg-r:not(.lg-rec){flex-direction:column;align-items:center;gap:5px;padding:12px 0}#tab-arena .lg-r+.lg-r{border-top:1px solid var(--line)}#tab-arena .lg-r .lg-ar{transform:rotate(90deg)}#tab-arena .lg-r .lg-m{flex:none!important}}',
    '@media(min-width:1100px){#tab-arena #lg-res.cols .lg-sec .lg-cd{--cw:50px;flex-wrap:wrap}}',
    /* 결과 */
    '#tab-arena #lg-new,#tab-arena #lg-res,#tab-arena #lg-blq{margin-top:18px}',
    '#tab-arena .lg-sec>h2{margin:0 0 4px;font-size:16px}',
    '#tab-arena .lg-sec+.lg-sec{margin-top:18px;padding-top:14px;border-top:1px solid var(--line)}',
    '#tab-arena .lg-tier{margin-top:14px}',
    '#tab-arena .lg-tier h3{margin:0 0 4px;font-size:15px}',
    '#tab-arena .lg-tier .ar-row h3{margin:0}',
    '#tab-arena .lg-tier h3 small{color:var(--muted);font-weight:400;font-size:13px;margin-left:4px}',
    '#tab-arena .lg-gh{font-size:12.5px;font-weight:700;margin:10px 0 2px;color:var(--muted)}',
    '#tab-arena .lg-gh.l{color:var(--ok)}',
    '#tab-arena .lg-gh.w{color:var(--bad)}',
    '#tab-arena .lg-pop h3{margin:0 0 6px;font-size:13px;font-weight:400;color:var(--muted)}',
    /* 기록 추가 · 인식 결과: 공격 덱 → 방어 덱 */
    '#tab-arena #lg-addp{margin:10px 4px 0}',
    '#tab-arena .lg-addg,#tab-arena .lg-bl .lg-bg{display:grid;grid-template-columns:auto auto auto;justify-content:start;align-items:center;gap:8px}',
    '@media(max-width:780px){#tab-arena .lg-addg,#tab-arena .lg-bl .lg-bg{grid-template-columns:auto}#tab-arena .lg-addg>.lg-ar,#tab-arena .lg-bl .lg-bg>.lg-ar{transform:rotate(90deg);justify-self:start;margin-left:150px}}',
    '#tab-arena .lg-addg .lg-tm{padding:6px 6px 4px;position:relative;margin-top:16px}',
    '#tab-arena .lg-addg .lg-tm::before{content:attr(data-cap);position:absolute;left:4px;top:-17px;font-size:11.5px;color:var(--muted)}',
    '#tab-arena .lg-addr{margin-top:10px;gap:8px}',
    '#tab-arena .lg-bl{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-top:10px}',
    '#tab-arena .lg-bl .lg-bg{margin-top:8px}',
    '#tab-arena .lg-bs{display:grid;gap:6px;align-content:start}',
    '#tab-arena .lg-bl .lg-tm{display:flex;justify-content:center}',
    '#tab-arena .lg-bl .ar-pk{--cw:56px}',
    '#tab-arena .lg-cell{border:0;background:none;padding:0;margin:0;border-radius:6px!important;cursor:pointer;color:inherit;font:inherit}',
    '#tab-arena .lg-ask{font-size:13px;font-weight:700;color:var(--warn-ink)}',
    '#tab-arena .lg-askr{display:flex;flex-wrap:wrap;gap:4px;align-items:center}',
    '#tab-arena .lg-askr img{height:26px;border-radius:4px}',
    '#tab-arena .lg-askr button{padding:2px 8px;font-size:12px}',
    /* 제외 니케 */
    '#tab-arena .lg-ex{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 8px}',
    '#tab-arena .lg-xc{display:inline-flex;align-items:center;gap:4px;padding:2px 4px 2px 10px;border-radius:99px;background:color-mix(in srgb,var(--ink) 9%,transparent);font-size:12.5px}',
    '#tab-arena .lg-xc button{border:0;background:none;color:var(--muted);cursor:pointer;padding:0 4px;font-size:14px;border-radius:50%!important}',
    /* 아래쪽: 전체 기록 · 관리 */
    '#tab-arena #lg-allw,#tab-arena #lg-adm{margin-top:28px;color:var(--muted);font-size:13.5px}',
    '#tab-arena #lg-allw summary,#tab-arena #lg-adm summary{cursor:pointer}',
    /* 니케 선택 창(본문 밖에 붙음) */
    '#ar-pick{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:12px}',
    '#ar-pick[hidden]{display:none}',
    '.ar-box{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:14px;width:min(860px,100%);max-height:92vh;display:grid;grid-template-rows:auto auto minmax(0,1fr);gap:10px;padding:14px}',
    '#ar-pick .ar-in{min-height:40px;border:1px solid var(--input-line);background:var(--input);color:inherit;border-radius:8px;padding:6px 10px;font:inherit;font-size:16px;width:100%}',
    '.ar-pg{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));grid-auto-rows:150px;gap:8px;align-content:start;padding:2px}',
    '#ar-pick .ar-pc{position:relative;display:block;width:100%;height:150px;border:1px solid var(--line);border-radius:10px!important;overflow:hidden;background:var(--input);cursor:pointer;padding:0;margin:0;color:inherit;font:inherit;text-align:left}',
    '#ar-pick .ar-pc img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 8%}',
    '#ar-pick .ar-pc::after{content:"";position:absolute;inset:auto 0 0 0;height:45%;background:linear-gradient(transparent,rgba(0,0,0,.85))}',
    '#ar-pick .ar-pc span{position:absolute;left:6px;right:6px;bottom:5px;z-index:2;color:#fff;font-size:13px;font-weight:700;line-height:1.25;text-align:left;word-break:keep-all}',
    '#ar-pick .ar-pc i{position:absolute;inset:0 0 auto 0;height:4px;background:var(--ec);z-index:2}',
    '#ar-pick .ar-pc:hover{border-color:var(--accent)}',
    '@media(max-width:600px){.ar-pg{grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:118px;gap:6px}#ar-pick .ar-pc{height:118px}#ar-pick .ar-pc span{font-size:11.5px;left:4px;right:4px}#ar-pick .ar-box{padding:12px 10px;height:92vh;height:92dvh}#ar-pick .ar-seg button{padding:7px 14px}}',
    /* 사용법(영상형): 장면이 저절로 넘어감 */
    '#ar-help{position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:12px;background:rgba(0,0,0,.65)}',
    '#ar-help[hidden]{display:none}',
    '.av{width:min(520px,100%);max-height:96vh;overflow:auto;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:18px}',
    '.av-st{position:relative;height:300px;overflow:hidden;background:#10151d;color:#e8edf6;--ink:#e8edf6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}',
    '.av-bar{height:4px;background:var(--line)}.av-bar i{display:block;height:100%;width:0;background:var(--accent)}.av-bar i.run{animation:avBar 5s linear forwards}@keyframes avBar{to{width:100%}}',
    '.av-cap{min-height:74px;padding:14px 18px 0;text-align:center;font-size:15px;line-height:1.5;word-break:keep-all}.av-cap b{display:block;font-size:17px}',
    '.av-ft{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:10px 14px 14px}.av-ft>div{display:flex;gap:7px}.av-ft>:last-child{justify-self:end}',
    '.av-ft button{min-height:40px;min-width:44px}.av-dots i{width:8px;height:8px;border-radius:50%;background:var(--line)}.av-dots i.on{background:var(--accent)}',
    '.av-in{display:flex;align-items:center;gap:8px;width:270px;box-sizing:border-box;height:44px;padding:0 14px;border-radius:22px;background:#232a35;color:#9aa5b8;font-size:17px}.av-in b{flex:1;color:#fff;font-weight:600}.av-in span{animation:avPop .1s both}',
    '.av-dk{display:flex;gap:4px;padding:7px;border-radius:11px;border:1px solid transparent}.av-dk.o{background:rgba(255,80,90,.16);border-color:rgba(255,80,90,.55)}.av-dk.c{background:rgba(47,208,107,.16);border-color:rgba(47,208,107,.6)}',
    '#ar-help .ar-pk{--cw:inherit;animation:avPop .35s cubic-bezier(.2,1.5,.4,1) both;animation-delay:var(--d,0s)}@keyframes avPop{from{opacity:0;transform:scale(.4)}}',
    '.av-up{animation:avUp .5s var(--d,0s) cubic-bezier(.2,1.2,.4,1) both}@keyframes avUp{from{opacity:0;transform:translateY(40px)}}',
    '.av-tag{font-size:13px;font-weight:700;color:#9aa5b8}.av-tag b{color:#37d977;font-size:20px}',
    '.av-shot{position:relative;display:grid;justify-items:center;gap:4px;padding:8px 14px;border:3px solid #56627a;border-radius:10px;background:#1b2330;overflow:hidden;font-size:11px;font-weight:800;color:#9aa5b8}.av-shot .av-dk{padding:3px;border-radius:6px}.av-shot em{display:none!important}.av-shot::after{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:#ffb21c;box-shadow:0 0 14px 4px rgba(255,178,28,.6);animation:avScan 1.4s .4s ease-in-out both}@keyframes avScan{from{top:0;opacity:1}90%{opacity:1}to{top:100%;opacity:0}}',
    '.av-row{display:flex;align-items:center;gap:8px}.av-row .av-dk{padding:4px}.av-row em{display:none!important}',
    '.av-bt{display:flex;gap:8px}.av-bt span{padding:7px 16px;border-radius:99px;border:1px solid #56627a;font-size:14px;font-weight:700}.av-bt .p{animation:avPress .4s var(--d) both}@keyframes avPress{from{background:transparent;color:#e8edf6}50%{transform:scale(.88)}}.av-bt .p{background:#ffb21c;border-color:#ffb21c;color:#1a0f05}',
    '@media(prefers-reduced-motion:reduce){.av *,.av *::after{animation-duration:.01s!important;animation-delay:0s!important}}',
  ].join('');
  const A = window.DORO_ARENA_DATA, ALL = A.nikke.nikkes, byId = {}; ALL.forEach((n) => { byId[n.id] = n; });
  const E = { get: (id) => byId[id] || null };
  const byCode = {};
  ALL.forEach((n) => { if (n.bl) (byCode[n.bl] = byCode[n.bl] || []).push(n); });

  /* 관리 탭에서 등록한 신규 니케(cfg.nk)도 검색·등록할 수 있게 넣음. 설정이 늦게 와도 되도록 탭을 열 때마다 확인 */
  const nkPic = {};
  function nkAdd() {
    let c = null; try { c = window.doroCfg && window.doroCfg.get(); } catch (e) { /* 설정 준비 전 */ } if (!c || !Array.isArray(c.nk)) return;
    const EL = { 작: 1, 풍: 2, 철: 3, 전: 4, 수: 5 }, pvp = (c.tiers && c.tiers.pvp) || {}; let add = 0;
    c.nk.forEach((x) => {
      if (!x || !x.n || !/^\d{3,6}$/.test(String(x.code))) return; const id = 'nk' + x.code; if (byId[id]) return;
      let n = byKo[x.n];
      if (!n) {
        const rk = pvp[x.n]; n = { id, ko: x.n, r: 1, w: x.wp || '', b: +x.bu || 3, e: EL[String(x.el || '')[0]] || 0, rank: hasOwn(RANKS, rk) ? rk : 'N/A' };
        ALL.push(n); byKo[n.ko] = n; const k = dispOf(n); (DISP[k] = DISP[k] || []).push(n); (DEL[k] = DEL[k] || new Set()).add(n.e); /* 화면 인식의 속성 거르기에도 넣어야 함 */
        const sub = (x.n.split(' : ')[1] || '').replace(/\s+/g, ''); if (sub && !hasOwn(AL, sub)) { AL[sub] = n.ko; NICK[id] = sub; (NICKS[id] = NICKS[id] || []).push(sub.toLowerCase()); }
      }
      byId[id] = n; nkPic[n.id] = String(x.code); add = 1;
    });
    if (add) { NIDX = null; INI = {}; canonC.clear(); statC = { n: -1 }; dexMap = null; }
  }

  const st = {};
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); ['lqs', 'lqxs', 'ex', 'ltab', 'hv'].forEach((k) => { if (o[k] != null) st[k] = o[k]; }); } catch (e) { /* 저장 없음 */ } /* 예전 카운터 화면이 남긴 값은 버림 */
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 저장 불가 */ } };

  const img = (n) => { const c = n && (n.bl || nkPic[n.id]); return c ? (window.doroBLImg ? window.doroBLImg(c) : 'portraits/' + c + '.webp') : ''; };
  const get = (id) => (id ? E.get(id) : null);
  const teamOf = (ids) => ids.map(get);
  const $ = (q) => document.querySelector('#tab-arena ' + q);
  /* 슬롯 묶음: 'opp' · 'mine' · 스페셜 아레나 'sa0o'(1라운드 상대) · 'sa0m'(1라운드 내 덱) … */
  const arrOf = (side) => (side[0] === 'b' ? blArr(side) : side[0] === 'q' ? st.lqs[+side[1]] : side === 'ex' ? st.ex : NEWD[side[1]]);
  const reSide = (side) => { if (LSIDE[side] || side[0] === 'b' || side[0] === 'q') { renderLog(); } };

  /* ---------- 화면 ---------- */
  let built = false;
  function show() {
    const root = document.getElementById('tab-arena'); if (!root) return;
    if (!document.getElementById('ar-css')) { const s = document.createElement('style'); s.id = 'ar-css'; s.textContent = CSS; document.head.appendChild(s); }
    if (!built) { built = true; root.innerHTML = '<div class="ar"><div id="ar-vl"></div></div>'; root.addEventListener('click', onClick); }
    nkAdd(); renderLog(); sharedLoad(); /* 탭을 열 때마다(1분에 한 번까지) 서버 기록을 다시 받음 */
  }
  function slotHtml(side, n, i) {
    if (!n) return '<span class="lg-sl"><button type="button" class="ar-s e" data-slot="' + side + i + '" aria-label="니케 고르기"></button><em>&nbsp;</em></span>';
    const raw = pkRaw(n, n.ko), x = '<button type="button" class="x" data-x="' + side + i + '" aria-label="비우기">×</button>';
    return '<span class="lg-sl">' + (raw ? '<div class="ar-s pks" role="button" tabindex="0" data-slot="' + side + i + '" title="' + esc(n.ko) + '">' + raw + x + '</div>'
      : '<div class="ar-s" role="button" tabindex="0" data-slot="' + side + i + '" style="--ec:' + (ELC[n.e] || '#888') + '" title="' + esc(n.ko) + '">' + (img(n) ? '<img alt="" loading="lazy" src="' + esc(img(n)) + '" onerror="this.remove()">' : '') + '<i class="ar-el"></i>' + x + '</div>')
      + '<em>' + esc(nameOf(n.id)) + '</em></span>';
  }
  function renderSlots(side) { const el = $('#ar-' + side); if (el) el.innerHTML = teamOf(arrOf(side)).map((n, i) => slotHtml(side, n, i)).join(''); }
  /* ---------- 클릭 ---------- */
  function onClick(e) {
    const t = e.target;
    if (logClick(t)) return;
    const x = t.closest('[data-x]'); if (x) { const s = x.dataset.x; arrOf(s.slice(0, -1))[+s.slice(-1)] = null; save(); reSide(s.slice(0, -1)); return; }
    const sl = t.closest('[data-slot]'); if (sl && sl.dataset.slot) { const s = sl.dataset.slot; openPick(s.slice(0, -1), +s.slice(-1)); return; }
    const wt = t.closest('[data-watch]'); if (wt) { if (WATCH.on) watchStop(); else watchStart(); }
  }

  /* ---------- 니케 고르기 ---------- */
  let pk = { side: 'lw', i: 0, ph: 'all' };
  function pickBox() {
    let m = document.getElementById('ar-pick'); if (m) return m;
    m = document.createElement('div'); m.id = 'ar-pick'; m.hidden = true;
    m.innerHTML = '<div class="ar-box" role="dialog" aria-modal="true" aria-labelledby="ar-pt"><div class="ar-row ar-sp"><h2 class="inline" id="ar-pt">니케 선택</h2><button class="ghost sm" type="button" data-close>닫기</button></div>'
      + '<div style="display:grid;gap:8px"><input class="ar-in" id="ar-pq" type="search" placeholder="이름 또는 초성 (예: ㅎㄹ, 노아)"><div class="ar-seg" id="ar-pph"></div></div><div class="ar-pg" id="ar-pg"></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', (e) => {
      if (e.target === m || e.target.closest('[data-close]')) { m.hidden = true; return; }
      const p = e.target.closest('[data-ph]'); if (p) { pk.ph = p.dataset.ph; drawPick(); return; }
      const c = e.target.closest('[data-id]'); if (!c) return;
      const arr = arrOf(pk.side), d = arr.indexOf(c.dataset.id); if (d >= 0) arr[d] = null;
      arr[pk.i] = c.dataset.id; save(); m.hidden = true; if (pk.side[0] === 'q') { saLearn(+pk.side[1], pk.i, c.dataset.id); logQueryTouched(); } if (pk.side[0] === 'b') blPicked(pk.side, pk.i); reSide(pk.side);
      if (pk.side !== 'ex' && (LSIDE[pk.side] || pk.side[0] === 'b' || pk.side[0] === 'q')) { const nx = arr.indexOf(null); if (nx >= 0) openPick(pk.side, nx); } /* 다음 빈칸으로 바로 */
    });
    m.querySelector('#ar-pq').addEventListener('input', drawPick);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') m.hidden = true; });
    return m;
  }
  function openPick(side, i) { pk.side = side; pk.i = i; const m = pickBox(); m.querySelector('#ar-pt').textContent = side[0] === 'q' ? '검색 덱 ' + (+side[1] + 1) + ' P' + (i + 1) : side[0] === 'b' ? '전투 기록 ' + (side.slice(-1) === 'L' ? '왼쪽' : '오른쪽') + ' P' + (i + 1) : side === 'ex' ? LSIDE.ex : (LSIDE[side] || '') + ' P' + (i + 1); m.querySelector('#ar-pq').value = ''; m.hidden = false; drawPick(); m.querySelector('#ar-pq').focus(); }
  function drawPick() {
    const m = pickBox(), q = m.querySelector('#ar-pq').value.trim().replace(/\s+/g, '').toLowerCase();
    m.querySelector('#ar-pph').innerHTML = [['all', '전체'], ['1', 'Ⅰ'], ['2', 'Ⅱ'], ['3', 'Ⅲ']].map(([v, l]) => '<button type="button" data-ph="' + v + '" class="' + (pk.ph === v ? 'on' : '') + '">' + l + '</button>').join('');
    const isCho = q && /^[ㄱ-ㅎ]+$/.test(q);
    const hit = (n) => { if (!q) return true; const nm = n.ko.replace(/\s+/g, '').toLowerCase(), nk = NICKS[n.id] || []; /* 실전기록 별명(스화·프바…)도 찾음 */ return isCho ? cho(nm).includes(q) || nk.some((k) => cho(k).includes(q)) : nm.includes(q) || nk.some((k) => k.includes(q)) || (n.en || '').toLowerCase().includes(q) || (n.s || []).some((s) => s.includes(q)); };
    const list = ALL.filter((n) => (pk.ph === 'all' || n.b === +pk.ph || n.b === 0) && hit(n)).sort((a, b) => (RANKS[a.rank] - RANKS[b.rank]) || a.ko.localeCompare(b.ko, 'ko'));
    m.querySelector('#ar-pg').innerHTML = list.map((n) => '<button type="button" class="ar-pc" data-id="' + esc(n.id) + '" style="--ec:' + (ELC[n.e] || '#888') + '" title="' + esc(n.ko) + '">' + (img(n) ? '<img alt="" loading="lazy" src="' + esc(img(n)) + '" onerror="this.remove()">' : '') + '<i></i><span>' + esc(n.ko) + ' ' + PH[n.b] + '</span></button>').join('') || '<p class="muted">찾는 니케가 없습니다.</p>';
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
  const pickVariant = (code) => { const L = byCode[code] || []; if (L.length < 2) return L[0]; const tr = L.find((n) => n.tr), bs = L.find((n) => !n.tr); return RANKS[tr.rank] < RANKS[bs.rank] ? tr : bs; };

  /* ---------- 대전 화면(상대 덱 + 내 덱) 읽기 ----------
     화면 배치는 2000×1125 스크린샷 기준 좌표. 초상화 비교는 카드 오른쪽 위 그림 부분만, 속성 아이콘 색으로 후보를 먼저 거름 */
  const SA = { o: [748, 278, 95, 102.5, 172], m: [745, 620, 98, 103, 166], cell: [0.22, 0.03, 0.98, 0.62] };
  const SA_GW = 12;
  /* 화면 위치 자동 맞춤: 대전 창에서 늘 같은 부분(창 테두리·제목·VS·버튼, 카드 그림은 뺌)을 70×106칸으로 줄인 견본 DLG와
     가장 잘 겹치는 크기·위치를 찾음. 해상도·화면 비율·창 제목줄이 달라도 맞음. 결과의 h = 속성 아이콘이 잡힌 카드 수(10장 중) */
  const DLG = {"box":[720,130,1280,978],"cw":70,"ch":106,"t":[36,37,37,37,37,37,38,39,40,42,45,49,53,57,60,62,63,65,66,66,66,66,65,64,64,63,63,62,61,60,59,58,58,58,57,57,56,56,55,54,53,53,53,52,52,51,50,50,49,49,48,48,47,47,47,46,46,45,45,44,44,43,43,42,42,41,41,40,40,38,37,37,38,38,38,38,39,39,40,43,45,48,52,55,59,62,64,65,66,67,68,68,67,67,67,66,65,64,64,63,62,61,61,60,59,59,59,59,58,56,56,56,55,54,53,53,53,52,51,51,50,49,49,49,48,48,47,47,46,45,45,44,44,43,43,43,42,41,40,40,38,38,38,38,38,39,40,41,41,43,45,48,51,54,58,61,64,65,67,68,68,68,69,69,68,68,68,67,67,67,66,65,63,63,62,62,61,61,60,59,58,58,57,57,55,55,54,54,53,52,52,51,51,50,49,49,48,48,47,47,46,45,45,44,44,44,44,43,41,41,39,40,40,40,40,40,41,41,42,43,45,48,51,54,57,60,63,65,66,68,69,69,70,70,70,70,70,69,69,69,68,67,66,66,65,65,64,63,63,61,61,60,59,59,58,57,56,56,55,54,54,53,52,52,51,51,50,49,49,48,47,47,46,46,76,106,133,44,42,42,40,40,41,41,41,41,40,42,43,44,45,48,51,54,56,59,62,65,67,69,70,71,71,72,72,72,73,72,73,72,71,71,70,69,69,68,68,67,66,65,64,63,62,61,61,60,58,58,57,56,56,55,54,54,53,52,51,51,50,49,48,48,47,47,51,169,112,45,43,42,40,41,42,42,42,42,42,43,44,45,46,49,51,53,56,59,62,64,67,69,70,72,72,73,74,98,117,86,158,152,155,96,132,168,76,100,165,133,105,162,136,135,126,65,136,62,61,60,59,58,58,57,56,55,54,54,53,53,52,51,50,49,49,48,73,69,92,46,44,43,42,42,42,42,43,43,44,45,45,46,48,49,51,54,57,59,62,65,67,70,71,73,74,75,78,173,182,88,196,203,195,148,170,199,80,149,133,197,160,194,202,170,170,69,185,91,64,63,62,61,60,59,58,58,56,56,55,54,54,53,53,51,51,50,49,48,48,47,45,44,43,44,44,44,45,45,46,46,47,48,49,51,52,54,57,60,63,66,68,71,73,75,76,78,108,152,147,138,225,201,195,134,203,211,83,140,183,184,132,191,187,171,182,158,184,69,67,66,65,64,63,62,61,60,60,59,58,57,56,55,55,54,53,52,50,50,49,47,46,45,45,45,45,46,46,46,47,47,48,49,50,51,53,55,57,60,63,66,68,70,73,75,76,76,91,108,109,99,89,100,117,104,137,136,85,82,93,99,93,88,101,105,75,73,105,71,69,68,67,66,65,64,63,62,61,60,60,59,59,58,56,55,55,53,52,51,50,49,48,47,45,46,47,47,47,47,48,48,49,50,52,53,54,57,59,61,64,67,70,72,75,77,79,80,81,83,84,84,85,85,85,85,85,84,84,84,83,83,82,81,80,78,78,77,76,74,73,72,70,69,68,67,66,65,64,63,62,61,60,59,57,56,56,54,53,52,51,49,48,48,48,49,49,49,49,50,50,50,51,52,53,54,55,57,58,61,63,65,68,70,71,73,74,75,74,74,74,73,72,71,71,71,70,70,69,70,70,69,68,68,68,67,68,67,68,67,67,67,67,68,67,67,66,65,65,64,63,63,63,61,60,59,58,56,55,54,53,52,50,49,49,48,49,49,49,48,49,49,49,50,51,53,54,57,59,59,61,110,138,107,129,110,114,102,125,85,123,93,96,103,53,80,48,51,59,71,47,47,47,72,63,51,51,68,56,54,78,58,55,54,52,54,53,55,55,56,55,56,57,56,57,56,57,56,55,53,54,53,52,51,47,48,48,47,48,48,49,48,50,50,51,53,55,58,61,64,66,139,197,132,175,152,156,150,180,139,169,151,156,167,101,105,49,52,120,120,53,49,58,77,75,109,100,62,95,78,107,82,63,65,67,66,64,61,58,55,53,51,51,50,49,48,48,47,47,48,48,47,48,48,44,46,48,47,48,48,50,50,53,56,57,58,60,63,64,66,66,104,140,96,124,106,113,100,113,69,92,62,63,81,53,75,45,44,51,62,45,45,48,73,46,58,59,74,69,63,91,69,69,69,70,70,70,72,71,70,67,65,62,58,54,52,49,47,46,46,45,44,43,42,44,46,48,50,51,53,57,59,60,61,62,63,64,65,67,69,72,74,76,77,79,81,83,83,83,84,84,84,70,68,68,67,68,69,76,69,68,68,67,65,65,65,65,65,65,72,81,83,82,80,80,79,79,77,76,75,73,72,71,70,68,64,60,56,52,49,46,45,43,42,46,52,52,50,57,60,61,63,64,64,63,64,66,67,70,72,74,76,78,81,83,85,88,90,92,94,96,96,92,90,89,88,90,93,95,89,89,88,88,87,88,88,90,90,93,93,91,90,89,88,86,84,82,80,79,78,76,74,73,73,72,70,68,67,62,55,53,48,43,42,47,53,51,52,60,64,65,66,67,66,68,68,69,70,72,75,77,79,81,83,85,87,90,92,94,96,97,98,100,102,105,105,105,106,106,106,106,106,106,103,100,100,99,97,96,95,94,92,91,90,89,87,86,84,82,81,79,79,77,77,76,75,72,71,67,64,55,54,44,43,51,54,58,136,176,179,181,182,182,182,180,182,183,183,184,184,184,185,186,188,188,189,189,190,191,192,193,193,194,194,193,193,193,195,195,196,195,194,194,194,194,193,193,193,193,192,191,191,191,191,190,188,188,187,188,187,187,187,186,184,185,184,183,182,180,178,135,51,46,43,54,59,143,248,247,248,248,248,247,246,242,239,236,237,247,248,248,247,248,245,244,244,242,239,241,245,245,247,249,248,246,224,191,230,230,233,230,231,235,218,243,249,238,241,247,248,243,246,245,248,247,247,247,248,248,248,247,247,247,246,239,236,238,230,220,218,246,135,48,44,57,62,188,246,178,149,235,248,248,247,222,211,204,205,228,246,236,146,165,239,240,218,233,240,244,245,235,246,245,221,127,146,186,208,213,229,238,244,239,226,240,247,194,128,215,248,243,234,245,248,247,245,246,244,245,177,150,236,227,231,233,213,212,209,178,193,243,183,49,44,57,63,187,238,89,93,190,239,206,183,170,183,164,201,197,236,201,66,60,203,180,161,156,192,223,239,234,228,232,147,89,84,192,214,231,246,244,220,236,229,223,238,110,88,131,237,226,201,222,213,223,231,239,230,232,95,94,179,168,210,201,177,172,192,185,212,235,183,50,45,55,61,187,244,146,120,206,184,172,169,169,163,158,158,156,230,224,104,110,158,136,142,141,151,194,224,226,218,230,190,87,143,198,194,185,178,175,185,213,205,210,235,178,98,163,192,206,201,184,187,209,211,209,219,238,134,100,147,132,163,171,175,178,192,228,219,234,183,51,48,64,66,189,244,212,207,169,161,141,124,126,125,128,136,167,231,224,201,181,122,120,146,164,169,165,203,211,222,227,207,188,187,177,168,153,147,152,135,153,150,185,230,220,201,196,211,215,197,171,175,162,187,203,223,238,194,183,124,186,209,183,208,226,208,199,194,233,187,63,60,64,67,189,236,207,220,154,154,155,149,124,119,127,125,176,234,214,219,211,99,119,133,144,165,173,175,196,238,226,215,206,190,165,161,150,147,128,112,111,142,204,229,204,207,194,212,197,203,199,178,159,185,228,234,228,201,211,148,183,206,228,213,202,191,172,171,233,189,66,62,65,68,190,245,215,191,157,171,160,156,149,134,130,123,161,232,224,186,127,103,120,152,151,160,166,166,165,237,226,188,166,125,131,149,160,171,140,130,130,154,215,229,213,191,181,198,194,200,192,186,170,180,228,235,236,168,166,165,180,195,184,197,202,195,199,189,235,188,66,62,67,71,191,246,179,137,160,165,155,160,183,158,131,152,178,233,226,139,95,103,115,125,160,158,151,151,175,222,226,180,128,115,130,163,153,160,159,160,130,143,210,229,191,140,170,193,196,201,194,170,162,156,212,231,238,133,123,166,172,165,193,176,179,185,189,159,233,189,69,65,66,69,190,245,98,138,135,181,195,201,188,162,140,197,211,234,210,107,69,114,136,157,170,168,137,140,176,228,227,160,204,133,139,158,195,204,192,181,135,146,194,229,135,155,130,170,190,214,224,198,144,149,198,228,238,109,158,156,177,203,217,204,166,158,155,126,232,189,68,62,65,69,190,246,186,136,129,164,201,209,205,177,163,201,207,234,236,127,98,103,162,200,207,206,150,128,195,235,226,203,120,150,141,192,220,216,204,149,123,143,192,229,192,124,160,167,200,230,237,205,128,153,201,222,235,131,116,162,193,224,195,198,189,167,158,135,231,188,65,61,64,68,190,242,193,179,135,158,202,205,193,175,169,197,203,234,215,169,153,99,142,197,188,197,139,122,144,218,225,175,87,121,147,161,211,215,198,133,138,151,187,229,172,135,152,125,195,220,227,166,122,142,191,224,232,137,131,148,165,201,215,218,152,156,154,139,231,188,65,60,61,66,189,224,177,171,139,128,153,170,135,122,171,201,207,227,198,170,178,127,122,153,179,147,153,163,170,192,222,136,102,84,123,148,132,126,120,112,145,170,188,222,143,135,151,128,154,182,155,119,148,190,224,221,216,131,131,138,130,152,148,133,138,171,141,138,225,187,61,57,59,64,188,216,172,147,118,143,137,127,113,120,157,191,177,213,185,163,160,152,147,149,165,159,160,184,179,163,218,163,101,141,146,124,137,122,92,104,152,155,170,215,162,136,169,143,165,165,169,150,159,183,191,206,210,149,131,132,137,143,128,140,166,154,161,130,215,187,61,57,65,68,190,206,148,127,150,140,118,124,157,140,174,163,158,194,171,151,148,140,149,158,161,171,185,204,179,170,210,160,145,154,150,151,160,158,126,134,166,176,148,210,167,161,193,173,167,173,161,162,158,177,188,184,201,136,125,129,135,167,176,166,149,190,154,128,196,188,66,62,66,69,190,197,138,118,144,128,135,150,141,160,131,131,144,178,167,171,140,132,146,193,180,173,193,192,186,147,203,149,135,119,130,199,208,192,174,127,184,173,136,205,181,185,183,188,201,195,190,155,135,170,171,163,187,134,127,126,154,176,149,126,112,167,156,117,180,188,65,62,68,71,190,187,128,119,100,133,169,160,120,158,129,96,105,159,163,178,158,148,179,192,184,187,180,150,122,90,195,135,106,136,139,171,188,188,159,134,130,110,101,200,168,197,188,208,198,205,177,145,128,117,113,128,179,150,175,173,180,166,154,117,99,139,109,84,162,189,67,63,70,72,190,176,116,108,93,89,118,108,115,112,103,94,86,147,161,202,161,154,168,161,152,135,122,107,93,82,191,107,114,112,114,140,138,121,113,107,112,79,76,195,179,181,170,163,164,140,136,133,114,108,89,112,170,186,222,163,165,146,127,114,108,106,103,73,152,190,68,64,71,74,191,163,80,82,70,65,65,69,107,105,110,102,83,142,139,157,115,96,84,71,85,107,120,112,105,78,189,104,111,64,59,57,54,81,96,101,104,90,72,189,124,123,108,83,73,70,98,115,115,104,95,105,158,153,157,95,81,64,68,98,115,100,92,83,147,190,70,65,71,74,192,155,112,106,92,53,46,75,94,122,130,108,96,139,105,127,102,98,51,53,99,97,128,116,121,94,187,84,111,94,84,50,57,122,136,128,123,119,77,184,104,111,96,72,51,71,95,120,138,131,138,108,145,117,112,94,56,51,121,129,128,131,132,91,148,190,71,66,72,76,192,154,126,140,165,68,42,52,69,79,91,84,80,137,106,124,157,166,49,46,69,73,89,85,81,75,187,98,133,150,127,49,59,69,87,90,85,70,64,184,108,121,166,106,45,51,64,78,100,89,91,103,143,127,148,161,65,46,60,85,90,98,81,69,142,190,72,67,72,77,193,194,159,169,176,152,146,145,130,121,134,140,142,156,156,160,177,185,150,147,145,127,126,139,140,129,195,141,175,175,160,149,162,155,141,133,146,131,127,200,139,174,180,165,147,146,137,125,126,150,164,133,185,163,173,173,146,145,149,142,132,150,139,144,162,190,73,67,73,77,193,221,199,198,198,208,209,209,183,169,173,170,167,188,202,198,197,197,208,208,205,169,173,170,167,169,208,199,198,197,200,208,200,194,172,170,176,173,163,212,201,198,198,203,209,209,191,171,171,175,173,171,214,198,198,198,205,205,205,180,172,173,169,167,190,191,73,69,74,79,190,234,211,211,211,211,212,212,211,211,211,211,210,226,224,211,211,211,211,211,211,211,211,211,210,210,235,216,211,211,211,211,210,210,210,210,210,210,212,237,212,211,211,211,211,211,211,210,210,210,209,218,231,211,210,210,211,211,210,210,209,209,209,208,222,131,74,69,75,79,190,249,250,251,251,250,251,251,251,251,251,251,251,251,251,251,251,251,251,251,251,251,251,251,204,186,187,187,188,189,189,190,191,191,190,190,191,191,191,190,190,190,190,190,189,188,187,186,185,184,182,181,179,178,176,175,173,171,170,168,166,163,162,159,125,79,74,71,75,80,191,250,234,202,195,250,251,251,251,251,251,233,212,190,180,196,186,198,175,176,184,198,251,251,167,135,137,138,140,141,141,142,144,144,144,144,144,144,144,144,143,142,142,141,141,140,138,136,134,131,128,126,123,120,118,115,112,110,106,103,99,95,92,88,84,80,77,73,76,80,191,250,243,163,186,251,251,251,250,251,251,235,216,184,175,177,188,193,190,169,176,181,251,246,154,135,136,138,139,140,141,142,143,144,144,144,144,144,144,144,143,143,142,141,141,140,138,136,134,131,129,126,124,121,118,116,113,110,107,104,100,96,93,90,86,83,85,98,76,80,190,249,236,234,229,250,251,251,251,251,251,248,243,234,226,233,233,233,243,219,233,231,246,167,135,136,138,139,140,140,142,143,144,145,145,145,145,145,145,145,144,143,143,142,141,141,139,136,134,132,130,127,124,121,118,116,113,110,107,104,109,128,148,170,195,219,238,247,76,80,190,249,249,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,245,164,133,134,135,137,138,141,140,140,142,143,143,145,144,143,143,143,142,142,141,140,140,139,138,136,134,132,131,129,126,124,124,132,150,170,189,213,233,246,251,252,252,251,250,248,247,73,77,103,118,120,123,124,126,129,131,133,135,137,140,141,143,145,147,148,149,151,151,152,145,132,133,135,136,138,137,240,234,140,143,144,163,251,197,142,144,144,143,143,143,142,142,141,140,139,143,153,169,188,206,224,239,250,252,252,252,252,252,252,252,252,252,251,249,248,247,72,75,79,83,86,89,92,95,98,101,104,107,109,113,116,118,121,123,125,128,130,131,132,133,135,137,138,140,141,139,177,251,180,146,143,222,246,141,146,147,147,147,149,154,168,184,202,217,233,246,252,252,252,252,252,252,252,253,252,252,252,252,252,252,252,251,249,248,248,246,78,80,83,87,90,93,95,98,100,103,106,108,111,114,117,120,122,124,127,128,130,132,133,135,137,138,140,141,142,143,134,235,237,145,170,252,193,190,227,225,200,223,238,250,251,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,251,250,248,248,248,246,79,82,88,94,91,104,101,101,107,105,108,111,114,117,120,122,125,127,130,131,133,135,137,139,140,142,143,144,145,147,150,181,252,201,231,246,202,218,216,213,243,251,251,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,251,250,249,248,248,247,246,83,86,90,93,93,97,99,102,105,107,110,112,114,117,120,122,125,127,129,131,132,134,136,141,151,167,185,200,218,234,245,223,237,250,252,216,233,230,230,238,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,250,250,251,248,247,247,246,247,246,82,84,86,90,93,95,98,101,104,106,109,112,115,118,121,124,126,133,149,166,184,206,223,237,246,248,249,249,248,249,249,247,214,252,244,208,218,215,242,238,251,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,230,217,249,180,223,230,211,246,246,83,85,89,91,94,96,99,102,105,107,112,122,141,162,185,206,225,240,247,248,248,248,249,249,249,249,249,249,249,249,249,249,228,234,214,236,233,230,243,231,249,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,252,251,251,244,243,248,240,241,241,239,246,246,83,86,90,93,98,114,136,162,184,207,229,243,247,247,248,248,248,248,248,249,249,249,249,249,249,249,249,249,249,249,249,249,247,217,207,225,226,225,223,216,251,252,252,252,252,251,250,249,249,249,249,249,249,249,249,249,249,249,248,247,247,246,244,244,244,244,243,243,246,246,133,161,184,211,233,243,246,247,246,247,247,247,247,248,248,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,247,242,222,221,221,229,248,252,252,252,252,246,131,95,93,93,93,93,93,93,93,93,93,92,93,93,93,92,92,92,92,92,92,92,94,235,246,244,245,246,246,246,246,247,247,247,247,247,247,247,248,248,248,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,250,251,251,251,251,252,247,136,88,86,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,88,235,246,246,247,247,247,247,248,247,247,247,248,248,248,248,248,248,248,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,249,250,250,250,250,250,250,251,251,252,143,88,86,121,99,121,85,84,84,84,84,84,93,130,136,133,134,147,128,131,146,134,136,85,87,236,246,248,248,248,248,248,248,248,248,248,248,249,248,249,248,249,249,249,249,250,250,250,249,250,250,249,249,249,249,249,249,249,249,250,250,250,250,250,250,251,251,251,251,251,97,86,85,110,193,114,84,83,83,83,83,83,91,134,132,144,167,147,151,153,146,164,161,85,87,237,248,248,248,248,170,105,104,104,104,105,104,105,104,105,105,105,105,105,105,105,105,105,105,106,105,106,105,106,106,106,106,106,106,106,106,106,106,106,106,106,106,106,106,105,86,84,84,107,123,108,83,83,83,83,83,83,86,113,132,120,124,140,125,126,141,125,134,84,86,221,247,248,248,171,87,85,84,84,84,84,84,84,84,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,85,84,83,83,83,83,83,83,83,83,83,83,83,83,83,84,84,83,83,84,84,85,84,84,84,86,203,248,247,226,88,84,83,83,82,82,82,82,82,84,88,83,83,84,84,83,83,84,83,82,81,84,83,90,84,84,84,85,90,84,84,88,94,88,84,84,84,84,84,84,83,85,83,82,81,82,85,90,88,88,87,84,82,81,90,95,84,85,84,87,91,100,105,101,89,85,202,247,248,225,86,85,74,77,85,83,83,84,83,101,84,93,103,86,91,73,80,87,83,86,79,82,84,101,95,105,84,92,72,85,83,88,108,100,98,89,83,98,102,82,83,71,80,83,101,85,100,134,125,106,111,98,81,76,71,88,82,84,93,112,143,133,141,164,119,85,202,248,248,225,87,86,75,67,95,127,114,123,127,160,196,203,197,91,82,87,72,83,124,155,132,126,152,170,202,199,83,74,81,69,104,130,165,163,167,183,195,206,184,78,68,80,72,130,118,133,155,150,132,172,202,170,79,55,67,73,124,126,154,177,184,166,202,208,165,84,202,248,248,225,87,115,110,126,165,144,147,135,138,140,185,191,181,85,122,104,127,176,183,172,153,167,188,188,190,178,79,125,96,151,182,193,173,164,135,172,192,195,163,79,120,86,134,151,157,192,177,174,167,147,198,145,84,126,91,141,189,203,202,192,192,191,187,205,141,84,203,248,248,225,86,160,204,183,128,148,158,159,138,115,134,152,157,85,176,206,181,171,152,129,130,142,123,122,131,184,78,189,194,204,190,190,165,152,141,120,174,165,163,81,184,192,162,165,190,172,128,135,131,136,158,156,94,190,205,183,218,220,214,206,202,182,151,144,136,83,203,248,247,224,86,146,219,206,136,153,144,140,172,136,131,129,156,85,164,220,196,157,175,168,169,144,146,106,120,177,78,180,202,196,197,189,169,160,152,125,164,179,185,81,185,204,179,172,171,165,146,131,127,159,177,172,94,198,205,201,195,188,183,176,167,167,161,171,149,83,202,247,248,225,87,160,188,150,133,141,130,165,169,124,115,130,179,86,186,212,168,168,184,169,176,146,145,119,130,167,78,188,202,174,162,173,173,182,169,141,165,205,187,81,182,180,146,161,176,169,169,159,161,157,174,172,94,180,175,142,149,180,188,192,169,165,169,144,152,83,203,248,247,225,87,159,127,118,142,111,139,190,167,133,134,114,184,86,176,148,148,156,175,150,183,180,178,148,175,161,78,176,143,154,181,190,190,189,168,141,146,199,186,81,165,129,134,155,166,174,162,149,149,141,159,160,93,157,129,148,168,188,193,163,169,188,162,147,139,83,202,247,248,225,87,128,116,89,144,146,204,211,175,130,121,112,191,86,126,169,123,152,172,214,215,195,184,165,197,186,78,126,197,140,187,183,200,222,208,164,135,191,180,80,120,210,113,133,154,194,195,178,132,130,128,144,92,119,205,126,145,172,220,224,214,199,166,143,129,83,202,248,248,225,87,149,116,114,149,170,214,218,211,178,117,133,199,87,184,146,134,133,194,223,227,220,191,154,182,197,78,185,135,197,193,214,231,227,213,155,142,187,176,79,173,112,116,120,156,214,219,207,130,135,134,140,92,160,122,161,147,212,226,225,214,173,142,122,118,83,203,248,247,224,87,139,126,123,144,134,206,213,195,140,97,118,203,86,149,92,101,130,184,223,217,199,167,152,178,194,78,165,134,167,180,201,223,219,189,147,149,157,161,79,137,82,100,93,159,210,219,182,121,133,178,172,91,143,128,139,133,170,229,222,186,136,131,116,123,82,202,248,248,225,87,126,131,128,114,96,141,136,119,107,92,112,188,86,108,97,82,123,158,161,155,126,134,149,163,177,78,139,134,140,173,197,197,178,167,147,173,183,168,78,103,102,92,123,133,158,158,131,148,163,221,169,90,132,130,124,129,112,124,155,109,99,130,152,129,82,203,248,247,225,86,126,133,123,115,101,106,116,120,131,100,114,194,84,142,114,108,114,155,152,133,103,130,131,149,147,77,163,155,188,179,161,197,180,149,149,182,185,156,77,146,108,135,143,152,144,148,169,160,150,164,155,88,121,116,130,130,107,125,131,104,111,133,146,122,82,202,247,248,225,86,124,156,135,130,123,123,146,118,112,115,148,161,83,135,136,118,136,125,136,146,141,140,133,133,128,75,155,181,189,144,167,163,164,117,155,169,181,154,76,168,165,181,179,152,142,150,188,137,138,159,138,86,111,92,114,140,127,125,146,123,119,146,144,110,82,202,248,248,225,86,123,172,162,158,144,152,174,120,102,123,135,135,80,130,140,114,119,123,166,148,141,131,104,115,109,74,157,180,159,158,197,182,161,152,119,148,155,135,75,162,160,140,157,162,172,169,191,157,160,155,125,84,104,83,105,121,151,140,134,94,76,140,126,103,82,202,248,248,224,86,118,167,164,150,188,218,200,160,130,138,112,97,74,124,127,100,94,158,164,143,119,130,117,90,88,73,157,190,160,155,178,179,186,167,156,129,123,97,74,144,155,154,169,166,185,166,153,137,128,97,79,82,97,82,88,110,123,142,139,139,121,99,90,81,82,201,247,248,225,86,113,167,144,145,154,157,145,127,109,109,99,80,71,112,101,95,72,93,109,105,110,105,100,90,74,71,155,187,136,137,142,144,139,127,115,111,94,79,73,125,150,137,148,142,131,119,123,108,107,75,64,80,90,68,70,93,109,102,105,120,103,103,72,68,81,202,248,247,224,86,94,103,93,87,77,66,87,104,123,113,105,73,69,87,69,65,57,60,62,81,105,113,115,90,71,70,127,138,99,74,65,64,92,106,107,105,102,71,72,96,93,93,80,67,64,89,105,100,97,95,61,77,71,58,46,54,55,58,85,100,96,92,92,64,81,201,247,248,225,86,62,90,82,73,46,46,146,130,133,120,135,66,67,63,84,79,67,41,45,92,106,146,135,136,86,70,70,86,83,67,44,62,145,154,130,117,128,66,70,70,84,81,65,47,78,136,153,140,120,118,69,70,71,81,73,57,45,82,114,133,145,119,121,69,81,202,248,248,225,86,61,92,103,79,45,43,62,76,74,79,80,60,67,66,84,97,77,38,43,56,73,81,74,76,58,70,73,82,90,78,42,47,58,81,84,84,72,54,70,74,83,87,75,43,53,60,72,85,81,67,54,69,78,81,93,62,45,52,60,72,86,75,62,55,81,202,247,248,225,86,118,132,136,140,145,142,139,120,114,116,116,108,75,122,135,125,146,150,143,144,115,116,114,116,106,72,129,139,120,148,143,142,131,114,115,130,112,104,76,128,138,127,147,148,143,140,121,115,123,113,94,85,123,140,132,145,144,137,125,115,108,114,116,89,81,202,248,248,225,86,166,195,194,204,209,210,207,172,177,175,171,168,88,180,194,195,205,210,211,205,172,176,172,172,168,79,193,194,195,206,207,207,198,173,176,174,172,161,80,200,194,196,208,210,209,199,174,173,174,169,148,94,199,194,197,209,205,200,191,174,173,177,173,138,82,202,248,247,224,87,78,75,76,76,77,76,77,76,76,75,75,74,79,76,75,76,77,77,77,77,76,76,76,75,74,79,75,75,76,76,77,77,77,76,76,76,76,75,80,75,75,76,77,77,77,76,76,76,76,75,75,80,74,75,76,76,77,76,76,76,76,75,75,75,84,201,247,248,225,87,84,84,84,84,84,84,84,83,83,83,83,83,83,83,84,84,84,84,84,83,83,83,83,83,82,82,83,84,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,85,202,248,248,224,86,84,78,73,75,74,76,73,72,73,72,75,73,74,72,72,72,72,72,72,72,72,72,72,72,77,82,82,82,77,73,73,73,74,75,74,75,74,73,73,79,77,73,73,73,73,75,73,74,74,73,73,78,77,73,73,73,73,74,73,74,74,73,73,79,84,202,247,248,225,86,84,58,51,57,48,61,50,50,51,51,61,49,56,52,48,48,48,48,48,48,48,48,48,48,55,82,82,81,69,68,68,68,69,73,73,78,94,74,68,71,69,67,68,68,68,72,73,76,90,83,68,70,69,68,68,68,68,71,74,73,90,87,69,71,82,202,248,248,225,86,84,60,58,48,48,61,49,47,49,91,138,92,97,97,134,98,109,48,47,47,47,47,47,47,54,82,82,81,68,68,125,140,130,143,133,131,170,100,70,69,68,67,116,146,135,142,139,126,162,144,70,69,68,67,108,146,141,145,140,115,169,152,71,70,82,202,248,248,224,86,84,58,56,51,48,55,58,51,51,112,142,112,122,107,134,113,125,48,48,48,48,48,48,48,54,82,82,81,68,68,134,142,141,153,136,129,160,99,72,69,68,67,126,146,146,152,143,126,176,106,73,69,69,67,116,146,154,154,144,117,153,146,74,70,82,202,247,248,225,86,84,58,48,56,52,49,60,63,63,66,62,57,65,52,62,53,55,48,48,48,48,48,48,48,54,82,82,81,68,68,74,78,77,78,82,95,114,83,68,69,68,67,72,78,76,77,82,90,125,103,68,69,69,67,72,78,77,76,83,85,122,115,69,70,82,202,248,247,225,86,84,64,52,53,59,54,54,63,63,56,53,60,52,52,52,52,52,52,52,52,52,52,52,52,60,83,83,82,71,68,69,69,70,73,71,72,72,69,68,71,71,67,68,68,69,72,70,71,72,68,67,71,71,68,68,68,68,72,71,71,73,69,68,72,83,202,247,248,225,87,85,83,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,83,84,84,84,81,77,76,76,76,76,76,76,76,76,76,79,80,76,76,75,75,75,75,75,75,75,75,79,80,77,75,75,75,75,75,75,75,75,76,80,85,203,248,248,226,90,88,86,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,87,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,85,86,85,85,85,85,85,85,86,86,85,85,86,86,86,86,87,89,203,248,248,248,228,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,216,215,213,203,205,213,214,214,204,209,214,203,197,199,199,197,202,212,209,205,214,214,213,205,203,213,215,216,216,228,248,248,249,248,249,248,249,248,249,248,248,249,249,249,249,248,249,248,249,248,249,249,248,248,248,249,249,248,249,248,249,249,248,249,249,249,249,248,248,249,248,247,247,244,231,235,245,247,245,234,239,231,229,242,243,229,228,237,233,245,247,245,235,230,244,247,248,248,249,249,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,245,243,243,243,241,241,240,236,222,225,237,238,229,226,227,235,240,241,234,225,225,228,237,237,225,221,234,243,246,247,248,248,248,248,248,249,249,249,249,249,249,249,249,249,249,249,249,248,228,222,219,210,242,214,228,206,228,249,249,249,249,249,249,249,249,249,249,249,248,245,143,128,127,127,127,126,126,126,123,122,123,124,122,123,122,124,125,125,124,121,122,121,123,123,121,123,125,208,244,248,249,248,248,248,248,248,248,248,248,248,248,249,249,249,249,249,249,247,112,133,154,147,234,159,178,127,191,249,249,249,248,248,248,248,249,249,249,248,248,242,122,105,105,106,105,105,105,105,105,106,105,105,105,105,104,105,104,105,105,104,105,105,104,105,105,105,105,182,240,248,248,248,248,248,248,248,248,248,249,249,249,249,249,249,249,249,248,248,206,190,194,203,248,185,207,191,230,249,249,249,249,249,249,249,249,249,249,249,248,242,124,108,107,107,107,107,107,130,135,135,126,149,140,108,125,135,137,117,138,132,109,107,107,106,107,107,107,180,241,248,248,248,248,248,243,249,248,249,249,249,249,249,249,249,248,248,248,248,248,248,248,248,248,248,248,248,248,248,249,249,249,249,249,249,248,249,249,249,249,242,125,111,109,109,109,109,109,160,188,191,169,185,164,110,138,201,176,174,183,180,116,108,109,108,108,110,110,180,241,248,249,248,248,248,247,243,248,249,249,249,249,249,239,149,146,146,146,146,146,146,145,146,184,218,218,219,219,219,219,219,219,207,249,249,248,249,249,249,248,241,127,113,112,111,111,111,112,164,152,172,166,204,190,119,159,153,177,128,181,179,117,111,112,111,111,112,113,179,240,247,248,248,248,248,248,248,244,244,244,240,249,249,235,139,137,139,182,188,172,168,137,138,204,252,252,252,252,252,252,252,252,219,249,249,249,249,249,249,249,242,129,115,114,114,114,114,114,149,170,157,115,163,115,115,139,174,161,127,193,195,119,114,114,113,114,115,114,173,238,248,249,249,249,249,248,248,248,248,248,249,249,249,235,139,137,138,175,177,154,163,137,138,204,252,252,252,252,252,252,252,252,219,249,249,249,249,249,249,248,241,131,117,117,117,116,115,116,116,117,116,117,116,116,116,116,117,117,117,118,116,116,117,116,116,116,116,116,168,227,246,248,248,248,248,248,249,248,249,249,249,249,249,236,139,138,138,137,137,137,137,138,138,193,238,237,237,237,237,237,237,237,211,249,249,248,249,249,249,248,243,132,118,118,118,117,117,117,117,117,117,117,117,117,116,116,117,117,117,117,117,116,117,117,117,117,117,118,172,221,237,248,248,248,248,248,240,241,240,240,243,240,242,240,225,228,228,228,228,228,228,228,229,229,229,229,229,229,229,229,230,229,238,249,249,248,249,248,249,248,246,216,205,204,202,197,187,184,187,196,186,183,182,183,182,181,185,194,194,184,179,179,181,178,178,180,190,183,202,226,243,248,248,248,248,248,237,243,242,241,243,242,241,242,243,242,243,244,246,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,248,247,245,245,245,244,239,225,223,230,224,223,223,233,229,225,235,242,242,235,225,228,232,224,222,223,231,223,227,242,247,248,248,248,247,243,245,246,244,244,244,245,245,245,246,244,244,245,247,248,248,248,248,248,249,249,248,248,248,249,248,248,248,248,248,249,248,248,248,248,248,248,248,248,248,247,246,241,232,228,226,231,226,231,243,245,246,246,247,246,245,243,231,227,231,226,228,234,241,247,247,248,248,248,242],"w":[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,1,1,1,1,1,1,0,1,1,1,1,0,1,1,1,1,0,0,0,0,0,1,1,1,0,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,1,1,0,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,1,1,0,1,1,1,0,1,0,0,0,1,1,0,1,0,0,1,1,0,1,1,0,0,0,0,0,0,1,1,1,0,0,0,1,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,1,0,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,1,1,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,1,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,1,0,0,1,0,1,0,0,1,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,1,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,1,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,1,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,1,0,0,0,0,0,0,0,1,0,1,1,1,1,0,0,0,0,0,0,0,1,0,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,1,0,0,0,0,0,0,1,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,1,0,0,1,1,1,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1,0,0,0,0,1,1,0,0,0,1,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,0,0,0,1,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,1,0,0,0,1,1,0,0,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,1,1,1,1,0,1,0,1,1,0,0,0,0,0,1,0,0,1,1,1,0,1,0,0,0,1,0,0,1,0,0,0,0,1,1,0,0,0,0,0,0,0,1,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,1,1,0,0,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,1,0,1,1,1,1,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,1,0,1,1,0,0,0,0,1,0,0,0,1,0,0,1,1,1,1,1,1,1,1,0,0,1,1,1,0,1,1,1,0,1,1,1,0,0,0,0,0,0,1,1,1,0,1,1,0,0,0,0,0,0,1,0,1,1,1,1,1,0,0,0,0,0,0,0,1,1,1,0,1,1,0,0,0,0,0,0,0,1,1,1,0,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,0,0,1,1,1,1,0,0,0,1,1,1,1,0,0,1,1,1,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,1,1,0,1,1,0,0,1,1,0,1,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,1,1,1,1,1,1,1,0,0,1,0,0,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,0,1,0,0,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,0,0,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,0,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,0,1,0,1,1,0,0,0,1,1,1,1,1,1,1,1,1,0,1,0,0,0,0,0,1,1,1,0,0,1,1,0,0,0,0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,1,0,1,0,0,1,0,1,1,1,1,1,0,0,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,1,1,0,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,1,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,1,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,1,1,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,1,0,0,0,1,1,0,0,0,0,0,0,0,1,1,0,0,1,1,0,0,0,0,0,1,0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,1,1,1,1,0,0,0,0,1,0,0,1,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,1,1,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,0,0,0,1,0,1,0,1,0,1,1,0,1,0,1,0,0,0,1,0,0,0,0,0,1,1,0,0,0,0,0,1,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,1,0,0,1,1,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,1,1,0,0,0,0,1,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,1,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,1,0,0,1,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,0,0,1,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,1,1,0,1,1,1,0,1,0,0,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,0,1,1,0,1,0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0,0,0,0,1,1,0,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,1,1,0,1,1,1,1,0,1,1,1,0,0,0,0,0,1,1,0,0,1,1,1,1,0,0,0,0,0,1,1,1,1,1,1,1,1,0,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]};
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
  /* 대전 화면의 카드 모습 견본(초상화 파일과 그림이 다른 니케·초상화가 없는 니케). 키: 초상화 코드, 코드가 없으면 'id:니케id'.
     기본값은 받은 영상에서 뽑은 것, 검색 덱의 칸을 고치면 그 모습을 더 기억함(LOGM.sa, 니케당 3개) */
  const BLSA0 = {"1020":[{"gh":17,"v":"8/f48/j49Pn58/X28PP09Pf38vb18vb19fn69Pj58/f38fX22dTPsrW27O/w7fDx6Ojp4+Dh8fLy7O7v9Pf49fn69vn6+Pz+fndxent6rqOit56cvKKiq46QnoOFwK2w8vT1+Pz+2trZ3+DggXl2cG5utpyZ2cjG07653MTCy7G0wo6Zvqyr8/X22trZ3t7fX1VTrpiX5tza8PDw8e/t8+zp38rFzoWT2bi20sjHrq2vyMnLkXZ24dXT9fHx5dnW7Onp8/T08/Hw6KCw68nMubCsaGdotLe4tJOS2NPQ4szI4MnF6+Xl8Ovr8O7t8Ky77tPWwLWvWlhXqautup2b5drW9ejh6N/b28/M69zY3MvI5KOv8dvd18W+YVlZ2dXVsJ2ZzLi0mG92xKqm3dXR18nG49nV1Kut6dLOzrq1fWpn2s3KxrWv3crD8s7M8efj8ezn6ODbt5uYyKql7dXOw6ijjHFrzb66s6up3NbR+fDp+Pfx+fLt9e3o1aKjrJCN0rm1tJqUpod+y7u2uri23NPN9e/o7+jj8ejj+fLr8c7H4riw08fCxbGrrIh9yrq2rKupnpqW7+je+PHo+PHq+PHo2NDKqJWRzcnHvqulr4p+zLu3k5ucYmFipouB587A1L6zlJCMfXp6npWTyKqmuaSdsYl+y7mzvc/ZZWZqSklMZmBjYVpbXlxer5yZnpqYzLKs5cW+u5WPwa+onp6gqIh+fmlkhnJrW09NfYGJnpmZ5tnQ2p6T0Z2MuoV+u6ihvbW1opCLppiV2cG518bBkZihkZCX3Kuk26aVxoSDymF8q5SQ"}],"5008":[{"gh":17,"v":"5+rp7/Pz9Pn68vb38fT16evs7vPz9Pn59Pn69Pn58/j48vb3tNi/4ODf8PT08/X44uLk7e/x8PL05ebn5OXm9Pj49vr79vr7s9e84d/e7/Dy6+3v8fT38fT34+DfwLex0szQ39/h4+TkycXBztDL5eXn3dvY6uvt8fP14N/iy8XHtKurvra7y8bK0c3HyMXE6evt8/X40c3Q4+Hh4d/ezcjGqKGcq6Ohw7u9w7u6tK+n3NvcycrM4d/jzMfK6ujm2NTU19TR4d/czcfFlIuHtKqg1tXXycnIq6Wjxb6/5uPk3drZ4t/d4+De6Obk5+XkurSzt5+f0r7B5+fp0MrH1M7N6Obl1M7M3NTS2dPR7Ovq6OXl2tfVoZibx7S23tPTxL684+Dg2dTTyL6808XE08vJ5eDf08nH2NPQmIiFtpuY1MjGvbm53NbVwLW0po+AwbCv6drb18fFwq+tx728n5CLp5eSuLOw0MnJ4tHR1sHA7Ma889/f+OnqyqulrZeUqp2ajIF8opWPxMC+vbi3zMfF3c3M9OLk9uTl89/g6Ma1m4qElIaAiH95mo6Jl5SUtLi5zcrJxrCw6tfZxHl42b/B7tzel4eEoJOOf3h0m5KMzM3Owt/o2djXw7e23M7O8dnbwbW4raeptayqtK2oe3RtSkdFeXh4wNvl3dvd2tjZ3dTV383NzMrM0c/QysXBpJ6goJuga2dmhYB6saytzszPv7u9v73Cs7K5paOroZ+on5+pvLrJvrW3raSlqKapqKKdvLi5uLa9uLW8rau0m5qmpqWwt7XDsKyyu7W2ubKxp6Wv"}],"5161":[{"gh":17,"v":"8/f48/f32tHY1cnQ0cnRsaqyn5mfo6CmlZGXcG9yY2NkpKWn3ufv1c3TzLvG29DYzsnRm5akkIqSopyio5yiY15kkomPoqCj0NbeZmJmamRqhICIZmJybWd8X1ppgn2K7OzxqqGn5ePm5+XprqKvSEVKNTU4UlJUTUtSUUlWj4aUurW+3tzhzr2+4t3h8/X4R0FJp52onpehX11hNjY5hH2C6Onv7e3w0sLFv6mlyLOa2dPSQj5HWlVjmZWm2tfiz83Zo5+pl5WbwMHGwrarsJlfrpNj3tXLYV5pbWd4fnSKiX+SwbvJ393po6Gxbmx9i4aPr5+Cvqqe4NjZgXqGjIKSi36PiXuMk32NppSh1szYvLnNsq6/6eXu3dnk7u/zhXyLk4OQmYWTnYaWkHuLaVdOc2NoioGRko2e39not7HDmZqejYSRjnyIkHx/q5SktaCxt5yXnYSHjHuJamBvvKzEYVpqlpecoJqnnZSoxri9yqu6xqKqxJ6gqo6XjneCcmRvaFxsOjhAh4iLpJyqraa5xLzMyqi1zLC5zLG6sZKam3+HbGBuZmJzPz1FiImNl4mXt63Csae8yLrOzLO/17zFvqKpgWJjc2x8Y15tODU6jY6SmYWZmo2avbPGvK7Jw7XNway5p4+WrJ2mhoCPY15rPjxEi4uQaFxwZV5pe3J+t6jEt6fDva/GtKazrKOxZl5nOzY7R0VQioiMXFViV1BdenKBwa/RrZy0v7HIyrzHkXZ2p5KSd15eQTo/h4WJenB8YltqgXeMq5y3tam0xrnFuZudm4KCyLrGoIyZUUJEcW5v"}],"5155":[{"gh":17,"v":"g4eImZmehoWJf3yCenp/eHd8hoWIhIKHq6qt8/f48vf38fb2QnhYX2BqVFVfTk1VUE5VSktRSEhPTU5SVldb4eTl9fn6+Pz9H1QxPz9GR0hSPDxFQUJJTU1VR0ZNPz9GRERKiouQ4uPkzMvJPEBFRkZPRkZROTpDMjE7OjpCWVleTEtSWFdeXFxlaGlukJCSW1lePT1GQkJNPD1IMTI6Li43OzxEWVleZmVpWFhfYmFpampyYWBkRERILy83OzxHNzlCMTE6LCw0NzdAUFBYaGVramhuc3J2fXt8XlxeOjo8MjE4OztGPTxHMC84JyYtNTQ8RURNWVhhgoGGlpCOg399gX59e3d3Pj1ENTQ+Li00KyowJiYsKioxKSkvODk+nZiUjYiFkYyLoZuZhn9+MCswJyYsJSUqKCcuJiYsMDA3P0BGi4qJj4aFr6Kgvbeyr5yam4WFTUZJIyIlISEkIyMmKCgtLy8zfHt6ppeVzbazzL26y7y51bu61bm5j4GDKCcpIiEkJCMnMzI2bGloenRyxK+u8uHi49DR6dLU6NHS5s/RoIiIRENDOjk9NzY6bWVtgnlyya2p17i47dze69ve59bY4s3PkIiHb25t4+bo0cfIa1V2n4Z2a1ZKemNfxZyZzb2+5dfab2VkdnFwxsbG6+3sz8G/hm6MpId6cFZHJiInfGZlTEdLREJDLigjd3Vz0tDP4eLhzsLAYmJkdl5RgGJQJyQpOTU7T0tULCktISAgdHJvrqupycLBtaOhODk7UkhEindrMjE0NDU5MC82MC41Pj1DQTw7XltanJCPj39+"}]};
  const saKey = (n) => (n.bl ? String(n.bl) : 'id:' + n.id);
  let SAC = []; /* 검색 덱 k의 칸별 카드 모습(인식해서 채운 덱만) */
  function matchSA(cg, es) {
    const out = [], mem = lmGet().sa || {}, sm = (k) => (BLSA0[k] || []).concat(mem[k] || []);
    const memBest = (k) => { let b = -2; sm(k).forEach((L) => { if (L.gh !== cg.gh) return; const v = memSig({ w: 0, v: L.v }).v, sc = corr(cg.g, { v, m: new Uint8Array(v.length / 3).fill(1) }) + 0.05; if (sc > b) b = sc; }); return b; };
    ports.forEach((p) => {
      if (es && !(ELS[p.c] && es.some((e) => ELS[p.c].has(e)))) return;
      let best = memBest(p.c);
      for (const wf of [1, 0.9, 0.8, 0.7, 0.6, 0.5]) for (const yo of [0, 0.03, 0.06, 0.1, 0.15]) for (const xo of [-0.1, -0.05, 0, 0.05, 0.1]) {
        const w = PW * wf, h = w * cg.asp; if (yo * PHh + h > PHh) continue;
        const s = corr(cg.g, pGrid(p.S, (PW - w) / 2 + xo * PW, yo * PHh, w, h, SA_GW, cg.gh)); if (s > best) best = s;
      }
      out.push({ c: p.c, s: best });
    });
    Object.keys(BLSA0).concat(Object.keys(mem)).forEach((k) => { /* 초상화 파일이 없는 니케는 견본으로만 */
      if (k.slice(0, 3) !== 'id:' || out.some((x) => x.c === k)) return; const n = E.get(k.slice(3)); if (!n || (es && es.indexOf(n.e) < 0)) return;
      out.push({ c: k, s: memBest(k) });
    });
    return out.sort((a, b) => b.s - a.s);
  }
  function saLearn(k, i, id) { /* 인식해서 채운 검색 덱의 칸을 고치면, 그 카드 모습을 고른 니케의 견본으로 */
    const c = SAC[k] && SAC[k][i], n = E.get(id); if (!c || !n) return;
    const m = lmGet(); m.sa = m.sa || {}; const A = m.sa[saKey(n)] = (m.sa[saKey(n)] || []).slice(-2); A.push({ gh: c.gh, v: b64(c.g.v) }); lmSave(m);
  }
  async function imgData(file) {
    const im = await new Promise((res, rej) => { const x = new Image(); x.onload = () => res(x); x.onerror = rej; x.src = URL.createObjectURL(file); });
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
    return { d: g.getImageData(0, 0, cv.width, cv.height).data, W: cv.width, H: cv.height, cv };
  }
  /* 대전 화면 한 장 → 상대·내 덱. found = 속성 아이콘이 잡힌 카드 수(10장 중) */
  /* 카드 아래 금색 띠의 이름(오른쪽 정렬, 긴 이름은 앞부분만 보임) → 같은 속성 니케 이름과 글자 모양 비교. 스킨이어도 이름은 같음 */
  function saName(D, rc, es) {
    const X = Math.round(rc.x + rc.w * 0.24), Y = Math.round(rc.y + rc.h * 0.885), W = Math.round(rc.w * 0.745), H = Math.round(rc.h * 0.085), g = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const px = X + x, py = Y + y; if (px < 0 || py < 0 || px >= D.W || py >= D.H) { g[y * W + x] = 0; continue; } const p = (py * D.W + px) * 4; g[y * W + x] = Math.min(D.d[p], D.d[p + 1], D.d[p + 2]); } /* 흰 글씨만 남도록 가장 낮은 색 채널 값(금색 띠는 파랑이 낮음) */
    const o = inkSig(g, W, H, false); if (!o) return [];
    const long = o.ink >= W * 0.8; /* 칸을 거의 채움 = 잘렸을 수 있음 */
    return Object.keys(DISP).filter((k) => !es || es.some((e) => DEL[k].has(e))).map((k) => ({ k, s: Math.max(txtSame(o, rendered(k)), long ? txtPart(o, rendered(k)) - 0.05 : -1) })).sort((a, b) => b.s - a.s);
  }
  /* 대전 화면 한 장 → 상대 덱(위쪽 줄)만. 내 덱은 읽지 않음. al: 이미 찾은 창 위치(없으면 찾음), found = 속성 아이콘이 잡힌 카드 수(10장 중) */
  function readShotSA(D, al) {
    const f = (al || alignTo(D, DLG)).f, opp = [], cells = [], used = new Set(); let h = 0;
    ['o', 'm'].forEach((row) => { for (let i = 0; i < 5; i++) { const r = cardRect(f, row, i); if (r.x >= 0 && r.y >= 0 && r.x + r.w <= D.W && r.y + r.h <= D.H && elemOf(D, r)) h++; } });
    if (h >= 6) for (let i = 0; i < 5; i++) {
      /* ① 이름이 뚜렷하면 이름으로(스킨이어도 맞음) ② 이름 후보가 여럿이면(잘린 긴 이름 등) 그 안에서 초상화로 ③ 이름을 못 읽으면 초상화로 */
      const rc = cardRect(f, 'o', i), es = elemOf(D, rc), cg = cellOf(D, rc), N = saName(D, rc, es), P = matchSA(cg, es).filter((x) => !used.has(x.c));
      const n0 = N[0], mg = n0 ? n0.s - (N[1] ? N[1].s : 0) : 0; let n = null, byName = false;
      if (n0 && n0.s >= 0.42 && mg >= 0.1) { n = E.get(idOfDisp(n0.k)); byName = true; }
      else if (n0 && n0.s >= 0.35) { let best = null; N.filter((x) => x.s >= n0.s - 0.06).slice(0, 6).forEach((x) => DISP[x.k].forEach((nk) => { const p = P.find((y) => y.c === saKey(nk)), sc = (p ? p.s : 0) + x.s * 0.5; if (!best || sc > best.sc) best = { sc, k: x.k }; })); if (best) n = E.get(idOfDisp(best.k)); }
      if (!n && P[0]) n = P[0].c.slice(0, 3) === 'id:' ? E.get(P[0].c.slice(3)) : pickVariant(P[0].c);
      if (n) used.add(saKey(n));
      if (n && byName && P[0] && P[0].c !== saKey(n)) { const m = lmGet(); m.sa = m.sa || {}; const A = m.sa[saKey(n)] = (m.sa[saKey(n)] || []).slice(-2); A.push({ gh: cg.gh, v: b64(cg.g.v) }); lmSave(m); } /* 이름은 읽혔는데 그림이 다름(스킨) → 그 모습을 기억 */
      opp.push(n ? n.id : null); cells.push(cg);
    }
    return { R: { opp }, cells, found: h };
  }
  document.addEventListener('paste', (e) => {
    const t = document.getElementById('tab-arena'), pk = document.getElementById('ar-pick');
    if (!built || !t || !t.classList.contains('on') || (pk && !pk.hidden)) return;
    const L = [...((e.clipboardData && e.clipboardData.items) || [])].filter((x) => x.kind === 'file' && x.type.startsWith('image/')).map((x) => x.getAsFile()).filter(Boolean);
    if (!L.length) return; e.preventDefault(); logImages(L);
  });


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

  /* ---------- 게임 화면 인식 ----------
     브라우저 화면 공유로 NIKKE 창을 받아 1초마다 작게 줄여 비교. 화면이 바뀌었다가 멈추면(연속 두 번 거의 같음) 그때만 판별:
       대전 화면 → 라운드에 넣고 추천 계산 / 전투 결과 화면 → 그 라운드 승패·분석
     게임에는 아무 입력도 보내지 않음(읽기만). 탭이 뒤로 가도 멈추지 않게 박자는 Worker 타이머, 화면은 ImageCapture로 받음 */
  const WATCH = { on: false, stream: null, cap: null, video: null, worker: null, busy: false, prev: null, changed: true, lastRes: '', log: [], n: 0, hint: {} };
  function watchLog(msg, ping, kind) {
    const tm = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    WATCH.log.unshift(tm + ' · ' + msg); WATCH.log = WATCH.log.slice(0, 6);
    WATCH.pl = [{ t: tm, m: msg, k: kind || 'i' }].concat(WATCH.pl || []).slice(0, 5); pipPaint(true);
    const sl = $('#lg-st'); if (sl && !blMsg) sl.textContent = WATCH.log[0]; const wb = $('#lg-wb'); if (wb) wb.classList.toggle('on', WATCH.on);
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
    if (da.sc < 0.75) return;
    if (st.ltab === 'r') return; /* 대전 화면(상대 덱)은 검색 탭에서만 */
    if (!ports) { loadPorts(); return 'later'; } /* 초상화를 아직 못 불렀으면 다음 박자에 */
    const F = full(), k = F.W / Ds.W; let al = alignTo(F, DLG, { s: da.f.s * k, ox: da.f.ox * k, oy: da.f.oy * k }); if (al.sc < 0.75) al = alignTo(F, DLG);
    const res = readShotSA(F, al); if (res.found < 6) return;
    searchDeck(res.R.opp, true, res.cells);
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
    w.addEventListener('pagehide', () => { if (WATCH.pip === w) WATCH.pip = null; });
    pipPaint(false);
  }
  function pipPaint(fresh) {
    const w = WATCH.pip; if (!w || w.closed) return; const d = w.document, h = d.getElementById('h'), l = d.getElementById('l'); if (!h || !l) return;
    const pend = BLQ.filter((q) => !q.err && !q.added && !q.dup).length;
    h.innerHTML = (WATCH.on ? '<b class="on">● 인식 중</b>' : '<b>인식 꺼짐 · DOROSYNC 탭에서 다시 켜 주세요</b>')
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

  /* ---------- 실전기록: 내 PvP 대전 기록 검색 ----------
     기록 { w: 이긴 덱, l: 진 덱, m: 메모, t, s(처음 넣은 기록) } — 덱은 니케 id 목록, 데이터에 없는 니케는 '?이름'.
     검색: 순서 상관없이 검색한 니케가 몇 기 빠졌는지로 같은 조합 → 1기 다름 → 2기 다름.
     저장: localStorage(dorosync-…)라 계정 로그인 시 다른 기기와 함께 동기화됨 */
  const LOGK = 'dorosync-arena-log-v1';
  const LSIDE = { na: '공격 덱', nd: '방어 덱', ex: '제외할 니케' };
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
  /* 이어 쓴 덱: 앞글자(노블홍자스) 또는 이름을 섞어(노이즈블베비클). 앞글자가 같은 니케가 여럿이면 PvP 티어가 높은 니케 */
  let NIDX = null, INI = {};
  function nameIdx() {
    if (NIDX) return NIDX; NIDX = {};
    Object.keys(AL).forEach((k) => { const n = !TYPO.has(k) && AL[k] && byKo[AL[k]]; if (n && k.length >= 2) NIDX[k] = n.id; });
    ALL.forEach((n) => { const k = n.ko.replace(/[^가-힣A-Za-z0-9]/g, ''); if (k.length >= 2 && !NIDX[k]) NIDX[k] = idOfDisp(dispOf(n)) || n.id; });
    return NIDX;
  }
  function iniBest(ch) {
    if (ch in INI) return INI[ch];
    const m = {}; /* 같은 니케(애장품 유무)는 하나로 */
    Object.keys(AL).forEach((k) => { const n = !TYPO.has(k) && k[0] === ch && AL[k] && byKo[AL[k]]; if (n && !m[canon(n.id)]) m[canon(n.id)] = { id: n.id, al: 0 }; });
    ALL.forEach((n) => { if (n.ko[0] === ch && !m[canon(n.id)]) m[canon(n.id)] = { id: idOfDisp(dispOf(n)) || n.id, al: 1 }; });
    const L = Object.values(m).map((x) => Object.assign(x, { r: RANKS[(E.get(x.id) || {}).rank] })).sort((a, b) => (a.r == null ? 9 : a.r) - (b.r == null ? 9 : b.r) || a.al - b.al);
    return (INI[ch] = L.length ? L[0].id : null);
  }
  function expandWord(w) {
    if (!/^[가-힣A-Za-z]{2,}$/.test(w)) return null;
    const idx = nameIdx(), out = []; let i = 0;
    while (i < w.length) {
      let hit = null;
      for (let len = Math.min(10, w.length - i); len >= 2 && !hit; len--) { const id = idx[w.substr(i, len)]; if (id) hit = [id, len]; }
      if (!hit) { const id = iniBest(w[i]); if (!id) return null; hit = [id, 1]; }
      out.push(hit[0]); i += hit[1];
    }
    return out.length >= 2 && out.length <= 5 ? out : null;
  }
  /* 글 → 덱 여러 개. 이어 쓴 단어 하나가 한 덱, 띄어 쓴 이름은 5기씩 한 덱 */
  function parseDecks(text) {
    const decks = []; let cur = []; const flush = () => { if (cur.length) { decks.push(cur); cur = []; } };
    text.replace(/\(.*?\)/g, ' ').trim().split(/\s+/).filter(Boolean).forEach((w) => {
      const t = tokOf(w);
      if (t[0] === '?') { const ex = expandWord(w); if (ex) { flush(); decks.push(ex); return; } }
      cur.push(t); if (cur.length === 5) flush();
    });
    flush(); return decks;
  }
  const deckOf = (s) => parseDecks(s)[0] || [];
  function parseLine(l) {
    if (!l || l.indexOf('>') < 0) return null;
    const i = l.indexOf('>'), w = deckOf(l.slice(0, i)), lo = deckOf(l.slice(i + 1));
    if (!w.length || !lo.length) return null;
    return { w, l: lo, m: (l.match(/\((.*?)\)/g) || []).map((x) => x.slice(1, -1).trim()).filter(Boolean).join(', ') };
  }
  const nameOf = (tok) => { if (tok[0] === '?') return tok.slice(1); const n = E.get(tok); return n ? NICK[tok] || n.ko : tok; };
  const lineOf = (r) => r.w.map(nameOf).join(' ') + '>' + r.l.map(nameOf).join(' ') + (r.m ? ' (' + r.m + ')' : '');

  let logClean = false;
  function logGet() {
    let L = null; try { L = JSON.parse(localStorage.getItem(LOGK) || 'null'); } catch (e) { /* 깨진 저장 */ }
    if (!L || !Array.isArray(L.recs)) { if (logClean === 0) return { v: 1, recs: [] }; logClean = 0; const t0 = Date.UTC(2026, 11, 13); L = { v: 1, recs: SEED.split('\n').map(parseLine).filter(Boolean).map((r, i) => Object.assign(r, { t: t0 + i, s: 1 })) }; logSave(L); logClean = true; }
    if (!logClean) { logClean = true; const n = L.recs.length, h = L.recs.some((r) => 'h' in r); logSave(L); if (L.recs.length === n && !h) { /* 바뀐 것 없음 */ } } /* 예전에 들어간 같은 전투·딜량 값 정리(한 번) */
    return L;
  }
  const recKeyOf = (r) => r.w.join(',') + '>' + r.l.join(',');
  /* 서버에 모인 다른 유저 기록(읽기 전용). 내 기록과 합쳐서 검색 */
  const ARENA_API = 'https://dorosync.bomullee88.workers.dev/arena';
  let SHARED = [], sharedAt = 0;
  const me = () => (window.doroAccount && window.doroAccount.user) || null;
  async function api(body) {
    let t = ''; try { t = await window.doroAccount.token(); } catch (e) { /* 로그인 안 됨 */ } if (!t) return { ok: false, error: 'login' };
    try { const u = me(); if (u && body.add) body.nick = u.username || ''; const r = await fetch(ARENA_API, { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return await r.json(); } catch (e) { return { ok: false, error: 'network' }; }
  }
  async function sharedLoad() {
    if (Date.now() - sharedAt < 60000) return; sharedAt = Date.now();
    try { const j = await (await fetch(ARENA_API)).json(); if (j && j.ok && Array.isArray(j.recs)) { SHARED = j.recs.filter((r) => Array.isArray(r.w) && Array.isArray(r.l)); renderLog(); } } catch (e) { /* 서버를 못 읽으면 내 기록만 */ }
    /* 아직 서버에 못 올린 내 기록(로그인 전에 쌓였거나 올리다 실패한 것)을 올림 */
    const L = logGet(); if (me() && !L.up && (await upload(L.recs.filter((r) => !r.s)))) { const L2 = logGet(); L2.up = 1; logSave(L2); }
  }
  /* 서버에 올리기: 한 번에 100판씩. 실패하면 false(다음에 다시 올리도록 표시) */
  async function upload(list) {
    for (let i = 0; i < list.length; i += 100) {
      const j = await api({ add: list.slice(i, i + 100).map((r) => ({ w: r.w, l: r.l, a: r.a || '' })) });
      if (j && j.error === 'ban') { logNote = '이 계정은 기록 추가가 막혀 있습니다.'; renderLog(); return false; }
      if (!j || !j.ok) return false;
    }
    return true;
  }
  function logAll() { const L = logGet().recs, seen = new Set(L.map(recKeyOf)); return L.concat(SHARED.filter((r) => { const k = recKeyOf(r); if (seen.has(k)) return false; seen.add(k); return true; }).map((r) => Object.assign({ sh: 1 }, r))); }
  const hasRec = (w, l) => { const k = recKeyOf({ w, l }); return logAll().some((r) => recKeyOf(r) === k); };
  /* 기록 넣기(로그인한 유저만): 이 브라우저와 서버에. 돌려주는 값 = 넣은 판 수, -1이면 로그인 필요 */
  function logAdd(list) {
    if (!me()) return -1;
    const L = logGet(), n0 = L.recs.length, t0 = Date.now(), fresh = list.filter((r) => !hasRec(r.w, r.l));
    fresh.forEach((r, i) => L.recs.push({ w: r.w, l: r.l, a: r.a || '', m: r.m || '', t: r.t || t0 + i })); logSave(L);
    const n = L.recs.length - n0;
    if (n) upload(fresh).then((ok) => { if (!ok) { const L2 = logGet(); L2.up = 0; logSave(L2); } }); /* 실패하면 다음에 탭을 열 때 다시 올림 */
    return n;
  }
  /* 같은 전투(양쪽 구성과 순서가 모두 같음)는 하나만 남김. 순서가 다르면 다른 전투 */
  function logSave(L) { const seen = new Set(); L.recs = L.recs.filter((r) => { delete r.h; const k = recKeyOf(r); if (seen.has(k)) return false; seen.add(k); return true; }); try { localStorage.setItem(LOGK, JSON.stringify(L)); } catch (e) { /* 저장 불가 */ } }


  /* 비교용: 애장품 있는 버전과 없는 버전은 같은 니케로(초상화 코드가 같음) */
  const canonC = new Map();
  const canon = (tok) => { let c = canonC.get(tok); if (c === undefined) { c = canon0(tok); canonC.set(tok, c); } return c; };
  const canon0 = (tok) => { if (tok[0] === '?') { const t = tokOf(tok.slice(1)); if (t[0] === '?') return tok; tok = t; } /* 글자로 저장된 이름도 나중에 별명이 생기면 같은 니케로 */ const n = E.get(tok); return n ? (n.bl ? 'c' + n.bl : n.id) : tok; };
  const inDeck = (deck, x) => deck.some((t) => canon(t) === canon(x));
  function logSearch(Q) {
    const out = [[], [], []];
    logAll().forEach((r) => {
      const dw = Q.filter((x) => !inDeck(r.w, x)).length, dl = Q.filter((x) => !inDeck(r.l, x)).length;
      if (dw === dl && dw <= 2) { out[dw].push({ r, me: r.w, op: r.l, res: 'm' }); return; } /* 양쪽 다 비슷하면(미러) 한 줄로 */
      if (dw <= 2) out[dw].push({ r, me: r.w, op: r.l, res: 'w' });
      if (dl <= 2) out[dl].push({ r, me: r.l, op: r.w, res: 'l' });
    });
    const ord = { l: 0, m: 1, w: 2 }; /* 검색한 덱을 뚫은 판부터 */
    out.forEach((L) => L.sort((a, b) => ord[a.res] - ord[b.res] || b.r.t - a.r.t));
    return out;
  }
  /* 니케 한 기: 니슬렁 탭 카드(포커레이드 카드) 모양. 그쪽 자료가 없으면 간단한 초상화 카드 */
  let dexMap = null;
  function pkRaw(n, label) {
    if (!n || !window.doroRaid || !window.doroRaidData) return '';
    const nn = (t) => String(t || '').replace(/[^가-힣A-Za-z0-9]/g, '');
    if (!dexMap) { const m = {}; try { (window.doroRaidData().list || []).forEach((x) => { if (x.code) m[String(x.code)] = x; m['n:' + nn(x.n)] = x; }); } catch (e) { /* 아직 준비 전 */ } if (Object.keys(m).length) dexMap = m; else return ''; }
    /* 코드로 찾고, 없으면 이름으로(게임 이름이 다른 니케: 리틀 머메이드 = 세이렌) */
    const x = (n.bl && dexMap[String(n.bl)]) || dexMap['n:' + nn(n.ko)] || dexMap['n:' + nn(n.ko.replace(/ \+$/, ''))] || dexMap['n:' + nn({ '리틀 머메이드': '세이렌' }[n.ko])]; if (!x) return '';
    try { return window.doroRaid.card(Object.assign({}, x, { cnt: 0, t: '', n: label || x.n })); } catch (e) { return ''; }
  }
  function pkCard(tok, cls) {
    const n = tok && tok[0] !== '?' ? E.get(tok) : null, nm = nameOf(tok), raw = pkRaw(n);
    return '<span class="ar-pk ' + (cls || '') + '" title="' + esc(n ? n.ko : nm) + '">' + (raw || '<span class="ar-pkf" style="--ec:' + (n ? ELC[n.e] || '#888' : '#888') + '">' + (n && img(n) ? '<img alt="" loading="lazy" src="' + esc(img(n)) + '" onerror="this.remove()">' : '') + '</span>') + '<em>' + esc(nm) + '</em></span>';
  }
  const teamHtml = (toks, cls, Q) => '<span class="lg-tm ' + cls + '" role="button" tabindex="0" data-lq-set="' + esc(toks.join(',')) + '" title="이 덱으로 검색">' + toks.map((t) => pkCard(t, Q && !inDeck(Q, t) ? 'df' : '')).join('') + '</span>';
  /* 한 판: 공격 덱 → 방어 덱(공격 쪽을 모르면 · 로). 이긴 쪽이 초록. Q: 검색한 덱(없던 니케는 주황 테두리) */
  function battleHtml(r, Q, meIsW, extra) {
    const mark = (d, on) => (Q && on ? Q.map((x) => d.find((t) => canon(t) === canon(x))).filter(Boolean).concat(d.filter((x) => !inDeck(Q, x))) : d);
    const W = teamHtml(mark(r.w, meIsW === true), 'w', meIsW === true ? Q : null), Lz = teamHtml(mark(r.l, meIsW === false), 'l', meIsW === false ? Q : null);
    const atkW = r.a === 'w' || (!r.a && meIsW === false); /* 공격 쪽을 모르면 검색한 덱을 오른쪽에 */
    return '<div class="lg-r">' + (atkW ? W : Lz) + '<span class="lg-ar' + (r.a ? '' : ' un') + '" title="' + (r.a ? '공격 → 방어' : '공격·방어 정보 없음') + '">' + (r.a ? '→' : '·') + '</span>' + (atkW ? Lz : W) + (extra || '') + '</div>';
  }
  function rowHtml(h, Q) {
    const gone = Q.filter((x) => !inDeck(h.me, x)), note = [h.res === 'm' ? '양쪽 다 검색한 덱과 비슷함' : '', gone.length ? '빠짐: ' + gone.map(nameOf).map(esc).join(', ') : '', esc(h.r.m || '')].filter(Boolean).join(' · ');
    return battleHtml(h.r, Q, h.me === h.r.w, note ? '<small class="lg-m">' + note + '</small>' : '');
  }

  let logT = 0, newT = 0, logBuilt = false, logNote = '';
  const NEWD = { on: false, a: [null, null, null, null, null], d: [null, null, null, null, null], res: '' }; /* 기록 추가 칸: 공격 덱 a → 방어 덱 d, res = 이긴 쪽 */
  const MORE = {}; /* 결과 더 보기: '덱:단계' → 보여 줄 판 수 */
  const E5 = () => [null, null, null, null, null];
  const IC = (d) => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const I_TRASH = IC('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'), I_SEARCH = IC('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>');
  const I_SCREEN = IC('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'), I_IMG = IC('<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="9" cy="9.5" r="1.6"/><path d="M4.5 17.5l5-5 3.5 3.5 2.5-2.5 4 4"/>'), I_PLUS = IC('<path d="M12 5v14M5 12h14"/>');
  function logState() { /* 검색 덱 1~5개 */
    if (!Array.isArray(st.lqs) || !st.lqs.length) st.lqs = [E5()];
    st.lqs = st.lqs.slice(0, 5).map((d) => (Array.isArray(d) ? [0, 1, 2, 3, 4].map((i) => d[i] || null) : E5()));
    if (!Array.isArray(st.lqxs)) st.lqxs = [];
    st.lqs.forEach((_, k) => { if (!Array.isArray(st.lqxs[k])) st.lqxs[k] = []; }); st.lqxs.length = st.lqs.length;
    st.ex = Array.isArray(st.ex) ? st.ex.filter((x) => x && E.get(x)) : [];
  }
  const logQuery = (k) => { const seen = new Set(); return st.lqs[k].filter(Boolean).concat(st.lqxs[k] || []).filter((x) => !seen.has(canon(x)) && seen.add(canon(x))); };
  function logQueryTouched() { const q = $('#lg-q'); if (q && q.value.indexOf('>') < 0) { q.value = ''; q.style.height = ''; } } /* 칸을 직접 고치면 글은 지움 */
  function setDecks(decks) { Object.keys(DT).forEach((k) => delete DT[k]); Object.keys(MORE).forEach((k) => { if (k !== 'all') delete MORE[k]; }); /* 덱 목록(토큰 배열들) → 검색 덱 */
    const D = decks.slice(0, 5); st.lqs = (D.length ? D : [[]]).map((d) => { const ids = d.filter((x) => x && x[0] !== '?'); return [0, 1, 2, 3, 4].map((i) => ids[i] || null); });
    st.lqxs = (D.length ? D : [[]]).map((d) => d.filter((x) => x && x[0] === '?')); SAC = []; save();
  }
  /* 화면·이미지에서 읽은 상대 덱 → 빈 검색 덱에(없으면 새 덱, 5덱이 다 찼으면 처음부터) */
  function searchDeck(toks, ping, cells) {
    const ids = (toks || []).filter((x) => x && x[0] !== '?'), uk = (toks || []).filter((x) => x && x[0] === '?'); if (ids.length + uk.length < 4) return;
    if (cells) cells = cells.filter((_, i) => toks[i] && toks[i][0] !== '?'); /* 칸 순서를 채워지는 순서에 맞춤 */
    logState(); if (st.lqs.some((a) => ids.filter((x) => a.some((y) => y && canon(y) === canon(x))).length >= 4)) return;
    let k = st.lqs.findIndex((a) => !a.some(Boolean)); if (k < 0) { if (st.lqs.length < 5) { st.lqs.push(E5()); st.lqxs.push([]); k = st.lqs.length - 1; } else { st.lqs = [E5()]; st.lqxs = [[]]; k = 0; } }
    logQueryTouched(); st.lqs[k] = [0, 1, 2, 3, 4].map((i) => ids[i] || null); st.lqxs[k] = uk; SAC[k] = cells || null; save(); renderLog();
    if (ping) watchLog('인식 완료 · 덱 ' + (k + 1) + ' 검색: ' + ids.concat(uk).map(nameOf).join(' '), true, 'ok');
  }
  /* 이미지: 전투 기록 창 → 기록, 대전 화면 → 상대 덱으로 검색 */
  async function logImages(files) {
    blMsg = '이미지를 읽는 중…'; renderLog(); await loadPorts(); const bl = []; let n = 0;
    for (const file of files) {
      let D; try { D = await imgData(file); } catch (e) { continue; }
      const ra = alignTo(D, RDLG, null, true);
      if (ra.sc >= 0.6 && blReal(D, ra.f)) { if (st.ltab === 'r') bl.push(blProcess(D, file.name || '붙여넣은 이미지', ra)); else { const q = blProcess(D, '', ra, true); if (!q.err) searchDeck(q.R); } n++; continue; } /* 등록 탭: 기록으로 · 검색 탭: 방어(오른쪽) 덱으로 검색 */
      if (st.ltab === 'r') continue;
      const res = readShotSA(D); if (res.found >= 6) { searchDeck(res.R.opp, false, res.cells); n++; }
    }
    BLQ = bl.concat(BLQ).slice(0, 20);
    blMsg = n ? '' : '읽지 못했습니다. 전투 기록 창이나 대전 화면 이미지를 넣어 주세요.'; renderLog();
  }
  /* 글 칸에 '>'가 있으면 기록 넣기(한 줄에 한 판, 이긴 덱>진 덱). 5기씩이 아니거나 못 읽은 이름이 있는 줄은 안 넣음 */
  function newLines() {
    const q = $('#lg-q'), lines = (q ? q.value : '').split(/\r?\n/).map((x) => x.trim()).filter((x) => x.indexOf('>') >= 0);
    return lines.map((x) => { const r = parseLine(x), bad = !r || r.w.length !== 5 || r.l.length !== 5 || r.w.concat(r.l).some((v) => /^\?[ㄱ-ㅎ]+$/.test(v)); return { x, r, bad }; });
  }
  function addNew() {
    const N = newLines(), ok = N.filter((o) => !o.bad); if (!ok.length) return;
    const n = logAdd(ok.map((o) => o.r)); if (n < 0) { logNote = '로그인하면 기록을 추가할 수 있습니다.'; renderLog(); return; }
    const q = $('#lg-q'); q.value = N.filter((o) => o.bad).map((o) => o.x).join('\n');
    logNote = n + '판 추가' + (ok.length > n ? ' · 이미 있는 전투 ' + (ok.length - n) + '판 제외' : ''); renderLog();
  }
  function buildLog() {
    const el = $('#ar-vl'); if (!el || logBuilt) return; logBuilt = true; logState();
    el.innerHTML = '<div class="lg"><div class="lg-hd"><div class="subtabs" id="lg-tabs"><button type="button" data-ltab="s">검색</button><button type="button" data-ltab="r">등록</button></div><button type="button" class="lg-q" data-arhelp title="사용법 보기" aria-label="사용법 보기">?</button></div><div class="lg-bar" id="lg-bar">' + I_SEARCH + '<textarea id="lg-q" rows="1" autocomplete="off" spellcheck="false" aria-label="상대 덱 검색"></textarea>'
      + '<button type="button" class="lg-ib" data-watch="toggle" id="lg-wb" title="게임 화면 인식" aria-label="게임 화면 인식">' + I_SCREEN + '</button>'
      + '<label class="lg-ib" title="이미지 불러오기" aria-label="이미지 불러오기">' + I_IMG + '<input type="file" id="lg-file" accept="image/*" multiple hidden></label></div>'
      + '<div class="lg-st"><span id="lg-st"></span></div><div id="lg-decks"></div><div id="lg-addp"></div><div id="lg-new"></div><div id="lg-blq"></div><div id="lg-res"></div>'
      + '<details id="lg-allw"><summary id="lg-alln"></summary><div class="ar-row" style="margin:10px 0"><button class="ghost sm" type="button" data-log-copy>글로 복사</button><span class="muted" id="lg-cm"></span></div><div id="lg-all"></div></details>'
      + '<details id="lg-adm" hidden><summary>기록 올린 유저</summary><div id="lg-admb" style="margin-top:10px"></div></details></div>';
    const q = $('#lg-q');
    q.addEventListener('input', () => {
      q.style.height = ''; q.style.height = Math.min(160, q.scrollHeight) + 'px'; logNote = '';
      if (q.value.indexOf('>') >= 0) { st.ltab = 'r'; clearTimeout(newT); newT = setTimeout(renderLog, 250); return; } /* 기록 넣기(등록 탭): 미리 보기 */
      if (st.ltab === 'r') return; /* 등록 탭에서는 '이긴 덱>진 덱'만 받음 */
      setDecks(parseDecks(q.value)); renderDecks(); /* 덱 칸은 바로, 검색은 타자가 멈추고 1초 뒤(다시 치면 취소) */
      clearTimeout(logT); $('#lg-res').style.opacity = '.4'; logT = setTimeout(renderLog, 1000);
    });
    q.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.shiftKey) return; e.preventDefault(); clearTimeout(logT); clearTimeout(newT); if (q.value.indexOf('>') >= 0) addNew(); else renderLog(); });
    el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-slot][role=button],[data-lq-set]')) { e.preventDefault(); e.target.click(); } });
    document.addEventListener('keydown', (e) => { const t = document.getElementById('tab-arena'), a = document.activeElement; if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !t || !t.classList.contains('on') || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return; const pkm = document.getElementById('ar-pick'); if (pkm && !pkm.hidden) return; e.preventDefault(); q.focus(); });
    el.addEventListener('change', (e) => { if (e.target.id === 'lg-file') { const L = [...(e.target.files || [])]; e.target.value = ''; if (L.length) logImages(L); } });
    $('#lg-allw').addEventListener('toggle', () => renderLog());
    $('#lg-res').addEventListener('toggle', (e) => { const d = e.target.closest && e.target.closest('[data-dt]'); if (!d) return; const k = +d.dataset.dt; DT[k] = d.open; const b = d.querySelector('.lg-db'); if (d.open && b && !b.innerHTML) b.innerHTML = battlesHtml(k, logSearch(logQuery(k))); }, true); /* 전투 목록은 펼칠 때만 그림 */
    if (!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) || /Android|iPhone|iPad|Mobile/.test(navigator.userAgent)) $('#lg-wb').hidden = true; /* 휴대폰: 화면 공유가 안 되므로 이미지 불러오기만 */
    $('#lg-adm').addEventListener('toggle', () => { if ($('#lg-adm').open) admLoad(); });
    el.addEventListener('dragover', (e) => { e.preventDefault(); });
    el.addEventListener('drop', (e) => { e.preventDefault(); const L = [...(e.dataTransfer.files || [])].filter((x) => x.type.startsWith('image/')); if (L.length) logImages(L); });
  }
  function renderDecks() {
    const dk = $('#lg-decks'); if (!dk) return; logState(); const N = st.lqs.length, any = st.lqs.some((d) => d.some(Boolean));
    if (st.ltab === 'r') { dk.innerHTML = ''; return; }
    dk.innerHTML = st.lqs.map((d, k) => '<div class="lg-dk"><div class="ar-slots" id="ar-q' + k + '">' + teamOf(d).map((n, i) => slotHtml('q' + k, n, i)).join('') + '</div>'
      + (N > 1 || d.some(Boolean) ? '<button type="button" class="lg-tb" data-qdel="' + k + '" title="이 덱 지우기" aria-label="이 덱 지우기">' + I_TRASH + '</button>' : '')
      + ((st.lqxs[k] || []).length ? '<small class="muted">+ ' + st.lqxs[k].map((x) => esc(x.slice(1))).join(', ') + '</small>' : '') + '</div>').join('')
      + (N < 5 && any ? '<button type="button" class="lg-pl" data-qadd title="덱 추가" aria-label="덱 추가">' + I_PLUS + '</button>' : '');
  }
  /* ---------- 추천 공격 덱 ----------
     검색한 덱(과 1~2기 다른 덱)을 상대한 기록에서, 상대 덱마다 이긴 판·진 판을 모음.
     가중치: 같은 덱 1 · 1기 다름 0.3 · 2기 다름 0.1(같은 덱 근거가 항상 앞서게), 그 덱이 공격해서 이긴 기록 1 · 공격 쪽을 모르면 0.7 · 방어로 이긴 기록 0.4.
     제외 니케가 낀 덱은 같은 버스트 단계의 다른 니케로 바꿔 보여 줌(기록 근거가 없는 추정) */
  const WT = [1, 0.3, 0.1];
  const setKey = (d) => d.map(canon).sort().join(',');
  function counters(Q) {
    const T = logSearch(Q), m = new Map();
    T.forEach((V, j) => { if (j >= Q.length) return; V.forEach((h) => {
      if (h.res === 'm') return;
      const r = h.r, meIsW = h.me === r.w, oppAtk = r.a ? (r.a === 'w') === !meIsW : null, f = WT[j] * (oppAtk === true ? 1 : oppAtk === null ? 0.7 : 0.4), key = setKey(h.op);
      let c = m.get(key); if (!c) { c = { deck: h.op, q: Q.length, W: 0, L: 0, w: [0, 0, 0], l: [0, 0, 0], t: 0 }; m.set(key, c); }
      if (h.res === 'l') { c.W += f; c.w[j]++; } else { c.L += f; c.l[j]++; }
      if ((r.t || 0) >= c.t) { c.t = r.t || 0; c.deck = h.op; }
    }); });
    return [...m.values()].filter((c) => c.W > c.L).sort((a, b) => exact(b) - exact(a) || (b.W - b.L) - (a.W - a.L) || b.W - a.W || b.t - a.t);
  }
  const exact = (c) => (c.w[0] > c.l[0] ? 1 : 0); /* 바로 그 덱을 이긴 기록이 있으면 먼저 */
  const evHtml = (c) => [c.q >= 5 ? '같은 덱 상대' : '검색한 니케 포함', '1기 다른 덱', '2기 다른 덱'].map((t, j) => (c.w[j] || c.l[j] ? '<span class="lg-ev e' + j + '">' + t + ' <b>' + c.w[j] + '승</b> ' + c.l[j] + '패</span>' : '')).join('');
  let statC = { n: -1 };
  function nikStats() { /* 니케별 승·패, 덱 목록(대체 니케 고를 때) */
    const R = logAll(); if (statC.n === R.length) return statC;
    const wl = {}, decks = []; R.forEach((r) => [[r.w, 1], [r.l, 0]].forEach(([d, win]) => { const set = new Set(d.map(canon)); decks.push({ set, win }); set.forEach((c) => { const x = wl[c] = wl[c] || [0, 0]; x[win ? 0 : 1]++; }); }));
    return (statC = { n: R.length, wl, decks });
  }
  function substitute(deck, EX) { /* 제외 니케 → 같은 버스트 단계에서, 남은 넷과 함께 이긴 기록이 많은 니케 */
    const S = nikStats(), out = deck.slice(), notes = [], subs = [];
    for (let i = 0; i < out.length; i++) {
      const x = out[i]; if (!EX.has(canon(x))) continue;
      const nx = x[0] === '?' ? null : E.get(x), others = out.filter((_, k) => k !== i).map(canon), seen = new Set(); let best = null;
      ALL.forEach((n) => {
        const c = canon(n.id); if (seen.has(c)) return; seen.add(c);
        if (EX.has(c) || others.indexOf(c) >= 0 || c === canon(x)) return;
        if (nx && nx.b && n.b && n.b !== nx.b) return; /* 버스트 Ⅰ·Ⅱ·Ⅲ 구성은 유지 */
        let sc = 0; S.decks.forEach((d) => { if (!d.set.has(c)) return; let k = 0; others.forEach((o) => { if (d.set.has(o)) k++; }); if (k >= 2) sc += (d.win ? 1 : -0.6) * (k - 1); });
        const w = S.wl[c] || [0, 0], rk = RANKS[n.rank]; sc += 0.3 * (w[0] - w[1]) / (w[0] + w[1] + 3) + (rk != null ? (6 - rk) * 0.02 : 0) + (nx && n.w === nx.w ? 0.05 : 0);
        if (!best || sc > best.s) best = { id: idOfDisp(dispOf(n)) || n.id, s: sc };
      });
      if (!best) return null;
      notes.push(nameOf(x) + ' → ' + nameOf(best.id)); out[i] = best.id; subs.push(canon(best.id));
    }
    return { deck: out, notes, subs };
  }
  function recsFor(Q) { /* 추천 후보(제외 니케 반영) */
    const EX = new Set((st.ex || []).map(canon)), seen = new Set(), out = [];
    counters(Q).some((c) => {
      let deck = c.deck, notes = [], subs = [];
      if (deck.some((x) => EX.has(canon(x)))) { const s = substitute(deck, EX); if (!s) return false; deck = s.deck; notes = s.notes; subs = s.subs; }
      const k = setKey(deck); if (seen.has(k)) return false; seen.add(k);
      out.push({ deck, notes, subs, c, sc: (c.W - c.L) * (notes.length ? 0.6 : 1) }); return out.length >= 8;
    });
    const ex = (x) => (x.notes.length ? 0 : exact(x.c)); return out.sort((a, b) => ex(b) - ex(a) || b.sc - a.sc);
  }
  const recDeck = (x) => '<span class="lg-tm u">' + x.deck.map((t) => pkCard(t, x.subs.indexOf(canon(t)) >= 0 ? 'sub' : '')).join('') + '</span>';
  const recHtml = (x, no, top) => '<div class="lg-cd' + (top ? ' top' : '') + '"><b class="lg-no">' + no + '</b>' + (x ? recDeck(x) + '<div class="lg-evs">' + evHtml(x.c) + (x.notes.length ? '<span class="lg-est">대체(추정): ' + esc(x.notes.join(', ')) + '</span>' : '') + '</div>' : '<div class="lg-evs">겹치지 않는 후보가 없습니다</div>') + '</div>';
  /* 덱 k와 싸운 전투 목록(뚫은 덱 · 막힌 덱) */
  const DT = {}, capOf = (n) => (n === 1 && window.innerWidth > 600 ? 20 : 8);
  function battlesHtml(k, T) {
    const Q = logQuery(k), N = st.lqs.length, lab = [Q.length >= 5 ? '같은 덱' : '검색한 니케 모두 포함', '1기 다른 덱', '2기 다른 덱'];
    return T.map((V, j) => {
      if (j >= Q.length || !V.length) return ''; /* 1기만 검색했는데 '1기 다른 덱'은 전체 기록이 됨 */
      const w = V.filter((x) => x.res === 'w').length, l = V.filter((x) => x.res === 'l').length, mk = k + ':' + j, cap = MORE[mk] || capOf(N);
      return '<div class="lg-tier"><h3>' + lab[j] + ' <small>뚫음 ' + l + ' · 막힘 ' + w + '</small></h3>' + V.slice(0, cap).map((x, i, A2) => (i === 0 || A2[i - 1].res !== x.res ? '<div class="lg-gh ' + x.res + '">' + (x.res === 'l' ? '뚫은 덱' : x.res === 'w' ? '막힌 덱' : '비슷한 덱끼리') + '</div>' : '') + rowHtml(x, Q)).join('')
        + (V.length > cap ? '<button type="button" class="lg-lk" data-more="' + mk + '" data-n="' + V.length + '">' + (V.length - cap) + '판 더 보기</button>' : '') + '</div>';
    }).join('');
  }
  /* 여러 덱: 니케가 겹치지 않게 덱마다 하나씩 고른 조합 */
  function planFor(RS) {
    const idx = RS.map((L, k) => k).filter((k) => RS[k].length); if (idx.length < 2) return null;
    let best = null; const pick = [], used = [];
    const go = (i, sc, n) => {
      if (i === idx.length) { if (!best || n > best.n || (n === best.n && sc > best.sc)) best = { n, sc, pick: pick.slice() }; return; }
      const k = idx[i];
      RS[k].slice(0, 6).forEach((x) => { const cs = x.deck.map(canon); if (cs.some((c) => used.indexOf(c) >= 0)) return; used.push(...cs); pick[i] = x; go(i + 1, sc + x.sc, n + 1); used.length -= cs.length; });
      pick[i] = null; go(i + 1, sc, n);
    };
    go(0, 0, 0);
    return best && best.n >= 2 ? idx.map((k, i) => ({ k, x: best.pick[i] })) : null;
  }
  function popular() { /* 자주 나온 덱 */
    const m = new Map(); logAll().forEach((r) => [[r.w, 1], [r.l, 0]].forEach(([d, win]) => { if (d.length !== 5) return; const k = setKey(d); let c = m.get(k); if (!c) { c = { deck: d, n: 0, w: 0 }; m.set(k, c); } c.n++; if (win) c.w++; }));
    return [...m.values()].filter((c) => c.n >= 3).sort((a, b) => b.n - a.n).slice(0, 6);
  }
  function renderLog() {
    buildLog(); const el = $('#ar-vl'); if (!el) return; logState();
    const R = logAll(), N = st.lqs.length;
    renderDecks();
    const wb = $('#lg-wb'); wb.classList.toggle('on', WATCH.on); wb.title = WATCH.on ? '게임 화면 인식 멈추기' : '게임 화면 인식';
    $('#lg-st').textContent = blMsg || logNote || (WATCH.on ? WATCH.log[0] || '' : '');
    /* 기록 추가: 공격 덱 → 방어 덱, 이긴 쪽 */
    const ap = $('#lg-addp'), full = NEWD.a.every(Boolean) && NEWD.d.every(Boolean), cls = (sd) => (NEWD.res ? (NEWD.res === sd ? 'w' : 'l') : 'u');
    const reg = st.ltab === 'r';
    el.querySelectorAll('#lg-tabs button').forEach((b) => b.classList.toggle('on', (b.dataset.ltab === 'r') === reg));
    $('#lg-q').placeholder = reg ? '이긴 덱>진 덱' : '상대 덱 (예: 자블마비홍)'; $('.lg-q').classList.toggle('new', !st.hv); $('#lg-allw').hidden = !reg;
    ap.innerHTML = reg ? '<div class="lg-addg"><div class="lg-tm ' + cls('a') + '" data-cap="공격"><div class="ar-slots" id="ar-na">' + teamOf(NEWD.a).map((n, i) => slotHtml('na', n, i)).join('') + '</div></div><span class="lg-ar" title="공격 → 방어">→</span><div class="lg-tm ' + cls('d') + '" data-cap="방어"><div class="ar-slots" id="ar-nd">' + teamOf(NEWD.d).map((n, i) => slotHtml('nd', n, i)).join('') + '</div></div></div>'
      + '<div class="ar-row lg-addr"><span class="ar-seg"><button type="button" data-newr="a" class="' + (NEWD.res === 'a' ? 'on' : '') + '">공격 승</button><button type="button" data-newr="d" class="' + (NEWD.res === 'd' ? 'on' : '') + '">방어 승</button></span>'
      + (me() ? '<button class="primary" type="button" data-newadd' + (full && NEWD.res ? '' : ' disabled') + '>추가</button>' : '<button type="button" class="primary" data-arlogin>로그인하고 등록하기</button>') + '</div>' : '';
    /* 글로 넣는 기록 미리 보기 */
    const NL = newLines();
    $('#lg-new').innerHTML = NL.length ? NL.map((o) => (o.bad ? '<div class="lg-r"><small class="lg-m">' + esc(o.x) + ' — 이긴 덱 5기 &gt; 진 덱 5기로 써 주세요</small></div>' : battleHtml(o.r, null, null))).join('')
      + '<div class="ar-row lg-addr">' + (me() ? '<button class="primary" type="button" data-log-add' + (NL.some((o) => !o.bad) ? '' : ' disabled') + '>추가</button>' : '<button type="button" class="primary" data-arlogin>로그인하고 등록하기</button>') + '</div>' : '';
    $('#lg-blq').innerHTML = reg ? blHtml() : '';
    let h = '';
    const QS = st.lqs.map((_, k) => logQuery(k)), anyQ = QS.some((Q) => Q.length);
    if (!reg && anyQ) {
      const RS = QS.map((Q) => (Q.length >= 3 ? recsFor(Q) : [])), EXN = (st.ex || []).length;
      const exBtn = '<button type="button" class="lg-lk' + (EXN ? ' on' : '') + '" data-exopen title="추천에서 뺄 니케(안 키운 니케 등)">제외 니케' + (EXN ? ' ' + EXN : '') + '</button>';
      const exList = st.exOpen ? '<div class="lg-ex">' + (st.ex || []).map((id, i) => '<span class="lg-xc">' + esc(nameOf(id)) + '<button type="button" data-exdel="' + i + '" aria-label="제외 풀기">×</button></span>').join('') + '<button type="button" class="lg-pl sm" data-exadd title="제외할 니케 추가" aria-label="제외할 니케 추가">' + I_PLUS + '</button></div>' : '';
      const plan = N > 1 ? planFor(RS) : null;
      if (plan) h += '<div class="lg-sec lg-plan"><div class="lg-hh"><h2>니케가 겹치지 않는 카운터 조합</h2></div>' + plan.map((p) => recHtml(p.x, p.k + 1, !!p.x)).join('') + '</div>';
      let first = true;
      for (let k = 0; k < N; k++) {
        const Q = QS[k]; if (!Q.length) continue;
        const T = logSearch(Q), V = T.slice(0, Q.length).reduce((a, x) => a.concat(x), []), l = V.filter((x) => x.res === 'l').length, w = V.filter((x) => x.res === 'w').length, R3 = RS[k], cap = MORE['r' + k] || 3;
        const open = DT[k] != null ? DT[k] : !R3.length && V.length > 0;
        h += '<div class="lg-sec"><div class="lg-hh"><h2>카운터 덱' + (N > 1 ? '<small>상대 덱 ' + (k + 1) + '</small>' : '') + '</h2>' + (first ? exBtn : '') + '</div>' + (first ? exList : '')
          + (R3.length ? R3.slice(0, cap).map((x, i) => recHtml(x, i + 1, i === 0)).join('') + (R3.length > cap ? '<button type="button" class="lg-lk" data-more="r' + k + '" data-n="' + R3.length + '">' + (R3.length - cap) + '덱 더 보기</button>' : '')
            : '<p class="lg-none">' + (Q.length < 3 ? '니케를 3기 이상 넣어 주세요' : '이 덱을 이긴 기록이 아직 없습니다') + '</p>')
          + (V.length ? '<details class="lg-dt" data-dt="' + k + '"' + (open ? ' open' : '') + '><summary>전투 기록 · 뚫음 ' + l + ' · 막힘 ' + w + '</summary><div class="lg-db">' + (open ? battlesHtml(k, T) : '') + '</div></details>' : '') + '</div>';
        first = false;
      }
    } else if (!reg) { /* 아무것도 안 넣었을 때: 자주 나온 덱(누르면 검색) */
      const P = popular();
      if (P.length) h = '<div class="lg-sec"><div class="lg-hh"><h2>자주 나온 덱</h2></div><div class="lg-pops">' + P.map((c) => '<div class="lg-pp" role="button" tabindex="0" data-lq-set="' + esc(c.deck.join(',')) + '" title="이 덱의 카운터 찾기"><span>' + c.deck.map((t) => pkCard(t)).join('') + '</span><small>' + c.n + '판 · 승률 ' + Math.round(c.w / c.n * 100) + '%</small></div>').join('') + '</div></div>';
    }
    const NC = reg ? 0 : Math.min(3, QS.filter((Q) => Q.length).length); /* PC: 덱 3개까지 나란히 */
    $('#lg-res').innerHTML = h; $('#lg-res').style.opacity = ''; $('#lg-res').className = NC > 1 ? 'cols' : ''; $('#lg-res').style.setProperty('--n', NC || 1);
    el.querySelector('.lg').classList.toggle('wide', NC > 1);
    $('#lg-alln').textContent = '전체 기록 ' + R.length + '판';
    $('#lg-all').innerHTML = $('#lg-allw').open ? R.slice().sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, MORE.all || 60).map((r) => battleHtml(r, null, null, (r.m ? '<small class="lg-m" style="flex:1 1 60px">' + esc(r.m) + '</small>' : '<span style="flex:1"></span>') + (r.sh ? '' : '<button class="lg-tb" type="button" data-log-del="' + r.t + '" title="이 기록 지우기" aria-label="이 기록 지우기">' + I_TRASH + '</button>'))).join('')
      + (R.length > (MORE.all || 60) ? '<button type="button" class="lg-lk" data-more="all" data-n="' + R.length + '">' + (R.length - (MORE.all || 60)) + '판 더 보기</button>' : '') : '';
    $('#lg-adm').hidden = !reg || !(window.doroAdmin && window.doroAdmin.ok && window.doroAdmin.ok());
    pipPaint(false);
  }
  /* 관리자: 유저별 올린 판 수, 그 유저 기록 전량 삭제 + 영구 차단 */
  async function admLoad() {
    const b = $('#lg-admb'); b.textContent = '불러오는 중…'; const j = await api({ list: 1 });
    if (!j || !j.ok) { b.textContent = '불러오지 못했습니다 (' + ((j && j.error) || '?') + ')'; return; }
    b.innerHTML = j.users.sort((x, y) => y.n - x.n).map((u) => '<div class="ar-row ar-sp" style="padding:4px 0"><span>' + esc(u.nick || '(이름 없음)') + ' <small class="muted">' + esc(u.uid.slice(0, 8)) + ' · ' + u.n + '판' + (u.ban ? ' · 차단됨' : '') + '</small></span>'
      + (u.ban ? '<button class="ghost sm" type="button" data-adm-unban="' + esc(u.uid) + '">차단 해제</button>' : '<button class="ghost sm" type="button" data-adm-ban="' + esc(u.uid) + '">기록 전량 삭제 · 영구 차단</button>') + '</div>').join('') || '<span class="muted">아직 올린 유저가 없습니다.</span>';
  }
  function logClick(t) {
    if (blClick(t)) return true;
    if (t.closest('[data-arhelp]')) { helpOpen(); return true; }
    if (t.closest('[data-arlogin]')) { if (window.doroAccount) window.doroAccount.open(); return true; }
    const x = t.closest('[data-x]'); if (x && x.dataset.x[0] === 'q') logQueryTouched();
    const set = t.closest('[data-lq-set]'); if (set) { const q = $('#lg-q'); q.value = ''; q.style.height = ''; st.ltab = 's'; setDecks([set.dataset.lqSet.split(',')]); renderLog(); window.scrollTo({ top: 0, behavior: 'smooth' }); return true; }
    const qd = t.closest('[data-qdel]'); if (qd) { const k = +qd.dataset.qdel; logQueryTouched(); SAC = []; if (st.lqs.length > 1) { st.lqs.splice(k, 1); st.lqxs.splice(k, 1); } else { st.lqs = [E5()]; st.lqxs = [[]]; } save(); renderLog(); return true; }
    if (t.closest('[data-qadd]')) { st.lqs.push(E5()); st.lqxs.push([]); save(); renderLog(); openPick('q' + (st.lqs.length - 1), 0); return true; }
    if (t.closest('[data-log-add]')) { addNew(); return true; }
    const lt = t.closest('[data-ltab]'); if (lt) { st.ltab = lt.dataset.ltab === 'r' ? 'r' : 's'; const q = $('#lg-q'); q.value = ''; q.style.height = ''; save(); renderLog(); return true; }
    const nr = t.closest('[data-newr]'); if (nr) { NEWD.res = NEWD.res === nr.dataset.newr ? '' : nr.dataset.newr; renderLog(); return true; }
    if (t.closest('[data-newadd]')) {
      if (!NEWD.a.every(Boolean) || !NEWD.d.every(Boolean) || !NEWD.res) return true;
      const aw = NEWD.res === 'a', n = logAdd([{ w: (aw ? NEWD.a : NEWD.d).slice(), l: (aw ? NEWD.d : NEWD.a).slice(), a: aw ? 'w' : 'l' }]);
      logNote = n < 0 ? '로그인하면 기록을 추가할 수 있습니다.' : n ? '1판 추가' : '이미 있는 전투입니다'; if (n >= 0) { NEWD.a = E5(); NEWD.d = E5(); NEWD.res = ''; } renderLog(); return true;
    }
    const mo = t.closest('[data-more]'); if (mo) { const k = mo.dataset.more; MORE[k] = Math.min(+mo.dataset.n, (MORE[k] || (k === 'all' ? 60 : capOf(st.lqs.length))) + 40); renderLog(); return true; }
    if (t.closest('[data-exopen]')) { st.exOpen = !st.exOpen; renderLog(); return true; }
    if (t.closest('[data-exadd]')) { openPick('ex', st.ex.length); return true; }
    const xd = t.closest('[data-exdel]'); if (xd) { st.ex.splice(+xd.dataset.exdel, 1); save(); renderLog(); return true; }
    const ab = t.closest('[data-adm-ban],[data-adm-unban]'); if (ab) {
      const ban = ab.dataset.admBan, id = ban || ab.dataset.admUnban;
      if (ban && !window.confirm('이 유저가 올린 기록을 모두 지우고, 다시는 올리지 못하게 막습니다. 되돌릴 수 없습니다. 진행할까요?')) return true;
      api(ban ? { ban: id } : { unban: id }).then(() => { sharedAt = 0; sharedLoad(); admLoad(); }); return true;
    }
    const del = t.closest('[data-log-del]'); if (del) {
      const L = logGet(), k = L.recs.findIndex((r) => String(r.t) === del.dataset.logDel); if (k < 0) return true;
      if (!window.confirm('이 기록을 지울까요?\n' + lineOf(L.recs[k]))) return true;
      const key = recKeyOf(L.recs[k]); L.recs.splice(k, 1); logSave(L); if (me()) api({ del: [key] }); SHARED = SHARED.filter((r) => recKeyOf(r) !== key); renderLog(); return true;
    }
    if (t.closest('[data-log-copy]')) {
      const txt = logAll().slice().sort((a, b) => (a.t || 0) - (b.t || 0)).map(lineOf).join('\n'), m = $('#lg-cm');
      const done = (ok) => { if (m) m.textContent = ok ? '복사했습니다.' : '복사하지 못했습니다.'; };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => done(true), () => done(false)); else done(false);
      return true;
    }
    return false;
  }
  /* ---------- 사용법: 짧은 장면이 저절로 넘어가는 영상 형식. 카드와 승패는 실제 기록 ---------- */
  let hvI = 0, hvT = 0, hvBack = null;
  function helpScenes() {
    const Q = deckOf('자블마비홍'), dk = (d, cls, d0, step) => '<div class="av-dk ' + cls + '">' + d.map((t, i) => pkCard(t).replace('class="ar-pk', 'style="--d:' + (d0 + i * (step || 0)).toFixed(2) + 's" class="ar-pk')).join('') + '</div>';
    const bar = (inner) => '<div class="av-in">' + I_SEARCH + '<b>' + inner + '</b>' + I_IMG + '</div>', up = (d, h) => '<div class="av-up" style="--d:' + d + 's">' + h + '</div>';
    const best = counters(Q)[0], cd = best ? best.deck : deckOf('목단 노아 스화 헬름 트리나');
    /* 자주 나온 덱 중 겹치지 않는 카운터가 모두 있는 셋 */
    const all = popular().map((c) => ({ d: c.deck, R: counters(c.deck).slice(0, 8).map((x) => ({ deck: x.deck, sc: x.W - x.L, c: x, notes: [], subs: [] })) })); let tri = all.slice(0, 3), pl = [];
    for (let a = 0, bn = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) for (let c = b + 1; c < all.length; c++) { const T = [all[a], all[b], all[c]], p = planFor(T.map((x) => x.R)) || [], n = p.filter((x) => x.x).length; if (n > bn) { bn = n; tri = T; pl = p; } }
    const PS = tri.map((x) => x.d), pick = (k) => { const p = pl.find((x) => x.k === k); return p && p.x ? p.x.deck : null; };
    return [
      ['상대 덱을 입력하세요', '이름 첫 글자만 이어 써도 됩니다. 빈칸을 눌러 골라도 됩니다.', bar([...'자블마비홍'].map((c, i) => '<span style="animation-delay:' + (0.4 + i * 0.28) + 's">' + c + '</span>').join('')) + '<div style="--cw:48px">' + dk(Q, 'o', 2, 0.12) + '</div>'],
      ['스크린샷으로도 됩니다', '대전 화면 이미지를 넣으면 상대 덱을 읽어 옵니다.', '<div class="av-shot" style="--cw:20px">' + dk(Q, 'o', 0) + 'VS' + dk(cd, '', 0) + '</div><div style="--cw:46px">' + dk(Q, 'o', 1.9, 0.12) + '</div>'],
      ['이 덱을 실제로 이긴 덱이 나옵니다', '이긴 기록이 많은 덱부터 보여 줍니다.', '<div style="--cw:40px">' + dk(Q, 'o', 0) + '</div>' + up(1, '<div style="--cw:46px">' + dk(cd, 'c', 1, 0.1) + '</div>') + (best ? up(2, '<div class="av-tag">' + (best.w[0] ? '같은 덱 상대 <b>' + best.w[0] + '승</b> ' + best.l[0] + '패' : '비슷한 덱 상대 <b>' + (best.w[1] + best.w[2]) + '승</b> ' + (best.l[1] + best.l[2]) + '패') + '</div>') : '')],
      ['여러 덱도 한 번에', '+ 로 상대 덱을 더하면 니케가 겹치지 않는 조합을 찾아 줍니다.', PS.map((d, k) => '<div class="av-row" style="--cw:24px">' + up(0.2 + k * 0.3, dk(d, 'o', 0)) + '<span class="av-tag">→</span>' + (pick(k) ? up(1.6 + k * 0.4, dk(pick(k), 'c', 0)) : '<span class="av-tag" style="width:145px;text-align:center">-</span>') + '</div>').join('')],
      ['내 전투도 등록해 주세요', '등록 탭에서 두 덱과 이긴 쪽을 고르면 모두의 검색에 반영됩니다(로그인 필요).', '<div class="av-row" style="--cw:26px">' + dk(cd, 'c', 0.2, 0.08) + '<span class="av-tag">→</span>' + dk(Q, 'o', 0.8, 0.08) + '</div><div class="av-bt"><span class="p" style="--d:2s">공격 승</span><span>방어 승</span></div><div class="av-bt"><span class="p" style="--d:3s">추가</span></div>']
    ];
  }
  function helpShow(i) {
    const m = document.getElementById('ar-help'), S = helpShow.S; hvI = (i + S.length) % S.length; clearTimeout(hvT); const s = S[hvI];
    m.querySelector('.av-st').innerHTML = s[2]; m.querySelector('.av-cap').innerHTML = '<b>' + s[0] + '</b>' + s[1];
    m.querySelector('.av-dots').innerHTML = S.map((_, k) => '<i class="' + (k === hvI ? 'on' : '') + '"></i>').join('');
    const b = m.querySelector('.av-bar i'); b.classList.remove('run'); void b.offsetWidth; b.classList.add('run');
    hvT = setTimeout(() => { if (!m.hidden) helpShow(hvI + 1); }, 5000);
  }
  function helpClose() { const m = document.getElementById('ar-help'); if (!m || m.hidden) return; m.hidden = true; clearTimeout(hvT); m.querySelector('.av-st').innerHTML = ''; if (hvBack && hvBack.isConnected) hvBack.focus(); }
  function helpOpen() {
    let m = document.getElementById('ar-help');
    if (!m) {
      m = document.createElement('div'); m.id = 'ar-help'; m.hidden = true;
      m.innerHTML = '<div class="av" role="dialog" aria-modal="true" aria-label="아레나 사용법"><div class="av-st" aria-hidden="true"></div><div class="av-bar"><i></i></div><div class="av-cap"></div><div class="av-ft"><div><button type="button" class="ghost" data-av="-1" aria-label="이전 장면">◀</button><button type="button" class="ghost" data-av="1" aria-label="다음 장면">▶</button></div><div class="av-dots"></div><div><button type="button" class="primary" data-av="x">닫기</button></div></div></div>';
      document.body.appendChild(m);
      m.addEventListener('click', (e) => { const b = e.target.closest('[data-av]'); if (e.target === m || (b && b.dataset.av === 'x')) helpClose(); else if (b) helpShow(hvI + +b.dataset.av); });
      document.addEventListener('keydown', (e) => { if (m.hidden) return; if (e.key === 'Escape') helpClose(); else if (e.key === 'ArrowRight') helpShow(hvI + 1); else if (e.key === 'ArrowLeft') helpShow(hvI - 1); });
    }
    hvBack = document.activeElement; helpShow.S = helpScenes(); m.hidden = false; helpShow(0); m.querySelector('[data-av="x"]').focus();
    if (!st.hv) { st.hv = 1; save(); renderLog(); }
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
    if (q.win && q.L.every(Boolean) && q.R.every(Boolean)) blCommit(q, true);
    return q;
  }
  /* 인식 모드: 게임에서 연 전투 기록 창 → 실전기록 */
  async function blWatch(D, al) {
    await loadPorts();
    const q = blProcess(D, '게임 화면 ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }), al, st.ltab !== 'r');
    if (q.err) return;
    if (st.ltab !== 'r') { searchDeck(q.R, true); return; } /* 검색 탭: 방어(오른쪽) 덱으로 검색 */
    if (!q.dup && BLQ.some((x) => !x.err && !x.added && sameSig(x.hash, q.hash))) { watchLog('이미 읽은 전투 기록입니다(실전기록에서 확인을 기다리는 중).'); return; }
    BLQ.unshift(q); BLQ = BLQ.slice(0, 20); renderLog();
    const need = q.L.concat(q.R).filter((x) => !x).length, deck = (a) => a.map((x) => (x ? nameOf(x) : '?')).join(' ');
    if (q.dup) watchLog('이미 기록한 전투입니다.');
    else if (q.nologin) watchLog('전투 기록을 읽었습니다. 로그인하면 기록됩니다.', true, 'w');
    else if (q.added) { WATCH.added = (WATCH.added || 0) + 1; watchLog('인식 완료 · 기록함: ' + deck(q[q.win]) + ' > ' + deck(q[q.win === 'L' ? 'R' : 'L']), true, 'ok'); }
    else watchLog('전투 기록을 읽었습니다. ' + (need ? '확인이 필요한 칸 ' + need + '개' : '') + (need && !q.win ? ', ' : '') + (!q.win ? '승패 선택' : '') + ' — 실전기록에서 골라 주세요.', true, 'w');
  }
  function blCommit(q, auto) {
    const w = q[q.win], l = q[q.win === 'L' ? 'R' : 'L'], t = Date.now();
    if (hasRec(w, l)) { q.dup = true; return; } /* 이미 있는 전투(구성·순서 같음) */
    if (!me()) { q.nologin = true; return; } q.nologin = false;
    logAdd([{ w: w.slice(), l: l.slice(), a: q.win === 'L' ? 'w' : 'l', t }]); q.added = t; q.auto = auto; /* 전투 기록 창은 왼쪽이 공격, 오른쪽이 방어 */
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
      const st0 = q.added ? '기록함' : q.dup ? '이미 기록한 전투' : q.nologin ? '로그인하면 기록할 수 있습니다' : need ? need + '칸 확인 필요' : !q.win ? '이긴 쪽을 골라 주세요' : '';
      const side = (sd) => {
        const cells = q.cells[sd].map((c, i) => { const id = q[sd][i];
          const inner = id ? pkCard(id, c.dead ? 'dead' : '') : '<span class="ar-pk ask"><span class="ar-pkf"><img alt="" src="' + c.pt + '"></span><em>?</em></span>';
          return lock ? inner : '<button type="button" class="lg-cell" data-slot="b' + k + sd + i + '" title="눌러서 고르기">' + inner + '</button>'; }).join('');
        const asks = lock ? '' : q.cells[sd].map((c, i) => (q[sd][i] ? '' : '<div class="lg-askr"><img alt="" src="' + c.nm + '">' + c.sug.map((s) => '<button type="button" class="ghost sm" data-bl-sug="' + k + sd + i + ':' + esc(s) + '">' + esc(nameOf(s)) + '</button>').join('') + '<button type="button" class="ghost sm" data-bl-type="' + k + sd + i + '">직접 입력</button></div>')).join('');
        return '<div class="lg-bs"><div class="lg-tm ' + (q.win ? (q.win === sd ? 'w' : 'l') : 'u') + '">' + cells + '</div>' + asks + '</div>';
      };
      return '<div class="lg-bl"><div class="ar-row ar-sp"><span class="' + (need && !lock ? 'lg-ask' : 'muted') + '">' + st0 + '</span><span class="ar-row" style="gap:6px">'
        + (lock ? '' : (q.winAuto ? '' : '<span class="ar-seg"><button type="button" class="' + (q.win === 'L' ? 'on' : '') + '" data-bl-win="' + k + 'L">왼쪽 승</button><button type="button" class="' + (q.win === 'R' ? 'on' : '') + '" data-bl-win="' + k + 'R">오른쪽 승</button></span>') + '<button class="primary sm" type="button" data-bl-add="' + k + '"' + (need || !q.win ? ' disabled' : '') + '>기록 추가</button>')
        + (q.added ? '<button class="ghost sm" type="button" data-bl-undo="' + k + '">되돌리기</button>' : '') + close + '</span></div><div class="lg-bg">' + side('L') + '<span class="lg-ar" title="공격 → 방어">→</span>' + side('R') + '</div></div>';
    }).join('');
  }
  function blClick(t) {
    const at = (s) => { const m = /^(\d+)([LR])(\d)/.exec(s); return m ? { q: BLQ[+m[1]], sd: m[2], i: +m[3] } : null; };
    const x = t.closest('[data-bl-x]'); if (x) { BLQ.splice(+x.dataset.blX, 1); renderLog(); return true; }
    const sg = t.closest('[data-bl-sug]'); if (sg) { const [a, id] = sg.dataset.blSug.split(':'), p = at(a); if (p && p.q) { p.q[p.sd][p.i] = id; p.q.cells[p.sd][p.i].how = 'user'; renderLog(); } return true; }
    const ty = t.closest('[data-bl-type]'); if (ty) { const p = at(ty.dataset.blType); if (p && p.q) { const v = window.prompt('니케 이름이나 별명 (선택 창에 없는 니케도 됨)'); const tok = v && tokOf(v); if (tok) { p.q[p.sd][p.i] = tok; p.q.cells[p.sd][p.i].how = 'user'; renderLog(); } } return true; }
    const wn = t.closest('[data-bl-win]'); if (wn) { const q = BLQ[+wn.dataset.blWin.slice(0, -1)]; if (q) { q.win = wn.dataset.blWin.slice(-1); renderLog(); } return true; }
    const ad = t.closest('[data-bl-add]'); if (ad) { const q = BLQ[+ad.dataset.blAdd]; if (q && q.win && q.L.every(Boolean) && q.R.every(Boolean)) { blCommit(q, false); renderLog(); } return true; }
    const un = t.closest('[data-bl-undo]'); if (un) { const q = BLQ[+un.dataset.blUndo]; if (q && q.added) { const L = logGet(), j = L.recs.findIndex((r) => r.t === q.added); if (j >= 0) { const key = recKeyOf(L.recs[j]); L.recs.splice(j, 1); logSave(L); if (me()) api({ del: [key] }); } q.added = null; q.auto = false; renderLog(); } return true; }
    return false;
  }


  window.doroArena = { show, _test: { dbg: () => ({ dlg: (D) => alignTo(D, DLG), saName, readShotSA, matchSA, cellOf, cardRect, elemOf, loadPorts, ELS, byCode, pGrid, corr, grid, getPorts: () => ports }), parseDecks: (t) => parseDecks(t), st: () => st, blq: () => BLQ, lm: () => lmGet(), watchState: () => WATCH, logImages: (L) => logImages(L), imgData: (f) => imgData(f) } }; /* _test: 점검용 */
})();
