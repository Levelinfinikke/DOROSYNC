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

  const AN_LV = '.lr{display:grid;grid-template-columns:34px repeat(5,auto);justify-content:center;align-items:center;gap:4px}.lr>small{text-align:center;font-size:12px;line-height:1.35}.wy{margin:0;font-weight:700;text-align:center;word-break:keep-all}.tp{margin:0;text-align:center;font-size:12.5px;color:#ffb21c;word-break:keep-all}.ll{display:grid;gap:4px;align-content:start}.ll>div{display:flex;align-items:center;gap:8px;min-width:0}.ll>div>b{flex:none;width:44px;font-variant-numeric:tabular-nums}.ll small{margin-left:auto;white-space:nowrap;font-size:12px}.ll .to{display:flex;align-items:center;gap:3px}.ll .to>em{font-style:normal;font-weight:700;margin-left:3px}';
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
    '#tab-arena .lg{max-width:1080px;margin:20px auto 60px;padding:22px 22px 18px;background:url(assets/img/arena-wm.webp?v=2) -44px -46px/200px auto no-repeat var(--card);border:1px solid var(--line);border-radius:20px}', /* 왼쪽 위 모서리에 걸친 아레나 문양(게임 아이콘을 업스케일해 회색으로 바꾼 것, 다른 탭 카드와 같은 진하기, 내용 뒤에 깔림) */
    '@media(max-width:600px){#tab-arena .lg{padding:14px 12px;margin-top:10px;border-radius:14px;background-size:170px auto}}',
    '#tab-arena .lg-hd{position:relative;margin:0 0 14px}',
    '#tab-arena #lg-tabs{justify-content:center;width:fit-content;max-width:100%;margin:0 auto}',
    '#tab-arena #lg-tabs button{padding:7px 15px;font-size:15px}',
    '#tab-arena .lg-hr{position:absolute;right:0;top:50%;transform:translateY(-50%);display:flex;align-items:center;gap:8px}#tab-arena .lg-mo{position:relative;display:grid;place-items:center;width:38px;height:38px;min-height:0;margin:0;padding:0;border:0;background:none;box-shadow:none;color:var(--muted);cursor:pointer}#tab-arena .lg-mo svg{width:20px;height:20px}#tab-arena .lg-mo:hover,#tab-arena .lg-mo.dmo{background:color-mix(in srgb,var(--ink) 9%,transparent);color:var(--ink)}#tab-arena .lg-mo.new::after{content:"";position:absolute;right:5px;top:5px;width:8px;height:8px;border-radius:50%;background:var(--accent)}#tab-arena #lg-dm .hq{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;box-shadow:inset 0 0 0 2px currentColor;font-size:12px;font-weight:800}',
    'main.wrap:has(>#tab-arena.on){max-width:1720px}',
    '#tab-arena .lg.wide{max-width:max(1080px,calc(var(--n)*430px))}',
    '@media(min-width:1100px){#tab-arena #lg-res.cols .lg-alt{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:14px 18px;align-items:start}#tab-arena #lg-res.cols .lg-pg{grid-template-columns:repeat(var(--n),minmax(0,1fr))}#tab-arena #lg-res.cols .lg-alt .lg-sec{margin:0;padding:0;border:0}}',
    /* 검색창 */
    '#tab-arena .lg-bar{display:flex;align-items:center;gap:6px;padding:6px 8px 6px 16px;border:1px solid var(--line);border-radius:26px;background:color-mix(in srgb,var(--ink) 7%,var(--card));color:var(--muted)}',
    '#tab-arena .lg-bar:focus-within{border-color:var(--accent)}',
    '#tab-arena #lg-q{flex:1;min-width:0;border:0;outline:0;background:none;color:var(--ink);font:inherit;font-size:17px;line-height:1.5;resize:none;padding:4px 6px;height:34px;max-height:160px;border-radius:0!important;box-shadow:none}',
    '#tab-arena #lg-q:placeholder-shown{overflow:hidden;white-space:nowrap}',
    '#tab-arena .lg-ib{display:inline-grid;place-items:center;width:40px;height:40px;border-radius:50%!important;border:0;background:none;color:var(--muted);cursor:pointer;padding:0}',
    '#tab-arena .lg-ib:hover{background:color-mix(in srgb,var(--ink) 10%,transparent);color:var(--ink)}',
    '#tab-arena .lg-ib.on{background:var(--accent);color:var(--accent-ink)}',
    '#tab-arena .lg-st:has(>span:empty):not(:has(>button:not([hidden]))){display:none}','#tab-arena .lg-dk .lg-askr{flex:1 1 100%;width:0;min-width:100%}',
    '#tab-arena .lg-st{margin:8px 16px 0;font-size:12.5px;color:var(--muted);display:flex;justify-content:space-between;gap:10px;align-items:center}',
    '#tab-arena .lg-lk{border:0;background:none;color:var(--muted);font:inherit;font-size:13px;cursor:pointer;padding:2px 4px;border-radius:6px!important}',
    '#tab-arena .lg-lk:hover,#tab-arena .lg-lk.on{color:var(--accent-text)}',
    '#tab-arena [data-more]{display:block;margin-top:6px}',
    /* 니케 카드(결과·추천): 니슬렁 카드 + 아래 이름 */
    ':is(#tab-arena,#ar-help,#ar-pick,#ar-sv,#ar-rp,#lg-fx) .ar-pk{display:inline-grid;justify-items:center;gap:2px;--cw:46px;vertical-align:top}',
    /* 이름은 초상화 아래 검은 그라데이션 안에(별명, 최대 4글자). 카드 글자 크기 = 카드 폭/8.4 */
    ':is(#tab-arena,#ar-help,#ar-pick,#ar-sv,#ar-rp,#lg-fx) :is(.ar-pk,.ar-s) .pk-bt{padding:2em 0 .5em;text-align:center;background:linear-gradient(transparent,rgba(8,10,12,.82) 48%,rgba(8,10,12,.95))}:is(#tab-arena,#ar-help,#ar-pick,#ar-sv,#ar-rp,#lg-fx) :is(.ar-pk,.ar-s) .pk-nm{font-size:min(2.5em,14px);line-height:1.2;letter-spacing:-.05em;overflow:visible;text-overflow:clip;color:#fff;text-shadow:0 1px 2px #000}:is(#tab-arena,#ar-help,#ar-pick,#ar-sv,#ar-rp,#lg-fx) :is(.ar-pk,.ar-s) .pk-nm.l4{font-size:min(2em,13px)}:is(#tab-arena,#ar-help,#ar-pick,#ar-sv,#ar-rp,#lg-fx) :is(.ar-pkf,.ar-s:not(.pks)) .pk-bt{position:absolute;left:0;right:0;bottom:0;font:900 calc(var(--cw,var(--sl,56px))/8.4) "Pretendard","Malgun Gothic",sans-serif}:is(#tab-arena,#ar-help,#ar-pick,#ar-sv,#ar-rp,#lg-fx) :is(.ar-pkf,.ar-s:not(.pks)) .pk-nm{display:block;font-weight:900;white-space:nowrap}',
    ':is(#tab-arena,#ar-help,#ar-pick,#ar-sv,#ar-rp,#lg-fx) .ar-pk .pk{cursor:inherit;touch-action:auto;transform:none}',
    ':is(#tab-arena,#ar-help,#ar-pick,#ar-sv,#ar-rp,#lg-fx) .pk .pk-co{display:none}', /* 아레나 카드에는 이름·기업 표시 없음 */
    ':is(#tab-arena,#ar-help,#ar-pick,#ar-sv,#ar-rp,#lg-fx) .ar-pkf{display:block;width:var(--cw);aspect-ratio:9/16;position:relative;border-radius:6px;overflow:hidden;background:var(--input);border-top:3px solid var(--ec,#888)}',
    ':is(#tab-arena,#ar-help,#ar-pick,#ar-sv,#ar-rp,#lg-fx) .ar-pkf img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 8%}',
    '#tab-arena .ar-pk:is(.df,.ask) :is(.pk,.ar-pkf){outline:2px solid var(--accent);outline-offset:0;border-radius:5px}#tab-arena .ar-pk.df .pk-bt{background:linear-gradient(transparent,#ffa81f 42%)}#tab-arena .ar-pk.df .pk-nm{color:#1a1204;text-shadow:none}#tab-arena .ar-pk.sa :is(.pk,.ar-pkf){filter:grayscale(.75) brightness(.55)}',
    '#tab-arena .ar-pk.ask :is(.pk,.ar-pkf){outline:2px dashed var(--warn-ink)}',
    '#tab-arena .ar-pk.dead :is(.pk,.ar-pkf){filter:grayscale(1) brightness(.55)}',
    ':is(#tab-arena,#ar-help,#ar-pick,#ar-sv,#ar-rp,#lg-fx) .ar-pk.no :is(.pk,.ar-pkf){filter:grayscale(1);opacity:.45}',
    '#tab-arena .lg-none button{margin-left:10px}',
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
    '#tab-arena #lg-decks:empty{display:none}#tab-arena #lg-pr .ar-seg{justify-content:center;margin:14px 0 0}#tab-arena #lg-pr .ar-seg button{padding:7px 16px}','#tab-arena #lg-decks.gz{align-items:start}#tab-arena #lg-decks.gz>.lg-pl{margin-top:calc(var(--sl,56px)*.885 - 10px)}#tab-arena #lg-decks .lg-gs{flex:1 1 100%;width:0;min-width:100%;margin:6px 0 0;box-sizing:border-box}@media(min-width:761px){#tab-arena #lg-decks .lg-gs{gap:6px}#tab-arena #lg-decks .lg-gs>small{flex:1 0 100%;text-align:center}#tab-arena #lg-decks .lg-gb{--cw:25px;padding:5px 6px;gap:2px}}@media(min-width:1280px){#tab-arena #lg-decks.al.f.gz>.lg-pl{margin:0;top:calc(var(--sl,56px)*.885 + 8px)}}',
    '@media(min-width:1280px){#tab-arena #lg-decks.al{position:relative;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:12px 8px}#tab-arena #lg-decks.al .lg-dk{justify-content:center}#tab-arena #lg-decks.al>.lg-pl{justify-self:center}#tab-arena #lg-decks.al.f>.lg-pl{position:absolute;right:-14px;top:50%;margin:0;transform:translateY(-50%)}}',
    '@media(max-width:600px){#tab-arena{--sl:min(56px,calc((100vw - 92px)/5))}#tab-arena .ar-slots{gap:4px}#tab-arena :is(.lg-sl,.ar-s){width:var(--sl)}#tab-arena .lg-tm .ar-slots{--sl:min(54px,calc((100vw - 84px)/5))}#tab-arena .lg-dk{gap:2px}#tab-arena .ar-s .x{width:22px;height:22px;line-height:22px;font-size:14px;right:0;top:0}#tab-arena .lg-pl{width:40px;height:40px}}',
    '#tab-arena .lg-dk{display:flex;flex-wrap:wrap;align-items:center;gap:4px}',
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
    /* 카드: 왼쪽에 덱, 오른쪽에 위부터 전적 · 올린 유저 */
    '#tab-arena :is(.lg-ls,.lg-pg){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:8px;align-items:start}#tab-arena .lg-cw{container-type:inline-size;min-width:0}',
    '#tab-arena .lg-cd{--cw:min(58px,calc((100cqw - 126px)/5));position:relative!important;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:stretch;gap:6px 8px;padding:8px;border:1px solid var(--line);border-radius:12px;background:color-mix(in srgb,var(--ink) 3%,transparent)}',
    '#tab-arena .lg-cd.top{z-index:auto;box-shadow:none;transition:none;border-color:color-mix(in srgb,var(--ok) 60%,transparent);background:color-mix(in srgb,var(--ok) 10%,transparent)}', /* 사이트 헤더 .top 규칙 무효화 */
    '#tab-arena .lg-cd .ar-pk{--cw:inherit}', /* 긴 이름은 카드 폭에서 …으로 → 오른쪽 내용이 밀려 내려가지 않음 */
    '#tab-arena .lg-cd>.lg-no{position:absolute;left:-1px;top:-1px;z-index:7;min-width:20px;padding:0 6px;box-sizing:border-box;height:20px;line-height:20px;text-align:center;font-size:12px;border-radius:12px 0 9px 0;background:var(--line);color:var(--ink)}',
    '#tab-arena .lg-cd.top>.lg-no{background:var(--ok);color:var(--card)}',
    '#tab-arena .lg-cd .lg-tm{flex:none;padding:0;border:0;gap:3px}',
    '#tab-arena .lg-in{min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px}#tab-arena .lg-in .lg-evs{justify-items:center}.cpi{width:1.12em;height:1.12em;margin-right:.32em;vertical-align:-.17em;flex:none}#tab-arena .lg-cp{display:inline-flex;align-items:center;color:var(--muted);font-size:12.5px;font-weight:700;line-height:1.2;font-variant-numeric:tabular-nums;white-space:nowrap}#tab-arena .lg-cp b{margin-left:.5em;font-weight:800;color:var(--muted)}#tab-arena .lg-cp b.cpr{color:var(--bad)}#tab-arena .lg-cp b.cpg{color:var(--ok)}#tab-arena .lg-cp.t{position:absolute;left:0;right:0;top:calc(100% + 7px);justify-content:center;font-size:14px;color:color-mix(in srgb,var(--ink) 82%,transparent)}#tab-arena :is(.ar-slots,.bx>.s):has(>.lg-cp){position:relative}#tab-arena :is(.lg-dk,.bx):has(>*>.lg-cp)>*:not(.lg-nk,.lg-ask,.lg-askr){margin-bottom:26px}#tab-arena .lg-dk>.lg-dn{width:26px;text-align:center}#tab-arena .lg-dk>.lg-dn .vsi{vertical-align:middle}#tab-arena .lg-dk:not(:has(.lg-dn))>.lg-nk{position:relative;left:-21px}@media(max-width:760px){#tab-arena .lg-dk:not(:has(.lg-dn))>.lg-nk{left:-14px}}.vsi{display:inline-grid;place-items:center;vertical-align:-.2em;line-height:0}.vsi svg,#tab-arena .vsi svg{display:block;width:1.25em;height:1.25em;margin:0}#tab-arena .lg-dn .vsi svg{width:19px;height:19px}#tab-arena .ar-seg .vsi svg{width:17px;height:17px}.vsi.vm{margin-right:.35em}#tab-arena .an-hd small .vsi{margin:0 0 0 .4em}:is(.lr>small,.av-pip .r>span) .vsi{margin-top:3px}#tab-arena .lg-in .lg-ev{font-size:13px}#tab-arena .lg-in .lg-ev:is(.e0,.e1) b{font-size:21px}#tab-arena .lg-in .lg-nb{margin:-6px 0;padding:6px 2px}',
    '#tab-arena .lg-evs{display:grid;justify-items:end;min-width:0;font-size:12.5px;line-height:1.25;color:var(--muted)}',
    '#tab-arena .lg-ev{white-space:nowrap}',
    '#tab-arena .lg-ev b{color:var(--ink)}',
    '#tab-arena .lg-ev.e0 b{color:var(--ok);font-size:18px;font-weight:800}',
    '#tab-arena .lg-nb{display:inline-flex;align-items:center;gap:3px;margin:-6px -4px -6px 0;padding:6px 4px 6px 0;border:0;background:none;box-shadow:none;color:var(--muted);font:inherit;font-size:12.5px;line-height:1.25;white-space:nowrap;cursor:pointer}#tab-arena .lg-nb:hover svg{color:var(--ink)}#tab-arena .lg-nb svg{flex:none;transition:transform .15s}#tab-arena .lg-nb[aria-expanded=true] svg{transform:rotate(180deg)}#tab-arena .lg-ev.e1 b{color:var(--ok);font-size:16px;font-weight:800}#tab-arena .lg-ev.e1 small{margin-right:4px;font-size:11px}#tab-arena .lg-nr>h4{grid-column:1/-1;margin:0;font-size:12px;font-weight:600;color:var(--muted)}',
    '#tab-arena .lg-nr{grid-column:1/-1;min-width:0;--cw:35px;display:grid;grid-template-columns:repeat(auto-fill,minmax(236px,1fr));gap:6px 14px;max-height:300px;overflow:auto;padding:8px 3px 3px;border-top:1px solid var(--line)}#tab-arena .lg-nr>div{display:flex;align-items:center;gap:10px;font-size:13px;color:var(--muted)}#tab-arena .lg-nd{display:flex;gap:4px}#tab-arena .lg-nr .lg-ev b{color:var(--ok)}',
    '#tab-arena .lg-cd>.lg-est{grid-column:1/-1;font-size:12.5px}',
    '#tab-arena .lg-op{display:inline-flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:4px 10px}#tab-arena .lg-op .ar-seg button{font-size:13px;padding:5px 12px}',
    '#tab-arena .lg-ck{display:flex;flex-wrap:wrap;align-items:center;gap:6px}#tab-arena .lg-ck button{display:inline-flex;align-items:center;gap:4px;min-height:34px;margin:0;padding:0 13px 0 9px;border-radius:99px!important;border:1px solid var(--line);background:none;box-shadow:none;color:var(--muted);font:inherit;font-size:13.5px;font-weight:700;white-space:nowrap;cursor:pointer;transition:transform .14s,border-color .15s,color .15s}#tab-arena .lg-ck button:active{transform:scale(.95)}#tab-arena .lg-ck svg{width:15px;height:15px;opacity:.28}#tab-arena .lg-ck .on{border-color:var(--accent);color:var(--accent-text)}#tab-arena .lg-ck .on svg{opacity:1}@media(max-width:600px){#tab-arena .lg-plan .lg-hh>.lg-op{justify-content:flex-start}#tab-arena .lg-plan .lg-ck{order:1;flex:1 0 100%}#tab-arena .lg-ck button{min-height:40px}#tab-arena .lg-ck.n{flex-wrap:nowrap;gap:5px}#tab-arena .lg-ck.n button{flex:1;justify-content:center;min-width:0;padding:0 2px;font-size:13px}#tab-arena .lg-ck.n svg{display:none}}#tab-arena .lg-skip{cursor:pointer}#tab-arena .lg-skip:hover{border-color:var(--accent)!important}',
    '#tab-arena .lg-none+.lg-none{margin-top:6px}#tab-arena .lg-pg{align-items:stretch}#tab-arena .lg-cd.lg-skip{height:100%;min-height:100px;box-sizing:border-box;border-color:var(--line);background:linear-gradient(to top right,transparent calc(50% - 1.5px),var(--x) calc(50% - 1px),var(--x) calc(50% + 1px),transparent calc(50% + 1.5px)),linear-gradient(to bottom right,transparent calc(50% - 1.5px),var(--x) calc(50% - 1px),var(--x) calc(50% + 1px),transparent calc(50% + 1.5px)),color-mix(in srgb,var(--muted) 16%,transparent);--x:color-mix(in srgb,var(--muted) 55%,transparent)}',
    '#tab-arena .lg-dn{flex:none;width:16px;text-align:center;font-size:14px;color:var(--muted)}',
    '#tab-arena .lg-none{margin:0;padding:10px 12px;border:1px dashed var(--line);border-radius:14px;text-align:center;color:var(--muted);font-size:14px}',
    '#tab-arena .lg-dt{margin-top:8px}',
    '#tab-arena .lg-dt>summary{cursor:pointer;padding:8px 2px;font-size:14px;color:var(--muted)}',
    '#tab-arena .lg-dt>summary:hover{color:var(--ink)}',
    '#tab-arena .lg-pgn{display:inline-flex;align-items:center;gap:4px;font-size:13px;color:var(--muted)}#tab-arena .lg-pgn b{min-width:46px;text-align:center;font-weight:600;font-variant-numeric:tabular-nums}#tab-arena .lg-pgn button{width:34px;height:34px;padding:0 0 5px;border:0;border-radius:8px;background:none;color:var(--text);font-size:22px;line-height:1;cursor:pointer}#tab-arena .lg-pgn button:hover{background:var(--accent-soft)}',
    '#tab-arena .lg-pops{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}',
    '#tab-arena .lg-pp{--cw:min(50px,calc((100vw - 96px)/5));display:grid;gap:8px;justify-items:center;padding:12px 10px 10px;border:1px solid var(--line);border-radius:14px;cursor:pointer}',
    '#tab-arena .lg-pops.df{grid-template-columns:repeat(6,minmax(0,1fr))}#tab-arena .lg-pops.df>*{grid-column:span 2}#tab-arena .lg-pops.df>:nth-child(3n+1):nth-last-child(2){grid-column:2/span 2}#tab-arena .lg-pops.df>:nth-child(3n+1):last-child{grid-column:3/span 2}@media(max-width:880px){#tab-arena .lg-pops.df>:nth-child(n):nth-last-child(n){grid-column:span 3}#tab-arena .lg-pops.df>:nth-child(odd):last-child{grid-column:2/span 4}}@media(max-width:600px){#tab-arena .lg-pops.df>:nth-child(n):nth-last-child(n){grid-column:1/-1}}#tab-arena .lg-pops.df .lg-pp{--cw:min(44px,calc((100vw - 96px)/5))}@media(max-width:600px){#tab-arena .lg-pops.df{gap:7px}}',
    '#tab-arena #lg-sg{display:flex;flex-wrap:wrap;gap:7px;margin:10px 4px 0}#tab-arena #lg-sg[hidden]{display:none}#tab-arena #lg-sg button{display:inline-flex;align-items:center;gap:6px;flex:none;min-height:32px;padding:0 13px 0 10px;border:1px solid var(--line);border-radius:99px;background:color-mix(in srgb,var(--ink) 5%,var(--card));color:var(--text);font:inherit;font-size:13.5px;font-weight:600;cursor:pointer;white-space:nowrap}#tab-arena #lg-sg svg{width:14px;height:14px;opacity:.6}#tab-arena #lg-sg button.on,#tab-arena #lg-sg button:hover{border-color:var(--accent);background:var(--accent-soft)}#tab-arena .lg-kw{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) minmax(0,1.1fr);gap:12px 22px;margin-top:16px}#tab-arena .lg-kw h3{margin:0 0 8px;font-size:14px;font-weight:700;color:var(--muted)}#tab-arena .lg-kw>div>div{display:flex;flex-wrap:wrap;gap:7px}#tab-arena .lg-kn{--cw:50px;padding:0;border:0;background:none;border-radius:6px;cursor:pointer;box-shadow:none;min-height:0}#tab-arena .lg-kn{border-radius:5px!important}#tab-arena .lg-kn.on{outline:3px solid var(--accent);outline-offset:1px}#tab-arena .lg-kw .lg-tg{height:32px;padding:0 12px 0 9px;gap:5px;border:0;box-shadow:none;font-family:inherit;font-size:13px;cursor:pointer}#tab-arena .lg-kw .lg-tg.ty{padding:0 12px}#tab-arena .lg-kw .lg-tg svg{width:14px;height:14px}#tab-arena .lg-kw .lg-tg.on{color:#1a1204;background:#ffa81f}#tab-arena .lg-kw .lg-tg.on svg{color:#1a1204}#tab-arena .lg-kw+.lg-kd,#tab-arena .lg-kw+.lg-none{margin-top:24px}#tab-arena .lg-kd+.lg-dt{margin-top:16px}#tab-arena #lg-dvo~.lg-sec,#tab-arena .lg-kd+.lg-dv{margin-top:26px}#tab-arena .lg-kd .lg-lk{display:block;margin:12px auto 0}' +
    '@media(max-width:760px){#tab-arena .lg-kw{grid-template-columns:minmax(0,1fr);gap:12px}#tab-arena .lg-kn{--cw:min(50px,calc((100vw - 90px)/6))}#tab-arena #lg-sg{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:10px -12px 0;padding:0 12px}#tab-arena #lg-sg::-webkit-scrollbar{display:none}}' +
    '#tab-arena .lg-dfb{border:1px solid var(--line);border-radius:999px;background:none;color:var(--text);font:inherit;font-size:13px;font-weight:600;padding:5px 16px;min-height:32px;cursor:pointer}#tab-arena .lg-dfb:hover,#tab-arena .lg-dfb.on{border-color:var(--accent);background:var(--accent-soft)}#tab-arena .lg-pp.sel{border-color:var(--accent)}#tab-arena .lg-dv .g{display:grid;gap:10px}#tab-arena .lg-dv .r{--cw:min(52px,calc((100vw - 475px)/10));display:grid;grid-template-columns:auto 154px auto;justify-content:center;align-items:center;gap:0 14px}#tab-arena .lg-dv .bx{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--line);border-radius:16px;background:color-mix(in srgb,var(--ink) 3%,transparent);transition:border-color .15s}#tab-arena .bx.ok,#tab-arena #lg-decks.multi .lg-dk.ok{cursor:grab}#tab-arena .lg-dv .bx .no{width:16px;color:var(--muted)}@media(hover:hover){#tab-arena .bx.ok:hover:not(:has([data-slot]:hover)),#tab-arena #lg-decks.multi .lg-dk.ok:hover:not(:has([data-slot]:hover)){border-color:var(--accent)}}#tab-arena #lg-decks.multi .lg-dk{padding:10px 12px;border:1px solid var(--line);border-radius:16px;background:color-mix(in srgb,var(--ink) 3%,transparent);transition:border-color .15s}@media(max-width:760px){#tab-arena #lg-decks.multi .lg-dk{box-sizing:border-box;width:min(100%,360px);justify-content:center}}#tab-arena .lg-dv .h b{width:calc(var(--cw)*5 + 86px)}#tab-arena .lg-dv .h b:first-child{width:calc(var(--cw)*5 + 114px)}#tab-arena .lg-dv .h b:nth-child(2){width:154px}#tab-arena .lg-dv .no.op{display:none}#tab-arena .lg-dv .r.h{padding:0 12px;border:0;color:var(--muted);font-size:14px;text-align:center}#tab-arena .lg-dv .h b{font-weight:600}#tab-arena #lg-dvo>*{margin-top:20px}#tab-arena .lg-dv .no{font-size:17px;text-align:center}#tab-arena .lg-dv .s{position:relative;display:grid;grid-template-columns:repeat(5,var(--cw));gap:5px}#tab-arena .lg-dv .s :is(.lg-sl,.ar-s){width:var(--cw)}#tab-arena .lg-dv .s .ar-s .x{width:18px;height:18px;line-height:18px;font-size:12px}#tab-arena .lg-dv .gs{cursor:pointer}#tab-arena .lg-dv .gs .ar-pk{--cw:inherit;opacity:.55}#tab-arena .lg-dv .gs i{position:absolute;left:50%;top:50%;z-index:9;transform:translate(-50%,-50%);padding:3px 14px;border-radius:99px;background:#10151de6;color:#fff;font-style:normal;font-size:13px;font-weight:700}#tab-arena .ar-pk.mv :is(.pk,.ar-pkf){outline:2px solid #4c9dff;border-radius:5px}#tab-arena .ar-pk.mv .pk-bt{background:linear-gradient(transparent,#4c9dff 42%)}#tab-arena .ar-pk.mv .pk-nm{color:#07131f;text-shadow:none}#tab-arena .lg-dvs{display:grid;max-width:420px;margin:0 auto}#tab-arena .lg-dvs>div{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:4px 9px;padding:12px;border-radius:14px;background:color-mix(in srgb,var(--ink) 5%,transparent)}#tab-arena .lg-dvs span{flex:1 1 100%;text-align:center;font-size:14px;color:var(--muted)}#tab-arena :is(.lg-dvs,.lg-pst) i{font-style:normal;color:var(--muted)}#tab-arena .lg-dvs b{font-size:19px;color:var(--muted)}#tab-arena .lg-dvs i+b{font-size:28px;color:var(--ink)}#tab-arena .lg-dvs i+b.g{color:var(--ok)}#tab-arena .lg-dvs i+b.r{color:var(--bad)}#tab-arena .lg-sec>.lg-dvj{list-style:none;margin:14px 0;padding:0;display:grid;gap:7px;justify-content:center;font-size:15px}#tab-arena .lg-dvj small{margin-left:7px;color:var(--muted)}#tab-arena .lg-pst i+b{font-size:22px}#tab-arena .lg-pst b:has(+i){font-size:15px;color:var(--muted)}#tab-arena .lg-dvk{display:block;margin:16px auto 0}@media(max-width:760px){#tab-arena .lg-dv .r{--cw:min(48px,calc((100vw - 158px)/5));grid-template-columns:auto;justify-items:center;gap:8px}#tab-arena .lg-dv .g{gap:22px}#tab-arena .lg-dv .wl{grid-template-columns:auto;gap:3px;padding:2px 14px}#tab-arena .lg-dv .wl b{width:30px;height:30px;font-size:12px}#tab-arena .lg-dv .bx{gap:6px;padding:11px 5px 11px 7px;border-radius:14px}#tab-arena .lg-dv .bx .no{width:24px;font-size:15px}#tab-arena .lg-dv .no.op{display:block;font-size:11.5px;white-space:nowrap}#tab-arena .lg-dv .r.h{display:none}#tab-arena .lg-dvs>div{padding:10px 4px}#tab-arena .lg-dvs span{font-size:12.5px}#tab-arena .lg-dvs i+b{font-size:24px}}#tab-arena .lg-hh h2{white-space:nowrap}@media(max-width:600px){#tab-arena .lg-hh:has(.lg-pgn){flex-wrap:wrap;gap:4px 6px}#tab-arena .lg-hh:has(.lg-pgn) h2{font-size:17px}#tab-arena .lg-hh h2 .i-wd{height:18px;margin-right:7px}#tab-arena .lg-hh .lg-pgn{gap:2px;margin-left:auto}#tab-arena .lg-hh .lg-pgn b{min-width:44px}#tab-arena .lg-dfb{min-height:36px}#tab-arena .lg-dfx{padding:12px 8px}}',
    '#tab-arena .lg-pp:hover,#tab-arena .lg-pp:focus-visible{border-color:var(--accent);outline:0}',
    '#tab-arena .lg-pp .ar-pk{--cw:inherit}',
    '#tab-arena .lg-pp>span{display:flex;gap:4px}',
    '#tab-arena .lg-pp{position:relative}#tab-arena .lg-pp>.lg-no{position:absolute;left:-1px;top:-1px;z-index:7;min-width:24px;height:22px;line-height:22px;padding:0 6px;box-sizing:border-box;text-align:center;font-size:12.5px;border-radius:14px 0 9px 0;background:var(--line);color:var(--ink)}#tab-arena .lg-pp.n1>.lg-no{background:var(--ok);color:var(--card)}#tab-arena .lg-sec+.lg-sec{margin-top:22px}',
    '@media(max-width:600px){#tab-arena :is(.lg-plan,.solo) .lg-hh{flex-wrap:wrap}#tab-arena :is(.lg-plan,.solo) .lg-hh h2{flex:1 0 100%}#tab-arena .lg-pops{grid-template-columns:1fr}#tab-arena .lg-r:not(.lg-rec){justify-content:center;gap:4px 3px;padding:7px 0}#tab-arena .lg-r+.lg-r{border-top:1px solid var(--line)}#tab-arena .lg-r .lg-tm{padding:3px;gap:2px;border-radius:8px}#tab-arena .lg-r .ar-pk{--cw:min(34px,calc((100vw - 104px)/10))}#tab-arena .lg-r .lg-ar{font-size:13px;width:14px;text-align:center}#tab-arena .lg-r .lg-m{flex:1 1 60%;font-size:11.5px}#tab-arena #lg-decks{margin-top:12px;gap:8px}#tab-arena #lg-decks.multi{--sl:min(46px,calc((100vw - 124px)/5))}#tab-arena .multi .ar-s .x{width:18px;height:18px;line-height:18px;font-size:12px}#tab-arena .lg-bar{padding-left:12px;gap:2px}#tab-arena #lg-q{font-size:16px}}',
    '@media(max-width:760px){#tab-arena #lg-tabs{display:none}#ar-vl .lg{position:relative}#tab-arena .lg-hd{position:absolute;right:-6px;top:6px;margin:0;z-index:2}#tab-arena .lg-hd:has(+.lg-bar[hidden]){position:relative;display:flex;justify-content:flex-end;top:0;margin:0 0 4px}#tab-arena .lg-hr{position:static;transform:none}#tab-arena .lg-mo{width:40px;height:40px}#tab-arena .lg-bar{margin-right:38px}}', /* 휴대폰: 검색·등록은 하단 메뉴에서 */
    /* 결과 */
    '#tab-arena #lg-res,#tab-arena #lg-blq{margin-top:18px}',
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
    '#tab-arena #lg-addp{margin:10px 4px 0;text-align:center}',
    '#tab-arena #lg-bar[hidden]{display:none}#tab-arena .lg-rg{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;max-width:460px;margin:0 auto}#tab-arena .lg-rb{display:grid;justify-items:center;gap:8px;padding:22px 10px;border:1px solid var(--line);border-radius:14px!important;background:color-mix(in srgb,var(--ink) 5%,var(--card));color:var(--ink);font:inherit;font-size:15px;cursor:pointer;box-shadow:none}#tab-arena .lg-rb svg{width:30px;height:30px}#tab-arena .lg-rb:hover{border-color:var(--accent)}#tab-arena .lg-rb:has(em){position:relative}#tab-arena .lg-rb em{position:absolute;left:-11px;top:-13px;width:50px;height:50px;display:grid;align-content:center;justify-items:center;gap:1px;border-radius:50%;background:#3b4890;box-shadow:0 2px 6px rgba(0,0,0,.35);color:#fff;font-size:11.5px;font-weight:800;line-height:1.1;font-style:normal}#tab-arena .lg-rb em svg{width:24px;height:24px;margin-top:-3px}#tab-arena .lg-rb.on em{display:none}#tab-arena .lg-rb.on{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}#tab-arena .lg-rb:focus-visible{outline:2px solid var(--accent);outline-offset:2px}',
    '#tab-arena .lg-bl .lg-bg{display:grid;grid-template-columns:auto auto auto;justify-content:start;align-items:center;gap:8px}',
    '@media(max-width:780px){#tab-arena .lg-bl .lg-bg{grid-template-columns:auto}#tab-arena .lg-bl .lg-bg>.lg-ar{transform:rotate(90deg);justify-self:start;margin-left:150px}}',
    '#tab-arena .lg-bl{border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-top:10px}',
    '#tab-arena .lg-bl .lg-bg{margin-top:8px}',
    '#tab-arena .lg-bs{display:grid;gap:6px;align-content:start}',
    '#tab-arena .lg-bl .lg-tm{display:flex;justify-content:center}',
    '#tab-arena .lg-bl .ar-pk{--cw:56px}',
    '#tab-arena .lg-cell{border:0;background:none;padding:0;margin:0;border-radius:6px!important;cursor:pointer;color:inherit;font:inherit}',
    '#tab-arena .lg-ask{font-size:13px;font-weight:700;color:var(--warn-ink)}',
    '#tab-arena .lg-askr{display:flex;flex-wrap:wrap;gap:4px;align-items:center}',
    '#tab-arena .dsk{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;padding:2px 0 10px}#tab-arena .dsk .lg-askr{justify-self:center;align-self:start}#tab-arena .dsk .m{grid-column:1}#tab-arena .dsk .f{grid-column:2}#tab-arena .dsk small{color:var(--muted);font-size:12.5px;font-weight:600}@media(max-width:760px){#tab-arena .dsk{grid-template-columns:1fr}#tab-arena .dsk .lg-askr{grid-column:1;display:grid;grid-template-columns:repeat(4,auto);justify-content:center}#tab-arena .dsk .lg-askr>small{grid-column:1/span 2;align-self:center;text-align:right}#tab-arena .dsk .lg-askr>img{grid-column:3/span 2}}#tab-arena .lg-askr>img{height:26px;border-radius:4px}','#tab-arena .lg-askr .lg-cell .ar-pk{--cw:46px}',
    '#tab-arena .lg-askr button.ghost{padding:2px 8px;font-size:12px}',
    /* 덱 고르기 · 티어 */
    '#tab-arena .lg-gs{display:flex;gap:8px;align-items:center;margin:0 0 16px;overflow-x:auto;padding:3px;scrollbar-width:none}@media(min-width:761px){#tab-arena .lg-gs{flex-wrap:wrap;justify-content:center;overflow:visible}}#tab-arena .lg-gs>small{flex:none;color:var(--muted);font-size:12.5px}#tab-arena button.lg-gx{display:inline-grid;place-items:center;width:28px;height:28px;min-height:0;margin:-6px 0;padding:0;border:0;background:none;box-shadow:none;color:var(--muted);vertical-align:middle;cursor:pointer}#tab-arena .lg-gx svg{width:14px;height:14px}#tab-arena button.lg-gx:hover,#tab-arena .lg-vs button:hover{color:var(--ink)}#tab-arena .lg-vs button{display:inline-flex;align-items:center;gap:5px;min-height:0;padding:6px 8px;border:0;background:none;box-shadow:none;color:inherit;font:inherit;cursor:pointer}#tab-arena .lg-vs svg{width:17px;height:17px}@media(max-width:760px){#tab-arena .lg-vs svg{transform:rotate(90deg)}#tab-arena #lg-decks.vs>.lg-vs{margin:-6px 0}}#tab-arena .lg-gb{--cw:36px;flex:none;display:flex;gap:3px;align-items:center;padding:6px 8px;border:1px solid var(--line);border-radius:10px!important;background:none;box-shadow:none;color:inherit;font:inherit;cursor:pointer}#tab-arena .lg-gb:hover{border-color:var(--accent)}#tab-arena .lg-gb .ar-pk{--cw:inherit}#tab-arena .lg-gb>small{margin-left:4px;color:var(--muted);font-size:11.5px;white-space:nowrap}',
    '#tab-arena .lg-fb{margin:18px 0 8px;font-size:15px}#tab-arena .lg-fb small{margin-left:6px;font-weight:400;font-size:12.5px;color:var(--muted)}',
    '#tab-arena .lg-tn{display:grid;place-items:center;border-radius:8px!important;width:26px;height:26px;font-size:14px;color:#14181f;background:#8d97a8}#tab-arena .lg-tn.tOP{background:linear-gradient(135deg,#ff5f6d,#ff9a3d);color:#2a0a05;font-size:12.5px;letter-spacing:-.3px}#tab-arena .lg-tn.t1{background:#ffc24d}#tab-arena .lg-tn.t2{background:#86d993}#tab-arena .lg-tn.t3{background:#79bdf5}#tab-arena .lg-tn.t4{background:#b3a6d9}#tab-arena .lg-hh h2 svg{width:21px;height:21px;margin-right:7px;vertical-align:-3px}#tab-arena .lg-hh h2 .i-mt{width:23px;height:23px;margin-right:8px;vertical-align:-4px}#tab-arena .lg-hh h2 .i-wd{width:auto;height:21px;margin-right:9px;vertical-align:-4px}#tab-arena{--m1:#5d687c;--m2:#333d4f;--m3:#48546a;--ms:#cbd2dd}#tab-arena .m1{stop-color:var(--m1)}#tab-arena .m2{stop-color:var(--m2)}#tab-arena .m3{stop-color:var(--m3)}#tab-arena .i-wd .sd{stroke:var(--ms)}'
    + '@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) #tab-arena{--m1:#fff;--m2:#b9bfd0;--m3:#d9dde8;--ms:#05080f}}:root[data-theme="dark"] #tab-arena{--m1:#fff;--m2:#b9bfd0;--m3:#d9dde8;--ms:#05080f}#tab-arena .lg-pp.sm{--cw:40px;padding:9px 6px 7px;gap:5px;border-radius:12px}',
    '#tab-arena .lg-tb2{--g:34px minmax(0,1fr) 54px 70px 66px 50px 76px 190px;border:1px solid var(--line);border-radius:14px;overflow:hidden}#tab-arena .lg-tb2.nk{--g:34px minmax(0,1fr) 54px 74px 70px 60px 150px}#tab-arena :is(.lg-th,.lg-td){display:grid;grid-template-columns:var(--g);gap:8px;align-items:center;padding:7px 12px;text-align:center;font-variant-numeric:tabular-nums}#tab-arena .lg-th{background:color-mix(in srgb,var(--ink) 6%,transparent);font-size:12.5px;color:var(--muted)}#tab-arena .lg-th button{border:0;background:none;box-shadow:none;color:inherit;font:inherit;padding:5px 2px;cursor:pointer;white-space:nowrap}#tab-arena .lg-th button.on{color:var(--accent-text);font-weight:700}#tab-arena .lg-th button.on::after{content:" ▾"}',
    '#tab-arena .lg-td{border-top:1px solid var(--line);cursor:pointer;font-size:14px}#tab-arena .lg-td:hover,#tab-arena .lg-td.op{background:color-mix(in srgb,var(--accent) 8%,transparent)}#tab-arena .lg-td:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}#tab-arena .lg-td .no{color:var(--muted);font-size:13px}#tab-arena .lg-tb2 .nm{display:flex;align-items:center;gap:10px;text-align:left;min-width:0}#tab-arena .lg-td .nm>b{font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tab-arena .lg-tb2.nk .nm .ar-pk{--cw:34px}#tab-arena .lg-tb2.nk .nm .ar-pk .pk-nm{display:none!important}#tab-arena .dk5{display:flex;gap:3px;--cw:46px}#tab-arena .dk5 .ar-pk{--cw:inherit}#tab-arena .lg-td .ct2{display:grid;place-items:center}#tab-arena .lg-td .cw{font-weight:700}#tab-arena .lg-td .cw.g{color:var(--ok)}#tab-arena .lg-td .cw.r{color:var(--bad)}#tab-arena .lg-td :is(.cp,.cn,.cf){color:var(--muted);font-size:13px}#tab-arena .lg-td .cx{color:var(--muted);display:flex;justify-content:center;gap:3px}#tab-arena .ar-pk.mn{--cw:35px}',
    '#tab-arena .lg-td .no em{display:block;margin-top:2px;font-size:10.5px;line-height:1.1;font-style:normal;font-weight:700;letter-spacing:-.2px}#tab-arena .lg-td .no em.up{color:var(--ok)}#tab-arena .lg-td .no em.dn{color:var(--bad)}#tab-arena .lg-gb.st{cursor:default}#tab-arena .lg-gb.st:hover{border-color:var(--line)}#tab-arena .lg-dx .lg-gb small b{color:var(--ok)}#tab-arena .lg-dx .lg-gb small b.r{color:var(--bad)}',
    '#tab-arena .lg-dx{display:flex;flex-wrap:wrap;gap:16px 34px;padding:14px 18px 18px;border-top:1px dashed var(--line);background:color-mix(in srgb,var(--ink) 3%,transparent)}#tab-arena .lg-dx h4{margin:0 0 8px;font-size:13px;color:var(--muted)}#tab-arena .lg-dx .w{flex-basis:100%}#tab-arena .lg-ms{display:flex;gap:8px}#tab-arena .lg-ms>span{display:grid;justify-items:center;gap:1px}#tab-arena .lg-ms .ar-pk.mn{--cw:40px}#tab-arena .lg-ms small{font-size:12px;font-weight:700}#tab-arena .lg-dd{display:flex;flex-wrap:wrap;gap:8px}#tab-arena .lg-ps{display:flex;gap:8px}#tab-arena .lg-ps>span{display:grid;grid-template-rows:auto 52px auto auto;justify-items:center;width:40px;font-size:13px}#tab-arena .lg-ps i{align-self:end;width:22px;height:max(3px,var(--h));border-radius:4px 4px 0 0;background:var(--line)}#tab-arena .lg-ps .b i{background:var(--ok)}#tab-arena .lg-ps .b{color:var(--ok);font-weight:700}#tab-arena .lg-ps small{font-size:10.5px;color:var(--muted);font-weight:400}',
    '#tab-arena .lg-nn{display:grid;gap:5px;min-width:0;flex:1}#tab-arena .lg-nn>b{font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tab-arena .lg-tgs{display:flex;flex-wrap:wrap;gap:4px}#tab-arena .lg-tg{display:inline-flex;align-items:center;gap:3px;height:20px;padding:0 7px 0 5px;border-radius:99px;font-size:11.5px;font-weight:700;white-space:nowrap;color:color-mix(in srgb,var(--k) 72%,var(--ink));background:color-mix(in srgb,var(--k) 16%,transparent);flex:none}#tab-arena .lg-tg svg{width:13px;height:13px;color:var(--k)}#tab-arena .lg-tg.kd{--k:#4c9dff}#tab-arena .lg-tg.ka{--k:#ff6b5e}#tab-arena .lg-tg.kc{--k:#b07cff}#tab-arena .lg-tg.kh{--k:#35b877}#tab-arena .lg-tg.kg{--k:#e0a21b}',
    '#tab-arena .lg-tgw{grid-column:2/-1;padding:0 0 5px}#tab-arena .lg-tgl{display:grid;gap:6px;text-align:left}#tab-arena .lg-tgl>span{display:grid;grid-template-columns:100px minmax(0,1fr);gap:8px;align-items:start}#tab-arena .lg-tgl .lg-tg{justify-self:start}#tab-arena .lg-tgl small{font-size:12.5px;line-height:1.5;color:var(--ink);opacity:.86;overflow-wrap:anywhere}#tab-arena button.lg-tt{padding:6px 12px;border:1px solid var(--line);border-radius:99px!important;background:none;box-shadow:none;color:var(--muted);font:inherit;font-size:12.5px;cursor:pointer}#tab-arena button.lg-tt::before{content:"";display:inline-block;width:8px;height:8px;margin-right:6px;border-radius:50%;background:var(--line)}#tab-arena button.lg-tt.on{color:var(--accent-text);border-color:var(--accent)}#tab-arena button.lg-tt.on::before{background:var(--accent)}#tab-arena .lg-dtg{display:grid;gap:5px;justify-items:start;min-width:0;font-size:13px}#tab-arena .lg-tgl small b{font-weight:700}',
    '',
    '@media(max-width:600px){#tab-arena .lg-tb2.dk .nm{flex-direction:column;align-items:flex-start;gap:6px}#tab-arena .lg-tb2.dk .lg-tgs{gap:3px}#tab-arena .lg-tb2.dk .nm .lg-tg{padding:0 5px 0 3px;font-size:10px}#tab-arena .lg-tg{height:18px;padding:0 6px 0 4px;font-size:10.5px}#tab-arena .lg-tgl>span{grid-template-columns:86px minmax(0,1fr);gap:6px}#tab-arena .lg-tgl small{font-size:12px}}',
    '#tab-arena :is(.lg-ls,.lg-pg){grid-auto-flow:row dense}#tab-arena .lg-sxd{grid-column:1/-1;min-width:0;border:1px solid var(--line);border-radius:12px;overflow:hidden}#tab-arena .lg-sxd .lg-dx{border-top:0}#tab-arena .lg-cd[data-sx]{cursor:pointer}#tab-arena .lg-cd[data-sx]:hover{border-color:var(--accent)}#tab-arena .lg-cd.sxo{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}#tab-arena button.lg-sx{position:absolute;right:2px;top:2px;z-index:6;width:26px;height:22px;min-height:0;padding:0;border:0;background:none;box-shadow:none;color:var(--muted);display:grid;place-items:center}#tab-arena .lg-sx svg{width:15px;height:15px;transition:transform .15s}#tab-arena .lg-cd.sxo .lg-sx svg{transform:rotate(180deg)}',
    '#tab-arena .lg-frw{min-width:0}#tab-arena .lg-he>div .lg-gb.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent)}#tab-arena .lg-od{margin:0 0 14px;min-width:0}#tab-arena .lg-he{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}#tab-arena .lg-he>div{--k:var(--line);min-width:0;margin:0;padding:12px;border:1px solid var(--line);border-radius:12px}#tab-arena .lg-he>:is(.h,.e){border-color:color-mix(in srgb,var(--k) 55%,transparent);background:color-mix(in srgb,var(--k) 12%,transparent)}#tab-arena .lg-he>.h{--k:var(--bad)}#tab-arena .lg-he>.e{--k:var(--ok)}#tab-arena .lg-he>:is(.h,.e) h4{color:var(--k)}#tab-arena .lg-he h4{font-size:14.5px;text-align:center}#tab-arena .lg-he>div .lg-dd{flex-flow:column;gap:8px;overflow:visible;padding:0}#tab-arena .lg-he>div .lg-gb{--cw:min(40px,calc((100vw - 470px)/15));justify-content:center;background:color-mix(in srgb,var(--card) 70%,transparent)}#tab-arena .lg-he>div .lg-gb>small{flex:0 0 64px;margin:0 0 0 6px;text-align:left;font-size:12.5px;white-space:normal}#tab-arena .lg-he>div .lg-dd>.muted{text-align:center;padding:14px 0}@media(max-width:860px){#tab-arena .lg-he{grid-template-columns:minmax(0,1fr);gap:10px}#tab-arena .lg-he>div{padding:10px}#tab-arena .lg-he h4{text-align:left}#tab-arena .lg-he>div .lg-dd{flex-flow:row;overflow-x:auto;padding-bottom:4px}#tab-arena .lg-he>div .lg-gb{--cw:min(38px,calc((100vw - 172px)/5))}#tab-arena .lg-he>div .lg-gb>small{flex:none;white-space:nowrap}}#tab-arena .lg-od .lg-dd{flex-wrap:nowrap;overflow-x:auto;padding-bottom:4px}#tab-arena .lg-fd{--k:var(--accent);margin:0 0 14px;padding:13px 16px;border:1px solid color-mix(in srgb,var(--k) 55%,transparent);border-radius:12px;background:color-mix(in srgb,var(--k) 13%,transparent);text-align:center;font-size:19px;font-weight:700;line-height:1.4;word-break:keep-all;text-wrap:balance}#tab-arena .lg-fd.g{--k:var(--ok)}#tab-arena .lg-fd.r{--k:var(--bad)}#tab-arena .lg-fd :is(b,small){font-size:inherit;font-weight:800;color:var(--k)}#tab-arena .lg-fn{margin:0 0 10px;font-size:14.5px}@media(max-width:600px){#tab-arena .lg-fd{padding:11px 10px;font-size:17px}}',
    '#tab-arena .lg-fc{--l:74px;position:relative;margin:0;padding:20px 10px 0 0;font-size:12px}#tab-arena .lg-fc .r{display:grid;grid-template-columns:var(--l) minmax(0,1fr);gap:12px;align-items:center;height:22px}#tab-arena .lg-fc .r>span:first-child{text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted)}#tab-arena .lg-fc .t{position:relative;height:100%}#tab-arena .lg-fc .t>*{position:absolute;top:50%}#tab-arena .lg-fc .t>i{width:7px;height:7px;margin:-3.5px;border-radius:50%;background:var(--c)}#tab-arena .lg-fc .t>u{height:2px;margin-top:-1px;background:var(--c);opacity:.6}#tab-arena .lg-fc .t>b{z-index:2;transform:translate(-50%,-50%);padding:0 6px;border-radius:99px;background:var(--c);color:#fff;font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}#tab-arena .lg-fc .t>b>em{font-style:normal}#tab-arena .lg-fc .t>b>.ar-pk{position:absolute;left:50%;bottom:calc(100% + 4px);transform:translateX(-50%);--cw:42px}#tab-arena .lg-fc .t>b>.ar-pk .pk-nm{display:none!important}#tab-arena .lg-fc .sum small{display:block;font-size:11px;font-weight:400;line-height:1.2;color:var(--muted)}#tab-arena .lg-fc .t>b>.ar-pk{line-height:normal}#tab-arena .lg-fc.tt .sum{margin-top:92px}#tab-arena .lg-fc.tt .t>b{top:-6px}#lg-tip{position:fixed;z-index:200;transform:translate(-50%,-100%);padding:3px 8px;border-radius:6px;background:#0d1117;color:#fff;font-size:12.5px;font-weight:600;white-space:nowrap;pointer-events:none;box-shadow:0 2px 8px #0008}#lg-tip[hidden]{display:none}#tab-arena .lg-fc .c0{--c:#2fc4b2}#tab-arena .lg-fc .c1{--c:#f0728a}#tab-arena .lg-fc .c2{--c:#3bbf83}#tab-arena .lg-fc .c3{--c:#9ac42e}#tab-arena .lg-fc .c4{--c:#a487f0}#tab-arena .lg-fc .sum{height:32px;font-weight:700}#tab-arena .lg-fc .sum>span:first-child{color:var(--c)}#tab-arena .lg-fc .a{--c:#3d8ff5}#tab-arena .lg-fc .b{--c:#f0503f}#tab-arena .lg-fc hr{border:0;border-top:1px dashed var(--line);margin:6px 0}#tab-arena .lg-fc .ax{height:20px;border-top:1px solid var(--line)}#tab-arena .lg-fc .ax .t>i{width:auto;height:auto;margin:0;top:3px;transform:translateX(-50%);background:none;font-style:normal;color:var(--muted);font-size:11px}#tab-arena .lg-fc .ln{position:absolute;top:0;bottom:20px;left:calc(var(--l) + 12px);right:10px;pointer-events:none}#tab-arena .lg-fc .ln>i{position:absolute;top:18px;bottom:0;border-left:1.5px dashed #e0a63a99}#tab-arena .lg-fc .ln>.ev{border-color:#f0503f99}#tab-arena .lg-fc .ln>:is(.a,.b){border-left:2px solid var(--c)}#tab-arena .lg-fc .ln b{position:absolute;top:-18px;left:0;transform:translateX(-50%);font-size:11px;font-style:normal;white-space:nowrap;color:var(--muted)}#tab-arena .lg-fc .ln .ev b{top:-3px;padding:0 3px;border-radius:4px;background:var(--card,#1b212b);color:var(--bad)}',
    '@media(max-width:600px){#tab-arena .lg-fc{--l:52px;font-size:11px}#tab-arena .lg-fc .r{gap:8px}#tab-arena .lg-fc .ln{left:calc(var(--l) + 8px)}#tab-arena .lg-fc .t>i{width:5px;height:5px;margin:-2.5px}#tab-arena .lg-fc .t>b{padding:0 3px;font-size:10px;line-height:16px}#tab-arena .lg-fc .t>b>.ar-pk{--cw:28px}#tab-arena .lg-fc.tt .sum{margin-top:66px}#tab-arena .lg-fc.tt .t>b{top:-4px}#tab-arena .lg-fc .sum small{font-size:10px}}',
    '@media(max-width:600px){#tab-arena .lg-tb2{--g:16px minmax(0,1fr) 24px 40px 42px;margin:0 -6px}#tab-arena .lg-tb2.nk{--g:20px minmax(0,1fr) 30px 54px 52px}#tab-arena :is(.lg-th,.lg-td){gap:5px;padding:7px 6px}#tab-arena .lg-tb2 :is(.cn,.cx,.cf){display:none}#tab-arena .lg-tb2.dk .lg-tn{width:22px;height:22px;font-size:12px}#tab-arena .lg-td{font-size:13px}#tab-arena .lg-td :is(.cp,.no){font-size:11.5px}#tab-arena .lg-th button{font-size:11.5px;padding:5px 0}#tab-arena .lg-th button.on::after{content:""}#tab-arena .dk5{gap:2px;--cw:min(36px,calc((100vw - 214px)/5))}#tab-arena .lg-dx{padding:12px 10px 14px;gap:14px}#tab-arena .lg-dx>*{min-width:0}#tab-arena .lg-dx .lg-gb{--cw:min(38px,calc((100vw - 150px)/5))}#tab-arena .lg-pp.sm{--cw:min(50px,calc((100vw - 96px)/5))}}',
    /* 아래쪽: 전체 기록 · 관리 */
    /* 등록 랭킹 창(게임의 랭킹 정보 창 모양). 크기는 모두 em: 창 폭에 맞춰 함께 줄어듦. 게임처럼 밝은 화면으로 고정 */
    '#tab-arena #lg-up{container-type:inline-size;margin:26px 0 0}#tab-arena #lg-up:empty{margin:0}:is(#tab-arena,#ar-ssn) .ur{font-size:min(10.6px,2.17cqw);width:46em;margin:0 auto;border-radius:1em;overflow:hidden;color:#3c4048;background:#dfe5ec linear-gradient(118deg,transparent 0 22%,rgba(255,255,255,.1) 22% 34%,transparent 34% 48%,rgba(0,40,140,.12) 48% 60%,transparent 60% 74%,rgba(255,255,255,.09) 74% 86%,transparent 86%) 0 0/100% 14em no-repeat;background-color:#dfe5ec;box-shadow:0 10px 30px rgba(0,0,0,.35);position:relative;isolation:isolate;color-scheme:light}:is(#tab-arena,#ar-ssn) .ur:before{content:"";position:absolute;z-index:-1;left:0;right:0;top:0;height:12.5em;background:linear-gradient(118deg,transparent 0 18%,rgba(255,255,255,.1) 18% 30%,transparent 30% 46%,rgba(0,40,140,.14) 46% 58%,transparent 58% 72%,rgba(255,255,255,.09) 72% 84%,transparent 84%),linear-gradient(90deg,#1273ea,#1a7fe8)}',
    ':is(#tab-arena,#ar-ssn) .ur header{position:relative;display:flex;align-items:center;justify-content:center;gap:.7em;height:5.700em;color:#fff}:is(#tab-arena,#ar-ssn) .ur header img{height:2.700em}:is(#tab-arena,#ar-ssn) .ur header b{font-size:1.900em;font-weight:800;text-shadow:0 .08em .12em rgba(0,30,90,.45)}#tab-arena .ur-x{position:absolute;right:1.500em;top:50%;transform:translateY(-50%);width:3em;height:3em;min-height:0;padding:0;border:.2em solid #fff;border-radius:50%!important;background:none;box-shadow:none;color:#fff;font:800 1em/1 inherit;cursor:pointer}#tab-arena .ur-x span{font-size:1.700em;font-weight:800;line-height:1}#tab-arena .ur-x.c{border:0}#tab-arena .ur-x.c span{font-size:3em;font-weight:300}#tab-arena .ur-x:hover{background:rgba(255,255,255,.18)}',
    ':is(#tab-arena,#ar-ssn) .ur-p{margin:0 .8em .9em;padding:1.300em 1.400em 1.200em;border-radius:.6em;background:#f8fbfd;box-shadow:0 .15em .3em rgba(0,0,0,.18)}#tab-arena .ur-s{margin:0 0 1em;padding:0 .2em .9em;border-bottom:1px solid #d5dade;font-size:max(1.250em,11.5px);font-weight:600;color:#8a8b8e;word-break:keep-all}#tab-arena .ur-s b{color:#1b86ea}#tab-arena .ur-s i{margin:0 .6em;color:#c3c8cc;font-style:normal}:is(#tab-arena,#ar-ssn) .ur-ch{display:inline-flex;flex:none}:is(#tab-arena,#ar-ssn) .ur-ch svg{width:2.1em;height:2.1em}',
    '#tab-arena .ur-l{list-style:none;margin:0 0 0 -1.4em;padding:.1em .3em .4em 1.5em;display:grid;gap:.75em;max-height:54em;overflow-y:auto;overscroll-behavior:auto;scrollbar-width:thin;scrollbar-color:#c3ccd4 transparent}#tab-arena .ur-l li{position:relative;display:grid;grid-template-columns:6.4em 6.8em minmax(0,1fr) 8em;align-items:center;min-height:8.200em;border-radius:.9em;background:#fbfdfe;box-shadow:inset 0 0 0 .12em #e6eaed,.12em .2em 0 #d9dee2}#tab-arena .ur-l li.me{box-shadow:inset 0 0 0 .2em #2f9bf4,.12em .2em 0 #b9d3ea}#tab-arena .ur-l li:before{content:"";position:absolute;left:0;top:0;bottom:0;width:1.800em;border-radius:.9em 0 0 .9em;background:var(--b,none)}#tab-arena .ur-l li.r1{--b:#fdc944}#tab-arena .ur-l li.r2{--b:#dcdce0}#tab-arena .ur-l li.r3{--b:#fdbd87}',
    '#tab-arena .ur-no{position:relative;display:flex;align-items:center;justify-content:center;font-family:"DoroBig",Impact,sans-serif;color:#85868a;font-size:1em}#tab-arena .ur-no b{font-size:2.500em;font-weight:400;line-height:1}#tab-arena .ur-no img{height:4em;margin:0 .35em 0 -1.2em}#tab-arena .ur-l li:is(.r1,.r2,.r3) .ur-no{justify-content:flex-start;color:#4c4d52}#tab-arena .ur-no sup{align-self:flex-start;font-size:1.050em;line-height:1;margin:.1em 0 0 .15em}',
    '#tab-arena .ur-av{position:relative;justify-self:center;width:5.200em;height:5.200em}#tab-arena .ur-av:not(:has(.f)):after{content:"";position:absolute;inset:-.25em;border-radius:50%;border:.12em solid #55565c}#tab-arena .ur-av img{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:50% 22%}#tab-arena .ur-av img:not(.f){background:#dfe4e8;box-shadow:0 0 0 .15em #dfe4e8}#tab-arena .ur-av:not(:has(img:not(.f))){border-radius:50%;background:#dfe4e8}#tab-arena .ur-av img.f{inset:-25%;width:150%;height:150%;max-width:none;border-radius:0;object-fit:contain}',
    '#tab-arena .ur-c{min-width:0;padding:.7em 0 .6em .8em}#tab-arena .ur-tp{display:flex;align-items:center;gap:.5em;padding-bottom:.45em;border-bottom:1px solid #e3e7ea}#tab-arena .ur-pl{position:relative;flex:1 1 0;min-width:0;height:2.300em;display:flex;align-items:center;justify-content:center;padding:0 .5em;overflow:hidden;border:.12em solid #fff;border-radius:.3em;outline:1px solid #b9bcc2;background:#b9b7b6;color:#fff;font-weight:700;white-space:nowrap}#tab-arena .ur-pl span{position:relative;font-size:max(1.100em,9px)}#tab-arena .ur-pw{flex:none;display:flex;align-items:center;justify-content:space-between;gap:.5em;width:5.8em;height:2em;padding:0 .45em;border-radius:.35em;background:#edeeef;color:#8d8d8f;font-family:"DoroBig",Impact,sans-serif}#tab-arena .ur-pw img{height:1.500em}#tab-arena .ur-pw b{font-size:1.350em;font-weight:400}',
    '#tab-arena .ur-c>b{display:block;margin-top:.22em;font-size:1.600em;line-height:1.300;font-weight:800;color:#45474d;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#tab-arena .ur-c>small{display:block;font-size:max(1.080em,9.5px);line-height:1.250;font-weight:600;color:#9a9ba0}#tab-arena .ur-c>small.u{color:#4fb0f2}',
    '#tab-arena .ur-t{display:grid;justify-items:center;gap:.3em;font-weight:700;color:#4c4d52}#tab-arena .ur-t img{height:4.300em}#tab-arena .ur-t span{font-size:max(1.120em,10px);white-space:nowrap}#tab-arena .ur-wk{position:relative;display:flex;align-items:center;justify-content:space-between;padding:1.500em 1em 0 .6em;font-family:"DoroBig",Impact,sans-serif;color:#45474d}#tab-arena .ur-wk img{height:2.700em}#tab-arena .ur-wk b{font-size:1.900em;font-weight:400}#tab-arena .ur-wk small{position:absolute;right:.95em;top:-.9em;font-size:1.050em;color:#8a92a8;letter-spacing:.04em}',
    '#tab-arena .ur-sg{display:grid;grid-template-columns:1fr 1fr;width:38em;max-width:100%;margin:1.100em auto 1.700em;border:.14em solid #18a0f4;border-radius:.4em;overflow:hidden}#tab-arena .ur-sg button{display:flex;align-items:center;justify-content:center;gap:.6em;height:3em;min-height:0;margin:0;padding:0;border:0;border-radius:0!important;background:#fff;box-shadow:none;color:#18a0f4;font:inherit;cursor:pointer}#tab-arena .ur-sg button.on{background:#18a0f4;color:#fff}#tab-arena .ur-sg svg{width:2em;height:2em}#tab-arena .ur-sg b{font-size:1.300em;font-weight:700}',
    '#tab-arena .ur-me{position:relative;height:8.200em;border-radius:.6em;background:linear-gradient(#fff 0 47%,#43454a 47%);box-shadow:0 .1em .4em rgba(0,0,0,.25)}#tab-arena .ur-me>.ur-n{position:absolute;left:-.9em;top:2em;width:8em;height:4.400em;padding-right:2.600em;display:grid;place-items:center;border-radius:.4em 0 0 .4em;background:#1597f2;color:#fff;font-family:"DoroBig",Impact,sans-serif}#tab-arena .ur-me>.ur-n b{font-size:1.900em;font-weight:400}#tab-arena .ur-me .ur-av{position:absolute;left:5em;top:1.200em;width:5.800em;height:5.800em}#tab-arena .ur-me>.nm{position:absolute;left:12.200em;right:15.200em;top:.75em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:800;color:#45474d}#tab-arena .ur-me>.nm b{font-size:1.750em}#tab-arena .ur-me>.ct{position:absolute;left:12.400em;top:4.500em;right:15em;display:flex;align-items:center;gap:.6em;color:#fff;line-height:1.200}#tab-arena .ur-me>.ct img{height:1.700em;filter:brightness(0) invert(1)}#tab-arena .ur-me>.ct b{font:400 1.700em "DoroBig",Impact,sans-serif}#tab-arena .ur-me>.ct small{font-size:max(1.020em,9.5px);color:#c9ced6;word-break:keep-all}',
    '#tab-arena .ur-bx{position:absolute;right:-.9em;top:1.300em;width:15em;height:5.800em;min-height:0;margin:0;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.1em;border:0;border-radius:.7em!important;background:#fdfefe;box-shadow:0 .15em .6em rgba(0,0,0,.35);color:#45474d;font:inherit;cursor:pointer}#tab-arena .ur-bx img{height:3.200em}#tab-arena .ur-bx span{font-size:max(1.150em,10.5px);font-weight:700}#tab-arena .ur-bx.w{flex-direction:row;gap:1em;font-family:"DoroBig",Impact,sans-serif}#tab-arena .ur-bx.w img{height:2.700em}#tab-arena .ur-bx.w b{font-size:2em;font-weight:400}#tab-arena button.ur-bx:hover{box-shadow:0 .15em .6em rgba(0,0,0,.35),inset 0 0 0 .15em #18a0f4}',
    '#tab-arena .ur-th{display:grid;grid-template-columns:1fr 1fr;gap:1.500em;padding:0 1em}#tab-arena .ur-th b{padding:.75em 0;text-align:center;border-radius:.6em .6em 0 0;background:#18b0f8;color:#fff;font-weight:700}#tab-arena .ur-th b span{font-size:1.250em}#tab-arena .ur-tl{list-style:none;margin:0;padding:.7em;max-height:52em;overflow-y:auto;border:.35em solid #dcdfe2;outline:1px solid #b5b9bd;scrollbar-width:thin}#tab-arena .ur-tl li{display:grid;grid-template-columns:1fr 1fr;align-items:center;height:3.500em;border-bottom:1px solid #dfe5ea;color:#4c4d52}#tab-arena .ur-tl li:last-child{border:0}#tab-arena .ur-tl li.on{background:#dff0fe;box-shadow:inset .3em 0 0 #18a0f4}#tab-arena .ur-tl span{display:flex;align-items:center;font-weight:700}#tab-arena .ur-tl span:first-child{padding-left:26%;gap:.6em}#tab-arena .ur-tl span+span{justify-content:center;gap:.6em;box-shadow:inset 1px 0 0 #d5dade;height:1.900em}#tab-arena .ur-tl img{width:2.600em;height:2.700em;object-fit:contain}#tab-arena .ur-tl span+span img{height:1.500em;width:auto}#tab-arena .ur-tl b{font-size:max(1.280em,11px);font-weight:700}#tab-arena .ur-tl.s span:first-child{padding:0;justify-content:center}#tab-arena .ur-tl.s li{height:5.1em}#tab-arena .ur-tl.s b{font-size:max(1.4em,12px)}#tab-arena .ur-sg.b{border:0;border-radius:0;gap:1.4em;width:auto;margin:1.4em 0 .2em}#tab-arena .ur-sg.b button{height:3.9em;border:.16em solid #18a0f4;border-radius:.5em!important}#tab-arena .ur-me>.ct small.w{display:flex;align-items:center;gap:.45em;white-space:nowrap}#tab-arena .ur-me>.ct small.w i{font-style:normal}#tab-arena .ur-me>.ct small.w b{font-size:1.65em;color:#fff}#ar-ssn{position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:12px;background:rgba(0,0,0,.65)}#ar-ssn .ur{font-size:min(10.6px,2.5vw);width:34em}#ar-ssn .ur-p{display:grid;justify-items:center;gap:1.2em;padding:2.4em 1.6em 1.8em}#ar-ssn .ur-p>img{height:7.5em}#ar-ssn p{margin:0;display:flex;align-items:center;gap:.5em;font-size:1em;color:#8a8b8e;font-weight:600}#ar-ssn p b{font-size:2em;color:#45474d}#ar-ssn p.g b{font-size:2.8em}#ar-ssn p.g svg{width:3.2em;height:3.2em}#ar-ssn button{width:18em;height:4em;min-height:0;margin-top:.4em;border:0;border-radius:.5em!important;background:#18a0f4;box-shadow:none;color:#fff;font:700 1em/1 inherit;cursor:pointer}#tab-arena .ur-em{padding:3em 0;text-align:center;color:#8a8b8e;font-size:max(1.250em,12px)}',
    '#tab-arena .lg-src{margin:14px 0 0;text-align:center;font-size:12px;color:var(--muted)}#tab-arena .lg-src a{color:inherit;text-decoration:underline}#tab-arena .lg-rgb{min-height:34px;margin-left:6px;padding:0 14px;border:1px solid var(--accent);border-radius:99px!important;background:none;box-shadow:none;color:var(--accent-text);font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}#tab-arena .lg-rgb:hover{background:color-mix(in srgb,var(--accent) 14%,transparent)}',
    /* 니케 선택 창(본문 밖에 붙음) */
    '#ar-pick{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:12px}',
    '#ar-pick[hidden]{display:none}',
    '.ar-box{background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:14px;width:min(860px,100%);max-height:92vh;display:grid;grid-template-rows:auto auto minmax(0,1fr);gap:10px;padding:14px}',
    /* 검색창 예시: 처음에는 안 보이고, 검색창을 누르고 아직 아무것도 안 쳤을 때만(2026-12-30 사용자: 최대한 깔끔하게). 목록은 떠 있는 창이라 아래 내용이 밀리지 않음 */
    '#tab-arena #lg-q::placeholder{opacity:0;transition:opacity .16s}#tab-arena #lg-q:focus::placeholder{opacity:1}#tab-arena #lg-sg.hint{position:absolute;z-index:30;box-sizing:border-box;flex-wrap:wrap;overflow:visible;margin:8px 0 0;padding:12px;border:1px solid var(--line);border-radius:18px;background:var(--card);box-shadow:0 14px 34px rgba(0,0,0,.32);animation:lg-hi .18s ease-out}@keyframes lg-hi{from{opacity:0;transform:translateY(-6px)}}@media(max-width:760px){#tab-arena #lg-sg.hint button{min-height:38px}}@media(prefers-reduced-motion:reduce){#tab-arena #lg-sg.hint{animation:none}}',
    '#ar-rp{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.66);display:grid;place-items:center;padding:12px}#ar-rp[hidden]{display:none}#ar-rp:not([hidden]){animation:ar-bk .2s ease-out}#ar-rp .ar-box{width:min(620px,100%);grid-template-rows:auto minmax(0,1fr) auto;gap:12px;animation:ar-in .28s cubic-bezier(.22,1,.36,1)}#ar-rp .hd{display:flex;align-items:center;justify-content:space-between}#ar-rp h2{margin:0;font-size:18px}#ar-rp .rp-n{margin:2px auto 0 10px;font-size:14px;font-weight:700;color:var(--muted)}'
    + '#ar-rp .rp-st{position:relative;display:grid;gap:12px;padding:14px 8px;border-radius:16px;background:radial-gradient(120% 70% at 50% 0,rgba(255,107,107,.2),transparent 62%),radial-gradient(120% 70% at 50% 100%,rgba(76,157,255,.24),transparent 62%),#12161d;color:#fff;overflow:hidden;--cw:min(66px,calc((100vw - 84px)/5))}#ar-rp .rp-tm{display:flex;justify-content:center;gap:min(10px,2vw);--c:#4c9dff}#ar-rp .rp-tm.b{--c:#ff6b6b}#ar-rp .rp-u{position:relative;display:grid;gap:5px;width:var(--cw);transition:transform .16s,opacity .3s,filter .3s}#ar-rp .rp-u .ar-pk{display:block;border-radius:8px}#ar-rp .rp-h{position:relative;display:block;height:7px;border-radius:9px;background:rgba(127,127,127,.28);overflow:hidden}#ar-rp .rp-h>*{position:absolute;inset:0;transform-origin:0 50%;transform:scaleX(0);border-radius:9px}#ar-rp .rp-h>u{background:var(--c)}#ar-rp .rp-h>s{background:rgba(255,255,255,.8);height:3px;inset:0 0 auto}'
    + '#ar-rp .rp-i{position:absolute;right:2px;top:5px;display:grid;gap:2px;z-index:2}#ar-rp .rp-i i{display:grid;place-items:center;width:19px;height:19px;border-radius:50%;background:rgba(8,10,12,.82);color:#fff}#ar-rp .rp-i svg{width:12px;height:12px}#ar-rp .rp-u.sg>.ar-pk{box-shadow:0 0 0 2.500px #ffd54a,0 0 14px #ffd54a}#ar-rp .rp-u.st>.ar-pk{filter:saturate(.25) brightness(.7)}#ar-rp .rp-u.x{opacity:.32;filter:grayscale(1);transform:scale(.92)}#ar-rp .rp-u.cs{transform:translateY(-7px) scale(1.07);z-index:3}#ar-rp .rp-tm.b .rp-u.cs{transform:translateY(7px) scale(1.07)}#ar-rp .rp-u.cs>.ar-pk{box-shadow:0 0 0 2.500px var(--c),0 0 18px var(--c)}#ar-rp .rp-u>em{position:absolute;left:50%;top:42%;translate:-50% -50%;min-width:30px;padding:3px 7px;border-radius:99px;background:var(--c);color:#fff;font:800 14px/1.2 inherit;font-style:normal;text-align:center;opacity:0;transition:opacity .15s;z-index:3;pointer-events:none}#ar-rp .rp-u.cs>em{opacity:1}#ar-rp .rp-u.hit>.ar-pk{animation:rp-h .22s}@keyframes rp-h{30%{transform:translateX(-4px);filter:brightness(1.9)}65%{transform:translateX(3px)}}'
    + '#ar-rp .rp-md{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:0 6px}#ar-rp .rp-md b{font-size:22px;font-variant-numeric:tabular-nums;min-width:84px;text-align:center}#ar-rp .rp-g{position:relative;height:8px;border-radius:9px;background:rgba(127,127,127,.28);overflow:hidden;--c:#4c9dff}#ar-rp .rp-g.b{--c:#ff6b6b}#ar-rp .rp-g>u{position:absolute;inset:0;background:var(--c);transform-origin:0 50%;transform:scaleX(0)}#ar-rp .rp-g.b>u{transform-origin:100% 50%}#ar-rp .rp-g.on>u{background:#ffb02e}#ar-rp svg.rp-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2}#ar-rp .rp-fx line{stroke:var(--c);stroke-width:1.500;opacity:.55;animation:rp-l .24s linear forwards}#ar-rp .rp-fx line.g{stroke-width:5;opacity:.95;animation-duration:.5s}@keyframes rp-l{to{opacity:0}}#ar-rp .rp-tm.w .rp-u:not(.x)>.ar-pk{box-shadow:0 0 0 2px var(--c),0 0 16px var(--c)}'
    + '#ar-rp .rp-ct{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px}#ar-rp .rp-ct button{min-width:48px;height:44px;padding:0 10px;border-radius:12px;display:grid;place-items:center;font-weight:700}#ar-rp .rp-sk{position:relative;height:44px}#ar-rp .rp-sk input{position:absolute;inset:0;width:100%;height:100%;margin:0;accent-color:var(--accent);z-index:2;background:none}#ar-rp .rp-sk i{position:absolute;bottom:3px;width:4px;height:7px;margin-left:-2px;border-radius:3px;background:#4c9dff}#ar-rp .rp-sk i.b{background:#ff6b6b;bottom:auto;top:3px}@media(prefers-reduced-motion:reduce){#ar-rp,#ar-rp *{animation:none!important;transition:none!important}}'
    + '#tab-arena .lg-rpb{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 13px 0 10px;border-radius:99px;font-size:13.500px;font-weight:700}#tab-arena .lg-rpb svg{width:15px;height:15px}#tab-arena .lg-rph{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}#tab-arena .lg-rph>*{margin:0}body:has(#ar-rp:not([hidden])){overflow:hidden}',
    '#ar-sv{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:12px}#ar-sv[hidden]{display:none}#ar-sv:not([hidden]){animation:ar-bk .2s ease-out}#ar-sv .ar-box{width:min(720px,100%);grid-template-rows:auto minmax(0,1fr);animation:ar-in .28s cubic-bezier(.22,1,.36,1)}@media(prefers-reduced-motion:reduce){#ar-sv,#ar-sv .ar-box{animation:none!important}}body:has(#ar-sv:not([hidden])) #lg-sn{z-index:61;bottom:0}',
    '#ar-sv .hd{display:flex;align-items:center;justify-content:space-between}#ar-sv h2{margin:0;font-size:18px}#ar-sv .bd{overflow:auto;display:grid;gap:10px;align-content:start;padding:2px}#ar-sv h3{margin:8px 0 -2px;font-size:14px;color:var(--muted)}#ar-sv h3:first-child{margin-top:0}#ar-sv .no{margin:0;padding:22px 0;text-align:center;color:var(--muted)}',
    '#ar-sv .it{border:1px solid var(--line);border-radius:14px;padding:8px 10px 10px;min-width:0}#ar-sv .it.nw{animation:sv-nw 1.2s ease-out}@keyframes sv-nw{0%,40%{border-color:var(--accent);background:var(--accent-soft)}}#ar-sv .tp{display:flex;align-items:center;gap:8px;min-height:40px}#ar-sv .tp>b{flex:none;font-size:12px;padding:3px 9px;border-radius:99px;background:color-mix(in srgb,var(--k) 18%,transparent);color:var(--k)}#ar-sv .m{--k:var(--ok)}#ar-sv .q{--k:var(--accent-text)}#ar-sv .tp>:is(span,input){flex:1;min-width:0;font:inherit;font-size:16px;font-weight:700;color:inherit}#ar-sv .tp>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ar-sv .tp>input{min-height:38px;margin:0;padding:0 8px;border:1px solid transparent!important;border-radius:8px!important;background:none!important;box-shadow:none!important;text-align:left!important;text-overflow:ellipsis}#ar-sv .tp>input::placeholder{color:inherit;opacity:1}#ar-sv .tp>input:hover{border-color:var(--line)!important}#ar-sv .tp>input:focus{border-color:var(--accent)!important;background:var(--input)!important;outline:0}#ar-sv .tp>input:focus::placeholder{opacity:.45}#ar-sv .tp>button{flex:none;min-height:38px;margin:0}#ar-sv .tp>.x{width:38px;padding:0;display:grid;place-items:center;border:0;border-radius:50%;background:none;box-shadow:none;color:var(--muted)}#ar-sv .tp>.x:hover{color:var(--ink);background:var(--input)}#ar-sv .tp>.x svg{width:16px;height:16px}',
    '#ar-sv .ds{--cw:min(38px,calc((100vw - 96px)/11));display:grid;grid-template-columns:repeat(auto-fit,minmax(calc(var(--cw)*5 + 12px),1fr));gap:8px 10px;width:100%;height:auto;margin:4px 0 0;padding:6px;border:0;border-radius:10px!important;background:none;box-shadow:none;color:inherit;font:inherit;text-align:left}#ar-sv button.ds{cursor:pointer}#ar-sv button.ds:is(:hover,:focus-visible){background:var(--accent-soft)}#ar-sv .ds>span{display:flex;gap:3px;justify-content:center}#ar-sv .ds .ar-pk{--cw:inherit}#ar-sv .ds .pk-nm{display:none}#ar-sv .ds u{width:var(--cw);aspect-ratio:9/16;border:1px dashed var(--line);border-radius:5px;box-sizing:border-box}',
    '#ar-pick .ar-in{min-height:40px;border:1px solid var(--input-line);background:var(--input);color:inherit;border-radius:8px;padding:6px 10px;font:inherit;font-size:16px;width:100%}',
    '.ar-pg{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:9px 8px;align-content:start;align-items:start;padding:2px}',
    '#ar-pick .ar-pg h3{grid-column:1/-1;margin:4px 0 -2px;font-size:14px;color:var(--muted)}#ar-pick .ar-pg h3:first-child{margin-top:0;color:var(--accent-text)}#ar-pick .ar-pc{display:block;width:100%;height:auto;border:0;background:none;cursor:pointer;padding:0;margin:0;color:inherit;font:inherit;text-align:center}',
    '#ar-pick .ar-pc{--cw:66px;display:grid;justify-items:center;transition:transform .14s}#ar-pick .ar-pc .ar-pk{--cw:inherit}#ar-pick .ar-pc:active{transform:scale(.93)}@media(hover:hover){#ar-pick .ar-pc:hover{transform:translateY(-3px)}}',
    '#ar-ps{display:flex;gap:6px;--cw:30px;margin:3px auto 7px 12px}#ar-pt{white-space:nowrap}@media(min-width:601px){#ar-pick:not(.gd) .ar-box{height:92vh}}#ar-ps:empty{display:none}#ar-ps button{display:block;flex:none;width:var(--cw);height:calc(var(--cw)*1.77);min-height:0;margin:0;padding:0;border:0;border-radius:5px!important;background:none;box-shadow:none;cursor:pointer}#ar-ps button.e{border:1px dashed var(--line)}#ar-ps button.on{outline:2px solid var(--accent);outline-offset:1px}#ar-ps .ar-pk{--cw:inherit}#ar-ps .pk-nm{display:none}#ar-ps button.nw{box-shadow:0 0 0 2px var(--accent),0 0 10px var(--accent)}#ar-pick .ar-pg [data-pf]{position:sticky;top:0;z-index:12;grid-column:1/-1;justify-self:center;min-height:44px;margin:2px 0 4px;padding:0 30px;font-size:15.5px}',
    '#ar-pick:not([hidden]){animation:ar-bk .2s ease-out}#ar-pick:not([hidden]) .ar-box{animation:ar-in .28s cubic-bezier(.22,1,.36,1)}@keyframes ar-bk{from{background:transparent}}@keyframes ar-in{from{opacity:0;transform:translateY(22px) scale(.97)}}@media(prefers-reduced-motion:reduce){#ar-pick,#ar-pick .ar-box{animation:none!important}}',
    '#ar-pick.ex .ar-pc{position:relative}#ar-pick.ex .ar-pc.on .pk{filter:grayscale(1) brightness(.5)}#ar-pick.ex .ar-pc::after{content:"";position:absolute;right:3px;top:3px;z-index:9;width:21px;height:21px;border-radius:6px;border:2px solid #fff;background:rgba(0,0,0,.55);box-shadow:0 1px 4px rgba(0,0,0,.6);box-sizing:border-box}#ar-pick.ex .ar-pc.on::after{border-color:var(--accent);background:var(--accent) url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23111%27 stroke-width=%274%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpath d=%27M5 13l4.500 4.500L19 7.500%27/%3E%3C/svg%3E") center/14px no-repeat}',
    '#ar-pxt{display:flex}#ar-pxt[hidden]{display:none}#ar-pxt button{flex:1;min-height:44px;font-weight:700}#ar-pgd{display:none;justify-items:center;gap:18px;padding:26px 10px 20px;text-align:center}#ar-pgd p{margin:0;font-size:17px;font-weight:700;line-height:1.5;word-break:keep-all}#ar-pgd div{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}#ar-pgd button{min-height:44px;padding:0 22px}#ar-pick.gd #ar-pgd{display:grid}#ar-pick.gd :is(.ar-pf,.ar-pg){display:none!important}#ar-pick.gd .ar-box{width:min(440px,100%);height:auto!important;grid-template-rows:auto auto}',
    '#ar-pick .ar-pc:is(:hover,:focus-visible) .pk{outline:2px solid var(--accent);outline-offset:1px;border-radius:8px}',
    '@media(max-width:600px){.ar-pg{grid-template-columns:repeat(5,minmax(0,1fr));gap:7px 5px}#ar-pick .ar-pc{--cw:calc((100vw - 76px)/5)}#ar-ps{--cw:26px;gap:5px;margin-left:8px}#ar-pick .ar-box{padding:12px 10px;height:92vh;height:92dvh}#ar-pick .ar-seg button{padding:7px 14px}}',
    /* 사용법(영상형): 장면이 저절로 넘어감 */
    '#ar-help{position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:12px;background:rgba(0,0,0,.65)}',
    '#ar-help[hidden]{display:none}',
    '.av{width:min(600px,100%);max-height:96vh;overflow:auto;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:18px}',
    '.av-st{position:relative;height:min(400px,60vh);cursor:pointer;overflow:hidden;background:#10151d;color:#e8edf6;--ink:#e8edf6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}',
    '#ar-help .av-nv button.hot{color:var(--accent-text);box-shadow:inset 0 0 0 1.5px var(--accent);animation:avHot 1.8s infinite}@keyframes avHot{0%{box-shadow:inset 0 0 0 1.5px var(--accent),0 0 0 0 color-mix(in srgb,var(--accent) 55%,transparent)}70%,to{box-shadow:inset 0 0 0 1.5px var(--accent),0 0 0 9px transparent}}.av-in.wd{width:min(330px,88vw)}.av-in.sm{height:38px;font-size:14.5px}.av-in.sm b{white-space:nowrap}.av-ch .av-sl{display:grid}.av-ch .av-sl>span{grid-area:1/1;display:grid;justify-items:center;gap:6px}.av-ch .av-sl b{display:grid;place-items:center;min-width:28px;height:28px;box-sizing:border-box;padding:0 5px;border-radius:8px;background:#ffb21c;color:#1a0f05;font-size:14px;white-space:nowrap;animation:avPop .35s var(--d) both}',
    '@media(pointer:coarse){html:has(:is(#ar-io,#ar-help):not([hidden])){overflow:hidden}}#ar-io{position:fixed;inset:0;z-index:70;display:grid;place-items:center;padding:12px;background:rgba(0,0,0,.7);animation:avIn .3s both}#ar-io[hidden]{display:none}#ar-io .av{width:min(560px,100%);animation:ioIn .42s cubic-bezier(.2,.9,.3,1.12) both}@keyframes ioIn{from{opacity:0;transform:translateY(26px) scale(.96)}}#ar-io.out{animation:avOut .2s forwards}#ar-io .ar-pk{--cw:inherit;animation:avPop .35s cubic-bezier(.2,1.5,.4,1) both;animation-delay:var(--d,0s)}'
    + '.io-hd{display:flex;align-items:center;gap:10px;padding:12px 10px 10px 16px}.io-br{flex:1;display:flex;gap:5px}.io-br i{flex:1;height:4px;border-radius:9px;background:color-mix(in srgb,var(--ink) 16%,transparent);overflow:hidden}.io-br u{display:block;height:100%;border-radius:9px;background:var(--accent);transform-origin:0 0;transform:scaleX(0)}.io-br .dn u{transform:none}.io-br .on u{animation:ioBr var(--t) linear both}@keyframes ioBr{from{transform:scaleX(0)}to{transform:none}}#ar-io .io-x{flex:none;display:grid;place-items:center;width:34px;height:34px;min-height:0;margin:0;padding:0;border:0;background:none;box-shadow:none;color:var(--muted)}.io-st{height:min(340px,48vh)!important}.io-st.pz *,.io-st.pz *::after{animation-play-state:paused!important}'
    + '.io-sp{display:grid;grid-template-columns:62px 1fr;align-items:center;gap:14px;min-height:92px;padding:16px 18px 4px}.io-sp img{width:62px;height:62px;border-radius:50%;border:2px solid #e0182d;box-sizing:border-box;object-fit:cover;object-position:50% 13%;background:#2a313d}.io-sp h3{margin:0 0 5px;color:var(--ink);font-size:20px;font-weight:800;line-height:1.3;word-break:keep-all;animation:ioUp .45s .08s both}.io-sp h3.r{color:#e0182d}.io-sp p{margin:0;font-size:15px;line-height:1.5;color:var(--ink);word-break:keep-all;text-wrap:balance;animation:ioUp .45s .3s both}@keyframes ioUp{from{opacity:0;transform:translateY(10px)}}.io-ft{display:flex;justify-content:flex-end;gap:8px;padding:12px 16px 16px}.io-ft button{min-height:46px;min-width:96px;margin:0;font-size:15.5px;font-weight:800}'
    + '.io-w{position:absolute;inset:0}.io-w span{position:absolute;left:50%;top:50%;padding:9px 15px;border:1px solid #56627a;border-radius:99px;background:#1b2330;font-size:15px;font-weight:700;white-space:nowrap;animation:ioCh 2.500s var(--d) cubic-bezier(.4,0,.2,1) both}@keyframes ioCh{0%{opacity:0;transform:translate(-50%,-50%) translate(var(--x),var(--y)) scale(.4)}14%,62%{opacity:1;transform:translate(-50%,-50%) translate(var(--x),var(--y))}100%{opacity:0;transform:translate(-50%,-50%) scale(.2)}}.io-w>img{position:absolute;left:50%;top:50%;width:148px;height:148px;margin:-74px;border-radius:50%;border:4px solid #e0182d;box-sizing:border-box;object-fit:cover;object-position:50% 13%;background:#2a313d;animation:ioRp .6s 2.150s cubic-bezier(.2,1.5,.4,1) both,ioRg .9s 2.350s ease-out}@keyframes ioRp{from{opacity:0;transform:scale(.2)}}@keyframes ioRg{from{box-shadow:0 0 0 0 rgba(224,24,45,.6)}to{box-shadow:0 0 0 46px rgba(224,24,45,0)}}'
    + '.io-sc{position:relative;padding:12px;border:2px solid #3a4557;border-radius:14px;background:#0b0f15;overflow:hidden}.io-sc::after{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:#ffb21c;box-shadow:0 0 14px 4px rgba(255,178,28,.7);animation:avScan 1.1s .9s ease-in-out both}.io-2{display:flex;align-items:center;justify-content:center;gap:18px;height:100%}.io-2 .av-gm{flex:none;height:min(290px,42vh)}.io-ls{display:grid;gap:8px}.io-ls span{display:flex;align-items:center;justify-content:space-between;gap:16px;min-width:126px;padding:8px 12px;border:1px solid #37d977;border-radius:11px;background:rgba(55,217,119,.1);font-size:14.5px;font-weight:700;animation:avUp .45s var(--d) cubic-bezier(.2,1.2,.4,1) both}.io-ls svg{width:18px;height:18px;color:#37d977}@media(max-width:600px){.io-2{gap:10px}.io-2 .av-gm{height:min(210px,36vh)}.io-ls{gap:6px}.io-ls span{min-width:100px;gap:8px;padding:6px 9px;font-size:13.5px}.io-sp h3{font-size:18.5px}}@media(max-width:350px){.io-2 .av-gm{height:170px}.io-ls span{min-width:0}#ar-help .av-st{height:236px}.av-cp{font-size:14.5px}.av-gf{grid-template-columns:42px minmax(0,1fr) 46px 42px!important;gap:4px!important;max-width:86vw!important}.av-gf small{font-size:9.5px!important;letter-spacing:-.06em}.av-gf b{font-size:12.5px!important}}'
    + '.io-n{position:relative;display:grid;justify-items:center;gap:4px;z-index:2}.io-n b{font-size:54px;font-weight:800;line-height:1.1;color:#fff;font-variant-numeric:tabular-nums}.io-n small{font-size:15px;font-weight:700;color:#9aa5b8}.io-fl{position:absolute;inset:0;--cw:22px}.io-fl>span{position:absolute;left:50%;top:50%;animation:ioFl 1.5s var(--d) cubic-bezier(.5,0,.8,.4) both}@keyframes ioFl{0%{opacity:0;transform:translate(-50%,-50%) translate(var(--x),var(--y))}20%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(.25)}}@media(prefers-reduced-motion:reduce){#ar-io,#ar-io *{animation-duration:.01s!important;animation-delay:0s!important}.io-w span{animation:none!important;transform:translate(-50%,-50%) translate(var(--x),var(--y))}.io-br .on u{animation:none!important;transform:none}}',
    '.av-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 10px 0 14px}.av-md{display:flex;gap:2px;padding:3px;border:1px solid var(--line);border-radius:99px}#ar-help .av-md button{min-height:34px;padding:0 16px;border:0;border-radius:99px;background:none;box-shadow:none;color:var(--muted);font-size:14.5px;font-weight:700}#ar-help .av-md button{position:relative;z-index:1;transition:color .22s}#ar-help .av-md button.on{color:#1a0f05}#ar-help .av.hd .av-md button.on{color:#fff}.av-nv{display:flex;flex-wrap:wrap;gap:4px;padding:8px 14px 10px}@media(min-width:351px) and (max-width:600px){#ar-help .av-nv{flex-wrap:nowrap;justify-content:space-between;gap:0;padding-inline:9px}#ar-help .av-nv button{padding:0 min(1.9vw,8px)!important;font-size:min(3.35vw,13px)!important;white-space:nowrap}}#ar-help .av-nv button{min-height:32px;padding:0 8px;border:0;border-radius:99px;background:none;box-shadow:none;color:var(--muted);font-size:13px;font-weight:600}#ar-help .av-nv button.on{background:none;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--ink)}#ar-help .av-io{flex:none;display:flex;align-items:center;gap:6px;min-height:34px;margin:0 0 0 auto;padding:0 13px 0 11px;border:1px solid var(--line);border-radius:99px;background:none;box-shadow:none;color:var(--ink);font-size:14px;font-weight:700;white-space:nowrap}#ar-help .av-io svg{width:13px;height:13px;margin:0;color:#e0182d}#ar-help .av-io:hover{border-color:#e0182d}#ar-help .av-md button{white-space:nowrap}@media(max-width:350px){#ar-help .av-md button{padding:0 7px;font-size:13px}#ar-help .av-io{padding:0 8px;font-size:13px}#ar-help .av-hd{gap:4px}}#ar-help .av-cl{flex:none;display:grid;place-items:center;width:34px;height:34px;min-height:0;padding:0;border:0;background:none;box-shadow:none;color:var(--muted)}',
    '.av-rp{display:grid;grid-template-columns:56px 1fr;align-items:center;gap:13px;padding:16px 18px 0}.av-rp img{width:56px;height:56px;border-radius:50%;border:2px solid #e0182d;box-sizing:border-box;object-fit:cover;object-position:50% 13%;background:#2a313d}.av-cp{margin:0;min-height:4.2em;display:grid;align-items:center;font-size:16px;font-weight:600;line-height:1.4;word-break:keep-all;text-wrap:balance}.av-cp>span{animation:ioUp .4s both}@media(min-width:601px){.av-cp{min-height:2.8em}}.av-sk{position:relative;z-index:9;height:0;cursor:pointer;touch-action:none}.av-sk::before{content:"";position:absolute;left:0;right:0;top:-14px;height:26px}.av-sk::after{content:"";position:absolute;left:0;right:0;top:-5px;height:5px;background:#ffffff2e;pointer-events:none}.av-pg{position:absolute;left:0;top:-5px;z-index:1;width:100%;height:5px;background:#ffb21c;transform-origin:0 0;pointer-events:none;animation:avPg var(--t) linear both}.av-kn{position:absolute;inset:-9.5px 7px auto;z-index:2;height:14px;pointer-events:none}.av-kn::before{content:"";position:absolute;left:0;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#ffb21c;box-shadow:0 0 0 2px #10151d;animation:avKn var(--t) linear both}@keyframes avKn{from{left:0}to{left:100%}}.av-sk.pz *,.av-sk.pz *::before{animation-play-state:paused!important}@keyframes avPg{from{transform:scaleX(0)}}.av-st:is(.pz,.sk),.av-st:is(.pz,.sk) *,.av-st:is(.pz,.sk) *::before,.av-st:is(.pz,.sk) *::after{animation-play-state:paused!important}.av-st.pz:not(.sk)::before{content:"";position:absolute;left:50%;top:50%;z-index:6;width:64px;height:64px;margin:-32px;border-radius:50%;background:linear-gradient(#fff,#fff) 23px 21px/6px 22px no-repeat,linear-gradient(#fff,#fff) 35px 21px/6px 22px no-repeat,rgba(0,0,0,.7)}',
    '.av-ft{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:12px 14px 14px}.av-ft button{min-height:42px;min-width:84px}.av-ft>:first-child{justify-self:start}.av-ft>:last-child{justify-self:end}.av-ft button:disabled{visibility:hidden}.av-no{font-size:13.5px;color:var(--muted)}',
    '.av-col{display:grid;gap:8px;justify-items:center}.av-ch{display:flex;gap:7px}.av-ch>span{position:relative;display:grid;justify-items:center;gap:6px}.av-ch>span>b{display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:#ffb21c;color:#1a0f05;font-size:16px;animation:avPop .35s var(--d) both}',
    '.av-tabs{display:flex;gap:6px}.av-tabs svg{display:block;width:20px;height:20px;margin:0}.av-tabs .tb-t{display:none}.av-tabs span{white-space:nowrap;padding:6px 15px;border-radius:99px;border:1px solid #56627a;font-size:13.5px;font-weight:700;color:#9aa5b8}.av-tabs .on{border-color:#ffb21c;color:#ffb21c}.av-tabs .s3{border-color:#ffb21c;color:#ffb21c}.av-tabs .s2+.s3{animation:avOf .2s var(--d) forwards}.av-tabs .s2{animation:avOn .2s var(--d) forwards,avTap .6s var(--d)}@keyframes avOn{to{border-color:#ffb21c;color:#ffb21c;--k:1}}@keyframes avOf{to{border-color:#56627a;color:#9aa5b8;--k:.25}}',
    '.av-ty{display:grid;justify-items:start;animation:none!important}.av-gf .av-ty{justify-items:center}.av-ty>.k{grid-area:1/1;white-space:pre;opacity:0;animation:avKy calc(var(--b) - var(--a)) var(--a) linear}@keyframes avKy{from,to{opacity:1}}.av-ty i{display:inline-block;width:2px;height:1.2em;margin:0 -2px 0 1px;vertical-align:-.24em;background:#fff}.av-ty .w i{animation:avCr 1.3s var(--a) step-end infinite}@keyframes avCr{50%{opacity:0}}@media(prefers-reduced-motion:reduce){.av-ty .k,.av-ty i{animation:none!important}.av-ty>.k:last-child{opacity:1}.av-ty i{display:none}}.av-tabs .ck{display:inline-flex;align-items:center;gap:3px;padding-left:9px}.av-tabs .ck svg{width:14px;height:14px;opacity:var(--k,.25)}.av-tabs .ck.on{--k:1}.av-tabs .ck{position:relative}.av-tabs .ck>i{position:absolute;inset:0}' +
    '.av-pt{position:absolute;left:0;top:0;width:0;height:0;z-index:5;pointer-events:none;opacity:0;animation:avPt var(--t) cubic-bezier(.4,0,.2,1) both}.av-pt svg{position:absolute;overflow:visible;fill:#fff;stroke:#10151d;stroke-width:1.3;stroke-linejoin:round;filter:drop-shadow(0 2px 5px rgba(0,0,0,.65))}.av-pt i{position:absolute;left:-17px;top:-17px;width:34px;height:34px;box-sizing:border-box;border-radius:50%;border:3px solid #ffb21c;background:rgba(255,178,28,.35);animation:avPr var(--t) linear both}.av-pn{animation:avIn .3s var(--d) both}.av-dk.xx{border-color:#56627a;border-radius:5px;background:linear-gradient(to top right,transparent calc(50% - 1.5px),#9aa5b8 calc(50% - 1px),#9aa5b8 calc(50% + 1px),transparent calc(50% + 1.5px)),linear-gradient(to bottom right,transparent calc(50% - 1.5px),#9aa5b8 calc(50% - 1px),#9aa5b8 calc(50% + 1px),transparent calc(50% + 1.5px)),#10151d}.av-dk.xx>*{visibility:hidden}'
    + '.av-more{display:grid;gap:4px;margin-top:-2px;padding:0 12px;border:1px solid #ffb21c;border-top:0;border-radius:0 0 8px 8px;background:#1b2330;font-size:12px;overflow:hidden;animation:avMo .35s var(--d) both}@keyframes avMo{from{max-height:0;padding-block:0;border-color:transparent}to{max-height:90px;padding-block:7px}}.av-more>small{color:#9aa5b8}.av-more>span{display:grid;grid-template-columns:34px 1fr 36px;gap:7px;align-items:center}.av-more i{height:7px;border-radius:9px;background:#39434f;overflow:hidden}.av-more u{display:block;height:100%;border-radius:9px;background:#f0503f}.av-more u.a{background:#3d8ff5}.av-up>.av-tap{display:block;border-radius:8px}',
    '.av-xw{position:relative;min-width:146px;min-height:20px}.av-x{position:absolute;inset:0;border-radius:5px;border:1px solid #56627a;background:linear-gradient(to top right,transparent calc(50% - 1.5px),#9aa5b8 calc(50% - 1px),#9aa5b8 calc(50% + 1px),transparent calc(50% + 1.5px)),linear-gradient(to bottom right,transparent calc(50% - 1.5px),#9aa5b8 calc(50% - 1px),#9aa5b8 calc(50% + 1px),transparent calc(50% + 1.5px)),#10151d;animation:avPop .3s var(--d) both}',
    '.av-tr{padding:3px 12px 3px 8px;border:1px solid #333e4e;border-radius:8px}.av-tr.p{animation:avSel .3s var(--d) forwards}.av-tn{display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:#8d97a8;color:#14181f;font-size:13px}.av-tn.tOP{background:linear-gradient(135deg,#ff5f6d,#ff9a3d);color:#2a0a05}.av-tn.t1{background:#ffc04d}',
    '.av-in{display:flex;align-items:center;gap:8px;width:270px;box-sizing:border-box;height:44px;padding:0 14px;border-radius:22px;background:#232a35;color:#9aa5b8;font-size:17px}.av-in b{flex:1;color:#fff;font-weight:600}.av-in span{animation:avPop .1s both}',
    '.av-dk{display:flex;gap:4px;padding:5px;border-radius:calc(var(--cw)*.09 + 3px);border:1px solid transparent}.av-dk.o{background:rgba(255,80,90,.16);border-color:rgba(255,80,90,.55)}.av-dk.c{background:rgba(47,208,107,.16);border-color:rgba(47,208,107,.6)}',
    '#ar-help .ar-pk{--cw:inherit;animation:avPop .35s cubic-bezier(.2,1.5,.4,1) both;animation-delay:var(--d,0s)}@keyframes avPop{from{opacity:0;transform:scale(.4)}}',
    '.av-up{animation:avUp .5s var(--d,0s) cubic-bezier(.2,1.2,.4,1) both}@keyframes avUp{from{opacity:0;transform:translateY(40px)}}',
    '.av-tag{font-size:13px;font-weight:700;color:#9aa5b8}.av-tag b{color:#37d977;font-size:20px}.av-tgs{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.av-tgs>span{padding:5px 11px;border-radius:999px;background:#26303f;color:#e8edf5;font-size:14px;font-weight:700}.av-tgs>span{--k:#aab4c4;display:inline-flex;align-items:center;gap:4px;background:color-mix(in srgb,var(--k) 24%,#10151d);color:color-mix(in srgb,var(--k) 72%,#fff)}.av-tgs svg{width:15px;height:15px;color:var(--k)}.av-tgs .kd{--k:#4c9dff}.av-tgs .ka{--k:#ff6b5e}.av-tgs .kc{--k:#b07cff}.av-tgs .kh{--k:#35b877}.av-tgs .kg{--k:#e0a21b}.av-ts2{position:relative}.av-dv{display:grid;grid-template-columns:auto auto auto;justify-items:center;align-items:center;gap:7px 10px}@media(max-width:760px){.av-dv{grid-template-columns:auto}.av-dv>:has(>.av-bx.b),.av-dv>.av-bx.b{order:-1}.av-dv>:has(>.av-bx.a),.av-dv>.av-bx.a{order:1}.av-dv .av-vw{flex-direction:column-reverse;gap:3px}.av-dv{gap:5px}.av-dv .av-bx{padding:6px 9px}}.av-bx{padding:8px 10px;border:1px solid #3a4150;border-radius:12px;animation:avBx .4s 2.6s ease-out both}.av-bx.a{--k:#e5533d}.av-bx.b{--k:#2fa866}@keyframes avBx{50%{background:color-mix(in srgb,var(--k) 45%,transparent)}to{border-color:var(--k);background:color-mix(in srgb,var(--k) 16%,transparent);box-shadow:0 0 0 1px var(--k)}}.av-vw{display:flex!important;align-items:center;gap:7px}.av-vw b{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#2b323e;color:#fff;font-size:12px;font-weight:900;font-style:italic}.av-vw i{width:44px;height:13px;background:url(assets/img/ar-win.svg) center/contain no-repeat;animation:avWl .3s 2.6s both}.av-vw i.l{background-image:url(assets/img/ar-lose.svg)}@keyframes avWl{from{opacity:.3;filter:grayscale(1)}}.av-dv .av-dk{padding:0;gap:3px}.av-ts2 .hb{position:relative}.av-ts2 .av-dk>.hb{display:block}.av-hv{position:absolute;inset:-3px;z-index:9;border-radius:99px;box-shadow:0 0 0 2px #ffb21c;animation:avIn .2s var(--a) both,avOut .2s var(--b) forwards}.av-dk .av-hv{inset:-1px;border-radius:calc(var(--cw)*.09)}',
    '.av-gm{position:relative;height:100%;transform-origin:var(--x) var(--y);animation:avZm .8s var(--d) ease-in-out both}.av-vd{position:absolute;inset:0;background:#10151d}.av-vd video{display:block;width:100%;height:100%;object-fit:cover;object-position:27% 50%}.av-gm img{display:block;height:100%;width:auto}@keyframes avZm{from{transform:none}to{transform:scale(var(--z))}}.av-hit{position:absolute;left:var(--x);top:var(--y);width:34px;height:34px;margin:-17px;border-radius:50%;box-sizing:border-box;border:3px solid #ff8a00;background:rgba(255,178,28,.35);animation:avHit .7s var(--d) both}@keyframes avHit{from{opacity:0;transform:scale(2.4)}45%{opacity:1;transform:scale(1)}60%{transform:scale(.7);background:rgba(255,178,28,.8)}to{transform:scale(1)}}.av-gm.sc::after{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:#ffb21c;box-shadow:0 0 14px 4px rgba(255,178,28,.7);animation:avScan 1.3s var(--sd) ease-in-out both}@keyframes avScan{from{top:0;opacity:1}90%{opacity:1}to{top:100%;opacity:0}}',
    '.av-wt{display:flex;align-items:center;gap:10px;height:100%}.av-wl{position:relative;width:316px;height:100%;overflow:hidden}.av-pip{--cw:32px;width:224px;box-sizing:border-box;display:grid;gap:7px;padding:9px;border:1px solid #3a4150;border-radius:10px;background:#14171d;box-shadow:0 8px 26px rgba(0,0,0,.6);font-size:12px}.av-pip .h{display:flex;justify-content:space-between;gap:6px;color:#9aa5b8;font-size:11px}.av-ts{display:grid;font-size:12px;font-weight:700;color:#e8edf6}.av-ts>span,.av-pip .h>span:last-child>span{grid-area:1/1;white-space:nowrap}.av-pip .h>span:last-child{display:grid;justify-items:end}.av-sx{animation:avIn .2s var(--a) both,avOut .2s var(--b) forwards}.av-pip .r{position:relative;display:grid;grid-template-columns:24px repeat(5,var(--cw));gap:3px;justify-content:space-between;align-items:center;padding:4px;border-radius:8px;background:#1d2129;color:#9aa5b8;font-size:10.5px;text-align:center}.av-pip .r::before{content:"";position:absolute;inset:0;border-radius:8px;background:#1c3a2b;animation:avIn .3s var(--e) both}.av-pip .r.l::before{background:#3a2329}.av-pip .r>*{position:relative}.av-pip .r b{display:block;font-size:12.5px;color:#2fe06a;animation:avIn .2s var(--e) both}.av-pip .r.l b{color:#e8edf6}.av-pip .c{display:block;min-height:calc(var(--cw)*1.79);border-radius:4px;background:#2a303b}.av-pip .l .pk{filter:grayscale(1) brightness(.6)}.av-pip em{display:none!important}.av-wt.an{position:absolute;inset:0;justify-content:center}.av-wt.an>.av-ph{align-items:stretch}.av-rcg{position:absolute;z-index:3;top:4px;left:4px;display:flex;align-items:center;gap:5px;padding:2px 8px;border-radius:999px;background:rgba(20,23,29,.88);color:#fff;font-size:11px;line-height:1.5;font-weight:700}.av-rcg::before{content:"";width:8px;height:8px;border-radius:50%;background:#ff3b3b;animation:avRec 1s steps(2,jump-none) infinite alternate}@keyframes avRec{to{opacity:.25}}.av-pip.lv{position:relative;z-index:3;margin-right:-24px;width:232px;height:min(344px,56vh);grid-template-rows:auto auto auto 1fr;overflow:hidden;background:rgba(20,23,29,.95)}.av-pip.lv .r{font-size:9.5px;line-height:1.3}.av-pip.lv .r::before{display:none}.av-pip .dd .pk{animation:avDie .3s var(--k) forwards}@keyframes avDie{to{filter:grayscale(1) brightness(.45)}}.av-pip .lw{overflow:hidden;font-size:12px;color:#e8edf6}.av-pip .lw>div{--cw:22px;display:grid;overflow:hidden;animation:avLw .3s var(--d) both}@keyframes avLw{from{max-height:0;opacity:0}to{max-height:46px}}.av-pip .lw>div>div{display:flex;align-items:center;gap:6px;margin:0;padding:0 2px 5px}.av-pip .lw div>b{width:34px;font-variant-numeric:tabular-nums}.av-pip .lw small{margin-left:auto;white-space:nowrap;color:#9aa5b8;font-size:11px}.av-pip .lw .ar-pk{animation:none!important}.av-pip .an-ic{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:6px;background:#8c2b39}.av-pip .an-ic.t1{background:#1d6f82}.av-pip .an-ic img{width:20px;height:20px}.av-pip .b{display:grid;grid-template-columns:1fr 1fr;gap:5px}.av-pip .b>span{display:grid;justify-items:center;padding:5px 2px;border:1px solid #3a4150;border-radius:7px;background:#1d2129;font-size:11px;color:#e8edf6}.av-pip .b>span>span{grid-area:1/1;white-space:nowrap}',
    '@media(min-width:601px){.av-st>.av-col,.av-ph>:not(.av-gm,.av-wt,.av-vd){zoom:1.2}}.av-hd2{display:flex;gap:8px;align-items:center}.av-hd2>span{display:grid;place-items:center;height:34px;padding:0 13px;border:1px solid #56627a;border-radius:99px;font-size:13.5px;font-weight:700}.av-hd2>span:first-child{width:34px;padding:0}.av-gr>span{position:relative;display:block}.av-gr .x{position:absolute;inset:0;z-index:8;display:grid;place-items:center;border-radius:6px;background:rgba(10,13,18,.72);font-size:11px;font-weight:700;color:#ffb21c;animation:avIn .2s var(--d) both}.av-sw{display:grid;gap:8px}.av-sw>div{animation:avSwp .6s var(--d) ease-in-out forwards}@keyframes avSwp{to{transform:translateY(var(--m))}}.av-hs{display:grid;grid-template-columns:auto auto;gap:6px 12px;font-size:12px;font-weight:700;color:#9aa5b8;justify-items:center}.av-hs .av-dk{padding:4px}.av-hs em,.av-gr em{display:none!important}',
    '.av-ph{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;animation:avIn .35s var(--a) both,avOut .3s var(--b) forwards}@keyframes avIn{from{opacity:0}}@keyframes avOut{to{opacity:0;visibility:hidden}}.av-in svg{width:22px;height:22px;flex:none}.av-in .av-tap{display:grid;padding:5px;margin-right:-6px;border-radius:50%;color:#ffb21c;animation:avTap .6s var(--d) both}@keyframes avTap{0%{box-shadow:0 0 0 0 rgba(255,178,28,.9)}40%{transform:scale(.82);background:rgba(255,178,28,.35)}100%{box-shadow:0 0 0 14px rgba(255,178,28,0)}}',
    '.av-sel{width:270px;box-sizing:border-box;padding:12px 14px;border-radius:14px;background:#232a35;display:grid;gap:10px;font-size:13px}.av-sel>div{display:grid;grid-template-columns:1fr 1fr;gap:10px}.av-win{display:grid;gap:5px;justify-items:center;padding:6px;border:2px solid transparent;border-radius:9px;color:#9aa5b8;font-size:12px}.av-win i{display:grid;place-items:center;width:100%;height:46px;border-radius:5px;background:#39434f;font-style:normal;font-weight:800;color:#fff}.av-win i.g{background:linear-gradient(110deg,#a33a48 48%,#2f6bb0 52%)}.av-win.p{animation:avSel .3s var(--d) forwards}@keyframes avSel{to{border-color:#ffb21c;color:#fff}}.av-ok{justify-self:end;padding:6px 18px;border-radius:99px;background:#ffb21c;color:#1a0f05;font-weight:700;animation:avTap .6s var(--d) both}',
    '.av-rec{display:flex;align-items:center;gap:12px;padding:5px 12px 5px 5px;border:1px solid #333e4e;border-radius:8px;background:#1b2330}.av-rec.top{border-color:rgba(47,208,107,.6);background:rgba(47,208,107,.12)}.av-rec em{display:none!important}.av-rec>div:last-child{display:grid;justify-items:center;gap:6px}.av-rec .av-dk{padding:3px}',
    '.av-ky{display:flex;align-items:center;gap:10px;box-sizing:border-box;max-width:min(400px,84vw);margin:0;padding:9px 14px;border-radius:10px;background:#3a2e14;font-size:13.5px;font-weight:600;line-height:1.5;text-align:left;word-break:keep-all}.av-ky small{flex:none;color:#ffb21c;font-size:12.5px;font-weight:800}.av-ky .a{color:#6cb0ff;font-weight:700}.av-ky .b{color:#ff8577;font-weight:700}.av-ky em{flex:none;font-style:normal;font-weight:800;color:#ff7a66}.av-ly{display:grid;justify-items:center}.av-ly>div{grid-area:1/1;display:grid;justify-items:center;align-content:start}.av-g{display:grid;justify-items:center;gap:10px}.av-off{animation:avOut .25s var(--b) forwards}.av-off2{animation:avIn .4s var(--a) both}.av-bt .p.r{animation-name:avPressR}@keyframes avPressR{from{background:transparent;color:#e8edf6}50%{transform:scale(.88)}}.av-bt .p.r{background:#5a2a2c;border-color:#ff7a66;color:#ffb3a8}',
    '.av-vp{display:flex;align-items:center;gap:10px;width:min(340px,78vw);font-size:18px}.av-vp b:first-child{color:#4c9dff}.av-vp b:last-child{color:#ff6b5e}.av-vp i{flex:1;height:10px;border-radius:9px;background:#f0503f;overflow:hidden}.av-vp u{display:block;height:100%;background:#3d8ff5}.av-go{padding:3px 9px;border:1px solid #ffb21c;border-radius:99px;color:#ffb21c;font-size:12px;font-weight:700}.av-ln>b{width:44px;font-variant-numeric:tabular-nums}.av-why{margin:0;padding:9px 14px;border-radius:10px;background:#3a2329;font-size:14.5px;font-weight:700;word-break:keep-all}.av-why b{color:#ff7a66}.av-vv{gap:6px!important}'
    + '.av-row{display:flex;align-items:center;gap:8px}.av-row .av-dk{padding:4px}.av-row em{display:none!important}'
    + '.av-gf{display:grid;grid-template-columns:62px minmax(0,1fr) 62px 54px;gap:6px;align-items:end;width:300px;max-width:74vw}.av-gf small{display:block;margin:0 0 4px 2px;font-size:11px;font-weight:600;color:#9aa5b8;white-space:nowrap}.av-gf b{display:flex;align-items:center;justify-content:center;height:38px;border-radius:10px;background:#232a35;font-size:14px;white-space:nowrap}.av-gf b span{animation:avPop .1s both}.av-gf .go{background:#ffb21c;color:#1a0f05;font-weight:800}.av-gf .im{grid-column:1/-1;gap:6px;height:36px;border:1px solid #56627a;background:none}.av-gf .im svg{width:17px;height:17px}.av-tag u{color:#37d977;text-decoration:none}.av-pf{border-radius:10px;overflow:hidden}.av-hb{position:absolute;box-sizing:border-box;border:3px solid #ff8a00;border-radius:8px;background:rgba(255,178,28,.18);animation:avPop .25s var(--d) both}.av-gl{display:grid;gap:6px;width:300px;max-width:74vw}.av-gl>div>span,.av-gl .av-tap>span{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:38px;padding:0 12px;border:1px solid #3a4557;border-radius:11px;font-size:14px;font-weight:700}.av-gl small{color:#9aa5b8;font-size:12px;font-weight:600}.av-gl>div>span.ok{padding:7px 12px;color:inherit;border-color:#37d977;background:rgba(55,217,119,.1)}.av-gl .ok i{display:grid;color:#37d977}.av-gl .ok svg{width:18px;height:18px}.av-gl .ok>span{display:grid;gap:3px}',
    '.av-bt svg{width:18px;height:18px}.av-bt{display:flex;gap:8px}.av-bt span{display:flex;align-items:center;gap:6px;padding:7px 16px;border-radius:99px;border:1px solid #56627a;font-size:14px;font-weight:700}.av-bt .p{animation:avPress .4s var(--d) both}@keyframes avPress{from{background:transparent;color:#e8edf6}50%{transform:scale(.88)}}.av-bt .p{background:#ffb21c;border-color:#ffb21c;color:#1a0f05}',
    '@media(prefers-reduced-motion:reduce){.av-ph,.av-sx{animation-duration:.01s!important}.av :not(.av-ph,.av-pg,.av-sx),.av :not(.av-kn)::after{animation-duration:.01s!important;animation-delay:0s!important}.av-gm{animation:none!important}}',
    '#tab-arena label.lg-rb{box-sizing:border-box}#tab-arena .an-tip{margin:10px 0 0;text-align:center;font-size:13px;color:var(--muted)}#tab-arena .an-tip:empty{display:none}#tab-arena .an-job{display:flex;align-items:center;justify-content:center;gap:12px;padding:22px 0;font-size:15px;font-weight:700;font-variant-numeric:tabular-nums}#tab-arena #lg-decks.vs{gap:10px 14px}#tab-arena .lg-vs{color:var(--muted);font-size:16px}#tab-arena #lg-decks.vs.gz>.lg-vs{margin-top:calc(var(--sl,56px)*.885 - 8px)}@media(max-width:760px){#tab-arena #lg-decks.vs>.lg-vs{flex:1 0 100%;margin:0;text-align:center;line-height:1}}#tab-arena #lg-decks.vs .lg-dn{width:auto}#tab-arena :is(.lg-dn,.lg-vp b).a{color:#4c9dff}#tab-arena :is(.lg-dn,.lg-vp b).b{color:#ff6b5e}#tab-arena .lg-vp{display:grid;gap:12px;max-width:760px;margin:0 auto;padding:18px;border:1px solid var(--line);border-radius:12px;text-align:center}#tab-arena .lg-vp p{margin:0;font-size:18px;font-weight:700;word-break:keep-all}#tab-arena .lg-vp .m{display:flex;align-items:center;gap:12px;font-size:24px;font-variant-numeric:tabular-nums}#tab-arena .lg-vp .m i{flex:1;height:14px;border-radius:99px;background:#ff6b5e;overflow:hidden}#tab-arena .lg-vp .m u{display:block;height:100%;background:#4c9dff}#tab-arena .lg-vp .t{display:flex;justify-content:space-between;gap:12px}#tab-arena .lg-vp .t>span:last-child .lg-tgs{justify-content:flex-end}#tab-arena .lg-vp>small{color:var(--muted);font-size:13px}',
    '#tab-arena .an-sg{justify-content:center;margin:0 0 14px}#tab-arena .an-wd{position:relative}#tab-arena .an-ex{margin:22px 0 10px}#tab-arena .an-wd.ex .an-why{padding-left:16px;padding-right:16px}#tab-arena .an-wd .an-why{padding-left:46px;padding-right:46px}#tab-arena .an-wd .lg-tb{position:absolute;right:6px;top:50%;transform:translateY(-50%);padding:8px}#tab-arena .an-bx{display:grid;gap:12px;margin:0 0 24px}#tab-arena .an-why{margin:0;padding:14px 16px;border-radius:12px;background:color-mix(in srgb,var(--bad) 12%,transparent);font-size:17px;font-weight:700;line-height:1.5;text-align:center;word-break:keep-all}#tab-arena .an-why b{color:var(--bad)}#tab-arena .an-dk{display:grid;grid-template-columns:58px 1fr 104px;align-items:center;gap:14px;padding:12px 16px;border:1px solid var(--line);border-left:4px solid var(--bad);border-radius:12px}#tab-arena .an-dk.w{border-left-color:var(--ok)}#tab-arena .an-hd{display:grid;gap:2px;font-size:14px}#tab-arena .an-hd b{color:var(--bad)}#tab-arena .an-dk.w .an-hd b{color:var(--ok)}#tab-arena .an-dk small{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}',
    '#tab-arena .an-ns{display:flex;justify-content:center;gap:10px;--cw:60px}#tab-arena .an-ns>span{display:grid;justify-items:center;gap:1px;min-width:0}#tab-arena .an-ns button{display:grid;justify-items:center;gap:1px;padding:0;border:0;background:none;box-shadow:none;color:inherit;font:inherit;cursor:pointer;min-width:0}#tab-arena .an-ns .ar-pk{--cw:inherit}#tab-arena .an-ns .dead+small{color:var(--bad)}#tab-arena .an-fb{display:grid;justify-items:center;text-align:center;line-height:1.35}#tab-arena .an-fb b{font-size:21px;font-variant-numeric:tabular-nums}#tab-arena .an-fb em{font-style:normal}#tab-arena .an-fb em.q{color:var(--warn-ink);font-weight:700}#tab-arena .an-nt{margin:4px 0 0;font-size:12.5px;line-height:1.4;color:var(--muted)}#tab-arena .an-nt b{white-space:nowrap}#tab-arena .an-nt .g{color:var(--ok)}#tab-arena .an-nt .r{color:var(--bad)}',
    '#tab-arena .an-mo{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px 14px}#tab-arena .an-mo>span{display:flex;align-items:center;gap:4px}#tab-arena .an-mo .ar-pk.mn{--cw:32px}#tab-arena .an-mo .ar-pk.mn .pk-nm{display:none!important}#tab-arena .an-hd small{white-space:nowrap}#tab-arena .an-lv{display:grid;gap:10px;max-width:420px;margin:0 auto 16px;padding:12px;border:1px solid var(--line);border-radius:12px}#tab-arena .an-lv:empty{display:none}#tab-arena .an-lv .lr .ar-pk.mn{--cw:52px}#tab-arena .an-lv .ll .ar-pk.mn{--cw:26px}#tab-arena .an-lv .ll .ar-pk.mn .pk-nm{display:none!important}#tab-arena .an-lv small{color:var(--muted)}' + AN_LV.replace(/(^|\})(\.)/g, '$1#tab-arena .an-lv $2') + '#tab-arena .an-bx .lg-hh{margin:10px 0 0}#tab-arena .an-key{display:grid;gap:8px;margin:0;padding:14px 16px;border:1px solid var(--line);border-radius:12px;list-style:none}#tab-arena .an-key li{display:grid;grid-template-columns:22px 48px 1fr auto;align-items:center;gap:8px;min-height:38px;font-size:15px;line-height:1.5;word-break:keep-all}#tab-arena .an-key li>b{font-variant-numeric:tabular-nums}#tab-arena .an-n{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--accent);color:var(--accent-ink);font-size:12px;font-weight:800;font-style:normal;line-height:1}#tab-arena .an-fl small .an-n{margin-left:6px}#tab-arena .an-ic{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:6px;background:#8c2b39}#tab-arena .an-ic.t1{background:#1d6f82}#tab-arena .an-ic img{width:26px;height:26px}',
    /* 덱 카드의 바로가기(탄환·방패)와 화면 아래의 내 방덱 */
    '#lg-tr{position:fixed;left:50%;bottom:14px;z-index:29;transform:translateX(-50%);width:min(860px,calc(100vw - 24px));box-sizing:border-box;padding:10px 14px 12px;border:1px solid var(--accent);border-radius:16px;background:var(--card);box-shadow:0 10px 34px rgba(0,0,0,.45)}#lg-tr[hidden]{display:none}#lg-tr .h{display:flex;align-items:center;gap:10px;margin:0 0 8px;font-size:14px}#lg-tr .h>b{flex:none}#lg-tr .m{flex:1;min-width:0;color:var(--accent);font-size:13px;font-weight:600}#tab-arena #lg-tr .ar-seg button{padding:4px 11px;min-height:28px;font-size:12.5px}#tab-arena #lg-tr button.t{min-height:30px;padding:4px 12px;border:1px solid var(--line);border-radius:999px;background:none;box-shadow:none;color:var(--ink);font-size:13px;white-space:nowrap}#tab-arena #lg-tr button.t.go{border-color:var(--accent);color:var(--accent)}#tab-arena #lg-tr button.x{display:grid;place-items:center;flex:none;width:28px;height:28px;min-height:0;padding:0;border:0;background:none;box-shadow:none;color:var(--muted)}#lg-tr button.x svg{width:14px;height:14px}#lg-tr .g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;--cw:40px}#lg-tr .g.n1{grid-template-columns:1fr}#lg-tr .g.n5{grid-template-columns:repeat(5,minmax(0,1fr));--cw:25px}#lg-tr .c{position:relative;display:flex;gap:2px;align-items:center;justify-content:center;padding:8px 6px;border:1px solid var(--line);border-radius:10px}#lg-tr .c.hot{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent)}#lg-tr .c>i{position:absolute;left:-1px;top:-1px;z-index:7;min-width:18px;padding:0 4px;box-sizing:border-box;border-radius:10px 0 7px 0;background:var(--line);font-style:normal;font-size:11px;font-weight:700;line-height:17px;text-align:center}#lg-tr .c .ar-pk{--cw:inherit}#lg-tr .c>span{flex:none;display:block}#lg-tr .c u{display:block;flex:none;width:var(--cw);height:calc(var(--cw)*1.77);box-sizing:border-box;border:1px dashed var(--line);border-radius:4px}#tab-arena #lg-tr .c button.x{position:absolute;right:-5px;top:-7px;z-index:8;width:22px;height:22px;border:1px solid var(--line);border-radius:50%;background:var(--card)}#tab-arena #lg-tr .c button.x svg{width:10px;height:10px}#lg-tr .pd .c{cursor:pointer;border-color:var(--accent)}#lg-tr .pd .c:hover{background:color-mix(in srgb,var(--accent) 18%,transparent)}#ar-vl.tr{padding-bottom:170px}',
    '@media(max-width:760px){#lg-tr{left:6px;right:6px;bottom:calc(60px + env(safe-area-inset-bottom));width:auto;transform:none;padding:8px 9px 9px;border-radius:14px}#lg-tr .h{flex-wrap:wrap;gap:6px 7px;margin:0 0 7px}#lg-tr .m{order:9;flex:1 0 100%}#lg-tr .m:empty{display:none}#lg-tr .h>.ar-seg{margin-right:auto}#lg-tr .g{gap:6px;--cw:calc((100vw - 84px)/15)}#lg-tr .g.n1{--cw:38px}#lg-tr .g.n5{display:flex;overflow-x:auto;padding-top:7px;margin-top:-7px;scrollbar-width:none}#lg-tr .g.n5 .c{flex:none}#lg-tr .c{padding:6px 3px;gap:1px}#tab-arena #lg-tr button.t{padding:4px 9px;font-size:12.5px}#tab-arena #lg-tr .ar-seg button{padding:4px 8px}#ar-vl.tr{padding-bottom:190px}#tab-arena #lg-tr .c button.x{width:24px;height:24px}}',
    /* 끌어서 자리 바꾸기 · 되돌리기 알림 */
    '#tab-arena #lg-tr .c>i{cursor:grab}#tab-arena #lg-tr .c>i::after{content:"";position:absolute;inset:-12px 0 0 -9px}#tab-arena [data-dgb]{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}#tab-arena .dg-up[data-dgb]{transform:scale(1.02)}#tab-arena :is([data-slot],[data-dgn]){-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}#tab-arena :is([data-slot],[data-dgn]) img{-webkit-user-drag:none}#tab-arena .dg-up{transform:scale(1.07);transition:transform .18s cubic-bezier(.22,1,.36,1);position:relative;z-index:30}body.dg,body.dg *{cursor:grabbing!important}body.dg #tab-arena{overflow-x:clip}body.dg{user-select:none;-webkit-user-select:none}#tab-arena .dg-ok{transition:transform .28s cubic-bezier(.22,1,.36,1)}#tab-arena .dg-me{position:relative;z-index:60;pointer-events:none;filter:drop-shadow(0 12px 18px rgba(0,0,0,.55));opacity:.96}#tab-arena [data-dgb].dg-me{border-radius:12px;background:var(--card)}#tab-arena .lg-sl:has(.dg-me),#tab-arena .r:has(.dg-me),#tab-arena .lg-dk:has(.dg-me){position:relative;z-index:60}',
    '',
    '#tab-arena #lg-dm{position:fixed;z-index:70;min-width:200px;padding:6px;border-radius:16px;background:color-mix(in srgb,var(--card) 84%,transparent);-webkit-backdrop-filter:blur(22px) saturate(1.6);backdrop-filter:blur(22px) saturate(1.6);box-shadow:0 12px 40px rgba(0,0,0,.42),0 0 0 1px color-mix(in srgb,var(--ink) 14%,transparent);transform-origin:50% 0;animation:lg-dm .2s cubic-bezier(.22,1,.36,1)}#tab-arena #lg-dm.up{transform-origin:50% 100%}#tab-arena #lg-dm[hidden]{display:none}@keyframes lg-dm{from{opacity:0;transform:scale(.9)}}#tab-arena #lg-dm button{display:flex;align-items:center;gap:11px;width:100%;min-height:44px;margin:0;padding:0 14px 0 12px;border:0;border-radius:11px;background:none;box-shadow:none;color:var(--ink);font:inherit;font-size:15px;font-weight:600;text-align:left;white-space:nowrap;cursor:pointer}#tab-arena #lg-dm button:hover,#tab-arena #lg-dm button:focus-visible{outline:0;background:color-mix(in srgb,var(--accent) 18%,transparent)}#tab-arena #lg-dm svg{flex:none;width:19px;height:19px;margin:0;color:var(--accent)}#tab-arena #lg-dm small{margin-left:auto;padding-left:14px;color:var(--muted);font-size:12px;font-weight:500}',
    '#tab-arena [data-dm]{cursor:pointer}#tab-arena :is(.dk5,.lg-tm)[data-dm]{border-radius:7px;transition:box-shadow .15s}@media(hover:hover){#tab-arena :is(.dk5,.lg-tm)[data-dm]:hover{box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 60%,transparent)}}#tab-arena :is(.dk5,.lg-tm)[data-dm].dmo{box-shadow:0 0 0 2px var(--accent)}#tab-arena :is(.lg-pp,.lg-gb)[data-dm].dmo{border-color:var(--accent)}',
    '#tab-arena .lg-dv .dx{flex:none;display:grid;place-items:center;width:24px;height:24px;min-height:0;margin:0;padding:0;border:0;border-radius:50%;background:none;box-shadow:none;color:var(--muted)}#tab-arena .lg-dv button.dx{position:relative;cursor:pointer;background:color-mix(in srgb,var(--ink) 8%,transparent)}#tab-arena .lg-dv button.dx::after{content:"";position:absolute;inset:-14px -8px}#tab-arena .lg-dv .dx svg{width:13px;height:13px;stroke-width:2.6}#tab-arena .lg-dv button.dx:hover{background:var(--bad);color:#fff}',
    '#tab-arena .lg-dv .wl{display:grid;grid-template-columns:52px 36px 52px;gap:7px;align-items:center;justify-items:center;min-height:0;margin:0;padding:8px 0;border:0;border-radius:14px;background:none;box-shadow:none;cursor:pointer}#tab-arena .lg-dv .wl img{display:block;height:15px;width:auto;opacity:.3;filter:grayscale(1)}#tab-arena .lg-dv .wl b{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:color-mix(in srgb,var(--ink) 10%,transparent);color:var(--ink);font-size:14px;font-weight:900;font-style:italic;letter-spacing:-.5px;transition:background .15s,transform .15s}#tab-arena .lg-dv .wl:disabled{cursor:default;opacity:.45}@media(hover:hover){#tab-arena .lg-dv .wl:enabled:hover b{background:var(--accent);color:#1a1206;transform:scale(1.1)}#tab-arena .lg-dv .wl:enabled:hover img{opacity:.75}}#tab-arena .lg-dv .r:is(.l,.w) .wl img{opacity:1!important;filter:none}#tab-arena .lg-dv :is(.l>.m,.w>.f){--k:#e5533d}#tab-arena .lg-dv :is(.w>.m,.l>.f){--k:#2fa866}#tab-arena .lg-dv :is(.l,.w)>.bx{border-color:var(--k)!important;background:color-mix(in srgb,var(--k) 15%,transparent);box-shadow:0 0 0 1px var(--k)}#tab-arena .lg-dv .fx>.bx{animation:lg-wl .45s ease-out}@keyframes lg-wl{from{background:transparent;box-shadow:0 0 0 0 var(--k)}45%{background:color-mix(in srgb,var(--k) 42%,transparent);box-shadow:0 0 0 5px color-mix(in srgb,var(--k) 35%,transparent)}}#tab-arena .lg-dv .fx .wl b{animation:lg-vs .4s cubic-bezier(.22,1,.36,1)}@keyframes lg-vs{from{transform:rotate(-180deg) scale(.6)}}#tab-arena .lg-dv .fx .wl img{animation:lg-pop .32s .08s cubic-bezier(.2,1.6,.4,1) both}@keyframes lg-pop{from{opacity:0;transform:scale(.4)}}',
    '#tab-arena .lg-hs{display:inline-flex;align-items:center;gap:8px;margin-left:auto}#tab-arena .lg-hs .lg-pgn{margin:0}#tab-arena button.lg-set{min-height:34px;margin:0;padding:0 15px;border:0;border-radius:99px;background:var(--accent);box-shadow:none;color:#1a1206;font:inherit;font-size:13.5px;font-weight:700;white-space:nowrap;cursor:pointer}#tab-arena button.lg-set:hover{filter:brightness(1.08)}@media(max-width:600px){#tab-arena .lg-hs{flex:1 0 100%;justify-content:space-between}#tab-arena .lg-hs .lg-pgn button{width:40px;height:38px}#tab-arena button.lg-set{min-height:38px}}#tab-arena #lg-sg .rc{display:inline-flex;flex:none;position:relative}#tab-arena #lg-sg .rc>[data-kwq]{padding-right:34px}#tab-arena #lg-sg .rc>.x{position:absolute;right:0;top:0;bottom:0;width:32px;min-height:0;padding:0;justify-content:center;border:0;background:none;color:var(--muted)}#tab-arena #lg-sg .rc>.x:hover{color:var(--bad)}#tab-arena #lg-sg .rc>.x svg{width:12px;height:12px;opacity:1;stroke-width:2.6}',
    '@media(max-width:380px){#lg-tr .h{gap:6px 4px}#tab-arena #lg-tr button.t{padding:4px 7px;font-size:12px}#tab-arena #lg-tr .ar-seg button{padding-left:9px;padding-right:9px}}',
    '#tab-arena .lg-td{content-visibility:auto;contain-intrinsic-size:auto 78px}#tab-arena .lg-vp .m u{animation:lg-bar .6s cubic-bezier(.22,1,.36,1)}@keyframes lg-bar{from{width:0}}#tab-arena .lg-dt>summary{display:flex;align-items:center;gap:9px;width:fit-content;list-style:none}#tab-arena .lg-dt>summary::-webkit-details-marker{display:none}#tab-arena .lg-dt>summary::before{content:"";flex:none;width:7px;height:7px;margin:0 2px 0 3px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(-45deg);transition:transform .28s cubic-bezier(.22,1,.36,1)}#tab-arena .lg-dt[open]:not(.cls)>summary::before{transform:translateY(-2px) rotate(45deg)}#tab-arena :is(.lg-set,.lg-pp[data-dm],.lg-gb[data-dm],.lg-rb,.ar-seg button){transition:transform .14s,background .15s,border-color .15s,box-shadow .15s}#tab-arena :is(.lg-set,.lg-pp[data-dm],.lg-gb[data-dm],.lg-rb,.ar-seg button):active{transform:scale(.965)}@media(prefers-reduced-motion:reduce){#tab-arena :is(.lg-vp .m u,.lg-db){animation:none!important}}',
    '#tab-arena .lg-dv .ar-seg s,#lg-tr .t s{text-decoration:none}#tab-arena #lg-tr button.t svg{display:none;width:16px;height:16px;margin:0}#tab-arena .lg-dvs+.lg-pops{margin-top:12px}@media(min-width:761px){#lg-tr:has(.g.n1){width:min(500px,calc(100vw - 24px))}}@media(max-width:600px){#tab-arena .lg-dv .ar-seg s,#lg-tr .t s{display:none}#tab-arena #lg-tr button.t svg{display:block}#tab-arena #lg-tr .h>button.x{position:absolute;right:6px;top:-15px;width:28px;height:28px;border:1px solid var(--accent);border-radius:50%;background:var(--card)}#tab-arena #lg-tr .h>button.x::after{content:"";position:absolute;inset:-9px}#tab-arena #lg-tr .h>button.x svg{width:11px;height:11px}#tab-arena .lg-hs:not(:has(.lg-pgn)){flex:none}#tab-arena .lg-dfb{white-space:nowrap}}',
    '#tab-arena .ar-seg .i-wd{display:block;height:15px;width:auto;margin:0}#tab-arena .ar-seg .i-wd .sd{display:none}#tab-arena .ar-seg .i-wd .fc{stroke:currentColor}#lg-tr .ar-seg .i-wd{height:13px}@media(max-width:380px){#tab-arena .ar-seg .i-wd{height:13px}#lg-tr .ar-seg .i-wd{height:11px}}',
    '#tab-arena .lg-kd .lg-hh h2{min-width:0;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;line-height:1.35}#tab-arena .lg-kd .lg-hh h2 small{white-space:nowrap}',
    /* 밝은 화면: 색 글자를 조금 진하게 */
    '#tab-arena .lg-tg{color:light-dark(color-mix(in srgb,var(--k) 46%,#10131a),color-mix(in srgb,var(--k) 72%,var(--ink)))}#tab-arena .lg-fd :is(b,small){color:light-dark(color-mix(in srgb,var(--k) 55%,#10131a),var(--k))}#tab-arena :is(.lg-dn,.lg-vp b,.lg-slt b,.vf b).a{color:light-dark(#1b66c4,#4c9dff)}#tab-arena :is(.lg-dn,.lg-vp b,.lg-slt b,.vf b).b{color:light-dark(#c4362a,#ff6b5e)}',
    /* ---------- 휴대폰: 공격·방어·티어·분석·등록을 화면 안에. 고른 탭 표시는 미끄러져 옮겨 감 ---------- */
    '#tab-arena #lg-tabs{position:relative}#tab-arena #lg-tabs>i.in{position:absolute;left:0;top:0;width:var(--tw,0);height:var(--th,0);transform:translate(var(--tx,0),var(--ty,0));box-sizing:border-box;border:1px solid var(--accent);border-radius:99px;background:var(--accent-soft);pointer-events:none}#tab-arena #lg-tabs.lg-tmv>i.in{transition:transform .34s cubic-bezier(.22,1,.36,1),width .34s cubic-bezier(.22,1,.36,1)}#tab-arena #lg-tabs button{position:relative;z-index:1;transition:color .2s,transform .14s}#tab-arena #lg-tabs button.on{border-color:transparent;background:none}#tab-arena #lg-tabs button:active{transform:scale(.95)}',
    '@media(max-width:760px){#tab-arena{overflow-x:clip}#tab-arena .lg-hd,#tab-arena .lg-hd:has(+.lg-bar[hidden]){position:relative;right:auto;top:auto;display:flex;align-items:center;gap:4px;margin:0 0 10px}#tab-arena #lg-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:0;flex:1;min-width:0;padding:3px;border-radius:14px;background:color-mix(in srgb,var(--ink) 7%,var(--card))}#tab-arena #lg-tabs button{min-width:0;min-height:40px;padding:0;border:0;border-radius:11px;font-size:15px;font-weight:700;text-align:center;justify-content:center}#tab-arena #lg-tabs:not(.ic) button .tb-i{display:none}#tab-arena #lg-tabs.ic button .tb-i{display:block;width:23px;height:23px;margin:0 auto!important}#tab-arena #lg-tabs:not(.ic) button .tb-t{position:static;width:auto;height:auto;clip-path:none}#tab-arena #lg-tabs>i.in{border-radius:11px}#tab-arena .lg-hr{flex:none}#tab-arena .lg-bar{margin-right:0}}',
    /* 방어 탭: 아레나 고르기는 가운데, 보정한 방덱과 새로운 방덱은 좌우로(같은 번호의 덱끼리 같은 줄) */
    '#tab-arena .lg-dv>.lg-hh{justify-content:center}#tab-arena .lg-dv>.lg-hh .ar-seg{justify-content:center}#tab-arena .lg-dv .wl b{padding-right:3px;box-sizing:border-box}#tab-arena .lg-how{margin:0;display:flex;flex-wrap:wrap;justify-content:center;gap:2px 14px;font-size:14px;color:var(--muted)}#tab-arena .lg-how b{color:var(--accent-text)}#tab-arena .lg-how small{margin-left:6px}',
    '@media(min-width:900px){#lg-dvo>.lg-2s:not(.f):has(>.v.o){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 24px}#lg-dvo>.lg-2s:not(.f):has(>.v.o)>.v{margin:0!important;display:grid!important;min-width:0;grid-template-columns:minmax(0,1fr);grid-row:1/span 7;grid-template-rows:subgrid}#lg-dvo>.lg-2s:not(.f):has(>.v.o)>.v>.lg-sec{margin:0;padding:0;border:0;display:grid;min-width:0;grid-template-columns:minmax(0,1fr);grid-row:1/-1;grid-template-rows:subgrid;align-content:start}#lg-dvo>.lg-2s:not(.f):has(>.v.o)>.v .lg-hh{margin:0;flex-wrap:nowrap;grid-area:1/1}#lg-dvo>.lg-2s:not(.f):has(>.v.o)>.v .lg-dvs{width:100%;grid-area:2/1}#lg-dvo>.lg-2s:not(.f):has(>.v.o)>.v .lg-pops{display:contents}#lg-dvo>.lg-2s:not(.f):has(>.v.o)>.v .lg-pops>.lg-pp{--cw:min(50px,calc((50vw - 260px)/5));grid-column:1!important;width:auto;grid-template-columns:minmax(0,1fr) 130px;align-items:center;align-content:center;gap:8px 10px;padding:14px 12px 12px}#lg-dvo>.lg-2s:not(.f):has(>.v.o)>.v .lg-pp>:not(.lg-pst,.lg-no){grid-column:1}#lg-dvo>.lg-2s:not(.f):has(>.v.o)>.v .lg-pst{grid-column:2;grid-row:1/span 3;flex-wrap:wrap;gap:2px 6px}#lg-dvo>.lg-2s:not(.f):has(>.v.o)>.v .lg-pst>span{flex:1 0 100%;text-align:center;font-size:13px}}',
    /* 덱 상세: 비슷한 덱 기록과 자주 쓰는 배치, 전투 흐름 */
    '#tab-arena .vf li.win{border-color:var(--accent);background:var(--accent-soft)}#tab-arena .vf li.win>b{color:var(--accent-text)}#tab-arena .lg-two{display:flex;flex-wrap:wrap;gap:16px 34px}#tab-arena .lg-two>*{min-width:0}#tab-arena .lg-dx .lg-nr{display:block;padding:0;border:0;max-height:none;overflow:visible}#tab-arena .lg-dx .lg-nr>.lg-dd{max-height:230px;overflow:auto}#tab-arena .lg-cd>.lg-nr{display:block}#tab-arena .lg-nr>h4{margin:0 0 8px;font-size:13px}#tab-arena .lg-nr>.lg-dd{--cw:35px}#tab-arena .lg-nr .lg-gb small b{color:var(--ok)}#tab-arena .lg-nr .lg-gb small b.r{color:var(--bad)}#tab-arena .lg-fk .vf{margin-bottom:8px}#tab-arena .vf li small{display:block;color:var(--muted);font-size:13px}#tab-arena .vf .to{font-style:normal;color:var(--muted)}#tab-arena .vf .hit{display:block;border-radius:5px;opacity:.55;filter:grayscale(1)}@media(max-width:600px){#tab-arena .vf .g{display:flex;flex-wrap:wrap;justify-content:center;max-width:74px}}',
    '#tab-arena .lg-vw{display:flex;align-items:center;gap:14px;width:100%;max-width:760px;margin:10px auto 0;padding:10px 14px;border:1px solid var(--line);border-radius:12px!important;background:none;box-shadow:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}#tab-arena .lg-vw .g{display:flex;flex:none;align-items:center;gap:6px;--cw:36px}#tab-arena .lg-vw .g i{font-style:normal;color:var(--muted)}#tab-arena .lg-vw .g>:first-child{opacity:.55}#tab-arena .lg-vw .n{flex:1;min-width:0;font-size:15px;font-weight:600}#tab-arena .lg-vw .n>b{color:var(--accent-text)}#tab-arena .lg-vw small{display:block;margin-top:2px;color:var(--muted);font-size:13px;font-weight:400}#tab-arena .lg-vw small b{color:var(--ok);font-size:15px}#tab-arena .lg-vw em{flex:none;padding:7px 14px;border-radius:99px;background:var(--accent-soft);color:var(--accent-text);font-style:normal;font-size:13px;font-weight:700}#tab-arena .lg-vw small{white-space:nowrap}@media(max-width:480px){#tab-arena .lg-vw{gap:9px;padding:10px}#tab-arena .lg-vw .g{gap:3px;--cw:32px}#tab-arena .lg-vw em{padding:7px 10px}}@media(hover:hover){#tab-arena .lg-vw:hover{border-color:var(--accent)}}',
    /* 안 싸우는 상대 카드 */
    '#tab-arena .lg-skip>span{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:9px 18px;border:1px solid var(--line);border-radius:99px;background:var(--card);color:var(--ink);font-size:14px;font-weight:700;white-space:nowrap;transition:border-color .15s,transform .14s}#tab-arena .lg-skip:hover>span{border-color:var(--accent)}#tab-arena .lg-skip:active>span{transform:translate(-50%,-50%) scale(.95)}#tab-arena .lg-sxd>.lg-nr{border-top:0;padding:12px 14px 4px;max-height:260px}#tab-arena .lg-vp>.lg-fd{margin:4px 0 0;padding:0;border:0;background:none;font-size:15.5px}',
    /* 결과가 화면 아래에 있을 때 바로 가는 단추 */
    '#lg-go{position:fixed;left:50%;bottom:24px;z-index:28;display:flex;align-items:center;gap:8px;min-height:50px;margin:0;padding:0 18px 0 22px;border:0;border-radius:99px!important;background:var(--accent);color:#1a1206;box-shadow:0 10px 30px rgba(0,0,0,.45);font:inherit;font-size:16px;font-weight:800;white-space:nowrap;cursor:pointer;transform:translateX(-50%);transition:transform .32s cubic-bezier(.22,1.3,.36,1),opacity .2s}#lg-go svg{width:16px;height:16px}#lg-go.off{opacity:0;pointer-events:none;transform:translate(-50%,24px)}#lg-go:active{transform:translateX(-50%) scale(.96)}body:not(:has(#tab-arena.on)) #lg-go{display:none}@media(max-width:760px){#lg-go{bottom:calc(70px + env(safe-area-inset-bottom))}body.lgsn #lg-go{bottom:calc(118px + env(safe-area-inset-bottom))}}@media(prefers-reduced-motion:reduce){#lg-go{transition:none}}',
    /* 초보·악귀 스위치(iOS 모양), 상대 육성, 큐브·육성 추천 */
    ':is(#tab-arena #lg-dm .sw,#ar-help .av-md){position:relative;display:grid;grid-template-columns:1fr 1fr;gap:0;padding:3px;border:1px solid var(--line);border-radius:99px!important}#tab-arena #lg-dm .sw{min-height:46px;margin:2px 2px 8px;background:none}:is(#tab-arena #lg-dm .sw,#ar-help .av-md)>i{position:absolute;left:3px;top:3px;bottom:3px;width:calc(50% - 3px);border-radius:99px;background:var(--accent);box-shadow:0 2px 8px rgba(0,0,0,.28);transition:transform .34s cubic-bezier(.3,1.2,.45,1),background-color .26s}:is(#tab-arena #lg-dm .sw[aria-checked=true],#ar-help .av-md.p)>i{transform:translateX(100%);background:#c62f3b}#tab-arena #lg-dm .sw span{position:relative;z-index:1;text-align:center;color:var(--muted);font-size:15px;font-weight:800;transition:color .22s}#tab-arena #lg-dm .sw[aria-checked=false] .l{color:#1a0f05}#tab-arena #lg-dm .sw[aria-checked=true] .r{color:#fff}#tab-arena #lg-dm .sw:active>i{filter:brightness(1.1)}@media(prefers-reduced-motion:reduce){:is(#tab-arena #lg-dm .sw,#ar-help .av-md)>i{transition:none}}@media(prefers-reduced-motion:reduce){#tab-arena #lg-dm .sw :is(i,i::after){transition:none}}',
    '#tab-arena .lg-gr{flex:none;min-height:34px;margin:0;padding:0 14px;border:1px solid var(--line);border-radius:99px!important;background:none;box-shadow:none;color:var(--muted);font:inherit;font-size:13.5px;font-weight:700;white-space:nowrap;cursor:pointer;transition:border-color .15s,transform .14s}#tab-arena .lg-gr:hover{border-color:var(--accent);color:var(--ink)}#tab-arena .lg-gr:active{transform:scale(.96)}#tab-arena .lg-gr.on{color:var(--ink);background:color-mix(in srgb,var(--ink) 6%,transparent)}#tab-arena .lg-gr.g{color:var(--ok)}#tab-arena .lg-gr.r{color:var(--bad);border-color:color-mix(in srgb,var(--bad) 55%,transparent)}#tab-arena .lg-hh>.lg-op{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px}',
    '#ar-pick.ex .ar-pc.nh{cursor:default;transform:none!important}#ar-pick.ex .ar-pc.nh::after{display:none}#ar-pick.ex .ar-pc.nh .pk{filter:grayscale(1);opacity:.38;outline:0!important}#ar-pxc{margin-left:auto}#ar-pxc[hidden],#ar-pxt [hidden]{display:none}#ar-gr .rzb .add.go{border:1.5px solid var(--accent)!important;background:color-mix(in srgb,var(--accent) 24%,transparent);color:var(--accent)}#ar-gr .add.lk small{margin-left:8px;color:var(--muted);font-size:14px;font-weight:600}#ar-gr .ic.lk{opacity:.42}#ar-gr .os .wt{color:var(--accent);font-weight:700}#ar-gr .rzb:empty{display:none}#ar-gr .rzb{display:grid;gap:10px}#ar-gr .rzb .add{width:100%;margin:0;min-height:48px;border-radius:12px!important;font-size:15px;font-weight:800}#ar-gr .add.rz{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 16px;border-style:solid!important}#ar-gr .add.rz::before{content:"";position:absolute;inset:0 auto 0 0;width:var(--p);background:color-mix(in srgb,var(--accent) 24%,transparent);transition:width .4s cubic-bezier(.22,1,.36,1)}#ar-gr .add.rz>*{position:relative}#ar-gr .add.rz b{color:var(--accent);font-variant-numeric:tabular-nums}'
    + '#ar-gr{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.6);display:grid;place-items:center;padding:12px}#ar-gr[hidden]{display:none}#ar-gr:not([hidden]){animation:ar-bk .2s ease-out}#ar-gr .ar-box{width:min(520px,100%);grid-template-rows:auto minmax(0,1fr);animation:ar-in .28s cubic-bezier(.22,1,.36,1)}@media(prefers-reduced-motion:reduce){#ar-gr,#ar-gr .ar-box{animation:none!important}}#ar-gr .hd{display:flex;align-items:center;justify-content:space-between}#ar-gr h2{margin:0;font-size:18px}#ar-gr .bd{overflow:auto;display:grid;gap:16px;padding:4px 2px 2px}#ar-gr .rw{display:grid;grid-template-columns:.8fr 1.25fr 1fr;gap:8px 10px;align-items:end}#ar-gr .rw h3{grid-column:1/-1;margin:0;font-size:15px;font-weight:800}#ar-gr .rw :is(label,span){display:grid;gap:5px;min-width:0;margin:0}#ar-gr .rw small{color:var(--muted);font-size:12.5px;font-weight:600}#ar-gr .rw :is(input,select){box-sizing:border-box;width:100%;min-width:0;height:48px;margin:0;padding:0 10px;border:1px solid var(--line);border-radius:12px;background:var(--input);color:var(--ink);font:inherit;font-size:16px;font-weight:700;text-align:left}#ar-gr .rw :is(input,select):focus{outline:0;border-color:var(--accent)}#ar-gr .fd{display:grid;grid-template-columns:86px minmax(0,1fr) 84px 72px;gap:8px;align-items:end}#ar-gr :is(.fd,.rw) :is(label){display:grid;gap:5px;min-width:0;margin:0}#ar-gr .fd small{color:var(--muted);font-size:12.5px;font-weight:600}#ar-gr .fd :is(input,select){box-sizing:border-box;width:100%;min-width:0;height:48px;margin:0;padding:0 10px;border:1px solid var(--line);border-radius:12px;background:var(--input);color:var(--ink);font:inherit;font-size:16px;font-weight:700;text-align:left}#ar-gr .fd :is(input,select):focus{outline:0;border-color:var(--accent)}#ar-gr .fd button{height:48px;min-height:0;margin:0;padding:0;border-radius:12px!important;font-size:16px;font-weight:800}#ar-gr .ft .ghost:last-child{flex:1}#ar-gr .fr:empty{display:none}#ar-gr .fr p{margin:0;font-size:14.5px;font-weight:600;color:var(--muted);word-break:keep-all}#ar-gr .fr p.ld::after{content:"";display:inline-block;width:12px;height:12px;margin-left:8px;border:2px solid var(--line);border-top-color:var(--accent);border-radius:50%;vertical-align:-1px;animation:ar-sp .7s linear infinite}@keyframes ar-sp{to{transform:rotate(1turn)}}#ar-gr .fl{display:grid;gap:6px;margin-top:8px;max-height:232px;overflow:auto}#ar-gr .fl button{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px;margin:0;padding:0 14px;border:1px solid var(--line);border-radius:12px!important;background:none;box-shadow:none;color:var(--ink);font:inherit;font-size:15.5px;cursor:pointer}#ar-gr .fl button:hover{border-color:var(--accent)}#ar-gr .fl b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ar-gr .fl span{flex:none;color:var(--muted);font-size:14px}#ar-gr .mn{margin-top:-4px}#ar-gr .mn summary{padding:6px 0;color:var(--muted);font-size:14px;font-weight:700;cursor:pointer}#ar-gr .rw.two{grid-template-columns:1.25fr 1fr;margin-top:6px}#ar-gr .rw h3{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}@media(max-width:480px){#ar-gr .fd{grid-template-columns:86px minmax(0,1fr)}#ar-gr .fd button{grid-column:auto}}#ar-gr .fl button.mo{justify-content:center;color:var(--muted);font-weight:700}#ar-gr .fl button.on{border-color:var(--accent)}#ar-gr .fl button:disabled{opacity:.55}#ar-gr .fl.pp{max-height:none}#ar-gr .im{width:100%;margin:8px 0 0}#ar-gr .fr{margin-top:12px}#ar-gr .rp{display:grid;gap:4px;padding:14px;border-radius:14px;background:color-mix(in srgb,var(--ink) 5%,transparent)}#ar-gr .rp>b{font-size:16.5px;font-weight:800}#ar-gr .rp ul{list-style:none;display:grid;gap:6px;margin:8px 0 0;padding:0}#ar-gr .rp li{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:600}#ar-gr .rp li svg{flex:none;width:18px;height:18px;color:var(--muted)}#ar-gr .rp li.g svg{color:var(--ok)}#ar-gr .me b{font-size:16px;font-variant-numeric:tabular-nums}#ar-gr .vd{margin:0;min-height:24px;text-align:center;font-size:16px;font-weight:600;line-height:1.55;word-break:keep-all}#ar-gr .vd b.g{color:var(--ok)}#ar-gr .vd b.r{color:var(--bad)}#ar-gr .ft{display:flex;gap:8px;position:sticky;bottom:-2px;z-index:1;margin:-6px 0 -2px;padding:6px 0 2px;background:var(--card)}#ar-gr :is(.os small,.i p) span{display:inline;white-space:nowrap}#ar-gr .os .p>small{white-space:normal!important}#ar-gr .ft button{min-height:50px;margin:0;border-radius:14px!important;font-size:16px;font-weight:800}#ar-gr .ft .primary{flex:1}',
    '#tab-arena .gwd{margin:0;padding:12px 14px}#tab-arena .lg-dx .gwd{padding:0}#tab-arena .lg-sec>.gwd,#tab-arena .lg-dv>.gwd{max-width:760px;margin:12px auto 0;padding:0}#tab-arena .pw{display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:8px 10px;padding:12px 14px 14px;border-radius:14px;background:color-mix(in srgb,var(--ink) 5%,transparent)}#tab-arena .pw span{display:grid;font-size:15px;font-weight:700;font-variant-numeric:tabular-nums}#tab-arena .pw span.b{text-align:right}#tab-arena .pw small{color:var(--muted);font-size:12.5px;font-weight:600}#tab-arena .pw>b{font-size:17px;font-weight:800}#tab-arena .pw i{grid-column:1/-1;position:relative;height:10px;border-radius:99px;background:linear-gradient(90deg,var(--bad) 26.6%,color-mix(in srgb,var(--ink) 16%,transparent) 0 73.4%,var(--ok) 0)}#tab-arena .pw i.n{background:color-mix(in srgb,var(--ink) 16%,transparent)}#tab-arena .pw u{position:absolute;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:#fff;border:4px solid var(--accent);box-sizing:border-box;box-shadow:0 1px 5px rgba(0,0,0,.45)}#tab-arena .lg-gw{display:grid;gap:8px;margin-top:10px}#tab-arena .lg-sxd>.gwd{max-width:760px;margin:0 auto;padding:4px 14px 14px}#tab-arena .gwd[open]>.lg-gw:empty{min-height:120px}#tab-arena .lg-gw h4{margin:8px 0 0}#tab-arena .gw{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:4px 14px;padding:9px 14px 9px 10px;border:1px solid var(--line);border-radius:14px;--cw:35px}#tab-arena .gw .im{display:flex;align-items:center;gap:5px}#tab-arena .gw .im i{font-style:normal;color:var(--muted)}#tab-arena .gw .gl{opacity:1;display:grid;gap:2px;font-size:15px;line-height:1.4;word-break:keep-all}#tab-arena .gw.cs{grid-template-columns:auto minmax(0,1fr) auto}#tab-arena .gw .cq{display:grid;justify-items:center;gap:3px;width:42px}#tab-arena .gw .cq small{display:grid;justify-items:center;line-height:1.25;font-size:12px;color:var(--ink)}#tab-arena .gw .cq small i{font-style:normal;font-size:11.5px}#tab-arena .gw .cq small i.up{color:var(--accent);font-weight:700}#tab-arena .gw .cq .cbi{width:26px;height:26px;margin:0}#tab-arena .gw.cs .im{align-items:start;gap:4px}#tab-arena .gw.cs .gl{display:none}#tab-arena .gw .cbi{width:28px;height:28px;margin:-6px 4px -6px 0;vertical-align:middle}#tab-arena .gw .gl.cp{grid-template-columns:auto 1fr}#tab-arena .gw .gl.cp em .cpi{width:16px;height:16px;vertical-align:-.25em}#tab-arena .lg-fc .sum .vsi svg{width:17px;height:17px}#tab-arena .gw .gl em{font-style:normal;font-size:13px;font-weight:600;color:var(--muted)}#tab-arena .gw .gl small{display:block;color:var(--muted);font-size:12.5px}#tab-arena .gw .gn{display:grid;justify-items:end;gap:1px;white-space:nowrap}#tab-arena .gw .gn b{color:var(--ok);font-size:17px;font-variant-numeric:tabular-nums}#tab-arena .gw .gn small{color:var(--muted);font-size:12.5px;font-weight:600}#tab-arena .lg-gw .lk{min-height:46px;margin:0;border:1px solid var(--line);border-radius:14px!important;background:none;box-shadow:none;color:var(--ink);font:inherit;font-size:14.5px;font-weight:700;cursor:pointer}#tab-arena .lg-gw .lk:hover{border-color:var(--accent)}#tab-arena .lg-fk{display:grid;gap:8px;max-width:760px;margin:12px auto;padding:0 14px}#tab-arena .lg-gw .lg-fk{width:100%;margin:0;padding:0;box-sizing:border-box}#tab-arena .lg-fk .q{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;text-align:center}#tab-arena .lg-fk .q>div{display:grid;align-content:center;gap:2px;padding:10px 6px;border-radius:14px;background:color-mix(in srgb,var(--ink) 5%,transparent)}#tab-arena .lg-fk .q small{color:var(--muted);font-size:12.5px;font-weight:600}#tab-arena .lg-fk .q b{font-size:17px}#tab-arena .lg-fk .q span{color:var(--muted);font-size:12.5px;font-variant-numeric:tabular-nums}#tab-arena .lg-fk p{margin:0;text-align:center;font-size:14.5px;font-weight:700;word-break:keep-all}#tab-arena .lg-fk .g{color:var(--ok)}#tab-arena .lg-fk .r{color:var(--bad)}#tab-arena .lg-gr.ok svg{width:15px;height:15px;margin-right:5px;color:var(--ok);vertical-align:-2px}#ar-gr .ac{display:grid;gap:12px;padding:16px;border:1px solid var(--line);border-radius:16px}#ar-gr .ac .t{display:flex;align-items:center;justify-content:space-between;gap:10px}#ar-gr .ac h3{margin:0;font-size:15px;font-weight:700;color:var(--muted)}#ar-gr .ac em{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:99px;background:color-mix(in srgb,var(--ink) 8%,transparent);color:var(--muted);font-style:normal;font-size:13px;font-weight:800}#ar-gr .ac em.g{background:color-mix(in srgb,var(--ok) 16%,transparent);color:var(--ok)}#ar-gr .ac em.w{background:color-mix(in srgb,var(--accent) 18%,transparent);color:var(--accent)}#ar-gr .ac em svg{width:14px;height:14px}#ar-gr .ac .i{display:flex;align-items:center;justify-content:space-between;gap:12px}#ar-gr .ac .i span{min-width:0}#ar-gr .ac .i b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:18px}#ar-gr .ac .i p{margin:3px 0 0;color:var(--muted);font-size:13.5px;word-break:keep-all}#ar-gr .ac .i button{flex:none;min-height:42px;margin:0;padding:0 16px;border-radius:12px!important;font-size:14.5px;font-weight:800}#ar-gr .os{display:grid;gap:6px;max-height:min(296px,38dvh);overflow:auto}#ar-gr .o{display:flex;align-items:center;border:1px solid var(--line);border-radius:14px}#ar-gr .o.on{border-color:var(--ok);background:color-mix(in srgb,var(--ok) 9%,transparent)}#ar-gr .o .p{flex:1;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:1px 10px;min-height:54px;margin:0;padding:7px 4px 7px 14px;border:0;border-radius:14px!important;background:none;box-shadow:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}#ar-gr .o .p b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px}#ar-gr .o .p small{grid-column:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted);font-size:13px}#ar-gr .o .p svg{grid-column:2;grid-row:1/span 2;color:var(--ok)}#ar-gr .o{gap:8px;padding-right:9px}#ar-gr .o .ic{flex:none;display:grid;place-items:center;width:38px;height:38px;min-height:0;margin:0;padding:0;border:1px solid var(--line);border-radius:50%!important;background:none;box-shadow:none;color:var(--ink);font:inherit;font-size:13.5px;font-weight:800;cursor:pointer}#ar-gr .o .ic svg{width:17px;height:17px}#ar-gr .o .ic:hover{border-color:var(--accent)}#ar-gr .o .un{border-color:#e5484d;color:#e5484d}#ar-gr .o .un:hover{border-color:#e5484d;background:rgba(229,72,77,.12)}#ar-gr .o .un.warn{width:auto;padding:0 13px;border-radius:99px!important;background:#e5484d;color:#fff}#ar-gr .o .ld svg{animation:ar-sp .8s linear infinite}#ar-gr .o .er{color:var(--bad)}#ar-gr .add{display:flex;align-items:center;justify-content:center;gap:6px;min-height:48px;margin:0;border-radius:12px!important;font-size:15px;font-weight:800}#ar-gr .ac .i button:only-child{flex:1;min-height:48px;font-size:16px}@media(max-width:600px){#tab-arena .gw{gap:4px 10px;padding:9px 12px 9px 9px}#tab-arena .gw .gl{font-size:14px}#tab-arena .lg-fk{padding:0 6px}#tab-arena .lg-fk .q b{font-size:15px}#tab-arena .lg-fk .q :is(small,span){font-size:11.5px}}',
    /* 초보 모드에서 뺄 것 */
    '#tab-arena.nb :is(.lg-evs,.lg-slt,.lg-tf [data-tagd],.lg-od,.lg-tg:not(.ty),.an-df,.an-tg,.lg-cd .lg-nk){display:none}@media(min-width:601px){#tab-arena.nb .lg-tb2.dk{--g:34px minmax(0,1fr) 54px 70px 190px}#tab-arena.nb .lg-tb2.nk{--g:34px minmax(0,1fr) 54px 74px 150px}}@media(max-width:600px){#tab-arena.nb .lg-tb2{--g:16px minmax(0,1fr) 24px 40px}#tab-arena.nb .lg-tb2.nk{--g:20px minmax(0,1fr) 30px 54px}}#tab-arena.nb .lg-tb2 :is(.cp,.cn,.cf){display:none}',
    /* 창: 닫힐 때도 부드럽게(지원하는 브라우저). 휴대폰은 아래에서 올라오는 창, 위쪽을 잡고 내리면 닫힘 */
    ':is(#ar-rp,#ar-sv,#ar-gr,#ar-pick,#ar-help){transition:opacity .2s,display .2s allow-discrete}:is(#ar-rp,#ar-sv,#ar-gr,#ar-pick,#ar-help)[hidden]{opacity:0;pointer-events:none}:is(#ar-rp,#ar-sv,#ar-gr,#ar-pick)>.ar-box{transition:transform .22s cubic-bezier(.4,0,.6,1)}:is(#ar-rp,#ar-sv,#ar-gr,#ar-pick)[hidden]>.ar-box{transform:translateY(18px)}@media(max-width:600px){:is(#ar-rp,#ar-sv,#ar-gr,#ar-pick){place-items:end center!important;padding:0!important}:is(#ar-rp,#ar-sv,#ar-gr,#ar-pick)>.ar-box{position:relative;width:100%!important;box-sizing:border-box;border-width:1px 0 0;border-radius:22px 22px 0 0;padding-top:22px!important;padding-bottom:calc(14px + env(safe-area-inset-bottom))!important}:is(#ar-sv,#ar-gr)>.ar-box{max-height:88dvh}:is(#ar-rp,#ar-sv,#ar-gr,#ar-pick)>.ar-box::before{content:"";position:absolute;left:50%;top:8px;width:40px;height:5px;margin-left:-20px;border-radius:9px;background:color-mix(in srgb,var(--ink) 26%,transparent)}:is(#ar-rp,#ar-sv,#ar-gr,#ar-pick):not([hidden])>.ar-box{animation:ar-up .36s cubic-bezier(.22,1,.36,1)!important}:is(#ar-rp,#ar-sv,#ar-gr,#ar-pick)[hidden]>.ar-box{transform:translateY(100%)}@keyframes ar-up{from{transform:translateY(100%)}}}@media(prefers-reduced-motion:reduce){:is(#ar-rp,#ar-sv,#ar-gr,#ar-pick,#ar-help),:is(#ar-rp,#ar-sv,#ar-gr,#ar-pick)>.ar-box{transition:none!important;animation:none!important}}',
    /* 저장한 덱의 공유, 공유받은 덱 */
    '#ar-sv .tp>input{text-align:left!important}#ar-sv .tp>.sh{padding:0 14px;border:1px solid var(--line);border-radius:99px;background:none;box-shadow:none;color:var(--ink);font:inherit;font-size:14px;font-weight:700;cursor:pointer}#ar-sv .tp>.sh:hover{border-color:var(--accent)}#ar-sv .gt{display:grid;gap:8px}#ar-sv .gt .ds{--cw:min(56px,calc((100vw - 60px)/5.4));grid-template-columns:repeat(auto-fit,minmax(calc(var(--cw)*5 + 12px),1fr))}#ar-sv .gt .ds .pk-nm{display:block}#ar-sv .gt>button{min-height:52px;margin:0;border-radius:14px!important;font-size:16px;font-weight:800}#ar-sv .gt>div:last-child{display:flex;gap:8px}#ar-sv .gt>div:last-child button{flex:1;min-height:48px;margin:0;border-radius:14px!important;font-size:15px;font-weight:700}',
    /* 방어 탭 검색으로 방금 넣은 니케 */
    '#tab-arena .lg-lt{display:none}#tab-arena .lg-lt button{flex:1;display:grid;place-items:center;position:relative;min-width:0;height:40px;min-height:0;margin:0;padding:0;border:1px solid var(--line);border-radius:9px!important;background:color-mix(in srgb,var(--ink) 6%,transparent);box-shadow:none;color:var(--muted);font:inherit;font-size:15px;font-weight:800;white-space:nowrap;cursor:pointer;transition:background .15s,color .15s,transform .15s}#tab-arena .lg-lt button.ok{color:var(--ink)}#tab-arena .lg-lt button[aria-selected=true]{border-color:var(--accent);background:var(--accent);color:var(--accent-ink)}#tab-arena .lg-lt button::after{content:"";position:absolute;left:28%;right:28%;bottom:4px;height:3px;border-radius:9px}#tab-arena .lg-lt .l::after{background:#e5533d}#tab-arena .lg-lt .w::after{background:#2fa866}#tab-arena .lg-lt .ad{flex:0 0 38px}#tab-arena .lg-lt .ad svg{width:16px;height:16px}#tab-arena .lg-lt button.hv{transform:scale(1.12);border-color:var(--accent);background:linear-gradient(var(--accent),var(--accent)) 0/0 100% no-repeat color-mix(in srgb,var(--ink) 10%,var(--card));animation:lg-hv .38s linear forwards}@keyframes lg-hv{to{background-size:100% 100%}}#tab-arena .dg-gh{opacity:.25}#tab-arena .dg-to{outline:3px solid var(--accent);outline-offset:1px;border-radius:6px}',
    '#tab-arena .lg-2t{display:none;gap:8px}#tab-arena .lg-2t button{flex:1 1 0;display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;margin:0;padding:6px 10px;border:1px solid var(--line);border-radius:12px!important;background:color-mix(in srgb,var(--ink) 4%,transparent);box-shadow:none;color:var(--ink);font:inherit;font-size:15px;font-weight:700;white-space:nowrap;cursor:pointer}#tab-arena .lg-2t button>svg:not(.i-wd){flex:none;width:18px;height:18px}#tab-arena .lg-2t button>svg:last-child{width:14px;height:14px;color:var(--muted);transition:transform .2s}#tab-arena .lg-2t [aria-expanded=true]>svg:last-child{transform:rotate(180deg)}#tab-arena .lg-2t .i-wd{display:block;height:17px;width:auto}#tab-arena .lg-2t [aria-expanded=true]{border-color:var(--accent);background:var(--accent-soft)}@media(hover:hover){#tab-arena .lg-2t button:hover{border-color:var(--accent)}}#tab-arena .lg-2s.f{margin-top:22px}#tab-arena .lg-2s.f>.lg-2t{display:flex;max-width:520px;margin:0 auto}#tab-arena .lg-2s.f>.v{display:none;margin-top:14px}#tab-arena .lg-2s[data-v=h]>.v.h,#tab-arena .lg-2s[data-v=r]>.v.r,#tab-arena .lg-2s[data-v=o]>.v.o,#tab-arena .lg-2s[data-v=n]>.v.n{display:block!important}#tab-arena .lg-2s:not(.f)>.v.n{margin-top:20px}#tab-arena .lg-2s.f>.v h2,#tab-arena .lg-2s.f>.v.h .lg-hh{display:none}#tab-arena .lg-2s.f>.v>.lg-sec{margin-top:0;padding-top:0;border-top:0}#tab-arena .lg-2s.f .lg-hh{justify-content:flex-end}',
    '#tab-arena #lg-decks:not(.multi):not(:has(.ok)):not(:empty)::before{content:"상대 덱";flex:1 0 100%;margin-bottom:-6px;color:var(--muted);font-size:14px;font-weight:600;text-align:center}#tab-arena .lg-hh h2 small b.g{color:var(--ok)}#tab-arena .lg-hh h2 small b.r{color:var(--bad)}',
    '@media(min-width:761px){#tab-arena .lg-dv~.lg-2s:not(.f){margin-top:28px}}#tab-arena .lg-2s:has([data-fd=r])>.lg-2t{display:flex;max-width:520px;margin:0 auto}#tab-arena .lg-2s:has([data-fd=r])>.v{display:none;margin-top:14px}#tab-arena .lg-2s:has([data-fd=r])>.v>.lg-sec{margin-top:0;padding-top:0;border-top:0}#tab-arena .lg-2s:has([data-fd=r])>.v h2,#tab-arena .lg-2s:has([data-fd=r])>.v.h .lg-hh{display:none}#tab-arena .lg-2s:has([data-fd=r]) .lg-hh{justify-content:flex-end}#tab-arena .lg-2s:not(.f):has([data-fd=r])>.lg-2t>button>svg:last-child{display:none}@media(max-width:760px){#tab-arena .lg-lt{display:flex;gap:6px;width:100%;max-width:360px;margin:0 auto 12px}#tab-arena #lg-decks>.lg-lt{flex:1 0 100%;margin:0 auto}#tab-arena #lg-decks .lg-lt button{font-size:13px}#tab-arena .lg-dv .lg-lt+.g>:is(.r,.dsk):not(.cur),#tab-arena #lg-decks>.lg-lt~.lg-dk:not(.cur),#tab-arena #lg-decks>.lg-lt~.lg-pl{display:none}#tab-arena #lg-decks>.lg-lt~.lg-dk .lg-dn{display:none}#tab-arena .lg-dv .no[data-l]{font-size:0}#tab-arena .lg-dv .no[data-l]::before{content:attr(data-l);font-size:11.5px;white-space:nowrap}#tab-arena .lg-2t{display:flex}#tab-arena .lg-2s:not(.f){margin-top:20px}#tab-arena .lg-2s>.v{display:none;margin-top:12px!important}#tab-arena .lg-2s>:is(.v.o,.v.n) h2{display:none}#tab-arena .lg-2s>.v>.lg-sec{margin-top:0;padding-top:0;border-top:0}#tab-arena .lg-2s .lg-hh{justify-content:flex-end}#tab-arena .lg-2s .lg-hs{flex:1}#tab-arena .lg-2s:not(.f)>.lg-2t>button>svg:last-child{display:none}#tab-arena .lg-cd.lg-skip{min-height:52px}}',
    '@media(max-width:380px){#tab-arena .lg-dv .ar-seg{flex-wrap:nowrap;gap:0}#tab-arena .lg-dv .ar-seg button{padding-left:7px;padding-right:7px}}@media(max-width:760px){#tab-arena .lg-pp:has(>.lg-pst){--cw:min(46px,calc((100vw - 176px)/5));grid-template-columns:auto minmax(0,1fr);align-items:center;gap:8px 6px;padding:11px 8px 9px}#tab-arena .lg-pp>.lg-tgs,#tab-arena .lg-pp>.lg-1l{grid-column:1/-1;grid-row:2}#tab-arena .lg-pp>.lg-pst{grid-column:2;grid-row:1;flex-wrap:wrap;gap:1px 5px;font-size:12.5px}#tab-arena .lg-pp>.lg-pst>span{flex:1 0 100%;text-align:center}}',
    '#tab-arena .lg-dv .lg-sl.nw{position:relative;z-index:1;border-radius:7px;box-shadow:0 0 0 3px var(--accent),0 0 16px 2px color-mix(in srgb,var(--accent) 60%,transparent)}#tab-arena .lg-dv .lg-sl.nw.go{animation:lg-nw .42s cubic-bezier(.22,1.4,.36,1)}@keyframes lg-nw{from{opacity:0;transform:scale(.6)}}@media(prefers-reduced-motion:reduce){#tab-arena .lg-dv .lg-sl.nw{animation:none!important}}',
    /* 등록 랭킹: 마우스는 잡아서 끌고(바퀴는 페이지를 움직임), 손가락은 그대로 밂 */
    '#tab-arena :is(.ur-l,.ur-tl){scrollbar-width:none;user-select:none;-webkit-user-select:none;cursor:grab}#tab-arena :is(.ur-l,.ur-tl)::-webkit-scrollbar{display:none}#tab-arena :is(.ur-l,.ur-tl).dg{cursor:grabbing}#tab-arena :is(.ur-l,.ur-tl) img{-webkit-user-drag:none}@media(hover:hover) and (pointer:fine){#tab-arena :is(.ur-l,.ur-tl){overflow:hidden}}',
    /* 싸운 결과(이겼어요·졌어요): 이기는 덱 아래 한 줄, 펼친 카드 맨 위 */
    '#tab-arena .lg-rs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:8px 14px;margin:12px 0 0}#tab-arena .lg-rs.one{justify-content:center;grid-template-columns:minmax(0,max-content)}#tab-arena .lg-sxd>.lg-rs{margin:0;padding:14px}#tab-arena .lg-rs .rr{display:flex;align-items:center;justify-content:center;gap:10px;min-width:0}#tab-arena .lg-rs .rr>.n{flex:none;color:var(--muted);font-size:13px;white-space:nowrap}#tab-arena .lg-rs .rr>.d{display:flex;gap:2px;--cw:21px;min-width:0}#tab-arena .lg-rs .rr>.d .ar-pk{--cw:21px}#tab-arena .lg-rs .bt{display:flex;gap:6px;flex:none}#tab-arena .lg-rs button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:38px;margin:0;padding:6px 13px;border:1px solid var(--line);border-radius:99px;background:none;box-shadow:none;color:var(--muted);font:inherit;font-size:14px;font-weight:700;white-space:nowrap;cursor:pointer;transition:background .2s,border-color .2s,color .2s,transform .14s}#tab-arena .lg-rs button svg{flex:none;width:17px;height:17px}#tab-arena .lg-rs button:active{transform:scale(.95)}#tab-arena .lg-rs [data-rsv][aria-pressed=true]{color:var(--ok);border-color:var(--ok);background:color-mix(in srgb,var(--ok) 15%,transparent)}#tab-arena .lg-rs [data-rsv="0"][aria-pressed=true]{color:var(--bad);border-color:var(--bad);background:color-mix(in srgb,var(--bad) 14%,transparent)}@media(hover:hover){#tab-arena .lg-rs button:hover{color:var(--ink);border-color:var(--accent)}}',
    '#tab-arena .lg-rs .rp{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;padding:4px 0 0}#tab-arena .lg-rs .rp button{color:var(--ink);background:color-mix(in srgb,var(--ink) 5%,transparent)}#tab-arena .lg-rs .rp button.pr{border-color:var(--accent);background:var(--accent-soft)}@media(max-width:600px){#tab-arena .lg-rs:not(.one) .rr{justify-content:space-between}#tab-arena .lg-rs .rr{gap:7px}#tab-arena .lg-rs button{padding:6px 10px;gap:5px;font-size:13.5px;min-height:42px}#tab-arena .lg-rs .rr>.d,#tab-arena .lg-rs .rr>.d .ar-pk{--cw:19px}}',
    '#tab-arena .lg-sxd>.lg-rs{background:color-mix(in srgb,var(--ink) 3%,transparent)}#tab-arena .an-sg button small{margin-left:5px;font-size:12px;font-weight:700;color:var(--ok)}#tab-arena .an-sg button small.r{color:var(--bad)}#tab-arena .an-df{list-style:none;display:grid;gap:8px;margin:0;padding:0}#tab-arena .an-df li{display:grid;grid-template-columns:64px minmax(0,1fr) auto;align-items:center;gap:12px;padding:11px 14px;border:1px solid var(--line);border-radius:12px;font-size:14.5px;line-height:1.55}#tab-arena .an-df li>b{font-size:13px;color:var(--muted)}#tab-arena .an-df li.k{border-color:color-mix(in srgb,var(--accent) 60%,var(--line));background:var(--accent-soft)}#tab-arena .an-df li.k>b{color:var(--accent)}#tab-arena .an-df span :is(.a,.b){font-weight:700}#tab-arena .an-df .a{color:#4c9dff}#tab-arena .an-df .b{color:#ff6b5e}#tab-arena .an-df em{font-style:normal;font-weight:800;font-size:14px;white-space:nowrap;color:var(--ok)}#tab-arena .an-df em.r{color:var(--bad)}@media(max-width:600px){#tab-arena .an-df li{grid-template-columns:minmax(0,1fr) auto;gap:3px 10px;padding:10px 12px}#tab-arena .an-df li>b{grid-column:1;grid-row:1}#tab-arena .an-df li>em{grid-column:2;grid-row:1}#tab-arena .an-df li>span{grid-column:1/-1}}',
    '#tab-arena .lg-sk .lg-cd{min-height:132px;pointer-events:none;animation:lgsk 1.1s ease-in-out infinite alternate}#tab-arena .lg-sk .lg-cw:nth-child(2) .lg-cd{animation-delay:.12s}#tab-arena .lg-sk .lg-cw:nth-child(3) .lg-cd{animation-delay:.24s}@keyframes lgsk{from{opacity:.75}to{opacity:.3}}@media (prefers-reduced-motion:reduce){#tab-arena .lg-sk .lg-cd{animation:none;opacity:.5}}' +
    '#tab-arena .lg-tb2 .lg-th .nm{display:flex;flex-direction:row;align-items:center;gap:2px}#tab-arena .lg-th button:is(.vt,.fb){flex:none;min-height:36px;margin:0;border:0;background:none;box-shadow:none;color:var(--muted);cursor:pointer;transition:background .15s,color .15s}#tab-arena .lg-th .vt{padding:0 7px;border-radius:8px;font:inherit;font-size:14px;font-weight:600}#tab-arena .lg-th .vt:first-child{margin-left:-7px}#tab-arena .lg-th .vt:hover{color:var(--ink)}#tab-arena .lg-th .vt[aria-pressed=true]{color:var(--ink);font-weight:800}#tab-arena .lg-th .fb{display:grid;place-items:center;width:36px;padding:0;border-radius:50%}#tab-arena .lg-th .fb svg{width:17px;height:17px}#tab-arena .lg-th .fb:is(:hover,[aria-expanded=true]){color:var(--ink);background:color-mix(in srgb,var(--ink) 9%,transparent)}#tab-arena .lg-th .fb.has{color:var(--accent-text)}' +
    '#tab-arena .lg-tf .lg-tg{height:32px;margin:0;padding:0 11px 0 9px;gap:5px;border:0;box-shadow:none;background:color-mix(in srgb,var(--ink) 7%,transparent);color:var(--ink);font-family:inherit;font-size:13px;cursor:pointer}#tab-arena .lg-tf .lg-tg.ty{padding:0 11px}#tab-arena .lg-tf .lg-tg svg{width:14px;height:14px;opacity:.75}#tab-arena .lg-tf .lg-tg.on{background:var(--accent-soft);color:var(--accent-text)}#tab-arena .lg-tf .lg-tg:disabled{opacity:.3;cursor:default}#tab-arena .lg-tf{display:grid;gap:14px;margin:0;padding:14px;border-bottom:1px solid var(--line);background:color-mix(in srgb,var(--ink) 3%,transparent)}#tab-arena .lg-tf.c{padding:9px 14px}#tab-arena .lg-tf>div{display:flex;flex-wrap:wrap;gap:7px}#tab-arena .lg-tf .sg{gap:8px 18px}#tab-arena .lg-tf .sg .ar-seg{margin:0;gap:2px;padding:3px;border-radius:99px;background:color-mix(in srgb,var(--ink) 6%,transparent)}#tab-arena .lg-tf .sg button{min-height:32px;margin:0;padding:0 14px;border:0;background:none;box-shadow:none;color:var(--muted)}#tab-arena .lg-tf .sg button.on{background:color-mix(in srgb,var(--ink) 14%,transparent);color:var(--ink);font-weight:700}#tab-arena .lg-tf .ft{justify-content:space-between}#tab-arena .lg-tf .ft .x:only-child{margin-left:auto}#tab-arena .lg-tt.x::before{display:none!important}' +
    '@media(max-width:400px){#tab-arena .lg-pops.df .lg-pp:has(>.lg-pst){--cw:min(44px,calc((100vw - 176px)/5))}#tab-arena #lg-decks.multi{--sl:min(46px,calc((100vw - 150px)/5))}}@media(max-width:760px){#tab-arena #lg-decks .lg-gs .lg-gb{--cw:25px;padding:5px 6px;gap:2px}}@media(max-width:360px){#tab-arena .lg-hh h2>small{display:block;margin:2px 0 0}}' +
    '#tab-arena #lg-rt>.lg-sec{margin-top:22px}#tab-arena .lg-2s #lg-rt>.lg-sec{margin-top:0}',
    '#tab-arena button.lg-rf{flex:none;display:grid;place-items:center;width:38px;height:38px;min-height:0;margin:0;padding:0;border:0;border-radius:50%;background:none;box-shadow:none;color:var(--muted);cursor:pointer;transition:background .15s,color .15s}#tab-arena .lg-rf:hover{color:var(--ink);background:color-mix(in srgb,var(--ink) 8%,transparent)}#tab-arena .lg-rf svg{width:19px;height:19px}#tab-arena .lg-rf.sp svg{animation:lgRf .7s linear infinite}@keyframes lgRf{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){#tab-arena .lg-rf.sp svg{animation:none;opacity:.5}}@media(max-width:360px){#tab-arena .lg-hs:has(.lg-rf){gap:4px}#tab-arena .lg-hs .lg-pgn button{width:32px}#tab-arena .lg-hs:has(.lg-rf) .lg-set{padding:0 11px}}' +
    '@media(max-width:760px){#tab-arena .lg-dv .r>.f{order:-1}#tab-arena .lg-dv .r>.m{order:1}#tab-arena .lg-dv .wl{grid-template-columns:auto;gap:5px;padding:0 24px}#tab-arena .lg-dv .wl img{height:13px}#tab-arena .lg-dv .wl b{width:30px;height:30px;font-size:12px}#tab-arena .lg-dv .wl img:last-child{order:-1}#tab-arena .lg-dv .wl img:first-child{order:1}#tab-arena .lg-dv .dsk.cur{display:flex;flex-direction:column}#tab-arena .lg-askr.f{order:-1}}' +
    '#lg-fx{position:fixed;inset:0;z-index:80;pointer-events:none;overflow:hidden}#lg-fx>:is(.ar-pk,.pk){position:absolute;margin:0;transform-origin:0 0;filter:drop-shadow(0 8px 12px rgba(0,0,0,.5))}#lg-res.fxin :is(.lg-cd,.lg-pp){animation:lg-in .36s .34s cubic-bezier(.22,1,.36,1) both}#lg-res.fxin .lg-cw:nth-child(2)>.lg-cd{animation-delay:.41s}#lg-res.fxin .lg-cw:nth-child(3)>.lg-cd{animation-delay:.48s}#tab-arena .lg-bk{border-radius:8px;animation:lg-bk 1.2s ease-out}@keyframes lg-bk{0%,35%{box-shadow:0 0 0 3px var(--accent)}to{box-shadow:0 0 0 3px transparent}}@media(prefers-reduced-motion:reduce){#tab-arena .lg-dv .fx *,#tab-arena .lg-dv .fx>.bx,#lg-res.fxin *,#tab-arena .lg-bk{animation:none!important}}',
    '#lg-sn{position:fixed;left:50%;bottom:0;z-index:59;box-sizing:border-box;min-height:50px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;padding:8px 10px 8px 20px;border-radius:16px 16px 0 0;background:color-mix(in srgb,var(--ink) 92%,transparent);color:var(--card);font-size:14.5px;font-weight:600;white-space:nowrap;box-shadow:0 10px 30px rgba(0,0,0,.4);animation:lg-in .34s cubic-bezier(.22,1,.36,1)}#lg-sn[hidden]{display:none}body:not(:has(#tab-arena.on)) #lg-sn{display:none}body.lgsn #lg-tr:not(.off){translate:0 -46px}#lg-sn button{min-height:32px;padding:4px 14px;border:0;border-radius:99px;background:var(--card);box-shadow:none;color:var(--accent);font:inherit;font-weight:700;cursor:pointer}@media(max-width:760px){#lg-sn{bottom:calc(56px + env(safe-area-inset-bottom))}}@keyframes lg-in{from{opacity:0;translate:0 18px}}#lg-tr{transition:translate .34s cubic-bezier(.22,1,.36,1),opacity .24s;animation:lg-in .34s cubic-bezier(.22,1,.36,1);-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);background:color-mix(in srgb,var(--card) 84%,transparent)!important}#lg-tr.off{translate:0 calc(100% + 90px);opacity:0;pointer-events:none}@media(prefers-reduced-motion:reduce){#lg-tr,#lg-sn,#tab-arena .dg-ok{animation:none;transition:none}}',
    '#tab-arena .lg-pp{align-content:start}#tab-arena .lg-pp .lg-1l{text-align:center;font-size:12.5px}#tab-arena .lg-1l{quotes:none;font-size:13px;line-height:1.4;color:var(--muted);word-break:keep-all;text-wrap:balance}#tab-arena .lg-cd>.lg-1l{grid-column:1/-1;text-align:center}#tab-arena .lg-nk{flex:1 1 100%;width:0;min-width:100%;min-height:30px;display:flex;align-items:center;justify-content:center;gap:4px;margin:2px 0 0;padding:4px;border:0;background:none;box-shadow:none;color:var(--muted)}#tab-arena .lg-nk .lg-tgs{justify-content:center}#tab-arena .vf{display:grid;gap:8px;margin:0;padding:0;list-style:none}#tab-arena .vf li{display:grid;grid-template-columns:52px 1fr auto;align-items:center;gap:10px;min-height:44px;padding:8px 12px;border:1px solid var(--line);border-left:3px solid #4c9dff;border-radius:10px;font-size:14.5px;line-height:1.5;word-break:keep-all;box-sizing:border-box}#tab-arena .vf li:not(.a){border-left-color:var(--line)}#tab-arena .vf li.b{border-left-color:#ff6b5e}#tab-arena .lg-tg[data-tm]{position:relative;cursor:help;touch-action:manipulation}#tab-arena .lg-tg[data-tm]::after{content:"";position:absolute;inset:-5px -2px}#lg-tm{position:fixed;z-index:200;box-sizing:border-box;width:max-content;max-width:min(300px,calc(100vw - 16px));padding:10px 12px;border-radius:10px;background:#0d1117;color:#fff;font-size:13.5px;line-height:1.5;word-break:keep-all;box-shadow:0 4px 18px #000a,0 0 0 1px #ffffff26}#lg-tm[hidden]{display:none}#tab-arena [data-nk]{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}#tab-arena .lg-cd>.lg-tgs{grid-column:1/-1;justify-content:center}#tab-arena .lg-pp .lg-tgs{justify-content:center}#tab-arena .lg-pst{display:flex;align-items:baseline;justify-content:center;gap:7px;white-space:nowrap;font-size:14px;font-weight:600;color:color-mix(in srgb,var(--ink) 78%,transparent);font-variant-numeric:tabular-nums}#tab-arena .lg-pst b{font-size:21px;font-weight:800;line-height:1.1;color:var(--ink)}#tab-arena .lg-pst b.g{color:var(--ok)}#tab-arena .lg-pst b.r{color:var(--bad)}#lg-tm p{margin:2px 0 0}#lg-tm .gw2{display:grid;gap:8px;margin-top:9px;min-width:216px}#lg-tm .gw2.two{grid-template-columns:1fr 1fr;width:340px;min-width:0;max-width:100%}#lg-tm:has(.two){max-width:min(366px,calc(100vw - 16px))}#lg-tm .gc{display:grid;align-content:start;gap:7px;min-width:0}#lg-tm .two .gc+.gc{padding-left:8px;border-left:1px solid #ffffff1f}#lg-tm .gh{display:flex;align-items:baseline;justify-content:space-between;gap:6px}#lg-tm .gh b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13.5px}#lg-tm .gh small{flex:none;margin:0;font-size:11.5px;font-weight:700}#lg-tm .gc .no{margin:14px 0;text-align:center;color:#aeb8c6}#lg-tm .gs{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:20px}#lg-tm .gs img{height:18px;width:auto}#lg-tm .gs em{margin-left:auto;padding:1px 7px;border-radius:99px;font-style:normal;font-size:12px;font-weight:800;white-space:nowrap;background:#8b5cf62e;color:#b99bff}#lg-tm .gs em.r{background:#4aa8ff2b;color:#7fc0ff}#lg-tm .gs em.f{background:#ffa31a2e;color:#ffb84d}#lg-tm .gp{display:flex;align-items:center;gap:7px}#lg-tm .gp i{padding:1px 7px;border-radius:99px;background:#ffa31a2e;color:#ffb84d;font-style:normal;font-size:11.5px;font-weight:800}#lg-tm .gp b{font-size:17px;font-variant-numeric:tabular-nums}#lg-tm .go{display:grid;grid-template-columns:1fr 1fr;gap:4px}#lg-tm .go span{display:grid;justify-items:center;padding:3px 2px;border-radius:8px;background:#ffffff12;line-height:1.2}#lg-tm .go em{font-style:normal;font-size:11px;color:#aeb8c6}#lg-tm .go b{font-size:14px;font-variant-numeric:tabular-nums}#lg-tm .go .t4{background:#e0a1002e}#lg-tm .go .t4 b{color:#ffc93c}#lg-tm .go .t3 b{color:#b99bff}#lg-tm .go .t2 b{color:#6fb1ff}#lg-tm .ge{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}#lg-tm .ge i{padding:1px 0;border-radius:99px;border:1px solid #ef444473;background:#ef44442e;color:#ff7b80;text-align:center;font-style:normal;font-size:12px;font-weight:800;line-height:1.45}#lg-tm .ge i.z{border-color:#ffffff26;background:#ffffff0f;color:#8f9aab}#lg-tm .gk{display:flex;align-items:center;justify-content:space-between;gap:6px}#lg-tm .rs{display:flex;gap:4px}#lg-tm .rs i{display:grid;place-items:center;width:27px;height:27px;border-radius:50%;background:radial-gradient(closest-side,#0d1117 76%,transparent 78%),conic-gradient(var(--k,#6fb1ff) var(--v),#ffffff24 0);font-style:normal}#lg-tm .rs i.m{--k:#ffc93c}#lg-tm .rs b{font-size:11.5px;font-variant-numeric:tabular-nums}#lg-tm .rs .m b{color:#ffc93c}#lg-tm .cb{display:flex;align-items:center;gap:4px;min-width:0}#lg-tm .cb img{flex:none;width:32px;height:32px}#lg-tm .cb>span{display:grid;line-height:1.15}#lg-tm .cb em{font-style:normal;font-size:10.5px;color:#aeb8c6;white-space:nowrap}#lg-tm .cb b{font-size:13px}#lg-tm .gb{height:6px;margin-top:9px;border-radius:99px;background:#ff6b5e;overflow:hidden}#lg-tm .gb i{display:block;height:100%;background:#4c9dff;box-shadow:2px 0 0 #0d1117}#lg-tm small{display:block;margin-top:6px;color:#aeb8c6;font-size:12px}#tab-arena .lg-wp{display:inline-flex;align-items:baseline;gap:5px;white-space:nowrap;color:var(--muted)}#tab-arena .lg-wp small{font-size:12px}#tab-arena .lg-wp b{font-size:21px;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums;color:var(--ink)}#tab-arena .lg-wp.g b{color:var(--ok)}#tab-arena .lg-wp.r b{color:var(--bad)}#tab-arena .lg-in.wp{gap:5px}#tab-arena .lg-in.wp .lg-wp{flex-direction:column;align-items:center;gap:1px}#tab-arena .lg-in.wp .lg-ev:is(.e0,.e1) b{font-size:13px;color:var(--ink)}#tab-arena .lg-in.wp .lg-ev{font-size:12.5px}#tab-arena .lg-pp .lg-wp{justify-content:center}#tab-arena .lg-tg.ty{padding:0 8px;color:var(--ink);background:color-mix(in srgb,var(--ink) 12%,transparent)}#tab-arena .lg-ty{margin:0 0 10px;font-size:14.5px;text-align:center;word-break:keep-all}#tab-arena .lg-ty b{color:var(--ok)}#tab-arena .lg-slt{margin:0;font-size:13px;line-height:1.45;text-align:center;word-break:keep-all;text-wrap:balance;color:#e0a21b}#tab-arena .lg-slt b.a{color:#4c9dff}#tab-arena .lg-slt b.b{color:#ff6b5e}#tab-arena .lg-cd>.lg-slt{grid-column:1/-1}#tab-arena .lg-vp+.lg-slt{margin-top:10px}#tab-arena .lg-do{display:grid;gap:6px;margin:0;padding:0;list-style:none;font-size:13.5px;line-height:1.5;word-break:keep-all}#tab-arena .lg-do li{position:relative;padding-left:22px}#tab-arena .lg-do li::before{position:absolute;left:3px;font-weight:800}#tab-arena .lg-do .g::before{content:"✓";color:var(--ok)}#tab-arena .lg-do .r::before{content:"✕";color:var(--bad)}#tab-arena .vf li>b{font-variant-numeric:tabular-nums}#tab-arena .vf b.a{color:#4c9dff}#tab-arena .vf b.b{color:#ff6b5e}#tab-arena .vf .g{display:flex;align-items:center;gap:4px}#tab-arena .vf .ar-pk.mn{--cw:32px}#tab-arena .vf .ar-pk.mn .pk-nm{display:none!important}#tab-arena .vf .g .lg-tg{padding:5px}@media(max-width:600px){#tab-arena .vf li{grid-template-columns:42px 1fr auto;gap:8px;padding:8px 10px;font-size:14px}#tab-arena .vf .g{display:grid;grid-template-columns:auto auto;gap:4px}#tab-arena .vf .g .lg-tg{padding:4px}#tab-arena .vf .ar-pk.mn{--cw:27px}}',
    '#tab-arena .an-rg{display:block;width:fit-content;margin:4px auto 0;font-size:13px;color:var(--muted)}#tab-arena .an-rg.on{color:var(--ok);font-weight:700}#tab-arena .lg-hh:has(>.an-tg){justify-content:flex-start;gap:4px}#tab-arena .an-tg{display:grid;place-items:center;width:40px;height:40px;min-height:0;padding:0;border:0;border-radius:50%;background:none;box-shadow:none;color:var(--muted)}#tab-arena .an-tg:hover{color:var(--ink)}#tab-arena .an-tg svg{transition:transform .15s}#tab-arena .an-tg[aria-expanded=true]{color:var(--accent-text)}#tab-arena .an-tg[aria-expanded=true] svg{transform:rotate(180deg)}#tab-arena .an-log{columns:2 300px;column-gap:28px;margin:0 0 10px;padding:12px 16px;border:1px solid var(--line);border-radius:12px;list-style:none}#tab-arena .an-log li{display:flex;align-items:center;gap:6px;padding:4px 0;break-inside:avoid;font-size:14px}#tab-arena .an-log li>b{flex:none;width:46px;font-variant-numeric:tabular-nums}#tab-arena .an-log small{margin-left:auto;white-space:nowrap;color:var(--muted);font-size:13px}#tab-arena .an-log .ar-pk.mn{--cw:26px;flex:none}#tab-arena .an-log .ar-pk.mn .pk-nm{display:none!important}',
    '@media(max-width:600px){#tab-arena .an-dk{grid-template-columns:auto 1fr;gap:8px;padding:10px}#tab-arena .an-hd{display:flex;align-items:baseline;gap:6px}#tab-arena .an-fb{display:flex;justify-content:flex-end;align-items:baseline;gap:6px}#tab-arena .an-fb b{font-size:16px}#tab-arena .an-fb .ch{display:none}#tab-arena .an-ns{grid-row:2;grid-column:1/-1;gap:6px;--cw:min(56px,calc((100vw - 86px)/5))}#tab-arena .an-why{font-size:15.5px}#tab-arena .an-key li{grid-template-columns:22px 48px 1fr;align-items:baseline}#tab-arena .an-mo{grid-column:3;justify-content:flex-start}#tab-arena .an-mo .ar-pk.mn{--cw:27px}}',
  ].join('');
  const A = window.DORO_ARENA_DATA, byId = {};
  /* 애장품이 있는 니케는 항상 애장품 버전 한 명으로 봄: 이름의 ' +'를 떼고, 애장품 없는 버전의 id도 같은 니케로 읽음 */
  const ALL = (() => { const N = A.nikke.nikkes, T = {}; N.forEach((n) => { if (n.tr && n.bl) T[n.bl] = n; }); N.forEach((n) => { n.ko = n.ko.replace(/ \+$/, ''); if (n.en) n.en = n.en.replace(/ \+$/, ''); byId[n.id] = T[n.bl] || n; }); return N.filter((n) => byId[n.id] === n); })();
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
        const sub = (x.n.split(' : ')[1] || '').replace(/\s+/g, ''); if (sub && !hasOwn(AL, sub)) { AL0[sub] = n.ko; alSig = null; }
      }
      byId[id] = n; nkPic[n.id] = String(x.code); add = 1;
    });
    if (add) { NIDX = null; INI = {}; canonC.clear(); dexMap = null; alSig = null; }
  }
  /* PvP 티어는 사이트(관리 탭) 값이 기준. 거기 없는 니케만 아레나 자료의 값. 작을수록 높음 */
  let tierC = { sig: '', P: {}, m: new Map() };
  const TN = { '시키나미 아스카 랑그레이': '아스카', '시키나미 아스카 랑그레이 : WILLE': '아스카 : WILLE', '아야나미 레이': '레이', '아야나미 레이 (가칭)': '레이 (가칭)', '마키나미 마리 일러스트리어스': '마리', '카츠라기 미사토': '미사토', '에이다 웡': '에이다', '질 발렌타인': '질', '클레어 레드필드': '클레어', '니시키기 치사토': '치사토', '이노우에 타키나': '타키나', '퀸 (니지마 마코토)': '퀸(마코토)', '아마기 유키코': '유키코' };
  function rkOf(n) {
    if (!n) return 9; let v = tierC.m.get(n.id); if (v !== undefined) return v; const P = tierC.P, t = hasOwn(P, n.ko) ? P[n.ko] : P[TN[n.ko]], i = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D', 'E', 'F'].indexOf(t);
    v = i >= 0 ? i : n.rank === 'UNBALANCED' ? 0 : n.rank === 'N/A' || RANKS[n.rank] == null ? 9 : RANKS[n.rank] - 0.5; tierC.m.set(n.id, v); return v;
  }
  function tierSync() { let P = {}; try { P = window.doroCfg.get().tiers.pvp || {}; } catch (e) { /* 설정 준비 전 */ } const sig = JSON.stringify(P); if (sig === tierC.sig) return false; tierC = { sig, P, m: new Map() }; INI = {}; return true; }
  /* 관리 탭에서 고친 니케·줄임말·티어를 반영 */
  function cfgSync() { nkAdd(); const t = tierSync(), r = alApply() || t; if (r) kwC.clear(); return r; } /* 검색어를 읽어 둔 것(kwC)도 새로 */
  window.addEventListener('dorocfg', () => { if (cfgSync() && built) renderLog(); });

  const FOK = 'dorosync-arena-foe-v1', foV = [0, 0], st = {};
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); ['lqs', 'lqxs', 'vs', 'ex', 'exn', 'exh', 'ltab', 'hv', 'tg', 'dv', 'md', 'fo', 'fl', 'fn'].forEach((k) => { if (o[k] != null) st[k] = o[k]; }); { const f = JSON.parse(localStorage.getItem(FOK) || 'null'); if (f) { st.fl = f.fl; st.fo = f.fo || undefined; st.fa = +f.fa || 0; st.fz = +f.fz || 0; } } if (!Array.isArray(st.fl)) st.fl = st.fo ? [st.fo] : []; if (st.fo) st.fo = st.fl.find((x) => x.id === st.fo.id && x.area === st.fo.area); if (st.md === undefined) st.md = localStorage.getItem(KEY) ? 1 : 0; /* 쓰던 사람은 악귀 모드, 처음 온 사람은 초보 모드(0으로 적어 두어 다음에 와도 그대로) */ } catch (e) { /* 저장 없음 */ } /* 예전 카운터 화면이 남긴 값은 버림 */
  { const fx = (t) => (byId[t] || (/^\d+$/.test(t || '') ? (byCode[t] || [])[0] || { id: null } : { id: t })).id; /* 애장품 없는 버전 → 애장품 버전, 니슬렁 번호로 잘못 저장된 칸도 바로잡음 */ if (Array.isArray(st.lqs)) st.lqs = st.lqs.map((d) => (Array.isArray(d) ? d.map(fx).map((t, i, L) => (t && L.indexOf(t) < i ? null : t)) : d)); ['ex', 'exn'].forEach((k) => { if (Array.isArray(st[k])) st[k] = [...new Set(st[k].map(fx))].filter(Boolean); }); }
  /* 저장한 상대(st.fl, st.fo)는 20명이면 0.4MB라 글자를 칠 때마다 다시 쓰지 않게 따로 두고, 바뀌었을 때만 저장 */
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign({}, st, { fl: undefined, fo: undefined, fa: undefined, fz: undefined }))); if (foV[0] !== st.fl || foV[1] !== st.fo || (foV[2] || 0) !== (st.fa || 0) || (foV[3] || 0) !== (st.fz || 0)) { localStorage.setItem(FOK, JSON.stringify({ fl: st.fl, fo: st.fo && { id: st.fo.id, area: st.fo.area }, fa: st.fa || 0, fz: st.fz || 0 })); foV[0] = st.fl; foV[1] = st.fo; foV[2] = st.fa; foV[3] = st.fz; } } catch (e) { /* 저장 불가 */ } };
  window.addEventListener('storage', (e) => { if (e.key !== FOK || !e.newValue) return; try { const f = JSON.parse(e.newValue), g = st.fo; st.fl = f.fl || []; st.fo = f.fo ? st.fl.find((x) => x.id === f.fo.id && x.area === f.fo.area) : undefined; st.fa = +f.fa || 0; st.fz = +f.fz || 0; foV[0] = st.fl; foV[1] = st.fo; foV[2] = st.fa; foV[3] = st.fz; if (built && (g || {}).t !== (st.fo || {}).t) renderLog(); } catch (x) { /* 무시 */ } }); /* 다른 탭에서 바꾼 상대 */

  const img = (n) => { const c = n && (n.bl || nkPic[n.id]); return c ? (window.doroBLImg ? window.doroBLImg(c) : 'portraits/' + c + '.webp') : ''; };
  const get = (id) => (id ? E.get(id) : null);
  const teamOf = (ids) => ids.map(get);
  const $ = (q) => document.querySelector('#tab-arena ' + q);
  /* 슬롯 묶음: 'opp' · 'mine' · 스페셜 아레나 'sa0o'(1라운드 상대) · 'sa0m'(1라운드 내 덱) … */
  const arrOf = (side) => (side[0] === 'b' ? blArr(side) : side[0] === 'q' ? st.lqs[+side[1]] : side[0] === 'n' ? AN.L[AN.i].ids[+side[1]] : side[0] === 'm' || side[0] === 'f' ? dvS()[side[0]][dvS().n][+side[1]] : st.ex);
  const dvSd = (s) => /^[mf]\d$/.test(s); /* 방어 탭의 칸: m = 내 방덱, f = 상대 덱(못 뚫은 덱도) */
  const reSide = (side) => { if (dvSd(side)) { dvGo(); return; } if (LSIDE[side] || side[0] === 'b' || side[0] === 'q' || side[0] === 'n') { renderLog(); } };

  /* ---------- 화면 ---------- */
  let built = false;
  function show() {
    const root = document.getElementById('tab-arena'); if (!root) return;
    if (!document.getElementById('ar-css')) { const s = document.createElement('style'); s.id = 'ar-css'; s.textContent = CSS + BLINK + '#tab-arena #lg-st{padding:3px 8px;border-radius:8px}'; document.head.appendChild(s); }
    if (!built) { built = true; root.innerHTML = '<div class="ar"><div id="ar-vl"></div></div>'; root.addEventListener('click', onClick); dgBind(root); }
    const shr = window.doroShare || /[?&]deck=/.test(location.search); cfgSync(); deckLink(); renderLog(); sharedLoad(); logShared(); shOpen(); if (!shr) setTimeout(introTry, 700); /* 탭을 열 때마다(5분에 한 번까지) 서버 기록을 다시 받음 */
  }
  /* ?deck=니케.니케…_니케… : 공유받은 검색 결과를 바로 엶 */
  function deckLink() {
    const m = /[?&]deck=([^&#]+)/.exec(location.search); if (!m) return; let v = ''; try { v = decodeURIComponent(m[1]); } catch (e) { /* 잘못된 주소 */ }
    try { history.replaceState(history.state, '', location.pathname + '#arena'); } catch (e) { /* 주소만 못 바꿈 */ }
    const D = v.split('_').slice(0, 5).map((d) => [...new Set(d.split('.').map((x) => (E.get(x) || {}).id).filter(Boolean))].slice(0, 5)).filter((d) => d.length); if (D.length) { st.ltab = 's'; setDecks(D); }
  }
  function slotHtml(side, n, i) {
    if (!n) return '<span class="lg-sl"><button type="button" class="ar-s e" data-slot="' + side + i + '" aria-label="니케 고르기"></button></span>';
    const raw = pkRaw(n, n.ko), x = '<button type="button" class="x" data-x="' + side + i + '" aria-label="비우기">×</button>';
    return '<span class="lg-sl">' + (raw ? '<div class="ar-s pks" role="button" tabindex="0" data-slot="' + side + i + '" data-nk="' + esc(n.id) + '" title="" aria-label="' + esc(n.ko) + '">' + cardIn(raw, n.id) + x + '</div>'
      : '<div class="ar-s" role="button" tabindex="0" data-slot="' + side + i + '" style="--ec:' + (ELC[n.e] || '#888') + '" data-nk="' + esc(n.id) + '" title="" aria-label="' + esc(n.ko) + '">' + (img(n) ? '<img alt="" loading="lazy" src="' + esc(img(n)) + '" onerror="this.remove()">' : '') + '<i class="ar-el"></i><span class="pk-bt">' + nmIn(n.id) + '</span>' + x + '</div>')
      + '</span>';
  }
  /* ---------- 클릭 ---------- */
  function onClick(e) {
    const t = e.target;
    if (logClick(t)) return;
    const x = t.closest('[data-x]'); if (x) { const s = x.dataset.x; arrOf(s.slice(0, -1))[+s.slice(-1)] = null; save(); reSide(s.slice(0, -1)); return; }
    const sl = t.closest('[data-slot]'); if (sl && sl.dataset.slot) { const s = sl.dataset.slot; openPick(s.slice(0, -1), +s.slice(-1)); return; }
    const wt = t.closest('[data-watch]'); if (wt) { if (wt.dataset.watch === 'now') watchNow(); else if (WATCH.on || WATCH.stream) watchStop(); else watchStart(); }
  }

  /* ---------- 니케 고르기 ---------- */
  let pk = { side: 'lw', i: 0, ph: 'all' };
  const pkFoc = () => { const e = document.querySelector(pk.side === 'ex' ? '#tab-arena [data-mo]' : '#tab-arena [data-slot="' + pk.side + pk.i + '"]'); if (e) e.focus({ preventScroll: true }); }; /* 창을 닫은 뒤 초점을 누른 칸으로 */
  let pkSd = 0; const pkShut = () => { document.getElementById('ar-pick').hidden = true; pkFoc(); };
  function pickBox() {
    let m = document.getElementById('ar-pick'); if (m) return m;
    m = document.createElement('div'); m.id = 'ar-pick'; m.hidden = true;
    m.innerHTML = '<div class="ar-box" role="dialog" aria-modal="true" aria-labelledby="ar-pt"><div class="ar-row ar-sp"><h2 class="inline" id="ar-pt">니케 선택</h2><span id="ar-ps"></span><button class="ghost sm" type="button" id="ar-pxc" data-xc hidden>모두 해제</button><button class="ghost sm" type="button" data-close>닫기</button></div>'
      + '<div id="ar-pgd"><p>연동하면 안 키운 니케를<br>자동으로 골라 드립니다</p><div><button type="button" class="primary" data-exlink>연동하기</button><button type="button" class="ghost" data-exself>직접 고르기</button></div></div>'
      + '<div class="ar-pf" style="display:grid;gap:8px"><div class="ar-seg" id="ar-pxt" hidden><button type="button" data-xt="a">미리 고른 니케</button><button type="button" data-xt="n">없는 니케</button><button type="button" data-xt="">모든 니케</button></div><input class="ar-in" id="ar-pq" type="search" placeholder="니케 검색 (초성 가능)" aria-label="니케 검색"><div class="ar-seg" id="ar-pph"></div></div><div class="ar-pg" id="ar-pg"></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', (e) => {
      if (e.target === m || e.target.closest('[data-close]')) { pkShut(); return; }
      if (e.target.closest('[data-exlink]')) { m.hidden = true; exWait = true; if (window.doroBLOpen) window.doroBLOpen(); return; }
      if (e.target.closest('[data-exself]')) { st.exh = 1; save(); m.classList.remove('gd'); exTitle(); return; }
      if (e.target.closest('[data-xc]')) { /* 모두 해제: 직접 고른 것과 미리 고른 것을 모두 뺌. 창을 닫거나 다시 고르기 전에는 되돌릴 수 있음 */
        if (pk.un) { st.ex = pk.un[0]; st.exn = pk.un[1]; pk.un = null; } else { pk.un = [st.ex, st.exn]; st.ex = []; st.exn = ALL.filter((x) => exAuto().has(canon(x.id))).map((x) => x.id); } save(); exTitle(); const g = m.querySelector('#ar-pg'), y = g.scrollTop; drawPick(); g.scrollTop = y; renderLog(); return;
      }
      const xt = e.target.closest('[data-xt]'); if (xt) { pk.xt = xt.dataset.xt; m.querySelector('#ar-pq').value = ''; pk.ph = 'all'; drawPick(); m.querySelector('#ar-pg').scrollTop = 0; return; }
      const ps = e.target.closest('[data-ps]'); if (ps) { openPick(pk.side, +ps.dataset.ps); return; }
      const p = e.target.closest('[data-ph]'); if (p) { pk.ph = p.dataset.ph; drawPick(); return; }
      if (e.target.closest('[data-pf]')) { pkFill(); return; }
      const c = e.target.closest('.ar-pc'); if (!c) return; /* 안쪽 니슬렁 카드에도 data-id(니슬렁 번호)가 있어 바깥 버튼으로 찾음 */
      if (pk.side === 'ex') { if (c.classList.contains('nh')) return; pk.un = null; const id = c.dataset.id, k = canon(id), on = !exSet().has(k); ['ex', 'exn'].forEach((n) => { st[n] = st[n].filter((x) => canon(x) !== k); }); if (on !== exAuto().has(k)) (on ? st.ex : st.exn).push(id); c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); exTitle(); save(); renderLog(); return; }
      const fly = fxGet(c), side = pk.side, at = pk.i, arr = arrOf(pk.side), was = arr.every && arr.every(Boolean), d = arr.indexOf(c.dataset.id); if (d >= 0) arr[d] = null;
      if (pk.side[0] === 'q' && !st.vs) st.lqs.forEach((a) => a.forEach((x, i) => { if (x && canon(x) === canon(c.dataset.id)) a[i] = null; })); /* 다른 덱에 있던 니케는 옮겨 옴 */
      if (dvSd(pk.side)) dvS()[pk.side[0]][dvS().n].forEach((a) => a.forEach((x, i) => { if (x && canon(x) === canon(c.dataset.id)) a[i] = null; }));
      arr[pk.i] = c.dataset.id; pkDone(side, was); save(); const nx = LSIDE[side] || side[0] === 'b' || side[0] === 'q' || dvSd(side) ? arr.indexOf(null) : -1; if (nx < 0) m.hidden = true; if (pk.side[0] === 'q') { saLearn(+pk.side[1], pk.i, c.dataset.id); logQueryTouched(); } if (pk.side[0] === 'b') blPicked(pk.side, pk.i); if (pk.side[0] === 'n') anPicked(+pk.side[1], pk.i); reSide(pk.side);
      if (nx >= 0) openPick(side, nx); /* 다음 빈칸으로 바로 */ if (nx < 0) pkFoc(); fxFly(fly, nx >= 0 ? '#ar-ps [data-ps="' + at + '"]' : '#tab-arena [data-slot="' + side + at + '"]');
    });
    m.querySelector('#ar-pq').addEventListener('input', drawPick); m.querySelector('#ar-pq').addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); const c = e.target.value.trim() && m.querySelector('#ar-pg [data-pf],#ar-pg .ar-pc'); if (c) c.click(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) pkShut(); });
    return m;
  }
  /* 안 키운 니케: 연동 전에는 처음 한 번 연동 안내, 연동했으면 '미리 고른 니케'부터 보여 줌 */
  let exWait = false; window.addEventListener('dorobl', () => { if (built) renderLog(); const t = document.getElementById('tab-arena'); if (exWait && t && t.offsetParent) setTimeout(() => openPick('ex', 0), 1300); exWait = false; });
  function openPick(side, i) { pk.side = side; pk.i = i; const m = pickBox(); if (!pkSd) { pkSd = 1; sheetDrag(m, pkShut); } m.querySelector('#ar-pt').textContent = side[0] === 'q' ? (st.vs ? VSN[+side[1]] + ' 덱' : '상대 덱 ' + (+side[1] + 1)) + ' P' + (i + 1) : side[0] === 'b' ? '전투 기록 ' + (side.slice(-1) === 'L' ? '왼쪽' : '오른쪽') + ' P' + (i + 1) : side === 'ex' ? LSIDE.ex : dvSd(side) ? (side[0] === 'm' ? '내 방덱 ' : '상대 덱 ') + (+side[1] + 1) + ' P' + (i + 1) : side[0] === 'n' ? '니케 바꾸기' : (LSIDE[side] || '') + ' P' + (i + 1); m.querySelector('#ar-pq').value = ''; m.classList.toggle('ex', side === 'ex'); m.querySelector('#ar-pq').placeholder = side === 'ex' || side[0] === 'n' ? '니케 검색 (초성 가능)' : '니케 또는 덱 (예: 자블마비홍)'; pk.top = side === 'ex' ? (exAuto().size ? new Set() : new Set(exSet())) : null; /* 미리 고른 니케가 있으면 많으므로 티어 순 그대로 */ pk.un = null; pk.xt = pk.top && exAuto().size ? 'a' : ''; if (pk.top) pk.ph = 'all'; m.querySelector('#ar-pxt').hidden = !pk.top || !owned(); m.querySelector('#ar-pxt [data-xt=a]').hidden = !exAuto().size; m.querySelector('#ar-pxc').hidden = true; const gd = !!pk.top && !owned() && !st.exh; m.classList.toggle('gd', gd); if (pk.top) exTitle(); m.hidden = false; drawPick(); m.querySelector('#ar-pg').scrollTop = 0; if (gd) m.querySelector('[data-exlink]').focus(); else if (!pk.top || !PHONE) m.querySelector('#ar-pq').focus(); }
  const exTitle = () => { const m = pickBox(), n = ALL.filter((x) => exSet().has(canon(x.id)) && !noOwn(x.id)).length, b = m.querySelector('#ar-pxc'); m.querySelector('#ar-pt').textContent = LSIDE.ex + (n ? ' ' + n + '명' : ''); b.hidden = m.classList.contains('gd') || !(n || pk.un); b.textContent = pk.un ? '되돌리기' : '모두 해제'; };
  /* 니케 한 명 찾기: 이름·별명·낱말 앞글자(레드 후드 = 레후)·영어 이름, 그리고 그 초성(ㄹㅎ). 섞어 써도 됨(노ㅇ).
     한글 자판이 한 글자로 붙인 초성(ㅀ = ㄹㅎ)은 풀어서 찾고, 그래도 없으면 겹자음(ㄲ = ㄱㄱ)과 받침(농 = 노ㅇ, 치는 도중)도 풀어 봄 */
  const JS2 = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' }, JD2 = { ㄲ: 'ㄱㄱ', ㄸ: 'ㄷㄷ', ㅃ: 'ㅂㅂ', ㅆ: 'ㅅㅅ', ㅉ: 'ㅈㅈ' }, JONG = 'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
  const nkN = (v) => String(v || '').replace(/[^\p{L}\p{N}]|[ㅏ-ㅣ]/gu, '').toLowerCase(), jSpl = (s) => s.replace(/[ㄳㄵㄶㄺ-ㅀㅄ]/g, (c) => JS2[c]);
  const nkQ = (v) => { const a = jSpl(nkN(v)); if (!a) return []; const o = [a, a.replace(/[ㄲㄸㅃㅆㅉ]/g, (c) => JD2[c])], c = a.charCodeAt(a.length - 1) - 0xac00, k = c >= 0 && c < 11172 ? c % 28 : 0; if (k) { const J = jSpl(JONG[k - 1]); o.push(a.slice(0, -1) + String.fromCharCode(0xac00 + c - k) + J); } return [...new Set(o)]; };
  /* 글 s 에서 q 가 나오는 자리(없으면 -1). q 의 초성은 그 초성으로 시작하는 글자와 맞음 */
  const nkPos = (s, q) => { if (!/[ㄱ-ㅎ]/.test(q)) return s.indexOf(q); const h = cho(s); for (let i = 0; i + q.length <= s.length; i++) { let k = 0; while (k < q.length && (s[i + k] === q[k] || h[i + k] === q[k])) k++; if (k === q.length) return i; } return -1; };
  /* 얼마나 잘 맞는지: 3 이름·별명 전체 · 2 이름 앞부분(낱말 앞글자 전체) · 1 별명 앞부분 · 0 중간 · -1 아님 */
  const nkSt = (n, q) => {
    const nm = nkN(n.ko), W = n.ko.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean), K = (NICKS[n.id] || []).concat(nkN(nameOf(n.id))), a = W.length > 1 ? W.map((w) => w[0]).join('') : ''; let b = -1; const up = (v) => { if (v > b) b = v; };
    const i = nkPos(nm, q); if (i >= 0) up(i ? 0 : nm.length === q.length ? 3 : 2); K.forEach((k) => { const j = nkPos(k, q); if (j >= 0) up(j ? 0 : k.length === q.length ? 3 : 1); }); if (a && nkPos(a, q) === 0) up(a.length === q.length ? 2 : 0);
    if (b < 0 && (nkN(n.en).includes(q) || (n.s || []).some((s) => nkN(s).includes(q)))) b = 0; return b;
  };
  /* 찾은 니케(잘 맞는 순, 같으면 tie 순). 찾을 글이 없으면 null */
  const nkFind = (L, v, tie) => { const Q = nkQ(v); if (!Q.length) return null; for (const q of Q) { const o = L.map((n) => [n, nkSt(n, q)]).filter((x) => x[1] >= 0); if (o.length) return o.sort((a, b) => b[1] - a[1] || (tie ? tie(a[0], b[0]) : 0) || rkOf(a[0]) - rkOf(b[0]) || a[0].ko.localeCompare(b[0].ko, 'ko')).map((x) => x[0]); } return []; };
  /* 빈칸에 넣을 니케 추천: 지금 있는 니케가 많이 겹치는 덱일수록 크게(한 명에 30배) 치고, 그 덱에 있는 다른 니케에 점수를 더함.
     시험(2026-12-30, 자료에서 뺀 덱에서 한 명을 가림): 앞의 여섯 명 안에 실제 니케가 있는 비율이 84~89%, 자료에 없던 새 덱은 약 70%. 내 방덱은 승률도 조금 반영함.
     같은 사람의 다른 덱에 있는 니케는 뺌. 내 방덱은 안 키운 니케와 미보유도 뺌. */
  function fillRec(side, i) {
    const g = side[0], me = +side[1]; if (!/^[qmf]\d$/.test(side)) return []; const D = arrOf(side) || [], K = D.filter((x, j) => x && x[0] !== '?' && j !== i).map(canon), cur = D[i] ? canon(D[i]) : '', ban = new Set(K.concat(cur)), m = new Map();
    if (g !== 'q' || !st.vs) (g === 'q' ? st.lqs : dvS()[g][dvS().n]).forEach((a, k) => { if (k !== me) a.forEach((x) => { if (x) ban.add(canon(x)); }); });
    tierStats().dk.forEach((o) => { const s = o.k.split(','); let h = 0; K.forEach((k) => { if (s.indexOf(k) >= 0) h++; }); const w = Math.pow(o.n, 0.75) * Math.pow(30, h) * (g === 'm' ? Math.pow(2 * adj([o.w, o.n]), 2) : 1); s.forEach((x) => { if (!ban.has(x)) m.set(x, (m.get(x) || 0) + w); }); });
    if (i >= 0 && i < 5) m.forEach((v, x) => { const p = seatS(x)[i]; m.set(x, v * Math.sqrt((p.f * p.N + 1) / (p.N + 5))); }); /* 그 자리에 자주 서는 니케를 앞으로: 처음 보는 덱에서 앞의 여섯 명 안에 든 비율 67% → 70% */
    if (g === 'm') { const F = fadeS(); m.forEach((v, x) => { if (F.has(x)) m.set(x, v * 0.02); }); }
    const nk = tierStats().nk; return [...m].sort((a, b) => b[1] - a[1]).map(([c]) => nk.get(c) && E.get(nk.get(c).id)).filter((n) => n && (g !== 'm' || !lacks([n.id]).length));
  }
  /* 고르기 창에 여러 니케를 한 번에 씀: '자블마비홍', '자칼 블랑 마리안', 'ㅈㅋ ㅂㄹ', '앱솔' → 덱(니케 목록)들. 니케 한 명을 찾는 글이면 null */
  function pkMu(v) {
    const s = v.replace(/(^|\s)vs(?=\s|$)/gi, ' ').trim(); if (nkN(s).length < 2 || s.length > 120) return null;
    const sc = (L, q) => (L && L[0] ? Math.max(...nkQ(q).map((x) => nkSt(L[0], x))) : -1), W = s.split(/[\s,./·+&]+/).filter(Boolean), A = nkFind(ALL, s) || []; if (A.length && (W.length < 2 || sc(A, s) >= 1)) return null;
    const cut = (I) => { const u = [...new Map(I.map((x) => [canon(x), x])).values()], o = []; while (u.length) o.push(u.splice(0, 5)); return o; }; let D;
    if (W.length > 1 && W.some((w) => /^[ㄱ-ㅎ]+$/.test(w))) { const I = W.map((w) => { const L = nkFind(ALL, w); return sc(L, w) >= 1 ? L[0].id : null; }); if (I.some((x) => !x)) return null; D = cut(I); }
    else { const kr = kwRead(s); D = kr && kr.mode === 'kw' && !kr.ct && kr.I.every((x) => x.k === 'n') ? cut(kr.I.filter((x) => !x.like).map((x) => x.id)) : parseDecks(kr && kr.deck ? kr.deck : s); }
    D = D.map((d) => d.filter((x) => x && x[0] !== '?' && E.get(x))).filter((d) => d.length); return D.reduce((a, d) => a + d.length, 0) >= 2 ? D : null;
  }
  /* 다섯 명이면 덱 전체, 그보다 적으면 고른 칸부터 빈칸에. 빈칸이 모자라면 글에 없는 니케 자리에 */
  function pkPut(arr, D, at) {
    if (D.length > 4) return D.slice(0, 5); const K = D.map(canon), A = arr.map((x) => (x && K.indexOf(canon(x)) >= 0 ? null : x)), o = [at, ...[0, 1, 2, 3, 4].map((i) => (at + i) % 5).filter((i) => i !== at && !A[i]), ...[0, 1, 2, 3, 4].map((i) => (at + i) % 5).filter((i) => i !== at && A[i])]; D.forEach((x, i) => { A[o[i]] = x; }); return A;
  }
  const pkDone = (side, was) => { const g = side[0], i = +side[1]; if (/^[qmf]\d$/.test(side)) LTB.h = i; if (g === 'f' && !was) { const d = dvS(), n = d.n; if (dvFull(d.f[n][i]) && dvFull(d.m[n][i]) && !d.p[n].some(Boolean)) d.p[n][i] = 1; } }; /* 상대 덱을 다 넣으면 뚫린 것으로(글로 넣을 때와 같음) */
  function pkFill() {
    const m = pickBox(), D = pkMu(m.querySelector('#ar-pq').value), side = pk.side, g = side[0], k0 = +side[1]; if (!D) return; const S = fxGet([...m.querySelectorAll('#ar-pg .ar-pc')].slice(0, 15));
    D.forEach((ids, j) => {
      if (g === 'b' && j) return; const sd = g === 'b' ? side : g + (k0 + j); if (g === 'q') { if (k0 + j > (st.vs ? 1 : 4)) return; while (st.lqs.length <= k0 + j) { st.lqs.push(E5()); st.lqxs.push([]); } } else if (g !== 'b' && k0 + j >= dvS().n) return;
      const arr = arrOf(sd), was = arr.every(Boolean), old = arr.slice(), A = pkPut(arr, ids, j ? 0 : pk.i), K = new Set(ids.map(canon)); if (g !== 'b' && !(g === 'q' && st.vs)) (g === 'q' ? st.lqs : dvS()[g][dvS().n]).forEach((a) => { if (a !== arr) a.forEach((x, i) => { if (x && K.has(canon(x))) a[i] = null; }); });
      A.forEach((x, i) => { arr[i] = x || null; if (g === 'b' && x !== old[i]) blPicked(side, i); }); pkDone(sd, was);
    });
    if (g === 'q') logQueryTouched(); if (g !== 'b') LTB.h = k0; save(); const nx = arrOf(side).indexOf(null); if (nx < 0) m.hidden = true; reSide(side); if (nx >= 0) openPick(side, nx); else fxFly(S, '#tab-arena [data-slot^="' + side + '"]');
  }
  function drawPick() {
    const m = pickBox(), v = m.querySelector('#ar-pq').value, pa = LSIDE[pk.side] && pk.side !== 'ex' || pk.side[0] === 'b' || pk.side[0] === 'q' || dvSd(pk.side) ? arrOf(pk.side) || [] : [], MU = pa.length === 5 || pk.side === 'ex' ? pkMu(v) : null, PV = MU && pa.length === 5 ? pkPut(pa, MU[0], pk.i) : pa;
    m.querySelector('#ar-ps').innerHTML = PV.slice(0, 5).map((x, i) => '<button type="button" data-ps="' + i + '" class="' + (x ? '' : 'e') + (x && x !== pa[i] ? ' nw' : '') + (i === pk.i ? ' on' : '') + '" aria-label="P' + (i + 1) + '">' + (x ? pkCard(x) : '') + '</button>').join('');
    m.querySelector('#ar-pph').innerHTML = [['all', '전체'], ['1', 'Ⅰ'], ['2', 'Ⅱ'], ['3', 'Ⅲ']].map(([v, l]) => '<button type="button" data-ph="' + v + '" class="' + (pk.ph === v ? 'on' : '') + '">' + l + '</button>').join('');
    m.querySelectorAll('[data-xt]').forEach((b) => { b.classList.toggle('on', b.dataset.xt === pk.xt); b.setAttribute('aria-pressed', b.dataset.xt === pk.xt); });
    const all = ALL.filter((n) => (!pk.top || !pk.xt || (pk.xt === 'n' ? noOwn(n.id) : exAuto().has(canon(n.id)))) && (pk.ph === 'all' || n.b === +pk.ph || n.b === 0)), top = (a, b) => (pk.top ? pk.top.has(canon(b.id)) - pk.top.has(canon(a.id)) : 0);
    const MN = MU ? [].concat(...MU).map((x) => E.get(x)) : null, list = MN || nkFind(all, v, top) || all.sort((a, b) => top(a, b) || rkOf(a) - rkOf(b) || a.ko.localeCompare(b.ko, 'ko'));
    const nh = (n) => !!pk.top && noOwn(n.id), cell = (n) => nh(n) ? '<button type="button" class="ar-pc nh" aria-disabled="true" data-id="' + esc(n.id) + '" title="' + esc(n.ko) + ' · 없는 니케">' + pkCard(n.id) + '</button>' : '<button type="button" class="ar-pc' + (pk.top && exSet().has(canon(n.id)) ? ' on' : '') + '"' + (pk.top ? ' aria-pressed="' + exSet().has(canon(n.id)) + '"' : '') + ' data-id="' + esc(n.id) + '" title="' + esc(n.ko) + '">' + pkCard(n.id) + '</button>', PF = MN && pk.side !== 'ex' ? '<button type="button" class="primary" data-pf>' + MN.length + '명 넣기</button>' : '', R = v.trim() || pk.top ? [] : fillRec(pk.side, pk.i).filter((n) => pk.ph === 'all' || n.b === +pk.ph || n.b === 0).slice(0, PHONE ? 10 : 11);
    m.querySelector('#ar-pg').innerHTML = PF + (R.length ? '<h3>추천</h3>' + R.map(cell).join('') + '<h3>모든 니케</h3>' : '') + (() => { const N = pk.top && !pk.xt ? list.filter(nh) : []; return list.filter((n) => !N.includes(n)).map(cell).join('') + (N.length ? '<h3>없는 니케 ' + N.length + '명</h3>' + N.map(cell).join('') : '') || '<p class="muted">' + (pk.xt === 'n' && !v.trim() && pk.ph === 'all' ? '모든 니케를 가지고 있습니다.' : '찾는 니케가 없습니다.') + '</p>'; })();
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
  let portsX = []; /* 블라블라링크 번호가 없어 portraits/에 없는 니케(브래디 : 산타 슈톨렌 등). 전투 얼굴 비교에만 씀 */
  function loadPorts() {
    if (portsP) return portsP;
    const one = (c, u, x) => new Promise((res) => {
      const im = new Image(); if (x) im.crossOrigin = 'anonymous'; im.onload = () => { try { const cv = document.createElement('canvas'); cv.width = PW; cv.height = PHh; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, PW, PHh); g.drawImage(im, 0, 0, PW, PHh); res({ c, S: sat(g.getImageData(0, 0, PW, PHh).data) }); } catch (e) { res(null); } };
      im.onerror = () => res(null); im.src = u;
    });
    portsP = Promise.all([Promise.all(Object.keys(byCode).map((c) => one(c, 'portraits/' + c + '.webp'))), Promise.all(ALL.filter((n) => !n.bl && img(n)).map((n) => one('id:' + n.id, img(n), 1)))]).then(([L, X]) => { portsX = X.filter(Boolean); return (ports = L.filter(Boolean)); });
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
  const pickVariant = (code) => (byCode[code] || [])[0];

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
  function matchSA(cg, es, codes) {
    if (!ports) { loadPorts(); return []; }
    const out = [], mem = lmGet().sa || {}, sm = (k) => (BLSA0[k] || []).concat(mem[k] || []);
    const memBest = (k) => { let b = -2; sm(k).forEach((L) => { if (L.gh !== cg.gh) return; const v = memSig({ w: 0, v: L.v }).v, sc = corr(cg.g, { v, m: new Uint8Array(v.length / 3).fill(1) }) + 0.05; if (sc > b) b = sc; }); return b; };
    ports.forEach((p) => {
      if (codes ? codes.indexOf(p.c) < 0 : es && !(ELS[p.c] && es.some((e) => ELS[p.c].has(e)))) return;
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
  const saCellLearn = (c, id) => { nrLearn(c, id); const n = E.get(id); if (!c || !c.g || !n) return; const m = lmGet(); m.sa = m.sa || {}; const A = m.sa[saKey(n)] = (m.sa[saKey(n)] || []).slice(-2); A.push({ gh: c.gh, v: b64(c.g.v) }); lmSave(m); };
  function saLearn(k, i, id) { /* 인식해서 채운 검색 덱의 칸을 고치면, 그 카드 모습을 고른 니케의 견본으로 */
    { const c0 = SAC[k] && SAC[k][i]; nrLearn(c0, id); if (!c0 || !c0.g) return; } /* 전투 기록 창에서 읽은 칸은 카드 그림이 없음 */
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
  /* ---------- 이름 글자 읽기 ----------
     게임이 쓰는 글꼴은 Noto Sans KR 굵은체 → 같은 글꼴로 모든 니케 이름을 그려 화면의 이름 칸과 겹쳐 봄.
     이름은 스킨을 바꿔도 그대로라 초상화를 몰라도 읽힘. 칸보다 긴 이름은 옆으로 흘러가므로 어느 위치든 맞춰 봄.
     fd 전투 기록 창에서 흐르는 이름이 양끝 9px에서 옅어지는 범위(글자 하나만 보이는 순간에도 맞춰 보려고 똑같이 옅게 함)
     P 글자 크기 · k 표본 배율 · W×H 칸 · base 글자 밑선 · l/r 왼쪽·오른쪽 맞춤 위치(모두 2000×1125 기준) */
  const LN = { log: { P: 14.4, P2: 13.7, k: 1, W: 108, H: 20, base: 15, l: 4, r: 109.5, fd: { l: [3, 111], r: [2, 109] } }, card: { P: 11.7, k: 1.5, W: 65, H: 14, base: 10, l: 2, r: 62, j: 3, white: 1 } }; LN.mine = Object.assign({}, LN.card, { white: 2 }); /* mine = 내 덱 카드: 어두운 노란 이름이 노란 띠에 걸쳐 있어, 파란색이 조금 섞인 글자만 골라냄 */
  let NFONT = '"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif', fontP = null, lnT = {};
  const nameFont = () => fontP || (fontP = Promise.race([document.fonts.load('700 30px "Noto Sans KR"', rNames().join('')), new Promise((res) => setTimeout(res, 8000))]).catch(() => {}).then(() => { lnT = {}; }));
  /* sc를 주면 정밀 비교용: 화면과 같은 크기로 그린 뒤 늘려서 흐린 정도까지 맞춤 */
  function lnTpl(key, name, small, k, sc) {
    const c0 = key + (small ? '-' : '|') + (sc ? sc.toFixed(2) : '') + '|' + name; if (lnT[c0]) return lnT[c0];
    const S = LN[key], cv = document.createElement('canvas'); let g = cv.getContext('2d', { willReadFrequently: true }); const font = '700 ' + (small ? S.P2 : S.P) * k + 'px ' + NFONT; g.font = font;
    const w = Math.ceil(g.measureText(name).width), h = S.H * k | 0; cv.width = w; cv.height = h; g = cv.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = font; g.textBaseline = 'alphabetic'; g.fillText(name, 0, S.base * k);
    if (sc && sc < k) { const c2 = document.createElement('canvas'), z = sc / k; c2.width = Math.ceil(w * z); c2.height = Math.ceil(h * z); const q = c2.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, c2.width, c2.height); q.fillStyle = '#fff'; q.font = '700 ' + (small ? S.P2 : S.P) * sc + 'px ' + NFONT; q.textBaseline = 'alphabetic'; q.fillText(name, 0, S.base * sc); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.drawImage(c2, 0, 0, c2.width / z, c2.height / z); }
    const d = g.getImageData(0, 0, w, h).data, xs = [], ys = [], vs = [], col = new Float32Array(w); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = d[(y * w + x) * 4]; if (v > 20) { xs.push(x); ys.push(y); vs.push(v); col[x] += v; } }
    const cx = [0]; for (let i = 1; i <= name.length; i++) cx.push(g.measureText(name.slice(0, i)).width);
    return (lnT[c0] = { w, h, xs, ys, vs, col, cx, name });
  }
  /* 이름 틀을 미리 만들어 첫 판도 빨리 읽게 함(조금씩 나눠서) */
  function lnWarm() { const A = rNames(), kd = [['log', false], ['log', true], ['card', false]]; let i = 0; const go = () => { const t = performance.now(); while (i < A.length * 3 && performance.now() - t < 12) { const [k, sm] = kd[i / A.length | 0]; lnTpl(k, A[i % A.length], sm, LN[k].k, 0); i++; } if (i < A.length * 3) nap(0).then(go); }; go(); }
  /* (X, Y) = 칸 왼쪽 위(화면 좌표), sc = 화면 배율, side = 'l'|'r' 맞춤. → [{ k 이름, s 일치도 }] 높은 순 */
  /* 이름 칸의 밝기(글자가 밝게) → W×H 표본 */
  function lnGrab(D, key, X, Y, sc, fine) {
    const S = LN[key], k = fine ? S.k * 2 : S.k, W = S.W * k | 0, H = S.H * k | 0, O = new Float32Array(W * H), q = Math.max(1, Math.min(4, Math.ceil(sc / k * 1.5)));
    const px = (x, y) => { const p = (Math.max(0, Math.min(D.H - 1, y)) * D.W + Math.max(0, Math.min(D.W - 1, x))) * 4; return S.white === 2 ? Math.max(0, Math.min(255, (Math.min(D.d[p], D.d[p + 1], D.d[p + 2]) - 5) * 13)) : S.white ? Math.min(D.d[p], D.d[p + 1], D.d[p + 2]) : 255 - (0.299 * D.d[p] + 0.587 * D.d[p + 1] + 0.114 * D.d[p + 2]); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0; for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) { const fx = X + (x + (b + 0.5) / q) / k * sc - 0.5, fy = Y + (y + (a + 0.5) / q) / k * sc - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0;
      t += (px(x0, y0) * (1 - u) + px(x0 + 1, y0) * u) * (1 - v) + (px(x0, y0 + 1) * (1 - u) + px(x0 + 1, y0 + 1) * u) * v; } O[y * W + x] = t / (q * q); }
    return O;
  }
  function lnRead(D, key, X, Y, sc, side, names, fine) {
    const S = LN[key], k = fine ? S.k * 2 : S.k, W = S.W * k | 0, H = S.H * k | 0, N = W * H, O = lnGrab(D, key, X, Y, sc, fine);
    let mx = 0, mn = 999; for (let i = 0; i < N; i++) { if (O[i] > mx) mx = O[i]; if (O[i] < mn) mn = O[i]; } if (mx - mn < 30) return [];
    let so = 0, soo = 0; const col = new Float32Array(W); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = O[y * W + x] - mn; O[y * W + x] = v; so += v; soo += v * v; col[x] += v; }
    const vo = soo - so * so / N; if (vo <= 0) return [];
    let c1 = 0, c2 = 0; for (let x = 0; x < W; x++) { c1 += col[x]; c2 += col[x] * col[x]; } const cv = c2 - c1 * c1 / W;
    const F0 = S.fd && S.fd[side], RP = F0 && new Float32Array(W).map((_, x) => Math.max(0, Math.min(1, ((x + 0.5) / k - F0[0]) / 9, (F0[1] - (x + 0.5) / k) / 9)));
    const at = (T, dx, dy, rp) => { let st = 0, stt = 0, ot = 0; for (let i = 0; i < T.xs.length; i++) { const x = T.xs[i] + dx, y = T.ys[i] + dy; if (x < 0 || x >= W || y < 0 || y >= H) continue; const v = rp ? T.vs[i] * rp[x] : T.vs[i]; st += v; stt += v * v; ot += v * O[y * W + x]; } const vt = stt - st * st / N; return vt > 0 ? (ot - so * st / N) / Math.sqrt(vo * vt) : -1; };
    /* 글자 하나하나의 일치도 중 가장 낮은 값: 목록에 없는 이름이 한두 글자만 같은 다른 이름(마스트 → 비스킷)으로 읽히지 않게 */
    const m1 = fine ? 2 : 1, glyph = ([T, dx, dy, rp]) => { let lo = 1; const G = new Float32Array(T.w * T.h); for (let i = 0; i < T.xs.length; i++) G[T.ys[i] * T.w + T.xs[i]] = T.vs[i];
      for (let c = 0; c < T.name.length; c++) { if (/[\s:.()]/.test(T.name[c])) continue; const a = Math.round(T.cx[c]), b = Math.min(T.w, Math.round(T.cx[c + 1])); const e = rp ? 4 * k : 0; if (Math.min(b + dx, W - e) - Math.max(a + dx, e) < (b - a) * 0.55) continue; /* 절반 넘게 보이는 글자만 */
        let best = -1; for (let ox = -m1; ox <= m1; ox++) { let n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0; for (let y = 0; y < T.h; y++) { const Y1 = y + dy; if (Y1 < 0 || Y1 >= H) continue; for (let x = a; x < b; x++) { const X1 = x + dx + ox; if (X1 < 0 || X1 >= W) continue; const u = G[y * T.w + x] * (rp ? rp[x + dx] : 1), v = O[Y1 * W + X1]; n++; sa += u; sb += v; saa += u * u; sbb += v * v; sab += u * v; } }
          const va = saa - sa * sa / n, vb = sbb - sb * sb / n, r = va > 0 && vb > 0 ? (sab - sa * sb / n) / Math.sqrt(va * vb) : -1; if (r > best) best = r; }
        if (best < lo) lo = best; } return lo; };
    const R = names.map((nm) => {
      const tp = (small) => lnTpl(key, nm, small, k, fine ? sc : 0), ry = fine ? 4 : 2, m = fine ? 2 : 1;
      let T = tp(false), s = -1, B = null; const near = (d0, r, rp) => { r *= m; for (let dx = d0 - r; dx <= d0 + r; dx++) for (let dy = -ry; dy <= ry; dy++) { const v = at(T, dx, dy, rp) - (rp ? 0.03 : 0); if (v > s) { s = v; B = [T, dx, dy, rp]; } } };
      const fit = () => {
        near(Math.round(side === 'r' ? S.r * k - T.w : S.l * k), S.j || 2);
        if (T.w > (S.W - 10) * k) { /* 흘러가는 이름: 세로로 합친 모양으로 위치 셋을 고른 뒤 자세히 */
          const best = [], d1 = RP ? W - 8 * k : (S.l + 3) * k; for (let dx = (RP ? 8 : 24) * k - T.w | 0; dx <= d1; dx++) { let st = 0, stt = 0, ot = 0; for (let x = Math.max(0, dx); x < Math.min(W, dx + T.w); x++) { const v = T.col[x - dx] * (RP ? RP[x] : 1); st += v; stt += v * v; ot += v * col[x]; } const vt = stt - st * st / W, v = vt > 0 && cv > 0 ? (ot - c1 * st / W) / Math.sqrt(cv * vt) : -1; best.push([v, dx]); }
          best.sort((a, b) => b[0] - a[0]); const use = []; for (const [, dx] of best) { if (use.some((u) => Math.abs(u - dx) < 3)) continue; use.push(dx); if (use.length === 3) break; } use.forEach((dx) => { if (!RP || dx <= (S.l + 3) * k) near(dx, 1); if (RP) near(dx, 1, RP); }); /* 흐르는 중으로 본 점수는 조금 낮춤: 멈춰 있는 짧은 이름(네온)이 긴 이름의 앞부분(네온 : …)과 비기지 않게 */
        }
      };
      fit(); if (S.P2 && T.w > (S.W - 18) * k) { T = tp(true); fit(); } /* 긴 이름은 게임이 조금 작게 그리기도 함 */
      return { k: nm, s, B };
    }).sort((a, b) => b.s - a.s);
    /* 1·2등이 비슷하면 상위 후보만 두 배로 촘촘하게 다시 비교 */
    R.forEach((r, i) => { r.g = i < 3 && r.B ? glyph(r.B) : 1; r.lim = key === 'log' ? 0.78 : r.B && r.B[0].w > W ? 0.6 : 0.7; r.B = null; });
    if (!fine && R[0] && R[0].s >= 0.5 && R[1] && R[0].s - R[1].s < 0.08) { const top = R.filter((x) => x.s >= R[0].s - 0.1).slice(0, 8), F = lnRead(D, key, X, Y, sc, side, top.map((x) => x.k), true); if (F.length) return F.concat(R.slice(top.length).map((x) => ({ k: x.k, s: Math.min(x.s, F[F.length - 1].s) }))); }
    return R;
  }
  /* 이름 점수표 → 뚜렷하면 그 이름. 비슷한 이름이 있으면 그 안에서만 초상화로 가림(ports 점수 fn). 그래도 애매하면 null */
  const gOk = (x) => x && x.g >= (x.lim || 0); /* 맞게 읽은 이름은 모든 글자가 0.8 이상(전투 기록 화면 60칸), 다른 이름은 틀린 글자가 낮음. 대전 화면 카드는 글자가 작고 긴 이름은 잘려 있어 낮춤 */
  /* 긴 이름(4글자 이상)이 2등과 크게 차이 나면 작은 화면에서 획이 뭉개진 글자가 있어도 맞는 것으로 봄. 짧은 이름은 한 글자만 달라도 다른 니케라서 안 됨 */
  const gLong = (T) => { const a = T[0]; return !!a && (a.n || a.k).replace(/[^가-힣A-Za-z]/g, '').length >= 4 && a.s >= 0.84 && a.g >= 0.68 && a.s - (T[1] ? T[1].s : 0) >= 0.15; };
  function lnPick(T, portOf) {
    if (!gOk(T[0]) && !gLong(T)) return null; /* 1등인데 글자가 다르면 목록에 없는 이름 → 확정하지 않음(후보로만) */
    if (!T[0] || T[0].s < 0.55) return null; const riv = T.find((x, i) => i && (T[0].al || !x.al || T[0].s - x.s < 0.003)); /* 짧은 이름(레이)이 비슷한 다른 니케(베이)를 가로막지 않게 */ if (T[0].s - (riv ? riv.s : 0) >= (T[0].s >= 0.93 ? 0.012 : 0.025)) return T[0];
    const L = T.filter((x) => x.s >= T[0].s - 0.02).slice(0, 6), codes = L.map((x) => saKey(DISP[x.k][0])), P = portOf ? portOf(codes) : []; if (!P[0]) return null;
    const p0 = P[0], d = p0.s - (P[1] ? P[1].s : -1); const c = L[codes.indexOf(p0.c)]; return p0.s >= 0.6 && d >= 0.2 && gOk(c) ? c : null;
  }
  /* 속성 아이콘으로 거른 이름들과 비교, 맞는 게 없으면(아이콘을 잘못 봤을 때) 전체와 비교 */
  function lnFind(es, read0) { const all = rNames(), read = (N) => { const seen = new Set(), o = []; read0(N).forEach((x) => { const k = DISP[x.k] ? x.k : RN[x.k]; if (seen.has(k)) return; seen.add(k); if (x.k !== k) x.al = 1; x.n = x.k; x.k = k; o.push(x); }); return o; }; if (es) { const T = read(all.filter((k) => es.some((e) => DEL[k].has(e)))); if (T[0] && T[0].s >= 0.6 && gOk(T[0])) return T;
      const U = read(all); return !U[0] || (T[0] && (U[0].s < T[0].s + 0.1) && !(U[0].k !== T[0].k && U[0].g >= 0.88 && U[0].s > T[0].s + 0.03)) ? T : U; } return read(all); }
  const lnSug = (T) => T.slice(0, 4).filter((x) => x.s >= 0.3).map((x) => idOfDisp(x.k)).filter(Boolean);
  /* ---------- 고쳐 준 이름 기억 ----------
     못 읽었거나 잘못 읽은 칸을 유저가 고치면 그 이름 칸의 글자 모양을 저장(LOGM.nr: { k 화면 종류, id, v 모양, x 잘못 읽었던 니케 }, 최근 90개·니케마다 화면 종류별 3개).
     다음에 같은 모양이 나오면 그 니케로 읽음. 글자 왼쪽 끝을 맞춰 비교하므로 왼쪽·오른쪽 맞춤이 달라도 됨 */
  const lnBox = (O, W, H) => { const col = new Float32Array(W); let mx = 0; for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) col[x] += O[y * W + x]; } const mn = Math.min(...col); for (let x = 0; x < W; x++) { col[x] -= mn; if (col[x] > mx) mx = col[x]; } let a = 0, b = W - 1; while (a < b && col[a] < mx * 0.22) a++; while (b > a && col[b] < mx * 0.22) b--; return [a, b]; };
  function lnNr(key, D, X, Y, sc) { const O = lnGrab(D, key, X, Y, sc); let mx = 0, mn = 999; for (const v of O) { if (v > mx) mx = v; if (v < mn) mn = v; } if (mx - mn < 30) return null; const v = new Uint8Array(O.length); for (let i = 0; i < v.length; i++) v[i] = Math.round((O[i] - mn) / (mx - mn) * 255); return { k: key, v }; }
  function lnSim(key, A, B) {
    const S = LN[key], W = S.W * S.k | 0, H = S.H * S.k | 0, N = W * H; if (A.length !== N || B.length !== N) return 0; const [a0, a1] = lnBox(A, W, H), [b0, b1] = lnBox(B, W, H); if (Math.abs(a1 - a0 - b1 + b0) > 4 * S.k) return 0;
    let sa = 0, saa = 0, best = 0; for (const v of A) { sa += v; saa += v * v; } const bg = Math.min(...B);
    for (let dx = a0 - b0 - 2; dx <= a0 - b0 + 2; dx++) for (let dy = -2; dy <= 2; dy++) { let sb = 0, sbb = 0, sab = 0; for (let y = 0; y < H; y++) { const Y = y - dy; for (let x = 0; x < W; x++) { const X = x - dx, v = X < 0 || X >= W || Y < 0 || Y >= H ? bg : B[Y * W + X]; sb += v; sbb += v * v; sab += v * A[y * W + x]; } }
      const va = saa - sa * sa / N, vb = sbb - sb * sb / N, r = va > 0 && vb > 0 ? (sab - sa * sb / N) / Math.sqrt(va * vb) : 0; if (r > best) best = r; }
    return best;
  }
  let nrC = { raw: null, L: [] }; /* 저장된 모양(풀어 둔 것) */
  function nrGet() { const raw = localStorage.getItem(LOGM); if (nrC.raw !== raw) nrC = { raw, L: (lmGet().nr || []).map((r) => { try { return { k: r.k, id: r.id, x: r.x || '', v: Uint8Array.from(atob(r.v), (c) => c.charCodeAt(0)) }; } catch (e) { return null; } }).filter((r) => r && E.get(r.id)) }; return nrC.L; }
  /* 칸 모양 nr → 기억한 니케. id0 = 이름으로 읽은 니케(있으면 그 이름으로 잘못 읽었다고 고쳐 준 것만 봄) */
  function nrFind(nr, el, id0) {
    if (!nr) return null; const c0 = id0 ? canon(id0) : '', L = nrGet().filter((r) => r.k === nr.k && (!c0 || r.x === c0) && (!el || !E.get(r.id).e || E.get(r.id).e === el)); if (!L.length) return null;
    const M = new Map(); L.forEach((r) => { const c = canon(r.id), s = lnSim(nr.k, nr.v, r.v); if (!M.has(c) || M.get(c).s < s) M.set(c, { id: r.id, s }); }); const T = [...M.values()].sort((a, b) => b.s - a.s);
    return T[0].s >= (c0 ? 0.93 : 0.88) && T[0].s - (T[1] ? T[1].s : 0) >= 0.04 ? T[0] : null;
  }
  function nrLearn(c, id) {
    const n = c && c.nr && id && id[0] !== '?' ? E.get(id) : null; if (!n) return; const m = lmGet(), cid = canon(id), A = (m.nr || []).filter((r) => r && r.id && r.v), x = c.id0 && canon(c.id0) !== cid ? canon(c.id0) : '', v = b64(c.nr.v);
    if (A.some((r) => r.v === v && canon(r.id) === cid)) return; const L = A.filter((r) => r.v !== v), same = L.filter((r) => r.k === c.nr.k && canon(r.id) === cid); if (same.length > 2) L.splice(L.indexOf(same[0]), 1); L.push({ k: c.nr.k, id, x, v }); m.nr = L.slice(-90); lmSave(m); /* 같은 모양을 다르게 고치면 마지막 것만 */
  }
  /* 한 덱에 같은 니케는 하나: 겹치면 점수가 낮은 칸을 비움 */
  function lnUniq(C) { C.forEach((a, i) => C.forEach((b, j) => { if (i !== j && a.id && b.id && canon(a.id) === canon(b.id) && (a.ts || 0) <= (b.ts || 0) && a.how !== 'user') a.id = null; })); }
  function saCell(D, f, i, row) { /* row = 'm' 이면 아래쪽(내 덱) */
    const mi = row === 'm', S = mi ? SA.m : SA.o, ky = mi ? 'mine' : 'card', rc = cardRect(f, mi ? 'm' : 'o', i), es = elemOf(D, rc), cg = cellOf(D, rc);
    const nX = f.ox + (S[0] + i * S[3] + (mi ? 32 : 29)) * f.s, nY = f.oy + (S[1] + (mi ? 149 : 154)) * f.s, T = lnFind(es, (names) => lnRead(D, ky, nX, nY, f.s, 'r', names));
    const c = { id: null, ts: 0, g: cg.g, gh: cg.gh, el: es ? es[0] : 0, sug: lnSug(T), nr: lnNr(ky, D, nX, nY, f.s) }, hit = lnPick(T, (codes) => matchSA(cg, null, codes));
    const ln = nrFind(c.nr, c.el, hit && idOfDisp(hit.k)); if (ln) { c.id = ln.id; c.ts = ln.s; c.how = 'mem'; return c; }
    if (hit) { c.id = c.id0 = idOfDisp(hit.k); c.ts = hit.s; return c; }
    if (mi || !T[0] || T[0].s < 0.5) { /* 이름을 못 읽음(너무 작은 화면 등) → 초상화 */
      const P = matchSA(cg, es), one = (x) => (x.c.slice(0, 3) === 'id:' ? x.c.slice(3) : (pickVariant(x.c) || {}).id); if (P[0] && P[0].s >= (mi ? 0.7 : 0.6) && P[0].s - (P[1] ? P[1].s : 0) >= (mi ? 0.12 : 0.1)) { c.id = one(P[0]); c.ts = 0.4; } if (P.length) c.sug = P.slice(0, 4).map(one).filter(Boolean);
    }
    if (!c.id) c.nm = thumb(D, f, S[0] + i * S[3] + 2, S[1] + (mi ? 143 : 148), 92, 22, 1.6);
    return c;
  }
  /* 라운드 버튼 셋 중 파란 것 = 몇 번째 덱인지(0부터). 하나로 정해지지 않으면 -1 */
  function saRound(D, f) {
    const on = [0, 1, 2].filter((i) => { let n = 0, b = 0; for (let y = 812; y <= 846; y += 3) for (let x = 978; x <= 1050; x += 3) { const X = Math.round(f.ox + (x + i * 96.5) * f.s), Y = Math.round(f.oy + y * f.s); if (X < 0 || Y < 0 || X >= D.W || Y >= D.H) continue; const p = (Y * D.W + X) * 4, [h, s, v] = hue(D.d[p], D.d[p + 1], D.d[p + 2]); n++; if (h > 185 && h < 225 && s > 0.6 && v > 0.45) b++; } return n > 60 && b > n * 0.45; });
    return on.length === 1 ? on[0] : -1;
  }
  /* 대전 화면 한 장 → 상대 덱(위쪽 줄)만. al: 이미 찾은 창 위치(없으면 찾음), found = 속성 아이콘이 잡힌 카드 수(10장 중), C = 칸 5개. mine 이면 내 덱(M, 아래쪽 줄)과 몇 번째 덱인지(rd)도 */
  function readShotSA(D, al, mine) {
    const f = (al || alignTo(D, DLG)).f, C = [], M = []; let h = 0;
    ['o', 'm'].forEach((row) => { for (let i = 0; i < 5; i++) { const r = cardRect(f, row, i); if (r.x >= 0 && r.y >= 0 && r.x + r.w <= D.W && r.y + r.h <= D.H && elemOf(D, r)) h++; } });
    if (h >= 6) { for (let i = 0; i < 5; i++) C.push(saCell(D, f, i)); lnUniq(C); if (mine) { for (let i = 0; i < 5; i++) M.push(saCell(D, f, i, 'm')); lnUniq(M); } }
    return { C, M, rd: mine && h >= 6 ? saRound(D, f) : -1, found: h, f };
  }
  document.addEventListener('paste', (e) => {
    const t = document.getElementById('tab-arena'), pk = document.getElementById('ar-pick');
    if (!built || !t || !t.classList.contains('on') || (pk && !pk.hidden)) return;
    const L = [...((e.clipboardData && e.clipboardData.items) || [])].filter((x) => x.kind === 'file' && /^(image|video)\//.test(x.type)).map((x) => x.getAsFile()).filter(Boolean);
    if (!L.length) return; e.preventDefault(); const gr = document.getElementById('ar-gr'); if (gr && !gr.hidden) { grShot(L); return; } logFiles(L);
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
      const pt = crop === 'part'; if (!pt && (X0 < -cw || Y0 < -ch || X0 + CW * cw > W + cw || Y0 + CH * ch > H + ch)) return -2;
      let all = 0, n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
      for (let cy = 0; cy < CH; cy += step) {
        const ya = Math.max(0, Math.min(H, Math.round(Y0 + cy * ch))), yb = Math.max(ya + 1, Math.min(H, Math.round(Y0 + (cy + 1) * ch)));
        for (let cx = 0; cx < CW; cx += step) {
          const k = cy * CW + cx; if (!TPL.w[k]) continue; all++; if (pt && (X0 + cx * cw < -0.5 || Y0 + cy * ch < -0.5 || X0 + (cx + 1) * cw > W + 0.5 || Y0 + (cy + 1) * ch > H + 0.5)) continue;
          const xa = Math.max(0, Math.min(W, Math.round(X0 + cx * cw))), xb = Math.max(xa + 1, Math.min(W, Math.round(X0 + (cx + 1) * cw)));
          if (yb > H || xb > W) continue;
          const v = (ii[yb * W1 + xb] - ii[ya * W1 + xb] - ii[yb * W1 + xa] + ii[ya * W1 + xa]) / ((yb - ya) * (xb - xa)), t = TPL.t[k];
          n++; sa += v; sb += t; saa += v * v; sbb += t * t; sab += v * t;
        }
      }
      if (n < (step > 4 ? 12 : 50) || (pt && n < all * 0.5)) return -2;
      const va = saa - sa * sa / n, vb = sbb - sb * sb / n, ab = sab - sa * sb / n; if (va <= 0 || vb <= 0) return -2;
      if (crop === 'wide' && (ab < 0.55 * vb || ab > 1.6 * vb)) return -2; /* 명암의 세기까지 창과 비슷해야 함(흐린 배경의 가로 경계선도 모양만은 비슷하게 나옴) */
      return ab / Math.sqrt(va * vb);
    };
    let best = null;
    const tryF = (s, ox, oy, step) => { const sc = score(s, ox, oy, step); if (!best || sc > best.sc) best = { s, ox, oy, sc }; };
    if (hint) { for (let k = -1; k <= 1; k++) { const s = hint.s * (1 + k * 0.005); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) tryF(s, hint.ox + dx * 2 * s, hint.oy + dy * 2 * s, 2); } return { f: { s: best.s, ox: best.ox, oy: best.oy }, sc: best.sc }; }
    if (crop === 'wide') { /* 게임 창이 화면 어디에 어떤 크기로 있어도: 듬성듬성 전체를 훑어 크기마다 좋은 자리 4곳을 고른 뒤 그 주변을 자세히 */
      const top = [], sM = Math.min(W / (bx1 - bx0), H / (by1 - by0)) * 1.02, sm = Math.max(0.12, 0.45 * (D.k || 1)); /* 이보다 작은 창은 이름 글자를 읽을 수 없음 */
      for (let s = sM; s >= sm; s *= 0.955) { const st = 28 * s, L = []; for (let y = 0; y + (by1 - by0) * s <= H + st; y += st) for (let x = 0; x + (bx1 - bx0) * s <= W + st; x += st) { const ox = x - bx0 * s, oy = y - by0 * s, v = score(s, ox, oy, 7); if (v > 0.3) L.push([v, s, ox, oy]); }
        L.sort((a, b) => b[0] - a[0]); let n = 0; for (const c of L) { if (top.some((t) => t[1] === s && Math.hypot(t[2] - c[2], t[3] - c[3]) < 60 * s)) continue; top.push(c); if (++n === 4) break; } }
      const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2; let win = null;
      top.forEach(([, s0, x0, y0]) => { best = { s: s0, ox: x0, oy: y0, sc: -2 }; [[0.02, 8], [0.01, 4], [0.005, 2]].forEach(([ds, d]) => { const b = best; for (let k = -2; k <= 2; k++) { const s = b.s * (1 + k * ds), ox = b.ox + cx * (b.s - s), oy = b.oy + cy * (b.s - s); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) tryF(s, ox + dx * d * s, oy + dy * d * s, 3); } }); if (!win || best.sc > win.sc) win = best; }); best = win;
      if (!best) return { f: { s: 1, ox: 0, oy: 0 }, sc: -2 };
    }
    if (crop === 'part') { /* 창의 가운데(카드와 버튼)만 잘라 낸 이미지: 창의 일부만 보여도 보이는 부분끼리 비교 */
      const cx = (bx0 + bx1) / 2; for (let u = 495; u <= 600; u += 8) { const s = W / u; for (let x = -24; x <= 24; x += 8) for (let y = by0 - 30; y <= 285; y += 8) if (y + H / s >= 780) tryF(s, W / 2 - (cx + x) * s, -y * s, 3); }
      if (!best) return { f: { s: 1, ox: 0, oy: 0 }, sc: -2 };
    }
    const seeds = crop === 'wide' || crop === 'part' ? [] : [[H / 1125, 1000, 562.5], [W / 2000, 1000, 562.5]]; if (H > W * 1.4 && crop !== 'wide') seeds.push([W / 633, 1000, 562.5]); /* 휴대폰 세로 화면: 창이 화면 폭에 맞춰짐(9:16 화면 = 기준 폭 633) */
    if (crop === true) { const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2; seeds.push([W / (bx1 - bx0), cx, cy], [H / (by1 - by0), cx, cy]); }
    seeds.forEach(([s0, cx, cy]) => { for (let k = 0.86; k <= 1.1401; k += 0.02) { const s = s0 * k, ox0 = W / 2 - cx * s, oy0 = H / 2 - cy * s; for (let dy = -12; dy <= 12; dy++) for (let dx = -10; dx <= 10; dx++) tryF(s, ox0 + dx * 10 * s, oy0 + dy * 10 * s, 2); } });
    const c = best; best = null;
    for (let k = -4; k <= 4; k++) { const s = c.s * (1 + k * 0.005); for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) tryF(s, c.ox + dx * 2 * s, c.oy + dy * 2 * s, 1); }
    return { f: { s: best.s, ox: best.ox, oy: best.oy }, sc: best.sc };
  }
  /* 창 찾기: 먼저 화면 가운데(전체 화면·창 모드), 확실하지 않으면 화면 전체 */
  const WSURE = 0.985, findWin = (D, TPL, crop) => { const a = alignTo(D, TPL, null, crop); if (a.sc >= WSURE) return a; const b = alignTo(D, TPL, null, 'wide'); return b.sc > a.sc ? b : a; };
  /* 창을 찾을 때 쓰는 줄인 화면의 폭: 옆으로 긴 화면(울트라와이드·모니터 두 개)은 높이가 540은 되게 */
  const dsW = (src) => { const w = src.videoWidth || src.displayWidth || src.width, h = src.videoHeight || src.displayHeight || src.height; return Math.max(960, Math.round(540 * w / h)); };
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
  /* 현황 한 줄: 목록에 쌓지 않고 같은 자리에서 글만 바뀜(상태 창 맨 위 · 사이트의 상태 줄).
     WATCH.view = 지금 화면에서 읽은 것({ q 전투 기록 } | { k, C 검색 덱 }), WATCH.why = 못 읽은 이유, WATCH.stT = 화면이 멈춘 때 */
  const STUCK = 5000, stuck = () => Date.now() - (WATCH.stT || 0) >= STUCK;
  const openQ = (q) => q && !q.err && !q.added && !q.dup && !q.nologin && (!q.win || !q.L.every(Boolean) || !q.R.every(Boolean));
  /* 현황에 보일 판: 지금 화면 → 아직 고를 칸이 남은 판 → 방금 읽은 판(old, 흐리게). rows = 줄마다 칸 5개({ id, dead, at, key, nm, pt, sug, ask 직접 고를 칸 }) */
  function liveBoard() {
    if (!WATCH.on) return null; const reg = st.ltab === 'r'; let v = WATCH.view, old = false;
    if (st.ltab === 'd') { /* 방어 탭: 두 줄(상대·내 덱) */
      if (v && v.d) WATCH.last = v; else { v = WATCH.last; old = true; } const d = dvS(), M = v && v.d && d.m[d.n][v.k]; if (!M) return null; const w = !old && !!WATCH.cur && WATCH.cur.k === v.k && !stuck();
      return { k: v.k, old, wait: w, id: 'v' + v.k, rows: [['상대', 'f', d.f[d.n][v.k]], ['내 덱', 'm', M]].map(([t, sd, C]) => { const A = dskAsk(sd + v.k); return { t, win: '', C: C.map((id, i) => { const a = A.find((x) => x.i === i) || {}; return { id, at: 'v' + sd + v.k + i, key: 'data-dsk="' + sd + v.k + ':' + i + ':', nm: a.nm, sug: a.sug || [], ask: !id && !w }; }) }; }) };
    }
    if (v && (v.d || !!v.q !== reg)) v = null;
    if (!v && reg) { const q = BLQ.find(openQ); if (q) v = { q }; }
    if (!v && !reg) { const k = SASK.findIndex((a, i) => (a || []).some((x) => st.lqs[i] && !st.lqs[i][x.i])); if (k >= 0) v = { k, C: SAC[k] || [] }; }
    if (v) WATCH.last = v; else { v = WATCH.last; old = true; if (!v || v.d || !!v.q !== reg || (!reg && !(st.lqs[v.k] || []).some(Boolean))) return null; }
    const now = v.q ? WATCH.cur && WATCH.cur.q === v.q : WATCH.cur && WATCH.cur.k === v.k, wait = !old && now && !stuck(); /* 멈춘 화면을 5초 다시 읽어 봐도 모르거나 화면이 넘어간 뒤에만 고르게 함 */
    if (v.q) { const q = v.q, k = BLQ.indexOf(q), lock = q.added || q.dup || q.nologin || k < 0;
      return { q, k, old, wait, lock, id: q.hash + k, rows: ['L', 'R'].map((sd) => ({ sd, t: VSI(sd === 'L' ? 0 : 1), win: q.win ? (q.win === sd ? 'w' : 'l') : '', C: q.cells[sd].map((c, i) => ({ id: q[sd][i], dead: c.dead, at: k + sd + i, key: 'data-bl-sug="' + k + sd + i + ':', nm: c.nm, pt: c.pt, sug: c.sug || [], ask: !q[sd][i] && !wait && !lock })) })) }; }
    const A = SASK[v.k] || []; return { k: v.k, old, wait, id: 'd' + v.k, rows: [{ t: '상대', win: '', C: [0, 1, 2, 3, 4].map((i) => { const a = A.find((x) => x.i === i) || {}, id = (st.lqs[v.k] || [])[i]; return { id, at: 'd' + v.k + i, key: 'data-sask="' + v.k + ':' + i + ':', nm: a.nm, sug: a.sug || [], ask: !id && !wait }; }) }] };
  }
  function liveText(b) {
    if (!WATCH.on) return ['', 'i']; const reg = st.ltab === 'r';
    if (WATCH.now) return ['지금 화면을 읽는 중…', 'go'];
    if (WATCH.err && Date.now() - WATCH.err.t < STUCK) return [WATCH.err.m, 'w'];
    if (WATCH.noT && Date.now() - WATCH.noT >= STUCK) return ['게임 화면이 안 들어옵니다. 게임 창을 띄워 주세요.', 'w'];
    if (b && !b.old) {
      const L = b.rows.reduce((a, r) => a.concat(r.C), []), n = L.filter((c) => c.id).length, t = '(' + n + '/' + L.length + ') ', q = b.q;
      if (n < L.length) return b.wait ? [t + '니케 인식 중…', 'i'] : n < L.length / 2 ? [t + '이름이 잘 안 보입니다. 게임 창을 키워 주세요(한국어만 가능).', 'w'] : [t + '? 칸의 니케를 골라 주세요', 'w'];
      if (!q) return [t + '인식 완료', 'ok'];
      return q.added ? [t + '기록했습니다', 'ok'] : q.dup ? [t + DUPT[q.dup], 'i'] : q.nologin ? [t + '로그인하면 기록됩니다', 'w'] : !q.win ? ['이긴 쪽을 골라 주세요', 'w'] : [t + '기록 추가를 눌러 주세요', 'w'];
    }
    if (WATCH.why && stuck()) return [WATCH.why === 'deck' ? '대전 화면입니다. 전투 기록 창을 열어 주세요.' : WATCH.why === 'small' ? '이름이 잘 안 보입니다. 게임 창을 키워 주세요(한국어만 가능).' : reg ? '결과 화면이 아닙니다. 전투 기록 창을 열어 주세요.' : '대전 화면이 아닙니다.', 'w'];
    return [reg ? '전투 기록 창을 기다리는 중' : '대전 화면을 기다리는 중', 'i'];
  }
  function live() {
    const b = liveBoard(), [t, k] = liveText(b); if (t !== WATCH.live) { WATCH.live = t; WATCH.liveK = k; const e = $('#lg-st'); if (e && !blMsg) e.textContent = stLine(); }
    pipLive(b); pipPaint();
  }
  const stLine = () => (WATCH.on ? WATCH.live || '' : WATCH.log[0] || '');
  function watchLog(msg, ping, kind) {
    const tm = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    WATCH.log.unshift(tm + ' · ' + msg); WATCH.log = WATCH.log.slice(0, 6);
    if (WATCH.on && kind === 'w') WATCH.err = { m: msg, t: Date.now() }; pipPaint();
    const sl = $('#lg-st'); if (sl && !blMsg) sl.textContent = WATCH.on && WATCH.live ? WATCH.live : WATCH.log[0]; const wb = $('#lg-wb'); if (wb) { wb.classList.toggle('on', WATCH.on); $('#lg-now').hidden = !WATCH.on; } rwSync();
    if (ping && document.hidden && typeof Notification !== 'undefined' && Notification.permission === 'granted') { try { new Notification('DOROSYNC 아레나', { body: msg, tag: 'doro-arena-' + (++WATCH.n) }); } catch (e) { /* 알림 실패는 무시 */ } }
  }
  function frameOfSrc(src, maxW) {
    const sw = src.videoWidth || src.displayWidth || src.width, sh = src.videoHeight || src.displayHeight || src.height; if (!sw || !sh) return null;
    const k = Math.min(1, maxW / sw), cv = document.createElement('canvas'); cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, cv.width, cv.height);
    return { d: g.getImageData(0, 0, cv.width, cv.height).data, W: cv.width, H: cv.height, cv, k };
  }
  /* 화면 한 장 { img, own(다 쓰면 닫을 것) }:
     ① 트랙에서 직접 받은 마지막 프레임(MediaStreamTrackProcessor, 탭이 뒤로 가도 계속 옴) ② 비디오 요소 ③ grabFrame(화면이 멈춰 있으면 안 끝나므로 1초 제한) */
  /* 기다리기: 게임에 가려진 탭은 크롬이 setTimeout을 1초 넘게 늦추므로 워커의 타이머를 씀 */
  let napW = null, napN = 0; const napQ = new Map();
  function nap(ms) {
    if (napW === null) { try { napW = new Worker(URL.createObjectURL(new Blob(['onmessage=function(e){setTimeout(function(){postMessage(e.data[0])},e.data[1])}'], { type: 'text/javascript' }))); napW.onmessage = (e) => { const f = napQ.get(e.data); napQ.delete(e.data); if (f) f(); }; } catch (e) { napW = 0; } }
    return new Promise((res) => { if (!napW) { setTimeout(res, ms); return; } napQ.set(++napN, res); napW.postMessage([napN, ms]); });
  }
  async function watchGrab() {
    if (WATCH.frame) return { img: WATCH.frame };
    const v = WATCH.video; if (v && v.videoWidth && v.readyState >= 2) return { img: v };
    if (WATCH.cap) { try { const b = await Promise.race([WATCH.cap.grabFrame(), nap(1000).then(() => null)]); if (b) return { img: b, own: true }; } catch (e) { /* 프레임이 아직 없음 */ } }
    return null;
  }
  const TICK = 120; /* ms. 두 박자(0.25초쯤) 멈춰 있으면 읽음 */
  async function watchTick() {
    if (!WATCH.on || WATCH.busy) return; WATCH.busy = true; let got = null, src = null;
    try {
      got = await watchGrab(); if (!got) { WATCH.noT = WATCH.noT || Date.now(); return; } WATCH.noT = 0; src = got.img;
      const th = frameOfSrc(src, 64); if (!th) return;
      const L = new Float32Array(th.W * th.H); for (let i = 0; i < L.length; i++) L[i] = 0.299 * th.d[i * 4] + 0.587 * th.d[i * 4 + 1] + 0.114 * th.d[i * 4 + 2];
      let diff = 999; const P = WATCH.prev; if (P && P.length === L.length) { diff = 0; for (let i = 0; i < L.length; i++) diff += Math.abs(L[i] - P[i]); diff /= L.length; }
      WATCH.prev = L;
      if (diff > 3) { WATCH.changed = true; WATCH.cur = WATCH.view = null; WATCH.why = ''; WATCH.still = 0; WATCH.stT = Date.now(); return; } /* 아직 움직이는 중 */
      WATCH.still = (WATCH.still || 0) + 1; if (WATCH.still < 2) return; 
      /* 창 안의 그림만 바뀐 경우(다음 라운드 기록 등)는 전체 차이가 작음 → 마지막으로 본 화면과 달라진 점이 0.8% 넘으면, 알고 있는 창 위치만 가볍게 다시 봄 */
      let cheap = false; if (!WATCH.changed) { const J = WATCH.seen; let c = 0; if (J && J.length === L.length) for (let i = 0; i < L.length; i++) if (Math.abs(L[i] - J[i]) > 14) c++; cheap = c > L.length * 0.008; }
      if (WATCH.changed || cheap) { WATCH.changed = false; WATCH.seen = L; const r = watchClassify(frameOfSrc(src, dsW(src)), () => frameOfSrc(src, 3840), { cheap }); if (r === 'later') WATCH.changed = true; if (r !== 'same') return; } /* 이름 글자는 원래 해상도로 읽어야 잘 맞음 */
      if (WATCH.cur && WATCH.still % 4 === 0) watchMore(frameOfSrc(src, 3840));
    } catch (e) { watchLog('화면을 읽다 문제가 생겼습니다: ' + (e && e.message || e)); }
    finally { if (got && got.own && src.close) src.close(); WATCH.busy = false; live(); }
  }
  /* Ds = 작게 줄인 화면(종류 판별용), full() = 원래 크기 화면(읽기용, 필요할 때만 만듦).
     o.cheap = 이미 아는 창 위치만 확인, o.force = [지금 읽기] → 'res'|'deck' 읽음, 'same' 방금 본 화면, 'later' 다음에 다시, 없음 = 찾지 못함 */
  const HINTK = 'ar-hint-v1'; /* 화면 크기별 창 위치(이 브라우저에만) */
  function watchClassify(Ds, full, o) {
    o = o || {};
    if (!Ds || Ds.W < 400) return;
    { const f0 = full || (() => Ds); let f1 = null; full = () => f1 || (f1 = f0()); }
    /* 창 위치 찾기는 무거움(약 0.3초씩): 한 번 찾은 위치(같은 화면 크기)는 기억해 그 주변만 보고, 전체 탐색은 걸린 시간의 1.5배만큼 쉬었다가 함(최대 1.2초).
       미룬 경우 'later'를 돌려주면 같은 화면을 다음 박자에 다시 봄 */
    const H = WATCH.hint, now = Date.now(), fresh = H.W === Ds.W && H.H === Ds.H;
    if (!fresh) { H.W = Ds.W; H.H = Ds.H; H.r = H.d = null; H.t = 0; H.ms = 0; try { const m = JSON.parse(localStorage.getItem(HINTK) || '{}')[Ds.W + 'x' + Ds.H]; if (m) { H.r = m.r || null; H.d = m.d || null; } } catch (e) { /* 없음 */ } }
    const s0 = Math.min(Ds.W / 2000, Ds.H / 1125), seed = { s: s0, ox: (Ds.W - 2000 * s0) / 2, oy: (Ds.H - 1125 * s0) / 2 }; /* 아직 모르면 게임이 화면에 꽉 찬 자리부터 */
    const look = (TPL, key) => alignTo(Ds, TPL, H[key] || seed), keep = (key, f) => { const o = H[key]; H[key] = f; if (o && Math.abs(o.s - f.s) < 0.002 && Math.hypot(o.ox - f.ox, o.oy - f.oy) < 2) return; try { const m = JSON.parse(localStorage.getItem(HINTK) || '{}'), k = Ds.W + 'x' + Ds.H, v = m[k] || {}; delete m[k]; v[key] = { s: f.s, ox: f.ox, oy: f.oy }; m[k] = v; Object.keys(m).slice(0, -6).forEach((x) => delete m[x]); localStorage.setItem(HINTK, JSON.stringify(m)); } catch (e) { /* 저장 못 해도 됨 */ } };
    let ra = look(RDLG, 'r'), da = ra.sc >= WSURE ? { sc: -1 } : look(DLG, 'd');
    /* 실제 대전·결과 화면은 제 견본과 0.95 이상, 관계없는 화면은 0.5 안팎 → 0.75 기준 */
    /* 제 위치면 0.99 이상. 기억한 위치에서 0.985가 안 되면 위치를 잘못 기억한 것일 수 있어(창이 열리는 중이었거나 비슷한 다른 화면) 전체에서 다시 찾아 나은 쪽을 씀 */
    const best = (x, TPL, key) => { if (x.sc >= WSURE) return x; const y = key === 'd' && st.ltab === 'r' ? alignTo(Ds, TPL) : findWin(Ds, TPL); if (y.sc > x.sc) x = y; return x; }; /* 창이 닫혀 있어도 기억은 남김: 같은 자리에 다시 열리면 바로 찾음 */
    if (Math.max(ra.sc, da.sc) < WSURE) {
      if (o.cheap && (H.r || H.d) && Math.max(ra.sc, da.sc) < 0.75) { WATCH.view = WATCH.cur = null; WATCH.why = 'none'; return; }
      if (!o.force && now - (WATCH.stT || 0) < 500) return 'later'; /* 전체 탐색은 무거우니 화면이 0.5초 멈춘 뒤에 */
      if (!o.force && now - H.t < Math.max(250, Math.min(1200, (H.ms || 0) * 1.5))) return 'later';
      ra = best(ra, RDLG, 'r'); if (ra.sc < WSURE) da = best(da, DLG, 'd'); H.t = Date.now(); H.ms = H.t - now;
    }
    if (ra.sc >= WSURE && blReal(Ds, ra.f)) keep('r', ra.f); else if (da.sc >= WSURE) keep('d', da.f);
    if (ra.sc > da.sc && ra.sc >= 0.75 && !blReal(Ds, ra.f) && !blReal(full(), { s: ra.f.s * full().W / Ds.W, ox: ra.f.ox * full().W / Ds.W, oy: ra.f.oy * full().W / Ds.W })) ra = { sc: -1 }; /* 윤곽만 비슷한 다른 창 */
    if (ra.sc > da.sc && ra.sc >= 0.75) { /* 실전기록 탭: 전투 기록 창을 기록으로 */
      const F = full(), k = F.W / Ds.W; let al = alignTo(F, RDLG, { s: ra.f.s * k, ox: ra.f.ox * k, oy: ra.f.oy * k });
      if (al.sc < WSURE) { const x = findWin(F, RDLG, true); if (x.sc > al.sc) al = x; }
      const sig = blSig(readResult(F, al)); if (sig === WATCH.lastRes) return 'same'; WATCH.lastRes = sig; WATCH.view = null; WATCH.why = '';
      blWatch(F, al, o.force); return 'res';
    }
    if (da.sc < 0.75) { WATCH.lastRes = ''; WATCH.view = null; WATCH.why = 'none'; return; } /* 기록 창을 닫음 → 같은 기록을 다시 열면 다시 읽음 */
    WATCH.view = null; WATCH.why = '';
    if (st.ltab === 'r') { WATCH.why = 'deck'; if (o.force) watchLog('대전 화면입니다. 전투 기록 창을 열어 주세요.', false, 'w'); return 'deck'; } /* 대전 화면(상대 덱)은 공격 탭에서만 */
    const F = full(), k = F.W / Ds.W; let al = alignTo(F, DLG, { s: da.f.s * k, ox: da.f.ox * k, oy: da.f.oy * k }); if (al.sc < WSURE) { const x = findWin(F, DLG); if (x.sc > al.sc) al = x; }
    const res = readShotSA(F, al, st.ltab === 'd'); if (res.found < 6) { WATCH.why = 'none'; return; }
    if (st.ltab === 'd') { const k = dvShot(res, { ping: true }); WATCH.view = k >= 0 ? { k, d: 1 } : null; if (k < 0) WATCH.why = 'small'; WATCH.cur = k >= 0 && res.C.concat(res.M).some((c) => !c.id) ? { t: 'deck', C: res.C, M: res.M, rd: k, f: res.f, sig: '', k, end: Date.now() + 9000 } : null; return 'deck'; }
    watchKeep('deck', res.C, res.f, '', searchDeck(res.C, { ping: true, force: o.force }));
    return 'deck';
  }
  /* [지금 화면 읽기]·C 키: 화면이 움직이는 중이든 방금 본 화면이든 지금 화면을 바로 판별 */
  async function watchNow() {
    if (!WATCH.on) { flash('화면 인식이 꺼져 있습니다. 모니터 아이콘을 눌러 게임 창을 공유해 주세요.'); return; }
    const my = WATCH.nowN = (WATCH.nowN || 0) + 1, t = Date.now(); WATCH.now = true; WATCH.err = null; live(); blink('go'); /* 읽는 도중에 또 눌러도 표시가 다시 켜지고, 끝난 뒤 한 번 더 읽음 */
    await watchNow1(); await nap(Math.max(0, 400 - (Date.now() - t)));
    if (my !== WATCH.nowN || !WATCH.on) return; WATCH.now = false; live(); blink(WATCH.liveK || 'i');
  }
  /* C 표시: 상태 창 맨 위 줄(과 사이트의 상태 줄)이 읽는 동안 파랗게, 끝나면 결과 색으로 번쩍. 결과 글이 앞과 같아도 새로 읽은 것을 알 수 있음 */
  function blink(k) {
    const w = WATCH.pip; [w && !w.closed && w.document.getElementById('h'), $('#lg-st')].forEach((e) => { if (!e) return; e.classList.remove('bk-go', 'bk-ok', 'bk-w', 'bk-i'); void e.offsetWidth; e.classList.add('bk-' + k); });
  }
  /* 화면에 '읽는 중'이 실제로 그려진 뒤에 읽기 시작(읽는 동안은 화면이 멈춤) */
  const painted = () => { const w = WATCH.pip && !WATCH.pip.closed ? WATCH.pip : window; return Promise.race([new Promise((res) => w.requestAnimationFrame(() => w.requestAnimationFrame(res))), nap(80)]); };
  function watchNow1() { return WATCH.q1 || (WATCH.q1 = watchNow2()); }
  async function watchNow2() {
    await painted(); while (WATCH.busy && WATCH.on) await nap(15); WATCH.q1 = null; if (!WATCH.on) return; WATCH.busy = true; let got = null; /* 자동으로 읽는 중이면 끝난 뒤 이어서 */
    try {
      got = await watchGrab(); if (!got) { watchLog('게임 화면이 안 들어옵니다. 게임 창을 띄워 주세요.', false, 'w'); return; }
      const src = got.img; WATCH.hint.t = 0; WATCH.lastRes = ''; WATCH.cur = null;
      const r = watchClassify(frameOfSrc(src, dsW(src)), () => frameOfSrc(src, 3840), { force: true });
      if (!r) watchLog(st.ltab === 'r' ? '전투 기록 창이 안 보입니다.' : '대전 화면이 안 보입니다.', false, 'w');
    } catch (e) { watchLog('화면을 읽다 문제가 생겼습니다: ' + (e && e.message || e), false, 'w'); }
    finally { if (got && got.own && got.img.close) got.img.close(); WATCH.busy = false; live(); }
  }
  const isC = (e) => (e.code === 'KeyC' || /^[cCㅊ]$/.test(e.key)) && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat; /* 한글 상태에서는 key가 'Process'로 와서 자판 위치로도 봄 */
  document.addEventListener('keydown', (e) => {
    if (!isC(e)) return;
    if (!canWatch()) return;
    const t = document.getElementById('tab-arena'), a = document.activeElement;
    if (!t || !t.classList.contains('on') || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || (a && a.isContentEditable)) return;
    e.preventDefault(); watchNow();
  });
  /* 휴대폰: 안드로이드 브라우저는 화면 공유를 지원하지 않음(예전 버전은 함수만 있고 항상 거절). 아이폰은 iOS 27부터 Safari에 있지만 게임으로 넘어가면 꺼짐 → 휴대폰에서는 버튼을 숨김.
     둘 다 되는 방법: 스크린샷·화면 녹화 불러오기, 복사한 스크린샷 붙여넣기 · 안드로이드 앱(홈 화면에 추가)은 스크린샷 '공유' 목록에 뜸(sw.js) */
  const PHONE = /Android|iPhone|iPad|iPod|Mobile/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const canWatch = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !PHONE;
  const canPaste = () => PHONE && !!(navigator.clipboard && navigator.clipboard.read);
  let flashT = 0; function flash(m) { blMsg = m; const e = $('#lg-st'); if (e) e.textContent = m; clearTimeout(flashT); flashT = setTimeout(() => { if (blMsg !== m) return; blMsg = ''; const x = $('#lg-st'); if (x) x.textContent = WATCH.on ? stLine() : ''; }, 6000); }
  /* 상태 창을 먼저 다 연 다음 공유할 화면을 고르게 함. 고르는 동안 상태 창이 열리면 Chrome이 공유를 취소해 버림(159에서 확인). 창이 늦으면 기다리지 않고 닫음 */
  let pipNo = false;
  async function pipFirst(open, close) { if (pipNo || !window.documentPictureInPicture) return; let late = false; const p = open(); await Promise.race([p, new Promise((res) => { setTimeout(() => { late = true; res(); }, 1500); })]); if (late) p.then(close); }
  const shareErr = (e) => { if (e && e.name === 'InvalidStateError' && !pipNo) { pipNo = true; return '화면 공유를 한 번 더 눌러 주세요.'; } return e && e.name === 'NotAllowedError' ? '화면 공유를 취소했습니다.' : '화면을 공유하지 못했습니다. (' + (e && e.name || '?') + ')'; };
  async function watchStart() {
    const md = navigator.mediaDevices;
    if (!md || !md.getDisplayMedia) { watchLog('이 브라우저는 화면 공유를 지원하지 않습니다. 스크린샷이나 화면 녹화를 넣어 주세요.'); return; }
    if (WATCH.ask || WATCH.stream || AN.ask) return; WATCH.ask = true; if (AN.sh) AN.sh.stop(); await pipFirst(() => pipOpen(true), pipClose); /* 화면 공유는 한 번에 하나만 */
    let stream; try { stream = await md.getDisplayMedia({ video: { frameRate: 5 }, audio: false, selfBrowserSurface: 'exclude', surfaceSwitching: 'exclude' }); } catch (e) { pipClose(); watchLog(shareErr(e)); return; } finally { WATCH.ask = false; }
    try { if (typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { /* 알림 권한은 선택 */ }
    const tr = stream.getVideoTracks()[0]; if (!tr) { stream.getTracks().forEach((t) => t.stop()); pipClose(); return; }
    WATCH.stream = stream; try {
    WATCH.cap = typeof ImageCapture !== 'undefined' ? new ImageCapture(tr) : null;
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = stream; if (PHONE) { v.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none'; document.body.appendChild(v); } v.play().catch(() => {}); WATCH.video = v; /* iOS는 화면에 붙어 있는 영상만 재생 */
    if (typeof MediaStreamTrackProcessor !== 'undefined') { /* 마지막 프레임 하나만 들고 있음(이전 것은 바로 닫음) */
      try {
        WATCH.clone = tr.clone(); const rd = new MediaStreamTrackProcessor({ track: WATCH.clone }).readable.getReader(); WATCH.reader = rd;
        (async () => { for (;;) { const { value, done } = await rd.read(); if (done) break; if (WATCH.reader !== rd) { value.close(); break; } const old = WATCH.frame; WATCH.frame = value; if (old) old.close(); } })().catch(() => {});
      } catch (e) { WATCH.reader = null; }
    }
    tr.addEventListener('ended', () => { if (WATCH.stream === stream) watchStop('화면 공유가 끝나 인식을 멈췄습니다.'); });
    loadPorts(); await nameFont(); lnWarm(); if (WATCH.stream !== stream) return; /* 준비하는 사이에 멈춤 */ /* 초상화는 비슷한 이름을 가릴 때만 쓰므로 기다리지 않음 */
    if (window.doroAccount && window.doroAccount.hold) window.doroAccount.hold(true);
    WATCH.on = true; WATCH.prev = WATCH.seen = WATCH.cur = WATCH.view = null; WATCH.why = ''; WATCH.noT = 0; WATCH.stT = Date.now(); WATCH.changed = true; WATCH.lastRes = '';
    try { WATCH.worker = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},' + TICK + ')'], { type: 'text/javascript' }))); WATCH.worker.onmessage = watchTick; }
    catch (e) { WATCH.worker = { terminate: clearInterval.bind(null, setInterval(watchTick, TICK)) }; }
    watchLog('인식을 시작했습니다' + (tr.label ? ': ' + tr.label.slice(0, 40) : '') + '. 이 탭은 닫지 말고 뒤로 두면 됩니다.');
    } catch (e) { if (WATCH.stream === stream) watchStop(shareErr(e)); } /* 시작하다 오류가 나도 공유가 남지 않게 */
  }
  /* ---------- 상태 창: Chrome·Edge 문서 PIP(항상 위에 떠 있는 작은 창) ----------
     게임 위에서 인식 결과를 바로 보게 함. 창 안의 버튼·C 키로 지금 화면 읽기 */
  const BLINK = '@keyframes bkg{from{background:#2b8fe0;color:#fff}to{background:#1f5f96;color:#fff}}@keyframes bko{0%,45%{background:#23a55a;color:#fff}}@keyframes bkw{0%,45%{background:#c47a00;color:#fff}}@keyframes bki{0%,45%{background:#4a5568;color:#fff}}.bk-go,.bk-go #n{animation:bkg .35s infinite alternate}.bk-ok,.bk-ok #n{animation:bko 1.4s}.bk-w,.bk-w #n{animation:bkw 1.4s}.bk-i,.bk-i #n{animation:bki 1.4s}.bk-go #n,.bk-ok #n,.bk-w #n,.bk-i #n{background:none!important}';
  const PIP_CSS = '*{box-sizing:border-box}html,body{margin:0;background:#14171d;color:#e8edf6;font:13px/1.35 "Malgun Gothic","Apple SD Gothic Neo",sans-serif}body{padding:10px;display:flex;flex-direction:column;gap:8px}button{font:inherit;color:inherit;cursor:pointer}'
    + BLINK + '#h{display:flex;align-items:center;gap:8px;height:30px;margin:-4px -4px 0;padding:0 8px;border-radius:8px}#n{flex:1;font-weight:700;word-break:keep-all}#n.lg{font-size:11.5px;line-height:1.2}#n.go{color:#5ab8ff}#n.w{color:#ffb02e}#n.ok{color:#2fe06a}#c{color:#9aa5b8;font-size:12px;white-space:nowrap}'
    + '#d{display:grid;gap:6px}#d.old{opacity:.45}.r{display:grid;grid-template-columns:34px repeat(5,1fr);gap:4px;padding:4px;border-radius:10px;background:#1d2129}.r.w{background:#1c3a2b}.r.l{background:#3a2329}.r>small{align-self:center;text-align:center;font-size:12px;color:#9aa5b8}.r>small b{display:block;font-size:14px;color:#e8edf6}.r.w>small b{color:#2fe06a}.r>small button{display:block;margin:4px auto 0;padding:3px 6px;border:1px solid #ffb02e;border-radius:8px;background:none;color:#ffb02e;font-weight:700}'
    + '.p{display:block;min-width:0;padding:0;border:0;background:none;text-align:center;--cw:calc((100vw - 86px)/5)}.p .pk{touch-action:auto;transform:none}.p .pk-nm,.pk .pk-co{display:none}.p em{display:block;margin-top:2px;font-size:11px;line-height:1.2;font-style:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.p.dead .pk{filter:grayscale(1) brightness(.6)}'
    + '.p.wait .pk{animation:g .8s infinite alternate}@keyframes g{from{opacity:.45}to{opacity:.9}}.p.ask .pk{outline:2px dashed #ffb02e;border-radius:6px}.p.ask em{color:#ffb02e;font-weight:700}.p.ask.on .pk{outline-style:solid;box-shadow:0 0 10px #ffb02e}'
    + '#f{--cw:calc((100vw - 86px)/5*.85);display:grid;grid-template-columns:minmax(0,1fr) repeat(4,var(--cw));gap:6px;align-items:center;min-height:var(--rh);padding:0 8px;border-radius:10px;border:1px solid #ffb02e}#f:empty{display:none}.r{min-height:var(--rh)}body{--rh:calc((100vw - 86px)/5*1.79 + 23px)}.r.off{display:none}.p.gh{opacity:.3}#f .p{display:grid;justify-items:center}#f .p em{max-width:100%}#f .p:hover .pk{outline:2px solid #ffa31a;border-radius:6px}#f .q{display:grid;gap:6px;min-width:0}#f .q img{max-width:100%;max-height:26px;border-radius:4px}#f input{width:100%;min-width:0;padding:5px 8px;border:1px solid #3a4150;border-radius:8px;background:#14171d;color:#e8edf6;font:inherit}'
    + '#b{display:flex;gap:6px}#b button{flex:1;border:1px solid #3a4150;background:#1d2129;border-radius:8px;padding:6px 8px}#b button:hover{border-color:#ffa31a}#b button.go{background:#1f5f96;border-color:#5ab8ff}#b button:disabled{opacity:.45;cursor:default}';
  /* 창 높이를 내용에 맞춤(늘리기·줄이기). 이 창이나 사이트를 누른 직후가 아니면 브라우저가 막으므로 누를 때마다 다시 맞춤 */
  const PIPK = 'dsarena-pip', PIPH = { r: 352, s: 224 };
  function pipFit() {
    const w = WATCH.pip; if (!w || w.closed || !w.document.body) return; const d0 = Math.ceil(w.document.body.offsetHeight) - w.innerHeight, ok = Math.abs(d0) < 12;
    if (Math.abs(d0) > 3) { try { w.resizeBy(0, d0); } catch (e) { /* 누른 직후가 아님 */ } }
    try { localStorage.setItem(PIPK, ok ? (st.ltab === 'r' ? 'r' : 's') : ''); } catch (e) { /* 저장 불가 */ }
  }
  function pipClose() { const w = WATCH.pip; WATCH.pip = null; if (w && !w.closed) { try { w.close(); } catch (e) { /* 무시 */ } } }
  function pipHead(d, css) {
    const st0 = d.createElement('style'); pkRaw(ALL[0]); /* 카드 모양(.pk) 스타일은 사이트 것을 그대로 옮김 */
    let pc = ''; for (const x of document.styleSheets) { try { for (const r of x.cssRules) if (/(^|[\s,])\.pk[\s.{:-]|keyframes pk/.test(r.cssText.slice(0, 120)) && !/^[.#](rd|hv|pp|ar)/.test(r.cssText)) pc += r.cssText; } catch (e) { /* 다른 사이트 스타일 */ } }
    const bs = d.createElement('base'); bs.href = document.baseURI; d.head.appendChild(bs); st0.textContent = pc + PIP_CSS + css; d.head.appendChild(st0);
  }
  async function pipOpen(quiet) {
    const P = window.documentPictureInPicture;
    if (!P) return;
    if (WATCH.pip && !WATCH.pip.closed) { try { WATCH.pip.focus(); } catch (e) { /* 무시 */ } return; }
    const md = st.ltab === 'r' ? 'r' : 's'; /* 창 크기는 누른 직후에만 바꿀 수 있어 처음부터 딱 맞게 엶. 지난번에 알맞은 크기로 닫았으면 그 자리·크기를 그대로 씀(Chrome이 기억함) */
    let w, fit = ''; try { fit = localStorage.getItem(PIPK) || ''; } catch (e) { /* 저장 불가 */ }
    try { w = await P.requestWindow({ width: 360, height: PIPH[md], preferInitialWindowPlacement: fit !== md, disallowReturnToOpener: true }); } catch (e) { if (!quiet) watchLog('상태 창을 열지 못했습니다: ' + (e && e.message || e)); return; }
    WATCH.pip = w; const d = w.document;
    d.title = 'DOROSYNC 인식';
    pipHead(d, '');
    d.body.innerHTML = '<div id="h"><span id="n"></span><span id="c"></span></div><div id="d"></div><div id="f"></div><div id="b"><button type="button" data-p="now" title="이 창을 한 번 누르면 C 키로도 읽습니다">지금 읽기 (C)</button><button type="button" data-p="stop">끝내기</button></div>';
    d.body.addEventListener('click', (e) => { const fx = e.target.closest('[data-bl-sug],[data-bl-win],[data-sask],[data-dsk]'); if (fx) { pipFix(fx); return; } const sl = e.target.closest('[data-sel]'); if (sl) { WATCH.sel = sl.dataset.sel; pipLive(liveBoard()); return; } const b = e.target.closest('[data-p]'); if (!b) return; if (b.dataset.p === 'now') watchNow(); else if (b.dataset.p === 'stop') watchStop(); });
    d.addEventListener('click', () => pipFit()); w.addEventListener('resize', () => pipFit());
    d.addEventListener('input', pipFind);
    d.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') { if (e.key === 'Enter' && !e.isComposing) { const v = e.target.value.trim(), id = v && tokOf(v), p1 = v && d.querySelector('#f .p'); if (id && id[0] !== '?') pipSet(e.target.dataset.at, id); else if (p1) pipFix(p1); else e.target.select(); } return; } if (isC(e)) { e.preventDefault(); watchNow(); } });
    ['focus', 'blur'].forEach((n) => w.addEventListener(n, pipPaint));
    w.addEventListener('pagehide', () => { if (WATCH.pip !== w) return; WATCH.pip = null; if (WATCH.on || WATCH.stream) watchStop(); }); /* X로 닫으면 화면 공유도 끝냄 */
    WATCH.askK = null; pipPaint(); live();
  }
  /* 상태 창에서 헷갈린 칸 고치기: 마지막 칸까지 고르면 바로 기록 */
  function pipDone(k) { const q = BLQ[k]; if (q && !q.added && !q.dup && q.win && q.L.every(Boolean) && q.R.every(Boolean)) { blCommit(q, false); blSay(q); renderLog(); } live(); }
  function pipFix(b) { if (b.dataset.dsk) { dskPick(b.dataset.dsk); live(); return; } const m = /^(\d+)/.exec(b.dataset.blSug || b.dataset.blWin || ''); if (b.dataset.blSug || b.dataset.blWin) { blClick(b); pipDone(+m[1]); } else if (b.dataset.sask) { saskPick(b); live(); } }
  function pipSet(at, id) { if (at[0] === 'v') dskPick(at.slice(1, 3) + ':' + at[3] + ':' + id); else if (at[0] === 'd') saskPick({ dataset: { sask: at.slice(1, -1) + ':' + at.slice(-1) + ':' + id } }); else { const m = /^(\d+)([LR])(\d)$/.exec(at), q = m && BLQ[+m[1]]; if (!q) return; q[m[2]][+m[3]] = id; q.cells[m[2]][+m[3]].how = 'user'; renderLog(); pipDone(+m[1]); } live(); }
  function pipCard(id, cls, attr) { const n = id && id[0] !== '?' ? E.get(id) : null, T = attr ? 'button type="button" ' + attr : 'span'; return '<' + T + ' class="p ' + cls + '" title="' + esc(n ? n.ko : '') + '">' + (pkRaw(n) || askCard()) + '<em>' + esc(nameOf(id)) + '</em></' + (attr ? 'button' : 'span') + '>'; }
  const pipSug = (L) => L.slice(0, 4).map((id) => pipCard(id, '', WATCH.selC.key + esc(id) + '"')).join('');
  /* 이름을 치면 후보 4명을 바꿈: 똑같은 이름·별명 → 그 글자로 시작하는 이름 → 별명 → PvP 티어 순, 이미 그 덱에 있는 니케는 뺌. 비우면 처음 후보 */
  function pipFind(e) {
    const c = WATCH.selC, f = e.target.closest('#f'); if (!c || !f) return; const g = (n) => { const k = c.sug.indexOf(n.id); return k < 0 ? 99 : k; };
    const F = nkFind(ALL.filter((n) => c.ids.indexOf(canon(n.id)) < 0), e.target.value, (a, b) => g(a) - g(b)), L = F ? F.map((n) => n.id) : c.sug; /* 똑같이 맞으면 화면에서 읽은 후보 먼저 */
    if (!L.length && e.isComposing) return; /* 받침이 잠깐 붙은 글자(노아 → 농)에서 후보가 사라지지 않게 */
    f.querySelectorAll('.p').forEach((x) => x.remove()); f.insertAdjacentHTML('beforeend', pipSug(L));
  }
  function pipLive(b) {
    const w = WATCH.pip; if (!w || w.closed) return; const d = w.document, n = d.getElementById('n'), D = d.getElementById('d'), f = d.getElementById('f'); if (!n || !f) return;
    const t = WATCH.live || ''; if (n.textContent !== t) n.textContent = t; n.className = (WATCH.liveK || '') + (t.length > 22 ? ' lg' : ''); const reg = st.ltab === 'r';
    const A = b && !b.old ? b.rows.reduce((a, r) => a.concat(r.C.filter((c) => c.ask)), []) : [], sel = A.find((c) => c.at === WATCH.sel) || A[0], nowin = b && !b.old && b.q && !b.lock && !b.q.win;
    const key = b ? [b.id, b.old, nowin, sel && sel.at].concat(b.rows.map((r) => r.win + r.C.map((c) => c.id || (c.ask ? '?' + c.sug : '-')).join())).join('|') : 'none' + reg; if (key === WATCH.askK) return; WATCH.askK = key; /* 바뀔 때만 다시 그림(입력 중인 글자가 지워지지 않게) */
    D.className = b && b.old ? 'old' : '';
    /* 기다리는 동안은 빈 칸. 고르는 칸(#f)은 다른 줄 자리에 넣어 창 높이가 늘 같음 */
    D.innerHTML = !b ? (reg ? [VSI(0), VSI(1)] : st.ltab === 'd' ? ['상대', '내 덱'] : ['상대']).map((t) => '<div class="r"><small>' + t + '</small>' + ('<span class="p gh">' + askCard() + '<em>&nbsp;</em></span>').repeat(5) + '</div>').join('') : b.rows.map((r) => '<div class="r ' + r.win + (sel && (b.rows.length < 2 || r.C.indexOf(sel) < 0) ? ' off' : '') + '"><small>' + r.t + (r.win ? '<b>' + (r.win === 'w' ? '승' : '패') + '</b>' : nowin ? '<button type="button" data-bl-win="' + b.k + r.sd + '">승</button>' : '') + '</small>' + r.C.map((c) => (c.id ? pipCard(c.id, c.dead ? 'dead' : '') : c.ask ? '<button type="button" class="p ask' + (c === sel ? ' on' : '') + '" data-sel="' + c.at + '">' + askCard(c.pt) + '<em>고르기</em></button>' : '<span class="p ' + (b.old ? '' : 'wait') + '">' + askCard(c.pt) + '<em>' + (b.old ? '?' : '…') + '</em></span>')).join('') + '</div>').join('');
    WATCH.selC = sel ? { key: sel.key, sug: sel.sug, ids: b.rows.find((r) => r.C.indexOf(sel) >= 0).C.map((c) => c.id).filter(Boolean).map(canon) } : null;
    f.innerHTML = !sel ? '' : '<div class="q">' + (sel.nm ? '<img alt="" src="' + sel.nm + '">' : '') + '<input type="text" placeholder="이름·초성" aria-label="니케 이름·초성" data-at="' + sel.at + '"></div>' + pipSug(sel.sug);
    pipFit();
  }
  function pipPaint() {
    const w = WATCH.pip; if (!w || w.closed) return; const d = w.document, c = d.getElementById('c'); if (!c) return;
    const pend = BLQ.filter(openQ).length; c.textContent = '기록 ' + (WATCH.added || 0) + '판' + (pend > 1 ? ' · 확인 ' + pend : '');
    const nb = d.querySelector('[data-p=now]'); if (nb) { nb.classList.toggle('go', !!WATCH.now); const t = d.hasFocus() ? '지금 읽기 (C)' : '지금 읽기'; if (nb.textContent !== t) nb.textContent = t; } /* C는 이 창이 선택돼 있을 때만 들으므로 그때만 (C)를 보임 */
    const sb = d.querySelector('[data-p=stop]'), np = pendN(), s = np ? '끝내고 올리기 (' + np + ')' : '끝내기'; if (sb && sb.textContent !== s) sb.textContent = s;
    d.querySelectorAll('#b button').forEach((b) => { b.disabled = !WATCH.on; });
  }
  function watchStop(msg) {
    WATCH.on = false; WATCH.now = false; blink('x'); pipClose(); if (window.doroAccount && window.doroAccount.hold) window.doroAccount.hold(false);
    const m0 = typeof msg === 'string' ? msg : '인식을 멈췄습니다.', np = pend().length; if (np) flushUp().then((n) => { if (!WATCH.on) watchLog(n < 0 ? np + '판을 아직 못 올렸습니다. 다음에 다시 올립니다.' : m0 + ' ' + np + '판을 올렸습니다.'); });
    if (WATCH.worker) { WATCH.worker.terminate(); WATCH.worker = null; }
    if (WATCH.stream) WATCH.stream.getTracks().forEach((t) => t.stop());
    if (WATCH.reader) { WATCH.reader.cancel().catch(() => {}); WATCH.reader = null; }
    if (WATCH.clone) { WATCH.clone.stop(); WATCH.clone = null; }
    if (WATCH.frame) { WATCH.frame.close(); WATCH.frame = null; }
    if (WATCH.video) WATCH.video.remove(); WATCH.stream = WATCH.cap = WATCH.video = null;
    watchLog(m0 + (np ? ' ' + np + '판 올리는 중…' : ''));
  }

  /* ---------- 실전기록: 내 PvP 대전 기록 검색 ----------
     기록 { w: 이긴 덱, l: 진 덱, m: 메모, t, s(처음 넣은 기록) } — 덱은 니케 id 목록, 데이터에 없는 니케는 '?이름'.
     검색: 순서 상관없이 검색한 니케가 몇 기 빠졌는지로 같은 조합 → 1기 다름 → 2기 다름.
     저장: localStorage(dorosync-…)라 계정 로그인 시 다른 기기와 함께 동기화됨 */
  const LOGK = 'dorosync-arena-log-v1';
  const LSIDE = { ex: '안 키운 니케' };
  /* 기록에 쓰는 별명 → 니케 이름(데이터의 ko). null = 데이터에 없는 니케 */
  let AL = { 아니스: '아니스 : 스타', SR아니스: '아니스', 센티: '센티', 프바: '프리바티', 리버: '리버렐리오', 베스티: '베스티 : 택티컬 업', 노아: '노아', 트리나: '트리나',
    드레이크빌런: '드레이크 : 그레이트 빌런', 드레이크: '드레이크', 클이든: '메이든 : 아이스 로즈', 세이렌: '리틀 머메이드', 목단: '목단', 홍련: '홍련 : 신살', 헬름: '헬름',
    스화: '스노우 화이트 : 헤비암즈', 자칼: '자칼', 블랑: '블랑', 비스킷: '비스킷', 네온: '네온 : 비전 아이', 루마니: '루마니', 라플: '라플라스 : 얼티밋 히어로', 애라플: '라플라스',
    마리안: '마리안 : 퀸', 신데: '신데렐라', 길티: '길티', 노이즈: '노이즈', 미하라: '미하라 : 본딩 체인', 소다: '소다', 나유타: '나유타', 레후: '레드 후드', 로산나: '로산나',
    브래디: '브래디 : 산타 슈톨렌', 에이드: '에이드 : 에이전트 바니', 마나: '마나', 라푼젤: '라푼젤', 삼푼젤: '라푼젤 : 생츄어리', 푼젤: '라푼젤 : 생츄어리', 플로라: '플로라',
    신: '신데렐라', 센: '센티', 푸바: '프리바티', 트니라: '트리나' };
  /* 사용자 별명 목록(2026-12-13). 앞에서 이미 정한 별명(홍련·라플·신데 등)은 그대로 둠 */
  Object.entries({ '라피 : 레드 후드': '라피', '엠마 : 택티컬 업': '택엠마', '베스티 : 택티컬 업': '택스티', '은화 : 택티컬 업': '택은화', '네온 : 비전 아이': '네네온', '라플라스 : 얼티밋 히어로': '풍플라스 풍플',
    '드레이크 : 그레이트 빌런': '풍드황 풍드끼', '아니스 : 스파클링 서머': '수니스', '아니스 : 스타': '돌니스', '레드 후드': '레드호동 레듀듀', '스노우 화이트 : 헤비암즈': '각스화 각설 수화 백설',
    '신데렐라': '렐루 선데', '신데렐라 : 크리스탈 웨이브': '수렐루 비데', '도로시 : 세렌디피티': '수로시 수도세', '도로시 : 갓데스': '도갓', '홍련': '홍북이', '홍련 : 흑영': '흑련 흑북이', '홍련 : 신살': '홍삼 삼북이 갑북이',
    '리버렐리오': '해파리 버렐리 버렐루 버', '에밀리아': '에밀 에미 애미', '앵커 : 이노센트 메이드': '메앵', '솔린 : 프로스트 티켓': '프솔린', '미하라 : 본딩 체인': '마허라', '마리안 : 퀸': '모앵 모앵이 모엥 모엥이',
    '드레이크': '드끼 드황', '앨리스': '앨끼 핑그림', '소다 : 트윙클링 바니': '바소다' }).forEach(([ko, L]) => L.split(' ').forEach((k) => { if (!(k in AL)) AL[k] = ko; }));
  const TYPO = new Set(['신', '센', '푸바', '트니라']); /* 줄임·오타: 읽기만 하고 표시에는 안 씀 */
  const byKo = {}; ALL.forEach((n) => { byKo[n.ko] = n; });
  const AL0 = Object.assign({}, AL); /* 기본 줄임말. 관리 탭에서 고친 니케(설정 al: 이름 → '줄임말 줄임말 …')는 그 목록으로 통째로 바꿈. 맨 앞이 카드에 보이는 이름 */
  let NICK = {}, NICKS = {}, alSig = null;
  const alCfg = () => { try { return window.doroCfg.get().al || {}; } catch (e) { return {}; } };
  function alApply() {
    const C = alCfg(), sig = JSON.stringify(C); if (sig === alSig) return false; alSig = sig;
    const ks = Object.keys(C).filter((d) => DISP[d]), S = new Set(ks); AL = {}; NICK = {}; NICKS = {};
    Object.keys(AL0).forEach((k) => { const n = byKo[AL0[k]]; if (n && !S.has(dispOf(n))) AL[k] = AL0[k]; });
    ks.forEach((d) => { const L = String(C[d] || '').split(' ').filter(Boolean), ko = E.get(idOfDisp(d)).ko; L.forEach((k) => { AL[k] = ko; }); DISP[d].forEach((n) => { NICK[n.id] = L[0] || d; }); });
    Object.keys(AL).forEach((k) => { const n = byKo[AL[k]]; if (n && !TYPO.has(k)) { if (!NICK[n.id]) NICK[n.id] = k; (NICKS[n.id] = NICKS[n.id] || []).push(k.toLowerCase()); } });
    NIDX = null; INI = {}; canonC.clear(); return true;
  }
  /* 처음 넣어 둔 기록·도움말 예시는 줄임말을 고쳐도 기본 줄임말로 읽음 */
  let BASE = false; function withBase(fn) { const a = AL, b = NIDX, c = INI; AL = AL0; NIDX = null; INI = {}; BASE = true; try { return fn(); } finally { AL = a; NIDX = b; INI = c; BASE = false; } }
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function tokOf(w) {
    w = String(w || '').trim().replace(/(.)\s*\+$/, '$1'); if (!w) return null; /* '헬름+'도 헬름 */
    if (hasOwn(AL, w)) { const n = AL[w] && byKo[AL[w]]; return n ? n.id : '?' + w; }
    const fl = (x) => String(x || '').replace(/[^가-힣A-Za-z0-9]/g, '').toLowerCase(), flat = fl(w); if (!flat) return '?' + w; /* '홍련 : 신살' = '홍련신살' */
    const n = byKo[w] || E.get(w) || ALL.find((x) => fl(x.ko) === flat || fl(x.en) === flat);
    if (n) return n.id;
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
  /* 앞글자 → 될 수 있는 니케 전부, PvP 티어 높은 순(티어가 같으면 기록에 많이 나온 니케 먼저). 거의 안 쓰는 니케는 맨 뒤 */
  let INIS = null; /* INI를 만든 때의 기록 통계. 기록이 바뀌면 다시 만듦 */
  const useS = () => { if (BASE || logClean !== true) return null; const S = deckStats(); return S.own || (S.own = statsOf(S.O)); }; /* 우리 기록만: 옛 시즌 챔피언 아레나까지 세면 자블마비홍의 '마'가 마리안 대신 미하라가 됨 */
  /* 거의 안 쓰는 니케: 기록의 1%도 안 나오고 PvP 티어가 S 이하(새로 나온 SS·SSS 니케는 기록이 없어도 제외) */
  const rare = (id) => { const S = useS(); return !!S && rkOf(E.get(id)) >= 1.5 && (S.nk.get(canon(id)) || { n: 0 }).n < S.N * 0.01; };
  /* 거의 안 쓰는 니케의 두 글자 이름이 자주 쓰는 니케들의 앞글자로도 읽히면(아블 = 아니스+블랑) 앞글자로 읽음. 엠마처럼 앞글자 니케가 같은 이름이면 그대로 */
  function asIni(w) {
    if (!/^[가-힣]{2}$/.test(w)) return false; const id = nameIdx()[w]; if (!id || !rare(id)) return false;
    const a = iniList(w[0])[0], b = a && iniList(w[1]).find((x) => canon(x) !== canon(a)); return !!b && !rare(a) && !rare(b) && E.get(a).ko.indexOf(w) < 0;
  }
  function iniList(ch) {
    const S = useS(); if (S !== INIS) { INI = {}; INIS = S; } if (INI[ch]) return INI[ch];
    const m = {}, hit = (k) => k[0] === ch;
    Object.keys(AL).forEach((k) => { const n = !TYPO.has(k) && hit(k) && AL[k] && byKo[AL[k]]; if (n && !m[canon(n.id)]) m[canon(n.id)] = { id: n.id, al: 0 }; });
    ALL.forEach((n) => { if (hit(n.ko) && !m[canon(n.id)]) m[canon(n.id)] = { id: idOfDisp(dispOf(n)) || n.id, al: 1 }; });
    const L = Object.values(m).map((x) => Object.assign(x, { r: rkOf(E.get(x.id)), n: S ? (S.nk.get(canon(x.id)) || { n: 0 }).n : 0, x: rare(x.id) })).sort((a, b) => a.x - b.x || a.r - b.r || b.n - a.n || a.al - b.al);
    return (INI[ch] = L.map((x) => x.id));
  }
  /* 원칙: 앞글자가 같으면 PvP 티어가 높은 니케. 같은 앞글자를 또 쓰면(다른 덱이어도) 그다음 티어 니케.
     used = 이미 쓴 니케. 검색 덱 전체에서 같은 니케는 한 번만 쓸 수 있음 → 남은 니케가 없으면 null(빈칸) */
  const iniNext = (ch, used) => iniList(ch).find((x) => !used.has(canon(x))) || null;
  function expandWord(w, used, nm) { /* nm = 거의 안 쓰는 니케의 이름도 이름으로 읽기 */
    if (!/^[가-힣A-Za-z]{2,}$/.test(w)) return null;
    const idx = nameIdx(); let skip = false;
    const cut = (all) => { const U = []; let i = 0; while (i < w.length) { let hit = null; for (let len = Math.min(10, w.length - i); len >= 2 && !hit; len--) { const k = w.substr(i, len), id = idx[k]; if (id && !all && asIni(k)) skip = true; else if (id) hit = [id, len]; } if (!hit && !iniList(w[i]).length) return null; U.push(hit ? { id: hit[0] } : { ch: w[i] }); i += hit ? hit[1] : 1; } return U; };
    let U = cut(nm); if (skip && (!U || U.length > 5)) { U = cut(true); skip = false; } if (!U) return null;
    if (w.length === 5 && U.length === 4 && [...w].every((c) => iniList(c).length)) U = [...w].map((ch) => ({ ch })); /* 노아센프헬 = 노·아·센·프·헬 */
    if (U.length < 2 || U.length > 5) return null;
    if (!used) return U; /* 이름으로 쓴 니케만 먼저 살펴볼 때 */
    const out = []; U.forEach((u) => { const id = u.id || iniNext(u.ch, used.all); if (!id) return; const c = canon(id); if (used.has(c)) return; used.add(c); used.all.add(c); out.push(id); });
    out.skip = skip; return out;
  }
  /* 같은 글자로 읽히는, 기록에 실제로 있는 다른 덱(많이 나온 순 3개). 기본값은 위 원칙대로 두고 눌러서 바꾸게 함 */
  function otherReads(w, ids) {
    if (BASE || logClean !== true || !/^[가-힣A-Za-z]{4,}$/.test(w)) return [];
    const me5 = setKey(ids), idx = nameIdx(), nm = new Map(), out = []; Object.keys(idx).forEach((k) => { if (w.indexOf(k) < 0) return; const c = canon(idx[k]); nm.set(c, (nm.get(c) || []).concat(k)); });
    const ini = {}; [...w].forEach((ch) => iniList(ch).forEach((id) => { const c = canon(id); (ini[c] = ini[c] || new Set()).add(ch); }));
    const fit = (i, cs) => { if (i === w.length) return !cs.length; return cs.some((c, k) => { const rest = cs.slice(0, k).concat(cs.slice(k + 1)); return (ini[c] && ini[c].has(w[i]) && fit(i + 1, rest)) || (nm.get(c) || []).some((n) => w.startsWith(n, i) && fit(i + n.length, rest)); }); };
    deckStats().dk.forEach((o) => { if (o.k !== me5 && fit(0, o.k.split(','))) out.push(o); });
    return out.sort((a, b) => b.h - a.h || b.n - a.n).slice(0, 3).map((o) => o.deck);
  }
  /* 글 → 덱 여러 개. 이어 쓴 단어 하나가 한 덱, 띄어 쓴 이름은 5기씩 한 덱 */
  function parseDecks(text) { text = kwFull(text.replace(/[/|]/g, ' / ').replace(/,/g, ' '));
    const decks = [], alt = parseDecks.alt = [], used = new Set(); parseDecks.dup = false; /* 이미 쓴 니케라서 비운 칸이 있음 */ const W = text.replace(/\(.*?\)/g, ' ').replace(/[ㄱ-ㅣ]+/g, '').trim().split(/\s+/).filter(Boolean).map((w) => (w === '¶' ? { w, t: '?', br: 1 } : /^[^가-힣A-Za-z0-9]+$/.test(w) ? { w, t: '?', br: 2 } : { w, t: tokOf(w) })); parseDecks.at = []; /* ¶ = 여기서 덱이 끝남(방어 탭). at = ¶마다 그때까지의 덱 수 */
    if (W.every((x) => x.br || x.w.length > 1 && (x.t[0] === '?' || asIni(x.w)))) W.forEach((x) => { if (!x.br && x.t[0] !== '?') { x.nm = x.t; x.t = '?' + x.w; } }); /* 이름을 띄어 쓴 덱이 아닐 때만 */
    /* used = 이미 넣은 니케, used.all = 거기에 뒤에서 이름으로 쓴 니케까지(앞글자가 그 니케를 먼저 가져가지 않게) */
    used.all = new Set(); W.forEach((x) => { if (x.t[0] !== '?') used.all.add(canon(x.t)); else { x.U = expandWord(x.w); (x.U || []).forEach((u) => { if (u.id) used.all.add(canon(u.id)); }); } });
    /* 덱 유형 이름(앱솔·나유타 덱…). 앞글자·니케 이름으로 읽히는 글(자블·아블비)은 원칙대로 두고, 니케로 읽히지 않을 때만 그 유형에서 많이 쓰는 덱. 다음으로 많이 쓰는 덱들은 '다른 덱인가요?'에 */
    for (let i = W.length - 1; i > 0; i--) if (W[i].w === '덱') { const T = typeBy(W[i - 1].w); W.splice(i, 1); if (T) W[i - 1] = { w: '', t: '?', T }; }
    for (let i = 0; i < W.length; i++) { const bad = (x) => x && !x.br && x.t[0] === '?' && !x.U && !/^[가-힣]$/.test(x.w), n = W[i + 1] && !W[i].br && !W[i + 1].br && (bad(W[i]) || bad(W[i + 1])) && typeBy(W[i].w + W[i + 1].w) ? 2 : bad(W[i]) && typeBy(W[i].w) ? 1 : 0; if (n) W.splice(i, n, { w: '', t: '?', T: typeBy(W[i].w + (n > 1 ? W[i + 1].w : '')) }); }
    let cur = []; const flush = () => { if (cur.length) { decks.push(cur); cur = []; } };
    W.forEach(({ w, t, U, nm, T, br }) => {
      if (br === 2) { if (cur.length > 2) flush(); return; } /* '/'는 덱 구분. 니케 사이에 쓴 것이면 무시 */
      if (br) { flush(); parseDecks.at.push(decks.length); return; }
      if (T) { flush(); const L = typeDecks(T).filter((d) => !d.some((x) => used.has(canon(x)))); if (!L.length) { parseDecks.dup = true; return; } L[0].forEach((x) => { used.add(canon(x)); used.all.add(canon(x)); }); alt[decks.length] = L.slice(1, 4); decks.push(L[0].slice()); return; }
      if (U) { flush(); const u0 = new Set(used); u0.all = new Set(used.all); const ex = expandWord(w, used); if (ex.length < U.length) parseDecks.dup = true; if (!ex.length) return; const as = nm ? [nm] : ex.skip && expandWord(w, u0, true); alt[decks.length] = (as && as.length && setKey(as) !== setKey(ex) ? [[...as]] : []).concat(otherReads(w, ex)).slice(0, 3); decks.push(ex); return; }
      if (t[0] === '?' && /^[가-힣]$/.test(w)) { t = iniNext(w, used.all) || (iniList(w).length ? null : t); if (!t) { parseDecks.dup = true; return; } } /* 띄어 쓴 앞글자: 자 블 마 비 홍 */
      const c = canon(t); if (used.has(c)) { parseDecks.dup = true; return; } used.add(c); used.all.add(c); cur.push(t); if (cur.length === 5) flush();
    });
    flush(); parseDecks.at.push(decks.length); return decks;
  }
  const deckOf = (s) => parseDecks(s)[0] || [];
  function parseLine(l) {
    if (!l || l.indexOf('>') < 0) return null;
    const i = l.indexOf('>'), w = deckOf(l.slice(0, i)), lo = deckOf(l.slice(i + 1));
    if (!w.length || !lo.length) return null;
    return { w, l: lo, m: (l.match(/\((.*?)\)/g) || []).map((x) => x.slice(1, -1).trim()).filter(Boolean).join(', ') };
  }
  /* 초상화 안에 쓰는 이름: 별명, 최대 4글자. 별명이 없거나 더 길면 아래 짧은 이름, 그것도 없으면 앞 4글자 */
  const NM4 = { 아니스: 'SR니스', 미하라: 'SR미하', '네온 : 블루 오션': '수네온', '프로덕트 08': 'P08', '프로덕트 12': 'P12', '프로덕트 23': 'P23', 'iDoll 플라워': '플라워', 'iDoll 썬': '썬', 'iDoll 오션': '오션', '솔져 E.G.': '솔져EG', '솔져 F.A.': '솔져FA', '솔져 O.W.': '솔져OW' };
  const nm4 = (tok) => { const t = nameOf(tok).replace(/\s+/g, ''), n = E.get(tok); return [...t].length <= 4 ? t : (n && NM4[n.ko]) || [...t].slice(0, 4).join(''); };
  const nmIn = (tok) => { const t = nm4(tok); return '<nk-nm class="pk-nm' + ([...t].length > 3 ? ' l4' : '') + '">' + esc(t) + '</nk-nm>'; }; /* <b>가 아닌 이름: 튜토리얼 등의 b 모양(노란 칸·고정 폭)이 이름에 붙지 않게 */
  const cardIn = (raw, tok) => raw.replace(/ title="[^"]*"/g, '').replace(/<b class="pk-nm">.*?<\/b>/, () => nmIn(tok));
  const nameOf = (tok) => { if (tok[0] === '?') return tok.slice(1); const n = E.get(tok); return n ? NICK[n.id] || n.ko : tok; };

  let logClean = false;
  function logGet() {
    let L = null; try { L = JSON.parse(localStorage.getItem(LOGK) || 'null'); } catch (e) { /* 깨진 저장 */ }
    if (!L || !Array.isArray(L.recs)) { if (logClean === 0) return { v: 1, recs: [] }; logClean = 0; const t0 = Date.UTC(2026, 11, 13); L = { v: 1, recs: withBase(() => SEED.split('\n').map(parseLine)).filter(Boolean).map((r, i) => Object.assign(r, { t: t0 + i, s: 1 })) }; logSave(L); logClean = true; }
    if (!logClean) { logClean = true; const n = L.recs.length, h = L.recs.some((r) => 'h' in r); logSave(L); if (L.recs.length === n && !h) { /* 바뀐 것 없음 */ } } /* 예전에 들어간 같은 전투·딜량 값 정리(한 번) */
    return L;
  }
  const recKeyOf = (r) => r.w.join(',') + '>' + r.l.join(',');
  /* 서버에 모인 다른 유저 기록(읽기 전용). 내 기록과 합쳐서 검색 */
  const ARENA_API = 'https://dorosync.bomullee88.workers.dev/arena';
  let SHUS = []; /* 올린 유저 { n 닉네임, pf 니케, fr 테두리 }. 기록의 u가 이 번호 */
  let SHARED = [], sharedAt = 0, shBad = 0, HIDE = new Set(); /* HIDE = 관리자가 지운 전투(다른 브라우저에 남아 있어도 안 보임) */
  const isAdm = () => !!(window.doroAdmin && window.doroAdmin.ok && window.doroAdmin.ok()); /* 버튼을 보일지만 정함. 실제 권한은 서버가 확인 */
  const me = () => (window.doroAccount && window.doroAccount.user) || null;
  /* 로그인돼 있음. 새로고침 직후에는 계정 확인이 1~3초 걸리므로 이 브라우저에 남은 로그인 표시로 먼저 판단(로그아웃하면 account.js가 지움) */
  const signed = () => { if (me()) return true; try { return !!(JSON.parse(localStorage.getItem('dsacct-meta')) || {}).uid; } catch (e) { return false; } };
  async function api(body) {
    let t = ''; try { t = await window.doroAccount.token(); } catch (e) { /* 로그인 안 됨 */ } if (!t) return { ok: false, error: 'login' };
    try { const u = me(); if (u && body.add) { body.nick = u.username || ''; if (window.doroPf) body.prof = window.doroPf.now(); } const r = await fetch(ARENA_API, { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: !!body.add && body.add.length <= UPN }); return await r.json(); } catch (e) { return { ok: false, error: 'network' }; }
  }
  async function sharedLoad() {
    if (window.doroPf) window.doroPf.sync(); /* 내 프로필이 바뀌었으면 서버에 */
    if (Date.now() - sharedAt < 300000) return; sharedAt = Date.now(); let ok = false;
    try { const j = await (await fetch(ARENA_API)).json(); if (j && j.ok && Array.isArray(j.recs)) { ok = true; SHARED = j.recs.filter((r) => Array.isArray(r.w) && Array.isArray(r.l)); SHUS = Array.isArray(j.users) ? j.users : []; HIDE = new Set(Array.isArray(j.hide) ? j.hide : []); if (Array.isArray(j.rs)) { SRS = j.rs.filter((r) => r && okD(r.m) && okD(r.o)); rsQ = null; } renderLog(); } } catch (e) { /* 서버를 못 읽으면 내 기록만 */ }
    if (ok) shBad = 0; else { sharedAt = 0; if (shBad < 4) setTimeout(() => { const e = document.getElementById('tab-arena'); if (!sharedAt && e && e.offsetParent) sharedLoad(); }, 5000 * 3 ** shBad++); } /* 못 받으면 5초·15초·45초·135초 뒤 다시, 그 뒤에는 탭을 다시 열 때 */
    /* 아직 서버에 못 올린 내 기록(로그인 전에 쌓였거나 올리다 실패한 것)을 올림 */
    if (!WATCH.on) await flushUp(); rsSend();
  }
  /* 서버에 올리기: 한 번에 100판씩. 실패하면 false(다음에 다시 올리도록 표시) */
  /* 올리기: 한 판마다 보내지 않고 모아서 한 번에(p = 아직 안 올린 기록, 이 브라우저에는 바로 저장돼 있음).
     화면 인식 중 → 인식을 끝낼 때(그 전이라도 10분 또는 50판마다) · 이미지 → 8초 뒤 · 못 보내고 닫으면 다음에 아레나를 열 때 */
  const UPN = 50; let upT = 0, upB = null, upBad = false; /* upBad: 방금 실패함 → 10분 뒤에만 다시(판마다 다시 보내지 않게) */
  const pend = () => { const L = logGet(); return me() ? L.recs.filter((r) => !r.s && (r.p || !L.up)) : []; };
  let pnC = -1; const pendN = () => (pnC < 0 ? (pnC = pend().length) : pnC); /* 상태 창이 자주 물어보므로 기록이 바뀔 때만 다시 셈 */
  function upSoon() {
    const on = WATCH.on || AN.sh; if (upBad && upT) return; if (on && pend().length >= UPN) { flushUp(); return; } if (upT && on) return;
    clearTimeout(upT); upT = setTimeout(flushUp, on ? 600000 : 8000);
  }
  function flushUp() {
    clearTimeout(upT); upT = 0; if (upB) return upB; const P = pend(); if (!P.length) return Promise.resolve(0);
    return (upB = (async () => {
      const ok = await upload(P), K = new Set(P.map(recKeyOf)); upB = null; upBad = !ok; if (!ok) { if (!upT) upT = setTimeout(flushUp, 600000); return -1; }
      const L = logGet(); L.up = 1; L.recs.forEach((r) => { const k = recKeyOf(r); if (K.delete(k)) delete r.p; }); logSave(L);
      if (K.size) api({ del: [...K] }); /* 보내는 사이 되돌린 기록 */
      if (L.recs.some((r) => r.p)) upSoon(); live(); return P.length;
    })());
  }
  window.addEventListener('pagehide', () => { if (pend().length) flushUp(); });
  let acU = null; window.addEventListener('doroacct', () => { pnC = -1; if (!built) return; anRegs(); if (!WATCH.on && !AN.sh && me()) flushUp(); const u = (me() || {}).uid || ''; if (u !== acU) { acU = u; renderLog(); } }); /* 로그인·로그아웃하면 등록 버튼을 바로 바꿈 */
  async function upload(list) {
    for (let i = 0; i < list.length; i += 100) {
      const j = await api({ add: list.slice(i, i + 100).map((r) => ({ w: r.w, l: r.l, a: r.a || '', v: r.v || 'w' })) });
      if (j && j.error === 'ban') { logNote = '이 계정은 기록 추가가 막혀 있습니다.'; renderLog(); return false; }
      if (!j || !j.ok) return false;
    }
    return true;
  }
  /* 서버 목록에서 내 번호: 이 브라우저(계정)의 기록과 가장 많이 겹치는 유저. 서버는 누구 것인지 알려 주지 않음 */
  function myUp() {
    if (!signed()) return -1; const K = new Set(logGet().recs.filter((r) => !r.s).map(recKeyOf)), c = {}; let all = 0, best = -1; if (!K.size) return -1;
    SHARED.forEach((r) => { if (r.u == null || !SHUS[r.u] || !K.has(recKeyOf(r))) return; all++; c[r.u] = (c[r.u] || 0) + 1; if (best < 0 || c[r.u] > c[best]) best = r.u; }); return best >= 0 && c[best] * 2 > all ? best : -1;
  }
  /* 등록 탭 아래: 등록 랭킹(게임의 랭킹 정보 창 모양). UPV: a 전체 · w 이번 시즌 · t 티어표 · s 시즌 보상표.
     티어는 전체 랭킹 순위로 정함(상대평가). 목록에는 50위(다이아 5)까지만 나옴. [이름, 아이콘, 마지막 순위]. 챌린저는 1~10위가 그대로 챌린저 1~10. 기록이 없으면 비기너 */
  /* 시즌: 14일마다 수요일 05:00에 바뀌고 순위대로 싱크칩을 서버가 자동 지급(server/dorosync-worker.js 의 ARS_* 와 같은 값) */
  const ARS_0 = Date.UTC(2026, 11, 28, 20), ARS_1 = Date.UTC(2027, 0, 12, 20), ARS_L = 14 * 864e5, arsOf = (t) => (t < ARS_1 ? 1 : 2 + Math.floor((t - ARS_1) / ARS_L)), arsEnd = (k) => ARS_1 + (k - 1) * ARS_L, arsStart = (k) => (k < 2 ? ARS_0 : arsEnd(k - 1));
  const ARS_PAY = [[3, 30000], [6, 27000], [10, 24000], [30, 20000], [60, 16000], [90, 12000], [120, 8000], [Infinity, 3000]], arsPay = (rk) => ARS_PAY.find((x) => rk <= x[0])[1], I_CHIP = '<i class="ur-ch">' + (window.doroChipSvg ? window.doroChipSvg('b', 22, false, true) : '') + '</i>';
  const leftOf = (ms) => { const m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? d + '일 ' + (h % 24) + '시간' : h ? h + '시간 ' + (m % 60) + '분' : m + '분'; };
  let UPV = 'a', UPB = 'a';
  const UPT = [['챌린저 1~10', 'ch', 10], ['다이아 1', 'di', 15], ['다이아 2', 'di', 20], ['다이아 3', 'di', 30], ['다이아 4', 'di', 40], ['다이아 5', 'di', 50], ['플래티넘 1', 'pl', 70], ['플래티넘 2', 'pl', 90], ['플래티넘 3', 'pl', 120], ['골드 1', 'go', 160], ['골드 2', 'go', 200], ['골드 3', 'go', 250], ['실버 1', 'si', 350], ['실버 2', 'si', 450], ['실버 3', 'si', 600], ['브론즈 1', 'br', 800], ['브론즈 2', 'br', 1000], ['비기너', 'be', Infinity]];
  const upTier = (rk) => (rk <= 10 ? ['챌린저 ' + rk, 'ch', 10] : UPT.find((t) => rk <= t[2])), rkI = (k) => '<img alt="" src="assets/img/rk-' + k + '.webp?v=1">';
  const upAv = (u) => { const P = window.doroPf; return '<span class="ur-av">' + (P ? '<img alt="" loading="lazy" ' + window.doroPt(P.img(u.pf), 55, 1) + '>' : '') + (P && u.fr ? '<img class="f" alt="" loading="lazy" src="' + esc(P.fr(u.fr)) + '" onerror="this.remove()">' : '') + '</span>'; };
  function upData() { /* 유저마다 등록 수(n)·이번 시즌(w)·마지막 등록(t)·순위(rk, 같은 수면 같은 등수)·시즌 순위(wr)·티어(ti) */
    const ss = arsOf(Date.now()), s0 = arsStart(ss), s1 = arsEnd(ss), C = SHUS.map((u, i) => ({ u, i, n: 0, w: 0, t: 0 })); SHARED.forEach((r) => { const x = C[r.u]; if (!x) return; x.n++; if (r.t >= s0 && r.t < s1) x.w++; x.t = Math.max(x.t, r.t || 0); });
    const rank = (L, k, o) => L.forEach((x, i) => { x[o] = i && L[i - 1][k] === x[k] ? L[i - 1][o] : i + 1; }), A = C.filter((x) => x.n).sort((a, b) => b.n - a.n), B = A.filter((x) => x.w).sort((a, b) => b.w - a.w || b.n - a.n);
    rank(A, 'n', 'rk'); rank(B, 'w', 'wr'); A.forEach((x) => { x.ti = upTier(x.rk); }); return { A, B };
  }
  function upHtml(n) {
    const { A, B } = upData(), W = UPV === 'w', info = UPV === 't' || UPV === 's', now0 = Date.now(), mi = myUp(), m = A.find((x) => x.i === mi), P = window.doroPf;
    const head = (t, b) => '<header>' + (info ? '' : rkI('lau')) + '<b>' + t + '</b>' + b + '</header>';
    const sg = (v, t, svg, on) => '<button type="button" data-rkv="' + v + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + (svg ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + svg + '</svg>' : '') + '<b>' + t + '</b></button>';
    if (info) {
      const cur = m ? m.ti[0] : signed() ? '비기너' : '', T = UPV === 't', mr = (m && m.wr) || 0, li = (a, b, on) => '<li' + (on ? ' class="on"' : '') + '><span>' + a + '</span><span>' + b + '</span></li>', nb = (x) => '<b>' + x + '</b>'; let p0 = 0;
      const span = (to) => { const a = p0 + 1; p0 = to; return nb(to === Infinity ? a.toLocaleString() + '위 ~' : a.toLocaleString() + ' ~ ' + to.toLocaleString() + '위'); };
      const rows = T ? UPT.map((t) => li(rkI(t[1]) + nb(t[0]), span(t[2]), t[1] === 'ch' ? /^챌/.test(cur) : cur === t[0])).join('')
        : ARS_PAY.map(([to, d]) => { const a = p0 + 1; return li(span(to), I_CHIP + nb(d.toLocaleString()), mr >= a && mr <= to); }).join('');
      return '<div class="ur">' + head(T ? '티어 정보' : '시즌 보상 정보', '<button type="button" class="ur-x c" data-rkv="' + UPB + '" aria-label="닫기"><span>×</span></button>') + '<div class="ur-p"><div class="ur-th"><b><span>' + (T ? '티어' : '시즌 랭킹') + '</span></b><b><span>' + (T ? '전체 랭킹' : '시즌 종료 보상') + '</span></b></div><ol class="ur-tl' + (T ? '' : ' s') + '" tabindex="0">' + rows + '</ol><div class="ur-sg b">' + sg('t', '티어 정보', '', T) + sg('s', '시즌 종료 보상', '', !T) + '</div></div></div>';
    }
    const L = (W ? B : A).slice(0, 50), rk = (x) => (W ? x.wr : x.rk), ST = ['', 'ST', 'ND', 'RD'];
    const row = (x) => { const r = rk(x); return '<li class="' + (r < 4 ? 'r' + r : '') + (x === m ? ' me' : '') + '"><span class="ur-no">' + (r < 4 ? rkI('m' + r) : '') + '<b>' + r + '</b>' + (r < 4 ? '<sup>' + ST[r] + '</sup>' : '') + '</span>' + upAv(x.u)
      + '<span class="ur-c"><span class="ur-tp">' + '<span class="ur-pl"><span>뉴페이스</span></span>' + '<span class="ur-pw" title="등록한 기록">' + rkI('sw') + '<b>' + x.n + '</b></span></span><b>' + esc(x.u.n) + '</b>' + (!W && x.w ? '<small class="u">이번 시즌 +' + x.w + '</small>' : '<small' + (W ? ' class="u"' : '') + '>' + ago(x.t) + '</small>') + '</span>'
      + (W ? '<span class="ur-wk"><small>RANK ' + x.rk + '</small>' + rkI('pt') + '<b>' + x.w + '</b></span>' : '<span class="ur-t">' + rkI(x.ti[1]) + '<span>' + x.ti[0] + '</span></span>') + '</li>'; };
    /* 내 카드: 순위·등록 수·다음 티어(챌린저는 바로 위 순위)까지 남은 수. 누르면 티어표 */
    let my = ''; if (signed()) {
      const c = m ? m.n : 0, t = m ? m.ti : UPT[UPT.length - 1], q = m && m.rk > 1 && A[(m.rk <= 11 ? m.rk - 1 : UPT[UPT.indexOf(t) - 1][2]) - 1], nx = q ? [q.ti[0], q.n - c] : m ? null : [upTier(A.filter((x) => x.n > 1).length + 1)[0], 1], now = P ? P.now() : {}, on = !W || (m && m.w);
      const tip = W ? (m && m.w ? '<i>보상</i>' + I_CHIP + '<b>' + arsPay(rk(m)).toLocaleString() + '</b>' : '1개만 올려도 보상') : nx && nx[0] !== t[0] ? nx[0] + '까지 ' + nx[1] + '개' : '';
      my = '<div class="ur-me"><span class="ur-n"><b>' + (m && on ? rk(m) : '-') + '</b></span>' + upAv(now.pf ? now : m ? m.u : {}) + '<span class="nm"><b>' + esc((P && P.nick()) || (m && m.u.n) || '지휘관') + '</b></span><span class="ct">' + (W ? '' : rkI('sw') + '<b>' + c + '</b>') + (tip ? '<small' + (W ? ' class="w"' : '') + '>' + tip + '</small>' : '') + '</span><button type="button" class="ur-bx' + (W ? ' w' : '') + '" data-rkv="' + (W ? 's' : 't') + '" title="' + (W ? '시즌 보상 정보' : '티어 정보') + '">' + (W ? rkI('pt') + '<b>' + (m ? m.w : 0) + '</b>' : rkI(t[1]) + '<span>' + t[0] + '</span>') + '</button></div>';
    }
    return '<div class="ur">' + head('등록 랭킹', '<button type="button" class="ur-x" data-rkv="' + (W ? 's' : 't') + '" title="티어·보상 정보" aria-label="티어·보상 정보"><span>?</span></button>') + '<div class="ur-p"><p class="ur-s">' + (W ? 'SEASON ' + arsOf(now0) + '<i>|</i><b>' + leftOf(arsEnd(arsOf(now0)) - now0) + '</b> 남음' : '현재까지 <b>' + n.toLocaleString() + '</b>개 기록이 모였어요!') + '</p>' + (L.length ? '<ol class="ur-l" tabindex="0" aria-label="등록 랭킹">' + L.map(row).join('') + '</ol>' : '<p class="ur-em">' + (W ? '이번 시즌 첫 기록을 올려 보세요' : '첫 기록을 올려 보세요') + '</p>')
      + '<div class="ur-sg">' + sg('a', '전체 랭킹', '<path fill="currentColor" d="M2 4h13v4H2zm15 0h2l3 2-3 2h-2zM2 10h13v4H2zm15 0h2l3 2-3 2h-2zM2 16h13v4H2zm15 0h2l3 2-3 2h-2z"/>', !W) + sg('w', '시즌 랭킹', '<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="6 1.850"/><circle cx="12" cy="12" r="6.500" fill="none" stroke="currentColor" stroke-width="1.500"/><path fill="none" stroke="currentColor" stroke-width="1.800" d="M10.500 15.800V8.500h2a2 2 0 0 1 0 4.200h-2"/>', W) + '</div>' + my + '</div></div>';
  }
  /* 지난 시즌 보상 알림: 서버가 계정에 남긴 arS를 한 번만 보여 줌 */
  function arsNote() {
    const a = window.doroAccount, x = a && a.user && a.doc && a.doc.arS, K = 'dorosync-ars'; if (!x || !+x.k || !+x.d || $('#ar-ssn')) return; const v = a.user.uid + ':' + x.k; try { if (localStorage.getItem(K) === v) return; localStorage.setItem(K, v); } catch (e) { return; }
    const d = document.createElement('div'); d.id = 'ar-ssn'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '시즌 종료 보상'); d.innerHTML = '<div class="ur"><header>' + rkI('lau') + '<b>시즌 ' + +x.k + ' 종료 보상</b></header><div class="ur-p">' + rkI(x.rk < 4 ? 'm' + +x.rk : 'pt') + '<p><b>' + +x.rk + '위</b> 기록 ' + +x.n + '개</p><p class="g">' + I_CHIP + '<b>' + (+x.d).toLocaleString() + '</b></p><button type="button">확인</button></div></div>';
    const off = () => { d.remove(); document.removeEventListener('keydown', esc1); }, esc1 = (e) => { if (e.key === 'Escape') off(); }; d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('button')) off(); }); document.addEventListener('keydown', esc1); document.body.appendChild(d); d.querySelector('button').focus();
  }
  /* 랭킹 목록을 마우스로 잡아 끌기. 놓으면 조금 더 미끄러짐. 끈 뒤의 클릭은 무시 */
  function upDrag(box) {
    let o = null, y0 = 0, s0 = 0, on = false, v = 0, ly = 0, lt = 0, raf = 0; const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    box.addEventListener('pointerdown', (e) => { stop(); if (e.pointerType === 'touch' || e.button) return; const q = e.target.closest('.ur-l,.ur-tl'); if (!q) return; o = q; y0 = ly = e.clientY; s0 = q.scrollTop; lt = e.timeStamp; v = 0; on = false; });
    window.addEventListener('pointermove', (e) => { if (!o) return; const d = e.clientY - y0; if (!on) { if (Math.abs(d) < 4) return; on = true; o.classList.add('dg'); } e.preventDefault(); o.scrollTop = s0 - d; const dt = e.timeStamp - lt; if (dt > 0) { v = 0.6 * v + 0.4 * (ly - e.clientY) / dt; ly = e.clientY; lt = e.timeStamp; } });
    const end = (e) => { if (!o) return; const q = o, was = on; o = null; on = false; q.classList.remove('dg'); if (!was) return; box.dgT = Date.now(); if (e.timeStamp - lt > 80 || !fxOn()) return; let t = performance.now(), y = q.scrollTop; const go = (n) => { const dt = Math.min(40, Math.max(0, n - t)); t = n; y += v * dt; v *= Math.pow(0.996, dt); q.scrollTop = y; if (Math.abs(v) > 0.03 && q.isConnected) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); };
    window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    box.addEventListener('click', (e) => { if (Date.now() - (box.dgT || 0) < 60) { e.preventDefault(); e.stopPropagation(); } }, true); box.addEventListener('dragstart', (e) => e.preventDefault());
    box.addEventListener('keydown', (e) => { const q = e.target.closest('.ur-l,.ur-tl'), k = { ArrowDown: 80, ArrowUp: -80, PageDown: 400, PageUp: -400, Home: -1e6, End: 1e6 }[e.key]; if (!q || !k) return; e.preventDefault(); q.scrollBy({ top: k, behavior: 'smooth' }); });
  }
  let upLast = ''; /* 바뀐 때만 다시 그림(목록을 내려 둔 자리와 그림을 그대로 둠) */
  function upDraw(n) { const el = $('#lg-up'), h = n == null ? '' : upHtml(n); if (h === upLast && el.innerHTML) return; const o = el.querySelector('ol'), y = o && upDraw.v === UPV ? o.scrollTop : 0; upLast = h; upDraw.v = UPV; el.innerHTML = h; const q = el.querySelector('ol'); if (q && y) q.scrollTop = y; else if (q && (UPV === 't' || UPV === 's')) { const c = q.querySelector('.on'); if (c) q.scrollTop = c.offsetTop - q.offsetTop - q.clientHeight / 2; } }
  /* 모든 기록(내 것 + 서버). 바뀌지 않았으면 전에 만든 목록을 그대로 씀(고치지 말 것) */
  let allC = { raw: 0 };
  function logAll() {
    let raw = localStorage.getItem(LOGK); if (allC.raw === raw && raw && allC.sh === SHARED && allC.h === HIDE && allC.hn === HIDE.size) return allC.L;
    const L = logGet().recs.filter((r) => !HIDE.has(recKeyOf(r))), seen = new Set(L.map(recKeyOf)); raw = localStorage.getItem(LOGK);
    SHARED.forEach((r) => { const k = recKeyOf(r); if (seen.has(k) || HIDE.has(k)) return; seen.add(k); L.push(Object.assign({ sh: 1 }, r)); });
    allC = { raw, sh: SHARED, h: HIDE, hn: HIDE.size, L, seen }; return L;
  }
  /* 덱·니케 통계. 니케 5명이 같으면 순서가 달라도 같은 덱.
     dk: 덱 → { deck 가장 많이 이긴 순서, n 판, w 승, a [공격 승, 공격 판], d [방어 승, 방어 판], t 마지막, r 최근 7일 판 }
     nk: 니케 → { id, n, w, a, d, p 자리별 [승, 판] } · co: 두 니케가 한 덱일 때 [승, 판]
     h: 요즘 판 수(우리 기록 + 챔피언 아레나 시즌 42부터)
     vs: '니케>상대 니케' → [승, 판] · lo: 이 덱을 이긴 덱 → 횟수 */
  let dsC = {};
  let dsP = {}; /* 7일 전까지의 기록만으로 낸 통계: 순위 변동 계산용 */
  function deckPrev() { const S = tierStats(); if (dsP.S !== S) { const wk = Date.now() - 7 * 864e5; dsP = { S, P: statsOf(S.R.filter((r) => r.s || (r.t || 0) <= wk)) }; } return dsP.P; }
  function deckStats() { const R = logAll(); return dsC.O === R && dsC.al === alSig ? dsC : (dsC = Object.assign(statsOf(R.concat(cupX())), { O: R })); } /* R = 챔피언 아레나 기록까지 전부, O = 우리 기록만(니케 성능 점수·vs·방덱 3덱 추천에 씀) */
  const CUPT = 42, tierStats = () => { const S = deckStats(); return S.ts || (S.ts = statsOf(S.O.concat(cupX().filter((r) => r.cs >= CUPT)))); }; /* 티어 탭: 우리 기록 + 시즌 42 이후(더 옛날 것까지 세면 요즘 안 쓰는 덱이 1위가 됨. 2026-12-29 사용자 결정) */
  const nAll = () => logAll().length + cupX().length; /* 모인 기록 수 */
  /* '지금 핫한 덱'에서만: 챔피언 아레나 기록은 한 시즌 지날 때마다 비중을 7%씩 낮춤(시즌 44가 1이면 42는 0.86, 37은 0.6, 25는 0.25). 네로처럼 요즘 안 쓰는 니케의 덱이 덜 나오게(2026-12-31 사용자 결정) */
  let csM = 0; const csW = (r) => { if (!r.cs) return 1; if (!csM) csM = Math.max(...cup().map((x) => x.cs)); return Math.pow(0.93, csM - r.cs); };
  function statsOf(R) {
    const dk = new Map(), nk = new Map(), co = new Map(), wk = Date.now() - 7 * 864e5; let n7 = 0;
    R.forEach((r) => { const rec = (r.t || 0) > wk && !r.s; if (rec) n7++; [[r.w, 1], [r.l, 0]].forEach(([d, win]) => {
      const cs = d.map(canon), atk = r.a === 'w' || r.a === 'l' ? (r.a === 'w') === !!win : null, hit = (o) => { o.n++; o.w += win; if (atk !== null) { const x = atk ? o.a : o.d; x[0] += win; x[1]++; } };
      cs.forEach((c, i) => { let o = nk.get(c); if (!o) nk.set(c, o = { id: d[i], n: 0, w: 0, a: [0, 0], d: [0, 0], p: [0, 1, 2, 3, 4].map(() => [0, 0]) }); hit(o); if (d.length === 5) { o.p[i][0] += win; o.p[i][1]++; } for (let j = i + 1; j < cs.length; j++) { const k = c < cs[j] ? c + '|' + cs[j] : cs[j] + '|' + c; const q = co.get(k); if (q) { q[0] += win; q[1]++; } else co.set(k, [win, 1]); } });
      if (d.length !== 5) return; const k = cs.slice().sort().join(','); let o = dk.get(k); if (!o) dk.set(k, o = { k, n: 0, w: 0, a: [0, 0], d: [0, 0], t: 0, r: 0, h: 0, hz: 0, dz: 0, od: new Map(), lo: new Map() }); if (!win && r.w.length === 5) { const lk = setKey(r.w); o.lo.set(lk, (o.lo.get(lk) || 0) + 1); } hit(o); o.t = Math.max(o.t, r.t || 0); if (rec) o.r++; if (!r.cs || r.cs >= CUPT) { o.h++; o.hz += csW(r); } if (atk === false) o.dz += csW(r);
      const ok = cs.join(','), q = o.od.get(ok) || { deck: d, w: 0, n: 0 }; q.w += win; q.n++; o.od.set(ok, q); }); });
    dk.forEach((o) => { o.deck = [...o.od.values()].sort((a, b) => b.w - a.w || b.n - a.n)[0].deck; });
    return { R, al: alSig, dk, nk, co, n7, N: R.length, na: R.filter((r) => r.a === 'w' || r.a === 'l').length };
  }
  const ago = (t) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : m < 10080 ? Math.floor(m / 1440) + '일 전' : new Date(t).toLocaleDateString('ko-KR'); };
  /* ---------- 보유 니케(블라블라링크 연동) ---------- */
  let ownC = { d: null, s: null };
  function owned() { const d = window.doroBL && window.doroBL.data, L = d && d.nikkes; if (ownC.d === L) return ownC.s; ownC = { d: L, s: L && L.length >= 20 ? new Set(L.map((x) => 'c' + x.code)) : null }; return ownC.s; }
  /* '안 키운 니케'. 연동했으면 오버로드 장비가 하나도 없는 니케를 미리 고름. 애장품이 있는 니케는 애장품으로만 봄: 1단계라도 있으면 키운 것(소장품 번호 20만대 = 애장품, 10만대 = 일반 소장품).
     유저가 더 고른 것 = st.ex, 미리 고른 것에서 뺀 것 = st.exn. 미보유와 똑같이, 들어간 덱은 공격 추천에서 순위만 뒤로 보내고, 방덱 추천에서는 키운 니케로 바꾸거나 뺌(defG) */
  let exA = { d: 0, s: new Set() };
  function exAuto() {
    const d = window.doroBL && window.doroBL.data, L = (d && d.nikkes) || null; if (exA.d === L && exA.n === ALL.length) return exA.s; const s = new Set(); exA = { d: L, n: ALL.length, s }; if (!owned()) return s;
    const M = new Map(L.map((x) => [String(x.code), x])); ALL.forEach((n) => { const x = M.get(String(n.bl || nkPic[n.id])); if (x && (/treasure$/.test(n.id) && x.fav ? !(x.fav.tid >= 2e5) : x.parts && !Object.values(x.parts).some((p) => (p || []).some((v) => v > 0)))) s.add(canon(n.id)); });
    return s;
  }
  let exC = { k: null, s: new Set() }; const exSet = () => { const A = exAuto(), k = (st.ex || []).join() + '|' + (st.exn || []).join(); if (exC.k !== k || exC.A !== A) { const o = new Set((st.exn || []).map(canon)); exC = { k, A, s: new Set([...A].filter((x) => !o.has(x)).concat((st.ex || []).map(canon))) }; } return exC.s; };
  /* 아군이 쓰러지면 버스트 게이지를 얻는 니케(로산나)가 있으면 P1은 일부러 안 키운 니케를 넣는 자리이므로 안 키웠어도 셈하지 않음 */
  const bait = (deck) => deck.length === 5 && deck.some((t, i) => i && tgOf((E.get(t) || {}).id || '').some((y) => y[0] === 'gauge' && y.slice(1).some((x) => /^아군이 쓰러지면/.test(x))));
  /* all = 로산나 덱 P1의 안 키운 니케도 셈(방덱 추천을 짤 때: 되도록 한 명도 넣지 않음. 2026-12-31 사용자) */
  /* 연동했을 때 가지고 있지 않은 니케 */
  const noOwn = (t) => { const O = owned(), n = O && E.get(t), c = n && (n.bl || nkPic[n.id]); return !!c && !O.has('c' + c); };
  const lacks = (deck, all) => { const O = owned(), X = exSet(); return O || X.size ? deck.filter((t, i) => { if (X.has(canon(t)) && (i || all || !bait(deck))) return true; return noOwn(t); }) : []; };
  /* ---------- 육성 ----------
     연동한 니케의 전투력·차지 속도 옵션·큐브와, 찾아서 받아온 상대의 육성(st.fo)을 이길 확률·버스트 타이밍·시뮬레이션에 넣음.
     아무것도 모르면 null → 육성을 넣기 전과 똑같은 값. 기록에서 배울 때(bdMute)와 티어 탭에서도 null
     내 쪽 = 공격 탭·vs·분석은 공격 덱, 방어 탭은 방어 덱.
     st.fo = 블라블라링크에서 받아온 상대 { id, area, name, s 싱크로, l 지휘관 레벨, g 유니온, t, nk }. 상대 니케마다의 값을 그대로 씀. st.fn = 찾기 칸에 넣은 { a 서버, n 닉네임, l 지휘관 레벨 } */
  const CBL = [, '명중', '차뎀', '재장전', '탄충', '차속', '장탄', '버충', '체력', '방어력', '회복량', '받댐감', '어시스트', '파츠', '관통', '크래시', '커버', '디바이드'], /* 큐브 번호(tid % 100). 1~14는 공개 자료와 같음(2026-12-31), 15~17은 로스트 섹터 27~29 차례로 짐작한 것 */
    cbNo = (x) => x[15] || { r: 3, c: 5, q: 7, h: 8, d: 11 }[x[4]] || 0, cbImg = (n) => (n > 0 && n < 18 ? '<img class="cbi" alt="" src="assets/img/cube-' + n + '.webp">' : ''), CBT = { 3: 'r', 5: 'c', 7: 'q', 8: 'h', 11: 'd' }, BDZ = { r: 1, p: 0, q: 0 };
  /* 차지 속도 옵션은 줄마다 반올림한 정수 %를 더함. 줄어드는 프레임 = 차지 시간 × %를 반올림한 뒤 짝수로 올림(60f 차지: 2·5·8·11·15·18·21·25·28%마다 2f씩). nikke.top 의 표와 같음 */
  const CHV = [2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6], chF = (p, b) => (p < 2 ? 0 : 2 * Math.ceil(Math.round(b * p / 100) / 2)), CHB = [2, 5, 8, 11, 15, 18, 21, 25, 28];
  const cbLv = (l) => (l >= 7 ? 2 : l >= 3 ? 1 : 0), isCh = (n) => !!n && (n.w === 'RL' || n.w === 'SR') && !NOCH.test(n.id), NOCH = /^c(471|015|811|851)/; /* 차지 속도가 듣지 않거나 확인하지 못한 무기 */
  let bdM = { d: 0 };
  /* 연동 자료 한 명 → [코드, 전투력, 아레나 전투력, 차지 속도 옵션 합, 큐브, 큐브 레벨, 오버로드 장비가 있는지, 레벨, 스킬, 소장품, 오버로드 부위 수, 장비 강화, 돌파, 코어, 옵션, 큐브 번호, 부위별 오버로드 '1101'(머리·몸·팔·다리), 옵션 단계의 합(우월코드 1.2배)]. 상대(st.fo.nk)는 이 모양으로 저장 */
  const favT = (f) => (!f || !f.tid ? '' : f.tid >= 2e5 ? '애장품 ' + (Math.min(2, f.lv || 0) + 1) + '단계' : f.lv > 0 ? (f.tid % 100 >= 2 ? 'SR ' : 'R ') + f.lv : '');
  const bdRow = (x) => { const V = Object.values(x.parts || {}), O = [].concat(...V).filter((v) => v > 0), q = x.eq; return [+x.code, x.combat || 0, x.ac || 0, O.reduce((a, v) => a + (Math.floor(v / 100) % 100 === 10 ? CHV[v % 100 - 1] || 0 : 0), 0), x.cube && x.cube.tid ? CBT[x.cube.tid % 100] || 'o' : '', (x.cube && x.cube.lv) || 0, O.length ? 1 : 0, x.lv || 0, x.sk || 0, favT(x.fav), V.filter((p) => (p || []).some((v) => v > 0)).length, q ? ['head', 'torso', 'arm', 'leg'].map((k) => q[k] || 0) : 0, x.grade || 0, x.core || 0, O.length && window.doroBLSum ? window.doroBLSum(x).slice(0, 8).map((a) => [a.name, Math.round(a.v * 10) / 10, a.k]) : 0, x.cube && x.cube.tid ? x.cube.tid % 100 : 0, ['head', 'torso', 'arm', 'leg'].map((k) => (((x.parts || {})[k] || []).some((v) => v > 0) ? 1 : 0)).join(''), O.reduce((a, v) => a + (v % 100 <= 15 ? v % 100 * (Math.floor(v / 100) % 100 === 5 ? 1.2 : 1) : 0), 0)]; };
  /* 한 사람의 육성: m 니케 → { w 전투력, p, q, cb, r, x 위의 줄 }, ref 가장 잘 키운 25명의 평균 전투력, mid 그중 차지 무기의 차지 속도 가운데 값
     dk = 자주 쓰는 60명의 가운데 니케가 가장 잘 키운 25명보다 약한 만큼(상대의 덱도 그만큼은 섞여 있다고 봄) */
  function bdSide(R, ac, foe) {
    const m = new Map(), T = [], all = foe && R.filter((x) => x[6]).length < 10; /* 상대가 오버로드 장비를 거의 안 꼈으면 모든 니케로 */ R.forEach((x) => { const lv = cbLv(x[5]), o = { w: (ac && x[2]) || x[1], p: x[3] + (x[4] === 'c' ? [1, 2, 2][lv] : 0), q: x[4] === 'q' ? [2.33, 3.5, 4.66][lv] : 0, cb: x[4], x, r: 1 }; m.set('c' + x[0], o); if ((x[6] || all) && o.w > 0) T.push([o, (byCode[x[0]] || [])[0]]); });
    T.sort((a, b) => b[0].w - a[0].w); const P = T.slice(0, 25), ref = P.length >= (all ? 5 : 10) ? P.reduce((a, x) => a + x[0].w, 0) / P.length : 0, ch = P.filter((x) => isCh(x[1])).map((x) => x[0].p).sort((a, b) => a - b), W = T.map((x) => x[0].w).slice(0, 60);
    if (ref) m.forEach((o) => { if (o.w) o.r = o.w / ref; }); return { m, ref, dk: ref ? -Math.log(W[W.length >> 1] / ref) : 0, mid: ch.length ? ch[ch.length >> 1] : 0, cu: R.some((x) => x[4]) };
  }
  const bdAc = (R) => R.filter((x) => x[2] > 0).length >= 0.8 * R.length; /* 아레나 전투력은 거의 모든 니케에 있을 때만 씀(보통 전투력과 섞이지 않게) */
  function bdMe() {
    const d = window.doroBL && window.doroBL.data, L = (d && d.nikkes) || null; if (bdM.d === L && bdM.fo === st.fo && bdM.n === ALL.length) return bdM; const R = owned() ? L.map(bdRow) : [], F = (st.fo && st.fo.nk) || null, ac = (!R.length || bdAc(R)) && (!F || bdAc(F)), A = bdSide(R, ac), B = F ? bdSide(F, ac, 1) : null;
    return (bdM = Object.assign(A, { d: L, fo: st.fo, n: ALL.length, foe: B && B.ref ? B : null, s: (d && d.me && +d.me.synchro) || 0, k: (L ? JSON.stringify([d.at || 0, L.length, Math.round(A.ref)]) : '') + (B ? '#' + st.fo.id + '.' + st.fo.t : '') }));
  }
  let bdOff = 0, bdSd = '', bdFix, bdC = { a: 0 };
  const bdMute = (fn) => { bdOff++; try { return fn(); } finally { bdOff--; } }, bdAs = (sd, fn) => { const o = bdSd; bdSd = sd; try { return fn(); } finally { bdSd = o; } }, bdWith = (c, fn) => { const o = bdFix; bdFix = c; try { return fn(); } finally { bdFix = o; } };
  function bdNow() {
    if (bdFix !== undefined) return bdFix; if (bdOff) return null; const t = bdSd || st.ltab; if (t === 't') return null; const sd = t === 'd' ? 'd' : 's', big = (sd === 'd' ? (st.dv || {}).n : t === 'a' ? 0 : (st.lqs || []).length) === 5 ? 1 : 0, M = bdMe(), X = exSet(), key = sd + big + (t === 'a' ? 'a' : '') + (smR ? 'g' : ''); /* g = 전투 분석이 영상에서 육성 차이를 잰 때 */
    if (bdC.a !== M || bdC.x !== X) bdC = { a: M, x: X }; let c = bdC[key]; if (c !== undefined) return c;
    /* 상대 차지 속도를 모르면: 연동했으면 내 가운데 값과 같다고 봄. 분석은 영상에서 상대의 버스트를 재므로 0 */
    const fp = M.foe ? M.foe.mid : t === 'a' ? 0 : M.mid;
    c = !M.m.size && !M.foe ? null : { s: sd, big, fm: M.foe, mw: M.ref, me: M.m, X, dk: M.dk || 0, on: M.ref && !smR ? 1 : 0, /* 영상에서 잰 차이가 있으면 그것만 씀(두 번 더하지 않게) */ fo: { r: 1, p: fp, q: 0 }, mp: BDZ, k: [key, M.k, fp, X.size, [...X].reduce((a, y) => (a + [...y].reduce((h, z) => (h * 31 + z.charCodeAt(0)) >>> 0, 7)) >>> 0, 0)].join('~') }; return (bdC[key] = c);
  }
  const bdK = () => { const c = bdNow(); return c ? c.k : ''; };
  const bdOf = (id, df) => { const c = bdNow(); return !c ? BDZ : (c.s === 'd') === !!df ? c.me.get(canon(id)) || c.mp : (c.fm && c.fm.m.get(canon(id))) || c.fo; };
  /* 내 니케의 육성 비율(잘 키운 25명 = 1). 없거나 안 키운 니케는 키웠다고 보고 1(화면에는 '안 키움'으로 따로 표시) */
  const bdR = (c, x) => { const k = canon(x), o = c.me.get(k); return o && !c.X.has(k) && o.w ? Math.max(0.3, o.r) : 1; };
  /* 투력 차이로 깎이는 비율: 상대의 84.6%보다 낮으면 능력치가 20% 깎이고, 차이가 더 날수록 커져서 90%까지. 커지는 정도는 공개되지 않아 차이 1%p마다 1%p로 봄 */
  const cpPen = (q) => (q < 0.846 ? Math.min(0.9, 0.2 + 0.846 - q) : 0);
  /* 앞 덱의 육성이 몇 배인지(로그). 상대 육성을 모르면 내 덱이 약할 때만 셈 → 확률이 부풀려지지 않음. 챔피언 아레나(5덱)는 투력 차이로 깎이지 않음 */
  function bdLn(A, B) {
    const c = bdNow(); if (!c || !c.on) return 0; const me = c.s === 'd' ? B : A; if (me.length !== 5) return 0;
    if (c.fm) { /* 두 덱의 전투력을 모두 앎(없는 니케는 그 사람이 자주 쓰는 니케만큼 키웠다고 봄) */
      const fo = c.s === 'd' ? A : B; if (fo.length !== 5 || !c.mw) return 0; let z = Math.log(me.reduce((a, y) => a + bdR(c, y), 0) * c.mw / fo.reduce((a, y) => { const f = c.fm.m.get(canon(y)); return a + (f && f.w ? f.w : c.fm.ref * Math.exp(-c.fm.dk)); }, 0));
      if (!c.big) { const p = cpPen(Math.exp(z)), e = cpPen(Math.exp(-z)); if (p) z += Math.log(1 - p); else if (e) z -= Math.log(1 - e); } z = Math.max(-1.2, Math.min(1.2, z)); return c.s === 'd' ? -z : z;
    }
    /* 상대를 연동하지 않았으면 상대도 나와 비슷하다고 보고, 내 덱이 평소 쓰는 니케보다 약한 만큼만 낮춤(깎임 없음, 20%까지). 싱크로 하나로 상대의 투력을 짐작하지 않음(2026-12-31 사용자) */
    const x = Math.max(-0.2, Math.min(0, Math.log(me.reduce((a, y) => a + bdR(c, y), 0) / 5) + c.dk)); return c.s === 'd' ? -x : x;
  }
  /* 이길 확률(로짓)에 더하는 값. 7.5 = 능력치 배수를 바꿔 가며 408판을 시뮬레이션해 얻은 값(능력치 10% 차이 ≒ 확률 15%p). 전투력을 아는 기록이 없어 실제 전투로 확인한 값은 아님(2026-12-31) */
  const BDB = 7.5, bdG = (A, B) => BDB * bdLn(A, B);
  /* z(육성을 뺀 로짓)와 g(육성으로 더하는 로짓)를 합침. 7.5와 깎이는 정도는 확인하지 못한 값이라, 실제 세기가 가정의 0.5배씩 틀릴 수 있다고 보고 평균 낸 만큼 가운데로 당김.
     가려 둔 3193판으로 따져 보면(2026-12-31) 투력이 20% 차이 날 때 확률 오차가, 실제 세기가 가정과 같으면 0.17 → 0.19, 절반이면 0.54 → 0.44, 1/4이면 0.92 → 0.71. 실제 세기가 가정의 절반을 넘으면 육성을 넣는 쪽이 낫고, 절반보다 약하면 넣지 않는 쪽이 나음 */
  const bdS = (g) => Math.sqrt(1 + Math.PI / 8 * Math.min(16, g * g) / 4), bdMix = (z, g) => (g ? (z + g) / bdS(g) : z);
  /* 시뮬레이션에 넣는 니케마다의 능력치: 덱 평균과의 차이만(덱 전체의 차이는 bdG 가 셈) */
  function bdU(A, B) { const c = bdNow(); if (!c || !c.on) return undefined; const f = (D, fo) => { const R = D.map((x) => { if (!fo) return bdR(c, x); const o = c.fm.m.get(canon(x)); return o && o.w ? Math.max(0.3, o.r) : Math.exp(-c.fm.dk); }), m = R.reduce((a, b) => a + b, 0) / D.length; return R.map((r) => r / m); }; const g = (D) => (c.fm ? f(D, 1) : null); return c.s === 'd' ? [g(A), f(B)] : [f(A), g(B)]; }
  /* 이미 있는 전투: 내가 기록한 것 / 다른 유저가 올렸거나 사이트에 처음부터 있는 것 */
  const DUPT = { me: '이미 기록된 전투입니다.', srv: '이미 서버에 존재하는 기록입니다.' };
  const isMine = (w, l) => { const k = recKeyOf({ w, l }); return logGet().recs.some((r) => !r.s && recKeyOf(r) === k); };
  const hasRec = (w, l) => { logAll(); return allC.seen.has(recKeyOf({ w, l })); };
  /* 기록 넣기(로그인한 유저만): 이 브라우저와 서버에. 돌려주는 값 = 넣은 판 수, -1이면 로그인 필요 */
  function logAdd(list) {
    if (!me()) return -1;
    const L = logGet(), n0 = L.recs.length, t0 = Date.now(), fresh = list.filter((r) => !hasRec(r.w, r.l));
    fresh.forEach((r, i) => L.recs.push({ w: r.w, l: r.l, a: r.a || '', m: r.m || '', v: r.v || '', t: r.t || t0 + i, p: 1 })); logSave(L);
    const n = L.recs.length - n0;
    if (n) upSoon();
    return n;
  }
  /* ---------- 싸운 결과(이겼어요·졌어요) ----------
     추천한 덱으로 실제로 싸운 결과. 전투 기록과 따로 둠(등록 랭킹·티어·전적에는 안 셈). [{ m 내 덱, o 상대 덱, y 1 이김 · 0 짐 · -1 취소, p 추천할 때의 이길 확률(%), t 때, u 아직 안 올림, p0 육성을 뺀 이길 확률 · g 내 투력 ÷ 상대 투력(%)(두 계정을 연동했을 때만. 육성을 넣은 예측이 더 맞는지 나중에 견줄 때 씀. 서버에는 안 올림) }]
     이길 확률을 배울 때 씀: 내 결과는 우리 기록 한 판과 같은 무게, 다른 유저의 결과는 확인할 수 없어 0.3. 진 덱은 그 상대에게 다시 추천하지 않음.
     누르자마자 추천이 바뀌면 남은 덱의 결과를 누를 수 없으므로, 새로 검색하거나 '다른 덱 찾기'·전투 분석을 했을 때만 반영(rsApply) */
  const RSKEY = 'dorosync-arena-res-v1', RSD = 432e5, okD = (d) => Array.isArray(d) && d.length === 5 && d.every((x) => typeof x === 'string' && E.get(x)); let rsC = { raw: null, L: [] }, RSA = null, rsQ = null, SRS = [], rsT = 0;
  function rsGet() { const raw = localStorage.getItem(RSKEY) || ''; if (rsC.raw === raw) return rsC.L; let L = []; try { L = JSON.parse(raw || '[]'); } catch (e) { /* 깨진 저장 */ } rsC = { raw, L: Array.isArray(L) ? L.filter((r) => r && okD(r.m) && okD(r.o)) : [] }; return rsC.L; }
  const rsPut = (L) => { try { localStorage.setItem(RSKEY, JSON.stringify(L.slice(-400))); } catch (e) { /* 용량 초과 */ } }, rsPair = (m, o) => setKey(m) + '>' + setKey(o);
  const rsAt = (L, m, o) => { const k = rsPair(m, o); for (let i = L.length - 1; i >= 0; i--) if (L[i].y >= 0 && rsPair(L[i].m, L[i].o) === k) return i; return -1; };
  const rsNow = (m, o) => { const L = rsGet(), i = rsAt(L, m, o); return i >= 0 && Date.now() - L[i].t < RSD ? L[i] : null; }; /* 12시간이 지나면 새로 싸운 것으로 봄 */
  /* 두 계정을 모두 연동했을 때 내 덱 투력 ÷ 상대 덱 투력(모르면 0) */
  const bdRt = (D, Q) => { const M = bdMe(), f = (m, X) => X.reduce((a, x) => { const o = m.get(canon(x)); return o && o.w && a !== null ? a + o.w : null; }, 0); if (!M.ref || !M.foe) return 0; const a = f(M.m, D), b = f(M.foe.m, Q); return a && b ? a / b : 0; };
  function rsSet(m, o, y, p) { /* y = null이면 취소 */
    const L = rsGet().map((r) => Object.assign({}, r)), c = rsNow(m, o), i = c ? rsAt(L, m, o) : -1;
    if (y === null) { if (i >= 0) { if (L[i].u) L.splice(i, 1); else { L[i].y = -1; L[i].u = 1; } } } else if (i >= 0) { if (L[i].y === y) return; L[i].y = y; L[i].u = 1; } else { const r = { m: m.slice(), o: o.slice(), y, p: Math.round(p) || 0, t: Date.now(), u: 1 }; try { const g = bdRt(m, o); if (g) { r.p0 = Math.round(bdMute(() => vsFull(m, o)) * 100); r.g = Math.round(g * 100); } } catch (e) { /* 계산을 못 해도 결과는 남김 */ } L.push(r); }
    rsPut(L); clearTimeout(rsT); rsT = setTimeout(rsSend, 6000);
  }
  async function rsSend() { /* 서버에 올림. 못 올리면 다음에 아레나를 열 때 다시 */
    clearTimeout(rsT); if (!me()) return; const P = rsGet().filter((r) => r.u).slice(0, 60); if (!P.length) return; const j = await api({ res: P.map((r) => ({ m: r.m, o: r.o, y: r.y, p: r.p, t: r.t })) }); if (!j || !j.ok || j.res === undefined) return;
    const K = new Map(P.map((r) => [r.t, r.y])); rsPut(rsGet().filter((r) => !(r.y < 0 && K.get(r.t) === r.y)).map((r) => { if (K.get(r.t) !== r.y) return r; const x = Object.assign({}, r); delete x.u; return x; }));
  }
  function rsApply() { /* 지금까지의 결과를 이길 확률 계산에 넣음 */
    const L = rsGet().filter((r) => r.y >= 0), sig = L.map((r) => r.t + ':' + r.y).join() + '/' + SRS.length; if (RSA && RSA.sig === sig && RSA.sh === SRS) return; const M = new Map(), lost = new Map(), mine = new Map();
    const put = (m, o, y, g) => { const w = y ? m : o, l = y ? o : m, k = recKeyOf({ w, l }), x = M.get(k); if (x) x.n += g; else if (!hasRec(w, l)) M.set(k, { w, l, a: y ? 'w' : 'l', n: g }); };
    L.forEach((r) => { put(r.m, r.o, r.y, 1); lost.set(rsPair(r.m, r.o), !r.y); const k = r.m.join() + '>' + r.o.join(), c = mine.get(k) || [0, 0]; if (!r.u) c[r.y] = 1; mine.set(k, c); });
    SRS.forEach((r) => { const c = mine.get(r.m.join() + '>' + r.o.join()) || [0, 0], w = r.w - c[1], l = r.l - c[0]; if (w > 0) put(r.m, r.o, 1, 0.3 * w); if (l > 0) put(r.m, r.o, 0, 0.3 * l); }); /* 서버의 합계에는 내 것도 들어 있어 뺌 */
    RSA = { sig, sh: SRS, L: [...M.values()].slice(-400), lost };
  }
  const rsLost = (m, o) => !!(RSA && RSA.lost.get(rsPair(m, o)));
  /* 같은 전투(양쪽 구성과 순서가 모두 같음)는 하나만 남김. 순서가 다르면 다른 전투 */
  function logSave(L) { pnC = -1; const seen = new Set(); L.recs = L.recs.filter((r) => { delete r.h; const k = recKeyOf(r); if (seen.has(k)) return false; seen.add(k); return true; }); try { localStorage.setItem(LOGK, JSON.stringify(L)); } catch (e) { if (!logSave.f) { logSave.f = 1; try { snack('브라우저 저장 공간이 가득 차서 기록을 저장하지 못했습니다'); } catch (er) { /* 화면 준비 전 */ } } } }


  /* 비교용: 같은 니케는 초상화 코드로 */
  const canonC = new Map();
  const canon = (tok) => { let c = canonC.get(tok); if (c === undefined) { c = canon0(tok); canonC.set(tok, c); } return c; };
  const canon0 = (tok) => { if (tok[0] === '?') { const t = tokOf(tok.slice(1)); if (t[0] === '?') return tok; tok = t; } /* 글자로 저장된 이름도 나중에 별명이 생기면 같은 니케로 */ const n = E.get(tok); return n ? (n.bl ? 'c' + n.bl : n.id) : tok; };
  const inDeck = (deck, x) => deck.some((t) => canon(t) === canon(x));
  /* 챔피언 아레나 기록(js/arena-cup.js). 덱 검색·vs·기록 수에 모두 쓰고, 티어 탭에는 시즌 42부터만 씀. 니케 성능 점수에만 안 씀: 섞으면 우리 기록을 맞히는 비율이 70% → 68%로 떨어지고, 대결 기록으로 쓰면 확률 오차가 0.590 → 0.575로 줄어듦(2026-12-29, 633판).
     n = 되풀이된 판 수, cs = 마지막 시즌 */
  const CUPW = 0.7; let cupC = null, cupU = false; /* cupU = 지금 화면에 이 기록을 썼음(출처 표시) */
  function cup() {
    if (cupC) return cupC; const C = window.DORO_ARENA_CUP; if (!C) return (cupC = []);
    const D = C.d.split(' ').map((x) => x.match(/.{4}/g).map((c) => (pickVariant(c) || {}).id)); const B0 = (C.b || '').split(' '), B = B0.length === C.r.split(' ').length ? B0.map((x) => (x === '-' ? null : +x)) : null; /* 미리 계산한 3버스트 시간 차(tools/arena/cup_burst.js) */
    return (cupC = C.r.split(' ').map((x, i) => { const m = /^(\d+)\.(\d+)([wl])(\d*)\.(\d+)$/.exec(x); return { w: D[+m[1]], l: D[+m[2]], a: m[3], n: +m[4] || 1, cs: +m[5], t: 0, bd: B ? B[i] : undefined, i }; }).filter((r) => r.w.every(Boolean) && r.l.every(Boolean)));
  }
  let cupE = null; const cupX = () => cupE || (cupE = [].concat(...cup().map((r) => Array(r.n).fill(r)))); /* 한 판에 하나씩 */
  const nOf = (V) => V.reduce((a, x) => a + (x.r.n || 1), 0); /* 판 수 */
  function logSearch(Q) {
    const out = [[], [], []], qc = Q.map(canon), miss = (d) => { const c = d.map(canon); let n = 0; for (const x of qc) if (c.indexOf(x) < 0) n++; return n; };
    logAll().concat(cup()).forEach((r) => {
      const dw = miss(r.w), dl = miss(r.l); if (r.cs && Math.min(dw, dl) <= Math.min(2, Q.length - 1)) cupU = true;
      if (dw === dl && dw <= 2) { out[dw].push({ r, me: r.w, op: r.l, res: 'm' }); return; } /* 양쪽 다 비슷하면(미러) 한 줄로 */
      if (dw <= 2) out[dw].push({ r, me: r.w, op: r.l, res: 'w' });
      if (dl <= 2) out[dl].push({ r, me: r.l, op: r.w, res: 'l' });
    });
    const ord = { l: 0, m: 1, w: 2 }; /* 검색한 덱을 뚫은 판부터 */
    out.forEach((L) => L.sort((a, b) => ord[a.res] - ord[b.res] || b.r.t - a.r.t));
    return out;
  }
  /* 니케 한 기: 어디서나 니슬렁 탭 카드(포커레이드 카드) 모양. 니슬렁에 없는 니케(SR·R 등)도 아레나 자료로 같은 카드를 만듦 */
  const COR = { 1: '엘리시온', 2: '미실리스', 3: '테트라', 4: '필그림', 5: '어브노멀' }, ELK = { 1: '작', 2: '풍', 3: '철', 4: '전', 5: '수' };
  let dexMap = null;
  function pkRaw(n, label) {
    if (!n || !window.doroRaid || !window.doroRaidData) return '';
    const nn = (t) => String(t || '').replace(/[^가-힣A-Za-z0-9]/g, '');
    if (!dexMap) { const m = {}; try { (window.doroRaidData().list || []).forEach((x) => { if (x.code) m[String(x.code)] = x; m['n:' + nn(x.n)] = x; }); } catch (e) { /* 아직 준비 전 */ } if (Object.keys(m).length) dexMap = m; else return ''; }
    /* 코드로 찾고, 없으면 이름으로(게임 이름이 다른 니케: 리틀 머메이드 = 세이렌) */
    const x = (n.bl && dexMap[String(n.bl)]) || dexMap['n:' + nn(n.ko)] || dexMap['n:' + nn({ '리틀 머메이드': '세이렌' }[n.ko])] || { n: n.ko, c: COR[n.m] || '?', e: ELK[n.e] || '?', w: n.w || '?', b: n.b || 'A', code: n.bl || n.id, img: img(n) };
    try { return window.doroRaid.card(Object.assign({}, x, { cnt: 0, t: '', n: label || x.n })); } catch (e) { return ''; }
  }
  /* 못 읽은 칸: 같은 카드 틀에 화면에서 오린 그림 */
  const askCard = (pt) => '<div class="pk"><div class="pk-in">' + (pt ? '<img class="pk-pt" alt="" src="' + pt + '">' : '') + '</div></div>';
  function pkCard(tok, cls) {
    const n = tok && tok[0] !== '?' ? E.get(tok) : null, nm = nameOf(tok), raw = pkRaw(n);
    return '<span class="ar-pk ' + (cls || '') + '"' + (n ? ' data-nk="' + esc(n.id) + '" title="" aria-label="' + esc(n.ko) + '"' : ' title="' + esc(nm) + '"') + '>' + (cardIn(raw || '', tok) || '<span class="ar-pkf" style="--ec:' + (n ? ELC[n.e] || '#888' : '#888') + '">' + (n && img(n) ? '<img alt="" loading="lazy" src="' + esc(img(n)) + '" onerror="this.remove()">' : '') + '<span class="pk-bt">' + nmIn(tok) + '</span></span>') + '</span>';
  }
  /* 검색한 덱 Q와 견줌: 없던 니케는 이름 칸까지 주황색(df), 같은 니케는 어둡게(sa) */
  const dfDeck = (d, Q) => { const D = d.map((x) => !(Q.length && inDeck(Q, x))), any = D.some(Boolean); return d.map((x, i) => pkCard(x, D[i] ? 'df' : any ? 'sa' : '')).join(''); };
  const teamHtml = (toks, cls, Q) => '<span class="lg-tm ' + cls + '" role="button" tabindex="0" data-lq-set="' + esc(toks.join(',')) + '" title="이 덱으로 검색">' + toks.map((t) => pkCard(t, Q && !inDeck(Q, t) ? 'df' : '')).join('') + '</span>';
  /* 한 판: 공격 덱 → 방어 덱(공격 쪽을 모르면 · 로). 이긴 쪽이 초록. Q: 검색한 덱(없던 니케는 주황 테두리) */
  function battleHtml(r, Q, meIsW, extra) {
    const mark = (d, on) => (Q && on ? Q.map((x) => d.find((t) => canon(t) === canon(x))).filter(Boolean).concat(d.filter((x) => !inDeck(Q, x))) : d);
    const W = teamHtml(mark(r.w, meIsW === true), 'w', meIsW === true ? Q : null), Lz = teamHtml(mark(r.l, meIsW === false), 'l', meIsW === false ? Q : null);
    const atkW = r.a === 'w' || (!r.a && meIsW === false); /* 공격 쪽을 모르면 검색한 덱을 오른쪽에 */
    return '<div class="lg-r">' + (atkW ? W : Lz) + '<span class="lg-ar' + (r.a ? '' : ' un') + '" title="' + (r.a ? '공격 → 방어' : '공격·방어 정보 없음') + '">' + (r.a ? '→' : '·') + '</span>' + (atkW ? Lz : W) + (extra || '') + '</div>';
  }
  function rowHtml(h, Q) {
    const gone = Q.filter((x) => !inDeck(h.me, x)), note = [h.r.cs ? '챔피언 아레나' + (h.r.n > 1 ? ' ' + h.r.n + '판' : '') : '', h.res === 'm' ? '양쪽 다 검색한 덱과 비슷함' : '', gone.length ? '빠짐: ' + gone.map(nameOf).map(esc).join(', ') : '', esc(h.r.m || '')].filter(Boolean).join(' · ');
    return battleHtml(h.r, Q, h.me === h.r.w, note ? '<small class="lg-m">' + note + '</small>' : '');
  }

  let logT = 0, logBuilt = false, logNote = '';
  const TABS = (x) => (x === 'r' || x === 't' || x === 'a' || x === 'd' ? x : 's'); /* 공격 · 방어 · 티어 · 분석 · 등록 */
  const MORE = {}; /* 결과 더 보기: '덱:단계' → 보여 줄 판 수 */
  const E5 = () => [null, null, null, null, null];
  const IC = (d) => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const I_OPEN = IC('<path d="M6 9l6 6 6-6"/>');
  /* 게임 화면의 승패 아이콘(총알·방패)과 SPECIAL·CHAMPION 글자를 보고 직접 그린 그림 */
  const I_BUL = '<svg class="i-mt" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="mt-b" x1="0" y1="0" x2="0" y2="1"><stop class="m1"/><stop class="m3" offset="1"/></linearGradient></defs><g fill="url(#mt-b)"><path d="M1 1.4H14.2L15 2.1H16.6V6.5H15L14.2 7.2H1Z"/><path d="M17.8 2.1C20.4 2.3 22.3 3.1 23.4 4.3C22.3 5.5 20.4 6.3 17.8 6.5Z"/><path d="M1 9.1H14.2L15 9.8H16.6V14.2H15L14.2 14.9H1Z"/><path d="M17.8 9.8C20.4 10 22.3 10.8 23.4 12C22.3 13.2 20.4 14 17.8 14.2Z"/><path d="M1 16.8H14.2L15 17.5H16.6V21.9H15L14.2 22.6H1Z"/><path d="M17.8 17.5C20.4 17.7 22.3 18.5 23.4 19.7C22.3 20.9 20.4 21.7 17.8 21.9Z"/></g></svg>', I_SHD = '<svg class="i-mt" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="mt-s" x1="0" y1="0" x2="0" y2="1"><stop class="m1"/><stop class="m3" offset="1"/></linearGradient></defs><path fill="url(#mt-s)" fill-rule="evenodd" d="M12 .5L22.9 3.1V10.6C22.9 16.8 18.5 21.3 12 23.7C5.5 21.3 1.1 16.8 1.1 10.6V3.1ZM12 2L2.6 4.25V10.6C2.6 16 6.4 20 12 22.1C17.6 20 21.4 16 21.4 10.6V4.25ZM12 3.3L20.1 5.25V10.6C20.1 15.3 16.9 18.8 12 20.7C7.1 18.8 3.9 15.3 3.9 10.6V5.25ZM12 4.8V12H18.65V6.4ZM12 12H5.5C6 15.3 8.3 17.7 12 19.2Z"/></svg>',
    /* 아레나 이름 그림(게임 글꼴 모양). [다음 글자까지, 선]. 첫 글자와 ARENA의 마지막 A만 큼(@ = 큰 A) */
    WDL = { R1: [20.5, 'M3 34V3H10.6L14 6.4V14.8L10.6 18.2H3M8.2 18.2L14.2 34'], S1: [20.5, 'M14 10.5V6.4L10.6 3H6.4L3 6.4V12.6L5.8 15.2L11.2 18.8L14 21.4V27.6L10.6 31H6.4L3 27.6V23.5'], C1: [20.5, 'M14 11V6.4L10.6 3H6.4L3 6.4V27.6L6.4 31H10.6L14 27.6V23'], '@': [22, 'M3 34L9.2 3H12.8L19 34M5.6 24.500H16.4'],
      A: [20, 'M2.6 34L7.4 8.5H9.6L14.4 34M4.6 26.5H12.4'], C: [17, 'M11.5 14.5V11.4L8.6 8.5H5.4L2.5 11.4V28.6L5.4 31.5H8.6L11.5 28.6V25.5'], E: [16, 'M12.5 8.5H2.5V31.5H12.5M2.5 20H10.8'], H: [17, 'M2.5 6V34M11.5 6V34M2.5 20H11.5'], I: [8, 'M2.5 6V34'], K: [17, 'M2.5 6V34M12.6 5.5L4.2 21M6.6 17.5L13 34'], L: [12.5, 'M2.5 6V31.5H12.5'], M: [22, 'M2.5 34V8.5H4L9.5 25L15 8.5H16.5V34'], N: [18, 'M2.5 34V8.5H4L11 31.5H12.5V6'], O: [17, 'M5.4 8.5H8.6L11.5 11.4V28.6L8.6 31.5H5.4L2.5 28.6V11.4Z'], P: [17, 'M2.5 34V8.5H8.6L11.5 11.4V18.6L8.6 21.5H2.5'], R: [18, 'M2.5 34V8.5H8.6L11.5 11.4V17.6L8.600 20.5H2.5M7.2 20.500L11.9 34'] },
    WDN = { 1: ['ROOKIE', '루키 아레나'], 3: ['SPECIAL', '스페셜 아레나'], 5: ['CHAMPION', '챔피언 아레나'] },
    wdI = (n, ar) => { let x = 0; const id = 'wd-' + n + (ar ? 'a' : ''), put = (w) => w.map((k) => { const s = '<path stroke-width="' + (k.length > 1 || k === '@' ? 6 : 5) + '" transform="translate(' + x + ')" d="' + WDL[k][1] + '"/>'; x += WDL[k][0]; return s; }).join(''), W = [...WDN[n][0]]; W[0] += '1'; let g = put(W); if (ar) { x += 9; g += put([...'AREN@']); }
      return '<svg class="i-wd" viewBox="0 0 ' + x + ' 37.5" role="img" aria-label="' + WDN[n][1] + '"><defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="34"><stop class="m1"/><stop class="m2" offset=".5"/><stop class="m3" offset=".52"/><stop class="m1" offset="1"/></linearGradient></defs><g fill="none" stroke-miterlimit="8"><g class="sd" transform="translate(0 3)">' + g + '</g><g class="fc" stroke="url(#' + id + ')">' + g + '</g></g></svg>'; };
  const I_TRASH = IC('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'), I_FLT = IC('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>'), I_SEARCH = IC('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>');
  const I_SCREEN = IC('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'), I_IMG = IC('<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="9" cy="9.5" r="1.6"/><path d="M4.5 17.5l5-5 3.5 3.5 2.5-2.5 4 4"/>'), I_VID = IC('<rect x="2.5" y="5.5" width="13.5" height="13" rx="2.5"/><path d="M16 10.5l5.5-3v9l-5.5-3z"/>'), I_PASTE = IC('<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v3H9zM9 12h6M9 16h4"/>'), I_X = IC('<path d="M6 6l12 12M18 6L6 18"/>'), I_SWAP = IC('<path d="M4 8.500h15M15.500 5l3.500 3.500-3.500 3.500M20 15.500H5M8.500 12L5 15.500 8.500 19"/>'), I_PLUS = IC('<path d="M12 5v14M5 12h14"/>');
  function logState() { /* 검색 덱 1~5개 */
    st.ltab = TABS(st.ltab); /* 처음 온 유저는 비어 있음 */
    if (!Array.isArray(st.lqs) || !st.lqs.length) st.lqs = [E5()];
    st.lqs = st.lqs.slice(0, 5).map((d) => (Array.isArray(d) ? [0, 1, 2, 3, 4].map((i) => d[i] || null) : E5()));
    st.vs = !!st.vs && st.lqs.length === 2; { let S = new Set(); st.lqs = st.lqs.map((d) => { if (st.vs || st.lqd) S = new Set(); return d.map((x) => { if (!x) return null; const c = canon(x); if (S.has(c)) return null; S.add(c); return x; }); }); } /* 여러 덱에 같은 니케를 넣을 수 없음(vs의 두 덱과, 메뉴의 '이기는 덱 찾기'로 더한 덱(lqd)은 됨: 서로 다른 상대일 수 있음) */
    if (!Array.isArray(st.lqxs)) st.lqxs = [];
    st.lqs.forEach((_, k) => { if (!Array.isArray(st.lqxs[k])) st.lqxs[k] = []; }); st.lqxs.length = st.lqs.length;
    ['ex', 'exn'].forEach((k) => { st[k] = Array.isArray(st[k]) ? st[k].filter((x) => x && E.get(x)) : []; });
  }
  const logQuery = (k) => { const seen = new Set(); return st.lqs[k].filter(Boolean).concat(st.lqxs[k] || []).filter((x) => !seen.has(canon(x)) && seen.add(canon(x))); };
  function logQueryTouched() { ALTQ = []; const q = $('#lg-q'); if (q && q.value.indexOf('>') < 0) { q.value = ''; q.style.height = ''; } } /* 칸을 직접 고치면 글은 지움 */
  function setDecks(decks, vs) { PAIR = null; st.vs = !!vs; st.lqd = false; Object.keys(DT).forEach((k) => delete DT[k]); Object.keys(MORE).forEach((k) => delete MORE[k]); /* 덱 목록(토큰 배열들) → 검색 덱 */
    const D = decks.slice(0, 5); st.lqs = (D.length ? D : [[]]).map((d) => { const ids = d.filter((x) => x && x[0] !== '?'); return [0, 1, 2, 3, 4].map((i) => ids[i] || null); });
    st.lqxs = (D.length ? D : [[]]).map((d) => d.filter((x) => x && x[0] === '?')); SAC = []; SASK = []; ALTQ = []; save();
  }
  /* 화면·이미지에서 읽은 상대 덱 → 빈 검색 덱에(없으면 새 덱, 5덱이 다 찼으면 처음부터) */
  function saskPick(b) { const [k, i, id] = b.dataset.sask.split(':'); if (!st.lqs[+k]) return; st.lqs[+k][+i] = id; saLearn(+k, +i, id); const c = SAC[+k] && SAC[+k][+i]; if (c) c.how = 'user'; logQueryTouched(); save(); renderLog(); }
  let ALTQ = []; /* 검색 덱 k의 글이 다르게 읽히는 실제 덱들 */
  let SASK = []; /* 검색 덱 k에서 이름을 못 읽은 칸: { i, nm 이름 그림, sug 후보 } */
  /* 두 덱(vs)을 검색 중일 때: 그대로 붙여 보거나(v) 한 덱만 검색(0 공격, 1 방어). 한 덱만 볼 때 다른 덱은 PAIR에 두었다가 돌아옴 */
  let PAIR = null; const pairM = () => (st.vs ? 'v' : PAIR && st.lqs.length === 1 ? PAIR.m : null);
  function pairGo(m) {
    const o = pairM(); if (o === null || o === m) return; const cut = (k) => ({ d: st.lqs[k], x: st.lqxs[k] || [], c: SAC[k], s: SASK[k], a: ALTQ[k] }), P = o === 'v' ? [cut(0), cut(1)] : PAIR.P; if (o !== 'v') P[o] = cut(0);
    const L = m === 'v' ? P : [P[m]]; Object.keys(DT).forEach((k) => delete DT[k]); Object.keys(MORE).forEach((k) => delete MORE[k]); st.lqs = L.map((q) => q.d); st.lqxs = L.map((q) => q.x); SAC = L.map((q) => q.c); SASK = L.map((q) => q.s); ALTQ = L.map((q) => q.a || []); st.vs = m === 'v'; PAIR = m === 'v' ? null : { P, m }; clearTimeout(logT); save(); renderLog();
  }
  function pairSwap() { /* 공격 ↔ 방어. 친 글도 함께 뒤집음 */
    if (!st.vs) return; [st.lqs, st.lqxs, SAC, SASK, ALTQ].forEach((L) => { const a = L[0]; L[0] = L[1]; L[1] = a; }); st.lqxs = st.lqxs.map((x) => x || []); SASK = [SASK[0] || [], SASK[1] || []]; ALTQ = [ALTQ[0] || [], ALTQ[1] || []];
    const q = $('#lg-q'), V = q && vsOf(q.value); if (V) q.value = V[1].trim() + ' vs ' + V[0].trim(); clearTimeout(logT); save(); renderLog();
  }
  const askOf = (C) => { const got = C.map((c) => c.id).filter(Boolean); return C.map((c, i) => ({ i, nm: c.nm, sug: (c.sug || []).filter((x) => !got.some((y) => canon(y) === canon(x))) })).filter((a) => !C[a.i].id && a.nm); };
  function searchPair(q) { /* 전투 기록 이미지 한 장 → 왼쪽 공격, 오른쪽 방어 */
    if (st.ltab === 'd') { dvPair(q); return; }
    const D = [q.cells.L, q.cells.R], n = D.map((C) => C.filter((c) => c.id).length); if (!n[0] || !n[1]) { searchDeck(D[n[0] ? 0 : 1]); return; }
    logQueryTouched(); setDecks(D.map((C) => C.map((c) => c.id || null)), true); st.lqs = D.map((C) => C.map((c) => c.id || null)); SAC = D.slice(); SASK = D.map(askOf); st.ltab = 's'; save(); if (n[0] + n[1] < 10) flash((10 - n[0] - n[1]) + '칸은 아래에서 골라 주세요');
  }
  function searchDeck(C, o) { /* C = 칸 5개({ id, sug, nm }), o.into = 이 덱의 빈칸을 채움, o.force = 이미 있는 덱이어도 알림 → 덱 번호(못 넣으면 -1) */
    o = o || {}; if (st.ltab === 'd') { const k = dvPut(C.map((c) => c.id || null)); if (k >= 0) { const s = '인식 완료 · 내 방덱 ' + (k + 1) + '번: ' + C.filter((c) => c.id).map((c) => nameOf(c.id)).join(' '); if (o.ping) watchLog(s, true, 'ok'); dvGo(); } return k; }
    if (st.vs) { st.vs = false; st.lqs = [E5()]; st.lqxs = [[]]; } const say = (m, kd) => { if (o.ping) { if (!WATCH.on || kd === 'ok') watchLog(m, kd === 'ok', kd); } else if (kd !== 'ok') flash(m); };
    const ids = C.map((c) => c.id || null), got = ids.filter(Boolean); logState();
    const asks = () => askOf(C.map((c, i) => Object.assign({}, c, { id: ids[i] })));
    const done = (k) => { if (st.ltab === 't') st.ltab = 's'; ALTQ[k] = []; st.lqxs[k] = []; SAC[k] = C; SASK[k] = asks(); save(); renderLog(); const miss = ids.filter((x) => !x).length; say((miss ? '덱 ' + (k + 1) + ' · ' + got.length + '명 읽음, ' + miss + '칸은 아래에서 골라 주세요: ' : '인식 완료 · 덱 ' + (k + 1) + ' 검색: ') + got.map(nameOf).join(' '), miss ? 'w' : 'ok'); return k; };
    if (o.into != null) { const a = st.lqs[o.into]; if (!a || !a.some((x) => x && got.some((y) => canon(x) === canon(y)))) return -1; ids.forEach((x, i) => { if (x && !a[i]) a[i] = x; }); logQueryTouched(); return done(o.into); }
    if (!got.length) { say('창은 찾았지만 이름을 읽지 못했습니다. 게임 창을 조금 더 크게 해 주세요.', 'w'); return -1; }
    const has = (a, x) => a.some((y) => y && canon(y) === canon(x)), old = st.lqs.findIndex((a) => { const A = a.filter(Boolean), n = got.filter((x) => has(A, x)).length; return n >= 3 && n === Math.min(A.length, got.length); }); /* 같은 덱(한쪽에 빈칸이 있어도) */
    if (old >= 0) { if (st.lqs[old].filter(Boolean).length < got.length) { st.lqs[old] = ids; return done(old); } if (o.force || !o.ping) say('이미 덱 ' + (old + 1) + '에 있는 덱입니다: ' + got.map(nameOf).join(' '), 'i'); return old; }
    if (st.lqs.some((a) => got.some((x) => has(a, x)))) { st.lqs = [E5()]; st.lqxs = [[]]; SAC = []; SASK = []; } /* 앞의 덱과 니케가 겹침 = 다른 상대 → 새로 시작 */
    let k = st.lqs.findIndex((a) => !a.some(Boolean)); if (k < 0) { if (st.lqs.length < 5) { st.lqs.push(E5()); st.lqxs.push([]); k = st.lqs.length - 1; } else { st.lqs = [E5()]; st.lqxs = [[]]; SAC = []; SASK = []; k = 0; } }
    logQueryTouched(); PAIR = null; st.lqs[k] = ids; return done(k);
  }
  /* 이미지: 전투 기록 창 → 기록, 대전 화면 → 공격 탭은 상대 덱(위)으로 검색, 방어 탭은 내 덱(아래)과 상대 덱을 함께 */
  async function logImages(files) {
    blMsg = '이미지를 읽는 중…'; renderLog(); loadPorts(); await nameFont(); const bl = []; let n = 0;
    for (const file of files) {
      let D; try { D = await imgData(file); } catch (e) { continue; }
      const ra = findWin(D, RDLG, true);
      if (ra.sc >= 0.6 && blReal(D, ra.f)) { if (st.ltab === 'r') bl.push(blProcess(D, file.name || '붙여넣은 이미지', ra, false, null, 'i')); else { const one = st.ltab === 'd' || files.length === 1 && (st.vs || st.lqs.length < 2), q = blProcess(D, '', ra, true, one ? null : 'R'); if (!q.err) { if (one) searchPair(q); else searchDeck(q.cells.R); } } n++; continue; } /* 등록 탭: 기록으로 · 공격 탭: 한 장이면 두 덱을 vs로, 여러 장이거나 여러 덱을 검색하던 중이면 방어(오른쪽) 덱을 더함 */
      if (st.ltab === 'r') continue;
      let da = findWin(D, DLG); if (da.sc < 0.9) { const x = alignTo(D, DLG, null, 'part'); if (x.sc >= 0.85 && x.sc > da.sc) da = x; } if (da.sc < 0.7) continue; const df = st.ltab === 'd'; if (df) await Promise.race([loadPorts(), nap(8000)]);
      const res = readShotSA(D, da, df); if (res.found >= 6 && (!df || dvShot(res) >= 0)) { if (!df) searchDeck(res.C); n++; }
    }
    BLQ = bl.concat(BLQ).slice(0, 20);
    if (blMsg === '이미지를 읽는 중…' || !n) blMsg = n ? '' : '읽지 못했습니다. 전투 기록 창이나 대전 화면 이미지를 넣어 주세요.'; renderLog();
  }
  /* 고른 파일: 이미지와 화면 녹화 영상 */
  async function logFiles(L) { const V = L.filter((f) => /^video\//.test(f.type) || /\.(mp4|mov|webm|mkv|m4v)$/i.test(f.name || '')), I = L.filter((f) => V.indexOf(f) < 0); if (I.length) await logImages(I); for (const f of V) await logVideo(f); }
  async function logPaste() {
    try {
      const L = []; for (const it of await navigator.clipboard.read()) { const t = it.types.find((x) => x.startsWith('image/')); if (t) L.push(await it.getType(t)); }
      if (L.length) await logImages(L); else flash('복사한 스크린샷이 없습니다. 스크린샷을 복사한 뒤 눌러 주세요.');
    } catch (e) { flash('붙여넣지 못했습니다. 스크린샷을 복사한 뒤 눌러 붙여넣기를 허용해 주세요.'); }
  }
  /* 화면 녹화 영상: 0.25초씩 넘기며 화면이 멈춘 장면만 골라, 화면 공유와 같은 방법으로 읽음. 길면 앞 5분까지 */
  const VID = { on: false, stop: false };
  async function logVideo(file) {
    if (VID.on) return; if (WATCH.on) { flash('화면 인식을 멈춘 뒤 영상을 넣어 주세요.'); return; }
    VID.on = true; VID.stop = false; const v = document.createElement('video'), url = URL.createObjectURL(file); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none'; document.body.appendChild(v);
    const ev = (n, ms, go) => new Promise((res) => { let t = 0; const f = () => { clearTimeout(t); v.removeEventListener(n, f); v.removeEventListener('error', f); res(!v.error); }; v.addEventListener(n, f); v.addEventListener('error', f); t = setTimeout(() => { v.removeEventListener(n, f); v.removeEventListener('error', f); res(false); }, ms); go(); });
    const seek = (t) => ev('seeked', 4000, () => { v.currentTime = t; }), prog = (m) => { blMsg = m; const e = $('#lg-st'); if (e) e.textContent = m; const b = $('#lg-vs'); if (b) b.hidden = !VID.on; };
    let n = 0, bad = false; prog('영상을 여는 중…');
    try {
      loadPorts(); await nameFont(); if (!(await ev('loadeddata', 20000, () => { v.src = url; v.load(); }))) { bad = true; return; }
      try { await v.play(); v.pause(); } catch (e) { /* iOS: 한 번 재생해야 장면이 그려짐. 막혀도 넘기기는 됨 */ }
      if (!isFinite(v.duration)) await seek(1e7); /* 길이가 안 적힌 영상(webm) */
      const T = Math.min(300, isFinite(v.duration) ? v.duration : v.currentTime), gray = () => { const th = frameOfSrc(v, 64); if (!th) return null; const L = new Float32Array(th.W * th.H); for (let i = 0; i < L.length; i++) L[i] = 0.299 * th.d[i * 4] + 0.587 * th.d[i * 4 + 1] + 0.114 * th.d[i * 4 + 2]; return L; };
      let prev = null, seen = null, still = 0; WATCH.hint = {}; WATCH.lastRes = ''; WATCH.cur = null;
      for (let t = 0; t < T && !VID.stop; t += 0.25) {
        if (!(await seek(t))) continue; prog('영상 읽는 중 ' + Math.round(t / T * 100) + '%' + (n ? ' · ' + n + '장면' : ''));
        const L = gray(); if (!L) continue; let df = 999, c = L.length; if (prev) { df = 0; for (let i = 0; i < L.length; i++) df += Math.abs(L[i] - prev[i]); df /= L.length; } prev = L;
        if (df > 3) { still = 0; seen = null; WATCH.cur = null; continue; } still++;
        if (seen) { c = 0; for (let i = 0; i < L.length; i++) if (Math.abs(L[i] - seen[i]) > 14) c++; }
        if (c > L.length * 0.008) { seen = L; WATCH.hint.t = 0; const x = watchClassify(frameOfSrc(v, dsW(v)), () => frameOfSrc(v, 3840), {}); if (x === 'res' || x === 'deck') n++; }
        else if (WATCH.cur && still % 2 === 0) watchMore(frameOfSrc(v, 3840)); /* 흘러가는 긴 이름 */
        await new Promise((res) => setTimeout(res, 0));
      }
    } catch (e) { bad = !n; } finally {
      VID.on = false; $('#lg-vs').hidden = true; WATCH.cur = null; v.remove(); URL.revokeObjectURL(url); blMsg = ''; renderLog();
      flash(bad ? '이 영상은 열 수 없습니다. 스크린샷을 넣어 주세요.' : n ? '영상에서 ' + n + '장면을 읽었습니다.' : '영상에서 전투 기록 창이나 대전 화면을 찾지 못했습니다. 창을 1초쯤 띄워 두고 녹화해 주세요.');
    }
  }
  /* 안드로이드 앱에서 '공유'로 받은 스크린샷·영상(sw.js가 잠시 보관) */
  async function logShared() {
    if (!/[?&]shot=/.test(location.search) || !window.caches) return; try { history.replaceState(history.state, '', location.pathname + '#arena'); } catch (e) { /* 주소만 못 바꿈 */ }
    try { const c = await caches.open('doro-share'), K = await c.keys(), L = []; for (const k of K) { const x = await c.match(k), b = await x.blob(); L.push(new File([b], 'share', { type: x.headers.get('Content-Type') || b.type })); await c.delete(k); }
      if (L.length) { if (st.ltab !== 's' && !me()) st.ltab = 's'; await logFiles(L); } } catch (e) { flash('공유한 이미지를 읽지 못했습니다. 이미지 버튼으로 넣어 주세요.'); }
  }
  /* 탭 이름까지 넣을 자리가 없으면 아이콘만 */
  const NARROW = () => matchMedia('(max-width:760px)').matches;
  function tabFit() { { const h = $('.lg-hd'), b = $('#lg-bar'); if (h && b) h.style.top = ''; tabInd(); }
    /* 휴대폰: 글자 양옆에 17px씩 안 남으면(대략 폭 405px 아래) 아이콘으로 */
    if (NARROW()) { const e = $('#lg-tabs'); if (e && e.offsetParent) { e.classList.remove('ic'); const B = [...e.querySelectorAll('button')], on = B.some((b) => { const t = b.querySelector('.tb-t'); return t && t.offsetWidth + 34 > b.clientWidth; }); e.classList.toggle('ic', on); B.forEach((b) => { b.title = on ? b.textContent : ''; }); } }
    [NARROW() ? null : $('#lg-tabs'), document.getElementById('subtabs')].forEach((e) => { if (!e || !e.offsetParent) return; e.classList.remove('ic'); const B = [...e.querySelectorAll('button')].filter((b) => b.offsetParent && b.querySelector('.tb-i')); if (!B.length) return; const r = B.map((b) => b.getBoundingClientRect()), col = e.id === 'subtabs' && getComputedStyle(e).flexDirection === 'column', h = $('.lg-hr'), q = h && h.offsetParent && e.id === 'lg-tabs' ? h.getBoundingClientRect() : null; const on = (!col && r.some((x) => x.top > r[0].top + 4)) || r.some((x) => x.right > window.innerWidth) || (!!q && r.some((x) => x.right > q.left - 4 && x.bottom > q.top && x.top < q.bottom)); e.classList.toggle('ic', on); B.forEach((b) => { b.title = on ? b.textContent : ''; }); }); }
  window.addEventListener('resize', () => { if (logBuilt) tabFit(); });
  const tabIn = (k) => { const b = document.querySelector('#subtabs [data-al="' + k + '"]'); return b ? b.innerHTML : ''; }; /* 탭 아이콘과 이름은 index.html 한 곳에 */
  function buildLog() {
    const el = $('#ar-vl'); if (!el || logBuilt) return; logBuilt = true; logState();
    el.innerHTML = '<div class="lg"><div class="lg-hd"><div class="subtabs" id="lg-tabs">' + ['s', 'd', 't', 'a', 'r'].map((k) => '<button type="button" data-ltab="' + k + '">' + tabIn(k) + '</button>').join('') + '</div><span class="lg-hr"><button type="button" class="lg-mo" data-mo title="더 보기" aria-label="더 보기" aria-haspopup="menu"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></span></div><div class="lg-bar" id="lg-bar">' + I_SEARCH + '<textarea id="lg-q" rows="1" autocomplete="off" spellcheck="false" aria-label="상대 덱 검색"></textarea><button type="button" class="lg-ib" data-lclear id="lg-cl" title="지우기" aria-label="검색 지우기" hidden>' + IC('<path d="M6 6l12 12M18 6L6 18"/>') + '</button>'
      + '<button type="button" class="lg-ib" data-watch="toggle" id="lg-wb" title="게임 화면 인식" aria-label="게임 화면 인식">' + I_SCREEN + '</button>'
      + (canPaste() ? '<button type="button" class="lg-ib" data-lpaste title="복사한 스크린샷 붙여넣기" aria-label="복사한 스크린샷 붙여넣기">' + I_PASTE + '</button>' : '')
      + '<label class="lg-ib" title="스크린샷·화면 녹화 불러오기" aria-label="스크린샷·화면 녹화 불러오기">' + I_IMG + '<input type="file" id="lg-file" accept="image/*,video/*" multiple hidden></label></div>'
      + '<div id="lg-sg" hidden></div><div class="lg-st"><span id="lg-st"></span><button type="button" class="ghost sm" data-watch="now" id="lg-now" hidden>지금 읽기' + (PHONE ? '' : ' (C)') + '</button><button type="button" class="ghost sm" id="lg-vs" data-vstop hidden>중지</button></div><div id="lg-pr"></div><div id="lg-decks"></div><div id="lg-addp"></div><div id="lg-blq"></div><div id="lg-res"></div><div id="lg-tr" hidden></div>'
      + '<div id="lg-up"></div></div>';
    upDrag($('#lg-up'));
    const q = $('#lg-q');
    q.addEventListener('input', () => {
      qFit(); logNote = '';
      if (st.ltab === 't' || st.ltab === 'a') { if (!q.value.trim()) return; st.ltab = 's'; save(); renderLog(); }
      BK.length = 0; delete MORE.kw; kwPills(); const kr = kwRead(q.value);
      if (st.ltab === 'd') { if (!q.value.trim()) { dvHi(); document.querySelectorAll('.lg-dv .lg-sl.nw').forEach((x) => x.classList.remove('nw', 'go')); } /* 글을 다 지우면 검색 끝: 강조도 사라짐 */ if (dvFill(q.value, kr)) { clearTimeout(logT); logT = setTimeout(dvGo, 160); $('#lg-st').textContent = logNote; return; } if (kr && kr.mode === 'kw') { clearTimeout(logT); logT = setTimeout(renderLog, 200); $('#lg-st').textContent = ''; return; } if (KWD) { clearTimeout(logT); logT = setTimeout(renderLog, 200); } if (dvType(q.value)) { clearTimeout(logT); logT = setTimeout(dvGo, 300); } $('#lg-st').textContent = logNote; return; }
      const V = vsOf(q.value); if (V) { const A = []; let dup = false; const D2 = V.map((x, k) => { const d = parseDecks(x); dup = dup || parseDecks.dup || d.length > 1; A[k] = (parseDecks.alt || [])[0] || []; return d[0] || []; }); logNote = dup ? 'vs 양쪽에는 한 덱씩만 넣을 수 있습니다' : ''; $('#lg-st').textContent = logNote; setDecks(D2, true); ALTQ = A; renderDecks(); clearTimeout(logT); $('#lg-res').style.opacity = '.4'; logT = setTimeout(renderLog, D2.every((d) => d.length === 5) ? 300 : 800); return; }
      if (kr && kr.mode === 'kw') { const ids = kr.I.filter((x) => x.k === 'n').map((x) => x.id); setDecks(ids.length === kr.I.length && !kr.ct ? [ids] : []); $('#lg-st').textContent = ''; renderDecks(); clearTimeout(logT); logT = setTimeout(renderLog, 200); return; } /* 니케·유형·태그 검색 */
      if (kr && kr.mode === 'none') { setDecks([]); $('#lg-st').textContent = ''; renderDecks(); clearTimeout(logT); logT = setTimeout(renderLog, 700); return; }
      const D = parseDecks(kr && kr.deck ? kr.deck : q.value); if (parseDecks.dup) logNote = '같은 니케는 한 번만 넣을 수 있어 비운 칸이 있습니다'; $('#lg-st').textContent = logNote; setDecks(D); D.forEach((d, k) => { ALTQ[k] = (parseDecks.alt || [])[k] || []; }); renderDecks(); /* 덱 칸은 바로, 검색은 타자가 멈춘 뒤(다시 치면 취소). 5명이 다 찼으면 더 빨리 */
      clearTimeout(logT); $('#lg-res').style.opacity = '.4'; logT = setTimeout(renderLog, D.length && D.every((d) => d.length === 5) ? 300 : 800);
    });
    let SW = null; el.addEventListener('touchstart', (e) => { const b = e.touches.length === 1 && e.target.closest && e.target.closest('[data-swp]'); SW = b ? [b.dataset.swp, e.touches[0].clientX, e.touches[0].clientY, Date.now()] : null; }, { passive: true });
    el.addEventListener('touchend', (e) => { const s = SW, p = e.changedTouches[0]; SW = null; if (!s || !p) return; const x = p.clientX - s[1], y = p.clientY - s[2]; if (Math.abs(x) < 56 || Math.abs(y) > Math.abs(x) * 0.5 || Date.now() - s[3] > 700) return; const b = document.querySelector('#lg-d' + s[0] + ' :is([data-rtp],[data-dfp],[data-dvi]):' + (x < 0 ? 'last' : 'first') + '-of-type'); if (b) b.click(); }, { passive: true });
    q.addEventListener('change', () => rcAdd(q.value));
    const sgf = () => { const a = document.activeElement, on = a === q || (SGF && !!a && !!a.closest('#lg-sg')); if (on === SGF) return; SGF = on; if (!q.value.trim()) kwPills(); };
    q.addEventListener('focus', sgf); q.addEventListener('blur', () => setTimeout(sgf)); $('#lg-sg').addEventListener('focusout', () => setTimeout(sgf)); $('#lg-sg').addEventListener('mousedown', (e) => e.preventDefault()); /* 목록을 누르는 동안 사라지지 않게 */
    q.addEventListener('keydown', (e) => {
      const L = [...document.querySelectorAll('#lg-sg [data-kwq]')], go = (i) => { SGI = i; L.forEach((b, k) => b.classList.toggle('on', k === i)); if (L[i]) L[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && L.length && !e.isComposing && q.value.indexOf('\n') < 0) { e.preventDefault(); go(e.key === 'ArrowDown' ? (SGI + 1) % L.length : SGI <= 0 ? L.length - 1 : SGI - 1); return; }
      if (e.key === 'Escape' && SGI >= 0) { go(-1); return; } if (e.key === 'Escape' && !q.value.trim()) { q.blur(); return; }
      if (e.key !== 'Enter' || e.shiftKey) return; e.preventDefault(); if (e.isComposing) return; if (L[SGI]) { L[SGI].click(); return; } clearTimeout(logT); if (st.ltab === 'd') { if (dvOn() && DV.s.a !== DV.s.b) { q.value = ''; q.style.height = ''; logNote = ''; } dvGo(); } else renderLog(); /* 방어 탭: 엔터 = 넣기 끝 */
    });
    el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-slot][role=button],[data-dm][role=button],[data-lq-set],[data-kwd],[data-dvg],[data-trs],.lg-td,.lg-skip')) { e.preventDefault(); e.target.click(); } });
    document.addEventListener('keydown', (e) => { const t = document.getElementById('tab-arena'), a = document.activeElement; const sl = e.key === '/', ty = !sl && (e.key === 'Process' || (e.key.length === 1 && e.key !== ' ')); if ((!sl && !ty) || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !t || !t.classList.contains('on') || !q.offsetParent || (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))) return; if (DM.a || [...document.querySelectorAll('#ar-help,#fb-m,#wel,[aria-modal=true]')].some((m) => !m.hidden && m.getClientRects().length)) return; /* 아무 데서나 글을 치면 검색창으로 */ if (['ar-pick', 'ar-sv'].some((k) => { const m = document.getElementById(k); return m && !m.hidden; })) return; if (sl) e.preventDefault(); q.focus(); });
    el.addEventListener('change', (e) => { if (e.target.id === 'an-file') { const L = [...(e.target.files || [])].slice(0, 5); e.target.value = ''; anFiles(L); return; } if (e.target.id === 'lg-file') { const L = [...(e.target.files || [])]; e.target.value = ''; if (L.length) logFiles(L); } });
    $('#lg-res').addEventListener('toggle', (e) => { if (e.target.matches && e.target.matches('details') && e.target.isConnected) dtFill(e.target); }, true); $('#lg-res').addEventListener('click', dtClick);
    if (!canWatch()) $('#lg-wb').hidden = true;
    el.addEventListener('dragover', (e) => { e.preventDefault(); });
    el.addEventListener('drop', (e) => { e.preventDefault(); const L = [...(e.dataTransfer.files || [])].filter((x) => /^(image|video)\//.test(x.type)); if (st.ltab === 'a') { anFiles(L.filter((x) => /^video/.test(x.type)).slice(0, 5)); return; } if (L.length) logFiles(L); });
  }
  const rwSync = () => { const b = $('#lg-rw'); if (b) { b.classList.toggle('on', WATCH.on); b.querySelector('b').textContent = WATCH.on ? '공유 중지' : '화면 공유'; } };
  /* 'A vs B': 두 덱을 붙여 봄(왼쪽 공격, 오른쪽 방어). ㅍㄴ = 한글 자판으로 친 vs. '대'는 띄어 쓸 때만(이름에도 쓰는 글자) */
  const vsOf = (t) => { const m = /^([\s\S]*?)(?:\s*(?:vs\.?|ㅍㄴ)\s*|\s+대\s+)([\s\S]*)$/i.exec(t); return m && m[1].trim() ? [m[1], m[2]] : null; };
  function renderDecks() {
    const dk = $('#lg-decks'); if (!dk) return; logState(); const N = st.lqs.length, any = st.lqs.some((d) => d.some(Boolean));
    { const m = st.ltab === 's' ? pairM() : null; $('#lg-pr').innerHTML = m === null ? '' : '<div class="ar-seg">' + [[0, VSI(0)], ['v', 'VS'], [1, VSI(1)]].map(([k, t]) => '<button type="button" data-pair="' + k + '" class="' + (k === m ? 'on' : '') + '" aria-pressed="' + (k === m) + '">' + t + '</button>').join('') + '</div>'; }
    { const v = $('#lg-q').value.trim(), kr = v && kwNow(); if (st.ltab !== 's' || (kr && kr.mode !== 'deck')) { dk.innerHTML = ''; return; } } dk.classList.toggle('vs', st.vs);
    const G = st.lqs.map((_, k) => { const Q = N > 1 ? logQuery(k) : []; return Q.length ? guessHtml(k, Q, 4) : ''; }); /* '다른 덱인가요?'는 그 덱 칸 바로 아래 */
    { const nf = st.lqs.filter((_, k) => logQuery(k).length).length; dk.className = st.vs ? 'multi vs' + (G.some(Boolean) ? ' gz' : '') : N > 1 ? 'multi' + (nf > 1 && Math.min(3, nf) === Math.min(3, N) ? ' al' + (N <= 3 ? ' f' : '') : '') + (G.some(Boolean) ? ' gz' : '') : ''; dk.style.setProperty('--n', Math.min(3, N)); } /* al: PC에서 추천 덱과 같은 세로 줄에 맞춤 */
    lnAuto('q', st.lqs.map((d) => JSON.stringify(d)));
    dk.innerHTML = (N > 1 && !st.vs ? lnH('q', N, (i) => (st.lqs[i].some(Boolean) ? 'ok' : '')) : '') + st.lqs.map((d, k) => (st.vs && k ? '<b class="lg-vs"><button type="button" data-vswap title="공격·방어 바꾸기" aria-label="공격·방어 바꾸기">VS' + I_SWAP + '</button></b>' : '') + '<div class="lg-dk' + (d.some(Boolean) ? ' ok' : '') + (k === LTB.q ? ' cur' : '') + '" data-dgb="q' + k + '">' + (st.vs ? '<b class="lg-dn ' + 'ab'[k] + '">' + VSI(k) + '</b>' : N > 1 ? '<b class="lg-dn">' + (k + 1) + '</b>' : '') + '<div class="ar-slots" id="ar-q' + k + '">' + teamOf(d).map((n, i) => slotHtml('q' + k, n, i)).join('') + cpTag(d, !st.vs || k, st.lqs[1]) + '</div>'
      + (N > 1 || d.some(Boolean) ? '<button type="button" class="lg-tb" data-qdel="' + k + '" title="이 덱 지우기" aria-label="이 덱 지우기">' + I_X + '</button>' : '')
      + (SASK[k] || []).filter((a) => !d[a.i]).map((a) => '<div class="lg-askr"><img alt="" src="' + a.nm + '">' + a.sug.map((x) => '<button type="button" class="lg-cell" data-sask="' + k + ':' + a.i + ':' + esc(x) + '">' + pkCard(x) + '</button>').join('') + '</div>').join('') + ((st.lqxs[k] || []).length ? '<small class="muted">+ ' + st.lqxs[k].map((x) => esc(x.slice(1))).join(', ') + '</small>' : '') + dkLine(d) + G[k] + '</div>').join('')
      + (N < 5 && any && !st.vs ? '<button type="button" class="lg-pl" data-qadd title="덱 추가" aria-label="덱 추가">' + I_PLUS + '</button>' : '');
  }
  /* ---------- 추천 공격 덱 ----------
     검색한 덱(과 1~2기 다른 덱)을 상대한 기록에서, 상대 덱마다 이긴 판·진 판을 모음.
     가중치: 같은 덱 1 · 1기 다름 0.3 · 2기 다름 0.1(같은 덱 근거가 항상 앞서게), 그 덱이 공격해서 이긴 기록 1 · 공격 쪽을 모르면 0.7 · 방어로 이긴 기록 0.4.
     안 키운 니케·미보유 니케가 낀 덱은 순위만 뒤로 보냄 */
  const WT = [1, 0.3, 0.1];
  const setKey = (d) => d.map(canon).sort().join(',');
  function counters(Q) {
    const T = logSearch(Q), m = new Map();
    T.forEach((V, j) => { if (j >= Q.length) return; V.forEach((h) => {
      if (h.res === 'm') return;
      const r = h.r, meIsW = h.me === r.w, oppAtk = r.a ? (r.a === 'w') === !meIsW : null, n = r.n || 1, f = n * (r.cs ? CUPW : 1) * WT[j] * (oppAtk === true ? 1 : oppAtk === null ? 0.7 : 0.4), key = setKey(h.op);
      let c = m.get(key); if (!c) { c = { deck: h.op, q: Q.length, W: 0, L: 0, w: [0, 0, 0], l: [0, 0, 0], t: 0, near: new Map(), src: [], od: new Map() }; m.set(key, c); }
      if (h.res === 'l') { c.W += f; c.w[j] += n; c.src.push([j, r.t || 0, recKeyOf(r), r]); } else { c.L += f; c.l[j] += n; }
      if (j) { const nk = setKey(h.me); let o = c.near.get(nk); if (!o) c.near.set(nk, o = { deck: h.me, j, w: 0, l: 0 }); o[h.res === 'l' ? 'w' : 'l'] += n; } /* 비슷한 덱 상대 전적 */
      if (h.res === 'l') { const ok = h.op.map(canon).join(','), o = c.od.get(ok) || { deck: h.op, f: 0 }; o.f += f; c.od.set(ok, o); } c.t = Math.max(c.t, r.t || 0);
    }); });
    m.forEach((c, key) => { const g = deckStats().dk.get(key), fo = (d) => { const o = g && g.od.get(d.map(canon).join(',')); return o ? o.w : 0; }, B = [...c.od.values()].sort((a, b) => b.f - a.f || fo(b.deck) - fo(a.deck))[0]; if (B) c.deck = B.deck; }); /* 자리: 이 상대를 가장 많이 이긴 순서 */
    /* 예상 승률: 기록이 적을수록 50%에 가깝게 */
    m.forEach((c) => { c.p = (c.W + 1) / (c.W + c.L + 2); });
    return [...m.values()].filter((c) => c.W > c.L).sort((a, b) => exact(b) - exact(a) || b.p - a.p || b.W - a.W || b.t - a.t);
  }
  const exact = (c) => (c.w[0] > c.l[0] ? 1 : 0); /* 바로 그 덱을 이긴 기록이 있으면 먼저 */
  const I_CHEV = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  /* 전적 한 줄: 검색한 바로 그 덱 상대 기록. 없으면 비슷한 덱(1·2기 다름) 상대 기록을 '비슷'으로. 비슷한 덱 기록이 있으면 누를 수 있고, 펼치면 어떤 덱이었는지 */
  const NEARX = new Map(), NOPEN = new Set();
  const evHtml = (c, Q, one) => { /* one: 펼치는 화살표가 카드에 이미 있으면 글만 보이고, 비슷한 덱 기록은 펼친 칸 맨 위에 */
    const w = c.w[1] + c.w[2], l = c.l[1] + c.l[2], x = c.w[0] || c.l[0], ev = (k, a, b, t) => '<span class="lg-ev ' + k + '">' + t + '<b>' + a + '승</b> ' + b + '패</span>';
    const h = x ? ev('e0', c.w[0], c.l[0], '') : w || l ? ev('e1', w, l, '<small>비슷</small>') : ''; if (!(w || l)) return h;
    const k = setKey(Q) + '|' + setKey(c.deck); NEARX.set(k, { c, Q, w, l }); if (one) return h;
    return '<button type="button" class="lg-nb" data-near="' + esc(k) + '" aria-expanded="' + NOPEN.has(k) + '" title="비슷한 덱 상대 기록">' + h + I_CHEV + '</button>';
  };
  const nearHtml = (k) => { const x = NEARX.get(k); if (!x) return ''; return '<div class="lg-nr"><h4>비슷한 덱을 상대한 기록 ' + x.w + '승 ' + x.l + '패</h4><span class="lg-dd">' + [...x.c.near.values()].sort((a, b) => (b.w > 0) - (a.w > 0) || a.j - b.j || b.w - a.w || a.l - b.l).slice(0, 30).map((o) => '<span class="lg-gb st" role="button" tabindex="0"' + dmA(o.deck) + '>' + o.deck.map((y) => pkCard(y, x.Q.length && !inDeck(x.Q, y) ? 'df' : '')).join('') + '<small>' + (o.w ? '<b>' + o.w + '승</b>' : '') + (o.w && o.l ? ' ' : '') + (o.l ? '<b class="r">' + o.l + '패</b>' : '') + '</small></span>').join('') + '</span></div>'; };
  /* 이 상대와 싸운 적 없는 덱도 후보에 넣음: 기록에 3판 이상 나온 모든 덱 중 이길 확률이 60% 이상인 것. 상대 5명을 다 알 때만.
     가려 둔 기록으로 시험(2026-12-31): 비슷한 대진조차 없던 판도 80%대라고 한 덱은 실제 91%, 90%대는 100% 이김. 같은 상대에게 후보가 1개면 2승전략이 실제 25%, 5개 70%, 10개 81% 성공 */
  let wdC = { S: null, m: new Map() };
  function* wideG(Q, seen) {
    if (Q.length !== 5) return []; const S = deckStats(), V = vsModel(); if (wdC.S !== S || wdC.t !== tierC || wdC.V !== V) wdC = { S, V, t: tierC, m: new Map() }; const k = Q.join(), me = setKey(Q); let L = wdC.m.get(k);
    if (!L) { const V0 = bdNow() ? bdMute(vsModel) : V; /* 육성 차이로 모든 덱의 확률이 함께 내려가도 후보가 사라지지 않게, 고르는 기준은 육성을 뺀 확률로도 봄 */
      L = []; for (const o of S.dk.values()) { if (o.n < 3 || o.deck.length !== 5 || o.k === me) continue; const z = V(o.deck, Q), p = clampP(z); if (p >= 0.6 || (V0 !== V && V0(o.deck, Q) >= 0.6)) L.push({ o, z, p }); yield; } L.sort((a, b) => b.z - a.z); if (wdC.m.size > 40) wdC.m.clear(); wdC.m.set(k, L); }
    return L.filter((x) => !seen.has(x.o.k)).map(({ o, p }) => ({ deck: o.deck, c: { deck: o.deck, q: 5, W: 0, L: 0, w: [0, 0, 0], l: [0, 0, 0], t: 0, near: new Map(), src: [], od: new Map(), p }, no: lacks(o.deck), p }));
  }
  /* 추천 후보. 계산은 나눠서 할 수 있게(srchGo) 되어 있고, recsFor 는 한 번에 끝냄 */
  const recsFor = (Q, all) => gpRun(recsG(Q, all));
  function* recsG(Q, all) {
    const seen = new Set(), out = [];
    counters(Q).some((c) => { const k = setKey(c.deck); if (seen.has(k)) return false; seen.add(k); c.src.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const x = { deck: c.deck, c, no: lacks(c.deck) }; x.p = winQ(x, Q); out.push(x); return out.length >= 80; }); yield; const bd = Q.length === 5 && bdNow() ? vsModel() : null;
    (yield* wideG(Q, seen)).forEach((x) => out.push(x)); const ok = Q.length === 5 && RSA && RSA.lost.size ? out.filter((x) => !rsLost(x.deck, Q)) : out; if (bd) out.forEach((x) => { if (x.deck.length === 5) x.z = bd(x.deck, Q); }); return (yield* smTopG(ok.length ? ok : out, Q, (a, b) => a.no.length - b.no.length || b.p - a.p || (bd ? (b.z || 0) - (a.z || 0) : 0))) /* 없거나 안 키운 니케가 적은 덱 → 이길 확률. '직접 이긴 덱 먼저'는 뺌: 판 단위로 가린 시험에서 위 10%의 실제 승률이 확률순 94%, 직접 먼저 80%(tools/arena/knowledge/test/direct.js) */
      .filter((x, i) => all || i < 12 || x.c.w[0] > x.c.l[0]);
  }
  const noHtml = (L) => { const X = exSet(), f = (t, M) => (M.length ? '<span class="lg-est">' + t + ': ' + esc(M.map(nameOf).join(', ')) + '</span>' : ''); return f('안 키움', L.filter((x) => X.has(canon(x)) && !noOwn(x))) + f('없음', L.filter(noOwn)); };
  /* 이길 확률: 상대 5명을 다 알 때만. 추천 후보만 모아 가려 둔 판으로 시험(2026-12-30, 후보 약 900개 × 3번): 60%대로 보인 덱은 실제 68~72%, 70%대는 82~84%, 80%대는 92~94% 이김 */
  const wpHtml = (p) => { const v = Math.round(p * 100); return '<span class="lg-wp ' + (v >= 60 ? 'g' : v < 45 ? 'r' : '') + '"><small>이길 확률</small><b>' + v + '%</b></span>'; };
  const recDeck = (x) => '<span class="lg-tm u" role="button" tabindex="0"' + dmA(x.deck) + '>' + x.deck.map((t) => pkCard(t, x.no.indexOf(t) >= 0 ? 'no' : '')).join('') + '</span>';
  /* 결과 단추 한 줄. no = 상대 번호, dk = 어느 덱인지 작은 초상화로 보임(펼친 카드 안에서는 뺌) */
  const I_TU = IC('<path d="M7 21.500V10.200L11 2.500c1.700 0 2.800 1.200 2.800 2.900l-.7 4h5.600a2.200 2.200 0 0 1 2.200 2.600l-1.400 7.700a2.200 2.200 0 0 1-2.200 1.800z"/><path d="M7 10.500H3.200v11H7"/>'), I_TD = I_TU.replace('<svg ', '<svg style="transform:rotate(180deg)" ');
  const rsRow = (m, o, p, no, dk) => { const e = rsNow(m, o), b = (y, ic, t) => '<button type="button" data-rsv="' + y + '" aria-pressed="' + !!(e && e.y === y) + '">' + ic + t + '</button>'; return '<div class="rr" data-rs="' + esc(m.join(',') + '>' + o.join(',')) + '" data-rp="' + Math.round(p * 100) + '">' + (no ? '<b class="n">' + no + '</b>' : '') + (dk ? '<span class="d">' + m.map(mini).join('') + '</span>' : '') + '<span class="bt">' + b(1, I_TU, '이겼어요') + b(0, I_TD, '졌어요') + '</span></div>'; };
  const rsPan = () => '<div class="rp">' + (canWatch() ? '<button type="button" class="pr" data-rsan="s">' + I_SCREEN + '화면 공유로 분석</button>' : '') + '<button type="button"' + (canWatch() ? '' : ' class="pr"') + ' data-rsan="v">' + I_VID + '영상으로 분석</button><button type="button" data-rsre>' + I_SEARCH + '다른 덱 찾기</button></div>';
  const rsHtml = (R) => (R.length ? '<div class="lg-rs' + (R.length < 2 ? ' one' : '') + '">' + R.map((r) => rsRow(...r)).join('') + (R.some((r) => { const e = rsNow(r[0], r[1]); return e && !e.y; }) ? rsPan() : '') + '</div>' : '');
  function rsClick(t) {
    const b = t.closest('[data-rsv]'); if (b) {
      const row = b.closest('[data-rs]'), k = row.dataset.rs, [m, o] = k.split('>').map((x) => x.split(',')), y = +b.dataset.rsv, on = b.getAttribute('aria-pressed') !== 'true'; rsSet(m, o, on ? y : null, +row.dataset.rp);
      document.querySelectorAll('#tab-arena [data-rs]').forEach((r) => { if (r.dataset.rs !== k) return; r.querySelectorAll('[data-rsv]').forEach((x) => x.setAttribute('aria-pressed', on && +x.dataset.rsv === y)); const w = r.parentNode, pn = w.querySelector('.rp'), need = !!w.querySelector('[data-rsv="0"][aria-pressed=true]'); if (need && (!pn || pn._f)) { if (pn) pn.remove(); w.insertAdjacentHTML('beforeend', rsPan()); foldAn(w.lastElementChild, true); } else if (!need && pn) foldOff(pn, () => pn.remove()); });
      if (on && fxOn()) b.querySelector('svg').animate(y ? [{ transform: 'none' }, { transform: 'translateY(-5px) rotate(-14deg) scale(1.25)' }, { transform: 'none' }] : [{ transform: 'rotate(180deg)' }, { transform: 'translateY(4px) rotate(168deg) scale(1.2)' }, { transform: 'rotate(180deg)' }], { duration: 380, easing: FXE }); return true;
    }
    if (t.closest('[data-rsre]')) { rsApply(); SX = ''; renderLog(); inAn('#lg-res .lg-cw'); const e = $('#lg-res .lg-cw'); if (e && e.getBoundingClientRect().top < 70) e.scrollIntoView({ block: 'center', behavior: fxOn() ? 'smooth' : 'auto' }); return true; }
    const a = t.closest('[data-rsan]'); if (a) { const v = a.dataset.rsan === 'v'; st.ltab = 'a'; save(); renderLog(); window.scrollTo({ top: 0, behavior: 'instant' }); if (v) { const f = $('#an-file'); if (f) f.click(); } else anShare(); return true; }
    return false;
  }
  /* 이기는 덱을 누르면 티어 탭의 덱 상세를 그 아래에 폄(한 번에 하나). SX = 펼친 카드. */
  let SX = '';
  const recHtml = (x, no, top, Q) => { const nk = setKey(Q) + '|' + setKey(x.c.deck), dk = deckStats().dk, ob = x.deck.length === 5 && dk.get(setKey(x.deck)) || dk.get(setKey(x.c.deck)), h = evHtml(x.c, Q, !!ob), sid = (typeof no === 'string' ? 'p' : 'r') + nk, op = !!ob && SX === sid; /* evHtml이 NEARX를 채운 뒤에 펼침 */
    return '<div class="lg-cw"><div class="lg-cd' + (top ? ' top' : '') + (op ? ' sxo' : '') + '"' + (ob ? ' data-sx="' + esc(sid) + '"' : '') + '><b class="lg-no">' + no + '</b>' + (ob ? '<button type="button" class="lg-sx" data-sxb aria-expanded="' + op + '" aria-label="덱 자세히" title="덱 자세히">' + I_OPEN + '</button>' : '') + recDeck(x) + '<div class="lg-in' + (Q.length === 5 && x.p ? ' wp">' + wpHtml(x.p) : '">') + '<div class="lg-evs">' + h + '</div>' + cpMini(x.deck, Q) + (x.nt ? '<p class="an-nt">' + x.nt + '</p>' : '') + '</div>'
      + (x.deck.length === 5 ? dkTg5(x.deck) + slotTip(x.deck, Q) : '') + noHtml(x.no) + (!ob && NOPEN.has(nk) ? nearHtml(nk) : '') + '</div></div>' + (op ? '<div class="lg-sxd">' + (Q.length === 5 && x.deck.length === 5 && x.p ? rsHtml([[x.deck, Q, x.p]]) + bdFact(x.deck, Q, false) : '') + growD([[x.deck, Q.length === 5 ? Q : null, 0]]) + dkDetail(ob, Q.length === 5 ? Q : null, true, x.deck, isPro() ? nearHtml(nk) : '') + '</div>' : ''); };
  /* 덱 k와 싸운 전투 목록(뚫은 덱 · 막힌 덱) */
  const DT = {}, capOf = (n) => (n === 1 && window.innerWidth > 600 ? 20 : 8);
  function battlesHtml(k, T) {
    const Q = logQuery(k), N = st.lqs.length, lab = [Q.length >= 5 ? '같은 덱' : '검색한 니케 모두 포함', '비슷한 덱'], od = { l: 0, m: 1, w: 2 };
    return [T[0], T.slice(1, Q.length).reduce((a, x) => a.concat(x), []).sort((a, b) => od[a.res] - od[b.res] || b.r.t - a.r.t)].map((V, j) => {
      if (!V.length) return '';
      const w = nOf(V.filter((x) => x.res === 'w')), l = nOf(V.filter((x) => x.res === 'l')), mk = k + ':' + j, cap = MORE[mk] || capOf(N);
      return '<div class="lg-tier"><h3>' + lab[j] + ' <small>뚫음 ' + l + ' · 막힘 ' + w + '</small></h3>' + V.slice(0, cap).map((x, i, A2) => (i === 0 || A2[i - 1].res !== x.res ? '<div class="lg-gh ' + x.res + '">' + (x.res === 'l' ? '뚫은 덱' : x.res === 'w' ? '막힌 덱' : '비슷한 덱끼리') + '</div>' : '') + rowHtml(x, Q)).join('')
        + (V.length > cap ? '<button type="button" class="lg-lk" data-more="' + mk + '" data-c="' + cap + '" data-n="' + V.length + '">' + Math.min(10, V.length - cap) + '판 더 보기</button>' : '') + '</div>';
    }).join('');
  }
  /* 여러 덱: 니케가 겹치지 않게 고른 조합. need = 이길 덱 수(3덱 중 2덱처럼 일부만 고르면 가장 이기기 쉬운 상대를 고름) */
  /* 니케 성능 점수: 모든 기록에서 '두 덱의 점수 차이'로 이길 확률을 가장 잘 맞히는 값(로지스틱 회귀). 상대 덱의 강함까지 함께 풀어서, 여러 덱을 고르게 키운 기록이 섞여도 니케의 실제 힘에 가까움.
     PvP 티어를 출발점으로 두고 기록이 많을수록 기록을 따름(기록에 없는 짝으로 시험: 이긴 쪽을 맞힌 비율 단순 승률 합 63% → 66%, 2026-12-29 488판) */
  let pwC = {};
  /* 로지스틱 회귀: F = 전투마다 [[변수 번호, 이긴 쪽 − 진 쪽], …], lam(i) = 변수마다 0으로 당기는 세기, wt = 전투마다의 무게 */
  function logit(F, m, lam, wt, off) { /* off = 전투마다 미리 더해 둔 점수 */
    const w = new Float64Array(m);
    for (let it = 0; it < 7 && F.length; it++) {
      const H = Array.from({ length: m }, (_, i) => { const a = new Float64Array(m + 1); a[i] = lam(i); a[m] = -a[i] * w[i]; return a; });
      F.forEach((V, k) => { let z = off ? off[k] : 0; V.forEach(([i, x]) => { z += w[i] * x; }); const g = wt ? wt[k] : 1, q = 1 / (1 + Math.exp(-z)), h = q * (1 - q) * g; V.forEach(([i, x]) => { H[i][m] += (1 - q) * x * g; V.forEach(([j, y]) => { H[i][j] += h * x * y; }); }); });
      for (let i = 0; i < m; i++) for (let k = i + 1; k < m; k++) { const f = H[k][i] / H[i][i]; if (f) for (let j = i; j <= m; j++) H[k][j] -= f * H[i][j]; }
      for (let i = m - 1; i >= 0; i--) { let x = H[i][m]; for (let j = i + 1; j < m; j++) x -= H[i][j] * H[j][m]; H[i][m] = x / H[i][i]; } for (let i = 0; i < m; i++) w[i] += H[i][m];
    }
    return w;
  }
  function power() {
    const S = deckStats(); if (pwC.S === S && pwC.t === tierC) return pwC.f; const ix = new Map(), tr = [], F = [], lam = 3;
    const id = (t) => { const c = canon(t); let i = ix.get(c); if (i === undefined) { ix.set(c, i = tr.length); const r = rkOf(E.get(t)); tr.push((4 - (r > 8 ? 5 : r)) / 4); } return i; };
    S.O.slice(-4000).forEach((r) => { if (r.w.length === 5 && r.l.length === 5) F.push([r.w.map(id), r.l.map(id)]); });
    const m = tr.length + 1, w = logit(F.map(([A, B]) => { const v = new Map(); let t = 0; A.forEach((i) => { t += tr[i]; v.set(i + 1, (v.get(i + 1) || 0) + 1); }); B.forEach((i) => { t -= tr[i]; v.set(i + 1, (v.get(i + 1) || 0) - 1); }); v.set(0, t); return [...v].filter((x) => x[1]); }), m, (i) => (i ? lam : 0.02)); /* w[0] = 티어 한 단계의 값, 나머지 = 니케마다 티어보다 센(약한) 만큼 */
    const one = (t) => { const i = ix.get(canon(t)), r = rkOf(E.get(t)); return i === undefined ? w[0] * (4 - (r > 8 ? 5 : r)) / 4 : w[0] * tr[i] + w[i + 1]; };
    pwC = { S, t: tierC, f: (d) => (d.length ? d.reduce((a, t) => a + one(t), 0) * 5 / d.length : 0) }; return pwC.f;
  }
  /* 이 상대를 이길 가능성. 상대 5명을 다 알면 vs와 같은 계산, 모르면 두 덱의 점수 차이로 본 확률에서 시작해 이 상대(비슷한 덱 포함)와 싸운 기록만큼 옮김.
     가려 둔 판으로 시험(2026-12-30, 후보 약 900개): 계산이 높게 본 1/3의 실제 승률이 이긴 비율 순 71~75% → 86~88% */
  const winQ = (x, Q) => { if (Q.length === 5 && x.deck.length === 5) { if (cup().length) cupU = true; return clampP(vsModel()(x.deck, Q)); } const f = power(); return (x.c.W + 3 / (1 + Math.exp(f(Q) - f(x.deck)))) / (x.c.W + x.c.L + 3); };
  /* ---------- 덱 유형 ----------
     js/arena-notes.js 의 DORO_ARENA_TIPS.types. 위에서부터 먼저 맞는 유형 하나. 없으면 null */
  const TIP = window.DORO_ARENA_TIPS || {}, tipL = (k) => (TIP[k] || '').trim().split('\n').filter(Boolean).map((l) => l.split('|')), cd = (x) => (x ? x.split(' ').map((c) => (c[0] === 'c' ? c : 'c' + c)) : []);
  const TYPES = tipL('types').map((x) => ({ id: x[0], t: x[1], all: cd(x[2]), any: cd(x[3]), how: x[4] })), tyC = new Map();
  function typeOf(deck) { const k = deck.join(); let t = tyC.get(k); if (t === undefined) { const d = deck.map(canon); t = d.length === 5 ? TYPES.find((y) => y.all.every((c) => d.indexOf(c) >= 0) && (!y.any.length || y.any.some((c) => d.indexOf(c) >= 0))) || null : null; tyC.set(k, t); } return t; }
  const tyKey = (w) => w.replace(/\s+/g, '').replace(/덱$/, ''), typeBy = (w) => { const k = tyKey(w); return k ? TYPES.find((t) => tyKey(t.t) === k) : null; };
  const typeDecks = (t) => { const S = deckStats(), M = S.tyd || (S.tyd = new Map()); if (!M.has(t.id)) M.set(t.id, [...S.dk.values()].filter((o) => typeOf(o.deck) === t).sort((a, b) => (b.h + 2 * b.r) - (a.h + 2 * a.r) || b.n - a.n).slice(0, 20).map((o) => o.deck)); return M.get(t.id); };
  /* 유형끼리의 전적: 'a|b' → [a가 이긴 판, 전체 판] */
  function typeRec(a, b) {
    const S = deckStats(); if (!S.ty) { S.ty = new Map(); S.R.forEach((r) => { if (r.w.length !== 5 || r.l.length !== 5) return; const x = typeOf(r.w), y = typeOf(r.l); if (!x || !y || x === y) return; [[x.id + '|' + y.id, 1], [y.id + '|' + x.id, 0]].forEach(([k, w]) => { const z = S.ty.get(k) || [0, 0]; z[0] += w; z[1]++; S.ty.set(k, z); }); }); }
    return (a && b && S.ty.get(a.id + '|' + b.id)) || [0, 0];
  }
  const tyLine = (a, b, x) => { if (cup().length) cupU = true; return esc(a.t) + jo(a.t, '이', '가') + ' ' + esc(b.t) + ' 상대로 <b>' + x[0] + '승</b> ' + (x[1] - x[0]) + '패'; };
  /* 이 덱의 유형을 가장 잘 이긴 유형 한 줄(8판 이상) */
  function tyBest(Q) { const b = typeOf(Q); if (!b) return ''; const L = TYPES.filter((a) => a !== b).map((a) => [a, typeRec(a, b)]).filter(([, x]) => x[1] >= 8 && adj(x) >= 0.55).sort((p, q) => adj(q[1]) - adj(p[1]))[0]; return L ? '<p class="lg-ty">' + tyLine(L[0], b, L[1]) + '</p>' : ''; }
  /* ---------- 'A vs B' 붙여 보기 ----------
     아래 vsModel 이 비슷한 대진의 기록에서 배운 확률. 두 덱(비슷한 덱 포함)이 실제로 싸운 기록도 그 안에서 함께 셈.
     전투 흐름의 gap 은 3버스트 차이가 24프레임 이하이면 0으로 보고, 84프레임부터는 더 커지지 않음.
시험(2026-12-30, 3193판, tools/arena/cup_gp.js): 무작위로 가린 판 71.0% → 73.1%, 다음 시즌 맞히기 69.5% → 70.5%(확률 오차 0.568 → 0.555). 80% 이상으로 나온 판은 83~95% 맞음. 같은 두 덱이 다시 싸우면 65%만 같은 결과라 한계는 약 78% */
  const VSN = ['공격', '방어']; let vsC = {};
  /* 공격 = 탄환, 방어 = 방패(탭과 같은 그림). 이름표에는 글자 대신 그림을 씀. 문장 안에서는 글자 그대로(2026-12-31 사용자) */
  const VSI = (k, m) => '<span class="vsi' + (m ? ' vm' : '') + '" role="img" aria-label="' + VSN[k] + '" title="' + VSN[k] + '">' + (/<svg[^]*?<\/svg>/.exec(tabIn(k ? 'd' : 's')) || [VSN[k]])[0] + '</span>';
  /* 전투 흐름을 숫자로: 앞 덱에 유리하면 +. 이름은 cup_gp.js 가 배울 때와 같아야 함 */
  function mixF(V) {
    const f = {}, ad = (k, g) => { f[k] = (f[k] || 0) + g; }; if (!V) return f; const n3 = [0, 1].map((s) => V.K.find((z) => z.s === s && z.n === 3 && z.k) || null), last = [0, 1].map((s) => V.K.reduce((a, z) => (z.s === s ? Math.max(a, z.f) : a), 0));
    if (last[0] && last[1]) ad('gap', bGap(last[1] - last[0]));
    V.K.forEach((q) => { const g = q.s ? -1 : 1, z = n3[1 - q.s]; if (q.late) { ad('late', -g); ad('latef', -g * Math.min(1, q.f / 600)); } if (q.k) { const y = vsSee(V, q); ad(q.k + '-' + y.h, g); if (y.b) ad(q.k + '-' + y.h + '!', g); } MXT.forEach((t) => { if (q.T.has(t)) ad(t + (!z || q.f <= z.f + 20 ? '+' : '-'), g); }); }); [0, 1].forEach((s) => skF(V, s, (k, x) => ad('sk-' + k, (s ? -1 : 1) * (x === undefined ? 1 : x)))); return f;
  }
  /* 스킬 변수를 숫자로. s = 그 상황이 유리한(또는 겪는) 편. 두 가지 시험(무작위로 가린 판, 옛 시즌으로 배워 다음 시즌 맞히기)에서 모두 도움이 된 것만: 풍압·전격 방어, 베이가 상대 3버스트 전에 켜는지, 노아의 무적과 에밀리아·늦은 3버스트.
     소다의 무작위 기절, 블랑의 불굴 대상, 비스킷의 무적, 로산나의 해제, 도발에 끌려간 저격, 5번 저격은 니케·뼈대 상성에 이미 들어 있어 더해도 나아지지 않았음(2026-12-30) */
  function skF(V, s, ad) {
    const { D, K, W } = V, o = 1 - s, fo = D[o], el = (x) => (E.get(x) || {}).e, of = (e) => K.filter((z) => z.s === e), T3 = of(s).find((z) => z.n === 3), F3 = of(o).find((z) => z.n === 3);
    const wd = of(o).find((z) => z.T.has('wind')), lb = fo.some((x) => tagL(x, 'elec', /^전투 시작/)); of(s).forEach((q) => { if (!q.k) return; if (wd && el(q.x) === 2) ad('wind' + (wd.f < q.f + 20 ? '' : 'L')); if (lb && el(q.x) === 4) ad('elec' + (q.f < 300 ? '' : 'L')); });
    const iv = W.find((w) => w.s === o && w.k === 'inv' && !w.self && !w.cls && !w.one); if (iv && T3) { if (hasC(D[s], SKN.emi)) ad('emi'); if (T3.f + 20 > iv.b) ad('invE'); }
    const ba = of(s).find((z) => canon(z.x) === 'c5111'); if (ba && F3) ad(ba.f < F3.f ? 'bayE' : 'bayL');
  }
  const MXT = ['stun', 'inv', 'undy', 'dr', 'share', 'taunt', 'rev', 'hp', 'heal'];
  /* 공격 q를 상대가 어떻게 버티는지(h)와, 상대 3버스트보다 먼저인지(b) */
  const vsSee = (V, q) => { const m = V.meet(q), z = V.K.find((y) => y.s !== q.s && y.n === 3); return { m, z, h: m.all ? 'all' : m.once ? 'once' : m.one ? 'one' : m.cls ? 'cls' : m.soft ? 'soft' : m.self.length ? 'self' : 'none', b: !z || q.f + 20 < z.f }; };
  /* 버스트를 쓰는 차례와 때만 필요할 때: 한 번 센 것은 다시 세지 않음. 자칼·홍련이 없으면 상대가 달라도 같음 */
  const btM = new Map(), btK = (D, foe, df) => { const k = D.join() + (df ? '/d' : '/a') + (foe && D.some((x) => { const n = E.get(x); return n && /^c(111|222)/.test(n.id); }) ? foe.join() : '') + bdK(); let o = btM.get(k); if (o === undefined) { const x = burstTime(D, foe, df); if (btM.size > 20000) btM.clear(); btM.set(k, o = x && { full: x.full, cast: x.cast }); } return o; };
  const btEnd = (D, foe, df) => { const x = btK(D, foe, df); return !x ? null : x.cast.length ? x.cast[x.cast.length - 1].f : x.full + 88; };
  const NEARF = 9; /* 화면 글: 9f 차이까지만 '비슷한 때'(2026-12-30 사용자 결정). 아래 SAME은 이길 확률 계산용이라 따로 둠 */
  const SAME = 24, bGap = (d) => Math.sign(d) * Math.min(1, Math.max(0, Math.abs(d) - SAME) / 60);
  /* ---------- 승부 예측 모델(가우시안 과정) ----------
     '비슷한 대진은 비슷하게 끝난다'를 그대로 계산함. 두 대진이 닮은 정도(gpKer) = 같은 니케 수(q)·같은 자리(P)·같은 기능(G)·같은 덱 유형(y)·같은 뼈대(k)·버스트 차이·전투 흐름(mixF)을 정해 둔 비중(GPH)으로 더한 것.
     기록 하나하나가 닮은 만큼 말을 보태고, 얼마나 보탤지(al)는 서로 겹치는 말을 빼고 정함(gpSolve). 챔피언 기록의 al 은 js/arena-cup.js 의 a 에 미리 계산해 두고(tools/arena/cup_gp.js), 우리 기록의 al 은 새 기록이 들어올 때마다 여기서 계산함.
     우리 기록은 두 사람이 싸운 것이라 육성 차이가 섞여 있음 → 절반 무게(다른 사람들의 판을 가장 잘 맞힘). 새로 나온 니케 = 기록에 처음 나온 지 5시즌 이내(편성만 봄). */
  const gpH = () => { const o = {}; ((window.DORO_ARENA_CUP || {}).h || '').split(' ').forEach((x) => { const [k, v] = x.split('='); if (k) o[k] = +v; }); return o; };
  let gpI = null; const gpIx = () => {
    if (gpI) return gpI; const c = new Map(), first = new Map(), tag = new Map(), C = cup(); Object.values(byId).forEach((n) => (n.tg || []).forEach((t) => { if (!tag.has(t[0])) tag.set(t[0], tag.size); })); let lo = 999, now = 0;
    C.forEach((r) => { lo = Math.min(lo, r.cs); now = Math.max(now, r.cs); r.w.concat(r.l).forEach((x) => { const k = canon(x); if (!(first.get(k) <= r.cs)) first.set(k, r.cs); }); }); Object.keys(byId).forEach((id) => { const k = canon(id); if (!c.has(k)) c.set(k, c.size); });
    const sk = ((window.DORO_ARENA_CUP || {}).k || '').split(' ').filter(Boolean).map((y) => cd(y.split('+').join(' '))), ty = new Map(TYPES.map((t, i) => [t.id, i])); return (gpI = { c, first, own: new Set(), tag, lo, now, sk, ty, N: c.size + 1, Y: TYPES.length, X: tag.size, S: sk.length });
  };
  const gpDk = new Map();
  /* 확률 계산에 쓰는 등급. 기록에 나온 니케는 모델이 배울 때와 같은 자료의 등급이어야 함(배운 값과 등급이 어긋나면 맞히는 비율이 72.9% → 69.9%, 다음 시즌 71.6% → 62.9%).
     관리 탭의 PvP 티어는 화면과, 기록에 없는 새 니케에만 씀 */
  const rkM = (n) => (n && gpIx().first.has(canon(n.id)) ? (n.rank === 'UNBALANCED' ? 0 : n.rank === 'N/A' || RANKS[n.rank] == null ? 9 : RANKS[n.rank] - 0.5) : rkOf(n));
  function gpDeck(D) { /* 덱의 특징. c 니케 번호, p 자리까지 */
    const key = D.join(); let o = gpDk.get(key); if (o) return o; const I = gpIx(), k = D.map(canon), G = new Float64Array(I.X), t = typeOf(D); let T = 0, g = 0; D.forEach((x) => { const n = E.get(x), r = rkM(n); T += (4 - (r > 8 ? 5 : r)) / 4; ((n || {}).tg || []).forEach((y) => { G[I.tag.get(y[0])] = 1; }); });
    G.forEach((v) => { g += v; }); if (g) for (let i = 0; i < G.length; i++) G[i] /= Math.sqrt(g); const c = k.map((x) => { const i = I.c.get(x); return i === undefined ? I.N - 1 : i; }); o = { D, k, c, p: c.map((x, i) => x * 5 + i), G, T, y: t ? I.ty.get(t.id) : -1, s: I.sk.findIndex((z) => z.every((x) => k.indexOf(x) >= 0)), id: c.join() }; if (gpDk.size > 6000) gpDk.clear(); gpDk.set(key, o); return o;
  }
  const gpNew = (o, s) => { const I = gpIx(); let n = 0; o.k.forEach((x) => { const f = I.first.has(x) ? I.first.get(x) : I.own.has(x) ? I.now : 0; if (f > I.lo && s - f <= 5) n++; }); return n; };
  /* 대진 하나: w 가 l 보다 유리한 쪽으로 셈. da·db = 그 덱이 방어 쪽인지 */
  function gpRow(w, l, da, db, bd, cs, F, flip) {
    const A = gpDeck(w), B = gpDeck(l), I = gpIx(); if (bd === undefined) { const a = btEnd(w, l, da), b = btEnd(l, w, db); bd = a === null || b === null ? null : b - a; }
    if (F === undefined) { F = mixF(flip ? vsPlan(l, w) : vsPlan(w, l)); if (flip) for (const k in F) F[k] = -F[k]; } return { A, B, T: A.T - B.T, b: bd ? Math.tanh(bd / 40) : 0, n: gpNew(A, cs || I.now) - gpNew(B, cs || I.now), F, cs };
  }
  const gpOf = (r) => bdMute(() => { r.w.concat(r.l).forEach((x) => gpIx().own.add(canon(x))); const f = r.a === 'l' || (!r.a && setKey(r.l) < setKey(r.w)); return gpRow(r.w, r.l, r.a === 'l', r.a === 'w', r.bd, r.cs, undefined, f); });
  const gpXw = (H, k) => (k.slice(0, 3) === 'sk-' ? H.sk : H.x), gpM = (Y, a, b) => (a < 0 ? Y : a) * (Y + 1) + (b < 0 ? Y : b);
  /* 두 대진이 닮은 정도 */
  function gpKer(H, i, j) {
    const ov = (a, b) => { let n = 0; for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) if (a.c[x] === b.c[y]) { n++; break; } return n / 5; }, po = (a, b) => { let n = 0; for (let x = 0; x < 5; x++) if (a.p[x] === b.p[x]) n++; return n / 5; }, ga = (a, b) => { let z = 0; for (let x = 0; x < a.G.length; x++) z += a.G[x] * b.G[x]; return z; };
    const t = (a, b) => { const q = ov(a, b), P = po(a, b), G = ga(a, b), Y = a.y >= 0 && a.y === b.y ? 1 : 0, S = a.s >= 0 && a.s === b.s ? 1 : 0, q2 = q * q; return { q, q2, P, G, Y, w: H.p12 * q2 + H.p13 * q2 * q2 * q + H.ga * G + H.yq * Y + H.sq * S, s: H.quad * q2 + H.pos * P + H.posq * P * P }; };
    const a = t(i.A, j.A), b = t(i.B, j.B), c = t(i.A, j.B), d = t(i.B, j.A), pr = (x, y) => x.q * y.w + x.w * y.q + H.p22 * x.q2 * y.q2 + H.gp * x.G * y.G + H.yg * (x.Y * y.G + x.G * y.Y) + H.pp * x.P * y.P;
    let z = a.s + b.s - c.s - d.s + pr(a, b) - pr(c, d) + i.b * j.b * (H.bt + H.yb * (a.Y + b.Y + c.Y + d.Y)) + H.T * i.T * j.T + H.n5 * i.n * j.n;
    if (i.A.y !== i.B.y && j.A.y !== j.B.y) { if (i.A.y === j.A.y && i.B.y === j.B.y) z += H.m; else if (i.A.y === j.B.y && i.B.y === j.A.y) z -= H.m; } for (const k in i.F) { const y = j.F[k]; if (y) z += gpXw(H, k) * i.F[k] * y; } return z;
  }
  /* al 구하기: al = 무게 × (1 − 이길 확률)이 되도록 뉴턴법 + 켤레 기울기로 맞춤. K 는 다 채운 표, f0 = 다른 기록이 이미 말한 만큼 */
  const gpSolve = (K, g, f0) => gpRun(gpSolveG(K, g, f0));
  function* gpSolveG(K, g, f0) {
    const n = g.length, F = () => new Float64Array(n), b0 = f0 || F(), mul = (v, o) => { for (let i = 0, r = 0; i < n; i++, r += n) { let z = 0; for (let j = 0; j < n; j++) z += K[r + j] * v[j]; o[i] = z; } return o; }, dot = (a, b) => { let z = 0; for (let i = 0; i < n; i++) z += a[i] * b[i]; return z; };
    let al = F(), Ka = F(); const val = (a, k) => { let z = -0.5 * dot(a, k); for (let i = 0; i < n; i++) { const f = b0[i] + k[i]; z -= g[i] * (f > 0 ? Math.log1p(Math.exp(-f)) : Math.log1p(Math.exp(f)) - f); } return z; }; let ob = val(al, Ka);
    for (let it = 0; it < 25; it++) {
      yield; const w = F(), r = F(), x = F(), q = F(), t = F(); let e = 0; for (let i = 0; i < n; i++) { const p = 1 / (1 + Math.exp(-(b0[i] + Ka[i]))), z = g[i] * (1 - p) - al[i]; e = Math.max(e, Math.abs(z)); w[i] = Math.sqrt(g[i] * p * (1 - p) + 1e-9); r[i] = z / w[i]; } if (e < 1e-5) break;
      const d = Float64Array.from(r); let rr = dot(r, r); const r0 = rr; for (let c = 0; c < 300 && rr > r0 * 1e-10; c++) { for (let i = 0; i < n; i++) t[i] = w[i] * d[i]; mul(t, q); for (let i = 0; i < n; i++) q[i] = d[i] + w[i] * q[i]; const a = rr / dot(d, q); for (let i = 0; i < n; i++) { x[i] += a * d[i]; r[i] -= a * q[i]; } const n2 = dot(r, r), y = n2 / rr; rr = n2; for (let i = 0; i < n; i++) d[i] = r[i] + y * d[i]; }
      const da = x.map((v, i) => v * w[i]), Kd = mul(da, F()); let st = 1; for (;;) { const a2 = al.map((v, i) => v + st * da[i]), k2 = Ka.map((v, i) => v + st * Kd[i]), o = val(a2, k2); if (o >= ob - 1e-9 || st < 1e-3) { al = a2; Ka = k2; ob = o; break; } st /= 2; }
    } return al;
  }
  /* 위의 gpKer 와 같은 값. 덱끼리 닮은 정도를 덱 짝마다 한 번만 세어 둠(기록 하나하나의 짝마다 네 번씩 다시 세면 느림) */
  const gpRun = (g) => { for (;;) { const r = g.next(); if (r.done) return r.value; } }; /* 나눠서 하는 계산(function*)을 한 번에 끝냄 */
  function* gpMatF(H, L) {
    const n = L.length, ix = new Map(), U = [], no = (d) => { const k = d.id + '|' + d.y; let i = ix.get(k); if (i === undefined) { ix.set(k, i = U.length); U.push(d); } return i; }, a = L.map((r) => no(r.A)), b = L.map((r) => no(r.B)), m = U.length; if (m > 1100) return null;
    const F = () => new Float64Array(m * m), q = F(), q2 = F(), P = F(), G = F(), Y = F(), W = F(), Z = F(), X = m ? U[0].G.length : 0;
    for (let i = 0; i < m; i++) { const d = U[i]; for (let j = 0; j < m; j++) { const e = U[j], k = i * m + j; let v = 0, p = 0, g = 0; for (let x = 0; x < 5; x++) { if (d.c[x] !== undefined && e.c.indexOf(d.c[x]) >= 0) v++; if (d.p[x] === e.p[x]) p++; } for (let x = 0; x < X; x++) g += d.G[x] * e.G[x]; v /= 5; p /= 5; const w = v * v, y = d.y >= 0 && d.y === e.y ? 1 : 0, s = d.s >= 0 && d.s === e.s ? 1 : 0; q[k] = v; q2[k] = w; P[k] = p; G[k] = g; Y[k] = y; W[k] = H.p12 * w + H.p13 * w * w * v + H.ga * g + H.yq * y + H.sq * s; Z[k] = H.quad * w + H.pos * p + H.posq * p * p; } yield; }
    const pr = (x, y) => q[x] * W[y] + W[x] * q[y] + H.p22 * q2[x] * q2[y] + H.gp * G[x] * G[y] + H.yg * (Y[x] * G[y] + G[x] * Y[y]) + H.pp * P[x] * P[y], K = new Float32Array(n * n), fk = L.map((r) => Object.keys(r.F).filter((k) => r.F[k]));
    for (let i = 0; i < n; i++) { const I = L[i], ai = a[i] * m, bi = b[i] * m, M = I.A.y !== I.B.y, f = fk[i], fw = f.map((k) => gpXw(H, k) * I.F[k]); for (let j = i; j < n; j++) { const J = L[j], aa = ai + a[j], bb = bi + b[j], ab = ai + b[j], ba = bi + a[j];
      let z = Z[aa] + Z[bb] - Z[ab] - Z[ba] + pr(aa, bb) - pr(ab, ba) + I.b * J.b * (H.bt + H.yb * (Y[aa] + Y[bb] + Y[ab] + Y[ba])) + H.T * I.T * J.T + H.n5 * I.n * J.n; if (M && J.A.y !== J.B.y) { if (I.A.y === J.A.y && I.B.y === J.B.y) z += H.m; else if (I.A.y === J.B.y && I.B.y === J.A.y) z -= H.m; } for (let x = 0; x < f.length; x++) { const y = J.F[f[x]]; if (y) z += fw[x] * y; } K[i * n + j] = K[j * n + i] = z; } yield; }
    return K;
  }
  const gpMat = (H, L, ex) => { const fa = !ex && gpRun(gpMatF(H, L)); if (fa) return fa; const n = L.length, K = new Float32Array(n * n); for (let i = 0; i < n; i++) for (let j = i; j < n; j++) K[i * n + j] = K[j * n + i] = gpKer(H, L[i], L[j]) + (ex ? ex(L[i], L[j]) : 0); return K; };
  /* 기록과 al 을 표로 모음 → 예측 한 번이 기록 수와 거의 상관없이 빨라짐. pre = 전투 흐름처럼 미리 더해 둔 것 */
  function gpMake(H) {
    const I = gpIx(), { N, X, Y, S } = I, P = N * 5, dk = new Map(), DL = [], R = [], qg = new Float64Array(N * X), qy = new Float64Array(N * Y), qs = new Float64Array(N * S), yg = new Float64Array(Y * X), gg = new Float64Array(X * X), pp = new Map(), M = new Float64Array((Y + 1) * (Y + 1)), yb = new Float64Array(Y), wx = {}; let wT = 0, wb = 0, wn = 0, ver = 0;
    const did = (d) => { let i = dk.get(d.id); if (i === undefined) { dk.set(d.id, i = DL.length); DL.push(d); } return i; };
    const add = (L, al, noF) => { L.forEach((r, n) => { const a = al[n]; if (!a) return; const { A, B } = r; R.push([did(A), did(B), a]); [[A, B, a], [B, A, -a]].forEach(([u, v, e]) => {
      u.c.forEach((c) => { for (let t = 0; t < X; t++) qg[c * X + t] += e * v.G[t] / 5; if (v.y >= 0) qy[c * Y + v.y] += e / 5; if (v.s >= 0) qs[c * S + v.s] += e / 5; }); for (let t = 0; t < X; t++) { if (!u.G[t]) continue; for (let y = 0; y < X; y++) gg[t * X + y] += e * u.G[t] * v.G[y]; } if (u.y >= 0) for (let t = 0; t < X; t++) yg[u.y * X + t] += e * v.G[t];
      u.p.forEach((x) => v.p.forEach((y) => { const k = x * P + y; pp.set(k, (pp.get(k) || 0) + e / 25); })); if (A.y !== B.y) M[gpM(Y, u.y, v.y)] += e * H.m; }); [A, B].forEach((u) => { if (u.y >= 0) yb[u.y] += a * r.b * H.yb; }); wT += a * r.T * H.T; wb += a * r.b * H.bt; wn += a * r.n * H.n5; if (!noF) for (const k in r.F) wx[k] = (wx[k] || 0) + a * r.F[k] * gpXw(H, k); }); ver++; };
    const st = new Map(), side = (d) => { let o = st.get(d.id); if (o && o.ver === ver) return o; const n = DL.length, u = new Uint8Array(N), q2 = new Float32Array(n), V = new Float32Array(n), nl = new Float64Array(n), T = new Float64Array(N); let s = 0; d.c.forEach((c) => { u[c] = 1; }); const ps = new Float64Array(n);
      for (let i = 0; i < n; i++) { const e = DL[i], c = e.c, q = (u[c[0]] + u[c[1]] + u[c[2]] + u[c[3]] + u[c[4]]) / 5; let p = 0; for (let x = 0; x < 5; x++) if (e.p[x] === d.p[x]) p++; p /= 5; const w = q * q; q2[i] = w; nl[i] = H.p12 * w + H.p13 * w * w * q; ps[i] = H.quad * w + H.pos * p + H.posq * p * p; }
      for (let i = 0; i < R.length; i++) { const r = R[i], w = r[0], l = r[1], a = r[2]; s += a * (ps[w] - ps[l]); V[w] += a * q2[l]; V[l] -= a * q2[w]; const x = a * nl[l] / 5, y = a * nl[w] / 5, cw = DL[w].c, cl = DL[l].c; if (x) for (let k = 0; k < 5; k++) T[cw[k]] += x; if (y) for (let k = 0; k < 5; k++) T[cl[k]] -= y; }
      o = { ver, s, q2, V, T }; if (st.size > 1500) st.clear(); st.set(d.id, o); return o; };
    const half = (u, v, z) => { let a = 0; const { c } = u, G = v.G; for (let i = 0; i < 5; i++) { const k = c[i]; a += z.T[k]; let e = 0; for (let t = 0; t < X; t++) e += qg[k * X + t] * G[t]; a += H.ga * e; if (v.y >= 0) a += H.yq * qy[k * Y + v.y]; if (v.s >= 0) a += H.sq * qs[k * S + v.s]; } if (u.y >= 0) { let e = 0; for (let t = 0; t < X; t++) e += yg[u.y * X + t] * G[t]; a += H.yg * e; } return a; };
    const score = (r) => { const { A, B } = r, x = side(A), y = side(B); let z = x.s - y.s + half(A, B, y) - half(B, A, x), e = 0; for (let i = 0; i < x.q2.length; i++) e += x.q2[i] * y.V[i]; z += H.p22 * e; e = 0; for (let t = 0; t < X; t++) if (A.G[t]) { let g = 0; for (let v = 0; v < X; v++) g += gg[t * X + v] * B.G[v]; e += A.G[t] * g; } z += H.gp * e; e = 0; A.p.forEach((a) => B.p.forEach((b) => { e += pp.get(a * P + b) || 0; })); z += H.pp * e;
      if (A.y !== B.y) z += M[gpM(Y, A.y, B.y)]; z += r.b * (wb + (A.y >= 0 ? yb[A.y] : 0) + (B.y >= 0 ? yb[B.y] : 0)) + wT * r.T + wn * r.n; for (const k in r.F) z += (wx[k] || 0) * r.F[k]; return z; };
    /* 덱을 얼마나 아는지: 3명 이상 같은 덱이 나온 판을 닮은 만큼 셈 */
    const kn = new Map(), know = (d) => { const o = kn.get(d.id); if (o && o[0] === ver) return o[1]; const x = side(d), W = [0, 0, 0, 0.1, 0.4, 1], f = (i) => W[Math.round(5 * Math.sqrt(x.q2[i]))]; let z = 0; R.forEach((r) => { z += f(r[0]) + f(r[1]); }); if (kn.size > 3000) kn.clear(); kn.set(d.id, [ver, z]); return z; };
    return { add, score, wx, know };
  }
  /* 화면에는 1~99%(2026-12-31 사용자. 투력 차이까지 알면 95%를 넘을 수 있음). 투력을 모르는 기록만으로는 98%를 거의 넘지 않음. 가려 둔 기록: 95%대 → 실제 95%, 96~97%대 → 94%. 뒤에 더한 아주 작은 값은 같은 확률끼리 줄 세우기용 */
  const clampP = (p) => Math.min(0.99, Math.max(0.01, p)) + (p - 0.5) * 1e-4;
  /* 덜 알려진 덱이 낀 대진은 확률이 부풀려짐 → 아는 만큼만 말하게 줄임. 처음 보는 덱을 통째로 가린 시험에서 오차가 가장 작은 값(2026-12-31, cup_gp.js --plan) */
  const gpSure = (k) => Math.min(1, 1.054 * (k + 5.18) / (k + 7.18));
  const GPN = 1200; /* 우리 기록은 최근 이만큼만 배움 */
  /* 챔피언 기록은 한 번만 표로 만들고, 우리 기록은 바뀔 때마다 그 위에 더함. ms를 주면 그만큼만 하고 false → 첫 화면 뒤에 나눠서 미리 해 둠(gpWarm). 검색이 먼저 오면 남은 만큼만 함 */
  function gpBase(ms) {
    if (gpB && gpB.t === tierC) return true; const t0 = performance.now(), late = () => ms && performance.now() - t0 > ms;
    if (!gpL || gpL.t !== tierC) { gpDk.clear(); gpB = null; gpL = { t: tierC, L: cup(), o: [] }; if (late()) return false; } const { L, o } = gpL;
    while (o.length < L.length) { const r = L[o.length]; o.push(gpRow(r.w, r.l, false, false, r.bd === undefined ? null : r.bd, r.cs, {})); if (late()) return false; }
    const C = window.DORO_ARENA_CUP || {}, al = (s) => { const a = (s || '').split(' ').map((x) => +x / 1000); return L.map((r) => a[r.i] || 0); }; gpB = { t: tierC, L: o, a: al(C.a), b: al(C.a2 || C.a) }; gpL = null; return true;
  }
  /* 확률 계산의 준비. ms를 주면 그만큼만 하고 false(gpWarm), 검색이 먼저 오면 하던 데서 이어서 끝냄 */
  let vsJ = null;
  function* vsGen(S, t, R) {
    const H = gpH(), C = window.DORO_ARENA_CUP || {}, M = gpMake(H), own = S.O.filter((r) => r.w.length === 5 && r.l.length === 5), all = !C.a2 || own.reduce((z, r) => z + (r.n || 1), 0) >= 0.8 * (+C.n2 || 0); /* a·x = 우리 기록까지 함께 배운 값, a2·x2 = 챔피언 기록만으로 배운 값. 서버 기록을 아직 못 받았을 때 a를 쓰면 빠진 기록만큼 어긋남(적중 72.9 → 69.8%, a2는 72.6%) */ M.add(gpB.L, all ? gpB.a : gpB.b, true); ((all ? C.x : C.x2) || '').split(' ').forEach((y) => { const [k, v] = y.split('='); if (v) M.wx[k] = +v / 1000; }); yield;
    const O = R.L.concat(own).slice(0, GPN), Q = [], f0 = []; for (const r of O) { let o = gpO.get(r); if (!o) gpO.set(r, o = gpOf(r)); Q.push(o); yield; }
    if (H.w && Q.length) { for (const q of Q) { f0.push(M.score(q)); yield; } const K = (yield* gpMatF(H, Q)) || gpMat(H, Q); M.add(Q, yield* gpSolveG(K, O.map((r) => (r.n || 1) * H.w * H.own), f0)); } vsC = { S, t, R, M, F: new Map() };
  }
  function vsStep(ms) {
    const S = deckStats(); if (!RSA) rsApply(); if (vsC.S === S && vsC.t === tierC && vsC.R === RSA) return true; const t0 = performance.now(); if (!gpBase(ms)) return false;
    if (!vsJ || vsJ.S !== S || vsJ.t !== tierC || vsJ.R !== RSA) vsJ = { S, t: tierC, R: RSA, g: vsGen(S, tierC, RSA) }; while (!vsJ.g.next().done) if (ms && performance.now() - t0 > ms) return false; vsJ = null; return true;
  }
  const busy = () => !!SRJ && !SRJ.ok && SRJ.on; /* 유저가 결과를 기다리는 동안에는 미리 하는 계산을 쉼 */
  const gpWarm = (cb) => { if (busy()) setTimeout(() => gpWarm(cb), 150); else if (vsStep(8)) cb(); else setTimeout(() => gpWarm(cb), 0); };
  function vsModel() { vsStep(); return vsFn(); }
  /* 육성마다 함수를 따로 둠(같은 육성이면 같은 함수라, 이 함수를 열쇠로 쓰는 다른 계산도 육성이 바뀌면 새로 함) */
  function vsFn() {
    const c = bdNow(), k0 = c ? c.k : '', { M, F } = vsC; let f = F.get(k0); if (f) return f; const memo = new Map(); f = (A, B) => { const k = A.join() + '>' + B.join(); let p = memo.get(k); if (p === undefined) { bdWith(c, () => { const r = gpRow(A, B, false, true); p = 1 / (1 + Math.exp(-bdMix(M.score(r) * gpSure(Math.min(M.know(r.A), M.know(r.B))), bdG(A, B)))); }); if (memo.size > 30000) memo.clear(); memo.set(k, p); } return p; };
    if (c && c.tmp) return f; /* 육성 추천이 한 번씩 견주는 값은 남기지 않음 */ if (F.size > 8) F.clear(); F.set(k0, f); return f;
  }
  /* 전투 시뮬레이션(js/arena-sim.js)을 더한 이길 확률. m = 육성 차이를 조금씩 바꿔 3번 싸운 뒤 남은 체력 비율의 차이(-1~1).
     c = 가장 덜 나온 니케의 판 수로 본 믿음(0~1). 기록이 많으면 기록 0.95 + 시뮬레이션 0.4, 처음 보는 니케가 끼면 0.62 + 1.1
     시험(2026-12-31, 확률 오차): 무작위로 가린 판 0.540 → 0.537, 다음 시즌 0.555 → 0.549(적중 70.5% → 71.5%), 니케 하나를 통째로 가린 판 0.597 → 0.571(적중 68.6% → 70.9%). 기록이 많은 상대의 2승전략 실제 승률은 85~86%로 그대로
     2027-01-01 방어력과 빠진 팀 스킬을 넣고 다시 맞춤. 맞출 때 쓰지 않은 기록으로 잰 확률 오차: 가린 판 0.5366 → 0.5329 · 0.5348 → 0.5312, 다음 시즌 0.5490 → 0.5483. 시뮬레이션이 이긴 쪽을 가짜 기록으로 넣어 함께 배우면 가린 판 0.5400 → 0.5408~0.5438로 나빠져서 넣지 않음 */
  let smX, smM = new Map(), smR = 0; const smLog = (p) => Math.log(p / (1 - p)), smGet = () => (smX === undefined ? (smX = window.DORO_ARENA_SIM ? window.DORO_ARENA_SIM({ E, canon, shots, first: btK, tgOf, key: (id, df) => { const z = bdOf(id, df); return z.p || z.q ? z.p + '/' + z.q : ''; } }) : null) : smX);
  function smOf(A, B) { const k = smK(A, B); let m = smM.get(k); if (m === undefined) { const S = smGet(), g = 1 + smR, o = S && S.odds(A, B, { n: 3, r: g, u: bdU(A, B) }); m = o ? o.m : null; if (smM.size > 6000) smM.clear(); smM.set(k, m); } return m; }
  const smK = (A, B) => A.join() + '>' + B.join() + smR + bdK(), smHas = (A, B) => smM.has(smK(A, B)), smC = (A, B) => { const N = deckStats().nk; let n = 1e9; A.concat(B).forEach((x) => { n = Math.min(n, (N.get(canon(x)) || { n: 0 }).n); }); return n / (n + 30); };
  const smMix = (z, m, c) => (m === null ? z : z * (0.62 + 0.33 * c) + m * (1.1 - 0.7 * c));
  function vsFull(A, B) { const p = vsModel()(A, B); if (A.length !== 5 || B.length !== 5 || !A.concat(B).every((x) => E.get(x))) return p; const m = smOf(A, B); if (m === null) return p; const g = bdG(A, B); return 1 / (1 + Math.exp(-bdMix(smMix(g ? smLog(p) * bdS(g) - g : smLog(p), m, smC(A, B)), g))); }
  /* 후보를 확률순으로 세울 때: 위 12개가 모두 시뮬레이션을 거칠 때까지 위에서부터 다시 계산함(많아야 28번) */
  function* smTopG(L, Q, sort) { L.sort(sort); if (Q.length !== 5) return L; let n = 0; for (let i = 0; i < Math.min(12, L.length) && n < 28;) { const x = L[i]; if (x.sm === smR || x.deck.length !== 5) { i++; continue; } if (!smHas(x.deck, Q)) n++; x.sm = smR; x.z = vsFull(x.deck, Q); x.p = clampP(x.z); L.sort(sort); i = 0; yield; } return L; }
  let gpB = null, gpL = null; const gpO = new WeakMap();
  /* 상대 B와 3명 이상 겹치는 기록만 미리 골라 둠(같은 상대에게 여러 덱을 대 볼 때 빠르게) */
  const ovN = (x, d) => x.reduce((n, c) => n + d.includes(c), 0), OVW = [0, 0, 0, 0.1, 0.3, 1];
  /* 덱 b 와 몇 명이 같은지 세는 함수(기록의 니케는 번호 wi·li 로 적어 둠) */
  const vsU = (b) => { const I = deckStats().vi, u = new Uint8Array(I.size); b.forEach((c) => { const i = I.get(c); if (i !== undefined) u[i] = 1; }); return (a) => u[a[0]] + u[a[1]] + u[a[2]] + u[a[3]] + u[a[4]]; };
  function vsNear(B) {
    const S = deckStats(), M = S.nr || (S.nr = new Map()), k = setKey(B); if (M.has(k)) return M.get(k); if (!S.vr) { const I = S.vi = new Map(), no = (c) => { let i = I.get(c); if (i === undefined) I.set(c, i = I.size); return i; }; S.vr = S.O.concat(cup()).filter((r) => r.w.length === 5 && r.l.length === 5).map((r) => ({ w: r.w.map(canon), l: r.l.map(canon), n: r.n || 1, g: (r.n || 1) * (r.cs ? CUPW : 1), cs: r.cs })); S.vr.forEach((r) => { r.wi = r.w.map(no); r.li = r.l.map(no); }); }
    const L = [], nn = vsU(k.split(',')); S.vr.forEach((r) => { const x = nn(r.li), y = nn(r.wi); if (x > 2 || y > 2) L.push([r, OVW[x], OVW[y]]); }); if (M.size > 60) M.clear(); M.set(k, L); return L;
  }
  function vsCalc(A, B) {
    const a = A.map(canon), o = { W: 0, L: 0, w: [0, 0], l: [0, 0] }; if (cup().length) cupU = true;
    if (setKey(A) !== setKey(B)) vsNear(B).forEach(([r, p, q]) => { const x = p && OVW[ovN(a, r.w)] * p, y = q && OVW[ovN(a, r.l)] * q; if (!x && !y) return; o.W += (x === 1 ? 0.5 : x) * r.g; o.L += (y === 1 ? 0.5 : y) * r.g; /* 같은 두 덱이 다시 싸워도 같은 결과는 69%뿐이라 절반만 셈 */ if (x > y) o.w[x === 1 ? 0 : 1] += x >= 0.09 ? r.n : 0; else if (y) o.l[y === 1 ? 0 : 1] += y >= 0.09 ? r.n : 0; });
    o.p = clampP(vsFull(A, B)); return o; /* 싸운 기록은 vsModel 이 이미 셌으므로 더하지 않음 */
  }
  function vsP(A, D) {
    const d = D.map(canon); let W = 0, L = 0; if (setKey(A) !== setKey(D)) { const R = vsNear(A), nn = vsU(d); R.forEach(([r, p, q]) => { const x = q && OVW[nn(r.li)] * q, y = p && OVW[nn(r.wi)] * p; if (!x && !y) return; W += (x === 1 ? 0.5 : x) * r.g; L += (y === 1 ? 0.5 : y) * r.g; }); }
    return { W, L, p: clampP(vsModel()(A, D)) };
  }
  /* 공격 덱의 니케 한 명을 바꿔 이길 확률이 가장 많이 오르는 것. 10%p 이상 오를 때만: 가려 둔 기록에서 한 명만 다른 두 덱 중 이긴 쪽을 맞힌 비율이 10%p 미만 54%, 10~20%p 67%, 20%p 이상 76%(2026-12-30, 1,350쌍) */
  function vsSwap(A, B, p) {
    const S = deckStats(), a = A.map(canon), n0 = lacks(A).length, tg = (x) => tgOf(x).map((t) => t[0]), b0 = btEnd(A, B, false), co = (x, y) => { const q = S.co.get(x < y ? x + '|' + y : y + '|' + x); return q ? q[1] : 0; }, V = vsModel(), q0 = V(A, B), C = []; let best = null;
    const all = [...S.nk.entries()].filter(([c, o]) => o.n >= 8 && a.indexOf(c) < 0).map(([c, o]) => [c, o.id, E.get(o.id)]).filter((x) => x[2]);
    A.forEach((y, i) => { const ny = E.get(y), ty = tg(y); if (!ny) return; all.forEach(([c, x, nx]) => { if (nx.b !== ny.b || !seatOk(x, i)) return; /* 기록에서 거의 서지 않는 자리에는 넣지 않음 */ if (ty.length && !tg(x).some((t) => ty.indexOf(t) >= 0)) return; /* 하는 일이 하나는 같아야 함 */
      const Z = A.slice(); Z[i] = x; if (!S.dk.has(setKey(Z)) && a.filter((m, j) => j !== i && co(c, m) >= 2).length < 3) return; if (lacks(Z).length > n0 || (b0 !== null && btEnd(Z, B, false) === null)) return;
      const q = V(Z, B); if (q > q0) C.push({ i, x, y, q, Z }); }); });
    /* 많이 오르는 다섯 개만 시뮬레이션까지 거쳐 고름 */
    C.sort((a, b) => b.q - a.q).slice(0, 5).forEach((c) => { c.q = vsCalc(c.Z, B).p; if (!best || c.q > best.q) best = c; });
    return best && Math.round(best.q * 100) - Math.round(p * 100) >= 10 ? best : null;
  }
  function vsHtml(QS) {
    const [A, B] = QS, un = [].concat(...st.lqxs).map((x) => x.slice(1)); if (A.length !== 5 || B.length !== 5 || un.length) return '<p class="lg-none">' + (un.length ? "'" + esc(un.join(', ')) + "' 니케를 찾지 못했습니다" : '두 덱에 니케를 5명씩 넣어 주세요') + '</p>';
    const o = vsCalc(A, B), p = Math.round(o.p * 100), rec = (t, w, l) => t + ' <b>' + VSI(0, 1) + w + '승</b> ' + l + '패', d = (D) => ({ k: setKey(D), deck: D }), n = o.w[0] + o.l[0] ? rec('직접 싸운 기록', o.w[0], o.l[0]) : o.w[1] + o.l[1] ? rec('비슷한 덱 기록', o.w[1], o.l[1]) : '', ta = typeOf(A), tb = typeOf(B), tr = ta && tb && ta !== tb && !(o.w[0] + o.l[0]) ? typeRec(ta, tb) : [0, 0], bt = btHtml(A, B, false, '', VSN), bh = (/<p class="lg-fd[^]*?<\/p>/.exec(bt) || [''])[0];
    return '<div class="lg-sec"><div class="lg-hh"><h2>시뮬레이션 결과</h2></div><div class="lg-vp"><p>' + (p > 45 && p < 55 ? '비슷한 승부입니다' : '<b class="' + (p > 50 ? 'a' : 'b') + '">' + VSN[p > 50 ? 0 : 1] + ' 덱</b>이 이길 가능성이 ' + (Math.max(p, 100 - p) >= 75 ? '큽니다' : '조금 더 큽니다')) + '</p>'
      + '<div class="m"><b class="a">' + p + '%</b><i><u style="width:' + p + '%"></u></i><b class="b">' + (100 - p) + '%</b></div><div class="t"><span>' + dkTgHtml(d(A)) + '</span><span>' + dkTgHtml(d(B)) + '</span></div>' + (n && isPro() ? '<small>' + n + '</small>' : '') + (tr[1] >= 5 && isPro() ? '<small>' + tyLine(ta, tb, tr) + '</small>' : '') + bh + '</div>' + ((w) => (w ? '<button type="button" class="lg-vw" data-vsw="' + w.i + '" data-to="' + esc(w.x) + '"><span class="g">' + mini(w.y) + '<i>→</i>' + mini(w.x) + '</span><span class="n">' + esc(nm4(w.y)) + ' → <b>' + esc(nm4(w.x)) + '</b><small>이길 확률 ' + p + '% → <b>' + Math.round(w.q * 100) + '%</b></small></span><em>바꾸기</em></button>' : ''))(vsSwap(A, B, o.p)) + [A, B].map((D, i) => slotTip(D, i ? A : B).replace('<p class="lg-slt">', '<p class="lg-slt"><b class="' + 'ab'[i] + '">' + VSI(i) + '</b> ')).join('') + bdFact(A, B, false) + growD([[A, B, 0, '', 1]]) + '</div><div class="lg-sec">' + flowKey(A, B) + '</div>' + (isPro() ? '<div class="lg-sec"><div class="lg-hh"><h2>버스트</h2></div>' + bt.replace(bh, '') + '</div>' : '');
  }
  /* 2승전략처럼 일부만 이기면 될 때(part)는 후보를 넓게 보고 이길 가능성이 가장 높은 덱들을 고름 → 강한 니케가 싸울 덱에 몰림. 다 이겨야 할 때는 모든 덱이 고르게 이기도록 나눔 */
  /* 상대마다 후보 전부에서 고름. 고르는 순서는 이기는 덱 수 → 없는 니케 수 → 이길 확률의 곱. 겹치지 않는 후보만으로 낼 수 있는 최고점이 지금 답보다 낮으면 그 가지는 건너뜀
     (2026-12-30: 전에는 상대가 4덱 이상이면 후보를 6개씩만 봐서 겹치지 않는 덱이 있어도 빈칸이 나옴) */
  function planFor(RS, need) {
    const idx = RS.map((L, k) => k).filter((k) => RS[k].length), N = Math.min(need || RS.length, idx.length); if (!N) return null;
    const ids = new Map(), id = (t) => { const c = canon(t); let i = ids.get(c); if (i === undefined) ids.set(c, i = ids.size); return i; };
    const C = idx.map((k) => ({ k, L: RS[k].map((x) => ({ x, c: x.deck.map(id), v: (x.pin ? 1e8 : 1e6) - 1e3 * x.no.length + Math.log(x.p) })).sort((a, b) => b.v - a.v) })).sort((a, b) => a.L.length - b.L.length);
    const used = new Uint8Array(ids.size), free = (o) => !o.c.some((i) => used[i]), mark = (o, v) => o.c.forEach((i) => { used[i] = v; }), pick = [];
    const top = (U, m) => U.slice().sort((a, b) => b - a).slice(0, m).reduce((a, v) => a + v, 0); let best = null, bv = -1, left = 30000; /* left: 오래 걸리지 않게 */
    const go = (i, v, n) => {
      if (v > bv) { bv = v; best = pick.slice(); } if (n === N || i === C.length || left-- <= 0) return;
      const U = C.slice(i).map((o) => { const f = o.L.find(free); return f ? f.v : 0; }); if (v + top(U, N - n) <= bv) return;
      const rest = top(U.slice(1), N - n - 1);
      for (const o of C[i].L) { if (v + o.v + rest <= bv) break; if (!free(o)) continue; mark(o, 1); pick.push({ k: C[i].k, x: o.x }); go(i + 1, v + o.v, n + 1); pick.pop(); mark(o, 0); }
      go(i + 1, v, n);
    };
    go(0, 0, 0);
    return best && best.length ? best.sort((a, b) => a.k - b.k) : null;
  }
  /* 2승전략: 덱마다의 확률이 아니라 '과반을 이길 확률'이 가장 높게 나눔. 남은 니케로 나머지 상대와 싸울 덱도 함께 고름.
     가려 둔 기록에서 실제 2승 성공률(2026-12-31, 3덱): 2덱만 싸우면 70%, 남은 니케로 세 번째 덱까지 내면 80%, 처음부터 세 덱을 함께 고르면 84%.
     없거나 안 키운 니케가 낀 덱은 한 명마다 확률을 1/10로 쳐서 뒤로 보냄 */
  const majP = (P, mj) => { let d = [1]; P.forEach((p) => { const e = Array(d.length + 1).fill(0); d.forEach((x, k) => { e[k] += x * (1 - p); e[k + 1] += x * p; }); d = e; }); return d.slice(mj).reduce((a, b) => a + b, 0); };
  /* 화면에 보일 전체 이길 확률. 고른 조합의 예상값은 가려 둔 기록의 실제 성공률보다 조금 높아서(예상 86% → 실제 82~87%, 93% → 90~93%, 96% → 92~95%) 그만큼 낮춤. 화면에는 1~99% */
  const planP = (P, mj) => { const v = Math.min(0.9999, Math.max(0.0001, majP(P, mj))); return Math.min(0.99, Math.max(0.01, 1 / (1 + Math.pow((1 - v) / v, 0.9)))); };
  const canP = (x) => x.p * Math.pow(0.1, x.no.length); /* 전체 이길 확률에도 같은 값을 씀: 낼 수 없는 덱을 이길 덱으로 세지 않게 */
  function planMaj(RS, mj) {
    const ids = new Map(), id = (t) => { const c = canon(t); let i = ids.get(c); if (i === undefined) ids.set(c, i = ids.size); return i; };
    const C = RS.map((L, k) => ({ k, L: L.map((x) => ({ x, c: x.deck.map(id), p: canP(x) })).sort((a, b) => b.p - a.p) })).filter((o) => o.L.length).sort((a, b) => b.L[0].p - a.L[0].p); if (C.length < mj) return null;
    const used = new Uint8Array(ids.size), free = (o) => { for (const i of o.c) if (used[i]) return false; return true; }, mark = (o, v) => o.c.forEach((i) => { used[i] = v; }), pick = []; let best = null, bv = -1, left = 2500;
    const go = (i, P) => {
      if (i === C.length) { const v = majP(P, mj) + 1e-6 * P.reduce((a, b) => a + b, 0); if (v > bv) { bv = v; best = pick.slice(); } return; } if (left-- <= 0 && best) return;
      const U = C.slice(i + 1).map((o) => { const f = o.L.find(free); return f ? f.p : 0; });
      for (const o of C[i].L) { if (majP(P.concat(o.p, U), mj) + 1e-6 * C.length <= bv) break; if (!free(o)) continue; mark(o, 1); pick.push({ k: C[i].k, x: o.x }); go(i + 1, P.concat(o.p)); pick.pop(); mark(o, 0); }
      if (majP(P.concat(0, U), mj) + 1e-6 * C.length > bv) go(i + 1, P.concat(0));
    };
    /* 다 이기는 조합과 과반만 이기는 조합에서 시작해 더 나은 것을 찾음(상대가 많으면 탐색을 다 못 하므로) */
    [planFor(RS), planFor(RS, mj)].forEach((p) => { if (!p) return; const P = C.map((o) => { const x = p.find((y) => y.k === o.k); return x ? canP(x.x) : 0; }), v = majP(P, mj) + 1e-6 * P.reduce((a, b) => a + b, 0); if (v > bv) { bv = v; best = p.slice(); } });
    go(0, []); if (!best || !best.length) return null; const ok = best.filter((p) => !p.x.no.length); /* 나머지 상대는 바로 낼 수 있는 덱만. 없으면 X 카드 */ return (ok.length >= mj ? ok : best).sort((a, b) => a.k - b.k);
  }
  let FG = { k: '', L: null }; /* 싸울 상대. L = 직접 고른 것(고른 순서, null = 자동), go = 지금 싸우는 상대, all = 자동으로 모든 상대의 덱이 나옴, add = 방금 더한 덱. 검색한 덱이 바뀌면 버림 */
  /* '상대 1·2·3' 버튼(2026-12-31 사용자): 켜고 끔. 모든 상대에게 낼 덱이 있으면 자유롭게 켜고(모두 켜면 자동), 아니면 먼저 고른 상대부터 빠짐. 튜토리얼도 이 규칙을 그대로 씀 */
  const fgTap = (go, k, all, mj, n) => { const L = go.slice(), i = L.indexOf(k); if (i >= 0) { if (L.length > 1) L.splice(i, 1); return L; } if (!all) while (L.length >= mj) L.shift(); L.push(k); return L.length >= n ? null : L; };
  const fgPlan = (RS, sel, mj) => { const R = sel ? RS.map((x, k) => (sel.includes(k) ? x : [])) : RS, n = sel ? sel.length : RS.length; return (n > mj || !sel ? planMaj(R, mj) : null) || planFor(R, sel ? n : mj) || []; };
  /* 상대마다 고른 덱(2027-01-01 유저 피드백: 1번 덱에 쓴 니케를 뺀 2·3번 덱 추천). 고른 덱은 그대로 두고, 그 니케가 없는 덱으로 나머지 상대의 덱을 다시 짬.
     PN: 상대 덱 → 고른 덱, 상대를 더하거나 빼도 남음. PNX = 지금 화면의 { RS: 상대별 후보, at: 상대별로 보이는 덱 } */
  const PN = new Map(); let PNX = { RS: [], at: {} };
  const pnOf = (QS, RS) => { const P = {}; if (PN.size && QS.filter((Q) => Q.length).length > 1) QS.forEach((Q, k) => { const d = Q.length && PN.get(setKey(Q)), x = d && RS[k].find((y) => setKey(y.deck) === setKey(d)); if (x) P[k] = Object.assign({}, x, { no: [], pin: x }); }); return P; };
  const pnLs = (L, k, P) => { const U = new Set([].concat(...Object.keys(P).filter((j) => +j !== k).map((j) => P[j].deck.map(canon)))); return U.size ? L.filter((x) => !x.deck.some((y) => U.has(canon(y)))) : L; }; /* 다른 상대에게 고른 덱의 니케가 없는 후보만 */
  function pnSet(k, deck) { const c = deck.map(canon); PN.forEach((d, q) => { if (d.some((x) => c.indexOf(canon(x)) >= 0)) PN.delete(q); }); PN.set(setKey(logQuery(k)), deck); }
  function pnGo(m, k, deck) {
    const was = [...PN], L0 = FG.L, F0 = FG.k, q = setKey(logQuery(k)); if (m === 'u') PN.delete(q); else if (m === 'p') pnSet(k, deck);
    else { const P = {}; st.lqs.forEach((_, j) => { const d = PN.get(setKey(logQuery(j))); if (d && j !== k) P[j] = { deck: d }; }); const L = pnLs(PNX.RS[k] || [], k, P), i = PN.has(q) ? L.findIndex((x) => setKey(x.deck) === setKey(deck)) : -1, n = L.length, N = L[(i + 1) % n], x = N && setKey(N.deck) === setKey(deck) ? L[(i + 2) % n] : N; if (!x || setKey(x.deck) === setKey(deck)) { snack('이 상대에게 낼 다른 덱이 없습니다'); return; } pnSet(k, x.deck); }
    const now = PNX.at[k]; renderLog(); inAn('#lg-res .lg-pg .lg-cw'); const e = $('#lg-res .lg-plan'); if (e && e.getBoundingClientRect().top < 56) e.scrollIntoView({ block: 'start', behavior: fxOn() ? 'smooth' : 'auto' });
    if (m !== 'u' && now !== PNX.at[k]) snack('상대 ' + (k + 1) + '의 덱을 바꿨습니다', () => { PN.clear(); was.forEach(([a, b]) => PN.set(a, b)); if (FG.k === F0) FG.L = L0; renderLog(); });
  }
  const majority = (n) => Math.floor(n / 2) + 1; /* 3덱 중 2 · 5덱 중 3 */
  let ALTR = () => '', ALTO = false; /* '상대별 다른 후보' 펼침 */
  const popular = (n) => [...deckStats().dk.values()].filter((c) => c.n >= 3).sort((a, b) => (b.hz + 2 * b.r) - (a.hz + 2 * a.r) || b.w - a.w).slice(0, n || 6); /* 지금 핫한 덱: 많이 나온 덱, 최근 7일 기록은 3배로 침, 옛 시즌은 조금 낮춤(csW) */
  /* 방덱 순위: 공격·방어를 아는 기록에서 방어 쪽 덱이 막은 비율. 판 수가 적은 덱이 100%로 맨 위에 오지 않게 (막음+1)/(판+3)으로 줄 세움, 2판 이상 */
  const ps = (t, x, n) => '<span>' + t + '</span><b class="' + (x[0] / x[1] >= 0.55 ? 'g' : x[0] / x[1] < 0.45 ? 'r' : '') + '">' + pct(x) + '</b><span>' + n + '</span>', dfL = (c) => ps('막을 확률', [Math.min(0.99, Math.max(0.01, dsF(dvS().n).v(c))), 1], c.d[1] ? c.d[0] + '승 ' + (c.d[1] - c.d[0]) + '패' : ''); /* 덱 카드의 승률 줄 */
  /* 시즌 비중으로 센 방어 기록이 2판 이상인 덱만, 막을 확률 순. 옛날 기록만 있는 덱은 최대 10%p 낮춰 줄 세움(화면의 확률은 그대로) */
  const defTop = () => { const v = dsF(dvS().n).v, s = (c) => v(c) - 0.1 * (1 - c.dz / c.d[1]) - 0.1 * faded(c.deck); return [...deckStats().dk.values()].filter((c) => c.dz >= 1.999 && c.d[0]).sort((a, b) => s(b) - s(a) || b.dz - a.dz).slice(0, 6); };
  /* 3덱·5덱 추천: 방어 기록이 있는 덱 중 니케가 하나도 겹치지 않는 n덱. 막을 가능성의 합이 가장 큰 묶음을 고름. 3덱은 defVal, 5덱은 막은 비율 */
  let DS = {}, DSk = null;
  /* 챔피언 아레나로 보이는 기록: 한 사람이 5분 안에 이어 올린 4~5판에서 공격 쪽끼리도 방어 쪽끼리도 니케가 안 겹침(스페셜 아레나는 3판까지) */
  function champOf(R) {
    const C = new Set(); let g = null; const end = () => { if (g && g.r.length >= 4) g.r.forEach((x) => C.add(x)); };
    R.filter((x) => x.t && !x.s && x.w.length === 5 && x.l.length === 5).sort((a, b) => (a.u == null ? -1 : a.u) - (b.u == null ? -1 : b.u) || a.t - b.t).forEach((x) => {
      const [A, D] = (x.a === 'l' ? [x.l, x.w] : [x.w, x.l]).map((d) => d.map(canon));
      if (!g || g.u !== x.u || g.r.length > 4 || x.t - g.t > 3e5 || A.some((k) => g.A.has(k)) || D.some((k) => g.D.has(k))) { end(); g = { u: x.u, r: [], A: new Set(), D: new Set() }; }
      g.r.push(x); g.t = x.t; A.forEach((k) => g.A.add(k)); D.forEach((k) => g.D.add(k));
    });
    end(); return C;
  }
  /* 막을 확률: 그 아레나에서 많이 나온 공격덱 16개를 막을 확률(vsModel)의 평균을 10판으로 치고, 실제 방어 기록을 더함. 최근 7일에 나온 공격덱은 3배로 셈 → 새 기록이 들어올 때마다 바뀜.
     루레나·스레나는 챔피언 아레나로 보이는 전투를 빼고(5덱에 니케를 나눈 덱이 섞이지 않게. 2026-12-29 사용자 결정), 챔레나는 시즌 42부터의 기록까지 모두 씀.
     가려 둔 방어전으로 시험(2026-12-30, 3077판): 막은 덱을 더 높게 준 비율 막은 비율만 61~63%, 이 식 65% */
  function defVal(S, n) {
    const pick = (R) => R.filter((x) => (x.a === 'w' || x.a === 'l') && x.w.length === 5 && x.l.length === 5); let B; if (n !== 5) { const C = champOf(S.O); B = pick(S.O).filter((x) => !C.has(x)); } if (!B || B.length < 30) B = pick(tierStats().R);
    const V = dsV(), m = new Map(), Q = new Map(), wk = Date.now() - 7 * 864e5; B.forEach((x) => { const [A, D, y] = x.a === 'w' ? [x.w, x.l, 0] : [x.l, x.w, 1], k = setKey(A), q = Q.get(k) || [A, 0], d = setKey(D), z = m.get(d) || [0, 0]; q[1] += (x.t || 0) > wk && !x.s ? 3 : 1; Q.set(k, q); z[0] += y; z[1]++; m.set(d, z); });
    const T = [...Q.values()].sort((a, b) => b[1] - a[1]).slice(0, 16), tw = T.reduce((a, x) => a + x[1], 0) || 1, mv = new Map(), v = (c) => { let x = mv.get(c.k); if (x === undefined) { const z = m.get(c.k) || [0, 0]; mv.set(c.k, x = (10 * T.reduce((a, [A, w]) => a + w * (1 - V(A, c.deck)), 0) / tw + z[0]) / (10 + z[1])); } return x; };
    /* 후보: 모든 기록에서 3판 이상 나왔거나 한 번이라도 막은 덱 + 사용자가 준 덱 */
    const bOk = (d) => { const B = new Set(d.map((x) => +(E.get(x) || {}).b)); return [1, 2, 3].every((b) => B.has(b)) || [...B].some((b) => !(b >= 1 && b <= 3)); }, /* 풀버스트를 켤 수 없는 덱(챔피언 아레나에서 버리는 덱)은 추천하지 않음 */ L = [...S.dk.values()].filter((c) => c.deck.length === 5 && (c.n >= 3 && c.w || c.d[0]) && bOk(c.deck)), K = new Set(L.map((c) => c.k)); if (n !== 5) dfSets().forEach((T2) => T2.forEach((c) => { if (!K.has(c.k)) { K.add(c.k); L.push(c); } }));
    /* 니케를 바꿔 만든 덱: 기록이 없으므로 원래 덱(top)보다 잘 막는다고는 하지 않음 */
    const sub = (c, top) => { const o = mv.get(c.k), x = Math.max(0.02, Math.min(top, v(c))); mv.set(c.k, x); sb.set(c.k, Math.max(x, (sb.has(c.k) && o) || 0)); mv.set(c.k, sb.get(c.k)); return mv.get(c.k); }, sb = new Map(); return { L, v, K, sub };
  }
  const defOk = (n) => DSk === deckStats() && DS.o === owned() && DS.x === exSet() && !!DS['L' + n] && DS.v === dsV(); let dfsH = () => '', dfH = () => '';
  const dsV = () => bdAs('d', vsModel), dsNow = () => { const S = deckStats(), O = owned(), X = exSet(), V = dsV(); if (DSk !== S || DS.o !== O || DS.x !== X || DS.v !== V) { if (DSk && (DS.o !== O || DS.x !== X)) [1, 3, 5].forEach((n) => { DFV[n] = []; }); DSk = S; DS = { o: O, x: X, v: V }; } return S; }, dsF = (n) => { const S = dsNow(), k = n === 5 ? 'f5' : 'f3'; return DS[k] || (DS[k] = defVal(S, n)); };
  /* 추천 계산을 12ms씩 나눠서 미리 해 둠 → 화면이 멈추지 않음 */
  function defPrep(cb, n) { gpWarm(() => defPrep2(cb, n)); }
  /* 첫 검색이 멈칫하지 않게, 후보 덱들의 버스트 시간과 표를 한가할 때 8ms씩 미리 셈(육성이 바뀌면 다시). 계산 결과는 그대로 */
  let WMK = '', WMT = 0; const wmKey = () => bdAs('s', bdK) + (deckStats().O.length);
  function srchPrep() {
    clearTimeout(WMT); if (WMK === wmKey()) return; WMT = setTimeout(() => gpWarm(() => { const k = wmKey(), S = deckStats(), h = popular(1)[0]; if (WMK === k || !h || document.hidden) return; const L = [...S.dk.values()].filter((o) => o.n >= 3 && o.deck.length === 5); let i = 0;
      const go = () => { if (busy()) { WMT = setTimeout(go, 150); return; } if (wmKey() !== k) return; const t = performance.now(); bdAs('s', () => { const V = vsModel(), V0 = bdNow() ? bdMute(vsModel) : V; while (i < L.length && performance.now() - t < 8) { const D = L[i++].deck; V(D, h.deck); if (V0 !== V) V0(D, h.deck); } }); if (i < L.length) WMT = setTimeout(go, 4); else WMK = k; }; go(); }), 60);
  }
  function defPrep2(cb, n) {
    n = n || dvS().n; dsV(); const f = dsF(n), D0 = DS; let i = 0;
    const go = () => { if (busy()) { setTimeout(go, 150); return; } if (DS !== D0) { defPrep2(cb, n); return; } const a = performance.now(), ms = cb && st.ltab === 'd' ? 24 : 12, on = () => performance.now() - a < ms; /* 유저가 기다리는 중이면 조금 더 길게 */ while (i < f.L.length && on()) f.v(f.L[i++]); if (i >= f.L.length && !DS['L' + n]) { const g = dfGen(n); let r = null; while (on() && !(r = g.next()).done); if (r && r.done) dfSetL(n, r.value); } if (!DS['L' + n]) setTimeout(go, 0); else if (cb) setTimeout(cb, 0); }; setTimeout(go, 0);
  }
  /* 사용자가 준 방덱 14세트(10세트 2026-12-29, 끝의 네 세트 2026-12-31 커뮤니티 '스레나 방덱' 글. | 뒤는 글이 함께 적은 대신 쓸 니케). 추천에 늘 나오는 것이 아니라 다른 후보와 똑같이 점수로 겨룸. 블라블라 코드, 자리 순서대로. 5109|5186 = 에밀리아가 없으면 홍련 : 신살. 승패 기록이 아니므로 판 수·승률에는 넣지 않음 */
  const DFSET = `5043 5170 5054 5169 1010/5134 5021 5051 5177 5066/5161 5109|5186 1021 5008 1020
5161 1010 5008 1012 1020/5155 5007 5109|5186 5169 5021/5043 5054 1021 5066 5134
1021 5111 5054 5170 5169/5043 5021 5051 5177 5066/5074 5148 5127 5008 1020
5111 5054 5169 5007 5161/1021 5170 5066 5043 3004/5186 1010 5074 5008 1020
5169 5008 5186 5054 5127/1021 5170 5161 5043 1020/5134 5021 5051 5177 5066
5155 5054 5169 5066 5127/5074 5186 3004 5008 1020/1021 5043 5021 5148 5161
5111 5170 5054 5161 5169/1021 5074 5043 5186 5134/5021 5177 5051 1020 5066
5170 5066 5043 5045 5134/1021 5111 5054 5161 5169/5074 5186 5008 5021 1020
5185 5169 5008 1010 5021/5177 5066 5051 5134 1020/1021 5043 5054 5186 5161
5074 1020 5043 5186 5111/5155 5066 1010 1021 5021/5169 5008 5148 5054 5161
1020 5186 5124|5127 5008 5002/1021 5043 5170 5161 5169/5134 5051 5021 5177 5066
1020 5186 5124|5127 5008 5002/1021 5043 5054 5170 5169/5155 5134 5066 5045|5101 5161
1020 5186 5124|5127 5008 5002/1021 5043 5134 5066 5054/5155 5156 5170 5169 5161
1020 5186 5124 5008 5002/1021 5043 5054 5066 5127/5155 5156 5170 5169 5161`.split('\n').map((l) => l.split('/').map((d) => d.split(' ')));
  /* dfI = 보고 있는 추천 번호 */
  const dfI = { 1: 0, 3: 0, 5: 0 }, dkRow = (deck) => { const k = setKey(deck); return { ...(deckStats().dk.get(k) || { d: [0, 0] }), deck, k }; };
  const setKs = (L) => L.map((c) => c.k).sort().join('/');
  function dfSets() {
    const mk = (T, q) => T.map((d) => d.map((x) => { const o = x.split('|'); return (pickVariant(o[Math.min(q, o.length - 1)]) || {}).id; }));
    return [].concat(...DFSET.map((T) => (T.some((d) => d.some((x) => x.indexOf('|') > 0)) ? [mk(T, 0), mk(T, 1)] : [mk(T, 0)]))).filter((T) => T.every((d) => d.every(Boolean))).map((T) => T.map(dkRow));
  }
  /* 아레나별 추천: 니케가 안 겹치는 n덱 묶음을 과반을 막을 확률 순으로. 가장 좋은 묶음보다 10%p 넘게 낮으면 보이지 않아서 개수는 기록에 따라 달라짐(최대 DFMAX).
     같은 덱은 세 묶음까지만 써서 비슷한 추천만 이어지지 않게 함.
     안 키운 니케·미보유 니케는 되도록 한 명도 넣지 않음(2026-12-31 사용자). ① 기록에 있는 덱 중 모두 키운 덱 ② 모자라면 안 키운 니케를 하는 일이 같은 키운 니케로 바꾼 덱 ③ 그래도 남으면 묶음을 짠 뒤 남은 키운 니케로 채움.
     한 명도 안 섞인 묶음이 있으면 그것만 보이고, 없으면 섞인 수가 적고 섞인 덱이 한 덱에 몰린 묶음부터 */
  const DFMAX = 20, DFV = { 1: [], 3: [], 5: [] }; /* DFV = 새로고침하기 전에 본 묶음 */
  /* 니케가 안 겹치는 n덱을 빔 탐색으로(C = 점수순 후보 [덱, 니케 번호들, 점수], m = 꼭 넣을 덱, rt = 묶음의 점수). 위쪽 덱끼리는 니케가 많이 겹쳐서 후보를 넓게 봄 */
  function dfBeam(C, n, m, rt) {
    let B = [{ L: m ? [m] : [], u: new Set(m ? m[1] : []), s: m ? m[2] : 0, i: -1 }];
    for (let d = m ? 1 : 0; d < n; d++) { const X = []; B.forEach((b) => { for (let i = b.i + 1, k = 0; i < C.length && k < 40; i++) { const c = C[i][1]; if (b.u.has(c[0]) || b.u.has(c[1]) || b.u.has(c[2]) || b.u.has(c[3]) || b.u.has(c[4])) continue; k++; X.push([b.s + C[i][2], b, i]); } }); B = X.sort((a, b) => b[0] - a[0]).slice(0, 40).map(([s, b, i]) => { const u = new Set(b.u); C[i][1].forEach((c) => u.add(c)); return { L: b.L.concat([C[i]]), u, s, i }; }); if (!B.length) return []; }
    return B.map((b) => b.L.map((x) => x[0])).reduce((a, L) => { const s = rt(L); return !a || s > a.s ? { L, s } : a; }, null).L;
  }
  /* 안 키운 니케 자리에 넣을 키운 니케: 버스트 단계가 같고 하는 일이 하나는 같은 니케를, 남은 네 명과 함께 쓰인 기록이 많은 순으로. any = 하는 일이 달라도 됨 */
  let sbC = { S: null, X: null, O: null, L: [] }; const sbAll = () => { const S = deckStats(), X = exSet(), O = owned(); if (sbC.S !== S || sbC.X !== X || sbC.O !== O) sbC = { S, X, O, L: [...S.nk.values()].filter((o) => o.n >= 3 && !lacks([o.id]).length).map((o) => ({ x: o.id, c: canon(o.id), b: (E.get(o.id) || {}).b, t: new Set(tgOf(o.id).map((t) => t[0])), n: o.n })) }; return sbC.L; };
  function dfSubs(deck, y, used, k, any) {
    const S = deckStats(), b = (E.get(y) || {}).b, ty = tgOf(y).map((t) => t[0]), R = deck.filter((x) => x !== y).map(canon), F = fadeS(), out = [];
    sbAll().forEach((o) => { if (o.b !== b || used.has(o.c) || R.indexOf(o.c) >= 0 || (!any && F.has(o.c))) return; const same = ty.filter((t) => o.t.has(t)).length; if (!any && ty.length && !same) return; let s = 0, m = 0; R.forEach((c) => { const q = S.co.get(c < o.c ? c + '|' + o.c : o.c + '|' + c), w = q ? q[1] : 0; if (w >= 2) m++; s += Math.log(1 + w); }); if (!any && m < 2) return; out.push([o.x, s + 0.6 * same + 0.3 * Math.log(o.n) - (F.has(o.c) ? 3 : 0)]); });
    return out.sort((p, q) => q[1] - p[1]).slice(0, k).map((p) => p[0]);
  }
  /* 덱 c 의 안 키운 니케를 모두(안 되면 되는 만큼) 바꾼 덱들. 자리는 자리 기록으로 다시 정함 */
  function* dfFill(f, c, used, k, any) {
    let B = [c.deck]; const top = f.v(c); for (const y of lacks(c.deck, true)) { const N = []; B.forEach((d) => { const L = dfSubs(d, y, used, k, any); if (L.length) L.forEach((x) => N.push(d.map((z) => (z === y ? x : z)))); else N.push(d); }); B = N.slice(0, 6); }
    const out = []; for (const d of B) { const ch = d.filter((x) => c.deck.indexOf(x) < 0).length; if (!ch) continue; const o = dkRow(dvLay(d, c.deck)); if (lacks(o.deck, true).length > lacks(d, true).length) o.deck = d; if (!f.K.has(o.k)) { if (o.n >= 3) f.v(o); else f.sub(o, top - (any ? 0.05 : 0.01) * ch); } out.push(o); yield; }
    return out.sort((a, b) => f.v(b) - f.v(a));
  }
  function* defG(n) {
    const f = dsF(n), V = DFV[n], lm = new Map(), lk = (c) => { const k = c.deck.join(); let v = lm.get(k); if (v === undefined) lm.set(k, v = lacks(c.deck, true).length); return v; }, fm = new Map(), fd = (c) => { let v = fm.get(c.k); if (v === undefined) fm.set(c.k, v = faded(c.deck)); return v; }, fa = (L) => 0.1 * L.reduce((a, c) => a + fd(c), 0), no = (L) => L.reduce((a, c) => a + lk(c), 0);
    /* 새로고침: 본 묶음의 덱과 닮은 덱일수록 뒤로 */
    const sn = [].concat(...V.map((x) => x.L.map((c) => c.deck.map(canon)))), pm = new Map(), like = (c) => { let v = pm.get(c.k); if (v === undefined) { const k = c.deck.map(canon); v = 0; sn.forEach((u) => { const o = ovN(u, k); v = Math.max(v, o > 3 ? 1 : o === 3 ? 0.3 : 0); }); pm.set(c.k, v); } return v; };
    const val = (c) => f.v(c) * Math.pow(0.1, lk(c)), rt = (L) => dvMaj(L.map(val), n) - 0.06 * no(L) - 0.06 * L.reduce((a, c) => a + like(c), 0) - fa(L), pk = (L) => ({ L: L.slice().sort((a, b) => val(b) - val(a)), no: no(L), s: dvMaj(L.map(f.v), n) - fa(L), r: rt(L) });
    const P = f.L.slice().sort((a, b) => f.v(b) - 0.1 * fd(b) - f.v(a) + 0.1 * fd(a)), some = !!(owned() || exSet().size), old = new Set(V.map((x) => setKs(x.L))), same = Math.floor(n / 3);
    const run = function* (C0) {
      const G = [], K = new Set(old), U = new Map(), put = (x) => { const k = setKs(x.L); if (K.has(k)) return; K.add(k); G.push(x); x.L.forEach((c) => U.set(c.k, (U.get(c.k) || 0) + 1)); }, C = C0.map((c) => [c, c.deck.map(canon), val(c) - 0.06 * lk(c) - 0.12 * like(c) - 0.12 * fd(c)]).sort((a, b) => b[2] - a[2]);
      if (n === 1) { const S1 = []; C.slice(0, 300).forEach(([c, k]) => { if (G.length < DFMAX && like(c) < 1 && !S1.some((u) => ovN(u, k) > 3)) { S1.push(k); put(pk([c])); } }); }
      else {
        let r = dfBeam(C, n, null, rt); yield; if (r.length) put(pk(r));
        for (let i = 0; i < C.length && i < 30; i++) { const c = C[i]; if ((U.get(c[0].k) || 0) > 2) continue; r = dfBeam(C.filter((y) => (U.get(y[0].k) || 0) < 3), n, c, rt); yield; if (r.length) put(pk(r)); }
        if (n === 3) dfSets().forEach((T) => { const x = pk(T); if (!x.no || C0 === P) put(x); });
      }
      return G;
    };
    const best = (G) => Math.max(...G.map((x) => x.s)), clean = P.filter((c) => !lk(c)); let G = clean.length ? yield* run(clean) : [], T = P;
    if (some) { /* 모두 키운 덱만으로 충분히 좋으면(제한 없이 짠 것과 5%p 안쪽) 바꾼 덱은 만들지 않음 */
      const free = (L) => dvMaj(L.map(f.v), n) - fa(L), top = n === 1 ? f.v(P[0]) - fa([P[0]]) : free(dfBeam(P.map((c) => [c, c.deck.map(canon), f.v(c) - 0.12 * fd(c)]), n, null, free)); yield;
      if (!G.length || best(G) < top - 0.05 || G.length < 5) {
        const N = new Map(); let left = 70; for (const c of P) { const q = lk(c); if (!q || q > 3) continue; if (!left--) break; (yield* dfFill(f, c, new Set(), q > 1 ? 2 : 3)).slice(0, 2).forEach((o) => { if (!f.K.has(o.k)) N.set(o.k, o); }); }
        T = P.concat([...N.values()]); G = yield* run(T.filter((c) => !lk(c)));
        if (!G.length) { /* 남은 키운 니케로 채움 */
          const R = (yield* run(T)).sort((a, b) => b.r - a.r).slice(0, 20), K = new Set(); G = [];
          for (const x of R) { const L = x.L.slice(); for (const any of [0, 1]) for (let i = 0; i < L.length; i++) { if (!lk(L[i])) continue; const u = new Set([].concat(...L.map((c) => c.deck.map(canon)))), W = yield* dfFill(f, L[i], u, 2, any); const w = W.sort((a, b) => lk(a) - lk(b) || f.v(b) - f.v(a))[0]; if (w && lk(w) < lk(L[i])) L[i] = w; } const y = pk(L), k = setKs(L); if (!K.has(k) && !old.has(k)) { K.add(k); G.push(y); } }
          const m = Math.min(...G.map((x) => x.no)); G = m ? G : G.filter((x) => !x.no);
        }
      }
    }
    if (V.length) { const X = G.filter((x) => !V.some((y) => x.L.filter((c) => y.L.some((d) => ovN(d.deck.map(canon), c.deck.map(canon)) > 3)).length > same)); if (X.length) G = X; G.sort((a, b) => b.r - a.r); const r = G.length ? G[0].r : 0; return G.filter((x) => x.r >= r - 0.1).slice(0, DFMAX); }
    const top = G.length ? best(G) : 0; return G.filter((x) => x.no || x.s >= top - 0.1).sort((a, b) => (a.no && b.no ? b.r - a.r : a.no - b.no || b.s - a.s)).slice(0, DFMAX);
  }
  const dfGen = (n) => DS['G' + n] || (DS['G' + n] = defG(n)); /* 여러 곳에서 기다려도 한 번만 계산 */
  const dfSetL = (n, L) => { dfI[n] = DFV[n].length; return (DS['L' + n] = DFV[n].concat(L)); };
  const defSets = (n) => { dsF(n); return DS['L' + n] || dfSetL(n, gpRun(dfGen(n))); };
  const dfCur = (n) => { const L = defSets(n); return L[dfI[n]] || L[0]; };
  const pgn = (i, N, at, n) => '<span class="lg-pgn"><button type="button" ' + at + '="-1" data-n="' + n + '" aria-label="이전 추천">‹</button><b>' + (i + 1) + ' / ' + N + '</b><button type="button" ' + at + '="1" data-n="' + n + '" aria-label="다음 추천">›</button></span>', dfR = (d, W, mine) => '<span>' + d.map((x) => pkCard(x, lacks(d, true).indexOf(x) >= 0 ? 'no' : W && !inDeck(W, x) ? (mine.has(canon(x)) ? 'mv' : 'df') : '')).join('') + '</span>'; /* df = 새로 넣은 니케, mv = 다른 덱에서 옮겨 온 니케 */
  /* 추천 새로고침: 지금까지 본 묶음은 앞에 남겨 두고(‹ 로 다시 볼 수 있음) 덱이 거의 겹치지 않는 새 묶음을 뒤에 붙임. 더 없으면 처음 묶음부터 다시 */
  let RFJ = 0; function dfNew(n, b) {
    if (RFJ) return; const D0 = DS, L = defSets(n); RFJ = 1; b.classList.add('sp'); b.setAttribute('aria-busy', 'true'); DFV[n] = L.filter((x) => x.sn); const g = defG(n), t0 = performance.now();
    const end = (R) => { RFJ = 0; if (DS !== D0) return; const nw = R.length && R[0].no <= L[0].no + 2 && R[0].r > L[0].r - 0.25; if (nw) dfSetL(n, R); else { DFV[n] = []; L.forEach((x) => { x.sn = 0; }); dfI[n] = 0; if (L.length < 2) snack('다른 조합이 없습니다'); } dfDraw(n); dfFoc('#lg-d' + n + ' [data-dfr]'); pgAn('#lg-d' + n + ' .lg-pops', 1); };
    const go = () => { if (DS !== D0) { RFJ = 0; return; } const a = performance.now(); let r = null; while (performance.now() - a < 12 && !(r = g.next()).done); if (!r || !r.done) setTimeout(go, 0); else setTimeout(() => end(r.value), Math.max(0, 260 - (performance.now() - t0))); }; setTimeout(go, 0); sharedLoad();
  }
  const dfDraw = (n) => { const e = $('#lg-d' + n); if (e) e.outerHTML = dfH(n); };
  /* ---------- 남은 덱 추천(2027-01-01 유저 피드백: 1번 덱에 쓴 니케를 뺀 2·3번 덱 추천) ----------
     내 방덱을 일부만 넣었을 때, 넣은 덱은 그대로 두고 나머지 자리의 덱을 과반을 막을 확률이 높은 순으로. 이미 쓴 니케는 나오지 않음.
     니케가 몇 명만 든 덱은 그 니케가 모두 든 덱 중에서 고름(기록에 없으면 그 덱은 비워 두고 나머지만). 후보·점수·안 키운 니케를 바꾸는 방법은 아레나별 추천과 같음 */
  const RT = { k: '', D: null, L: null, i: 0, t: 0 }, rtOn = () => { const M = dvMine(); return M.some((a) => a.some(Boolean)) && !M.every(dvFull); }, rtKey = () => JSON.stringify([dvS().n, dvMine()]);
  function* rtG(n, M) {
    const f = dsF(n), cs = (a) => a.filter(Boolean).map(canon), used = new Set([].concat(...M.map(cs))), fix = [], part = [], blank = []; M.forEach((a, i) => (dvFull(a) ? fix : a.some(Boolean) ? part : blank).push(i)); for (const c of f.L) { f.v(c); yield; }
    const FP = fix.map((i) => f.v(dkRow(M[i]))), some = !!(owned() || exSet().size), nl = (c, own) => lacks(c.deck, true).filter((x) => own.indexOf(canon(x)) < 0).length, it = (c, own) => { const no = nl(c, own); return [c, c.deck.map(canon), f.v(c) * Math.pow(0.1, no) - 0.1 * faded(c.deck), no]; };
    const pool = function* (own) { /* 이 자리에 넣을 수 있는 덱 [덱, 니케 번호들, 점수, 안 키운 니케 수] */
      const P = f.L.filter((c) => { const k = c.deck.map(canon); return own.every((x) => k.indexOf(x) >= 0) && !k.some((x) => used.has(x) && own.indexOf(x) < 0); }).sort((a, b) => f.v(b) - f.v(a)), O = P.map((c) => it(c, own)), K = new Set(P.map((c) => c.k)); yield;
      if (some) { let left = 40; for (const c of P) { const q = nl(c, own); if (!q || q > 3) continue; if (!left--) break; for (const o of (yield* dfFill(f, c, used, 2)).slice(0, 2)) { const y = it(o, own); if (!K.has(o.k) && own.every((x) => y[1].indexOf(x) >= 0) && y[3] < q) { K.add(o.k); O.push(y); } } } }
      return O.sort((a, b) => b[2] - a[2]);
    };
    const rt = (L) => dvMaj(FP.concat(L.map((c) => f.v(c) * Math.pow(0.1, nl(c, c.own || [])))), n) - 0.1 * L.reduce((a, c) => a + faded(c.deck), 0);
    let B = [{ L: [], at: [], u: new Set(), s: 0 }]; for (const p of part) { const own = cs(M[p]), C = (yield* pool(own)).slice(0, 30), X = []; B.forEach((b) => C.forEach(([c, k, v]) => { if (!k.some((x) => b.u.has(x))) X.push({ L: b.L.concat(Object.assign({}, c, { own })), at: b.at.concat(p), u: new Set([...b.u, ...k]), s: b.s + v }); })); if (X.length) B = X.sort((a, b) => b.s - a.s).slice(0, 12); yield; }
    const C0 = blank.length ? yield* pool([]) : [], G = [], U = new Map(), put = (b, L) => { if (!L.length && !b.L.length) return; const W = b.L.map((c, i) => ({ c, at: b.at[i] })).concat(L.slice().sort((x, y) => f.v(y) - f.v(x)).map((c, i) => ({ c, at: blank[i] }))).sort((x, y) => x.at - y.at), D = W.map((x) => x.c); if (G.some((g) => D.every((c) => g.D.some((d) => ovN(c.deck.map(canon), d.deck.map(canon)) > 3)))) return; L.forEach((c) => U.set(c.k, (U.get(c.k) || 0) + 1)); G.push({ W, D, no: D.reduce((a, c) => a + nl(c, c.own || []), 0), s: rt(D) }); };
    for (const b of B.slice(0, blank.length ? 4 : 12)) {
      const C = C0.filter((x) => !x[1].some((k) => b.u.has(k))), r2 = (L) => rt(b.L.concat(L)); let m = blank.length, r = []; while (m && !(r = dfBeam(C, m, null, r2)).length) m--; yield; put(b, r);
      for (let i = 0; m && i < C.length && i < 24; i++) { if ((U.get(C[i][0].k) || 0) > 2) continue; r = dfBeam(C.filter((y) => (U.get(y[0].k) || 0) < 3), m, C[i], r2); yield; if (r.length) put(b, r); }
    }
    const big = Math.max(0, ...G.map((x) => x.D.length)), H = G.filter((x) => x.D.length === big), lo = Math.min(...H.map((x) => x.no)), T = H.filter((x) => x.no === lo).sort((a, b) => b.s - a.s); return T.filter((x) => x.s >= T[0].s - 0.1).slice(0, 10);
  }
  const rtT = (A) => { const a = A || dvMine().map((x, i) => (dvFull(x) ? -1 : i)).filter((i) => i >= 0); return I_SHD + (dvS().n > 1 ? a.map((i) => i + 1).join('·') + '번 ' : '') + '덱 추천'; };
  function rtHtml() {
    if (RT.k !== rtKey() || RT.D !== DS || !RT.L) return '<p class="lg-none">추천할 덱을 찾는 중…</p>'; const x = RT.L[RT.i]; if (!x) return '<p class="lg-none">지금 덱과 니케가 겹치지 않는 추천 덱이 없습니다</p>';
    return '<div class="lg-sec" id="lg-dx"><div class="lg-hh"><h2>' + rtT(x.W.map((y) => y.at)) + '</h2><span class="lg-hs">' + (RT.L.length > 1 ? pgn(RT.i, RT.L.length, 'data-rtp', 'x') : '') + '<button type="button" class="lg-set" data-rtk>내 방덱에 넣기</button></span></div><div class="lg-pops df" data-swp="x">'
      + x.W.map(({ c, at }) => '<div class="lg-pp" role="button" tabindex="0"' + dmA(c.deck) + '><b class="lg-no">' + (at + 1) + '</b>' + dfR(c.deck, c.own && dvMine()[at].filter(Boolean), new Set()) + dkTg5(c.deck) + '<div class="lg-pst">' + dfL(c) + '</div></div>').join('') + '</div></div>';
  }
  /* 화면을 먼저 보여 준 뒤 나눠서 계산 */
  function rtRun() {
    const e = $('#lg-rt'); if (!e) { clearTimeout(RT.t); return; } dsNow(); const k = rtKey(), D0 = DS; if (RT.k === k && RT.D === D0 && RT.L) return; clearTimeout(RT.t); RT.k = k; RT.D = D0; RT.L = null; RT.i = 0;
    const live = () => RT.k === k && DS === D0 && !!$('#lg-rt'); RT.t = setTimeout(() => gpWarm(() => { if (!live()) return; const g = rtG(dvS().n, dvMine().map((a) => a.slice())), go = () => { if (!live() || RT.L) return; const t = performance.now(); let r = null; while (performance.now() - t < 16 && !(r = g.next()).done); if (!r.done) { RT.t = setTimeout(go, 0); return; } RT.L = r.value; const o = $('#lg-rt'); o.innerHTML = rtHtml(); inAn('#lg-rt .lg-pp'); }; go(); }), 60);
  }
  function rtClick(t) {
    const p = t.closest('[data-rtp]'); if (p && RT.L) { const w = +p.dataset.rtp, N = RT.L.length; RT.i = (RT.i + w + N) % N; $('#lg-rt').innerHTML = rtHtml(); dfFoc('#lg-dx [data-rtp="' + w + '"]'); pgAn('#lg-dx .lg-pops', w); return true; }
    if (t.closest('[data-rtk]') && RT.L && RT.k === rtKey()) { const x = RT.L[RT.i], S = fxGet([...document.querySelectorAll('#lg-dx .lg-pp>span')]), d = dvS(), q = $('#lg-q'); dvUndo('방덱을 바꿨습니다'); x.W.forEach(({ c, at }) => { d.m[d.n][at] = c.deck.slice(); }); LTB.h = x.W[0].at; q.value = ''; q.style.height = ''; DV.s = DV.tx = null; dvGo(); window.scrollTo({ top: 0, behavior: S.length ? 'instant' : 'smooth' }); fxFly(S, '.lg-dv [data-slot^="m"]'); return true; }
    return false;
  }
  /* ---------- 방어 탭: 뚫린 방덱을 조금만 바꿔서, 같은 공격이 다시 와도 막게 ----------
     st.dv = { n: 1|3|5(루레나·스레나·챔레나), m: { n: [내 덱…] }, f: { n: [라운드마다 상대 공격덱…] }, p: { n: [뚫렸는지…] } }
     상대는 내 덱을 다 보고 어느 덱에 어느 공격덱을 붙일지 고르므로, 순서만 바꾸는 것은 소용없음 → 확률은 늘 상대에게 가장 유리하게 붙였을 때로 셈(2026-12-30 사용자).
     바꾸는 방법: 같은 버스트에 하는 일이 겹치는 니케로 한두 명 · 다른 덱의 니케 가져오기 · 기록에서 더 이긴 배치 */
  const dvNew = (n) => [...Array(n)].map(() => Array(5).fill(null)), dvS = () => { const d = st.dv && st.dv.m ? st.dv : (st.dv = { n: 3, m: {}, f: {}, p: {} }); [1, 3, 5].forEach((n) => { ['m', 'f'].forEach((k) => { if (!Array.isArray(d[k][n]) || d[k][n].length !== n) d[k][n] = dvNew(n); }); if (!Array.isArray(d.p[n])) d.p[n] = Array(n).fill(0); }); return d; };
  const DV = { i: 0, j: 0, k: '', R: null, t: 0 }, dvFull = (d) => d.every(Boolean);
  /* 평소 방어력: 가장 많이 나온 공격덱 12개를 막을 확률의 평균 */
  function dvG(D) {
    const S = deckStats(), V = vsModel(); if (!S.dg || S.dgV !== V) { S.dg = new Map(); S.dgV = V; S.dgA = [...S.dk.values()].sort((a, b) => b.a[1] - a.a[1]).slice(0, 12).map((c) => [c.deck, c.a[1]]); }
    const k = setKey(D); let g = S.dg.get(k); if (g === undefined) { const t = S.dgA.reduce((a, x) => a + x[1], 0); S.dg.set(k, g = S.dgA.reduce((a, [A, w]) => a + w * (1 - V(A, D)), 0) / t); } return g;
  }
  /* 뚫린 덱을 뚫었을 것 같은 상대 덱: 이 덱을 이긴 기록이 많은 순으로 3개 */
  const dvGuess = (D) => counters(D).filter((c) => c.deck.length === 5 && c.W > 0).sort((a, b) => b.W - a.W).slice(0, 3).map((c) => [c.deck, c.W]);
  /* 상대 덱들(F = [[덱, 무게]…])을 막을 확률. old = 그 상대와 방금 싸운 내 덱(won = 막았음): 같은 두 덱이 다시 싸우면 69%는 같은 결과이므로, 많이 닮을수록 그 결과를 하나 더 셈. 막은 덱의 니케를 바꾸면 이 몫이 줄어서, 못 뚫던 상대가 새로 뚫게 되는 것도 셈에 들어감 */
  const DVW = [0, 0, 0, 0.15, 0.45, 1.5], PERM5 = ((o) => { const go = (p) => { if (p.length === 5) o.push(p); else for (let i = 0; i < 5; i++) if (p.indexOf(i) < 0) go(p.concat(i)); }; go([]); return o; })([]);
  function dvB(D, F, old, won) { const d = D.map(canon), w = old ? DVW[ovN(d, old.map(canon))] : 0, t = F.reduce((a, x) => a + x[1], 0); return F.reduce((a, [A, g]) => { const o = vsP(A, D), T = o.W + o.L + 3; return a + g * (1 - (o.p * T + (won ? 0 : w)) / (T + w)); }, 0) / t; }
  /* 니케마다 기록에 나온 자리(1~5번)의 비율과 그 자리의 승률 → 자리 점수. 나온 적이 거의 없는 자리는 크게 낮음(비스킷 1번은 1,092번 중 0번) */
  const seatS = (x) => { const S = deckStats(), c = canon(x); if (!S.st) S.st = new Map(); let v = S.st.get(c); if (!v) { const o = S.nk.get(c), P = (o && o.p) || [0, 1, 2, 3, 4].map(() => [0, 0]), N = P.reduce((a, p) => a + p[1], 0), W = P.reduce((a, p) => a + p[0], 0), b = N ? W / N : 0.5; S.st.set(c, v = P.map((p) => ({ f: N ? p[1] / N : 0.2, N, s: Math.log((p[1] + 1) / (N + 5)) + 3 * ((p[0] + 20 * b) / (p[1] + 20) - b) }))); } return v; };
  /* 요즘 안 쓰는 니케: 최근 세 시즌 챔피언 아레나와 우리 기록에서 쓰인 비율(큰 쪽)이 2%가 안 되거나, 10%가 안 되면서 가장 많이 쓰이던 때의 35%도 안 되는 니케(홍련: 최고 약 37% → 8%). 최근 세 시즌에 처음 나온 니케는 뺌.
     고정 목록이 아니라 기록이 바뀌면 함께 바뀜 → 방덱 추천에서 뒤로 보냄(2026-12-31 사용자: 요즘 홍북이는 아무도 안 씀) */
  function fadeS() {
    const S = deckStats(); if (S.fd) return S.fd; const T = new Map(), B = { n: 0, m: new Map() }; S.R.forEach((r) => { let o = B; if (r.cs) { o = T.get(r.cs); if (!o) T.set(r.cs, o = { n: 0, m: new Map() }); } o.n++; [r.w, r.l].forEach((d) => d.forEach((x) => { const c = canon(x); o.m.set(c, (o.m.get(c) || 0) + 1); })); });
    const K = [...T.keys()].sort((a, b) => a - b), rate = (L, c) => { let n = 0, w = 0; L.forEach((k) => { const o = T.get(k); n += o.n; w += o.m.get(c) || 0; }); return n ? w / n : 0; }; S.fd = new Set(); if (K.length < 6) return S.fd; const U = new Set(DFSET.flat(2).join('|').split('|').map((x) => 'c' + x)); /* 받은 방덱에 든 니케는 지금 쓰이는 것으로 봄 */
    S.nk.forEach((o, c) => { const f = K.findIndex((k) => T.get(k).m.has(c)); if (f < 0 || f >= K.length - 3 || U.has(c)) return; const u = Math.max(rate(K.slice(-3), c), B.n >= 100 ? (B.m.get(c) || 0) / B.n : 0); let top = 0; for (let i = 0; i + 3 <= K.length; i++) top = Math.max(top, rate(K.slice(i, i + 3), c)); if (u < 0.02 || (u < 0.1 && u < 0.35 * top)) S.fd.add(c); }); return S.fd;
  }
  const faded = (deck) => { const F = fadeS(); return deck.reduce((a, x) => a + F.has(canon(x)), 0); };
  const seatOk = (x, i) => { const p = seatS(x)[i]; return p.N < 20 || p.f >= 0.08; };
  /* 니케를 바꾼 덱의 배치: 같은 5명이 기록에서 2판 이상 이긴 배치가 있으면 그대로, 없으면 자리 점수의 합이 가장 큰 배치. 남은 니케(D0에 있던 니케)는 되도록 있던 자리에 */
  const dvLay = (Z, D0) => { const S = deckStats(), w = S.dk.get(setKey(Z)), od = w && [...w.od.values()].filter((q) => q.w >= 2).sort((a, b) => b.w - a.w || b.n - a.n)[0]; if (od) return od.deck; const T = Z.map((x) => seatS(x).map((p) => p.s)), at = Z.map((x) => D0.findIndex((y) => canon(y) === canon(x))); let best = null, bs = -1e9; PERM5.forEach((o) => { let s = 0; for (let i = 0; i < 5; i++) s += T[o[i]][i] - (at[o[i]] >= 0 && at[o[i]] !== i ? 0.45 : 0); if (s > bs) { bs = s; best = o; } }); return best.map((k) => Z[k]); };
  /* 덱 하나의 후보: 그대로 + 니케 한 명 교체(뚫린 덱은 두 명까지) + 기록에 있는 닮은 덱 */
  function dvCand(D, F, hit, all, FF) { /* FF = 넣은 상대 덱 전부 */
    const S = deckStats(), V = vsModel(), d0 = D.map(canon), b0 = btEnd(D, D, true), no0 = lacks(D).length, M = new Map(), tg = (x) => new Set(tgOf(x).map((t) => t[0])), A0 = FF.length > 1 ? FF.map((f) => f[0][0]) : F ? [F[0][0]] : null;
    const co = (a, b) => { const q = S.co.get(a < b ? a + '|' + b : b + '|' + a); return q ? q[1] : 0; };
    const quick = (E1) => (A0 ? 1 - A0.reduce((a, x) => a + V(x, E1), 0) / A0.length : dvG(E1)), ok = (E1) => { if (lacks(E1).length > no0) return false; const b = btEnd(E1, D, true); return b0 === null || (b !== null && b <= b0 + NEARF); };
    const swaps = (X, keep) => { const out = [], xs = X.map(canon); X.forEach((y, i) => { const ny = E.get(y), ty = tg(y), L = []; if (!ny) return; all.forEach((x) => { const c = canon(x), nx = E.get(x); if (xs.indexOf(c) >= 0 || !nx || nx.b !== ny.b) return; const tx = tg(x); if (ty.size && ![...ty].some((t) => tx.has(t))) return; /* 하는 일이 하나는 같아야 함 */
      let Z = X.slice(); Z[i] = x; if (!typeOf(Z) && !S.dk.has(setKey(Z)) && xs.filter((m, j) => j !== i && co(c, m) >= 2).length < 3) return; Z = dvLay(Z, D); if (!ok(Z)) return; L.push([Z, quick(Z)]); }); L.sort((a, b) => b[1] - a[1]); out.push(...L.slice(0, keep)); }); return out; };
    const raw = (Z) => (F ? dvB(Z, F, null) : dvG(Z)), w0 = hit ? raw(D) : 0, many = FF.length > 1, vs = (Z) => FF.map((f) => dvB(Z, f, null)), m0 = many ? Math.min(...vs(D)) : 1;
    /* 뚫린 덱의 니케는 막을 확률이 10%p 이상 오를 때만 바꿈: 계산에서 뺀 챔피언 아레나 기록으로 시험하니, 니케 1~2명만 다른 두 방덱 중 막은 쪽을 맞힌 비율이 전체 57~67%, 차이 10%p 이상이면 68~83%(2026-12-30) */
    const add = (Z) => { const k = setKey(Z); if (M.has(k)) return; const ch = Z.filter((x) => d0.indexOf(canon(x)) < 0).length; const P = many ? vs(Z) : [], up = many && Math.min(...P) >= m0 + 0.1; if (hit && ch && !up && raw(Z) < w0 + 0.1) return; const g = dvG(Z), own = F ? dvB(Z, F, D, !hit) : g;
      M.set(k, { D: Z, ks: Z.map(canon), ch, up, r: 0.2 * g + 0.8 * (many ? (own + P.reduce((a, b) => a + b, 0) / P.length) / 2 : own) }); }; /* up = 가장 껄끄러운 상대 덱을 막을 확률이 10%p 이상 오름 */
    add(D); const one = swaps(D, hit ? 7 : 5); one.forEach(([Z]) => add(Z)); if (hit) one.sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([Z]) => swaps(Z, 2).forEach(([Y]) => add(Y)));
    S.dk.forEach((c) => { if (c.n < 2 || !c.w || ovN(d0, c.deck.map(canon)) < (hit ? 3 : 4) || !ok(c.deck)) return; let Z = D.slice(); const rest = c.deck.filter((x) => d0.indexOf(canon(x)) < 0), at = D.map((x, i) => (c.deck.some((y) => canon(y) === canon(x)) ? -1 : i)).filter((i) => i >= 0); rest.forEach((x, j) => { Z[at[j]] = x; }); if (rest.length) Z = dvLay(Z, D); add(Z); });
    return [...M.values()].sort((a, b) => b.r - a.r);
  }
  /* ---------- 덱 카드의 바로가기: 탄환 = 공격 탭에서 이기는 덱 찾기, 방패 = 내 방덱에 넣기 ----------
     방패를 눌러도 보던 목록에 그대로 있고, 화면 아래(#lg-tr)에 내 방덱이 쌓임. 자리가 다 찼으면 바꿀 자리를 고름(2026-12-30 사용자) */
  const TR = { on: false, pend: null, U: [], hot: -1, msg: '' }, BK = [];
  const tbI = (k) => { const b = document.querySelector('#subtabs [data-al="' + k + '"] svg'); return b ? b.outerHTML : ''; };
  const dvMine = () => { const d = dvS(); return d.m[d.n]; }, trAt = (D) => dvMine().findIndex((a) => a.every(Boolean) && setKey(a) === setKey(D)), trHit = (D) => dvMine().some((a) => a.some((x) => x && inDeck(D, x)));
  /* ---------- 덱을 누르면 뜨는 작은 메뉴 ----------
     평소에는 카드에 아무 단추도 없음(2026-12-30 사용자: 덱마다 아이콘이 있는 것은 예쁘지 않음). 덱이 나오는 곳에는 dmA(덱)를 붙임.
     펼치거나 비교하는 카드(티어 줄, 이기는 덱, 작은 덱)는 그 기능이 메뉴의 첫 줄에 들어감. */
  const dmOk = (D) => !!D && D.length === 5 && !D.some((x) => !x || x[0] === '?'), dmA = (D) => (dmOk(D) ? ' data-dm="' + esc(D.join(',')) + '" aria-haspopup="menu"' : '');
  const DM = { a: null }, I_PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3.500h6l-.8 6.500 3.300 3.500h-11L9.800 10zM12 13.500v7"/></svg>', I_LOOK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h9"/></svg>';
  function dmHide() { const e = $('#lg-dm'); if (!DM.a) return; DM.a.classList.remove('dmo'); DM.a = null; if (e) e.hidden = true; }
  function dmOpen(a) {
    let e = $('#lg-dm'); if (!e) { e = document.createElement('div'); e.id = 'lg-dm'; e.setAttribute('role', 'menu'); document.getElementById('tab-arena').appendChild(e); }
    dmHide(); tmHide(); DM.a = a; DM.y = a.getBoundingClientRect().top; const D = a.dataset.dm.split(','), on = trAt(D) >= 0, M = on ? [] : D.filter((x) => trHit([x])), fr = a.matches('[data-frd]'), row = fr || a.closest('[data-rk],[data-sx],[data-rkd]'), op = fr ? a.classList.contains('on') : row && (row.getAttribute('aria-expanded') === 'true' || row.classList.contains('sxo'));
    const it = (k, ic, tx, sm) => '<button type="button" role="menuitem" data-dmi="' + k + '">' + ic + '<span>' + tx + '</span>' + (sm ? '<small>' + esc(sm) + '</small>' : '') + '</button>';
    const ok = a.matches('.lg-tm') && a.closest('[data-opk]'), k = ok ? +ok.dataset.opk : -1, pd = ok && PN.get(setKey(logQuery(k))), me = pd && setKey(pd) === setKey(D), pl = ok && ok.closest('.lg-pg'), pn = !ok ? '' : (pl ? it('pn', I_RE, '다른 덱으로 바꾸기') : '') + (me ? it('pu', I_PIN, '고정 풀기') : it('pp', I_PIN, pl ? '이 덱으로 고정' : '상대 ' + (k + 1) + '에게 쓰기'));
    e.innerHTML = (row ? it('o', I_LOOK, fr ? (op ? '버스트 비교 닫기' : '버스트 비교') : op ? '접기' : '자세히 보기') : '') + pn + it('s', tbI('s'), '이기는 덱 찾기') + it('d', tbI('d'), on ? '내 방덱에서 빼기' : '내 방덱에 넣기', M.length ? (M.length === 1 ? nameOf(M[0]) : M.length + '명') + ' 겹침' : '');
    a.classList.add('dmo'); e.hidden = false; const P = a.querySelectorAll('.ar-pk'), r0 = (P[0] || a).getBoundingClientRect(), r1 = (P[P.length - 1] || a).getBoundingClientRect(), w = e.offsetWidth, h = e.offsetHeight, tr = $('#lg-tr'), q = tr && !tr.hidden && !tr.classList.contains('off') ? tr.getBoundingClientRect().top : innerHeight - (PHONE ? 60 : 0), up = r1.bottom + 8 + h > q && r0.top - h - 8 > 8;
    e.classList.toggle('up', up); e.style.left = Math.round(Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, (r0.left + r1.right) / 2 - w / 2))) + 'px'; e.style.top = Math.round(up ? r0.top - h - 8 : r1.bottom + 8) + 'px'; e.querySelector('button').focus({ preventScroll: true });
  }
  /* ---------- 덱 저장 ----------
     ⋯ 메뉴 > 덱 저장. 지금 넣어 둔 내 방덱(k = m)·상대 덱(k = q, vs면 v = 1)을 이름과 함께 저장하고, 누르면 그대로 다시 넣음(되돌리기 가능).
     { k, v, d: [[니케 5칸]…], nm: 직접 지은 이름, t } · 최근 저장이 위. dorosync- 로 시작하는 키라 로그인하면 계정에도 저장됨(js/account.js) */
  const SVK = 'dorosync-arena-decks-v1', SVMAX = 50; let SVE = '';
  const svOk = (o) => o && (o.k === 'm' || o.k === 'q') && Array.isArray(o.d) && o.d.length && o.d.length <= 5 && o.d.every((a) => Array.isArray(a) && a.length === 5) && (o.k === 'q' || WDN[o.d.length]);
  const svGet = () => { try { const L = JSON.parse(localStorage.getItem(SVK)); return Array.isArray(L) ? L.filter(svOk) : []; } catch (e) { return []; } };
  const svSet = (L) => { try { localStorage.setItem(SVK, JSON.stringify(L)); SVE = ''; return true; } catch (e) { SVE = '저장 공간이 부족해 저장하지 못했습니다'; return false; } };
  const svSig = (o) => JSON.stringify([o.k, o.v ? 1 : 0, o.d]), svAny = (D) => D.some((a) => a.some(Boolean)), svCp = (D) => D.map((a) => [0, 1, 2, 3, 4].map((i) => a[i] || null));
  const svNow = () => { const m = { k: 'm', d: svCp(dvMine()) }, q = { k: 'q', v: st.vs ? 1 : 0, d: svCp(st.vs ? st.lqs : st.lqs.filter((a) => a.some(Boolean))) }; return (st.ltab === 'd' ? [m, q] : [q, m]).filter((o) => svAny(o.d)); };
  const svTx = (o) => { /* 이름을 짓지 않았을 때: 아레나 종류와 덱 유형, 유형이 없으면 니케 이름 */
    const T0 = o.d.filter((a) => a.some(Boolean)).map((a) => (typeOf(a.filter(Boolean)) || {}).t || a.filter(Boolean).slice(0, 2).map(nameOf).join(' ')), T = o.v ? T0 : [...new Set(T0)], h = o.v ? T.join(' vs ') : T.slice(0, 2).join(', ') + (T.length > 2 ? ' 외 ' + (T.length - 2) : ''); return o.k === 'm' ? WDN[o.d.length][1] + ' · ' + h : h; };
  const svTag = (o) => '<b class="' + o.k + '">' + (o.k === 'm' ? '내 방덱' : o.v ? 'VS' : '상대 덱') + '</b>', svDs = (o) => o.d.map((a) => '<span>' + a.map((x) => (x && E.get(x) ? pkCard(x) : '<u></u>')).join('') + '</span>').join('');
  /* ---------- 저장한 덱을 링크로 ----------
     주소 끝에 #arena-종류-덱-덱… (니케 _ 로 이음, 0 = 빈칸, c111 → 111, c411treasure → 411t). 종류: m 내 방덱 · q 상대 덱 · v 공격 vs 방어.
     index.html 이 맨 먼저 떼어 window.doroShare 에 둠. 받은 사람의 덱은 건드리지 않고 창에 먼저 보임 */
  const shEnc = (o) => (o.k === 'm' ? 'm' : o.v ? 'v' : 'q') + '-' + o.d.map((a) => a.map((x) => (x ? x.replace(/^c(?=\d)/, '').replace('treasure', 't') : '0')).join('_')).join('-');
  const shDec = (s) => {
    const m = /^([mqv])((?:-[a-z0-9]+(?:_[a-z0-9]+){4}){1,5})$/.exec(String(s || '').slice(0, 400)); if (!m) return null; const all = new Set(), one = m[1] !== 'q';
    const D = m[2].slice(1).split('-').map((a) => { const S = m[1] === 'm' ? all : new Set(); return a.split('_').map((x) => { const y = /^\d+t?$/.test(x) ? 'c' + x.replace('t', 'treasure') : x, n = y !== 'c0' && E.get(y), c = n && canon(n.id); if (!n || S.has(c)) return null; S.add(c); return n.id; }); });
    const o = { k: m[1] === 'm' ? 'm' : 'q', v: m[1] === 'v' ? 1 : 0, d: D }; return svAny(D) && svOk(o) && !(one && o.v && D.length !== 2) ? o : null;
  };
  const shUrl = (o) => location.origin + location.pathname + '#arena-' + shEnc(o);
  async function shCopy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* 아래 방법으로 */ } const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* 복사 못 함 */ } a.remove(); return ok; }
  async function shSend(o, b) {
    const url = shUrl(o); if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: o.nm || svTx(o), url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const ok = await shCopy(url); if (!ok) { snack('링크를 복사하지 못했습니다'); return; } b.textContent = '복사됨'; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = '공유'; }, 1800); snack('링크를 복사했습니다');
  }
  let SVR = null; /* 공유받은 덱 */
  async function shOpen() {
    const s = window.doroShare; window.doroShare = ''; if (!s) return; if (/(^|[-_])nk\d/.test(s)) { try { await window.doroCfg.load(); } catch (e) { /* 설정 없이 */ } nkAdd(); }
    const o = shDec(s); if (!o) { snack('덱 링크를 읽지 못했습니다'); return; } svOpen(o);
  }
  const shHtml = (o) => { const has = svGet().some((x) => svSig(x) === svSig(o)); return '<div class="gt"><div class="tp">' + svTag(o) + '<span>' + esc(svTx(o)) + '</span></div><div class="ds">' + svDs(o) + '</div><button type="button" class="primary" data-shg="q">' + (o.v ? '결과 보기' : '이기는 덱 찾기') + '</button><div>' + (o.k === 'm' ? '<button type="button" class="ghost" data-shg="m">내 방덱에 넣기</button>' : '') + '<button type="button" class="ghost" data-shg="s"' + (has ? ' disabled' : '') + '>' + (has ? '저장됨' : '저장') + '</button></div></div>'; };
  function shGo(k) {
    const o = SVR; if (!o) return; if (k === 's') { o.t = Date.now(); if (!svSet([o].concat(svGet()).slice(0, SVMAX))) snack(SVE); svDraw(); return; }
    svLoad(k === 'm' ? o : { k: 'q', v: o.v, d: o.d.filter((a) => o.v || a.some(Boolean)) });
  }
  function svDraw(nw) {
    const m = document.getElementById('ar-sv'); m.querySelector('h2').textContent = SVR ? '공유받은 덱' : '덱 저장'; if (SVR) { m.querySelector('.bd').innerHTML = shHtml(SVR); return; } const L = svGet(), S = new Set(L.map(svSig)), N = svNow(), b = m.querySelector('.bd'), y = b.scrollTop, full = L.length >= SVMAX;
    b.innerHTML = (N.length ? '<h3>지금 넣은 덱</h3>' + N.map((o) => { const has = S.has(svSig(o)); return '<div class="it"><div class="tp">' + svTag(o) + '<span>' + esc(svTx(o)) + '</span><button type="button" class="primary" data-sva="' + o.k + '"' + (has || full ? ' disabled' : '') + '>' + (has ? '저장됨' : '저장') + '</button></div><div class="ds">' + svDs(o) + '</div></div>'; }).join('') : '')
      + (SVE || full ? '<p class="no" role="status">' + (SVE || SVMAX + '개까지 저장할 수 있습니다') + '</p>' : '')
      + (L.length ? '<h3>저장한 덱</h3>' + L.map((o, i) => { const t = svTx(o), n = esc(o.nm || t); return '<div class="it' + (nw && !i ? ' nw' : '') + '"><div class="tp">' + svTag(o) + '<input type="text" maxlength="30" data-svn="' + i + '" value="' + esc(o.nm || '') + '" placeholder="' + esc(t) + '" aria-label="덱 이름" title="이름 바꾸기" autocomplete="off"><button type="button" class="sh" data-svs="' + i + '" aria-label="' + n + ' 공유">공유</button><button type="button" class="x" data-svd="' + i + '" title="지우기" aria-label="' + n + ' 지우기">' + I_X + '</button></div><button type="button" class="ds" data-svl="' + i + '" title="불러오기" aria-label="' + n + ' 불러오기">' + svDs(o) + '</button></div>'; }).join('') : '<p class="no">저장한 덱이 없습니다</p>');
    b.scrollTop = nw ? 0 : y;
  }
  const svShut = () => { const m = document.getElementById('ar-sv'); if (!m || m.hidden) return; m.hidden = true; SVR = null; const e = document.querySelector('#tab-arena [data-mo]'); if (e) e.focus({ preventScroll: true }); };
  function svLoad(o) {
    const D = svCp(o.d).map((a) => a.map((x) => (x && E.get(x) ? x : null))), q = $('#lg-q'); clearTimeout(logT); SVE = '';
    if (o.k === 'm') { dvUndo('방덱을 바꿨습니다'); const d = dvS(), n = D.length; d.n = n; d.m[n] = D; d.p[n] = Array(n).fill(0); TR.pend = null; TR.msg = ''; TR.hot = -1; if (st.ltab === 'd') q.value = ''; DV.i = 0; mode('d'); }
    else { qUndo('상대 덱을 바꿨습니다'); q.value = ''; setDecks([], !!o.v); st.lqs = D; st.lqxs = D.map(() => []); st.lqd = true; BK.length = 0; mode('s'); }
    q.style.height = ''; save(); svShut(); window.scrollTo(0, 0);
  }
  function svOpen(got) {
    let m = document.getElementById('ar-sv'); if (!m) {
      m = document.createElement('div'); m.id = 'ar-sv'; m.hidden = true; m.innerHTML = '<div class="ar-box" role="dialog" aria-modal="true" aria-labelledby="ar-svt"><div class="hd"><h2 id="ar-svt">덱 저장</h2><button class="ghost sm" type="button" data-close>닫기</button></div><div class="bd"></div></div>'; document.body.appendChild(m);
      const nm = (e) => { const L = svGet(), o = L[+e.dataset.svn], v = e.value.trim(); if (!o || (o.nm || '') === v) return; if (v) o.nm = v; else delete o.nm; if (!svSet(L)) svDraw(); };
      m.addEventListener('change', (e) => { if (e.target.dataset.svn) nm(e.target); });
      m.addEventListener('keydown', (e) => { if (e.target.dataset.svn && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.target.blur(); } });
      m.addEventListener('click', (e) => {
        const t = e.target; if (t === m || t.closest('[data-close]')) { svShut(); return; }
        const a = t.closest('[data-sva]'); if (a) { const o = svNow().find((x) => x.k === a.dataset.sva); if (o) { o.t = Date.now(); const ok = svSet([o].concat(svGet())); svDraw(ok); } m.querySelector('[data-close]').focus({ preventScroll: true }); return; }
        const sh = t.closest('[data-svs]'); if (sh) { const o = svGet()[+sh.dataset.svs]; if (o) shSend(o, sh); return; }
        const sg = t.closest('[data-shg]'); if (sg) { shGo(sg.dataset.shg); return; }
        const l = t.closest('[data-svl]'); if (l) { const o = svGet()[+l.dataset.svl]; if (o) svLoad(o); return; }
        const x = t.closest('[data-svd]'); if (x) { const L = svGet(), i = +x.dataset.svd, o = L.splice(i, 1)[0]; svSet(L); svDraw(); if (o) snack('저장한 덱을 지웠습니다', () => { const K = svGet(); K.splice(Math.min(i, K.length), 0, o); svSet(K); if (!m.hidden) svDraw(); }); m.querySelector('[data-close]').focus({ preventScroll: true }); }
      });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) { e.stopPropagation(); svShut(); } });
    }
    if (!m.sd) { m.sd = 1; sheetDrag(m, svShut); }
    SVE = ''; SVR = got || null; m.hidden = false; svDraw(); m.querySelector('.bd').scrollTop = 0; m.querySelector(got ? '[data-shg]' : '[data-close]').focus({ preventScroll: true });
  }
  /* 자주 쓰지 않는 사용법·안 키운 니케는 ⋯ 메뉴 안에(2026-12-30 사용자: 항상 보일 필요 없음). 사용법을 안 본 사람에게는 점이 보임 */
  function moOpen(a) {
    let e = $('#lg-dm'); if (!e) { e = document.createElement('div'); e.id = 'lg-dm'; e.setAttribute('role', 'menu'); document.getElementById('tab-arena').appendChild(e); }
    dmHide(); tmHide(); DM.a = a; const r = a.getBoundingClientRect(); DM.y = r.top; const x = exSet().size, svN = svGet().length;
    e.innerHTML = '<button type="button" class="sw" role="switch" aria-checked="' + isPro() + '" aria-label="악귀 모드" data-mdsw><i></i><span class="l">초보</span><span class="r">악귀</span></button><button type="button" role="menuitem" data-arhelp><i class="hq" style="font-style:normal">?</i><span>사용법</span></button><button type="button" role="menuitem" data-gropen>' + IC('<path d="M4 20V13M10 20V8M16 20v-5M22 20V4"/>') + '<span>상대 연동</span>' + (st.fo ? '<small>' + esc(st.fo.name) + '</small>' : '') + '</button><button type="button" role="menuitem" data-exopen>' + IC('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.400 3.600-7 8-7s8 2.600 8 7"/><path d="M4 4l16 16"/>') + '<span>안 키운 니케</span>' + (x ? '<small>' + x + '명</small>' : '') + '</button><button type="button" role="menuitem" data-svopen>' + IC('<path d="M6.500 3.500h11a1 1 0 0 1 1 1V20.500l-6.500-4.500-6.500 4.500V4.500a1 1 0 0 1 1-1z"/>') + '<span>덱 저장</span>' + (svN ? '<small>' + svN + '개</small>' : '') + '</button>' + (window.doroFeedback ? '<button type="button" role="menuitem" data-fbopen>' + IC('<path d="M20.500 11.500a8 8 0 0 1-8.500 7.500 9.500 9.500 0 0 1-3.500-.7L4 20l1.300-3.700a7.200 7.200 0 0 1-1.800-4.800A8 8 0 0 1 12 4a8 8 0 0 1 8.500 7.500z"/><path d="M8.500 10h7M8.500 13.300h4.500"/>') + '<span>피드백</span></button>' : '');
    a.classList.add('dmo'); e.hidden = false; e.classList.remove('up'); e.style.left = Math.round(Math.max(8, Math.min(r.right, document.documentElement.clientWidth - 8) - e.offsetWidth)) + 'px'; e.style.top = Math.round(r.bottom + 6) + 'px'; e.querySelector('button').focus({ preventScroll: true });
  }
  function dmClick(t) {
    const mo = t.closest('[data-mo]'); if (mo) { moOpen(mo); return true; }
    const b = t.closest('[data-dmi]');
    if (!b) { const a = t.closest('[data-dm]'); if (!a || t.closest('[data-tm],[data-near],[data-sxb]')) return false; dmOpen(a); return true; }
    const a = DM.a, k = b.dataset.dmi; dmHide(); if (!a) return true; const D = a.dataset.dm.split(',');
    if (k[0] === 'p') pnGo(k[1], +a.closest('[data-opk]').dataset.opk, D); else if (k === 's') atkGo(D, a);
    else if (k === 'd') { const i = trAt(D), S = i < 0 ? fxGet(a) : []; TR.on = true; TR.el = a; if (i >= 0) { fxOut(document.querySelector(trTo(i).replace(/ \[.*/, ' [data-dgb="m' + i + '"]'))); trDel(i); trSync(a); } else if (trPut(D)) { trSync(a); fxFly(S, trTo(TR.hot)); } else trDraw(); }
    else { DM.go = 1; try { logClick(a.closest('[data-frd],[data-rkd]') || a.parentNode.closest('[data-rk],[data-sx]') || a); } finally { DM.go = 0; } }
    return true;
  }
  document.addEventListener('click', (e) => { const a = DM.a; if (!a || (e.target.closest && e.target.closest('#lg-dm'))) return; dmHide(); if (a.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true); /* 같은 덱을 다시 누르면 닫기만 함 */
  document.addEventListener('keydown', (e) => { const a = DM.a; if (!a) return; const L = [...document.querySelectorAll('#lg-dm button')], i = L.indexOf(document.activeElement); if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); dmHide(); (a.tabIndex >= 0 ? a : a.closest('[tabindex]') || a).focus({ preventScroll: true }); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); L[(i + (e.key === 'ArrowDown' ? 1 : L.length - 1)) % L.length].focus(); } }, true);
  window.addEventListener('scroll', () => { if (DM.a && Math.abs(DM.a.getBoundingClientRect().top - DM.y) > 12) dmHide(); }, { passive: true }); window.addEventListener('resize', dmHide);
  const trSnap = () => { TR.U.push(JSON.stringify(dvS())); if (TR.U.length > 20) TR.U.shift(); };
  /* 넣었으면 true, 바꿀 자리를 골라야 하면 false */
  function trPut(D, at) {
    const M = dvMine(), nm = (L) => L.map(nameOf).join(', '); TR.on = true; TR.msg = ''; if (M.length === 1) at = 0; /* 루레나는 자리가 하나라 바로 바꿈 */
    if (!(at >= 0) && !M.some((a) => !a.some(Boolean)) && !M.some((a) => a.filter((x) => x && inDeck(D, x)).length >= 3)) { TR.pend = D; TR.hot = -1; return false; }
    trSnap(); const was = M.map((a) => a.slice()), k = dvPut(D, null, null, at), out = []; TR.pend = null; TR.hot = k; dvMine().forEach((a, j) => { if (j === k) return; const L = was[j].filter((x) => x && !inDeck(a.filter(Boolean), x)); if (L.length) out.push((j + 1) + '번 덱에서 ' + nm(L)); });
    TR.msg = out.length ? out.join(', ') + ' 빠짐' : ''; return true;
  }
  const trDel = (k) => { trSnap(); const d = dvS(); d.m[d.n][k] = Array(5).fill(null); d.f[d.n][k] = Array(5).fill(null); d.p[d.n][k] = 0; TR.hot = -1; TR.msg = ''; TR.pend = null; };
  /* 방덱이 바뀐 뒤: 방어 탭이면 위쪽 칸까지 다시 그리되 누른 단추가 움직이지 않게 함 */
  function trSync(b) {
    DV.i = 0; save(); if (st.ltab !== 'd') { trDraw(); return; }
    const id = b && b.dataset.dm, F = () => [...document.querySelectorAll('#tab-arena [data-dm="' + id + '"]')], n = id ? F().indexOf(b) : -1, y = b && b.getBoundingClientRect().top; renderLog(); const e = n >= 0 && F()[n]; if (e) { window.scrollBy(0, e.getBoundingClientRect().top - y); e.focus({ preventScroll: true }); }
  }
  function trDraw() {
    const e = $('#lg-tr'); if (!e) return; const ok = TR.on && 'std'.indexOf(st.ltab || 's') >= 0; e.hidden = !ok; $('#ar-vl').classList.toggle('tr', ok); if (!ok) { e.innerHTML = ''; return; }
    const d = dvS(), n = d.n, M = d.m[n], P = TR.pend;
    e.innerHTML = '<div class="h"><b>내 방덱</b><span class="ar-seg">' + [1, 3, 5].map((k) => [k, wdI(k)]).map(([k, t]) => '<button type="button" data-trn="' + k + '" class="' + (k === n ? 'on' : '') + '" aria-pressed="' + (k === n) + '">' + t + '</button>').join('') + '</span><span class="m" role="status">' + (P ? '바꿀 덱을 고르세요' : esc(TR.msg)) + '</span>' + (TR.U.length ? '<button type="button" class="t" data-tru title="되돌리기" aria-label="되돌리기">' + IC('<path d="M9 7L4.500 11.500 9 16M5 11.500h9a5.500 5.500 0 0 1 0 11h-3" transform="translate(0 -3)"/>') + '<s>되돌리기</s></button>' : '') + (st.ltab === 'd' ? '' : '<button type="button" class="t go" data-trg>방어 탭</button>') + '<button type="button" class="x" data-trx aria-label="닫기">' + I_X + '</button></div><div class="g n' + n + (P ? ' pd' : '') + '">'
      + M.map((a, i) => { const any = a.some(Boolean); return '<div class="c' + (i === TR.hot ? ' hot' : '') + '"' + (P ? ' role="button" tabindex="0" data-trs="' + i + '" aria-label="' + (i + 1) + '번 덱과 바꾸기"' : '') + ' data-dgb="m' + i + '"><i' + dgA('m' + i, a) + '>' + (i + 1) + '</i>' + a.map((x, j) => '<span data-dgn="m' + i + j + '">' + (x ? pkCard(x) : '<u></u>') + '</span>').join('') + (any && !P ? '<button type="button" class="x" data-trd="' + i + '" aria-label="' + (i + 1) + '번 덱 빼기">' + I_X + '</button>' : '') + '</div>'; }).join('') + '</div>';
    trOff(); const h = e.querySelector('.hot'); if (h && e.querySelector('.g').scrollWidth > e.clientWidth) h.parentNode.scrollLeft = h.offsetLeft - 40;
  }
  /* 방어 탭에서는 위쪽의 방덱 칸이 화면에 보이는 동안 아래 창을 숨김 */
  function trOff() { const e = $('#lg-tr'); if (!e || e.hidden) return; const g = st.ltab === 'd' && !TR.pend && document.querySelector('#tab-arena .lg-dv'), r = g && g.getBoundingClientRect(); e.classList.toggle('off', !!r && r.bottom > 150 && !DG.on); }
  window.addEventListener('scroll', trOff, { passive: true });
  /* ---------- 이해를 돕는 움직임 ----------
     덱이 어디로 갔는지 보이게, 누른 덱의 카드가 새 자리로 날아감. fxGet = 떠나기 전 자리와 모습, fxFly = 화면이 바뀐 뒤 같은 니케가 있는 칸으로 보냄, fxOut = 지운 것이 줄어들며 사라짐.
     화면 밖이거나 움직임 줄이기를 켠 기기에서는 하지 않음. */
  const fxOn = () => !!document.body.animate && !document.hidden && !matchMedia('(prefers-reduced-motion:reduce)').matches, FXE = 'cubic-bezier(.22,1,.36,1)';
  const fxLay = () => { let e = $('#lg-fx'); if (!e) { e = document.createElement('div'); e.id = 'lg-fx'; e.setAttribute('aria-hidden', 'true'); document.body.appendChild(e); } return e; };
  const fxNk = (e) => { const n = e.closest('[data-nk]') || e.querySelector('[data-nk]'); return n ? canon(n.dataset.nk) : ''; };
  function fxGet(els) {
    if (!fxOn()) return []; return [].concat(els || []).reduce((A, el) => A.concat([...el.querySelectorAll('.ar-pk')].slice(0, 5)), []).map((e) => { const r = e.getBoundingClientRect(), n = e.cloneNode(true); n.classList.remove('no', 'df', 'mv'); return { r, n, k: fxNk(e) }; }).filter((x) => x.r.width && x.k);
  }
  function fxFly(L, to) { /* to = 도착할 칸들이 든 곳 */
    if (!L.length || !to) return; const Q = [...document.querySelectorAll(to)].map((e) => ({ e: e.querySelector('.ar-pk,.pk'), k: fxNk(e) })).filter((x) => x.e), lay = fxLay(); let i = 0;
    L.forEach((x) => {
      const j = Q.findIndex((y) => y.k === x.k); if (j < 0) return; const e = Q.splice(j, 1)[0].e, q = e.getBoundingClientRect(); if (!q.width || q.bottom < 0 || q.top > innerHeight) return;
      const n = x.n, dx = q.left - x.r.left, dy = q.top - x.r.top, s = q.width / x.r.width, delay = Math.min(i++, 12) * 26, dur = 430; n.style.cssText = '--cw:' + x.r.width + 'px;left:' + x.r.left + 'px;top:' + x.r.top + 'px'; lay.appendChild(n);
      n.animate([{ transform: 'none' }, { transform: 'translate(' + dx * 0.55 + 'px,' + (dy * 0.55 - 26) + 'px) scale(' + ((1 + s) / 2 * 1.12).toFixed(3) + ')', offset: 0.5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s.toFixed(3) + ')' }], { duration: dur, delay, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' }).onfinish = () => n.remove();
      setTimeout(() => n.remove(), dur + delay + 400); (e.closest('.ar-s') || e).animate([{ opacity: 0 }, { opacity: 0 }], { duration: dur + delay - 16 }); e.animate([{ transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 240, delay: dur + delay - 16, easing: FXE });
    });
  }
  function fxOut(el) {
    const P = el && fxOn() ? [...el.querySelectorAll('.ar-pk,.pk')].map((e) => ({ n: e.cloneNode(true), r: e.getBoundingClientRect() })).filter((x) => x.r.width && x.r.bottom > 0 && x.r.top < innerHeight) : [];
    P.forEach((x) => { x.n.style.cssText = '--cw:' + x.r.width + 'px;transform-origin:50% 50%;left:' + x.r.left + 'px;top:' + x.r.top + 'px'; fxLay().appendChild(x.n); x.n.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 220, easing: 'ease-in', fill: 'both' }).onfinish = () => x.n.remove(); setTimeout(() => x.n.remove(), 500); });
  }
  const trEnd = () => { const e = $('#lg-tr'); if (e && e.getAnimations) e.getAnimations().forEach((a) => { try { a.finish(); } catch (x) { /* 끝없는 움직임은 없음 */ } }); };
  const trTo = (k) => { const e = $('#lg-tr'), up = !e || e.hidden || e.classList.contains('off'); trEnd(); return up ? '.lg-dv [data-slot^="m' + k + '"]' : '#lg-tr [data-dgn^="m' + k + '"]'; };
  /* 새로 나온 것은 아래에서 차례로 떠오름(많아도 앞의 여덟 개만) · 쪽 넘김은 넘긴 쪽으로 밀림 · 확률은 숫자가 올라감 */
  const inAn = (q, d0) => { if (!fxOn()) return; [...document.querySelectorAll(q)].slice(0, 8).forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: (d0 || 0) + i * 45, easing: FXE, fill: 'backwards' })); };
  /* 펼치기·접기: 높이가 이어서 변하고 아래 내용도 같이 밀림. 접기는 다 접힌 뒤 done. 칸 사이 간격(gap)은 아래 칸들을 같은 빠르기로 옮겨 메움 */
  function foldAn(e, open, done) {
    if (!e || !fxOn()) { if (done) done(); return 0; } const h = e.getBoundingClientRect().height, g = parseFloat(getComputedStyle(e.parentNode).rowGap) || 0, dur = Math.round(Math.min(380, 210 + h * 0.22)), o = { duration: dur, easing: FXE, fill: open ? 'none' : 'forwards' }, K = [{ height: 0, paddingTop: 0, paddingBottom: 0, marginTop: 0, marginBottom: 0, opacity: 0, overflow: 'hidden' }, { height: h + 'px', opacity: 1, overflow: 'hidden' }], A = [];
    if (g) for (let x = e; x && x.id !== 'lg-res'; x = x.parentElement) for (let y = x.nextElementSibling; y; y = y.nextElementSibling) A.push(y.animate(open ? [{ transform: 'translateY(' + -g + 'px)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'translateY(' + -g + 'px)' }], o));
    const a = e.animate(open ? K : K.reverse(), o); a.onfinish = () => { if (done) done(); a.cancel(); A.forEach((x) => x.cancel()); }; a.oncancel = () => A.forEach((x) => x.cancel()); return dur;
  }
  /* 접은 다음 act(다시 그리기) */
  const foldOff = (e, act) => { if (e && e._f) return; if (e) e._f = 1; foldAn(e, false, act); };
  /* 덱을 눌러 펴고 접기: 다시 그린 화면에 접히는 칸을 잠깐 되살려 접고, 새 칸은 펴면서, 누른 덱은 제자리에 둠. set = 무엇을 펼지 바꾸는 일 */
  const detOf = () => document.querySelector('#lg-res .lg-sxd:not([data-old]),#lg-res .lg-td.op+.lg-dx:not([data-old])'), detK = (e) => (e ? e.dataset.sx || e.dataset.k || '' : ''), detAt = (k) => [...document.querySelectorAll('#lg-res [data-sx],#lg-res .lg-td[data-k]')].find((e) => detK(e) === k);
  /* 티어 표는 눌린 줄과 닫힌 줄만 바꿈(표 전체를 다시 그리면 화면 밖 줄의 높이가 달라져 튐) */
  function rkDraw() { const t = document.createElement('div'); t.innerHTML = rankHtml(); const N = new Map([...t.querySelectorAll('.lg-td')].map((x) => [x.dataset.k, x])); [...document.querySelectorAll('#lg-res .lg-td')].forEach((r) => { const n = N.get(r.dataset.k), op = r.classList.contains('op'); if (!n || (!op && !n.classList.contains('op'))) return; const d = n.nextElementSibling, dx = d && d.matches('.lg-dx') ? d : null; if (op && r.nextElementSibling && r.nextElementSibling.matches('.lg-dx')) r.nextElementSibling.remove(); r.replaceWith(n); if (dx) n.after(dx); }); }
  function detGo(e, set, draw) {
    const old = detOf(), ow = old && old.previousElementSibling, ok = ow && detK(ow.matches('.lg-td') ? ow : ow.querySelector('[data-sx]')), k = detK(e), y = e.getBoundingClientRect().top; set(); (draw || renderLog)();
    const n = detAt(k); if (!n) return; const now = detOf(), op = !!now, ic = n.querySelector('.lg-sx svg'); let dur = 0, up = false; window.scrollBy({ top: n.getBoundingClientRect().top - y, behavior: 'instant' }); if (!fxOn()) return;
    if (old && ok) { const w = detAt(ok), p = w && (w.closest('.lg-cw') || w); if (p) { old.dataset.old = 1; old.setAttribute('aria-hidden', 'true'); old.style.pointerEvents = 'none'; p.after(old); up = p.getBoundingClientRect().top < n.getBoundingClientRect().top - 4; dur = foldAn(old, false, () => old.remove()); } }
    if (ic) ic.animate([{ transform: 'rotate(' + (op ? 0 : 180) + 'deg)' }, { transform: 'rotate(' + (op ? 180 : 0) + 'deg)' }], { duration: 280, easing: FXE });
    if (op) dur = Math.max(dur, foldAn(now, true, () => { const r = now.getBoundingClientRect(), t = n.getBoundingClientRect().top, d = Math.min(t - 76, r.bottom - innerHeight + (NARROW() ? 84 : 20)); if (now.isConnected && r.top > innerHeight - 200 && d > 0) window.scrollBy({ top: d, behavior: 'smooth' }); })); /* 편 칸이 거의 안 보이면 보이는 데까지 올림 */
    if (up || window.scrollY) { let on = true; const t0 = performance.now(), off = () => { on = false; }, EV = ['wheel', 'touchstart', 'keydown', 'pointerdown']; EV.forEach((v) => window.addEventListener(v, off, { passive: true, once: true })); const go = () => { if (on && n.isConnected && performance.now() - t0 < dur) { const d = n.getBoundingClientRect().top - y; if (Math.abs(d) > 0.6) window.scrollBy({ top: d, behavior: 'instant' }); requestAnimationFrame(go); } else EV.forEach((v) => window.removeEventListener(v, off)); }; go(); }
  }
  const dtFill = (d) => { if (d.matches('[data-vsd]')) VSO = d.open; else if (d.matches('[data-grw]')) { if (/\|2(\/|$)/.test(d.dataset.grw)) GRD = d.open; else GRO = d.open; const b = d.querySelector('.lg-gw'); if (d.open && !b.innerHTML) b.innerHTML = growFill(d.dataset.grw); } else if (d.matches('[data-alt]')) { if (d.open !== ALTO) { ALTO = d.open; d.querySelector('.lg-alt').innerHTML = ALTO ? ALTR() : ''; } } else if (d.matches('[data-dt]')) { const k = +d.dataset.dt, b = d.querySelector('.lg-db'); if (!st.lqs[k]) return; DT[k] = d.open; if (d.open && b && !b.innerHTML) b.innerHTML = battlesHtml(k, logSearch(logQuery(k))); } }; /* 전투 목록은 펼칠 때만 그림 */
  function dtClick(e) {
    const s = e.target.closest('summary'); if (!s || !fxOn()) return; e.preventDefault(); const d = s.parentNode, b = s.nextElementSibling; if (d.classList.contains('cls')) { d.classList.remove('cls'); if (b) b.getAnimations().forEach((a) => a.cancel()); return; }
    if (!d.open) { d.open = true; dtFill(d); foldAn(b, true); } else { d.classList.add('cls'); foldAn(b, false, () => { d.open = false; d.classList.remove('cls'); }); }
  }
  const pgAn = (q, w) => { const e = document.querySelector(q); if (!e || !fxOn()) return; [...e.children].forEach((c, i) => c.animate([{ opacity: 0, transform: 'translateX(' + (w > 0 ? 46 : -46) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: i * 28, easing: FXE, fill: 'backwards' })); };
  function cntUp(o, z) { /* z: 0부터 올라감(공격 탭 결과) */ if (!fxOn()) return; const L = [...o.querySelectorAll(z ? '.lg-cd .lg-wp b,.lg-vp b' : '.lg-dvs i+b')]; (z ? L.filter((e) => /^\d+%$/.test(e.textContent)).slice(0, 8) : L).forEach((e) => { const b = parseInt(e.textContent, 10), a = z ? 0 : parseInt(e.parentNode.querySelector('b').textContent, 10), t0 = performance.now(); if (!(b > a)) return; const go = (t) => { const k = Math.min(1, Math.max(0, t - t0) / 600); e.textContent = Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))) + '%'; if (k < 1 && e.isConnected) requestAnimationFrame(go); }; go(t0); }); }
  /* 탭을 옮기면 누른 탭이 있는 쪽에서 들어옴 */
  const TABO = 'sdtar', tabAn = (w) => { if (fxOn()) [...document.querySelectorAll('#lg-addp>*,#lg-res>*')].slice(0, 8).forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateX(' + (w > 0 ? 40 : -40) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: i * 30, easing: FXE, fill: 'backwards' })); };
  let WARM = 0, RLK = '', FXQ = false; /* 탭이나 검색한 덱이 바뀌었을 때만 떠오름 */
  function rlAn() { const k = [st.ltab, st.ltab === 's' ? JSON.stringify([st.lqs, st.vs]) : ''].join('|'), old = RLK; RLK = k; if (k === old || !old || FXQ) return; if (k.split('|')[0] !== old.split('|')[0]) tabAn(TABO.indexOf(k[0]) - TABO.indexOf(old[0])); else inAn('#lg-res .lg-cw,#lg-res .lg-pp,#lg-res .lg-vp', 30); if (k.split('|')[0] === 's') cntUp($('#lg-res'), 1); }
  /* 지우거나 통째로 바꾼 뒤 5초 동안 되돌리기 */
  const snOff = () => { const e = document.getElementById('lg-sn'); if (e) { e.hidden = true; clearTimeout(e.t); } document.body.classList.remove('lgsn'); };
  function snack(tx, fn) {
    let e = document.getElementById('lg-sn'); if (!e) { e = document.createElement('div'); e.id = 'lg-sn'; e.setAttribute('role', 'status'); document.body.appendChild(e); e.addEventListener('click', (v) => { if (!v.target.closest('button')) return; v.stopPropagation(); const f = e.fn; snOff(); if (f) f(); }); }
    e.fn = fn; e.innerHTML = '<span>' + esc(tx) + '</span>' + (fn ? '<button type="button">되돌리기</button>' : ''); e.hidden = false; document.body.classList.add('lgsn'); clearTimeout(e.t); e.t = setTimeout(snOff, 5000);
  }
  const dvUndo = (tx) => { const s = JSON.stringify(dvS()); if (!/"\d/.test(JSON.stringify([dvS().m, dvS().f])) && !dvMine().some((a) => a.some(Boolean))) return; trSnap(); snack(tx, () => { st.dv = JSON.parse(s); TR.U.pop(); TR.hot = -1; trSync(); }); };
  const qUndo = (tx) => { if (!st.lqs.some((d) => d.some(Boolean))) return; const s = JSON.stringify([st.lqs, st.lqxs, st.vs || false]), v = $('#lg-q').value, dp = !!st.lqd, tb = st.ltab; snack(tx, () => { st.lqd = dp; [st.lqs, st.lqxs, st.vs] = JSON.parse(s); PAIR = null; st.ltab = tb; $('#lg-q').value = v; save(); renderLog(); }); };
  /* ---------- 끌어서 자리 바꾸기 ----------
     니케(data-slot·data-dgn)는 니케끼리, 덱(번호·손잡이 data-dgd)은 덱끼리 자리를 맞바꿈. 같은 편(q = 검색 덱, m = 내 방덱, f = 상대 덱) 안에서만.
     마우스는 바로, 손가락은 니케를 잠깐 누르고 있으면 들림(그냥 밀면 화면이 움직임). 손잡이는 손가락도 바로 끌림. 자판: Alt + 화살표 */
  const DG = { on: 0, p: null, up: 0 }, dgA = (k, a) => (a.some(Boolean) ? ' data-dgd="' + k + '" title="끌어서 덱 옮기기"' : '');
  const dgQ = (k, tr) => document.querySelector('#tab-arena ' + (tr ? '#lg-tr ' : ':not(#lg-tr *)') + (k.length === 2 ? '[data-dgb="' + k + '"]' : tr ? '[data-dgn="' + k + '"]' : '[data-slot="' + k + '"]'));
  function dgSwap(a, b) {
    const g = a[0], i = +a[1], j = +b[1], sw = (A, x, y) => { const v = A[x]; A[x] = A[y]; A[y] = v; };
    if (a.length === 2) {
      if (g === 'q') { if (st.vs) { pairSwap(); return true; } logQueryTouched(); PAIR = null; [st.lqs, st.lqxs, SAC, SASK].forEach((A) => { while (A.length <= Math.max(i, j)) A.push(A === st.lqxs || A === SASK ? [] : null); sw(A, i, j); }); SAC.length = SASK.length = st.lqs.length; Object.keys(DT).forEach((k) => delete DT[k]); FG.L = null; return true; }
      trSnap(); const d = dvS(), n = d.n; sw(d[g][n], i, j); if (g === 'm' && !d.f[n][i].some(Boolean) && !d.f[n][j].some(Boolean)) sw(d.p[n], i, j); return true;
    }
    const A = arrOf(a.slice(0, 2)), B = arrOf(b.slice(0, 2)), x = +a[2], y = +b[2], has = (L, v, no) => v && L.some((z, k) => z && k !== no && canon(z) === canon(v)); if (A !== B && (has(B, A[x], y) || has(A, B[y], x))) return false; /* 한 덱에 같은 니케 둘은 안 됨 */
    if (g === 'q') logQueryTouched(); else trSnap(); const v = A[x] || null; A[x] = B[y] || null; B[y] = v; return true;
  }
  const dgDraw = (g) => { TR.msg = ''; TR.hot = -1; if (g === 'q') { save(); renderLog(); } else trSync(); };
  const dgFly = (e, r) => { if (!e || !r || !e.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const q = e.getBoundingClientRect(); if (!q.width) return; e.animate([{ transform: 'translate(' + (r.left - q.left) + 'px,' + (r.top - q.top) + 'px) scale(' + (r.width / q.width).toFixed(3) + ')', transformOrigin: '0 0', zIndex: 40, position: 'relative' }, { transform: 'none', transformOrigin: '0 0', zIndex: 40, position: 'relative' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }); };
  function dgStart(p) {
    const tr = p.tr, g = p.k[0], el = p.k.length === 2 ? dgQ(p.k, tr) : p.el; if (!el) { DG.p = null; return; } clearTimeout(nkT); nkT = 0; nkL = 0; tmHide(); DG.on = 1; p.box = el; p.sy = window.scrollY; const G = el.closest('.g'); p.G = tr ? G : null; p.gx = tr ? G.scrollLeft : 0;
    p.L = [...document.querySelectorAll(tr ? '#lg-tr ' + (p.k.length === 2 ? '[data-dgb]' : '[data-dgn]') : p.k.length === 2 ? '#tab-arena [data-dgb]' : '#tab-arena [data-slot]')].filter((e) => { const k = dgK(e); return k && k[0] === g && k.length === p.k.length && !!e.closest('#lg-tr') === tr && e.offsetParent; }).map((e) => { const r = e.getBoundingClientRect(); return { e, k: dgK(e), x: r.left, y: r.top, w: r.width, h: r.height }; }); p.me = p.L.find((o) => o.e === el);
    p.T = tr ? [] : [...document.querySelectorAll('#tab-arena [data-lt]')].filter((e) => e.offsetParent && e.dataset.lt[0] === (g === 'q' ? 'q' : 'd')).map((e) => { const r = e.getBoundingClientRect(); return { e, k: g + e.dataset.lt[1], tb: 1, x: r.left, y: r.top, w: r.width, h: r.height }; });
    if (!p.me) { DG.on = 0; DG.p = null; return; } document.body.classList.add('dg'); el.classList.remove('dg-up'); el.classList.add('dg-me'); p.L.forEach((o) => { if (o !== p.me) o.e.classList.add('dg-ok'); }); if (!tr) dgRun();
  }
  const dgK = (e) => { const k = e.dataset.dgb || e.dataset.dgn || e.dataset.slot || ''; return /^[qmf]\d\d?$/.test(k) ? k : ''; };
  const dgOff = (p) => [p.G ? p.gx - p.G.scrollLeft : 0, p.tr ? 0 : p.sy - window.scrollY]; /* 끄는 동안 화면이 움직인 만큼 */
  /* 끄는 동안 다른 덱을 엶(좁은 화면). 끌던 니케는 원래 자리가 숨으므로 같은 그림을 손가락에 붙임 */
  function dgOpen(p, i) {
    const [, oy] = dgOff(p), e0 = p.me.e, pic = e0.querySelector('.ar-pk,.pk'); if (!pic) return; if (p.to) { p.to.e.style.transform = ''; p.to.e.classList.remove('dg-to'); p.to = null; }
    if (!p.fl) { e0.style.transform = ''; const r = pic.getBoundingClientRect(), n = p.fl = pic.cloneNode(true); n.style.cssText = '--cw:' + r.width + 'px;left:' + r.left + 'px;top:' + r.top + 'px'; fxLay().appendChild(n); e0.classList.add('dg-gh'); }
    p.L.forEach((o) => o.e.classList.remove('dg-ok')); lnSet(p.k[0] === 'q' ? 'q' : 'd', i); if (navigator.vibrate && p.t !== 'mouse') navigator.vibrate(12);
    p.L = [...document.querySelectorAll('#tab-arena [data-slot]')].filter((e) => { const k = dgK(e); return k && k[0] === p.k[0] && k.length === 3 && e.offsetParent && !e.closest('#lg-tr') && e !== e0; }).map((e) => { const r = e.getBoundingClientRect(); e.classList.add('dg-ok'); return { e, k: dgK(e), x: r.left, y: r.top - oy, w: r.width, h: r.height }; }); dgMove();
  }
  function dgTab(p, tb) { if (tb === p.tb) return; clearTimeout(p.tt); if (p.tb) p.tb.e.classList.remove('hv'); p.tb = tb; if (!tb || p.k.length === 2) { if (tb) tb.e.classList.add('hv'); return; } const i = +tb.k[1]; if (i === LTB[tb.k[0] === 'q' ? 'q' : 'd']) return; tb.e.classList.add('hv'); p.tt = setTimeout(() => { if (DG.p === p && DG.on && p.tb === tb) { tb.e.classList.remove('hv'); dgOpen(p, i); } }, 380); }
  function dgMove() {
    const p = DG.p; if (!p || !DG.on) return; const [ox, oy] = dgOff(p), pad = p.k.length === 2 ? 14 : 5, tb = p.T.find((o) => p.cx >= o.x && p.cx <= o.x + o.w && p.cy >= o.y + oy - 6 && p.cy <= o.y + oy + o.h + 6) || null; dgTab(p, tb); if (p.fl) p.fl.style.transform = 'translate(' + (p.cx - p.x) + 'px,' + (p.cy - p.y) + 'px) scale(1.1)'; else p.me.e.style.transform = 'translate(' + (p.cx - p.x - ox) + 'px,' + (p.cy - p.y - oy) + 'px) scale(' + (p.k.length === 2 ? 1.02 : 1.1) + ')';
    const to = tb ? (p.k.length === 2 && tb.k !== p.k ? tb : null) : p.L.find((o) => o !== p.me && p.cx >= o.x + ox - pad && p.cx <= o.x + ox + o.w + pad && p.cy >= o.y + oy - pad && p.cy <= o.y + oy + o.h + pad) || null; if (to === p.to) return;
    if (p.to) { p.to.e.style.transform = ''; p.to.e.classList.remove('dg-to'); } p.to = to; if (to && (to.tb || p.fl)) { if (!to.tb) to.e.classList.add('dg-to'); if (navigator.vibrate && p.t !== 'mouse') navigator.vibrate(6); } else if (to) { to.e.style.transform = 'translate(' + (p.me.x - to.x) + 'px,' + (p.me.y - to.y) + 'px)'; if (navigator.vibrate && p.t !== 'mouse') navigator.vibrate(6); } /* 바뀔 모습을 미리 보여 줌 */
  }
  /* 화면 가장자리로 끌면 화면이 따라 움직임 */
  function dgRun() { if (!DG.on || !DG.p) return; const y = DG.p.cy, v = y < 90 ? (y - 90) / 5 : y > innerHeight - 110 ? (y - innerHeight + 110) / 6 : 0; if (v) { window.scrollBy(0, Math.max(-16, Math.min(16, v))); dgMove(); } requestAnimationFrame(dgRun); }
  function dgEnd(drop) {
    const p = DG.p; DG.p = null; if (!p) return; clearTimeout(p.h); p.el.classList.remove('dg-up'); if (!DG.on) return; DG.on = 0; DG.up = performance.now(); document.body.classList.remove('dg'); clearTimeout(p.tt); if (p.tb) p.tb.e.classList.remove('hv');
    const to = drop ? p.to : null, r0 = (p.fl || p.me.e).getBoundingClientRect(), r1 = to && !to.tb && to.e.getBoundingClientRect(), ok = !!to && dgSwap(p.k, to.k); p.L.concat(p.me, to || []).forEach((o) => { o.e.classList.remove('dg-ok', 'dg-me', 'dg-gh', 'dg-to'); o.e.style.transform = ''; }); if (p.fl) p.fl.remove(); if (ok && !p.tr) LTB.h = +to.k[1];
    if (!ok) { if (p.fl && LTB[p.k[0] === 'q' ? 'q' : 'd'] !== +p.k[1]) lnSet(p.k[0] === 'q' ? 'q' : 'd', +p.k[1]); dgFly(p.me.e, r0); if (to) dgFly(to.e, r1); trOff(); return; }
    const y = window.scrollY; dgDraw(p.k[0]); if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y); dgFly(dgQ(p.k, p.tr), r1); dgFly(dgQ(to.k, p.tr), r0);
  }
  function dgBind(root) {
    root.addEventListener('dragstart', (e) => { if (e.target.closest && e.target.closest('[data-dgb]')) e.preventDefault(); });
    root.addEventListener('pointerdown', (e) => {
      if (e.button || !e.isPrimary || DG.p || TR.pend || DM.a) return; const T = document.elementFromPoint(e.clientX, e.clientY) || e.target; DG.t = e.pointerType !== 'mouse' && T !== e.target ? { T, e: e.target, x: e.clientX, y: e.clientY } : null; if (T.closest('[data-x],[data-trd]')) return; /* 손가락은 e.target이 옆의 작은 번호로 잡히기도 해서 닿은 점으로 다시 찾음 */
      let el = T.closest('[data-slot],[data-dgn]'), k = el ? dgK(el) : ''; if (!k || !arrOf(k.slice(0, 2))[+k[2]]) { if (!el && T.closest('button,a,input,[role=button],[data-tm]')) return; el = T.closest('[data-dgb]'); k = el ? dgK(el) : ''; if (!k || !arrOf(k).some(Boolean) || (k[0] === 'q' && st.lqs.length < 2)) return; } /* 니케가 있는 칸 = 니케, 빈칸과 테두리 안 = 덱 */
      const p = DG.p = { id: e.pointerId, t: e.pointerType, el, k, tr: !!el.closest('#lg-tr'), x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, ok: e.pointerType === 'mouse' };
      if (!p.ok) p.h = setTimeout(() => { if (DG.p !== p) return; p.ok = 1; el.classList.add('dg-up'); if (navigator.vibrate) navigator.vibrate(12); }, 230);
    });
    root.addEventListener('touchmove', (e) => { if (DG.p && DG.p.ok && e.cancelable) e.preventDefault(); }, { passive: false }); /* 든 뒤에는 화면이 움직이지 않게 */
    document.addEventListener('pointermove', (e) => { const p = DG.p; if (!p || e.pointerId !== p.id) return; p.cx = e.clientX; p.cy = e.clientY; if (!DG.on) { if (Math.hypot(p.cx - p.x, p.cy - p.y) < 6) return; if (!p.ok) { dgEnd(); return; } if (p.t === 'mouse' && !e.buttons) { dgEnd(); return; } dgStart(p); if (!DG.on) return; } dgMove(); });
    document.addEventListener('pointerup', (e) => { if (DG.p && e.pointerId === DG.p.id) dgEnd(1); }); document.addEventListener('pointercancel', (e) => { if (DG.p && e.pointerId === DG.p.id) dgEnd(); });
    document.addEventListener('contextmenu', (e) => { if (DG.p && DG.p.ok && DG.p.t !== 'mouse') e.preventDefault(); });
    /* 손가락으로 니케를 눌렀는데 브라우저가 구석의 작은 x로 옮겨 잡으면, 닿은 자리(니케)를 누른 것으로 */
    document.addEventListener('click', (e) => { const d = DG.t; DG.t = null; if (!d || !e.isTrusted || !(e.target.closest && e.target.closest('[data-x]')) || !root.contains(d.T) || !d.T.isConnected || d.T.closest('[data-x]')) return; const s = d.T.closest('[data-slot]'); if (!s) return; e.preventDefault(); e.stopImmediatePropagation(); if (!(DG.up && performance.now() - DG.up < 120)) s.click(); DG.up = 0; }, true);
    document.addEventListener('click', (e) => { if (DG.up && performance.now() - DG.up < 120) { DG.up = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true); /* 놓을 때 니케 고르기 창이 열리지 않게 */
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && DG.on) { dgEnd(); return; } const i = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key), s = e.altKey && i >= 0 && e.target.closest && e.target.closest('#tab-arena [data-slot]'), k = s && dgK(s); if (!k || k.length !== 3) return; e.preventDefault();
      const to = i < 2 ? k.slice(0, 2) + (+k[2] + (i ? 1 : -1)) : k[0] + (+k[1] + (i === 3 ? 1 : -1)) + k[2]; if (!/^[qmf]\d[0-4]$/.test(to) || !dgQ(to) || !dgSwap(k, to)) return; dgDraw(k[0]); const f = dgQ(to); if (f) f.focus({ preventScroll: true });
    });
  }
  /* 공격 탭으로 가기 전의 화면(탭·검색·펼친 덱·보던 자리)을 기억해 두었다가 되돌아감 */
  const bkTop = () => { const x = BK[BK.length - 1]; return x && st.ltab === 's' && !$('#lg-q').value.trim() && st.lqs.length === x.n && setKey(logQuery(x.i)) === x.to ? x : null; };
  /* 이미 검색한 덱은 두고 뒤에 더함(5개까지, 넘치면 맨 앞 덱이 빠짐). 여럿이면 방금 더한 덱이 '싸울 상대'에 꼭 들어감 */
  function atkGo(D, el) {
    const S = el ? fxGet(el) : [];
    const q = $('#lg-q'), tab = st.ltab || 's', kr = tab === 's' ? kwNow() : null, kt = kr && kr.mode === 'kw' ? q.value.trim() || kwTx(kr.I, kr.ct) : '', any = st.lqs.some((d) => d.some(Boolean));
    if (kt) rcAdd(kt); const old = st.lqs.map((d, k) => [d, st.lqxs[k] || []]).filter(([d]) => d.some(Boolean) && !kt && (tab === 's' || d.every(Boolean))), key = setKey(D), dup = old.findIndex(([d]) => d.every(Boolean) && setKey(d) === key), L = dup >= 0 ? old : old.concat([[D.slice(), []]]), over = L.length > 5, sv = JSON.stringify([st.lqs, st.lqxs, st.vs || false]), dp = !!st.lqd, go0 = old.length > 2 && FG.go ? FG.go.slice() : null; if (over) L.shift(); const K = dup >= 0 ? dup : L.length - 1;
    BK.push({ to: key, i: K, n: L.length, nm: kt || (tab === 't' ? '티어' : tab === 'd' ? '방어' : any ? '이전 검색' : '지금 핫한 덱'), tab, y: window.scrollY, q: q.value, s: JSON.stringify([st.lqs, st.lqxs, st.vs || false]), dp, M: Object.assign({}, MORE), D: Object.assign({}, DT), sx: SX, x: RK.x }); if (BK.length > 10) BK.shift();
    q.value = ''; q.style.height = ''; TR.pend = null; st.ltab = 's'; setDecks([D]); st.lqs = L.map((x) => x[0]); st.lqxs = L.map((x) => x[1]); st.lqd = true;
    if (L.length > 2) { const mj = majority(L.length), G = (go0 || old.map((_, i) => i)).map((i) => i - over).filter((i) => i >= 0 && i !== K).slice(0, mj - 1); FG = { k: st.lqs.map((_, k) => setKey(logQuery(k))).join('|'), L: null, add: G.concat(K) }; }
    FXQ = S.length > 0; save(); renderLog(); FXQ = false; if (over) snack('맨 앞의 상대 덱을 뺐습니다', () => { st.lqd = dp; [st.lqs, st.lqxs, st.vs] = JSON.parse(sv); PAIR = null; BK.pop(); st.ltab = 's'; save(); renderLog(); }); window.scrollTo({ top: 0, behavior: S.length ? 'instant' : 'smooth' });
    if (S.length) { fxFly(S, '#lg-decks [data-slot^="q' + K + '"]'); const r = $('#lg-res'); r.classList.add('fxin'); clearTimeout(r.fxT); r.fxT = setTimeout(() => r.classList.remove('fxin'), 1100); }
  }
  function bkGo() {
    const x = BK.pop(); if (!x) return; const q = $('#lg-q'); clearTimeout(logT); PAIR = null; st.ltab = x.tab; st.lqd = x.dp; [st.lqs, st.lqxs, st.vs] = JSON.parse(x.s); q.value = x.q; SX = x.sx; RK.x = x.x; [[MORE, x.M], [DT, x.D]].forEach(([o, v]) => { Object.keys(o).forEach((k) => delete o[k]); Object.assign(o, v); });
    save(); renderLog(); window.scrollTo(0, x.y); setTimeout(() => { window.scrollTo(0, x.y); const e = [...document.querySelectorAll('#tab-arena [data-dm]')].filter((b) => setKey(b.dataset.dm.split(',')) === x.to).map((b) => [b, b.getBoundingClientRect()]).find(([, r]) => r.bottom > 60 && r.top < innerHeight - 60); if (e) { e[0].classList.add('lg-bk'); setTimeout(() => e[0].classList.remove('lg-bk'), 1300); } }, 60);
  }
  function abClick(t) {
    if (t.closest('[data-bk]')) { bkGo(); return true; }
    const lt = t.closest('[data-lt]'); if (lt) { lnSet(lt.dataset.lt[0], +lt.dataset.lt[1]); return true; } const fd = t.closest('[data-fd]'); if (fd) { fdClick(fd); return true; }
    const s = t.closest('[data-trs]'); if (s && TR.pend) { const S = TR.el && TR.el.isConnected ? fxGet(TR.el) : []; trPut(TR.pend, +s.dataset.trs); trSync(); fxFly(S, trTo(TR.hot)); return true; }
    const x = t.closest('[data-trd]'); if (x) { fxOut(x.parentNode); trDel(+x.dataset.trd); trSync(); return true; }
    const n = t.closest('[data-trn]'); if (n) { dvS().n = +n.dataset.trn; TR.hot = -1; TR.msg = ''; if (TR.pend) { const D = TR.pend; TR.pend = null; if (!trPut(D)) { trDraw(); save(); return true; } } trSync(); dfFoc('[data-trn="' + n.dataset.trn + '"]'); return true; }
    if (t.closest('[data-tru]')) { const u = TR.U.pop(); if (u) st.dv = JSON.parse(u); TR.hot = -1; TR.msg = ''; TR.pend = null; trSync(); return true; }
    if (t.closest('[data-trg]')) { TR.on = false; TR.pend = null; BK.length = 0; const q = $('#lg-q'); q.value = ''; q.style.height = ''; st.ltab = 'd'; dvGo(); window.scrollTo(0, 0); return true; }
    if (t.closest('[data-trx]')) { TR.on = false; TR.pend = null; trDraw(); return true; }
    return !!t.closest('#lg-tr');
  }
  /* ---------- 결과로 가기 ---------- */
  /* 넣은 덱의 결과가 화면 아래에 가려 있으면 핵심 숫자와 함께 알려 주고, 누르면 그 자리로 */
  let goIO = null, goE = null; function goPill() {
    let b = document.getElementById('lg-go'); const D = st.ltab === 'd', e = D ? $('#lg-dvo .lg-dvs') : st.ltab !== 's' ? null : st.vs ? $('#lg-res .lg-vp') : $('#lg-res .lg-cd .lg-wp'); if (e === goE && e) return; goE = e; if (goIO) goIO.disconnect(); const ob = D && e ? $('#lg-dvo .lg-set') || e : e; if (!e || !window.IntersectionObserver) { if (b) b.classList.add('off'); return; }
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'lg-go'; b.className = 'off'; document.body.appendChild(b); b.addEventListener('click', () => { const x = goE && (goE.closest('.lg-sec') || goE); if (!x) return; const y = x.getBoundingClientRect().top + window.scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--toph'), 10) || 60) - 12; window.scrollTo({ top: y, behavior: fxOn() ? 'smooth' : 'instant' }); }); }
    const N = D ? e.querySelectorAll('b') : null, tx = D ? '막을 확률 ' + N[N.length - 1].textContent : st.vs ? '승률 ' + (/\d+%/.exec(e.textContent) || [''])[0] : '이길 확률 ' + e.querySelector('b').textContent; b.innerHTML = '<span>' + (D ? VSI(1, 1) : st.vs ? VSI(0, 1) : '') + esc(tx) + '</span>' + I_CHEV;
    goIO = new IntersectionObserver((L) => { const x = L[L.length - 1], tr = $('#lg-tr'); b.classList.toggle('off', x.intersectionRatio >= 0.6 || x.boundingClientRect.top < 0 || !!(tr && !tr.hidden && !tr.classList.contains('off'))); }, { rootMargin: '0px 0px -' + (NARROW() ? 62 : 0) + 'px 0px', threshold: [0, 0.6] }); goIO.observe(ob);
  }
  /* 고른 탭 표시를 그 탭 자리로 */
  function tabInd() { const w = $('#lg-tabs'); if (!w || !w.offsetParent) return; let i = w.querySelector('i.in'); if (!i) { i = document.createElement('i'); i.className = 'in'; i.setAttribute('aria-hidden', 'true'); w.prepend(i); if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (performance.now() - (w._mv || 0) > 500) w.classList.remove('lg-tmv'); tabInd(); }); ro.observe(w); w.querySelectorAll('button').forEach((x) => ro.observe(x)); } } /* 폭이 바뀌면 움직임 없이 바로 맞춤. 단, 탭을 옮긴 직후(0.5초)에는 끊지 않음: 켜진 탭은 글자가 굵어져 단추 폭이 바뀜 */ const b = w.querySelector('button.on'); if (!b) return; if (w._on && w._on !== b) w._mv = performance.now(); w._on = b; const s = w.style; s.setProperty('--tx', b.offsetLeft + 'px'); s.setProperty('--ty', b.offsetTop + 'px'); s.setProperty('--tw', b.offsetWidth + 'px'); s.setProperty('--th', b.offsetHeight + 'px'); if (!w.classList.contains('lg-tmv')) requestAnimationFrame(() => w.classList.add('lg-tmv')); }
  /* 휴대폰: 창의 위쪽을 잡고 아래로 내리면 닫힘 */
  function sheetDrag(m, shut) {
    const x = m.querySelector('.ar-box'); let y0 = 0, t0 = 0, dy = 0, on = false;
    x.addEventListener('touchstart', (e) => { const y = e.touches[0].clientY - x.getBoundingClientRect().top; on = innerWidth <= 600 && e.touches.length === 1 && y < 58 && !e.target.closest('button,input,textarea'); y0 = e.touches[0].clientY; t0 = performance.now(); dy = 0; }, { passive: true });
    x.addEventListener('touchmove', (e) => { if (!on) return; dy = Math.max(0, e.touches[0].clientY - y0); e.preventDefault(); x.style.transition = 'none'; x.style.transform = 'translateY(' + dy + 'px)'; }, { passive: false });
    const end = () => { if (!on) return; on = false; const go = dy > 110 || (dy > 30 && dy / (performance.now() - t0) > 0.55); x.style.transition = ''; if (go) shut(); requestAnimationFrame(() => { x.style.transform = ''; }); }; x.addEventListener('touchend', end); x.addEventListener('touchcancel', () => { dy = 0; end(); });
  }
  let VSO = false; /* 시뮬레이션의 '전투 흐름'을 폈는지 */
  /* ---------- 방어 탭 화면 ---------- */
  const dvOn = () => !!(DV.s && DV.s.on && DV.s.a === JSON.stringify(dvS())); /* 방어 탭 검색으로 빈칸을 채우는 중 */
  const dvGo = () => { DV.i = 0; save(); renderLog(); };
  const dvKey = () => { const d = dvS(), n = d.n; return JSON.stringify([n, d.m[n], d.f[n], d.p[n]]); };
  function dvHtml() {
    const d = dvS(), n = d.n, M = d.m[n], F = d.f[n], P = d.p[n], wOf = (i) => (P[i] ? 'l' : M[i].some(Boolean) && (P.some(Boolean) || F[i].some(Boolean)) ? 'w' : ''), dx = (sd, A) => (A.some(Boolean) ? '<button type="button" class="dx" data-dvx="' + sd + '" title="이 덱 지우기" aria-label="이 덱 지우기">' + I_X + '</button>' : '<i class="dx"></i>'),
      cell = (sd, A, no) => '<div class="bx ' + sd[0] + (A.some(Boolean) ? ' ok' : '') + '" data-dgb="' + sd + '">' + (no ? '<b class="no" data-l="내 덱">' + no + '</b>' : '<b class="no op">상대</b>') + '<div class="s">' + A.map((x, i) => slotHtml(sd, get(x), i)).join('') + cpTag(A, sd[0] === 'f', F[+sd[1]]) + '</div>' + dx(sd, A) + '</div>';
    lnAuto('d', M.map((x, i) => JSON.stringify([x, F[i]])));
    return '<div class="lg-sec lg-dv"><div class="lg-hh"><span class="ar-seg">' + [1, 3, 5].map((k) => [k, wdI(k)]).map(([k, t]) => '<button type="button" data-dvn="' + k + '" class="' + (k === n ? 'on' : '') + '" aria-pressed="' + (k === n) + '">' + t + '</button>').join('') + '</span>' + grBtn() + '</div>' + (n > 1 ? lnH('d', n, (i) => wOf(i) + (M[i].concat(F[i]).some(Boolean) ? ' ok' : '')) : '') + '<div class="g"><div class="r h"><b>내 방덱</b><b></b><b>상대 덱</b></div>'
      + M.map((x, i) => { const g = P[i] && dvFull(x) && !F[i].some(Boolean) ? dvGuess(x)[0] : null; const w = wOf(i), im = (k) => '<img alt="' + (k ? 'WIN' : 'LOSE') + '" src="assets/img/ar-' + (k ? 'win' : 'lose') + '.svg">'; return '<div class="r ' + w + (i === LTB.d ? ' cur' : '') + '">' + cell('m' + i, x, i + 1) + '<button type="button" class="wl" data-dvp="' + i + '"' + (x.some(Boolean) || F[i].some(Boolean) ? '' : ' disabled') + ' title="승패 바꾸기" aria-label="' + (i + 1) + '번 덱 ' + (w === 'l' ? '뚫림' : w === 'w' ? '막음' : '승패 고르기') + '">' + im(w === 'w') + '<b>VS</b>' + im(w !== 'w') + '</button>' + (g ? '<div class="bx f"><b class="no op">상대</b><div class="s gs" role="button" tabindex="0" data-dvg="' + i + '" title="직접 고르기"><i>추정</i>' + g[0].map((y) => pkCard(y)).join('') + '</div><i class="dx"></i></div>' : cell('f' + i, F[i])) + '</div>' + ((A) => (A ? '<div class="dsk' + (i === LTB.d ? ' cur' : '') + '">' + A + '</div>' : ''))(['m', 'f'].map((g) => dskAsk(g + i).map((a) => '<div class="lg-askr ' + g + '"><small>' + (g === 'm' ? '내 덱' : '상대') + ' ' + (a.i + 1) + '번</small><img alt="" src="' + a.nm + '">' + a.sug.map((x) => '<button type="button" class="lg-cell" data-dsk="' + g + i + ':' + a.i + ':' + esc(x) + '">' + pkCard(x) + '</button>').join('') + '</div>').join('')).join('')); }).join('') + '</div>' + growD(M.map((x, i) => [x.filter(Boolean), F[i].every(Boolean) ? F[i] : null, 1, n > 1 ? i + 1 + '번 덱' : '', 2]), '내 방덱 육성 추천') + '</div><div id="lg-dvo">' + (DV.k === dvKey() + sigO() ? dvOut() : '') + '</div>';
  }
  const sigO = () => logAll().length + '|' + (owned() ? owned().size : 0) + '|' + exSet().size + '|' + bdK();
  /* 결과는 화면을 먼저 보여 준 뒤 계산 */
  function dvRun() { const k = dvKey() + sigO(), e = $('#lg-dvo'); if (!e || DV.k === k) return; clearTimeout(DV.t); const d = dvS(); if (!d.p[d.n].some((p, i) => p && dvFull(d.m[d.n][i]))) { DV.k = k; DV.R = null; e.innerHTML = ''; return; } e.innerHTML = '<p class="lg-none">막을 방법을 찾는 중…</p>'; DV.t = setTimeout(() => { if (dvKey() + sigO() !== k) return; DV.R = dvFix(); DV.k = k; DV.i = DV.j = 0; const o = $('#lg-dvo'); if (o && st.ltab === 'd') { o.innerHTML = dvOut(); inAn('#lg-dvo>*'); goPill(); cntUp(o); } }, 60); }
  function dvOut() {
    const r = DV.R; if (!r) return ''; const pc = (p) => Math.max(1, Math.min(99, Math.round(p * 100))) + '%', cl = (p) => (p >= 0.55 ? 'g' : p < 0.45 ? 'r' : ''), ar = (a, b, one) => (one && pc(a) === pc(b) ? '' : '<b>' + pc(a) + '</b><i>→</i>') + '<b class="' + cl(b) + '">' + pc(b) + '</b>';
    if (!r.O.length && !r.N.length) return '<div class="lg-sec"><div class="lg-dvs"><div><span>같은 공격덱을 막을 확률</span>' + ar(r.base.a, r.base.a, 1) + '</div></div><p class="lg-none">지금보다 잘 막는 방덱을 찾지 못했습니다</p></div>';
    const mine = new Set([].concat(...r.W).map(canon)), at = (c) => r.ix[c] + 1, home = (k) => r.W.findIndex((D) => D.some((y) => canon(y) === k));
    const how = (y, c) => { const J2 = [], W = r.W[y.f], out = W.filter((z) => !inDeck(y.deck, z)); y.deck.filter((z) => !inDeck(W, z)).forEach((z) => { const b = (E.get(z) || {}).b, u = out.splice(Math.max(0, out.findIndex((q) => (E.get(q) || {}).b === b)), 1)[0], h = home(canon(z)); J2.push(esc(nameOf(u)) + ' → <b>' + esc(nameOf(z)) + '</b>' + (h >= 0 ? '<small>원래 ' + at(h) + '번 덱</small>' : '')); }); if (y.ps) J2.push('배치를 바꿉니다'); return J2.length ? '<p class="lg-how">' + J2.map((t) => '<span>' + t + '</span>').join('') + '</p>' : ''; };
    /* k: o = 조금 바꾼 방덱, n = 새로운 방덱 */
    const one = (k, O, i, h2) => { const x = O[i] || O[0]; return '<div class="lg-sec" id="lg-d' + k + '"><div class="lg-hh"><h2>' + I_SHD + h2 + '</h2><span class="lg-hs">' + (O.length > 1 ? pgn(i, O.length, 'data-dvi', k) : '') + '<button type="button" class="lg-set" data-dvk="' + k + '">내 방덱으로 설정</button></span></div><div class="lg-dvs"><div><span>같은 공격덱을 막을 확률</span>' + ar(r.base.a, x.a) + '</div></div>' + '<div class="lg-pops df" data-swp="' + k + '">'
      + x.L.map((y, c) => '<div class="lg-pp' + (k === 'o' && r.hit[c] ? ' sel' : '') + '" role="button" tabindex="0"' + dmA(y.deck) + '><b class="lg-no">' + at(c) + '</b>' + dfR(y.deck, k === 'o' && r.W[y.f], mine) + dkTg5(y.deck) + (k === 'o' ? how(y, c) : '') + '<div class="lg-pst"><span>막을 확률</span>' + (k === 'o' ? ar(r.base.r[c], x.r[c], 1) : '<b class="' + cl(x.r[c]) + '">' + pc(x.r[c]) + '</b>') + '</div></div>').join('') + '</div></div>'; };
    const A = r.O.length ? one('o', r.O, DV.i, '보정한 방덱') : '', B = r.N.length ? one('n', r.N, DV.j, '새로운 방덱') : ''; return A && B ? fdH(false, [['o', '보정한 방덱', A], ['n', '새로운 방덱', B]]) : A + B;
  }
  function dvClick(t) {
    const d = dvS(), n = d.n, nn = t.closest('[data-dvn]'); if (nn) { d.n = +nn.dataset.dvn; dvGo(); inAn('.lg-dv .r:not(.h)'); return true; }
    const p = t.closest('[data-dvp]'); if (p) { const i = +p.dataset.dvp; d.p[n][i] = d.p[n][i] ? 0 : 1; dvGo(); dfFoc('[data-dvp="' + i + '"]'); const r = $('[data-dvp="' + i + '"]'); if (r) r.parentNode.classList.add('fx'); return true; }
    const dx = t.closest('[data-dvx]'); if (dx) { const k = dx.dataset.dvx, i = +k[1]; fxOut(dx.parentNode); dvUndo('덱을 지웠습니다'); d[k[0]][n][i] = Array(5).fill(null); if (k[0] === 'm') d.p[n][i] = 0; dvGo(); return true; }
    const g = t.closest('[data-dvg]'); if (g) { openPick('f' + g.dataset.dvg, 0); return true; }
    const pi = t.closest('[data-dvi]'); if (pi && DV.R) { const w = +pi.dataset.dvi, k = pi.dataset.n, q = k === 'n' ? 'j' : 'i', N = (k === 'n' ? DV.R.N : DV.R.O).length; DV[q] = (DV[q] + w + N) % N; $('#lg-dvo').innerHTML = dvOut(); dfFoc('#lg-d' + k + ' [data-dvi="' + w + '"]'); pgAn('#lg-d' + k + ' .lg-pops', w); return true; }
    const vk = t.closest('[data-dvk]'); if (vk && DV.R) { const S = fxGet([...document.querySelectorAll('#lg-d' + vk.dataset.dvk + ' .lg-pp>span')]); dvUndo('방덱을 바꿨습니다'); const r = DV.R, x = vk.dataset.dvk === 'n' ? r.N[DV.j] : r.O[DV.i]; x.L.forEach((y, c) => { d.m[n][r.ix[c]] = y.deck.slice(); }); d.f[n] = dvNew(n); d.p[n] = Array(n).fill(0); dvGo(); window.scrollTo({ top: 0, behavior: S.length ? 'instant' : 'smooth' }); fxFly(S, '.lg-dv [data-slot^="m"]'); return true; }
    return false;
  }
  /* 읽거나 친 덱을 내 방덱에 넣음: 3명 이상 같은 덱이 있으면 그 자리, 없으면 빈자리, 다 찼으면 처음부터 */
  const dvOne = (k) => { const F = dvS().f[dvS().n]; F.forEach((a, j) => { if (j !== k) a.forEach((x, i) => { if (x && inDeck(F[k].filter(Boolean), x)) a[i] = null; }); }); }; /* 상대 덱끼리도 같은 니케는 한 번만: 방금 넣은 덱이 우선 */
  function dvPut(ids, foe, hit, at) { /* at = 넣을 자리(0부터) */
    const d = dvS(), got = ids.filter(Boolean); if (!got.length) return -1; const same = (a) => a.filter((x) => x && inDeck(got, x)).length; let M = d.m[d.n], k = at >= 0 ? at : M.findIndex((a) => same(a) >= 3);
    if (k < 0) k = M.findIndex((a) => !a.some(Boolean)); if (k < 0) { d.m[d.n] = dvNew(d.n); d.f[d.n] = dvNew(d.n); d.p[d.n] = Array(d.n).fill(0); M = d.m[d.n]; k = 0; }
    if (same(M[k]) < 3) { M[k] = Array(5).fill(null); d.f[d.n][k] = Array(5).fill(null); d.p[d.n][k] = 0; }
    M.forEach((a, j) => { if (j !== k) a.forEach((x, i) => { if (x && inDeck(got, x)) a[i] = null; }); }); const old = M[k]; M[k] = ids.map((x, i) => x || (old[i] && !inDeck(got, old[i]) ? old[i] : null)); if (foe) { d.f[d.n][k] = foe.map((x) => x || null); dvOne(k); if (hit != null || !d.p[d.n].some(Boolean)) d.p[d.n][k] = hit === false || hit === 0 ? 0 : 1; } return k;
  }
  /* 방어 탭에 친 글을 덱 단위로 나누고, 어느 쪽 덱인지 정함(○ = 내 방덱, ● = 상대 덱).
     ○ vs ● ○ vs ● … / ○○○ vs ●●● / 줄마다 ○ vs ● / ○○○●●●(vs 없이 6·10덱, 또는 줄마다 두 덱) / vs ●●●(이미 넣은 내 방덱에) / 방덱 ○○○ 상대 ●●●
     ● > ○, ○ < ● : 이긴 쪽이 공격 · '2번 ○ vs ●', '2. ○' : 그 자리에 · 루레나·스레나·챔레나 라고 쓰면 그 덱 수로.
     짝 뒤에 '패·뚫림', '승·막음'을 쓰면 그 결과로(내 방덱 기준). 안 쓰면 뚫림.
     왼쪽이 내 방덱(화면의 칸과 같은 차례). 오른쪽이 이미 넣어 둔 내 방덱과 같으면 바꿔 읽음 */
  function dvRead(text, M) {
    let n = 0; const B = '(^|[\\s¤])', E1 = '(?:\\s*[:：=]|(?=[\\s¤]|$))', ctl = (k) => ' ¤' + k + ' ', rx = (s, f) => { t = t.replace(new RegExp(s, 'giu'), f); };
    let t = text.replace(/¤|¶/g, ' ').replace(/\(.*?\)/g, ' ').replace(/^\s*[-*•]\s+/gm, '');
    rx('\\r?\\n', ctl('n')); rx('[,，/|;]+', ctl('/')); rx('[+\\t]+', ' ');
    rx(B + '(스페셜|챔피언|루키)\\s*아레나|' + B + '(스레나|챔레나|루레나|스페셜|챔피언)(?=[\\s¤:：]|$)', (_, a, b, c, d) => { n = { 챔: 5, 루: 1 }[(b || d)[0]] || 3; return ' '; });
    rx('\\s*(?:=>|->|→|[>＞])\\s*', ctl('>')); rx('\\s*(?:<=|<-|←|[<＜])\\s*', ctl('<'));
    rx('(?<![a-z])v\\.?s\\.?(?![a-z])|ㅍㄴ|(?<=\\s)(?:v|대)(?=\\s)', ctl('v'));
    rx(B + '(?:(?:내|우리|나의)\\s*(?:방어?\\s*)?덱|방어?\\s*덱|방어|수비\\s*덱|수비|(?:나|내|저|방)\\s*[:：=])' + E1, (_, a) => a + ctl('m'));
    rx(B + '(?:뚫은\\s*)?(?:상대방?(?:\\s*공(?:격)?)?(?:\\s*덱)?|공격?\\s*덱|공격|적\\s*덱|(?:적|공)\\s*[:：=])' + E1, (_, a) => a + ctl('f'));
    rx(B + '(?:#?([1-5])(?:\\s*(?:번째|번|라운드|경기|세트|r(?![a-z]))\\s*(?:덱(?![가-힣]))?\\s*[.):：]?|\\s*덱(?![가-힣])\\s*[.):：]?|\\s*[.):：]|(?=[\\s¤]|$))|(?:r|라운드)\\s*([1-5])(?:\\s*[.):：]|(?=[\\s¤]|$)))', (_, a, b, c) => a + ctl(b || c));
    rx(B + '(?:(패|졌음|뚫림|뚫렸음)|(승|이김|막음|막았음))(?=[\\s¤]|$)', (_, a, b) => a + ctl(b ? 'L' : 'W'));
    rx('[①-⑤]', (c) => ctl('①②③④⑤'.indexOf(c) + 1));
    /* 낱말 → 덱 하나씩. 이어 쓴 덱·유형 이름은 낱말 하나가 한 덱, 띄어 쓴 이름은 다섯 개가 한 덱 */
    const I = []; let cur = [], ln = 0, br = 0, at = 0, side = '', o = null; const one = (w) => tokOf(w)[0] === '?', ty = (w) => one(w) && typeBy(w), many = (w) => /덱$/.test(w) && typeBy(w) || one(w) && (expandWord(w) || typeBy(w)), bad = (w) => one(w) && !expandWord(w) && w.length > 1;
    const full = () => cur.length >= 5 || cur.length > 0 && !!many(cur[0]) || !!(o && o.ty), end = (done) => { if (cur.length) { o.t = cur.join(' '); o.done = done; I.push(o); } cur = []; ln = 0; o = null; };
    t.split(/\s+/).forEach((w) => {
      if (w[0] === '¤') { const k = w[1];
        if (k === 'n') { if (full() || ln >= 3) end(1); br = 2; ln = 0; } else if (k === '/') { if (full()) end(1); br = br || 1; } else if (/\d/.test(k)) { if (cur.length && !full()) { o.at = 0; return; } end(1); at = +k; }
        else if (k === 'L' || k === 'W') { end(1); const x = I.filter((z) => z.t).pop(); if (x) x.res = k === 'L' ? 1 : 0; } else { end(1); if (k === 'm' || k === 'f') side = k; else { side = ''; I.push({ v: k }); } } return; }
      w = w.replace(/[ㄱ-ㅣ]+/g, '').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}+]+$/gu, ''); if (!w) return;
      if (w === '덱') { if (cur.length) cur[cur.length - 1] += ' 덱'; return; }
      if (cur.length === 1 && !o.ty && (bad(cur[0]) || bad(w)) && typeBy(cur[0] + w)) { cur.push(w); o.ty = 1; return; }
      if (cur.length && (full() || many(w))) end(1); if (!cur.length) { o = { at, br, side }; at = 0; br = 0; } cur.push(w); ln++;
    }); end(0);
    const D = I.filter((x) => x.t), P = [], pair = (A, C, h) => { for (let i = 0; i < Math.max(A.length, C.length); i++) if (A[i] || C[i]) P.push({ m: A[i], f: C[i], h: h || 'v' }); };
    if (D.some((x) => x.side)) { let b = { m: [], f: [] }, s = ''; const put = () => pair(b.m, b.f, 'l'); I.forEach((x) => { if (x.v) { s = s === 'm' ? 'f' : 'm'; return; } const k = x.side || s || 'm'; if (b[k].length && b[k === 'm' ? 'f' : 'm'].length && k !== b.l) { put(); b = { m: [], f: [] }; } b[k].push(x); b.l = s = k; }); put(); }
    else if (!I.some((x) => x.v)) { const N = D.length, R = []; D.forEach((x) => { if (!R.length || x.br === 2) R.push([]); R[R.length - 1].push(x); }); const two = R.length > 1 && R.every((r) => r.length === 2), h = (N === 6 && (M.length === 3 || two || R.length === 2 && R[0].length === 3)) ? 3 : 5; if (h === 3) n = n || 3; if (two && (N === 6 || N === 10)) R.forEach((r) => pair([r[0]], [r[1]])); else pair(D.slice(0, h), D.slice(h)); }
    else { const G = [[]], V = []; I.forEach((x) => { if (x.v) { G.push([]); V.push(x.v); } else G[G.length - 1].push(x); }); const [a, b] = G, al = a.length, bl = b.length;
      if (G.length === 2 && !(al === 1 && bl > 1) && !(bl === 1 && al > 1 && a[al - 1].br)) { if (V[0] === '>') pair(b, a, '>'); else pair(a, b, V[0]); }
      else { V.forEach((v, i) => { const x = G[i].pop(), y = G[i + 1].shift(); if (x && y) P.push(v === '>' ? { m: y, f: x, h: v } : { m: x, f: y, h: v }); else if (x) G[i].push(x); }); G.forEach((g) => g.forEach((x) => P.push({ m: x, h: 'v' }))); } }
    const ix = (p) => D.indexOf(p.m || p.f); P.sort((x, y) => ix(x) - ix(y));
    const rd = (k) => { const A = P.map((p) => p[k]), L = parseDecks(A.map((x) => (x ? x.t : '')).join(' ¶ ')), at2 = parseDecks.at.slice(); if (parseDecks.dup) dup = true; return A.map((x, i) => { if (!x) return null; const z = L.slice(i ? at2[i - 1] : 0, at2[i])[0] || [], q = [0, 1, 2, 3, 4].map((c) => (z[c] && z[c][0] !== '?' ? z[c] : null)), g = q.filter(Boolean).length; return g === 5 || g >= 3 && (x.done || z.length === 5) ? q : null; }); };
    let dup = false; let X = rd('m'), Y = rd('f'); const hit = (L) => L.filter((d, i) => d && X[i] && Y[i] && M.some((a) => a.filter((x) => x && inDeck(d.filter(Boolean), x)).length >= 4)).length, fl = !D.some((x) => x.side) && hit(Y) > hit(X); if (fl) [X, Y] = [Y, X];
    const res = (p) => [p.m, p.f].map((x) => x && x.res).find((v) => v != null), anyR = P.some((p) => res(p) === 1);
    return { n, dup, L: P.map((p, i) => ({ m: X[i], f: Y[i], at: ((p.m && p.m.at) || (p.f && p.f.at) || 0) - 1, hit: res(p) != null ? res(p) : anyR ? 0 : p.h === '>' || p.h === '<' ? (fl ? 0 : 1) : null })).filter((x) => x.m || x.f) };
  }
  /* 친 글을 칸에 넣음. 한 글자 칠 때마다 다시 읽으므로, 이 글을 치기 전의 칸(b)에서 새로 넣음 */
  function dvType(v) {
    const tx = DV.tx, now = JSON.stringify(dvS()), on = tx && tx.a === now && v.trim().slice(0, 4) === tx.v.slice(0, 4), b = on ? tx.b : now, base = JSON.parse(b), r = dvRead(v, base.m[base.n]), c = r.L.reduce((a, x) => a + !!x.m + !!x.f, 0); logNote = '';
    if (!c) { if (!on || !v.trim()) DV.tx = null; return false; } /* 이름을 덜 친 동안에도 이번 검색으로 기억(강조 유지) */ if (on && c < tx.c) return false; /* 지우는 중에는 넣은 덱을 그대로 둠 */
    st.dv = base; const d = dvS(), G = r.L.filter((x) => x.m); if (r.n) d.n = r.n; if (r.L.length > 3 || r.L.some((x) => x.at > 2)) d.n = 5; else if (d.n === 1 && (r.L.length > 1 || r.L.some((x) => x.at > 0))) d.n = 3; const n = d.n, all = G.length >= n && !G.some((x) => x.at >= 0); if (all) { d.m[n] = dvNew(n); d.f[n] = dvNew(n); d.p[n] = Array(n).fill(0); }
    let i = 0, j = 0; const o = JSON.parse(b), P0 = o.p[n] || [], mk = P0.some(Boolean), was = (D) => { const k = mk ? o.m[n].findIndex((a) => a.filter((y) => y && inDeck(D.filter(Boolean), y)).length >= 3) : -1; return k < 0 ? 1 : P0[k]; }; /* 이미 표시해 둔 뚫림·막음은 그대로 */ r.L.slice(0, n).forEach((x) => { if (x.m) dvPut(x.m, x.f, x.hit == null ? was(x.m) : x.hit, x.at >= 0 ? x.at : all ? i++ : -1); else { const k = x.at >= 0 ? x.at : j; j = k + 1; if (k < n) { d.f[n][k] = x.f.slice(); dvOne(k); d.p[n][k] = x.hit == null ? (mk ? P0[k] : 1) : x.hit; } } });
    if (r.dup) logNote = '같은 니케는 한 번만 넣을 수 있어 비운 칸이 있습니다'; DV.tx = { a: JSON.stringify(st.dv), b, c, v: v.trim() }; if (DV.s) DV.s.a = JSON.stringify(dvS()); return true;
  }
  /* 방어 탭에 이미 니케가 있을 때의 검색: 있는 니케는 그대로 두고 빈칸만 채움. 차례 = 내 방덱 1·2·3, 상대 덱 1·2·3.
     DV.s = 이번 검색(글을 치기 시작해서 지울 때까지). b = 치기 전의 칸 → 글이 바뀔 때마다 여기서 새로 채움. 방금 넣은 니케는 dvHi가 표시.
     다섯 명이 다 있는 덱은 통째로 빈 덱 자리에. vs·상대·2번처럼 자리를 정해 쓴 글도 빈자리에만 넣음. 태그·유형이 든 글과 '덱'으로 끝나는 글은 예전처럼 덱 검색 */
  function dvFill(text, kr) {
    const v = text.trim(), now = JSON.stringify(dvS()), any = (o, n) => o.m[n].concat(o.f[n]).some((a) => a.some(Boolean)); if (!v) { DV.s = DV.tx = null; return false; }
    let s = DV.s; if (!s || s.a !== now) s = DV.s = { b: now, a: now, v: '', c: 0 }; const B = JSON.parse(s.b), back = () => { if (s.a !== s.b) { st.dv = JSON.parse(s.b); s.a = JSON.stringify(dvS()); } s.on = false; s.v = v; s.c = 0; return false; };
    if (!any(B, B.n)) return (s.on = false); if (kr && kr.mode === 'kw' && (kr.ct || kr.I.some((x) => x.k !== 'n') || /덱$/.test(v))) return back();
    const r = kr && kr.mode === 'kw' ? { L: [], n: 0 } : dvRead(v, B.m[B.n]), fix = r.L.some((x) => x.f || x.at >= 0 || x.hit != null); let n = r.n || B.n; if (fix) { if (r.L.length > 3 || r.L.some((x) => x.at > 2)) n = 5; else if (n === 1 && (r.L.length > 1 || r.L.some((x) => x.at > 0))) n = 3; }
    if (!any(B, n) || (fix && r.L.filter((x) => x.m).length >= n && !r.L.some((x) => x.at >= 0))) { back(); return false; } /* 빈 아레나이거나 내 방덱을 처음부터 끝까지 다 쓴 글 = 새로 넣음 */
    const T = kr && kr.mode === 'kw' ? [kr.I.filter((x) => !x.like).map((x) => x.id)] : fix ? [] : parseDecks(kr && kr.deck ? kr.deck : v).map((d) => d.filter((x) => x && x[0] !== '?')).filter((d) => d.length), N = v.length < 2 ? [] : T, c = N.reduce((a, d) => a + d.length, 0) + r.L.reduce((a, x) => a + (fix ? !!x.m + !!x.f : 0), 0) * 5;
    if (s.on && s.v.length > v.length && s.v.indexOf(v) === 0 && c < s.c) return true; /* 지우는 중에는 넣은 니케를 그대로 둠 */
    st.dv = JSON.parse(s.b); const d = dvS(); d.n = n; const M = d.m[n], F = d.f[n], P = d.p[n], mk = P.some(Boolean), has = (A, x) => A.some((a) => a.some((y) => y && canon(y) === canon(x))), free = (A) => A.some((a) => a.some((y) => !y)); let dup = false, full = false;
    const put1 = (x) => { const m = !has(M, x) && free(M), A = m ? M : F; if (!m && free(M)) { dup = true; return; } if (has(A, x)) { dup = true; return; } const k = A.findIndex((a) => a.some((y) => !y)); if (k < 0) { full = true; return; } A[k][A[k].indexOf(null)] = x; },
      put5 = (D, A) => { const k = A.findIndex((a) => !a.some(Boolean)); if (k < 0) return -1; A[k] = [0, 1, 2, 3, 4].map((i) => { const x = D[i]; if (!x) return null; if (has(A, x)) { dup = true; return null; } return x; }); return k; },
      putF = (k, D) => { F[k] = Array(5).fill(null); F[k] = D.map((x) => { if (x && has(F, x)) { dup = true; return null; } return x || null; }); };
    N.forEach((D) => { if (D.length === 5 && (put5(D, M) >= 0 || (!free(M) && put5(D, F) >= 0))) return; D.forEach(put1); });
    if (fix) r.L.forEach((x) => {
      let k = x.at; if (k >= n) return; if (k >= 0) { if (x.m) M[k] = x.m.map((y) => (y && !M.some((a, i) => i !== k && a.some((z) => z && canon(z) === canon(y))) ? y : null)); if (x.f) putF(k, x.f); } /* 번호를 쓴 덱은 그 자리에 */
      else if (x.m) { k = M.findIndex((a) => x.m.filter((y) => y && a.some((z) => z && canon(z) === canon(y))).length >= 3); if (k < 0) k = put5(x.m, M); if (k < 0) { full = true; return; } if (x.f) { if (F[k].some(Boolean)) full = true; else putF(k, x.f); } }
      else { k = put5(x.f, F); if (k < 0) { full = true; return; } }
      if (x.hit != null) P[k] = x.hit; else if (x.f && !mk) P[k] = 1; });
    if (!mk) F.forEach((a, i) => { if (dvFull(a) && !dvFull(B.f[n][i])) P[i] = 1; }); /* 상대 덱을 다 넣으면 뚫린 것으로(직접 표시한 것이 없을 때) */
    logNote = full ? '빈칸이 없습니다' : dup ? '이미 있는 니케는 넣지 않았습니다' : ''; s.a = JSON.stringify(dvS()); s.v = v; s.c = c; s.on = true; return true;
  }
  /* 이번 검색으로 들어간 칸을 표시. 새로 들어간 칸만 튀어나옴 */
  let HI = new Set(); function dvHi() {
    const q = $('#lg-q'), s = DV.s, x = DV.tx, now = JSON.stringify(dvS()); if (!q || !q.value.trim()) { DV.s = DV.tx = null; HI = new Set(); return; }
    const b = s && s.on && s.a === now ? s.b : x && x.a === now ? x.b : null, K = new Set(); if (b) { const o = JSON.parse(b), d = dvS(), n = d.n; ['m', 'f'].forEach((g) => d[g][n].forEach((a, i) => a.forEach((y, j) => { if (y && y !== o[g][n][i][j]) K.add(g + i + j); }))); }
    K.forEach((k) => { const e = document.querySelector('.lg-dv [data-slot="' + k + '"]'); if (e) e.closest('.lg-sl').classList.add('nw', ...(HI.has(k) ? [] : ['go'])); }); HI = K;
  }
  const dvPair = (q) => { const id = (C) => C.map((c) => c.id || null), k = dvPut(id(q.cells.R), id(q.cells.L), q.win !== 'R'); LTB.h = k; dvGo(); return k; }; /* 전투 기록: 왼쪽 공격, 오른쪽 방어 */
  /* 대전 화면에서 못 읽은 칸(덱마다 { m, f } = 칸 5개): 방어 탭과 실시간 창에서 후보를 보여 주고 고르게 함 */
  let DSK = []; const dskAsk = (sd) => { const C = (DSK[+sd[1]] || {})[sd[0]], a = C && dvS()[sd[0]][dvS().n][+sd[1]]; return !a || C.filter((c, i) => c.id && a[i] && canon(a[i]) === canon(c.id)).length < 2 ? [] : askOf(C.map((c, i) => Object.assign({}, c, { id: a[i] }))); };
  function dskPick(s) {
    const [sd, i, id] = s.split(':'), g = sd[0], k = +sd[1], d = dvS(), L = d[g][d.n], c = ((DSK[k] || {})[g] || [])[+i]; if (!L[k] || !E.get(id)) return;
    L.forEach((a, j) => a.forEach((x, h) => { if (x && canon(x) === canon(id)) L[j][h] = null; })); L[k][+i] = id; if (c) { saCellLearn(c, id); c.how = 'user'; } WATCH.err = null; blMsg = ''; dvGo();
  }
  /* 대전 화면: 아래 = 내 덱, 위 = 상대 덱, 파란 ROUND 버튼 = 몇 번째 덱. 그 자리에 두 덱을 함께 넣음(2026-12-31 사용자).
     그 자리의 상대 덱이 전혀 다른 덱이었으면 다른 상대이므로 나머지 상대 덱도 비움. 이미 고른 승패는 같은 덱을 다시 읽어도 그대로 */
  function dvShot(r, o) {
    const id = (C) => C.map((c) => c.id || null), m = id(r.M), f = id(r.C), nm = m.filter(Boolean).length, nf = f.filter(Boolean).length, say = (s, k) => { if (o && o.ping) watchLog(s, k === 'ok', k); else if (k !== 'ok') flash(s); };
    if (nm < 2 || nf < 2) { say('창은 찾았지만 이름을 읽지 못했습니다. 게임 창을 조금 더 크게 해 주세요.', 'w'); return -1; }
    const d = dvS(); if (d.n === 1 && r.rd >= 0) d.n = 3; const n = d.n, at = r.rd >= 0 && r.rd < n ? r.rd : -1, like = (a, L) => a.filter((x) => x && inDeck(L.filter(Boolean), x)).length, F = d.f[n];
    if (at >= 0 && F[at].filter(Boolean).length >= 3 && like(F[at], f) < 2 && F.some((a, i) => i !== at && a.some(Boolean))) { dvUndo('다른 상대라서 상대 덱을 비웠습니다'); d.f[n] = dvNew(n); d.p[n] = Array(n).fill(0); }
    const sm = at >= 0 && like(d.m[n][at], m) >= 3 && like(d.f[n][at], f) >= 3; if (sm) f.forEach((x, i) => { const y = d.f[n][at][i]; if (!x && y && !inDeck(f.filter(Boolean), y)) f[i] = y; }); /* 고른 칸을 다시 묻지 않게 */ const k = dvPut(m, f, sm ? !!d.p[n][at] : true, at); DSK[k] = { m: r.M, f: r.C }; LTB.d = k; dvGo();
    const miss = dvS().m[n][k].concat(dvS().f[n][k]).filter((x) => !x).length; say(miss ? (k + 1) + '번 덱 · ' + miss + '칸은 후보에서 골라 주세요' : '인식 완료 · ' + (k + 1) + '번 덱에 내 덱과 상대 덱을 넣었습니다', miss ? 'w' : 'ok'); return k;
  }
  const dvPerm = (n) => { const o = [], go = (p) => { if (p.length === n) { o.push(p); return; } for (let i = 0; i < n; i++) if (p.indexOf(i) < 0) go(p.concat(i)); }; go([]); return o; };
  /* P = 라운드별 막을 확률 → 과반을 막을 확률. 덱을 다 안 넣었으면 평균 */
  const dvMaj = (P, n) => { if (P.length < n) return P.reduce((a, b) => a + b, 0) / P.length; let d = [1]; P.forEach((p) => { const e = Array(d.length + 1).fill(0); d.forEach((x, k) => { e[k] += x * (1 - p); e[k + 1] += x * p; }); d = e; }); return d.slice(majority(n)).reduce((a, b) => a + b, 0); };
  function dvFix() {
    const s = dvS(), n = s.n, ix = s.m[n].map((d, i) => i).filter((i) => dvFull(s.m[n][i])), m = ix.length, W = ix.map((i) => s.m[n][i]), hit = ix.map((i) => !!s.p[n][i]); if (!m || !hit.some(Boolean)) return null;
    const S = deckStats(), F = ix.map((i, c) => (dvFull(s.f[n][i]) ? [[s.f[n][i], 1]] : hit[c] ? (dvGuess(W[c]).length ? dvGuess(W[c]) : null) : null)), mine = new Set([].concat(...W).map(canon));
    const all = [...S.nk.entries()].filter(([c, o]) => o.n >= 8 || mine.has(c)).map(([, o]) => o.id), FF = F.filter((f, c) => f && dvFull(s.f[n][ix[c]])), C = W.map((D, c) => dvCand(D, F[c], hit[c], all, FF));
    /* 뚫린 덱부터 하나씩 골라 니케가 안 겹치는 묶음을 만듦. 바꾸는 니케 수마다 좋은 묶음을 따로 남김 */
    let B = [{ p: Array(m).fill(null), u: new Set(), s: 0, ch: 0 }]; W.map((_, c) => c).sort((a, b) => hit[b] - hit[a]).forEach((c) => { const G = new Map(); B.forEach((b) => C[c].forEach((x) => { if (x.ks.some((k) => b.u.has(k))) return; const ch = b.ch + x.ch, v = b.s + x.r - 0.02 * x.ch, q = Math.min(6, ch), L = G.get(q) || G.set(q, []).get(q); L.push([b, x, v, ch]); }));
      B = []; G.forEach((L) => L.sort((a, b) => b[2] - a[2]).slice(0, 40).forEach(([b, x, v, ch]) => { const p = b.p.slice(); p[c] = x; const u = new Set(b.u); x.ks.forEach((k) => u.add(k)); B.push({ p, u, s: v, ch }); })); });
    const PM = dvPerm(m), mc = new Map(), cell = (c, x) => { const k = c + '/' + setKey(x.D); let v = mc.get(k); if (v === undefined) mc.set(k, v = F[c] ? dvB(x.D, F[c], W[c], !hit[c]) : hit[c] ? dvG(x.D) - 0.1 * (ovN(x.ks, W[c].map(canon)) / 5) : dvG(x.D)); return v; };
    /* a = 상대가 공격덱을 가장 유리하게 나눠 붙여도 과반을 막을 확률, r = 덱마다 가장 껄끄러운 공격덱을 막을 확률 */
    const rate = (p) => { const T = p.map((x) => W.map((_, c) => cell(c, x))); return { a: Math.min(...PM.map((o) => dvMaj(o.map((d, c) => T[d][c]), n))), r: T.map((x) => Math.min(...x)) }; };
    const base = rate(W.map((D) => ({ D, ks: D.map(canon) })));
    B = B.filter((b) => b.p.every((x, c) => hit[c] || !x.ch || x.up || W[c].every((y) => x.ks.indexOf(canon(y)) >= 0 || b.u.has(canon(y))))); /* 안 뚫린 덱은 니케를 빌려주거나, 넣은 상대 덱을 훨씬 잘 막게 될 때만 바꿈 */
    const L = B.map((b) => { const nw = [...b.u].filter((k) => !mine.has(k)).length; return Object.assign(rate(b.p), { D: b.p, ch: b.ch, nw, cost: 0.03 * b.ch + 0.008 * nw }); });
    const by = new Map(); L.forEach((x) => { const y = by.get(x.ch); if (x.ch && x.ch <= Math.max(4, n) && (!y || x.a - x.cost > y.a - y.cost)) by.set(x.ch, x); }); let top = base.a + 0.03; const O = [...by.values()].sort((a, b) => a.ch - b.ch).filter((x) => { if (x.a < top) return false; top = x.a + 0.03; return true; }).sort((a, b) => b.a - b.cost - a.a + a.cost).slice(0, 5); /* 더 바꾸는 만큼 나아지는 것만 */
    /* 배치: 같은 5명이 기록에서 더 이긴 자리가 있으면 그 자리로 */
    O.forEach((x) => { x.L = x.D.map((y, c) => { const f = c, w = S.dk.get(setKey(y.D)), od = w && [...w.od.values()].sort((a, b) => b.w - a.w || b.n - a.n), cur = od && od.find((q) => q.deck.map(canon).join() === y.ks.join()), go = (hit[f] || y.ch) && od && od[0].w >= 2 && od[0].w > (cur ? cur.w : 0); return { deck: go ? od[0].deck : y.D, k: setKey(y.D), f, ps: !!(go && !y.ch) }; }); });
    /* 새로운 방덱: 기록에서 막아 봤거나 성적이 좋은 덱들로, 같은 공격덱을 가장 잘 막는 묶음을 새로 만듦. 잘 막던 내 덱은 그대로 둘 수 있음 */
    const part = new Set(); s.m[n].forEach((d, i) => { if (ix.indexOf(i) < 0) d.forEach((x) => { if (x) part.add(canon(x)); }); });
    const V = vsModel(), A0 = [].concat(...F.filter(Boolean).map((f) => f.map((x) => x[0]))), sc = (D) => 0.2 * dvG(D) + 0.8 * W.reduce((a, _, c) => a + cell(c, { D, ks: D.map(canon) }), 0) / m, WK = W.map(setKey);
    const PL = [...S.dk.values()].filter((c) => c.deck.length === 5 && (c.d[1] >= 2 && c.d[0] || c.n >= 5 && c.w / c.n >= 0.45) && WK.indexOf(c.k) < 0 && !lacks(c.deck, true).length && !faded(c.deck) && !c.deck.some((x) => part.has(canon(x)))).map((c) => ({ D: c.deck, q: A0.length ? A0.reduce((a, A) => a - V(A, c.deck), 0) / A0.length : dvG(c.deck) })).sort((a, b) => b.q - a.q).slice(0, m > 3 ? 260 : 90).concat(W.map((D, c) => ({ D, old: c }))).map((x) => ({ D: x.D, ks: x.D.map(canon), old: x.old, v: sc(x.D) })).sort((a, b) => b.v - a.v);
    let Z = [{ p: [], u: new Set(), s: 0, i: -1 }]; for (let c = 0; c < m; c++) { const X = []; Z.forEach((z) => { for (let i = z.i + 1; i < PL.length; i++) { const y = PL[i]; if (!y.ks.some((k) => z.u.has(k))) X.push([z, y, i, z.s + y.v]); } }); Z = X.sort((a, b) => b[3] - a[3]).slice(0, 80).map(([z, y, i, v]) => { const u = new Set(z.u); y.ks.forEach((k) => u.add(k)); return { p: z.p.concat(y), u, s: v, i }; }); }
    const N = []; Z.filter((z) => z.p.some((y) => y.old === undefined)).map((z) => { const p = Array(m).fill(null), rest = []; z.p.forEach((y) => { if (y.old >= 0) p[y.old] = y; else rest.push(y); }); p.forEach((y, c) => { if (y) return; const w = W[c].map(canon); rest.sort((a, b) => ovN(b.ks, w) - ovN(a.ks, w)); p[c] = rest.shift(); }); return Object.assign(rate(p), { p, L: p.map((y, c) => ({ deck: y.D, f: c, k: setKey(y.D) })) }); })
      .sort((a, b) => b.a - a.a + 0.4 * (Math.min(...b.r) - Math.min(...a.r))).forEach((x) => { if (N.length < 5 && x.a >= base.a + 0.05 && N.every((y) => (m === 1 ? ovN(x.p[0].ks, y.p[0].ks) < 4 : x.L.filter((a) => y.L.some((b) => b.k === a.k)).length <= m - 2))) N.push(x); });
    return { n, ix, W, F, hit, base, O, N: !O.length || N[0] && N[0].a >= O[0].a + 0.1 ? N : [] }; /* 조금 바꾸는 것으로 충분하면 보이지 않음 */
  }
  function defPick(L, n, v, must) { /* must = 꼭 넣을 덱 */
    const C = L.map((c) => ({ c, s: v ? v(c) : (c.d[0] + 1) / (c.d[1] + 3), k: c.deck.map(canon) })).sort((a, b) => b.s - a.s || b.c.d[1] - a.c.d[1]).slice(0, 80);
    let best = null, bs = -1, left = must ? 20000 : 200000; const used = new Set(must ? must.deck.map(canon) : []), pick = must ? [{ c: must }] : [];
    const go = (i, sc) => {
      const m = n - pick.length; if (!m) { if (sc > bs + 1e-9) { bs = sc; best = pick.slice(); } return; }
      for (let j = i; j + m <= C.length && left-- > 0; j++) {
        let top = sc; for (let q = 0; q < m; q++) top += C[j + q].s; if (top <= bs + 1e-9) return; /* 남은 덱을 다 골라도 지금 묶음보다 못함 */
        const x = C[j]; if (x.k.some((c) => used.has(c))) continue;
        x.k.forEach((c) => used.add(c)); pick.push(x); go(j + 1, sc + x.s); pick.pop(); x.k.forEach((c) => used.delete(c));
      }
    };
    go(0, must ? (v ? v(must) : (must.d[0] + 1) / (must.d[1] + 3)) : 0); return best ? best.map((x) => x.c) : [];
  }
  /* 티어(OP·1~5): 승률 + 판 수 + 픽률.
     ① 승률을 K판만큼 50% 쪽으로 당기고 ② 판 수가 적을수록 큰 오차를 빼고 ③ 많이 쓰일수록 조금(최대 6%p) 더함. 판 수가 모자라면 OP·1티어를 주지 않음 */
  const RK = { v: 'd', s: 'n', b: '', o: 't', x: '', tg: [], to: false }, wn = (c, k) => (k === 'a' ? c.a : k === 'd' ? c.d : [c.w, c.n]), adj = ([w, n]) => (w + 2) / (n + 4), pct = ([w, n]) => (n ? Math.round(w / n * 100) : 0) + '%';
  const GN = ['OP', '1', '2', '3', '4', '5'], TK = { d: { K: 8, cut: [0.6, 0.54, 0.48, 0.42, 0.34], c: [20, 10] }, n: { K: 20, cut: [0.595, 0.55, 0.5, 0.44, 0.37], c: [30, 15] } };
  /* [승, 판], 덱(d)·니케(n), 가장 많이 쓰인 것의 판 수, 공격·방어만 볼 때 → { i: 0(OP)~5, s: 점수 } */
  function grade([w, n], kind, mx, side) {
    const q = TK[kind], r = (w + q.K / 2) / (n + q.K), s = r - Math.sqrt(r * (1 - r) / (n + q.K + 1)) + 0.06 * Math.sqrt(Math.min(1, n / (mx || n || 1))), h = side ? 0.5 : 1; let i = q.cut.findIndex((c) => s >= c); if (i < 0) i = 5;
    return { i: n < q.c[1] * h ? Math.max(2, i) : n < q.c[0] * h ? Math.max(1, i) : i, s };
  }
  const tierNm = (t) => (t === 'OP' ? 'OP 티어' : t + '티어'), deckTier = (o) => GN[grade([o.w, o.n], 'd', Math.max(...[...tierStats().dk.values()].map((c) => c.n))).i], RKN = { n: 5, a: 3, d: 3 };
  /* 버스트 켜지는 시점(1초 = 60프레임). 1발당 충전량은 충전량 표(g)에서 얻고, 계산 규칙과 특수 니케 수치는 nikke.top 을 참고.
     오버로드·큐브 없음. 자칼(연결된 3명이 10번 맞을 때마다)·홍련(맞을 때마다)은 상대 공격으로도 충전. ch = [충전 배수, 한 번에 맞히는 수] */
  const TMAX = 900, RLN = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => [12 + 38 * k, (k / 2) + 'RL']);
  const chOf = (n) => n.ch || (n.w === 'SG' ? [10, 10] : [n.w === 'RL' ? 4 : 1, 1]);
  const rpt = (f, step, fx) => { const o = []; for (let i = 0; f <= TMAX; f += step, i++) o.push(...fx(f, i)); return o; };
  const TSP = { /* 원래 이름 id → (총알이 날아가는 시간) → [[프레임, 충전량], …] */
    c225: () => rpt(23, 46, (f, i) => [[f, [2.5, 2.5, 3.75, 2.5, 2.5, 5][i % 6]]]), /* 홍련 : 흑영 */
    c511: () => rpt(72, 22, (f, i) => [[f, i % 6 < 4 ? 0.45 : 0.9]]), /* 신데렐라 */
    c470: (u) => { const o = [], hit = []; for (let f = 60; f + u <= TMAX;) { o.push([f + u, 2.8]); hit.push(f + u + 180); const s = Math.round(3.81 * hit.filter((x) => x > f).length); f += 74 - (s < 2 ? 0 : 2 * Math.floor((s + 1) / 3)); } return o; }, /* 레드 후드: 쏠수록 차지가 빨라짐 */
    c015: () => rpt(0, 252, (f) => [0, 42, 84, 126, 168].map((d) => [f + d, 2.5]).concat([[f + 180, 0.5]])), /* 아니스 : 스파클링 서머 */
    c101: () => rpt(0, 42, (f, i) => [[f, 4.5]].concat(i % 5 === 4 ? [[f + 12, 0.45]] : [])), /* 드레이크 + */
    c313: () => rpt(0, 42, (f, i) => [[f, i % 3 === 2 ? 2.4 : 2]]), /* 프리바티 : 언카인드 메이드 */
    c821: (u) => rpt(60, 66, (f) => [[f + u, 12.6]]), /* 에밀리아 */
    c811: () => [[152, 11.7], [228, 11.7]], /* A2 */
    c230: () => rpt(60, 76, (f, i) => [[f, i ? 5.8 : 2.9]]), /* 하란 */
    c851: () => rpt(80, 126, (f) => [[f, 7]]).concat(rpt(152, 60, (f) => [[f, 1.4]])).filter((e) => e[1] < 7 || e[0] <= TMAX), /* 레이븐 */
    c094: (u) => rpt(122, 188, (f) => [0, 22, 44, 66].map((d) => [f + d + u, 7.8])), /* 베스티 : 택티컬 업 */
    c262: () => rpt(90, 90, (f) => [0, 12, 18, 24, 30, 36].map((d) => [f + d, 2.8])), /* 리버렐리오 */
    c471: () => rpt(72, 88, (f) => [[0, 2], [6, 1], [12, 5], [20, 1], [32, 1], [44, 1], [56, 1]].map(([d, k]) => [f + d, 2.8 * k])), /* 스노우 화이트 : 헤비암즈 */
    c017: (u) => rpt(60, 64, (f) => [[f + u, 16.8]]), /* 아니스 : 스타 */
    c018: (u) => rpt(60, 62, (f) => [[f + u, 3]]), /* 네온 : 비전 아이 */
    c103: (u) => [[60 + u, 6]].concat(rpt(120, 54, (f) => [[f + u, 6]])), /* 라플라스 : 얼티밋 히어로 */
    c404: () => rpt(60, 74, (f) => [[f, 5.6]]), /* 길티 : 마이티 바니 */
    c472: () => rpt(8, 42, (f) => [[f, 3.4], [f + 12, 3.4]]) /* 홍련 : 신살 */
  };
  /* 여러 명을 때리는 니케의 과녁 = [P1…P5 를 맞히는 수] (쏘는 차례대로 돌아감). 자칼·홍련의 피격 충전에 씀 */
  const TTG = { c017: [[2, 2, 2]], c821: [[2, 2, 2]], c811: [[2, 2, 2]], c094: [[2, 2, 2]], c183: [[2, 1]], c473: [[2, 1]], c018: [[1, 1]], c472: [[1, 1], [1]], c404: [[0, 0, 0, 0, 2]], c471: [[0, 0, 0, 0, 1], [0, 0, 0, 0, 1], [1, 1, 1, 1, 1], [0, 0, 0, 1], [0, 0, 1], [0, 1], [1]] };
  const SHC = new Map(); /* 같은 니케·자리·육성이면 다시 세지 않음. 돌려준 배열은 고치지 말 것 */
  function shots(id, i, df) { const z = bdOf(id, df), k = id + i + (df ? 'd' : 'a') + z.p + '/' + z.q; let o = SHC.get(k); if (!o) { if (SHC.size > 4000) SHC.clear(); SHC.set(k, o = shots0(id, i, df)); } return o; }
  function shots0(id, i, df) { /* 한 니케의 충전 [[프레임, 충전량, 자리마다 맞힌 수], …] */
    const n = E.get(id); if (!n || !n.g) return []; const g = n.g, h = chOf(n)[1], slow = n.w === 'RL' || n.w === 'SR';
    let u = n.w !== 'RL' ? 0 : df ? (i < 2 ? 16 : i < 4 ? 14 : 12) : i < 2 ? 16 : 14, L; if (/^c0(94|17|18)$/.test(id)) u = i < 2 ? 14 : 12; else if (id.indexOf('c100') === 0) u = 6;
    if (TSP[id]) L = TSP[id](u);
    else if (slow) L = rpt(60, 74, (f) => [[f + u, g[0] / 2]]);
    else if (n.w === 'MG') { L = []; [24, 14, 12, 8, 8, 6, 6, 6, 4, 4, 4, 4, 4, 4, 4, 4, 4].reduce((f, s) => (L.push([f, g[2] / 72]), f + s), 0); L.push(...rpt(120, 2, (f) => [[f, g[2] / 72]])); }
    else { const [s, k] = n.w === 'SG' ? [42, 6] : n.w === 'SMG' ? [4, 58] : [6, 39]; L = rpt(0, s, (f) => [[f, g[2] / k]]); }
    const z = bdOf(id, df), sv = slow && z.p && isCh(n) ? chF(z.p, { c094: 120, c262: 90 }[id] || 60) : 0, gp = { c094: 4, c262: 6 }[id] || 1; if (sv || z.q) L = L.map(([f, c], j) => [f - sv * (Math.floor(j / gp) + 1), c * (1 + z.q / 100)]); /* 차지 속도와 버스트 충전 큐브 */
    const T = TTG[id] || [n.w === 'SR' ? [0, 0, 0, 0, h] : n.w === 'RL' ? [h, h] : [h]];
    return L.map(([f, c], j) => [f + 12, c, T[j % T.length]]).filter((e) => e[0] <= TMAX + 12);
  }
  /* 버스트 재진입: 티아·앨리스 : 원더랜드 바니·루피 : 윈터 쇼퍼·아비스타·아니스 : 스타 = 1단계, 차임·바이퍼(애장품) = 2단계. 브래디 : 산타 슈톨렌은 쿠키 10개가 모여야 해서 첫 버스트에는 없음 */
  const RE = { c451: 1, c195: 1, c203: 1, c441: 1, c017: 1, c331: 2, c112: 2 };
  /* 덱의 1·2·3버스트가 켜지는 프레임. foe = 상대 덱(자칼·홍련이 있을 때만 결과가 달라짐), df = 방어 쪽 */
  const BT0 = new Map(), BTH = new Map();
  function burstTime(D0, foe0, df) {
    const nid = (x) => { const n = E.get(x); return n ? n.id.replace('treasure', '') : x; }, deck = D0.map(nid), foe = foe0 && foe0.map(nid);
    const N = deck.map((x) => E.get(x)), star = deck.indexOf('c017') >= 0;
    if (deck.length !== 5 || N.some((n) => !n || !n.g)) return null;
    /* 상대와 상관없는 충전은 덱마다 한 번만 셈. f0 = 맞지 않았을 때 다 차는 프레임 → 그 뒤의 일은 결과에 영향이 없어 뺌 */
    const bk = bdK(), ck0 = deck.join() + !!df + bk, fulls = (L) => { let s = 0, f = 0; L.some(([a, c]) => (s = Math.round((s + c) * 1e4) / 1e4) >= 99.9995 && (f = a)); return f; }; let b0 = BT0.get(ck0);
    if (!b0) { const ev = [], rows = []; deck.forEach((id, i) => shots(id, i, df).forEach(([f, c]) => { (rows[i] = rows[i] || []).push(f); ev.push([f, c + (star ? (id === 'c017' ? 1.008 : id === 'c472' ? 0.168 : 0.084 * chOf(N[i])[0]) : 0)]); })); ev.sort((a, b) => a[0] - b[0]); const f0 = fulls(ev); if (BT0.size > 6000) BT0.clear(); BT0.set(ck0, b0 = { ev: f0 ? ev.filter((e) => e[0] <= f0) : ev, rows, f0 }); }
    const rows = b0.rows.map((r) => r.slice()), ev = b0.ev.slice(); let full = b0.f0;
    const jk = deck.indexOf('c111'), sc = deck.indexOf('c222');
    if ((jk >= 0 || sc >= 0) && foe) { /* 맞아서 채우는 게이지: 과녁은 저격총 P5, 런처 P1·P2, 나머지 P1 */
      const link = jk < 0 ? [] : [jk].concat([0, 1, 2, 3, 4].filter((i) => i !== jk).sort((a, b) => (N[a].c !== 1) - (N[b].c !== 1)).slice(0, 2)), sg = link.indexOf(sc) >= 0 ? link : [sc], hk = foe.join() + !df + bk; let H = BTH.get(hk);
      if (!H) { H = []; foe.forEach((id, i) => { shots(id, i, !df).forEach(([f, , T]) => H.push([f, T])); }); H.sort((a, b) => a[0] - b[0]); if (BTH.size > 3000) BTH.clear(); BTH.set(hk, H); } const hit = (T, L) => T.reduce((a, x, i) => a + (L.indexOf(i) >= 0 ? x : 0), 0);
      let k = 0; H.some(([f, T]) => { if (b0.f0 && f > b0.f0) return true;
        const a = hit(T, link); if (a) { const q = Math.floor((k + a) / 10) - Math.floor(k / 10); k += a; if (q) ev.push([f + 12, 3.55 * q]); }
        const b = sc < 0 ? 0 : hit(T, sg); if (b) ev.push([f, 0.135 * b]); return false;
      });
      full = fulls(ev.sort((a, b) => a[0] - b[0]));
    }
    if (!full) return null;
    /* 쓰는 순서: 단계마다 쓸 수 있는 니케 중 가장 왼쪽. 레드 후드는 1·2·3버스트 모두 가능(한 번만). 재진입(RE) 니케가 쓰면 같은 단계를 다른 니케가 한 번 더 씀(없으면 거기서 멈춤). 아니스 : 스타는 다른 1버스트 니케가 있을 때만 재진입. 1버스트가 없으면 라피 : 레드 후드가 대신 */
    const B = N.map((n) => n.b), no1 = !B.some((b) => b === 1), rrh = (k) => no1 && deck[k] === 'c016' && B.filter((y) => y === 3).length > 1,
      at = (b, ...not) => B.findIndex((x, i) => not.indexOf(i) < 0 && (x === 0 || (rrh(i) ? b === 1 : x === b)));
    const re = (i, b) => RE[deck[i]] === b && (deck[i] !== 'c017' || B.some((x, k) => k !== i && x === 1));
    let ch = [], cb = []; for (let b = 1; b <= 3 && ch; b++) for (;;) { const i = at(b, ...ch); if (i < 0) { ch = []; b = 9; break; } ch.push(i); cb.push(b); if (!re(i, b)) break; } /* 1·2·3버스트가 이어지지 않으면 충전만 */
    return { full, rows, all: [...new Set(ev.map((e) => e[0]))].filter((f) => f <= full), rl: (RLN.find((r) => full <= r[0]) || ['', ''])[1], cast: ch.map((i, j) => ({ id: deck[i], b: cb[j], f: full + (df ? 26 : 24) + 32 * j })) };
  }

  /* 니케를 쓰는 이유(태그). 자료 = arena-data.js 의 tg [[태그, 설명, …], …] (tools/arena/skill_tags.py). [이름, 색, 아이콘] */
  const TAGS = {
    inv: ['무적', 'd', '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3z"/><path d="M12 8l1.2 2.5 2.8.4-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.8-.4z"/>'],
    undy: ['불굴', 'd', '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.7c0 5.4-7.5 10-7.5 10z"/><path d="M12 10v5M9.5 12.5h5"/>'],
    rev: ['부활', 'h', '<path d="M12 21v-9M8.5 15.5L12 12l3.5 3.5"/><path d="M5 11a7 7 0 1 1 14 0"/>'],
    taunt: ['도발', 'c', '<path d="M4 10v4h3l7 4V6L7 10H4zM17.5 9a4 4 0 0 1 0 6"/>'],
    decoy: ['디코이', 'd', '<circle cx="9" cy="8" r="3"/><path d="M3.5 20c0-4 2.5-6 5.5-6s5.5 2 5.5 6"/><path d="M15 5.3a3 3 0 0 1 0 5.4M17 14.5c2 .8 3.5 2.7 3.5 5.5" stroke-dasharray="2 2.6"/>'],
    hide: ['은신', 'd', '<path d="M3 3l18 18M10 6.3A9 9 0 0 1 21 12a12 12 0 0 1-2.5 3.3M6.2 7.7A12 12 0 0 0 3 12c1.6 3.3 5 6 9 6a9 9 0 0 0 3.5-.7"/>'],
    slash: ['일섬', 'a', '<path d="M4 20L20 4M20 4l-1 6M20 4l-6 1M7 13l4 4M4 20l2.5-.5"/>'],
    snipe: ['저격', 'a', '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'],
    stun: ['기절', 'c', '<path d="M13 2L5 13.5h6L10 22l9-12h-6.5z"/>'],
    purge: ['버프 해제', 'c', '<path d="M12 4v10M8 10.5l4 4 4-4M5 20h14"/>'],
    hp: ['체력 증가', 'h', '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.7c0 5.4-7.5 10-7.5 10z"/><path d="M12 16v-5.5M9.8 12.5l2.2-2.2 2.2 2.2"/>'],
    share: ['대미지 분담', 'd', '<path d="M12 4v6M12 10l-6 6M12 10l6 6M12 10v8"/><circle cx="6" cy="18" r="1.6"/><circle cx="12" cy="20" r="1.6"/><circle cx="18" cy="18" r="1.6"/>'],
    dr: ['피해 감소', 'd', '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3z"/><path d="M12 8v6.5M9.3 12l2.7 2.7 2.7-2.7"/>'],
    shield: ['보호막', 'd', '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3z"/>'],
    heal: ['회복', 'h', '<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z"/>'],
    noheal: ['회복 방해', 'c', '<path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5zM3 3l18 18"/>'],
    gauge: ['버스트 충전', 'g', '<rect x="3" y="8" width="16" height="8" rx="2"/><path d="M21.5 11v2M11.5 9.5L9 12.5h4L10.5 15"/>'],
    rl2: ['2RL', 'g', '<rect x="3" y="8" width="16" height="8" rx="2"/><path d="M21.5 11v2M11.5 9.5L9 12.5h4L10.5 15"/>'],
    clean: ['디버프 해제', 'h', '<path d="M4 12l5 5L20 6"/>'],
    elec: ['전격 방패', 'd', '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3z"/><path d="M12.800 7.500L9.500 12.500h5L11.200 17"/>'],
    wind: ['풍압 방패', 'd', '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3z"/><path d="M8.500 10.500h5a1.500 1.500 0 1 0-1.500-1.500M8.500 13.500h6a1.500 1.500 0 1 1-1.500 1.500"/>'],
    dps: ['극딜', 'a', '<path d="M12 3c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.500 1.200 2 2 2C12 9 11 6 12 3z"/>'],
    zombie: ['좀비', 'd', '<path d="M12 20s-7.500-4.600-7.500-10A4.200 4.200 0 0 1 12 7.300a4.200 4.200 0 0 1 7.500 2.700c0 5.400-7.500 10-7.500 10z"/><path d="M7.500 12.500h2.500l1.200-2.500 1.800 4.500 1.200-2h2.300"/>'],
    bait: ['희생양', 'g', '<circle cx="12" cy="7" r="3"/><path d="M5.500 20c0-4 2.700-6.500 6.500-6.500s6.500 2.500 6.500 6.500M4 4l3 3M20 4l-3 3"/>'],
  };
  const XTG = new Map(); tipL('tags').forEach(([k, d, c]) => cd(c).forEach((x) => XTG.set(x, (XTG.get(x) || []).concat([[k, d]])))); /* 스킬 자료에 없는 태그 */
  const tgOf = (id) => { const n = E.get(id); return (n && n.tg || []).map((x) => { const m = x[0] === 'dr' && /(전격|풍압) 코드/.exec(x[1]); return m ? [m[1] === '전격' ? 'elec' : 'wind'].concat(x.slice(1)) : x; }).concat(XTG.get(canon(id)) || []).filter((x) => TAGS[x[0]]); }; /* 한 코드의 대미지만 줄이는 것은 '전격 방패'·'풍압 방패' */
  /* 태그·유형 이름을 누르면(마우스는 올리면) 뜻이 나옴. 글 = js/arena-notes.js 의 mean, 유형은 types 의 하는 일 */
  const MEAN = new Map(tipL('mean').map((x) => [x[0], x[1]])), tmA = (k, L) => ' role="button" tabindex="0" data-tm="' + k + '"' + (L && L.length ? ' data-tw="' + esc(L.join('\n')) + '"' : '');
  let tmPin = null;
  const tmBox = () => { const e = document.getElementById('lg-tm') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'lg-tm' })); e.setAttribute('role', 'status'); return e; };
  function tmPos(e, b) { e.hidden = false; const q = b.getBoundingClientRect(), w = e.offsetWidth, h = e.offsetHeight, up = q.top - h - 8 >= 8; e.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, q.left + q.width / 2 - w / 2)) + 'px'; e.style.top = (up ? q.top - h - 8 : q.bottom + 8) + 'px'; }
  function nkShow(b) { const n = E.get(b.dataset.nk), t = n && ntOf(n.id); if (!n) return; const e = tmBox(); tmPin = null; e.innerHTML = '<b>' + esc(n.ko) + '</b>' + (t ? '<p>' + esc(t.t) + '</p>' : '') + bdTip(n); tmPos(e, b); }
  /* 연동한 계정에서 그 니케의 육성(내 것, 상대 것)을 니케 탭 카드와 같은 모양으로. 레벨은 싱크로에 넣은 니케가 1로 오므로 계정의 싱크로를 씀. 받은 적 없는 값은 뺌 */
  function gwCard(n, t, sy, o) {
    const x = o && o.x, h = '<div class="gh"><b>' + esc(t) + '</b>' + (sy ? '<small>싱크로 ' + sy + '</small>' : '') + '</div>'; if (!x) return '<div class="gc">' + h + '<p class="no">없음</p></div>';
    const lb = x[12] !== undefined && window.doroLb ? window.doroLb(Math.max(0, Math.min(3, x[12] || 0)), Math.max(0, x[13] || 0)).src : '', sk = (x[8] || []).some(Boolean) ? x[8] : null, eq = (x[11] || []).length ? x[11] : null; let ov = x[14] || []; if (!ov.length && isCh(n) && x[3]) ov = [['차속', x[3], 2]];
    if (isCh(n) && ov.length > 4) { const c = ov.findIndex((v) => v[0] === '차속'); if (c > 3) ov = ov.slice(0, 3).concat([ov[c]]); }
    return '<div class="gc">' + h + (lb || x[9] ? '<div class="gs">' + (lb ? '<img alt="' + (x[12] || 0) + '돌파' + (x[13] ? ' ' + x[13] + '코강' : '') + '" src="' + lb + '">' : '') + (x[9] ? '<em class="' + (/^애장/.test(x[9]) ? 'f' : /^SR/.test(x[9]) ? 's' : 'r') + '">' + x[9] + '</em>' : '') + '</div>' : '')
      + (o.w ? '<div class="gp"><i title="전투력">' + I_CP + '</i><b>' + numK(o.w) + '</b></div>' : '') + (ov.length ? '<div class="go">' + ov.slice(0, 4).map((v) => '<span class="t' + v[2] + '"><em>' + v[0] + '</em><b>' + (+v[1]).toFixed(1) + '</b></span>').join('') + '</div>' : '')
      + (eq ? '<div class="ge" role="img" aria-label="장비 ' + eq.join(' ') + '">' + eq.map((v, i) => '<i class="' + ((x[16] ? +x[16][i] : x[10] > 3 || (x[10] > 0 && v > 0)) ? '' : 'z') + '">+' + v + '</i>').join('') + '</div>' : '')
      + (sk || x[4] ? '<div class="gk">' + (sk ? '<span class="rs" role="img" aria-label="스킬 ' + sk.join(' ') + '">' + sk.map((v) => '<i class="' + (v >= 10 ? 'm' : '') + '" style="--v:' + v * 10 + '%"><b>' + v + '</b></i>').join('') + '</span>' : '') + (x[4] ? '<span class="cb" title="' + (CBL[cbNo(x)] || '') + ' 큐브">' + cbImg(cbNo(x)) + '<span><em>' + (CBL[cbNo(x)] || '큐브') + '</em><b>' + (x[5] || '') + '</b></span></span>' : '') + '</div>' : '') + '</div>';
  }
  function bdTip(n) {
    const M = bdMe(), k = canon(n.id), F = st.fo && M.foe, me = M.m.size ? M.m.get(k) : 0, fo = F ? M.foe.m.get(k) : 0; if (!me && !fo) return ''; const a = (me && me.w) || 0, b = (fo && fo.w) || 0;
    return (a && b ? '<div class="gb" aria-hidden="true"><i style="width:' + (100 * a / (a + b)).toFixed(1) + '%"></i></div>' : '') + '<div class="gw2' + (M.m.size && F ? ' two' : '') + '">' + (M.m.size ? gwCard(n, '나', M.s, me) : '') + (F ? gwCard(n, st.fo.name, st.fo.s, fo) : '') + '</div>';
  }
  function tmShow(b, pin) {
    const k = b.dataset.tm, ty = k[0] === '=' && TYPES.find((t) => t.id === k.slice(1)), e = tmBox(), nb = b.closest('[data-nt]'), nt = nb ? nb.dataset.nt : ''; tmPin = pin ? b : null;
    e.innerHTML = '<b>' + esc(ty ? ty.t : (TAGS[k] || [''])[0]) + '</b><p>' + esc(ty ? nt || ty.how : MEAN.get(k) || '') + '</p>' + (b.dataset.tw ? '<small>' + b.dataset.tw.split('\n').map(esc).join('<br>') + '</small>' : '') ; tmPos(e, b);
  }
  function tmHide() { tmPin = null; const e = document.getElementById('lg-tm'); if (e) e.hidden = true; }
  const tmOf = (e) => e.target.closest && e.target.closest('#tab-arena [data-tm]');
  /* 니케 초상화에 커서를 대면(휴대폰은 길게 누르면) 니케 설명. 버스트 비교 그림(.lg-fc)은 때를 보여 주는 말풍선이 따로 있어 뺌 */
  const nkAt = (e) => { const b = e.target.closest && e.target.closest('#tab-arena [data-nk]'); return b && !b.closest('.lg-fc') ? b : null; };
  let nkT = 0, nkL = 0, nkXY = null; /* 길게 누르기: 타이머, 떴는지, 누른 자리 */
  document.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse' || tmPin || e.buttons) return; const b = tmOf(e), p = !b && nkAt(e); if (b) tmShow(b); else if (p) nkShow(p); else tmHide(); }, { passive: true });
  document.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || tmPin || e.buttons) return; const m = document.getElementById('lg-tm'); if (m && !m.hidden) return; const b = tmOf(e), p = !b && nkAt(e); if (b) tmShow(b); else if (p) nkShow(p); }, { passive: true }); /* 화면을 굴려서 닫힌 뒤 같은 자리에서 커서를 움직이면 다시 보임 */
  document.addEventListener('pointerdown', (e) => { clearTimeout(nkT); nkL = 0; const p = e.pointerType !== 'mouse' && nkAt(e); if (!p) return; nkXY = [e.clientX, e.clientY]; nkT = setTimeout(() => { if (DG.on) return; nkL = 1; nkShow(p); }, 420); }, { passive: true });
  document.addEventListener('pointermove', (e) => { if (nkT && nkXY && Math.hypot(e.clientX - nkXY[0], e.clientY - nkXY[1]) > 10) { clearTimeout(nkT); nkT = 0; } }, { passive: true });
  ['pointerup', 'pointercancel'].forEach((k) => document.addEventListener(k, () => { clearTimeout(nkT); nkT = 0; }, { passive: true }));
  document.addEventListener('contextmenu', (e) => { if (nkL && nkAt(e)) e.preventDefault(); });
  document.addEventListener('click', (e) => { if (!nkL) return; nkL = 0; if (nkAt(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); /* 길게 누른 뒤 손을 떼도 카드가 눌리지 않게 */
  document.addEventListener('click', (e) => { const b = tmOf(e); if (!b) { if (!e.target.closest || !e.target.closest('#lg-tm')) tmHide(); return; } e.stopPropagation(); if (tmPin === b) tmHide(); else tmShow(b, 1); }, true); /* 줄이 펼쳐지지 않게 먼저 받음 */
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (tmPin) tmHide(); return; } const b = (e.key === 'Enter' || e.key === ' ') && tmOf(e); if (b) { e.preventDefault(); e.stopPropagation(); if (tmPin === b) tmHide(); else tmShow(b, 1); } }, true);
  window.addEventListener('scroll', () => tmHide(), { passive: true, capture: true }); window.addEventListener('resize', () => tmHide());
  const tgChip = (x, sm) => { const [t, k, d] = TAGS[x[0]]; return '<span class="lg-tg k' + k + '"' + tmA(x[0], sm ? x.slice(1) : []) + '>' + IC(d) + t + '</span>'; };
  /* 짧게 = 태그만, 길게 = 태그마다 설명 */
  const ntA = (t) => (t ? ' data-nt="' + esc(t) + '"' : ''); /* 한줄평은 화면에 바로 보이지 않고, 덱 유형 태그를 눌렀을 때만 나옴. 세부 특성 태그에는 넣지 않음(2026-12-30 사용자 결정). 유형이 없는 덱은 펼쳤을 때, 니케는 초상화에 커서를 댔을 때 보임 */
  const tgHtml = (id, long) => { const L = tgOf(id); return !L.length ? (long ? '<span class="lg-tgl"><small>특별한 PvP 스킬 없음</small></span>' : '') : long ? '<span class="lg-tgl">' + L.map((x) => '<span>' + tgChip(x) + '<small>' + x.slice(1).map(esc).join('<br>') + '</small></span>').join('') + '</span>' : '<span class="lg-tgs">' + L.map((x) => tgChip(x, 1)).join('') + '</span>'; };
  /* 덱의 핵심 태그(최대 4개): 버스트를 쓰는 니케의 특수 효과 → 늘 켜지는 특수 효과 → 나머지. 버스트를 쓰지 않는 니케의 버스트 효과와 자기 자신만 지키는 효과는 뺌.
     체력 태그(체력 증가·회복)는 다른 태그가 2개도 안 될 때만. 단, 버스트로 아군 전체를 크게 회복(준 대미지 50% 또는 최대 체력 40% 이상, 애헬름 등)하면 특수 효과로 봄. 2RL = 2RL 안에(딱 맞춰 차는 덱 포함) 버스트가 켜지는 덱 */
  const DTG = ['stun', 'slash', 'taunt', 'snipe', 'purge', 'wind', 'elec', 'inv', 'bigheal', 'undy', 'rev', 'decoy', 'noheal', 'bait', 'zombie', 'gauge', 'share', 'dr', 'shield', 'clean', 'dps', 'hp', 'heal'], DSP = DTG.indexOf('gauge'), SELF = new Set(['inv', 'undy', 'rev', 'hp', 'dr', 'shield', 'heal', 'clean', 'elec', 'wind']);
  const bigHeal = (d) => { const m = /^버스트: 아군 전체 (준 대미지의|최대 체력) ([\d.]+)% 회복(?: ×(\d+)번)?/.exec(d); return !!m && m[2] * (m[3] || 1) >= (m[1] === '최대 체력' ? 40 : 50); };
  /* 효과가 걸리는 때(작을수록 먼저): 전투 시작·늘 켜짐 0 → 게이지 5 → 쏘거나 맞는 동안 15 → 1·2·3버스트 20·30·40 → 풀버스트 50 → 체력이 줄거나 쓰러졌을 때 60. b = 그 니케가 쓰는 버스트 */
  const tgWhen = (d, b) => { const m = /^버스트 (\d)단계/.exec(d); return m ? 9 + 10 * m[1] : /^버스트(?: 사용 때)?:/.test(d) ? 10 + 10 * b : /^풀버스트 시작/.test(d) ? 50 : /^(체력 \d|아군이|중첩|\d+번 맞으면)/.test(d) ? 60 : /^[^:]*(풀차지|마다|맞을 때|회복받을 때|마지막 탄|상태일 때)[^:]*:/.test(d) && !/^전투 시작/.test(d) ? 15 : 0; };
  function dkTags(o) {
    const S = deckStats(), M = S.dtg || (S.dtg = new Map()), key = o.deck.join(); if (M.has(key)) return M.get(key);
    const f = popular(2).find((c) => c.k !== o.k), r = burstTime(o.deck, f && f.deck, false), C = new Map(r ? r.cast.map((c) => [canon(c.id), c.b]) : []), T = {};
    const put = (k, id, D, b) => { if (!D.length) return; const x = T[k] = T[k] || { b: 0, W: [] }; if (b) x.b = 1; x.W.push([id, D, Math.min(...D.map((d) => tgWhen(d, +C.get(canon(id)) || (E.get(id) || {}).b || 3)))]); }, own = (d) => /^버스트(?: 사용 때)?:/.test(d);
    o.deck.forEach((id) => tgOf(id).forEach((x) => { const D = x.slice(1).filter((d) => !(SELF.has(x[0]) && d.indexOf('자신') >= 0) && (!C.size || C.has(canon(id)) || !own(d))), H = x[0] === 'heal' && C.has(canon(id)) ? D.filter(bigHeal) : []; put('bigheal', id, H, 1); put(x[0], id, D.filter((d) => H.indexOf(d) < 0), C.has(canon(id)) && D.some(own)); }));
    if (T.dps && !(T.dps.W = T.dps.W.filter(([id]) => C.has(canon(id))).map(([id, D]) => [id, D, 40])).length) delete T.dps; /* 극딜은 버스트를 쓰는 니케만 */
    if (T.zombie) { if (T.zombie.W.length < 2) delete T.zombie; else delete T.dr; } /* 좀비는 둘 이상일 때 */
    delete T.bait; if (bait(o.deck) && (typeOf(o.deck) || {}).id !== 'abs' && rkOf(E.get(o.deck[0])) >= 3) T.bait = { b: 0, W: [[o.deck[0], ['먼저 쓰러져 로산나의 버스트 게이지를 채움'], 1]] };
    if (!r || r.rl !== '2RL') delete T.gauge; else if (!T.gauge) T.gauge = { b: 0, W: [] };
    const rk = (k) => { const i = DTG.indexOf(k); return i < DSP ? (T[k].b ? 0 : 100) + i : 200 + i; }, K = Object.keys(T).filter((k) => DTG.indexOf(k) >= 0).sort((a, b) => rk(a) - rk(b)), A = K.filter((k) => k !== 'hp' && k !== 'heal');
    const L = (A.length < 2 ? A.concat(K.filter((k) => A.indexOf(k) < 0 && !(k === 'heal' && T.bigheal))).slice(0, 2) : A.slice(0, 4)).map((k) => { const W = T[k].W.sort((a, b) => a[2] - b[2]); return [k === 'bigheal' ? 'heal' : k === 'gauge' ? 'rl2' : k, W, k === 'gauge' ? 5 : W[0][2]]; }).sort((a, b) => a[2] - b[2]); M.set(key, L); return L; /* 고른 태그는 효과가 걸리는 순서로 보임 */
  }
  const tyChip = (t) => '<span class="lg-tg ty"' + tmA('=' + t.id) + '>' + esc(t.t) + '</span>'; /* 덱 유형 이름: 태그보다 먼저 */
  const dkTgHtml = (o, long) => { const L = dkTags(o), ty = typeOf(o.deck); return !L.length && !ty ? '' : long ? '<span class="lg-tgl"' + ntA(dkNote(o.deck)) + '>' + (ty ? '<span>' + tyChip(ty) + '<small>' + esc(ty.how) + '</small></span>' : '') + L.map(([k, W]) => '<span>' + tgChip([k]) + '<small>' + W.map(([id, D]) => '<b>' + esc(nameOf(id)) + '</b> ' + D.map(esc).join(' / ')).join('<br>') + '</small></span>').join('') + '</span>' : '<span class="lg-tgs"' + ntA(dkNote(o.deck)) + '>' + (ty ? tyChip(ty) : '') + L.map(([k, W]) => tgChip([k, W.map(([id]) => nameOf(id)).join(', ')], 1)).join('') + '</span>'; };
  const dkTg5 = (deck) => (deck.length === 5 ? dkTgHtml({ k: setKey(deck), deck }) : '');
  /* ---------- 한줄평 ----------
     니케 = js/arena-notes.js(직접 씀). 덱 = 가장 든든한 '버티는 방법' 하나 + 3버스트를 쓰는 니케의 '끝내는 방법'. 크게 버티는 방법이 없고 2RL 안에 켜는 덱은 '버스트를 먼저 켜고' */
  const NT = new Map((window.DORO_ARENA_NOTES || '').trim().split('\n').filter(Boolean).map((l) => { const x = l.split('|'), m = /^(\d)(\*?)(.+?)(@.)?(\^?)$/.exec(x[3] || ''); return [canon(x[0][0] === 'c' ? x[0] : 'c' + x[0]), { t: x[1], r: x[2], m: m && { v: +m[1], b: !!m[2], t: m[3], c: m[4] && m[4][1], p: !!m[5] }, f: x[4] }]; }));
  const ntOf = (id) => NT.get(canon(id)) || null, FAST = RLN[2][0];
  const finOf = (id) => { const n = ntOf(id), t = !n ? '' : n.f || (/N/.test(n.r) ? '일섬으로 마무리합니다' : /P/.test(n.r) ? '저격으로 마무리합니다' : /D/.test(n.r) ? '꾸준한 공격으로 마무리합니다' : ''); return t ? nameOf(id) + '의 ' + t : n ? '장기전으로 이깁니다' : ''; };
  const ntC = new Map();
  function dkNote(deck) {
    const S = deckStats(), key = deck.join(); if (ntC.S !== S) { ntC.clear(); ntC.S = S; } if (ntC.has(key)) return ntC.get(key); let h = '';
    if (deck.length === 5 && deck.every((x) => E.get(x))) {
      const f = popular(2).find((c) => c.k !== setKey(deck)), r = burstTime(deck, f && f.deck, false), C = r ? r.cast : [], on = new Set(C.map((c) => canon(c.id))), F = C.length ? C[C.length - 1].id : null, N = deck.map((x) => E.get(x));
      const M = deck.map((x, i) => { const n = ntOf(x), m = n && n.m; if (!m || (m.b && !on.has(canon(x))) || (F && canon(x) === canon(F)) || (m.p && i > 1)) return null; const u = /\{3\}/.test(m.t) && F, o = { v: m.v, u, t: nameOf(x) + '의 ' + m.t.replace('{3}', u ? nameOf(u) + jo(nameOf(u), '을', '를') : '아군 한 명을') }; if (m.c && !(m.c === '방' ? N.some((q, j) => j !== i && q.c === 2) : N.some((q, j) => j !== i && q.e === +m.c && q.c === 1))) return null; return o; }).filter(Boolean).sort((a, b) => b.v - a.v)[0];
      let fin = F ? finOf(F) : r ? '버스트 없이 일반 공격으로만 싸웁니다' : ''; if (fin) { if (M && M.u && F && canon(M.u) === canon(F)) fin = fin.replace(nameOf(F) + '의 ', ''); /* 같은 니케 이름을 두 번 적지 않음 */ const q = F && r.full <= FAST; h = (M && (M.v >= 6 || !q) ? M.t + ', ' : q ? '버스트를 먼저 켜고, ' : '') + fin; }
    }
    ntC.set(key, h); return h;
  }
  const ntLine = (t) => (t ? '<q class="lg-1l">' + esc(t) + '</q>' : '');
  /* 자리 안내: 고치면 좋은 자리가 있을 때만 한 줄. foe = 싸울 상대(없으면 상대를 가리지 않는 것만) */
  const SLOT = tipL('slot').map((x) => ({ c: cd(x[0])[0], p: x[1].split(' ').map(Number), foe: x[2] === '*' ? null : cd(x[2]), no: cd(x[3]), t: x[4] }));
  function slotTip(deck, foe) { if (deck.length !== 5) return ''; const d = deck.map(canon), f = (foe || []).map(canon), x = SLOT.find((q) => q.p.indexOf(d.indexOf(q.c) + 1) >= 0 && !q.no.some((c) => d.indexOf(c) >= 0) && (!q.foe || (f.length === 5 && q.foe.every((c) => f.indexOf(c) >= 0)))); return x ? '<p class="lg-slt">' + esc(x.t) + '</p>' : ''; }
  /* 니케 조언: 티어 탭에서 니케를 펼쳤을 때만 */
  const NKT = new Map(tipL('tips').map((x) => [cd(x[0])[0], x.slice(1)]));
  const nkTips = (c) => { const L = NKT.get(c); return L ? '<div class="w"><h4>사용법</h4><ul class="lg-do">' + L.map((t) => '<li class="' + (t[0] === '-' ? 'r' : 'g') + '">' + esc(t.slice(1)) + '</li>').join('') + '</ul></div>' : ''; };
  const dkLine = (d) => { const D = d.filter(Boolean), t = D.length === 5 && D.every((x) => E.get(x)) ? dkTg5(D) : ''; return t ? '<div class="lg-nk">' + t + '</div>' : ''; };
  /* ---------- vs 전투 흐름 예측 ----------
     버스트를 켜는 때(burstTime)와 스킬 태그로 첫 버스트까지를 그려 봄: 누구의 스킬이 언제 걸리고, 그때 상대의 공격·보호와 어떻게 맞물리는지 */
  const vpC = new Map(), vpOwn = (d) => /^버스트(?: 사용 때)?:/.test(d), vpSec = (d, q) => { const m = /(\d+(?:\.\d+)?)초(?!마다)/.exec(d); return m ? +m[1] : q; };
  /* 니케 하나의 스킬: T = 버스트를 쓸 때, W = 그 밖에 보호가 걸려 있는 때, cl = 디버프를 막음 */
  const vpOf = (x) => { let o = vpC.get(x); if (o) return o; const T = new Map(tgOf(x).map(([k, ...L]) => [k, L.filter((d) => vpOwn(d) && !/이하일 때|쓰러졌을 때/.test(d)).map((d) => d.replace(/^[^:]*:\s*/, ''))]).filter((t) => t[1].length)), W = [], cl = tgOf(x).some((t) => t[0] === 'clean' && t.slice(1).some((y) => /자신 디버프 막기/.test(y)));
    tgOf(x).forEach(([k, ...L]) => L.forEach((d) => {
      if (vpOwn(d)) return; const self = /자신/.test(d), at = /^전투 시작/.test(d), w = (y) => W.push(Object.assign({ x, k, a: 0, b: 900 }, y));
      if (k === 'undy') { if (self) w({ self, b: at ? vpSec(d, 9) * 60 : 900 }); else if (/아군 전체/.test(d)) w({ once: 1, a: 60 }); } else if (k === 'inv') { if (self && /^맞을 때/.test(d)) w({ self, b: 240 }); /* 시작하자마자 맞아 3초쯤에 끝남 */ else if (/방어형 아군/.test(d)) w({ cls: 2, a: 60 }); } else if (k === 'share' && at) w({ b: 7200 }); else if (k === 'elec' && at && !self) w({ k: 'dr', el: 4, b: vpSec(d, 5) * 60, v: +(/([\d.]+)% 감소/.exec(d) || [])[1] || 0 });
    })); if (vpC.size > 900) vpC.clear(); vpC.set(x, o = { T, W, cl }); return o; };
  function vsPlan(A, B) { /* → { R 두 덱의 버스트, K 버스트를 쓰는 차례, W 보호가 걸려 있는 때, meet(q) 공격 q를 상대가 버티는 방법 } */
    const D = [A, B], R = [btK(A, B, false), btK(B, A, true)], W = [], K = []; if (!R[0] || !R[1]) return null;
    /* 맞으면 3초 동안 무적·디버프 막기(네온 : 비전 아이, 20초에 한 번). hit1 = 상대 일반 공격에 처음 맞는 프레임(1번은 바로, 2번은 런처의 첫 발). 알 수 없으면 null(3~5번을 아무도 안 노리거나 아군이 시작부터 도발할 때)
       imm = 그 프레임의 기절을 막는지: true·false, 알 수 없으면 null */
    const h1 = new Map(), hit1 = (s, x) => { const c = s + x; if (!h1.has(c)) { const i = D[s].indexOf(x); let f = Infinity; if (!D[s].some((y) => y !== x && tagL(y, 'taunt', /^전투 시작/))) D[1 - s].forEach((y, j) => { const e = shots(((E.get(y) || {}).id || y).replace('treasure', ''), j, s === 0).find((z) => z[2][i]); if (e && e[0] < f) f = e[0]; }); h1.set(c, f <= 300 ? f : null); } return h1.get(c); };
    const imm = (s, x, f) => { if (!vpOf(x).cl) return false; const a = hit1(s, x); return a === null ? null : f >= a && f <= a + 180; };
    const sec = vpSec; R.forEach((r, s) => r.cast.forEach((c) => { let T = vpOf(c.id).T; if (c.b !== 2 && T.has('taunt') && canon(c.id) === 'c5101') { T = new Map(T); T.delete('taunt'); } /* 레드 후드의 도발은 2단계로 켰을 때만 */ K.push({ s, x: c.id, n: c.b, f: c.f, dl: 0, T, k: T.has('slash') ? 'N' : T.has('snipe') ? 'P' : c.b === 3 ? 'D' : '' }); }));
    /* 전체 기절을 맞으면 그동안 버스트를 못 씀(디버프를 막는 니케는 제외). dl = 늦어진 프레임 */
    K.sort((a, b) => a.f - b.f); for (let i = 0; i < K.length; i++) { K.sort((a, b) => a.f - b.f); const q = K[i], d = (q.T.get('stun') || [])[0]; if (!d || !/적 전체/.test(d)) continue; const e = q.f + 10 + sec(d, 1) * 60; let g = 0; K.filter((z) => z.s !== q.s && z.f > q.f + 10).forEach((z) => { if (!g && z.f < e && imm(z.s, z.x, q.f + 10) === false) g = Math.round(e - z.f); if (g) { z.f += g; z.dl += g; z.late = q; } }); }
    D.forEach((X, s) => X.forEach((x) => vpOf(x).W.forEach((w) => { const a = w.k === 'inv' && w.self && w.b === 240 ? hit1(s, x) : null; W.push(Object.assign({ s }, w, a === null ? {} : { a, b: a + 180 })); })));
    K.forEach((q) => q.T.forEach((L, k) => L.forEach((d) => { if (['inv', 'undy', 'share', 'dr', 'wind'].indexOf(k) >= 0) W.push({ s: q.s, x: q.x, k: k === 'wind' ? 'dr' : k, el: k === 'wind' ? 2 : 0, self: /자신/.test(d), one: /1기/.test(d), a: q.f, b: q.f + sec(d, k === 'inv' ? 3 : 10) * 60, v: +(/([\d.]+)% 감소/.exec(d) || [])[1] || 0 }); })));
    const meet = (q) => { const o = 1 - q.s, f = q.f + 20, L = W.filter((w) => w.s === o && w.a <= f && w.b >= f); /* 버스트를 켜고 1/3초쯤 뒤에 맞음 */
      return { all: L.find((w) => w.k === 'inv' && !w.self && !w.cls && !w.one), once: L.find((w) => w.once), self: L.filter((w) => w.self && (w.k === 'inv' || w.k === 'undy')), one: L.find((w) => w.one && w.k === 'undy'), cls: D[o].some((x) => (E.get(x) || {}).c === 2) && L.find((w) => w.cls), soft: L.filter((w) => !w.self && (!w.el || w.el === (E.get(q.x) || {}).e) && (w.k === 'share' || (w.k === 'dr' && w.v >= 15))).sort((a, b) => (a.k !== 'share') - (b.k !== 'share'))[0] }; };
    /* 저격이 노리는 상대: 화력형 2명 · 공격력이 가장 높은 한 명 · 가장 가까운 한 명(저격총은 5번, 나머지는 1번) */
    const main = [0, 1].map((s) => (K.find((z) => z.s === s && z.n === 3) || {}).x), cls = (x) => (E.get(x) || {}).c, tau = (o, f) => K.find((z) => z.s === o && /적 전체/.test((z.T.get('taunt') || [])[0] || '') && z.f <= f && f <= z.f + sec(z.T.get('taunt')[0], 5) * 60);
    const aim = (q) => { const o = 1 - q.s, d = (q.T.get('snipe') || [])[0] || '', at = D[o].filter((x) => cls(x) === 1), t = !/화력형/.test(d) && tau(o, q.f + 20); if (t) return { L: [t.x], t }; return { L: /화력형/.test(d) ? (at.length ? at : D[o].slice(0, 2)) : /높은/.test(d) ? [cls(main[o]) === 1 ? main[o] : at[0] || main[o]] : /지정한/.test(d) ? [main[o]] : [D[o][(E.get(q.x) || {}).w === 'SR' ? 4 : 0]] }; };
    return { D, R, K, W, meet, sec, main, tau, aim, imm };
  }
  /* 자칼과 연결될 후보: 게임은 공격력이 높은 둘을 고르지만 공격력은 알 수 없으므로 화력형 → 지원형 → 방어형 순으로 앞쪽부터 둘 */
  const linkOf = (deck, x) => { const o = (y) => [9, 0, 2, 1][(E.get(y) || {}).c] || 0; return deck.filter((y) => canon(y) !== canon(x)).sort((a, b) => o(a) - o(b)).slice(0, 2); };
  const VSL = tipL('vs').map((x) => ({ all: cd(x[0]), no: cd(x[1]), any: cd(x[2]), fno: cd(x[3]), g: x[4], t: x[5] }));
  const jr = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00, k = c >= 0 && c < 11172 ? c % 28 : 0; return k && k !== 8 ? '으로' : '로'; };
  /* 이런 장면이 나온 판에서 공격한 쪽의 승률(js/arena-cup.js 의 p, 40판 이상) */
  let scC = null; const scOf = (V, q) => { if (!scC) scC = new Map(((window.DORO_ARENA_CUP || {}).p || '').split(' ').map((y) => { const [k, v] = y.split('='); return [k, (v || '').split('.').map(Number)]; })); const y = vsSee(V, q), o = scC.get(q.k + '-' + y.h + (y.b ? '!' : '')); return o && o[0] + o[1] >= 40 ? '<small>이렇게 공격한 쪽의 승률 ' + Math.round(100 * o[0] / (o[0] + o[1])) + '%</small>' : ''; };
  const vfRow = (x, sd) => '<li class="' + (x.s > 1 ? '' : 'ab'[x.s]) + (x.w === 1 ? ' win' : '') + '"><b>' + (x.f === null ? (x.w === 2 ? '변수' : '승부처') : x.m ? '상성' : x.f ? x.f + 'f' : '시작') + '</b><span>' + x.t + (x.r || '') + '</span>' + (x.G.length ? '<span class="g">' + x.G.map(([i, k, hit]) => (hit ? '<i class="to">→</i><span class="hit">' + mini(i) + '</span>' : mini(i)) + (k && TAGS[k] ? '<i class="lg-tg k' + TAGS[k][1] + '"' + tmA(k) + ' aria-label="' + TAGS[k][0] + '">' + IC(TAGS[k][2]) + '</i>' : '')).join('') + '</span>' : '') + '</li>';
  /* 승부를 가를 장면만 셋까지, 나머지는 펼쳐서 */
  const I_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.200v15.600c0 .9 1 1.500 1.800 1L20 13c.7-.5.7-1.500 0-2L8.800 3.200C8 2.700 7 3.300 7 4.200z"/></svg>', I_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5.500" y="4" width="4.500" height="16" rx="1.500"/><rect x="14" y="4" width="4.500" height="16" rx="1.500"/></svg>';
  function flowKey(A, B, nm) {
    const rb = smGet() && A.length === 5 && B.length === 5 ? '<button type="button" class="ghost lg-rpb" data-rpl="' + esc(A.join() + '|' + B.join() + '|' + (nm && /^상대/.test(nm[0]) ? 1 : 0)) + '">' + I_PLAY + '전투 보기</button>' : '';
    const L = vsFlow(A, B, vsCalc(A, B).p * 100, nm); if (!isPro()) { const W = L.filter((x) => x.w === 1); return W.length ? '<div class="w lg-fk">' + (rb ? '<div class="lg-rph"><span></span>' + rb + '</div>' : '') + '<ol class="vf">' + W.map((x) => vfRow(x)).join('') + '</ol></div>' : ''; } if (!L.length) return ''; const K = L.filter((x) => x.i > 3).sort((a, b) => b.i - a.i).slice(0, 3).sort((a, b) => a.f - b.f).concat(L.filter((x) => x.end), L.filter((x) => x.w)), all = L.map((x) => vfRow(x)).join('');
    return '<div class="w lg-fk">' + '<div class="lg-rph">' + (nm ? '<h4>예상 전투 흐름</h4>' : '<h2>예상 전투 흐름</h2>') + rb + '</div>' + (K.length ? '<ol class="vf">' + K.map((x) => vfRow(x)).join('') + '</ol>' : '') + '<details class="lg-dt" data-vsd' + (VSO || !K.length ? ' open' : '') + '><summary>처음부터 모두 보기</summary><ol class="vf">' + all + '</ol></details></div>';
  }
  /* ---------- 전투 재생 ----------
     육성 차이를 바꿔 가며 8판을 싸워 더 많이 나온 결과 가운데 중간쯤인 한 판을 그림(제목 옆 = 8판의 승패). 위 = 상대, 아래 = 나(bot = 아래에 둘 편) */
  const RP = { on: 0, f: 1, sp: 1, raf: 0 }, RPT = { i: 'inv', u: 'undy', s: 'stun', h: 'hide', l: 'share', d: 'decoy' };
  function rpOpen(a) {
    const [x, y, z] = a.split('|'), A = x.split(','), B = y.split(','), o = smGet().odds(A, B, { n: 8, r: (1 + smR) * Math.exp(bdLn(A, B)), u: bdU(A, B) }), W = o ? o.W : [], k = W.filter((x) => x.win === 0).length, V = W.filter((x) => x.win === (k * 2 >= W.length ? 0 : 1)), sc = (x) => x.left[0] - x.left[1], q = V.sort((x, y) => sc(x) - sc(y))[V.length >> 1], r = q && smGet().run(A, B, Object.assign({}, q.P, { rec: 1 })); if (!r || !r.rec.length) return; const bot = +z;
    let m = document.getElementById('ar-rp'); if (!m) {
      m = document.createElement('div'); m.id = 'ar-rp'; m.hidden = true; m.innerHTML = '<div class="ar-box" role="dialog" aria-modal="true" aria-labelledby="ar-rpt"><div class="hd"><h2 id="ar-rpt">전투 보기</h2><small class="rp-n"></small><button class="ghost sm" type="button" data-close>닫기</button></div><div class="rp-st"></div><div class="rp-ct"><button type="button" class="ghost" data-rpp></button><div class="rp-sk"><span></span><input type="range" min="1" step="1" aria-label="전투 시간"></div><button type="button" class="ghost" data-rps aria-label="재생 속도"></button></div></div>'; document.body.appendChild(m);
      m.addEventListener('click', (e) => { const t = e.target; if (t === m || t.closest('[data-close]')) rpShut(); else if (t.closest('[data-rpp]')) { if (!RP.on && RP.f >= RP.r.f) rpSeek(1); rpPlay(!RP.on); } else if (t.closest('[data-rps]')) { RP.sp = { 1: 2, 2: 0.5, 0.5: 1 }[RP.sp]; t.closest('[data-rps]').textContent = RP.sp + '배'; } });
      m.querySelector('input').addEventListener('input', (e) => { rpPlay(false); rpSeek(+e.target.value); });
      document.addEventListener('keydown', (e) => { if (m.hidden) return; if (e.key === 'Escape') { e.stopPropagation(); rpShut(); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); m.querySelector('[data-rpp]').click(); } }); sheetDrag(m, rpShut);
    }
    const tm = (s) => '<div class="rp-tm ' + 'ab'[s === bot ? 0 : 1] + '" data-s="' + s + '">' + [A, B][s].map((id) => '<div class="rp-u">' + pkCard(id) + '<span class="rp-h"><u></u><s></s></span><span class="rp-i"></span><em></em></div>').join('') + '</div>', ga = (s, c) => '<span class="rp-g ' + c + '" data-g="' + s + '"><u></u></span>';
    const st0 = m.querySelector('.rp-st'); st0.innerHTML = tm(1 - bot) + '<div class="rp-md">' + ga(bot, 'a') + '<b></b>' + ga(1 - bot, 'b') + '</div>' + tm(bot) + '<svg class="rp-fx" aria-hidden="true"></svg>';
    m.querySelector('.rp-n').textContent = ((n) => n + '승 ' + (W.length - n) + '패')(bot ? W.length - k : k); RP.r = r; RP.D = [A, B]; RP.m = m; RP.bot = bot; RP.back = document.activeElement; RP.sp = 1; RP.U = [0, 1].map((s) => [...st0.querySelectorAll('.rp-tm[data-s="' + s + '"] .rp-u')].map((e) => ({ e, h: e.querySelector('.rp-h>u'), s: e.querySelector('.rp-h>s'), i: e.querySelector('.rp-i'), m: e.querySelector(':scope>em'), c: '' }))); RP.G = [0, 1].map((s) => st0.querySelector('[data-g="' + s + '"]')); RP.T = [0, 1].map((s) => st0.querySelector('.rp-tm[data-s="' + s + '"]')); RP.b = st0.querySelector('.rp-md b'); RP.x = st0.querySelector('svg.rp-fx');
    const inp = m.querySelector('input'); inp.max = r.f; m.querySelector('.rp-sk>span').innerHTML = r.L.filter((e) => e.k === 'cast').map((e) => '<i class="' + (e.s === bot ? 'a' : 'b') + '" style="left:calc(8px + (100% - 16px)*' + (e.f / r.f).toFixed(4) + ')"></i>').join(''); m.querySelector('[data-rps]').textContent = '1배';
    m.hidden = false; rpSeek(1); m.querySelector('[data-rpp]').focus({ preventScroll: true }); rpPlay(!matchMedia('(prefers-reduced-motion:reduce)').matches);
  }
  function rpShut() { const m = RP.m; if (!m || m.hidden) return; rpPlay(false); m.hidden = true; if (RP.back && RP.back.isConnected) RP.back.focus({ preventScroll: true }); }
  function rpPlay(on) { RP.on = on ? 1 : 0; cancelAnimationFrame(RP.raf); const b = RP.m.querySelector('[data-rpp]'); b.innerHTML = on ? I_PAUSE : I_PLAY; b.setAttribute('aria-label', on ? '멈춤' : '재생'); if (!on) return; let t0 = 0; const go = (t) => { if (!RP.on) return; const d = t0 ? Math.min(100, t - t0) : 0; t0 = t; const f0 = RP.f; RP.f = Math.min(RP.r.f, RP.f + d * 0.06 * RP.sp); rpDraw(f0); if (RP.f >= RP.r.f) { rpPlay(false); return; } RP.raf = requestAnimationFrame(go); }; RP.raf = requestAnimationFrame(go); }
  function rpSeek(f) { RP.f = f; RP.x.innerHTML = ''; rpDraw(null); }
  function rpDraw(f0) {
    const { r, f } = RP, q = r.rec[f >= r.f ? r.rec.length - 1 : Math.max(0, Math.min(r.rec.length - 1, Math.floor((f - 1) / 4)))]; RP.b.textContent = isPro() ? Math.round(f) + 'f' : (f / 60).toFixed(1) + '초'; RP.m.querySelector('input').value = Math.round(f);
    [0, 1].forEach((s) => { const g = q[1][s], e = RP.G[s]; e.classList.toggle('on', g < 0); e.firstChild.style.transform = 'scaleX(' + Math.abs(g).toFixed(3) + ')'; RP.T[s].classList.toggle('w', f >= r.f && r.win === s);
      RP.U[s].forEach((u, i) => { const [h, sh, k] = q[2][s][i], c = r.L.find((y) => y.k === 'cast' && y.s === s && y.f <= f && y.f > f - 42 && y.x === RP.D[s][i]), cl = 'rp-u' + (k === 'x' ? ' x' : '') + (/[iu]/.test(k) ? ' sg' : '') + (/s/.test(k) ? ' st' : '') + (c ? ' cs' : '') + (u.ht && f - u.ht < 14 && f >= u.ht ? ' hit' : ''); u.h.style.transform = 'scaleX(' + Math.min(1, h).toFixed(3) + ')'; u.s.style.transform = 'scaleX(' + sh.toFixed(3) + ')'; if (c) u.m.textContent = ['', 'I', 'II', 'III'][c.n]; if (u.k !== k) { u.k = k; u.i.innerHTML = k === 'x' ? '' : [...k].filter((y) => RPT[y]).slice(0, 3).map((y) => '<i>' + IC(TAGS[RPT[y]][2]) + '</i>').join(''); } if (u.c !== cl) { u.c = cl; u.e.className = cl; } }); });
    if (f0 === null || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const box = RP.x.getBoundingClientRect(), at = (s, i) => { const b = RP.U[s][i].e.firstChild.getBoundingClientRect(); return [b.left + b.width / 2 - box.left, b.top + b.height / 2 - box.top]; }; let P = null; const H = r.hit.filter((h) => h[0] > f0 && h[0] <= f); H.slice(0, 14).forEach(([, s, i, j, g]) => { P = P || [0, 1].map((e) => [0, 1, 2, 3, 4].map((n) => at(e, n))); const a = P[s][i], b = P[1 - s][j], l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]); l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]); l.style.setProperty('--c', s === RP.bot ? '#4c9dff' : '#ff6b6b'); if (g) { l.setAttribute('class', 'g'); RP.U[1 - s][j].ht = f; } l.addEventListener('animationend', () => l.remove()); RP.x.appendChild(l); });
  }
  /* 승부를 가르는 스킬 변수. v = 앞세우는 정도(기록에서 그 상황일 때와 아닐 때의 승률 차이를 따름, 2026-12-30). 스킬 조건은 원문으로 확인 */
  const SKN = { sno: 'c5161', sod: 'c5051', ros: 'c5045', emi: 'c5109', tex: 'c5148', cin: 'c5124' }, hasC = (d, c) => d.find((x) => canon(x) === c), tagL = (x, k, re) => tgOf(x).some((t) => t[0] === k && t.slice(1).some((d) => re.test(d))), hvy = (q) => +(/([\d.]+)%/.exec((q.T.get('slash') || [])[0] || '') || [])[1] >= 1300;
  /* 스킬끼리 맞물리는 것(문장에만 씀. 확률 계산의 전투 흐름은 vsPlan 그대로).
     · 자칼과 연결된 셋은 대미지를 똑같이 나눠 맞음 → 블랑의 불굴은 연결된 니케 중 최대 체력이 가장 낮은 쪽이 받음(엉뚱한 곳으로 안 감, 2026-12-31 사용자 확인). 최대 체력은 화력형 < 지원형 < 방어형
     · 로산나가 상대면 시작 1.6초에 연결이 끊김 · 은신한 니케는 저격 대상에서 빠짐(스노우 화이트 : 헤비암즈가 벗김) */
  /* 한 니케의 공격 간격: c = 한 번 공격하는 데 걸리는 프레임(두 발씩 끊어 쏘면 묶어서 한 번. 홍련 : 신살 42f = 0.7초), g = 가장 긴 빈틈 */
  const pcC = new Map(), paceOf = (x) => { let o = pcC.get(x); if (o) return o; const L = shots(((E.get(x) || {}).id || x).replace('treasure', ''), 4, true).map((e) => e[0]), G = L.slice(1).map((f, i) => f - L[i]).slice(-24); let c = 0, g = 0; for (let p = 1; p < 13 && p * 2 <= G.length && !c; p++) { const T = G.slice(-p); if (T.every((v, i) => v === G[G.length - 2 * p + i])) { c = T.reduce((a, b) => a + b, 0); g = Math.max(...T); } } if (!c) { c = g = G.length ? Math.max(...G) : 60; } pcC.set(x, o = { c, g }); return o; };
  function skT(V) {
    if (V.T) return V.T; const { D, K, W, meet } = V, cl = (x) => (E.get(x) || {}).c, HP = { 1: 0, 3: 1, 2: 2 }, tk = (d, k, re) => d.find((x) => tagL(x, k, re)), ros = D.map((d) => tk(d, 'purge', /발마다/)), has = (L, x) => L.some((y) => canon(y) === canon(x));
    const link = D.map((d, s) => { const j = tk(d, 'share', /^전투 시작/); if (!j) return null; const L = linkOf(d, j); return { j, L, cut: !!ros[1 - s], A: d.filter((x) => cl(x) === 1) }; }), und = [0, 1].map((s) => K.find((z) => z.s === s && /체력 낮은 아군 1기/.test((z.T.get('undy') || [])[0] || '')));
    const to = link.map((k) => { if (!k || k.cut) return null; const L = k.L.concat(k.j), m = Math.min(...L.map((x) => HP[cl(x)])); return L.filter((x) => HP[cl(x)] === m); });
    const hid = (e, x) => tagL(x, 'hide', /./) && !D[1 - e].some((y) => canon(y) === SKN.sno), aim = (q) => { const a = V.aim(q), o = 1 - q.s; if (a.t) return a; const L = a.L.filter((x) => !hid(o, x)); if (L.length) return { L }; const R = D[o].filter((x) => !hid(o, x)), H = R.filter((x) => cl(x) === 1); return { L: (H.length ? H : R).slice(0, 1) }; };
    /* rcv = 블랑의 불굴을 받을 니케(자칼과 연결됐으면 최대 체력이 낮은 쪽, 아니면 3버스트 딜러로 봄) · cand = 받을 수 있는 니케 모두(화력형이 여럿이면 누가 받을지 알 수 없음) · held = 그때 이미 불굴인지
       mu = 두 덱이 모두 블랑: 불굴이 서로 겹쳐 그동안은 아무도 안 쓰러지고, 먼저 끝난 쪽이 불리함. d = 끝나는 차이, L = 늦게 끝나는 쪽, a = 남아서 싸우는 딜러, ok = 그 차이 안에 반드시 한 번은 맞힘
       기록(2026-12-31, 100판): 차이가 공격 간격보다 길면 늦은 쪽이 30승 18패, 짧으면 24승 28패 */
    const rcv = [0, 1].map((s) => (!und[s] ? [] : to[s] || (V.main[s] && canon(V.main[s]) !== canon(und[s].x) ? [V.main[s]] : []))), cand = [0, 1].map((s) => { if (!und[s] || to[s]) return rcv[s]; const A = D[s].filter((x) => cl(x) === 1 && !vpOf(x).W.some((w) => w.self && w.k === 'undy')); return A.length ? A : rcv[s]; }), held = (s, x, f) => !!und[s] && has(rcv[s], x) && und[s].f <= f && f <= und[s].f + 600;
    const mu = (() => { if (!und[0] || !und[1] || !rcv[0].length || !rcv[1].length) return null; const d = Math.abs(und[0].f - und[1].f), L = und[0].f >= und[1].f ? 0 : 1, a = [0, 1].map((s) => (has(rcv[s], V.main[s] || '') ? V.main[s] : rcv[s][0])), n = cand.map((c) => c.length === 1), p = cand[L].map(paceOf).sort((x, y) => x.g - y.g)[0]; return { d, L, a, n, p, ok: d >= p.g }; })(); /* n = 그 쪽의 딜러를 확실히 아는지 */
    const mt = (q) => { const m = meet(q), o = 1 - q.s, k = link[o], P = q.k === 'P' ? aim(q).L : null, f = q.f + 20, r = Object.assign({}, m), nol = k && ((k.cut && f > 100) || (P && !P.some((x) => has(k.L.concat(k.j), x))));
      if (nol && r.soft && r.soft.k === 'share' && canon(r.soft.x) === canon(k.j)) r.soft = W.filter((w) => w.s === o && w.a <= f && w.b >= f && !w.self && (!w.el || w.el === (E.get(q.x) || {}).e) && canon(w.x) !== canon(k.j) && (w.k === 'share' || (w.k === 'dr' && w.v >= 15)))[0];
      if (r.one && P && !P.some((x) => has(rcv[o], x))) r.one = undefined; if (r.cls && P && !P.some((x) => cl(x) === 2)) r.cls = undefined; if (P) r.self = m.self.filter((w) => has(P, w.x)); return r; };
    return (V.T = { link, to, und, ros, aim, meet: mt, hid, rcv, cand, held, mu });
  }
  function skC(V, s, add, { of, nm, nj, at }) {
    const { D, K, W, sec, main, imm } = V, o = 1 - s, me = D[s], fo = D[o], M = main[s], F = main[o], cl = (x) => (E.get(x) || {}).c, el = (x) => (E.get(x) || {}).e, wp = (d, w) => d.filter((x) => (E.get(x) || {}).w === w), three = (e) => of(e).find((z) => z.n === 3), PR = ['inv', 'undy', 'share', 'dr'], pk = (z) => PR.find((k) => z.T.has(k)), jn = (e, L) => L.slice(0, 2).map((x) => nm(e, x)).join('·'), last = (L) => nm4(L.slice(0, 2)[Math.min(1, L.length - 1)]);
    /* 무작위 기절(소다): 버스트를 켜기 직전인 니케가 맞아야 뜻이 있음. 블랑이 그 시간에 걸리면 승률 65% → 46% */
    const rnd = (e, fn) => of(e).forEach((q) => { const m = /무작위 적 (\d)기/.exec((q.T.get('stun') || [])[0] || ''); if (!m) return; const L = of(1 - e).filter((z) => z.f > q.f + 10 && z.f < q.f + 10 + sec(q.T.get('stun')[0], 1) * 60 && imm(z.s, z.x, q.f + 10) === false), z = L.find((y) => pk(y) && !y.k) || L.find((y) => y.k === 'N' || y.k === 'P') || L[0]; if (!z) return; const tx = D[1 - e].find((x) => canon(x) !== canon(z.x) && tagL(x, 'taunt', /^(풀차지|마지막 탄)/)), c = canon(z.x), k = pk(z); if (altB(V, z) && !k) return; fn(q, z, tx, Math.round(+m[1] * 20), k ? TAGS[k][0] : '버스트', c === 'c5008' || c === 'c5111' ? 9.4 : c === 'c5043' ? 5.9 : k ? 8 : 6.8); });
    rnd(s, (q, z, tx, pr, w, v) => add('rnd', v, nm(s, q.x) + '의 기절이 ' + (tx ? nm(o, tx) + '의 도발에 끌려가지 않고 ' : '') + nm(o, z.x) + '에게 걸려 ' + w + jo(w, '이', '가') + (altB(V, z) ? ' 나오지 않으면' : ' 늦어지면'), q.x, z.x, tx ? '' : '무작위 2명이라 걸릴 확률은 ' + pr + '%입니다'));
    rnd(o, (q, z, tx, pr, w, v) => add('rnd', v, nm(o, q.x) + '의 기절이 ' + nj(s, z.x, '을', '를') + ' 비켜 가 ' + w + jo(w, '이', '가') + ' 제때 나오면', z.x, q.x, tx ? '' : '무작위 2명이라 비켜 갈 확률은 ' + (100 - pr) + '%입니다'));
    /* 체력이 가장 낮은 한 명에게 가는 불굴(블랑). 5번이 화력형이고 상대 저격총이 둘 이상이면 승률 63% → 48% */
    const und = (e) => of(e).find((z) => /체력 낮은 아군 1기/.test((z.T.get('undy') || [])[0] || '')), b1 = und(s), b2 = und(o), wk = (d, x, bl, m) => x && cl(x) !== 2 && canon(x) !== canon(bl) && canon(x) !== canon(m);
    const TT = skT(V), k1 = TT.to[s], k2 = TT.to[o], hasX = (L, x) => L.some((y) => canon(y) === canon(x)), hitS = of(s).filter((q) => (q.k === 'N' || q.k === 'P') && !/적 전체/.test((q.T.get('stun') || [])[0] || ''));
    if (b1 && k1 && M && canon(b1.x) !== canon(M)) { const A = TT.link[s].A, Y = k1.filter((x) => canon(x) !== canon(M)); if (A.length > 2 && hasX(A, M)) add('undy', 7.6, nm(s, M) + '의 공격력이 아군 2위 안이라 ' + nj(s, TT.link[s].j, '과', '와') + ' 연결되고 ' + nm(s, b1.x) + '의 불굴까지 받으면', b1.x, M); else if (hasX(k1, M) && Y.length) add('undy', 7.6, '대미지를 나누는 ' + jn(s, k1) + ' 중 ' + nm(s, M) + '의 최대 체력이 더 낮아 ' + nm(s, b1.x) + '의 불굴을 받으면', b1.x, M); }
    /* 두 덱이 모두 블랑: 불굴이 끝나는 때가 승부처 */
    { const m = TT.mu; if (m) { const e = m.L === s, A = m.n[s] ? m.a[s] : b1.x, B = m.n[o] ? m.a[o] : b2.x /* 문장에 이름이 나온 니케만 초상화로 */, S = m.a[m.L], own = (q, w) => (q === s ? '{me} ' : '{fo} ') + w, dl = (q) => own(q, m.n[q] ? nm(q, m.a[q]) : '딜러'), dj = (q, a, b) => own(q, m.n[q] ? nj(q, m.a[q], a, b) : '딜러' + b), late = own(m.L, nm(m.L, (e ? b1 : b2).x)) + '의 불굴이 ' + m.d + 'f 늦게 끝나 ', ev = !m.n[m.L] ? '' : m.p.c <= 15 ? nj(m.L, S, '은', '는') + ' 쉬지 않고 공격합니다' : nj(m.L, S, '은', '는') + ' 약 ' + (m.p.c / 60).toFixed(1) + '초에 한 번 공격합니다';
      if (m.ok) add('mu', 9.3, e ? '{fo} ' + nm(o, b2.x) + '의 불굴이 ' + m.d + 'f 먼저 끝날 때 ' + dj(s, '이', '가') + ' ' + dj(o, '을', '를') + ' 쓰러뜨리면' : '{me} ' + nm(s, b1.x) + '의 불굴이 먼저 끝나도 ' + dj(s, '이', '가') + ' ' + m.d + 'f를 버텨 내면', A, B, ev);
      else add('mu', 9.3, '두 덱의 불굴이 끝난 직후 ' + dl(s) + '의 공격이 먼저 맞으면', A, B, m.d ? late + '조금 유리하' + (ev ? '지만, ' + ev : '지만 그 사이에 맞히기는 어렵습니다') : '불굴이 동시에 끝납니다'); } }
    if (b2 && k2 && F && k2.length === 1 && !TT.mu) add('undy', 6.6, nm(o, b2.x) + '의 불굴을 받은 ' + nm(o, k2[0]) + '의 공격을 10초 동안 버티면', M || me[0], b2.x);
    if (b2 && k2 && F && k2.length > 1) add('undy', 6.7, nm(o, b2.x) + '의 불굴은 ' + jn(o, k2) + ' 중 최대 체력이 낮은 한 명만 받으므로, 남은 한 명을 먼저 쓰러뜨리면', M || me[0], b2.x);
    /* 블랑의 불굴이 켜지기 전에 큰 공격이 들어가면 48%, 늦으면 29%(자칼이 있으면 56% 대 42%) */
    if (b2) hitS.forEach((q) => { const g = b2.f - q.f - 20, P = q.k === 'P' ? TT.aim(q).L : null; if (g < -40 || TT.meet(q).all) return; add('undyf', (g > 0 ? 10.2 : 8.6) - (k2 ? 0.8 : 0), nm(o, b2.x) + '의 불굴이 켜지기 전에 ' + at(q) + '으로 ' + (P ? jn(o, P) + jo(last(P), '을', '를') + ' ' : '여럿을 ') + '쓰러뜨리면', q.x, b2.x, '예상으로는 ' + (Math.max(1, Math.round(Math.abs(g) / 6)) / 10).toFixed(1) + '초 ' + (g > 0 ? '빠릅니다' : '늦습니다')); });
    /* 로산나 덱: 로산나의 저격보다 먼저 전체 공격이 들어가면 68%, 늦으면 51% */
    { const r = of(o).find((z) => TT.ros[o] && z.k && canon(z.x) === canon(TT.ros[o])); if (r) hitS.filter((q) => q.k === 'N').forEach((q) => { const g = r.f - q.f - 20; if (g < -40 || TT.meet(q).all) return; add('ros', g > 0 ? 9.2 : 8.4, at(r) + '이 나오기 전에 ' + at(q) + '으로 여럿을 쓰러뜨리면', q.x, r.x, '예상으로는 ' + (Math.max(1, Math.round(Math.abs(g) / 6)) / 10).toFixed(1) + '초 ' + (g > 0 ? '빠릅니다' : '늦습니다')); }); }
    /* 체력 증가·회복 버스트가 상대의 첫 큰 공격보다 먼저: 노이즈 46% 대 24%, 플로라 67% 대 25%, 마스트 44% 대 28% */
    { const e = of(o).filter((z) => z.k).sort((a, b) => a.f - b.f)[0]; if (e) of(s).forEach((q) => { if (q.k || q.f > e.f + 200) return; const h = (q.T.get('hp') || []).find((d) => /아군 (전체|2기)/.test(d) && +(/([\d.]+)% 증가/.exec(d) || [])[1] >= 30), l = !h && (q.T.get('heal') || []).find((d) => /아군 전체 최대 체력/.test(d) && +(/([\d.]+)% 회복/.exec(d) || [])[1] >= 10); if (!h && !l) return; const g = e.f + 20 - q.f; add('buff', g > 0 ? 5.9 : g > -60 ? 8.3 : 7.2, at(e) + (e.k === 'D' ? '가' : '이') + ' 나오기 전에 ' + nm(s, q.x) + '의 버스트로 ' + (h ? '최대 체력을 늘리면' : '체력을 채워 두면'), q.x, e.x); }); }
    /* 쓰러져야 값을 하는 스킬: 라푼젤의 부활, 로산나의 게이지 */
    { const e = of(o).filter((z) => z.k).sort((a, b) => a.f - b.f)[0]; if (e && M) of(s).forEach((q) => { if (q.f > e.f + 20 && tagL(q.x, 'rev', /공격력 높은 아군 1기/) && canon(q.x) !== canon(M)) add('rev', 7.4, at(e) + (e.k === 'D' ? '에' : '에') + ' 쓰러진 ' + nj(s, M, '을', '를') + ' ' + nm(s, q.x) + '의 버스트로 되살리면', q.x, e.x); }); const bt = me.find((x) => tagL(x, 'bait', /로산나/)); if (bt && TT.ros[s]) add('bait', 6.3, nj(s, bt, '이', '가') + ' 먼저 쓰러져 ' + nm(s, TT.ros[s]) + '의 버스트가 빨리 켜지면', TT.ros[s], bt); }
    if (b1 && !k1 && M && canon(b1.x) !== canon(M)) { const sr = wp(fo, 'SR'); if (sr.length && wk(me, me[4], b1.x, M)) add('undy', sr.length > 1 ? 9 : 8.1, '5번 ' + nj(s, me[4], '이', '가') + ' 상대 저격총에 먼저 깎이지 않아 ' + nm(s, b1.x) + '의 불굴이 ' + nm(s, M) + '에게 들어가면', b1.x, M); else add('undy', 6.4, nm(s, b1.x) + '의 버스트 때 ' + nm(s, M) + '의 체력이 가장 낮아 불굴을 받으면', b1.x, M); }
    if (b2 && !k2 && F && canon(b2.x) !== canon(F)) { const sr = wp(me, 'SR'), y = fo.slice(0, 2).find((x) => wk(fo, x, b2.x, F) && !vpOf(x).W.some((w) => w.self && w.k === 'undy')); if (sr.length && wk(fo, fo[4], b2.x, F)) add('undy', 8.7, '저격총을 쓰는 ' + jn(s, sr) + jo(last(sr), '이', '가') + ' 5번 ' + nj(o, fo[4], '을', '를') + ' 먼저 깎아 ' + nm(o, b2.x) + '의 불굴이 ' + nm(o, F) + ' 대신 엉뚱한 곳에 들어가면', sr[0], b2.x); else if (y) add('undy', 7.7, '앞줄의 ' + nj(o, y, '을', '를') + ' 먼저 깎아 ' + nm(o, b2.x) + '의 불굴이 ' + nm(o, F) + ' 대신 엉뚱한 곳에 들어가면', M || me[0], b2.x); else add('undy', 6.6, nm(o, b2.x) + '의 불굴을 받은 ' + nm(o, F) + '의 공격을 10초 동안 버티면', M || me[0], b2.x); }
    /* 체력 절반에서 켜지는 방어형 무적(비스킷). 풍플라스가 260f 전에 터지면 70%, 300f를 넘기면 31% */
    const bis = (d) => d.find((x) => tagL(x, 'inv', /^체력 50% 이하: 방어형/)), bo = bis(fo), bm = bis(me), df = fo.filter((x) => cl(x) === 2), dm = me.filter((x) => cl(x) === 2), hs = of(s).find((q) => q.k === 'N' && hvy(q)), ho = of(o).find((q) => q.k === 'N' && hvy(q)), cov = (e, q) => W.some((w) => w.s === e && w.k === 'inv' && !w.self && !w.cls && !w.one && w.a <= q.f + 20 && w.b >= q.f + 20);
    if (bo && df.length && !(hs && cov(o, hs))) { if (hs) add('bis', hs.f < 260 ? 9.6 : hs.f < 300 ? 9.2 : 8, nm(o, bo) + '의 무적이 켜지기 전에 ' + at(hs) + '으로 ' + jn(o, df) + jo(last(df), '을', '를') + ' 한 번에 쓰러뜨리면', hs.x, bo); else if (M) { const w = F && cl(F) === 1, t3 = three(s); if (!w || !TT.held(o, F, t3 ? t3.f + 20 : 300)) add('bis', 8, w ? nj(o, bo, '이', '가') + ' 지키지 못하는 화력형 ' + nj(o, F, '을', '를') + ' 먼저 쓰러뜨리면' : nj(o, bo, '을', '를') + ' 먼저 쓰러뜨려 방어형의 무적을 막으면', M, bo); } }
    if (bm && dm.length && ho) add('bis', 8.4, at(ho) + '이 나오기 전에 체력이 절반 아래로 깎여 ' + nm(s, bm) + '의 무적이 먼저 켜지면', bm, ho.x);
    /* 버프 5개 해제(로산나): 시작할 때 걸린 자칼의 연결이 지워짐 */
    const pur = (d) => d.find((x) => tagL(x, 'purge', /발마다/)), ro = pur(me), rf = pur(fo), jk = (d) => d.find((x) => tagL(x, 'share', /^전투 시작/)), jo2 = jk(fo), jm = jk(me);
    if (ro && jo2) { const L0 = linkOf(fo, jo2), L1 = L0.filter((x) => cl(x) === 1), L = L1.length ? L1 : L0; if (L.length) add('purge', 9.1, nj(s, ro, '이', '가') + ' ' + jn(o, L) + '의 버프 5개를 지울 때 ' + nm(o, jo2) + '의 연결까지 끊으면', ro, jo2); }
    if (rf && jm && M) add('purge', 7.9, nj(o, rf, '이', '가') + ' ' + nm(s, jm) + '의 연결을 끊어도 ' + nj(s, M, '이', '가') + ' 3버스트까지 살아남으면', M, rf);
    /* 도발이 저격을 대신 받음: 헬름의 저격이 끌려간 덱은 31%, 도발이 없으면 61% */
    of(o).filter((q) => q.k === 'P').forEach((q) => { const a = V.aim(q); if (a.t) add('taunt', 8.3, nm(s, a.t.x) + '의 도발로 ' + at(q) + '을 대신 맞아 ' + (M && canon(M) !== canon(a.t.x) ? nj(s, M, '을', '를') + ' 지켜 내면' : '버텨 내면'), a.t.x, q.x); });
    /* 살아서 버스트를 켜야 나오는 분담(베이): 상대 3버스트 전 56%, 뒤 37% */
    const bay = (e) => of(e).find((z) => canon(z.x) === 'c5111'), ba = bay(s), bb = bay(o), f3 = three(o); if (ba && f3) add('bay', ba.f < f3.f ? 8.2 : 6.9, nm(o, f3.x) + '의 3버스트가 나오기 전에 ' + nj(s, ba.x, '이', '가') + ' 살아서 버스트를 켜면', ba.x, f3.x); if (bb && M && fo.indexOf(bb.x) < 2) add('bay', 6.4, '앞줄의 ' + nj(o, bb.x, '이', '가') + ' 버스트를 켜기 전에 쓰러뜨리면', M, bb.x);
    /* 한 코드의 대미지만 막는 스킬: 사쿠라 상대 풍압 48% → 32%, 레이블의 5초 안에 터진 전격 47% → 30% */
    const wd = of(o).find((z) => z.T.has('wind')), T3 = three(s); if (T3 && wd && el(T3.x) === 2 && wd.f < T3.f + 20) { const y = me.find((x) => cl(x) === 1 && el(x) !== 2); add('code', 8.7, y ? nj(o, wd.x, '이', '가') + ' 줄이지 못하는 ' + nm(s, y) + '의 공격으로 마무리하면' : nj(o, wd.x, '이', '가') + ' 버스트를 켜기 전에 쓰러뜨리면', y || T3.x, wd.x); }
    const lb = fo.find((x) => tagL(x, 'elec', /^전투 시작/)); if (T3 && lb && el(T3.x) === 4 && T3.f < 300) add('code', 8.9, nm(o, lb) + '의 전격 방어 5초가 끝난 뒤에 ' + nm(s, T3.x) + '의 대미지가 들어가면', T3.x, lb);
    /* 차지가 길어 늦게 터지는 에밀리아: 노아가 있으면 60% → 34% */
    const iv = W.find((w) => w.s === o && w.k === 'inv' && !w.self && !w.cls && !w.one); if (T3 && iv && canon(T3.x) === SKN.emi) add('late', 8.4, nm(o, iv.x) + '의 무적이 끝난 뒤에 ' + nm(s, T3.x) + '의 버스트 공격이 맞으면', T3.x, iv.x);
    /* 버스트 없이 방어 무시 네 발로 앞줄을 무너뜨리는 덱 */
    const tx = (e) => { const x = hasC(D[e], SKN.tex), z = three(e), y = three(1 - e); return x && y && (!z || z.f > y.f + 60) ? x : null; }, ta = tx(s), tb = tx(o); if (ta && F) add('tex', 7.6, nj(o, F, '이', '가') + ' 3버스트를 켜기 전에 ' + nm(s, ta) + '의 방어 무시 공격으로 앞줄을 무너뜨리면', ta, F); if (tb && M) add('tex', 7.2, nm(o, tb) + '의 공격에 앞줄이 무너지기 전에 ' + nj(s, M, '이', '가') + ' 3버스트를 켜면', M, tb);
    /* 50발 기절(리틀 머메이드): 앞줄 첫 번째 니케가 아직 버스트를 켜지 않았을 때 */
    const si = me.find((x) => tagL(x, 'stun', /^50발마다/)), p1 = si && of(o).find((z) => z.x === fo[0] && z.n > 1 && z.f > 196); if (p1) add('hit', 5.6, nm(s, si) + '의 50발 기절이 1번 ' + nm(o, p1.x) + '의 버스트보다 먼저 걸리면', si, p1.x);
    /* 조건이 있는 버스트 */
    of(s).forEach((q) => { if (tagL(q.x, 'stun', /이하일 때/)) add('rap', 6.2, nm(s, q.x) + '의 체력이 30% 아래일 때 버스트가 켜져 상대 전체가 기절하면', q.x, F || fo[0]); if (tagL(q.x, 'rev', /쓰러졌을 때/)) add('rap', 6, '아군 3명이 쓰러진 뒤 ' + nm(s, q.x) + '의 버스트로 모두 되살리면', q.x, F || fo[0]); });
    /* 처음 맞을 때 켜지는 무적(네온) */
    const ne = (e) => D[e].find((x) => vpOf(x).W.some((w) => w.self && w.k === 'inv' && w.a === 0 && w.b < 900)), no = ne(o), nn = ne(s), q1 = of(s).find((q) => q.k === 'N'), q2 = of(o).find((q) => q.k === 'N'); if (no && q1 && F && canon(no) === canon(F)) add('neo', 6.2, nj(o, no, '이', '가') + ' 처음 맞을 때 켜지는 3초 무적이 끝난 뒤에 ' + at(q1) + '을 맞히면', q1.x, no); if (nn && q2) add('neo', 6.1, at(q2) + '이 나올 때 ' + nm(s, nn) + '의 3초 무적이 켜져 있으면', nn, q2.x);
    /* 5번 디코이(신데렐라)가 저격총을 받아 냄: 38%, 5번이 아니면 61% */
    if (canon(fo[4]) === SKN.cin && wp(me, 'SR').length > 1) add('dec', 7.4, '저격총으로 5번 ' + nm(o, fo[4]) + '의 디코이를 빨리 부수면', wp(me, 'SR')[0], fo[4]);
  }
  /* 이기려면 성공해야 하는 것(s = 이기려는 편)의 후보. k = 종류, ok = 예상으로는 되는지(null = 시간으로는 알 수 없음), g = 남거나 모자란 프레임, t = 조건 문장(…하면) */
  function winC(V, s) {
    const { K, W, imm } = V, TT = skT(V), meet = TT.meet, o = 1 - s, L = [], nm = (e, x) => '<b class="' + 'ab'[e] + '">' + esc(nm4(x)) + '</b>', nj = (e, x, a, b) => nm(e, x) + jo(nm4(x), a, b), AT = { N: '일섬', P: '저격', D: '3버스트' }, PR = ['inv', 'share', 'dr', 'undy'], at = (z) => nm(z.s, z.x) + '의 ' + AT[z.k];
    const of = (e) => K.filter((z) => z.s === e), n3 = (e) => of(e).find((z) => z.n === 3 && z.k), al = (z) => /적 전체/.test((z.T.get('stun') || [])[0] || ''), hit = (e) => of(e).filter((z) => (z.k === 'N' || z.k === 'P') && !al(z)), me3 = n3(s), fo3 = n3(o), add = (k, ok, g, t, x, y) => L.push({ k, ok, g: Math.round(g), t, x, y }), addV = (k, v, t, x, y, r) => L.push({ k, v, ok: null, g: 0, t, x, y, r }), all = (e) => W.filter((w) => w.s === e && w.k === 'inv' && !w.self && !w.cls && !w.one);
    skC(V, s, addV, { of, nm, nj, at });
    /* 상대의 전체 기절보다 먼저 */
    of(o).filter(al).forEach((q) => { const Z = of(s).filter((z) => imm(z.s, z.x, q.f + 10) === false && (z.late === q || (z.f <= q.f + 10 && q.f - z.f < 70))), z = Z.find((y) => (y.k === 'N' || y.k === 'P') && !al(y)) || Z.find((y) => PR.some((k) => y.T.has(k))) || Z.find((y) => y.n === 3); if (!z) return; const ok = z.f <= q.f + 10, pk = PR.find((k) => z.T.has(k)), a = !al(z) && (z.k === 'N' || z.k === 'P') ? at(z) + '을' : pk && !z.k ? nm(s, z.x) + '의 ' + TAGS[pk][0] + jo(TAGS[pk][0], '을', '를') : nm(s, z.x) + '의 ' + z.n + '버스트를'; add('stun', ok, ok ? q.f + 10 - z.f : z.f - z.dl - q.f - 10, nm(o, q.x) + '의 기절에 걸리기 전에 ' + a + ' 발동하면', z.x, q.x); });
    /* 내 전체 기절이 상대 공격보다 먼저 */
    of(s).filter(al).forEach((q) => { const z = hit(o).find((y) => y.f > q.f - 70) || (fo3 && !al(fo3) ? fo3 : null); if (!z || imm(z.s, z.x, q.f + 10) !== false) return; const ok = z.late === q; if (!ok && z.f > q.f) return; add('mystun', ok, ok ? z.f - z.dl - q.f - 10 : q.f + 10 - z.f, at(z) + (z.k === 'D' ? '가' : '이') + ' 나오기 전에 ' + nm(s, q.x) + '의 기절을 걸면', q.x, z.x); });
    hit(s).forEach((q) => { const f = q.f + 20, m = meet(q), I = all(o)[0], u = fo3 || of(o).find((z) => z.n === 3), hd = u && TT.held(o, u.x, f), dn = q.k === 'N' ? '여럿을 쓰러뜨리면' : '쓰러뜨리면';
      if (I) { const bf = f < I.a || (f <= I.b && f - I.a <= I.b - f); add('inv', f < I.a || f > I.b, f < I.a ? I.a - f : f > I.b ? f - I.b : Math.min(f - I.a, I.b - f), nm(o, I.x) + '의 무적이 ' + (bf ? '걸리기 전에 ' : '끝난 뒤에 ') + at(q) + '을 발동하면', q.x, I.x); if (m.all) return; }
      const g = m.once ? [m.once.x, '불굴을'] : m.soft ? [m.soft.x, m.soft.k === 'share' ? '대미지 분담을' : '피해 감소를'] : m.one ? [m.one.x, '불굴을'] : m.cls && q.k === 'N' ? [m.cls.x, '방어형 보호를'] : m.self.length ? [m.self[0].x, AK[m.self[0].k] + jo(AK[m.self[0].k], '을', '를')] : null;
      const am = q.k === 'P' ? TT.aim(q) : null; if (am && u && canon(am.L[0]) !== canon(u.x) && am.L.every((x) => canon(x) !== canon(u.x))) { if (hd) return; /* 이미 불굴이라 쓰러지지 않음 */ if (am.t) addV('taunt', 8.6, at(q) + '이 ' + nm(o, am.t.x) + '에게 끌려가더라도 나머지 화력으로 ' + nj(o, u.x, '을', '를') + ' 쓰러뜨리면', q.x, am.t.x); else addV('front', 6.5, nj(s, q.x, '이', '가') + ' 3버스트를 쓰는 10초 안에 ' + nj(o, u.x, '을', '를') + ' 쓰러뜨리면', q.x, u.x); return; }
      if (g && /불굴/.test(g[1])) { if (q.k === 'N') add('pierce', null, 0, (g[0] === (m.one || {}).x ? nm(o, g[0]) + '의 불굴을 받지 못한 ' : nj(o, g[0], '을', '를') + ' 뺀 ') + '나머지를 ' + at(q) + '으로 쓰러뜨리면', q.x, g[0]); }
      else if (g) add('pierce', null, 0, nm(o, g[0]) + '의 ' + g[1] + ' 뚫고 ' + at(q) + '으로 ' + (q.k === 'P' && u ? nj(o, u.x, '을', '를') + ' ' : '') + dn, q.x, g[0]);
      else if (u && canon(u.x) !== canon(q.x)) add('kill', q.f + 20 < u.f, Math.abs(u.f - q.f - 20), q.k === 'P' ? at(q) + '으로 ' + nj(o, u.x, '을', '를') + ' 3버스트 전에 쓰러뜨리면' : nm(o, u.x) + '의 3버스트 전에 ' + at(q) + '으로 ' + dn, q.x, u.x); });
    hit(o).concat(fo3 && fo3.k === 'D' && !al(fo3) ? [fo3] : []).forEach((q) => { const f = q.f + 20, m = meet(q), I = all(s)[0], D = q.k === 'D', w = m.all || m.once || m.soft || m.one || (q.k === 'N' && (m.cls || m.self[0]));
      if (w) { const nmw = w.k === 'share' ? '대미지 분담으로' : w.k === 'dr' ? '피해 감소로' : w.k === 'inv' ? '무적으로' : '불굴로'; add(D ? 'guardD' : 'guard', w === m.all || w === m.once ? true : null, w.b < 7000 ? Math.min(f - w.a, w.b - f) : f - w.a, at(q) + (D ? '를 ' : '을 ') + nm(s, w.x) + '의 ' + nmw + (w === m.all ? ' 막아 내면' : ' 버텨 내면'), w.x, q.x); return; }
      if (I) add('guard', false, I.a > f ? I.a - f : f - I.b, I.a > f ? at(q) + (D ? '가' : '이') + ' 나오기 전에 ' + nm(s, I.x) + '의 무적을 걸면' : nm(s, I.x) + '의 무적이 ' + at(q) + (D ? '' : '') + '까지 이어지면', I.x, q.x);
      if (me3 && !al(me3) && me3.f > q.f + 60) add('last', null, me3.f - q.f, at(q) + (D ? '를' : '을') + ' 버티고 ' + nm(s, me3.x) + '의 3버스트까지 이어 가면', me3.x, q.x); /* 1초 넘게 늦으면 먼저 쓰기는 어려움 */ else if (me3 && !al(me3)) add('race', me3.f < q.f, Math.abs(me3.f - q.f), at(q) + (D ? '가' : '이') + ' 나오기 전에 ' + nm(s, me3.x) + '의 3버스트를 발동하면', me3.x, q.x); });
    /* 자칼·블랑 덱은 3버스트를 먼저 쓰면 50%, 늦으면 39% */
    if (TT.to[o] && TT.und[o]) L.forEach((c) => { if (c.k === 'race') c.b = 8.2; });
    return L;
  }
  /* 가장 결정적인 조건 하나. 순서는 기록 3,000여 판에서 그 조건이 맞은 덱과 안 맞은 덱의 승률 차이를 따름(2026-12-30): 상대 3버스트 전에 쓰러뜨리기 68% 대 45%, 저격·일섬 막기 64% 대 46%,
     상대 공격보다 먼저 3버스트 51% 대 30%. 기절보다 먼저 쓰기는 50% 대 46%라 시간이 빠듯하거나(30f) 실제로 늦어질 때만 앞세움. 무적 피하기·내 기절은 차이가 없어서 맨 뒤 */
  /* 그 니케의 스킬이 없을 때 시뮬레이션 결과가 얼마나 나빠지는지(0~3점). 두 덱이 모두 블랑인 승부처는 그대로 맨 앞 */
  function smAb(V, s, c) { const S = smGet(); if (!S || !c.x) return 0; if (c.k === 'mu') return 3; const e = V.D[s].indexOf(c.x) >= 0 ? s : 1 - s, M = V.ab || (V.ab = new Map()), k = e + c.x; if (!M.has(k)) { const a = smOf(V.D[0], V.D[1]), o = a === null ? null : S.odds(V.D[0], V.D[1], { n: 3, r: 1 + smR, u: bdU(V.D[0], V.D[1]), off: k }); M.set(k, o ? (e ? o.m - a : a - o.m) : 0); } return 3 * Math.max(0, Math.min(1, M.get(k))); }
  /* 화면에 보일 한 판: 육성 차이를 조금씩 바꿔 본 여덟 판 중 이길 확률과 결과가 같은 첫 판. 없으면 null */
  function smShow(A, B, p) { const S = smGet(), o = S && S.odds(A, B, { n: 8, r: (1 + smR) * Math.exp(bdLn(A, B)), u: bdU(A, B) }), w = p >= 50 ? 0 : 1, V = o ? o.W.filter((r) => r.win === w) : []; return V.length > 2 ? V[0] : null; } /* 8판 중 2판 이하로만 나온 결과는 예외라 설명에 쓰지 않음 */
  function winKey(V, s, who, p, not) { /* not = 이미 나온 조건(같은 두 니케의 이야기는 빼고, 기록으로 차이가 확인된 것만) */
    const sc = (c) => c.v ? c.v : c.b ? c.b : c.k === 'kill' ? (c.ok ? 10 : c.g <= 30 ? 8.2 : 3) : c.k === 'stun' ? (c.ok ? (c.g <= 30 ? 8.8 : 2) : c.g <= 60 ? 9 : 2) : c.k === 'guard' ? (c.ok === false ? (c.g <= 60 ? 8.5 : 4) : c.ok ? 8 : 6) : c.k === 'race' ? (c.ok ? 5 : 7) : c.k === 'last' ? 5.5 : c.k === 'pierce' ? 5.8 : c.k === 'guardD' ? 2.5 : 1;
    const c = winC(V, s).filter((x) => !not || (sc(x) + smAb(V, s, x) >= 7.8 && (x.k === 'mu' && not.k === 'mu' || x.k !== not.k && !(not.x && [x.x, x.y].map(canon).sort().join() === [not.x, not.y].map(canon).sort().join())))).sort((a, b) => sc(b) + smAb(V, s, b) - sc(a) - smAb(V, s, a))[0]; if (not && !c) return null; const z = V.K.find((y) => y.s === s && y.n === 3), sec = c && (Math.max(1, Math.round(c.g / 6)) / 10).toFixed(1);
    /* 두 덱에 같은 니케가 있으면 누구의 니케인지 붙임 */
    if (c && !c.mm) { c.mm = 1; const w = who.split(' ')[0], P = { 상대: ['상대', '내'], 공격: ['공격', '방어'], 방어: ['방어', '공격'] }[w] || ['내', '상대'], hd = /\{(me|fo)\}/.test(c.t), fx = (y) => (y || '').replace(/\{me\}/g, P[0]).replace(/\{fo\}/g, P[1]), H = [0, 1].map((e) => c.t.split('<b class="' + 'ab'[e] + '">').slice(1).map((y) => y.split('</b>')[0]));
      if (!hd) H[0].filter((q) => H[1].indexOf(q) >= 0).filter((q, k, L) => L.indexOf(q) === k).forEach((q) => [0, 1].forEach((e) => { const g = '<b class="' + 'ab'[e] + '">' + q + '</b>'; c.t = c.t.split(g).join(P[e === s ? 0 : 1] + ' ' + g); })); c.t = fx(c.t); c.r = fx(c.r); }
    const t = c ? c.t : z ? '상대의 공격을 버티고 <b class="' + 'ab'[s] + '">' + esc(nm4(z.x)) + '</b>의 3버스트까지 이어 가면' : ''; if (!t) return null;
    return { f: null, s, w: not ? 2 : 1, c, t: t + ' ' + who + '이 이길 ' + (p < 25 ? '가능성이 생깁니다' : '수 있습니다'), r: c && c.ok !== null && (/^(kill|stun|race)$/.test(c.k) || c.k === 'guard' && /나오기 전에/.test(c.t)) ? '<small>예상으로는 ' + sec + '초 ' + (c.ok ? '빠릅니다' : '늦습니다') + '</small>' : c && c.r && !(not && not.k === 'mu' && c.k === 'mu') ? '<small>' + c.r + '</small>' : '', G: [[c ? c.x : z.x]] };
  }
  /* 시뮬레이션에서만 알 수 있는 장면: 비스킷의 무적, 끊긴 버스트, 부활, 쓰러지는 니케, 끝나는 때 */
  /* z(버스트를 켤 니케)가 기절했을 때 대신 켤 같은 단계의 니케. 없으면 깰 때까지 늦어짐(2026-12-31: 이렇게 바꾸니 켜는 니케가 달라진 223판의 적중 65.9 → 68.2%, 가린 판·다음 시즌·처음 보는 니케 오차도 모두 줄어듦) */
  const altB = (V, z) => V.D[z.s].find((x) => canon(x) !== canon(z.x) && [z.n, 0].indexOf((E.get(x) || {}).b) >= 0 && !V.K.some((y) => y.s === z.s && canon(y.x) === canon(x)));
  function smRows(V, SM, SE, used, out, { nm, nj, js, side }) {
    const main = V.main, { D } = V, L = SM.L, seen = new Set();
    L.forEach((e) => { const s = e.s, k = e.k + s + e.x; if (e.f > SE) return;
      if (e.k === 'inv' && e.on === 'lowhp') out.push({ f: e.f, s, i: 6, t: nj(s, e.to[0], '이', '가') + ' 체력이 절반 아래로 내려가 ' + nm(s, e.x) + '의 무적이 5초 동안 켜집니다', G: [[e.x, 'inv'], [e.to[0], null, 1]] });
      else if (e.k === 'nob' && !seen.has(k)) { seen.add(k); if (!L.some((y) => y.k === 'cast' && y.s === s && y.n === e.n && y.f > e.f && y.f < e.f + 700)) out.push({ f: e.f, s: 1 - s, i: 9, t: nj(s, e.x, '이', '가') + ' 쓰러져 ' + e.n + '버스트를 켜지 못합니다', G: [[e.x]] }); }
      else if (e.k === 'skip' && !seen.has(k)) { seen.add(k); out.push({ f: e.f, s, m: 1, i: 8, t: nj(s, e.x, '이', '가') + ' 기절해서 ' + nj(s, e.by, '이', '가') + ' 대신 ' + e.n + '버스트를 켭니다', G: [[e.x, 'stun'], [e.by]] }); }
      else if (e.k === 'gauge' && !seen.has(k)) { seen.add(k); out.push({ f: e.f, s, i: 4, t: '아군이 쓰러져 ' + nj(s, e.x, '이', '가') + ' 버스트 게이지를 채웁니다', G: [[e.x, 'gauge']] }); }
      else if (e.k === 'rev' && e.to.length) out.push({ f: e.f, s, m: 1, i: 8, t: nj(s, e.x, '이', '가') + ' ' + js(s, e.to, '을', '를') + ' 되살립니다', G: [[e.x, 'rev'], [e.to[0], null, 1]] }); });
    /* 쓰러지는 니케: 같은 편이 40f 안에(뒤로 갈수록 넓게) 잇달아 쓰러지면 한 줄로 */
    [0, 1].forEach((s) => { const T = L.filter((e) => e.k === 'dead' && e.s === s && !used.some((y) => y[0] === s + e.x && e.f >= y[1] && e.f <= y[1] + 40)), act = (e, a) => L.some((y) => y.s === s && y.x === e.x && (y.k === 'cast' || y.k === 'rev') && y.f >= a && y.f <= e.f); for (let i = 0; i < T.length;) { let j = i + 1; while (j < T.length && T[j].f - T[i].f <= (T[i].f < 700 ? 40 : T[i].f < 900 ? 150 : 9e3) && !act(T[j], T[i].f)) j++; const g = T.slice(i, j), X = [...new Set(g.map((e) => e.x))], by = [...new Set(g.map((e) => e.by).filter(Boolean))], m = X.some((x) => main[s] && canon(x) === canon(main[s])), u = L.find((e) => e.k === 'undy' && e.s === s && e.to.indexOf(X[0]) >= 0 && g[0].f >= e.e && g[0].f <= e.e + 90);
      out.push({ f: g[0].f, s: 1 - s, i: m ? 8 : X.length > 1 ? 6 : 4, t: (u ? nm(s, u.x) + '의 불굴이 끝난 뒤 ' : by.length === 1 ? nm(1 - s, by[0]) + '의 공격에 ' : '') + js(s, X, '이', '가') + ' 쓰러집니다', G: X.slice(0, 2).map((x) => [x]) }); i = j; } });
    const w = SM.win, n = SM.dead[w].filter((x) => !x).length; if (SM.dead[1 - w].every(Boolean)) out.push({ f: SE, s: w, i: 1, end: 1, t: side(w) + '이 ' + (n === 5 ? '한 명도 잃지 않고' : n + '명을 남기고') + ' 이깁니다', G: [] });
  }
  /* 장면 목록. i = 승부에 미치는 정도(3보다 크면 flowKey 에 나옴) */
  /* ---------- 초보·악귀 모드 ----------
     ⋯ 메뉴의 스위치(st.md, 1 = 악귀). 초보는 이기는 덱·이길 확률·승부처만, 악귀는 기록·태그·전투 흐름·버스트·큐브·육성 추천까지 모두(2026-12-31 사용자) */
  const isPro = () => !!st.md;
  /* ---------- 상대 육성 ---------- */
  const numK = (n) => Math.round(n).toLocaleString('ko-KR');
  const grBtn = () => { const F = st.fo; if (!isPro() && !F) return ''; return '<button type="button" class="lg-gr' + (F ? ' on ok' : '') + '" data-gropen>' + (F ? I_OK + esc(F.name) : '상대 연동') + '</button>'; };
  /* 상대를 연동하면 덱마다 투력 합과 차이를 보임(2026-12-31 사용자). cpSum = 5명의 전투력 합(한 명이라도 모르면 0), foe = 상대 덱 */
  const cpSum = (X, foe) => { const M = bdMe(), m = foe ? M.foe && M.foe.m : M.ref ? M.m : null; let s = 0; return m && X && X.length === 5 && X.every((x) => { const o = x && m.get(canon(x)); return o && o.w && (s += o.w); }) ? s : 0; };
  const cpDif = (a, b) => { const d = Math.round((a / b - 1) * 100); return '<b' + (d ? ' class="' + (d < 0 ? 'cpr' : 'cpg') + '"' : '') + '>' + (d ? (d < 0 ? '−' : '+') + Math.abs(d) + '%' : '비슷') + '</b>'; };
  /* ⚔ = 전투력(게임에서 쓰는 그림). 악귀 모드에서만. 숫자는 그 덱 바로 아래, 차이(%)는 내 덱에만. 카드는 좁아서 게임의 스쿼드 전투력처럼 K로 줄임 */
  const I_CP = '<svg class="cpi" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><g transform="rotate(-45 12 12)"><path d="M12-2.400L9.700 1.600V14.600H12z"/><path opacity=".62" d="M12-2.400l2.300 4V14.600H12z"/><path d="M7.200 15.500h9.600v2.300H7.200zM10.800 18.400h2.400v4.200h-2.400zM9.900 23h4.200v2.500H9.900z"/></g><g transform="rotate(45 12 12)"><path d="M12-2.400L9.700 1.600V14.600H12z"/><path opacity=".62" d="M12-2.400l2.300 4V14.600H12z"/><path d="M7.200 15.500h9.600v2.300H7.200zM10.800 18.400h2.400v4.200h-2.400zM9.900 23h4.200v2.500H9.900z"/></g></svg>', cpOn = () => isPro() && !!bdMe().foe;
  const cpMini = (D, Q) => { const a = cpOn() ? cpSum(D) : 0, b = a && cpSum(Q, 1); return a ? '<span class="lg-cp" role="img" aria-label="내 덱 전투력 ' + numK(a) + '">' + I_CP + '<span>' + Math.round(a / 1000) + 'K</span>' + (b ? cpDif(a, b) : '') + '</span>' : ''; };
  /* V = 견줄 상대 덱(내 덱일 때만) */
  const cpTag = (X, foe, V) => { const s = cpOn() ? cpSum(X, foe) : 0, b = s && !foe ? cpSum(V, 1) : 0; return s ? '<span class="lg-cp t" role="img" aria-label="' + (foe ? '상대' : '내') + ' 덱 전투력 ' + numK(s) + '">' + I_CP + '<span>' + numK(s) + '</span>' + (b ? cpDif(s, b) : '') + '</span>' : ''; };
  /* 이 덱과 상대 덱의 실제 투력 합(5명)과, 차지 속도·버스트 충전 큐브로 버스트가 당겨진 만큼. 초보 모드에서는 투력 차이로 능력치가 깎일 때만 보임 */
  function bdFact(D, Q, df) {
    return bdAs(df ? 'd' : 's', () => {
      const c = bdNow(), M = bdMe(); if (!c || D.length !== 5) return ''; const a = cpSum(D), b = cpSum(Q, 1), r = a && b ? a / b : 0, d = Math.round(Math.abs(1 - r) * 100), cut0 = r && !c.big ? (r < 0.846 ? 1 : 1 / r < 0.846 ? 2 : 0) : 0;
      const w = cut0 ? '<p class="' + (cut0 < 2 ? 'r' : 'g') + '">투력이 15.4% 넘게 차이 나 ' + (cut0 < 2 ? '내 덱' : '상대 덱') + '의 능력치가 크게 깎입니다</p>' : ''; if (!isPro()) return '';
      const g = (X, Y, e) => { if (!X || X.length !== 5) return null; const n = btK(X, Y, e), o = bdMute(() => btK(X, Y, e)); return n && o ? o.full - n.full : null; }, fa = M.m.size ? g(D, Q, df) : null, fb = M.foe ? g(Q, D, !df) : null, ft = (f) => (f > 0 ? f + 'f 빠름' : '기본과 같음');
      const B = (t, v, s, k) => '<div><small>' + t + '</small><b' + (k ? ' class="' + k + '"' : '') + '>' + v + '</b>' + (s ? '<span>' + s + '</span>' : '') + '</div>', L = [];
      if (!r && a) L.push(B('내 덱', I_CP + numK(a))); if (fa !== null) L.push(B('내 버스트 충전', ft(fa), '', fa > 0 ? 'g' : '')); if (fb !== null) L.push(B('상대 버스트 충전', ft(fb), '', fb > 0 ? 'r' : ''));
      /* 가운데 = 같은 투력, 양 끝 = 30% 차이, 진한 칸 = 15.4% 넘게 차이 나 능력치가 깎이는 곳 */ const pw = r ? '<div class="pw"><span class="a"><small>내 덱</small>' + numK(a) + '</span><b class="' + (d < 1 ? '' : r < 1 ? 'r' : 'g') + '">' + I_CP + (d < 1 ? '비슷' : d + '% ' + (r < 1 ? '약함' : '강함')) + '</b><span class="b"><small>상대</small>' + numK(b) + '</span><i' + (c.big ? ' class="n"' : '') + '><u style="left:' + (50 + 50 * Math.max(-1, Math.min(1, Math.log(r) / Math.log(1 / 0.7)))).toFixed(1) + '%"></u></i></div>' : '';
      return pw || L.length ? '<div class="lg-fk">' + pw + (L.length ? '<div class="q">' + L.join('') + '</div>' : '') + w + '</div>' : '';
    });
  }
  /* 상대 찾기: 닉네임으로 블라블라링크 계정을 찾고, 지휘관 레벨이 같은 계정의 육성을 한 번에 받아옴(server/dorosync-worker.js 의 /who. 다시 연동은 /sync).
     GR = { n 요청 번호, b 진행 중, t 안내, L 고를 계정, P 이미지에서 읽은 사람 [{ n, l, u }], r 못 찾은 까닭 { h 제목, s 설명, L [[됨, 글]] }, K 더 찾기에 쓸 지금까지의 결과 }. 프로필 링크나 계정 번호를 넣으면 바로 받아옴 */
  const GRW0 = 'https://dorosync.bomullee88.workers.dev', GRA = [[83, '한국'], [81, '일본'], [84, '글로벌'], [82, '북미'], [85, '동남아']], GR = { n: 0, b: 0, t: '', L: null, P: null, r: null, K: null };
  const grArea = () => { let a = +(st.fn || {}).a; const d = window.doroBL && window.doroBL.data; a = a || +(d && d.area) || 0; try { a = a || +localStorage.getItem('dorosync-bl-area'); } catch (e) { /* 무시 */ } return GRA.some((x) => x[0] === a) ? a : 83; };
  const grNo = (v) => { try { v = decodeURIComponent(v); } catch (e) { /* 그대로 */ } if (/^\d+$/.test(v)) return v; try { const m = /(\d{6,25})$/.exec(atob(v.replace(/-/g, '+').replace(/_/g, '/'))); return m ? m[1] : v; } catch (e) { return v; } }; /* 링크 속 계정 번호(base64)도 찾기로 받은 번호와 같은 모양으로 */
  const grId = (v) => { const m = /[?&]openid=([^&#\s]+)/i.exec(v); return m ? grNo(m[1]) : /^\d{15,25}$/.test(v) ? v : ''; };
  /* 연동 제한(2026-12-31 사용자: 서버 부하를 막고 기록 등록을 늘리려고): 새 상대 추가 3일에 한 번 · 재연동은 상대마다 하루에 한 번 · 기록 10개를 등록하면 모두 초기화.
     로그인했으면 서버(/foe)가 계정별로 세고, 아니면 이 브라우저에서 셈. st.fa = 마지막으로 새 상대를 추가한 때, st.fz = 마지막으로 초기화한 때. 재연동은 그 상대를 받은 때(t)부터 셈 */
  const GRA3 = 2592e5, GRR1 = 864e5, GRN = 10, grIn = (a, w) => (a ? Math.max(0, Math.min(w, a + w - Date.now())) : 0);
  const grAdd = () => grIn(st.fa, GRA3), grAgn = (o) => (o.t > (st.fz || 0) ? grIn(o.t, GRR1) : 0);
  const grWhen = (ms) => { if (ms < 36e5) return Math.max(1, Math.ceil(ms / 6e4)) + '분 뒤'; const h = Math.ceil(ms / 36e5), d = Math.floor(h / 24); return (d ? d + '일' + (h % 24 ? ' ' + h % 24 + '시간' : '') : h + '시간') + ' 뒤'; };
  const grLim = (l) => { if (!l) return; const n = Date.now(); if (l.z >= 0) st.fz = Math.max(st.fz || 0, n - l.z); if (l.ago >= 0) st.fa = Math.max(st.fa || 0, n - l.ago); if ((st.fa || 0) <= (st.fz || 0)) st.fa = 0; save(); };
  const grTok = async () => { if (!signed()) return ''; try { return (await window.doroAccount.token()) || ''; } catch (e) { return ''; } };
  /* 제한 상태와 초기화에 쓸 수 있는 기록 수. 아직 안 올린 기록은 먼저 올림. go = 초기화 */
  async function grHave(go) {
    if (GR.hb || !signed()) return; GR.hb = 1; if (go) grRz(); let ok = false; const was = !!grAdd() + '/' + (st.fz || 0);
    try { if (pend().length) await flushUp(); const t = await grTok(), r = t && await fetch(GRW0 + '/foe', { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(go ? { reset: 1 } : {}) }), j = r && await r.json(); if (j && j.have !== undefined) { grLim(j.lim); GR.hv = j.have; } ok = !!(j && j.ok); } catch (e) { /* 못 읽으면 지금 값 그대로 */ }
    GR.hb = 0; if (go && ok) { GR.rm = 0; GR.lk = 0; } GR.he = go && !ok; const m = document.getElementById('ar-gr'); if (!m || m.hidden || GR.b) return; if (!go && was === !!grAdd() + '/' + (st.fz || 0)) { grRz(); return; } grDraw(); if (go) { const b = m.querySelector('[data-grc],[data-grn],[data-grz]'); if (b) b.focus({ preventScroll: true }); }
  }
  const grBar = () => { if (!grAdd() && !GR.lk) return ''; const n = Math.min(GRN, GR.hv || 0); return n >= GRN ? '<button type="button" class="ghost add go" data-grz' + (GR.hb ? ' disabled' : '') + '>' + (GR.he ? '초기화하지 못했습니다. 다시 시도' : '제한 초기화') + '</button>' : '<button type="button" class="ghost add rz" data-grz style="--p:' + n * 100 / GRN + '%"><span>기록 ' + GRN + '개 등록하면 바로 초기화</span>' + (GR.hv === undefined && signed() ? '' : '<b>' + n + '/' + GRN + '</b>') + '</button>'; };
  const grRz = () => { const e = document.querySelector('#ar-gr .rzb'); if (e) e.innerHTML = grBar(); };
  const grGet = async (u) => { let r, j; try { const t = await grTok(); r = await fetch(GRW0 + u, t ? { headers: { Authorization: 'Bearer ' + t } } : undefined); j = await r.json(); } catch (e) { throw new Error('연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'); } if (!r.ok || !j.ok) { const e = new Error(j.error || '정보를 받지 못했습니다.'); e.code = j.code; e.wait = j.wait; if (j.code === 'WAIT') grLim(j.lim); throw e; } return j; };
  const grMsg = (t, L, r, K) => { GR.t = t; GR.L = L || null; GR.r = r || null; GR.K = K || null; grFoe(); };
  const grDay = (t) => { const d = new Date(t || 0); return t ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') : ''; }, I_RE = IC('<path d="M20 11a8 8 0 1 0-2.3 5.700"/><path d="M20 4v7h-7"/>'), I_UN = IC('<path d="M9.500 14.500l-1.800 1.800a3.500 3.500 0 0 1-5-5L5.500 8.500"/><path d="M14.500 9.500l1.800-1.800a3.500 3.500 0 0 1 5 5l-2.800 2.800"/><path d="M8 3v2.500M3 8h2.500M16 21v-2.500M21 16h-2.500"/>');
  /* 찾은 상대는 st.fl 에 저장(최근에 넣은 것부터 20명). st.fo = 지금 고른 상대 */
  const grPut = (o) => { const same = (x) => x.area === o.area && grNo(x.id) === grNo(o.id), L = st.fl || [], i = L.findIndex(same); st.fl = i >= 0 ? L.map((x, j) => (j === i ? o : x)) : [o].concat(L).slice(0, 20); };
  /* 받은 자료 → 저장할 상대. h = 찾은 계정 { id, area, name, lv, union } */
  const grOf = (j, h) => { const nk = (j.nikkes || []).map(bdRow).filter((x) => x[0] && x[1]), me = j.me || {}; if (nk.length < 5) { const e = new Error(''); e.code = 'PRIVATE'; throw e; } return { id: String(h.id).slice(0, 80), area: h.area, name: String(me.role || h.name || '상대').slice(0, 30), s: me.synchro || 0, l: h.lv || 0, g: String(h.union || '').slice(0, 30), t: Date.now(), nk }; };
  const grSync = async (h, add) => { const j = await grGet('/sync?area=' + h.area + '&openid=' + encodeURIComponent(h.id) + '&foe=' + (add ? 1 : 2)), o = grOf(j, h); if (add) GR.lm = j.lim; return o; };
  const grTake = (o) => { GR.b = 0; if (GR.lm) grLim(GR.lm); else if (!(st.fl || []).some((x) => x.area === o.area && grNo(x.id) === grNo(o.id))) st.fa = Date.now(); GR.lm = null; grPut(o); if (grAdd()) grHave(); st.fo = o; st.fn = { a: o.area, n: '' }; GR.t = ''; GR.L = GR.P = GR.r = GR.K = null; GR.a = 0; save(); grDraw(); const b = document.querySelector('#ar-gr .primary[data-close]'); if (b) b.focus({ preventScroll: true }); };
  const GR_HID = { h: '비공개 계정입니다', s: '니케 정보를 숨겨 두어 육성 상태를 받을 수 없습니다' }, grErr = (e) => { GR.b = 0; if (e.code === 'WAIT') { GR.a = 0; GR.t = ''; GR.L = GR.P = GR.r = GR.K = null; grDraw(); grHave(); return; } grMsg(e.code === 'PRIVATE' ? '' : e.message, null, e.code === 'PRIVATE' ? GR_HID : null); };
  async function grLoad(h) { const n = ++GR.n; GR.b = 1; grMsg('육성 상태를 불러오는 중'); try { const o = await grSync(h, 1); if (n === GR.n) grTake(o); } catch (e) { if (n === GR.n) grErr(e); } }
  /* 저장한 상대를 고르면 바로 닫고 결과를 바꿈. 받은 지 하루가 지났으면 뒤에서 새로 받아 둠(못 받으면 예전 자료 그대로). 고른 상대를 다시 누르면 해제 */
  async function grRe(i) {
    const o = (st.fl || [])[i]; if (!o || GR.re) return; const same = (y) => y && y.id === o.id && y.area === o.area, dr = () => { const m = document.getElementById('ar-gr'); if (!m || m.hidden) return false; const f = !!(document.activeElement && document.activeElement.closest('#ar-gr .os')); grDraw(1); const j = (st.fl || []).findIndex(same), b = f && j >= 0 && m.querySelector('[data-grr="' + j + '"]'); if (b) b.focus({ preventScroll: true }); return true; };
    const wt = (ms) => { GR.rm = [o.id, grWhen(ms) + ' 재연동 가능', 1]; GR.lk = 1; grHave(); }; if (grAgn(o)) { wt(grAgn(o)); grDraw(); const b = document.querySelector('#ar-gr [data-grr="' + i + '"]'); if (b) b.focus({ preventScroll: true }); return; }
    GR.re = o.id; GR.rm = 0; dr(); let on = false;
    try { const x = await grSync({ id: o.id, area: o.area, name: o.name, lv: o.l, union: o.g }); if ((st.fl || []).some(same)) { on = same(st.fo); grPut(x); if (on) st.fo = x; save(); } } catch (e) { if (e.code === 'WAIT') wt(e.wait || 0); else GR.rm = [o.id, e.code === 'PRIVATE' ? '니케 정보를 숨긴 계정입니다' : '정보를 받지 못했습니다']; }
    GR.re = ''; if (!dr() && on) renderLog();
  }
  function grPick(i) {
    const o = (st.fl || [])[i]; if (!o) return; if (st.fo && st.fo.id === o.id && st.fo.area === o.area) { st.fo = undefined; save(); grDraw(); return; } st.fo = o; save(); grShut();
    if (!grAgn(o)) grSync({ id: o.id, area: o.area, name: o.name, lv: o.l, union: o.g }).then((x) => { if (!(st.fl || []).some((y) => y.id === o.id && y.area === o.area)) return; const on = st.fo && st.fo.id === o.id && st.fo.area === o.area; grPut(x); if (on) st.fo = x; save(); if (on) renderLog(); }).catch(() => { /* 예전 자료를 그대로 씀 */ });
  }
  /* u = 이미지에서 읽은 유니온(닉네임과 레벨이 같은 계정이 여럿일 때 가려내는 데만 씀) */
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function grFind(u, K) {
    const m = document.getElementById('ar-gr'), F = st.fn || {}, name = String(F.n || '').trim(), lv = +F.l || 0, id = grId(name), foc = (q) => { const e = m.querySelector(q); if (e) e.focus({ preventScroll: true }); }; if (GR.b) return; if (grAdd()) { GR.a = 0; GR.P = null; grDraw(); return; }
    if (!name) { grMsg('상대의 닉네임을 넣어 주세요'); foc('[data-grn]'); return; } if (!id && !lv) { grMsg('상대의 지휘관 레벨도 넣어 주세요'); foc('[data-gri=l]'); return; }
    const n = ++GR.n, { S, hit, near, other } = K || { S: { unb: 0, hide: 0, miss: 0 }, hit: [], near: [], other: [] }; let f = K ? K.f : 0, j, w = 0, re = 0; GR.b = 1; grMsg('찾는 중');
    try {
      do {
        j = await grGet('/who?' + (id ? 'openid=' + encodeURIComponent(id) : 'name=' + encodeURIComponent(name) + '&lv=' + lv + '&from=' + Math.max(0, f) + (u ? '&u=' + encodeURIComponent(u) : '')) + '&area=' + grArea()); if (n !== GR.n) return;
        hit.push(...j.hit); near.push(...(j.near || [])); other.push(...(j.other || [])); Object.keys(S).forEach((k) => { S[k] += j[k] || 0; }); if (j.sync) { const o = grOf(j.sync, j.hit[0]); GR.lm = j.lim; grTake(o); return; } if (j.hid) { GR.b = 0; grMsg('', null, GR_HID); return; } if (j.ask) { GR.b = 0; grMsg('이 계정이 맞나요?', hit.slice(-8), null, { f: j.next, S, hit, near, other }); return; }
        w = j.busy && j.next === f ? w + 1 : 0; if (w > 3) throw new Error('요청이 많습니다. 잠시 후 다시 시도해 주세요.'); f = j.next; if (f) { grMsg('이름이 같은 계정 ' + j.total + '개 중 ' + f + '개 확인함'); if (j.busy) { await sleep(2500); if (n !== GR.n) return; } }
        else if (S.miss && !re && !K && !hit.length) { re = 1; Object.keys(S).forEach((k) => { S[k] = 0; }); near.length = other.length = 0; await sleep(1200); if (n !== GR.n) return; f = -1; } /* 잠깐 막혀 확인하지 못한 계정이 있으면 한 번 더(확인한 계정은 서버가 다시 묻지 않음) */
      } while (f);
      GR.b = 0; if (hit.length === 1) { grLoad(hit[0]); return; } if (hit.length) { grMsg('닉네임과 레벨이 같은 계정이 ' + hit.length + '개입니다', hit.slice(0, 8)); return; } if (near.length) { grMsg('레벨이 조금 더 높은 계정이 있습니다', near.slice(0, 8)); return; } if (other.length) { grMsg('다른 서버에 같은 계정이 있습니다', other.slice(0, 8)); return; }
      /* 못 찾은 까닭 */
      if (id) { grMsg('', null, { h: '게임을 연동하지 않은 계정입니다', s: '블라블라링크에 게임 계정을 연동해야 육성 상태가 나옵니다' }); return; }
      const L = [[1, '이름이 같' + (j.same < j.total ? '거나 비슷한' : '은') + ' 계정 ' + j.total + '개 확인'], [0, '지휘관 레벨 ' + lv + '인 ' + grSrv(grArea()) + ' 서버 계정 ' + (K ? '더 ' : '') + '없음']]; if (S.hide) L.push([0, '비공개 계정 ' + S.hide + '개']); if (S.unb) L.push([0, '게임을 연동하지 않은 계정 ' + S.unb + '개']); if (S.miss) L.push([0, '확인하지 못한 계정 ' + S.miss + '개']);
      grMsg('', null, !j.total ? { h: '이 닉네임의 계정이 없습니다', s: '블라블라링크에 가입하지 않았거나 다른 이름을 쓰는 상대입니다', L: [] } : j.over ? { h: '같은 이름이 너무 많습니다', s: '블라블라링크 검색은 한 이름에 200개까지만 나옵니다', L } : S.miss ? { h: '일부 계정을 확인하지 못했습니다', s: '잠시 후 다시 시도해 주세요', L } : S.hide ? { h: '비공개 계정일 수 있습니다', s: '비공개 계정은 레벨이 보이지 않아 상대인지 알 수 없습니다', L } : { h: '연동된 계정이 없습니다', s: '블라블라링크에 가입하지 않았거나, 게임을 연동하지 않았거나, 다른 이름을 쓰는 상대입니다', L });
    } catch (e) { if (n === GR.n) grErr(e); }
  }
  /* 이미지로 찾기: 랭킹 정보·유니온원 목록·프로필 화면에서 닉네임과 레벨을 읽음(js/arena-text.js, 이 기기 안에서만 처리). 한 명이면 바로 찾고, 여러 명이면 고르게 함 */
  let txP = null; const txLoad = () => (window.doroText ? Promise.resolve() : txP || (txP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = window.doroJs.at; s.onload = ok; s.onerror = () => { txP = null; s.remove(); no(new Error('load')); }; document.head.appendChild(s); })));
  async function grShot(L) {
    const I = [...(L || [])].filter((x) => /^image\//.test(x.type)).slice(0, 5); if (!I.length || GR.b || grAdd()) return; if (st.fl && st.fl.length && !GR.a) { GR.a = 1; grDraw(); }
    const n = ++GR.n, R = [], pc = (p) => { if (n === GR.n) grMsg('글자 읽기 준비 중 ' + Math.round(p * 100) + '%'); }; GR.b = 1; GR.P = null; grMsg('이미지를 읽는 중');
    try {
      await txLoad(); await window.doroText.load(pc); if (n !== GR.n) return; grMsg('이미지를 읽는 중');
      for (const f of I) { const b = await createImageBitmap(f), k = Math.min(1, 2200 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); (await window.doroText.people(c, pc)).forEach((x) => { const o = R.find((y) => y.n === x.n && y.l === x.l); if (!o) R.push(x); else if (!o.u) o.u = x.u; }); if (n !== GR.n) return; }
      GR.b = 0; if (!R.length) { grMsg('', null, { h: '닉네임과 레벨을 찾지 못했습니다', s: '랭킹 정보나 상대 프로필 화면을 넣어 주세요' }); return; } GR.P = R; if (R.length === 1) grWho(0); else { st.fn = { a: grArea(), n: '' }; save(); document.querySelectorAll('#ar-gr :is([data-grn],[data-gri=l])').forEach((x) => { x.value = ''; }); grMsg(''); }
    } catch (e) { if (n !== GR.n) return; GR.b = 0; grMsg('이미지를 읽지 못했습니다. 잠시 후 다시 시도해 주세요.'); }
  }
  function grWho(i) { const x = GR.P && GR.P[i], m = document.getElementById('ar-gr'); if (!x || GR.b) return; st.fn = { a: grArea(), n: x.n, l: x.l }; save(); const a = m.querySelector('[data-grn]'), b = m.querySelector('[data-gri=l]'); if (a) a.value = x.n; if (b) b.value = x.l; grFind(x.u); }
  /* 찾기 결과 칸만 다시 그림(입력 중인 칸은 그대로) */
  function grFoe() {
    const m = document.getElementById('ar-gr'), e = m && m.querySelector('.fr'); if (!e) return; const F = st.fn || {}, row = (at, x, lv, un, on, ar) => '<button type="button" ' + at + (on ? ' class="on"' : '') + (GR.b ? ' disabled' : '') + '><b>' + esc(x) + '</b><span>' + (ar && ar !== grArea() ? grSrv(ar) + ' · ' : '') + '레벨 ' + lv + (un ? ' · ' + esc(un) : '') + '</span></button>';
    e.innerHTML = (GR.t ? '<p' + (GR.b ? ' class="ld"' : '') + '>' + esc(GR.t) + '</p>' : '') + (GR.r ? '<div class="rp"><b>' + esc(GR.r.h) + '</b><p>' + esc(GR.r.s) + '</p>' + ((GR.r.L || []).length ? '<ul>' + GR.r.L.map((x) => '<li' + (x[0] ? ' class="g"' : '') + '>' + (x[0] ? I_OK : I_X) + esc(x[1]) + '</li>').join('') + '</ul>' : '') + '</div>' : '')
      + (GR.L ? '<div class="fl">' + GR.L.map((x, i) => row('data-grp="' + i + '"', x.name, x.lv, x.union, 0, x.area)).join('') + (GR.K ? '<button type="button" class="mo" data-grk>아니에요, 더 찾기</button>' : '') + '</div>' : GR.P && GR.P.length > 1 ? '<div class="fl pp">' + GR.P.map((x, i) => row('data-grw="' + i + '"', x.n, x.l, x.u, x.n === F.n && x.l === F.l)).join('') + '</div>' : ''); m.querySelectorAll('[data-grf],[data-gric]').forEach((b) => { b.disabled = !!GR.b; });
    if (!GR.b && (GR.r || GR.L || GR.P)) { const d = m.querySelector('.bd'), y = e.getBoundingClientRect(), z = d.getBoundingClientRect(); if (y.bottom > z.bottom - 60) d.scrollTo({ top: d.scrollTop + Math.min(y.bottom - z.bottom + 76, y.top - z.top - 8), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } /* 폰에서 결과가 아래에 가려지지 않게 */
  }
  const I_OK = IC('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), grSrv = (a) => (GRA.find((x) => x[0] === +a) || ['', ''])[1];
  function grDraw(os) { /* os = 저장한 상대 목록만 다시(닉네임을 넣던 칸은 그대로) */
    const m = document.getElementById('ar-gr'), F = st.fo, FL = st.fl || [], M = bdMe(), d = window.doroBL && window.doroBL.data, on = M.m.size, old = on && !M.cu, meta = (...L) => '<p>' + L.filter(Boolean).map((v) => '<span>' + v + '</span>').join(' · ') + '</p>';
    const card = (t, k, s, h) => '<section class="ac"><div class="t"><h3>' + t + '</h3><em class="' + k + '">' + (k === 'g' ? I_OK : '') + s + '</em></div>' + h + '</section>';
    const H = card('내 계정', old ? 'w' : on ? 'g' : '', old ? '큐브 정보 없음' : on ? '연동됨' : '연동 안 됨', (on ? '<div class="i"><span><b>' + esc((d.me || {}).role || '내 계정') + '</b>' + meta(grSrv(d.area), M.s && '싱크로 ' + M.s, '니케 ' + M.m.size + '명') + '</span>' : '<div class="i">') + '<button type="button" class="' + (on && !old ? 'ghost' : 'primary') + '" data-grme>' + (on ? '다시 연동' : '연동하기') + '</button></div>')
      + card('상대 계정', F ? 'g' : '', F ? '연동됨' : FL.length ? '선택 안 함' : '연동 안 됨', (FL.length ? '<div class="os">' + FL.map((x, i) => { const on = F && x.id === F.id && x.area === F.area; return '<div class="o' + (on ? ' on' : '') + '"><button type="button" class="p" data-grs="' + i + '" aria-pressed="' + !!on + '"><b>' + esc(x.name) + '</b><small>' + (GR.rm && GR.rm[0] === x.id ? '<span class="' + (GR.rm[2] ? 'wt' : 'er') + '">' + esc(GR.rm[1]) + '</span>' : [FL.some((y) => y.area !== x.area) && grSrv(x.area), x.s && '싱크로 ' + x.s, x.g && esc(x.g), grDay(x.t)].filter(Boolean).map((v) => '<span>' + v + '</span>').join(' · ')) + '</small>' + (on ? I_OK : '') + '</button><button type="button" class="ic' + (GR.re === x.id ? ' ld' : grAgn(x) ? ' lk' : '') + '"' + (GR.re && GR.re !== x.id ? ' disabled' : '') + ' data-grr="' + i + '" title="' + (grAgn(x) ? grWhen(grAgn(x)) + ' ' : '') + '재연동" aria-label="' + esc(x.name) + (grAgn(x) ? ' ' + grWhen(grAgn(x)) : '') + ' 재연동">' + I_RE + '</button><button type="button" class="ic un" data-grd="' + i + '" title="삭제" aria-label="' + esc(x.name) + ' 삭제">' + I_UN + '</button></div>'; }).join('') + '</div>' : '')
        + (grAdd() ? '<button type="button" class="ghost add lk" disabled>' + I_PLUS + '상대 추가<small>' + grWhen(grAdd()) + '</small></button>' : FL.length && !GR.a ? '<button type="button" class="ghost add" data-grc>' + I_PLUS + '상대 추가</button>' : '<div class="fd"><label><small>서버</small><select data-gra>' + GRA.map((x) => '<option value="' + x[0] + '"' + (x[0] === grArea() ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label><label><small>인게임 닉네임</small><input type="text" maxlength="300" data-grn value="' + esc((st.fn || {}).n || '') + '" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next"></label><label><small>지휘관 레벨</small><input type="text" inputmode="numeric" maxlength="4" data-gri="l" value="' + ((st.fn || {}).l || '') + '" autocomplete="off" enterkeyhint="search"></label><button type="button" class="primary" data-grf>찾기</button></div><button type="button" class="ghost add im" data-gric>' + I_IMG + '이미지로 찾기</button><div class="fr" role="status"></div>') + '<div class="rzb">' + grBar() + '</div>')
      + '<div class="ft"><button type="button" class="' + (F ? 'primary' : 'ghost') + '" data-close>완료</button></div>', u = os && m.querySelector('.os'); if (u) { const t = document.createElement('div'); t.innerHTML = H; u.innerHTML = t.querySelector('.os').innerHTML; grRz(); return; } m.querySelector('.bd').innerHTML = H; grFoe();
  }
  /* 내 계정 연동 창(js/app.js)을 열고, 닫히면 새 자료로 다시 그려 이 창으로 돌아옴 */
  function grMe(back) {
    const b = document.getElementById('bl-modal'), was = window.doroBL && window.doroBL.data; if (!b || !window.doroBLOpen) return; grShut(); window.doroBLOpen();
    const o = new MutationObserver(() => { if (!b.hidden) return; o.disconnect(); if ((window.doroBL && window.doroBL.data) !== was) { renderLog(); if (back) grOpen(); } }); o.observe(b, { attributes: true, attributeFilter: ['hidden'] });
  }
  const grSig = () => (st.fo ? st.fo.id + st.fo.t : ''), grShut = () => { const m = document.getElementById('ar-gr'); if (!m || m.hidden) return; m.hidden = true; GR.n++; GR.b = 0; GR.t = ''; GR.L = GR.P = GR.r = GR.K = null; if (m.was !== grSig()) renderLog(); const e = $('[data-gropen]') || $('[data-mo]'); if (e) e.focus({ preventScroll: true }); };
  function grOpen() {
    let m = document.getElementById('ar-gr'); if (!m) {
      m = document.createElement('div'); m.id = 'ar-gr'; m.hidden = true; m.innerHTML = '<div class="ar-box" role="dialog" aria-modal="true" aria-labelledby="ar-grt"><div class="hd"><h2 id="ar-grt">상대 연동</h2><button class="ghost sm" type="button" data-close>닫기</button></div><div class="bd"></div></div>'; document.body.appendChild(m);
      const set = (e, end) => { if (e.matches('[data-gra],[data-grn]')) { st.fn = { l: (st.fn || {}).l, a: +m.querySelector('[data-gra]').value, n: m.querySelector('[data-grn]').value.trim().slice(0, 300) }; save(); return; } if (e.dataset.gri !== 'l') return; const n = Math.min(2999, +e.value.replace(/[^\d]/g, '')); st.fn = Object.assign({}, st.fn, { l: n || undefined }); save(); if (end) e.value = n || ''; }, pic = document.createElement('input'); pic.type = 'file'; pic.accept = 'image/*'; pic.multiple = true; pic.hidden = true; m.appendChild(pic); pic.addEventListener('change', () => { grShot(pic.files); pic.value = ''; });
      m.addEventListener('dragover', (e) => e.preventDefault()); m.addEventListener('drop', (e) => { e.preventDefault(); grShot(e.dataTransfer.files); });
      m.addEventListener('input', (e) => set(e.target)); m.addEventListener('change', (e) => set(e.target, 1));
      m.addEventListener('keydown', (e) => { const t = e.target; if (e.key !== 'Enter' || e.isComposing || t.tagName !== 'INPUT') return; e.preventDefault(); set(t, 1); if (t.dataset.grn !== undefined || (t.dataset.gri === 'l' && (st.fn || {}).n)) grFind(); else grShut(); });
      m.addEventListener('click', (e) => { const t = e.target, p = t.closest('[data-grp]'); if (t === m || t.closest('[data-close]')) grShut(); else if (p) { const x = GR.L && GR.L[+p.dataset.grp]; if (x) grLoad(x); } else if (t.closest('[data-grk]')) { const K = GR.K; if (K) grFind('', { f: K.f, S: K.S, hit: [], near: K.near, other: K.other }); } else if (t.closest('[data-grw]')) grWho(+t.closest('[data-grw]').dataset.grw); else if (t.closest('[data-gric]')) pic.click(); else if (t.closest('[data-grf]')) grFind(); else if (t.closest('[data-grme]')) grMe(1); else if (t.closest('[data-grs]')) grPick(+t.closest('[data-grs]').dataset.grs); else if (t.closest('[data-grr]')) grRe(+t.closest('[data-grr]').dataset.grr); else if (t.closest('[data-grd]')) { const u = t.closest('[data-grd]'), i = +u.dataset.grd, o = st.fl[i]; if (!u.classList.contains('warn')) { u.classList.add('warn'); u.textContent = '삭제'; setTimeout(() => { if (u.isConnected) { u.classList.remove('warn'); u.innerHTML = I_UN; } }, 3000); return; } st.fl = st.fl.filter((x) => x !== o); if (st.fo && o && st.fo.id === o.id && st.fo.area === o.area) st.fo = undefined; save(); grDraw(); } else if (t.closest('[data-grz]')) { if ((GR.hv || 0) >= GRN) grHave(1); else { grShut(); const b = document.querySelector('#lg-tabs [data-ltab="r"]'); if (b) b.click(); } } else if (t.closest('[data-grc]')) { GR.a = 1; st.fn = { a: grArea(), n: '' }; GR.n++; GR.b = 0; GR.t = ''; GR.L = GR.P = GR.r = GR.K = null; save(); grDraw(); m.querySelector('[data-grn]').focus({ preventScroll: true }); } });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) { e.stopPropagation(); grShut(); } }); sheetDrag(m, grShut);
    }
    m.was = grSig(); GR.a = 0; GR.rm = 0; GR.lk = 0; GR.he = 0; m.hidden = false; grDraw(); if (grAdd()) grHave(); const f = m.querySelector('[data-grn]'); if (f && !PHONE) f.focus({ preventScroll: true }); else m.querySelector('[data-close]').focus({ preventScroll: true });
  }
  /* ---------- 육성 추천 ----------
     연동한 내 니케 다섯의 육성을 하나씩 바꿔 이길 확률과 버스트를 다시 계산하고, 많이 오르는 것부터 다섯 개까지 보임(2026-12-31 사용자: 직접 고르게 하지 않고 무엇을 하면 얼마나 좋아지는지만 알려 줌)
     차지 속도 = 지금보다 11%p 안에서 버스트가 빨라지는 다음 값 · 큐브 = cubeOf(다섯 명을 함께) · 전투력 = 잘 키운 25명의 평균까지
     스킬 = js/arena-notes.js 의 grow 목표. 전투력은 능력치 × (1.3 + 0.01 × (1스킬 + 2스킬) + 0.02 × 버스트 스킬 + 옵션 + 큐브)이므로(cpMul) 그 비율만큼 오른다고 봄 · 교체 = vsSwap */
  const GRW = new Map(tipL('grow').map((x, i) => ['c' + x[0], { i, sk: x[1] ? x[1].split('.').map(Number) : null, fav: +x[2] || 0, t: x[3] || '' }]));
  /* 하모니 큐브의 레벨별 [공격력, 방어력, 체력]과 끼울 수 있는 인원. 모든 큐브가 같음(나무위키·Prydwen, 2026-12-31. 13레벨 체력만 앞뒤로 짐작) */
  const CBA = [0, 390, 450, 520, 600, 690, 790, 910, 1050, 1200, 1380, 1590, 1830, 2100, 2420, 2780], CBD = [0, 78, 90, 103, 119, 136, 157, 180, 207, 239, 274, 316, 363, 417, 480, 552], CBH = [0, 11800, 13600, 15600, 17900, 20600, 23700, 27300, 31400, 36100, 41500, 47700, 54900, 63100, 72500, 83400], CBN = [0, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 8, 8, 10, 10, 12];
  /* 전투력 = (공격력 × 18 × 1.075 + 방어력 × 70 + 체력 × 0.7) × (1.3 + 0.01 × (1스킬 + 2스킬) + 0.02 × 버스트 + 0.0069 × 오버로드 옵션 단계의 합(우월코드는 1.2배) + 0.0092 × 큐브 + 소장품) / 100
     큐브 = 우월코드가 붙는 5레벨부터 (1스킬 + 2스킬 레벨 + 4), 그 전에는 (1스킬 레벨 + 1). 유저가 역산한 공식(tieba 9037868432, 2026-12-31 검색으로 확인). 소장품의 몫은 확인하지 못해 뺌 */
  const CBS = [0, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3], CBE = [0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 3, 4, 4, 5, 5, 6], cbK = (l) => (l < 1 ? 0 : 0.0092 * (l >= 5 ? CBS[l] + CBE[l] + 4 : CBS[l] + 1)), cbL = (l) => Math.max(0, Math.min(15, l | 0));
  const cpMul = (x, l) => { const s = x[8] || [7, 7, 7]; return 1.3 + 0.01 * (s[0] + s[1]) + 0.02 * s[2] + 0.0069 * (x[17] || 0) + cbK(cbL(l)); }, cbOn = (x) => (x[4] ? x[5] || 1 : 0);
  /* 큐브 레벨을 b 로 바꿨을 때의 투력 차이: 큐브 스킬은 배수에 들어가므로, 능력치가 큰(싱크로가 높은) 니케일수록 많이 달라짐(2026-12-31 사용자가 알려 줌) */
  const cbPow = (x, w, b) => { const i = cbL(cbOn(x)), j = cbL(b), S = 100 * w / cpMul(x, i), d = (CBA[j] - CBA[i]) * 19.35 + (CBD[j] - CBD[i]) * 70 + (CBH[j] - CBH[i]) * 0.7; return Math.max(0, S + d) * cpMul(x, j) / 100 - w; };
  /* 덱 다섯 명의 큐브를 한꺼번에 맞춤: 게이지는 쏜 횟수로 차서, 버스트 충전 큐브는 한 명만 끼우면 그대로인데 여러 명이 끼우면 빨라지는 덱이 많음.
     대부분은 재장전·장탄 큐브를 먼저 15레벨까지 키우므로(2026-12-31 사용자) 낮은 레벨의 차속·버충으로 바꾸면 투력이 줄어듦 → 줄어든 투력까지 넣어 이길 확률이 가장 오르는 것 하나.
     레벨 = 지금 누군가 끼고 있는 것 중 가장 높은 레벨(모르면 차속 3, 버충 3·7). 더 키워야 하는 추천(up)은 그만큼 더 좋을 때만. 레벨마다 끼울 수 있는 인원(CBN)을 넘기지 않음 */
  function cubeOf(D, foe, df, c0, run, b0) {
    const O = D.map((x) => (c0.X.has(canon(x)) ? null : c0.me.get(canon(x)))), own = { c: 0, q: 0 }; c0.me.forEach((o) => { if (o.cb === 'c' || o.cb === 'q') own[o.cb] = Math.max(own[o.cb], o.x[5] || 1); }); if (b0.f === null) return null;
    const LV = { c: own.c >= 3 ? [own.c] : own.c ? [own.c, 3] : [3], q: own.q >= 7 ? [own.q] : own.q ? [own.q, 7] : [3, 7] }, eff = (o, c, l) => ({ p: o.x[3] + (c === 'c' ? [1, 2, 2][cbLv(l)] : 0), q: c === 'q' ? [2.33, 3.5, 4.66][cbLv(l)] : 0 });
    const mk = (L, lv) => { const m = new Map(c0.me); L.forEach((y) => { const o = m.get(canon(y.x)), l = lv[y.c], d = o.w ? Math.max(-0.5 * o.w, cbPow(o.x, o.w, l)) : 0; y.d = d; m.set(canon(y.x), Object.assign({}, o, eff(o, y.c, l), o.w ? { w: o.w + d, r: o.r * (o.w + d) / o.w } : {})); }); return Object.assign({}, c0, { me: m, tmp: 1, k: c0.k + '!cb' + lv.c + '.' + lv.q + L.map((y) => canon(y.x) + y.c).join() }); };
    const C = [];
    LV.c.forEach((lc) => LV.q.forEach((lq) => {
      const lv = { c: lc, q: lq }, up = { c: lc > own.c, q: lq > own.q }, best = [];
      const opt = D.map((x, i) => { const o = O[i], n = E.get(x), R = [null]; if (!o) return R; const t = { c094: 120, c262: 90 }[n.id] || 60, ch = isCh(n), z = (c) => { const e = eff(o, c, lv[c]); return (ch && chF(e.p, t) !== chF(o.p, t)) || e.q !== o.q; }; ['c', 'q'].forEach((c) => { if ((c === 'q' || ch) && !(o.cb === c && (o.x[5] || 1) >= lv[c]) && z(c)) R.push({ x, c }); }); return R; });
      const go = (i, L) => {
        if (i === 5) {
          if (!L.length) return; const n = { c: 0, q: 0 }; D.forEach((x, j) => { const y = L.find((z) => z.x === x), c = y ? y.c : O[j] && O[j].cb; if (c === 'c' || c === 'q') n[c]++; }); if (n.c > CBN[lc] || n.q > CBN[lq]) return;
          const U = ['c', 'q'].filter((c) => up[c] && L.some((y) => y.c === c)).length; if ((lc !== LV.c[0] && !L.some((y) => y.c === 'c')) || (lq !== LV.q[0] && !L.some((y) => y.c === 'q'))) return; /* 같은 것을 두 번 세지 않게 */
          const c = mk(L, lv), b = bdWith(c, () => btK(D, foe, df)), f = b ? b0.f - b.full : 0, d = L.reduce((a, y) => a + y.d, 0), k = L.length; if (f > 0 && (!best[k] || f > best[k].f || (f === best[k].f && d > best[k].d))) best[k] = { L: L.map((y) => Object.assign({}, y)), f, d, c, U }; return;
        }
        opt[i].forEach((y) => go(i + 1, y ? L.concat(Object.assign({}, y)) : L));
      }; go(0, []);
      best.forEach((y) => { y.L.forEach((z) => { z.lv = lv[z.c]; z.up = up[z.c]; }); C.push(y); });
    }));
    const ln = (c) => (foe ? bdWith(c, () => (df ? -1 : 1) * bdLn(...(df ? [foe, D] : [D, foe]))) : 0), l0 = ln(c0), w0 = D.reduce((a, x, i) => a + ((O[i] && O[i].w) || c0.mw || 0), 0);
    C.sort((a, b) => (b.f - 2 * b.L.length - 4 * b.U) - (a.f - 2 * a.L.length - 4 * a.U)); C.length = Math.min(C.length, 8);
    C.forEach((y) => { const r = run(y.c); y.z = 0; if (foe) { const lost = w0 ? Math.max(0, -y.d / w0 - Math.max(0, l0 - ln(y.c))) : 0; y.z = r.p - b0.p - r.p * (1 - r.p) * BDB * lost; } /* 상대를 연동하지 않으면 잘 키운 덱의 투력이 줄어도 확률에 안 들어가므로 여기서 뺌 */ y.s = foe ? y.z * 100 - 0.5 * (y.L.length - 1) - y.U : y.f - 2 * y.L.length - 4 * y.U + (w0 ? 100 * y.d / w0 : 0); });
    return C.filter((y) => y.s > 0 && (!foe || Math.round((b0.p + y.z) * 100) > Math.round(b0.p * 100))).sort((a, b) => b.s - a.s || a.L.length - b.L.length)[0] || null;
  }
  function growOf(D, Q, df, ns) {
    return bdAs(df ? 'd' : 's', () => {
      const M = bdMe(), c0 = bdNow(), foe = Q && Q.length === 5 && Q.every((x) => E.get(x)) ? Q : null; if (!c0 || !M.m.size) return null; const pr = () => (!foe ? null : df ? 1 - vsCalc(foe, D).p : vsCalc(D, foe).p), run = (c) => bdWith(c, () => { const b = btK(D, foe, df); return { f: b ? b.full : null, p: pr() }; }), b0 = run(c0), out = [];
      const tr = (x, t, h, o) => { const k = canon(x), m = new Map(c0.me); m.set(k, Object.assign({}, c0.me.get(k), o)); const r = run(Object.assign({}, c0, { me: m, tmp: 1, k: c0.k + '!' + k + JSON.stringify(o) })), y = { x, t, h, f: b0.f === null || r.f === null ? 0 : b0.f - r.f, p: foe ? Math.round(r.p * 100) - Math.round(b0.p * 100) : 0, z: foe ? r.p - b0.p : 0 }; return y; };
      D.forEach((x) => {
        const n = E.get(x), k = canon(x), o = c0.me.get(k); if (!o || c0.X.has(k)) return; const s = o.x[8], w = GRW.get(k), pc = o.cb === 'c' ? o.p - o.x[3] : 0;
        if (isCh(n)) { const b = CHB.map((v) => v - pc).filter((v) => v > o.x[3] && v <= o.x[3] + 11).map((v) => tr(x, '차지 속도', o.x[3] + '% → <b>' + v + '%</b>', { p: v + pc })).find((y) => y.f > 0); if (b && b.p >= 0) out.push(b); }
        if (s && w && w.sk && w.sk.some((v, i) => v > s[i])) { const t = s.map((v, i) => Math.max(v, w.sk[i] || 0)), B = cpMul(o.x, cbOn(o.x)), u = 1 + (0.01 * (t[0] + t[1] - s[0] - s[1]) + 0.02 * (t[2] - s[2])) / B, y = tr(x, '스킬', s.join('·') + ' → <b>' + t.join('·') + '</b>', { r: o.r * u, w: o.w * u }); y.sk = 1; out.push(y); }
        if (o.w && o.r < 0.92) { const q = o.x[11], G = [o.x[10] < 4 && '오버로드 ' + (4 - o.x[10]) + '부위 부족', q && q.some((v) => v < 5) && '장비 강화 부족', !o.x[9] && '소장품 없음'].filter(Boolean).slice(0, 2); if (G.length) out.push(tr(x, I_CP, numK(o.w) + ' → <b>' + numK(M.ref) + '</b><small>' + G.join(' · ') + '</small>', { r: 1, w: M.ref })); }
      });
      if (M.cu) { const C = cubeOf(D, foe, df, c0, run, b0); if (C) out.push({ t: '큐브', cs: C.L, f: C.f, d: C.d, p: foe ? Math.round((b0.p + C.z) * 100) - Math.round(b0.p * 100) : 0, z: C.z }); }
      if (foe && !df && !ns) { const s = vsSwap(D, foe, b0.p); if (s) { const f = btK(s.Z, foe, df), p = Math.round(s.q * 100) - Math.round(b0.p * 100); out.push({ x: s.y, to: s.x, t: '교체', h: '<b>' + esc(nm4(s.x)) + '</b>', f: f && b0.f !== null ? b0.f - f.full : 0, p, z: s.q - b0.p }); } }
      const O = out.filter((y) => y.p > 0 || y.f > 0 || y.sk).sort((a, b) => b.p - a.p || b.f - a.f || b.z - a.z), k = O.findIndex((y) => y.cs); return (k > 4 ? O.slice(0, 4).concat(O[k]) : O).slice(0, 5); /* 큐브는 돈이 안 드는 일이라 늘 보임 */
    });
  }
  function growHtml(D, Q, df, ns) {
    const M = bdMe(), L = growOf(D, Q, df, ns), lk = !M.m.size || !M.cu ? '<button type="button" class="lk" data-grme>' + (M.m.size ? '다시 연동하면 큐브까지 계산합니다' : '내 계정 연동하기') + '</button>' : ''; if (!L) return lk;
    return (L.length ? L.map((y) => '<div class="gw' + (y.cs ? ' cs' : '') + '">' + '<span class="im">' + (y.cs ? y.cs.map((z) => '<span class="cq">' + mini(z.x) + '<small>' + cbImg(z.c === 'c' ? 5 : 7) + '<b>' + (z.c === 'c' ? '차속' : '버충') + '</b>' + '<i' + (z.up ? ' class="up"' : '') + '>Lv.' + z.lv + '</i>' + '</small></span>').join('') : mini(y.x)) + (y.to ? '<i>→</i>' + mini(y.to) : '') + '</span><span class="gl' + (y.t === I_CP ? ' cp' : '') + '"><em>' + y.t + '</em>' + (y.cs ? '' : '<span>' + y.h + '</span>') + '</span><span class="gn">' + (y.p > 0 ? '<b>+' + y.p + '%p</b>' : '') + (y.f > 0 ? '<' + (y.p > 0 ? 'small' : 'b') + '>' + y.f + 'f 빨라짐</' + (y.p > 0 ? 'small' : 'b') + '>' : '') + (y.cs && Math.round(y.d) ? '<small>' + I_CP + (y.d > 0 ? '+' : '−') + numK(Math.abs(Math.round(y.d))) + '</small>' : '') + '</span></div>').join('') : '<p class="lg-none">더 키워도 거의 달라지지 않습니다</p>') + lk;
  }
  /* 펼칠 때만 계산. L = [[내 덱, 상대 덱, 방어 쪽인지, 이름, 1 교체 빼기(위에 이미 있음) · 2 투력 비교도 넣기], …] */
  let GRO = true, GRD = false; const growFill = (s) => s.split('/').map((z) => { const [d, q, f, t, k] = z.split('|'), D = d.split(','), Q = q ? q.split(',') : null; return (t ? '<h4>' + esc(t) + '</h4>' : '') + (k === '2' ? bdFact(D, Q, !!+f) : '') + growHtml(D, Q, !!+f, k === '1'); }).join('');
  const growD = (L, t) => { if (!isPro()) return ''; L = L.filter((x) => x[0].length === 5 && x[0].every((y) => E.get(y))); if (!L.length) return ''; const s = L.map(([d, q, f, n, k]) => [d.join(), q ? q.join() : '', f ? 1 : 0, n || '', k || ''].join('|')).join('/'); return '<details class="lg-dt gwd" data-grw="' + esc(s) + '"' + ((L[0][4] === 2 ? GRD : GRO) ? ' open' : '') + '><summary>' + (t || '육성 추천') + '</summary><div class="lg-gw"></div></details>' /* 펼쳐져 있으면 화면에 나온 뒤 toggle 때 채움(dtFill) */; };
  function vsFlow(A, B, p, NM) {
    const V = vsPlan(A, B); if (!V) return []; const TT = skT(V), { D, R, K, sec, imm } = V, meet = TT.meet, out = [], nm = (s, x) => '<b class="' + 'ab'[s] + '">' + esc(nm4(x)) + '</b>', nj = (s, x, a, b) => nm(s, x) + jo(nm4(x), a, b), js = (s, L, a, b) => { const U = [...new Set(L)]; return U.map((x) => nm(s, x)).join('·') + jo(nm4(U[U.length - 1]), a, b); }, side = (s) => (NM ? NM[s] : VSN[s] + ' 덱'), late = (z) => nm(z.s, z.x) + '의 ' + z.n + '버스트가 ' + (Math.max(1, Math.round(z.dl / 6)) / 10).toFixed(1) + '초 늦어집니다';
    /* 시작할 때 걸리는 것: 한 덱에 둘까지 */
    const OP = [['undy', /^전투 시작: 자신/, (s, x, d) => nj(s, x, '이', '가') + ' ' + sec(d, 9) + '초 불굴을 켜고 시작합니다'], ['inv', /^맞을 때/, (s, x, d) => nj(s, x, '이', '가') + ' 처음 맞으면 ' + sec(d, 3) + '초 동안 무적이 ' + (vpOf(x).cl ? '되고 기절도 막습니다' : '됩니다')], ['share', /^전투 시작/, (s, x) => { const L = linkOf(D[s], x); return nj(s, x, '이', '가') + ' 공격력이 높은 아군 2명과 대미지를 나눠 맞습니다' + (L.length ? '(예상: ' + L.map((y) => nm(s, y)).join('·') + ')' : ''); }], ['taunt', /^전투 시작/, (s, x) => nj(s, x, '이', '가') + ' 시작하자마자 상대 전체를 도발합니다'], ['purge', /발마다/, (s, x) => nj(s, x, '이', '가') + ' 공격력이 높은 상대 2명의 버프를 지웁니다' + ((L) => (L = L.filter((y) => (E.get(y) || {}).c === 1), (L.length ? '(예상: ' + L.map((y) => nm(1 - s, y)).join('·') + ')' : '') + (TT.link[1 - s] ? '. ' + nm(1 - s, TT.link[1 - s].j) + '의 대미지 분담도 끊깁니다' : '')))(linkOf(D[1 - s], x))], ['decoy', /^전투 시작/, (s, x) => nj(s, x, '이', '가') + ' 디코이를 세웁니다'], ['hp', /^전투 시작: 전격/, (s, x, d) => (D[s].some((y) => canon(y) !== canon(x) && (E.get(y) || {}).e === 4 && (E.get(y) || {}).w === 'AR') ? nj(s, x, '이', '가') + ' 전격 소총 아군의 최대 체력을 ' + Math.round(+(/([\d.]+)%/.exec(d) || [])[1]) + '% 늘립니다' : '')]];
    D.forEach((X, s) => { const L = []; OP.forEach(([k, re, fn]) => X.forEach((x) => tgOf(x).filter((t) => t[0] === k).forEach((t) => { const d = t.slice(1).find((y) => re.test(y)), h = d && !L.some((y) => y.x === x) && fn(s, x, d); if (h) L.push({ x, k, h }); }))); const Q = L.slice(0, 2); if (Q.length) out.push({ f: 0, s, i: Q.some((q) => q.k === 'purge') ? 5 : 2, t: Q.map((q) => q.h).join('. '), G: Q.map((q) => [q.x, q.k]) }); });
    { const d = R[0].full - R[1].full, s = d < 0 ? 0 : 1, r = R[s], sum = D[s].map((x, i) => { const n = E.get(x); return [x, shots((n && n.id || x).replace('treasure', ''), i, !!s).reduce((a, e) => a + (e[0] <= r.full ? e[1] : 0), 0)]; }).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]); out.push(Math.abs(d) > NEARF ? { f: r.full, s, t: js(s, sum, '이', '가') + ' 게이지를 빨리 채워 ' + side(s) + '이 <b>' + Math.abs(d) + 'f</b> 먼저 버스트를 켭니다', G: sum.map((x) => [x]) } : { f: Math.min(R[0].full, R[1].full), s: 2, t: '두 덱이 거의 같은 때에 버스트를 켭니다', G: [] }); }
    /* 두 덱 사이에서만 생기는 상성(js/arena-notes.js 의 vs). 둘까지 */
    { const C = D.map((X) => X.map(canon)), L = []; VSL.forEach((r) => [0, 1].forEach((s) => { const a = C[s], b = C[1 - s], z = r.any.find((c) => b.indexOf(c) >= 0); if (!z || !r.all.every((c) => a.indexOf(c) >= 0) || r.no.some((c) => a.indexOf(c) >= 0) || r.fno.some((c) => b.indexOf(c) >= 0)) return; const w = r.g === 'a' ? s : 1 - s, x = D[1 - s][b.indexOf(z)], q = D[s][a.indexOf(r.all[0])]; L.push({ f: 0, m: 1, i: 6, s: w, t: esc(r.t).replace('{0}', nm(1 - s, x)), G: [[q], [x]] }); })); out.push(...L.slice(0, 2)); }
    /* 시뮬레이션 한 판: SD = 쓰러진 때, by = 그 니케의 버스트에 쓰러진 상대, used = 이미 적은 니케 */
    const SM = smShow(A, B, p), used = [], SE = SM ? SM.f : 1e9, SD = (s, x) => (SM ? SM.dead[s][D[s].indexOf(x)] || 1e9 : 1e9), hitBy = (q) => { const c = SM.L.find((e) => e.k === 'cast' && e.s === q.s && e.x === q.x), o = 1 - q.s; return !c ? [] : D[o].filter((x) => SM.L.some((e) => e.k === 'dead' && e.s === o && e.x === x && e.by === q.x && e.f >= c.f && e.f <= c.f + 40)); };
    const dn = [1e9, 1e9]; /* 막을 것 없이 전체 공격을 맞은 때: 그 뒤의 버스트는 살아남아야 켤 수 있음 */
    K.forEach((q) => {
      const C0 = SM && SM.L.find((e) => e.k === 'cast' && e.s === q.s && e.x === q.x), qf = C0 ? C0.f : q.f; if (SM && !C0) return; /* 켜기 전에 끝났거나 쓰러짐 */
      const o = 1 - q.s, F = K.filter((z) => z.s === o && z.k), nx = F.find((z) => z.n === 3) || F[F.length - 1], t3 = K.find((z) => z.s === q.s && z.n === 3), me = nj(q.s, q.x, '이', '가'), foe = () => nm(o, nx.x) + '의 ' + nx.n + '버스트', P = [], X2 = []; let ic = null, im = 1, rc = '';
      const get = (k) => (q.T.get(k) || [])[0] || '', pc = (d) => Math.round(+(/([\d.]+)%/.exec(d) || [])[1]);
      if (q.k) { const m = meet(q), d = get('slash') || get('snipe'), am = q.k === 'P' ? TT.aim(q) : null, z3 = K.find((z) => z.s === o && z.n === 3), H = []; ic = q.k === 'N' ? 'slash' : q.k === 'P' ? 'snipe' : null;
        /* 즉사급 = 일섬 1,300% 이상, 한 명 공격 2,500% 이상 */
        let h = q.k === 'N' ? (/범위/.test(d) ? ' 여러 상대에게 즉사급 대미지를 넣습니다' : pc(d) >= 1300 ? ' 상대 전체에게 즉사급 대미지를 넣습니다' : /방어 무시/.test(d) ? ' 방어력을 무시하는 일섬으로 상대 전체를 공격합니다' : ' 일섬으로 상대 전체를 공격합니다')
          : q.k === 'P' ? (/화력형/.test(d) ? ' 상대 화력형 2명을 저격합니다' : (/공격력 높은/.test(d) ? ' 공격력이 가장 높은 상대' : /체력 높은/.test(d) ? ' 체력이 가장 높은 상대' : ' 상대 한 명') + (pc(d) >= 2500 ? '에게 즉사급 대미지를 넣습니다' : /체력 높은|공격력 높은/.test(d) ? '를 저격합니다' : '을 저격합니다')) : ' 3버스트를 켜고 10초 동안 집중 공격합니다';
        if (get('stun') && /적 전체/.test(get('stun'))) { const z = K.find((y) => y.late === q); h = ' 상대 전체를 ' + sec(get('stun'), 1) + '초 기절시킵니다' + (z ? '. ' + late(z) : ''); ic = 'stun'; im = z ? 9 : 3; if (z) X2.push(z.x); }
        if (ic !== 'stun') { im = q.k === 'D' ? 2 : 7; if (q.k !== 'D') rc = scOf(V, q);
          /* 기절만 아니었으면 막았을 보호 스킬 */
          const PK = ['inv', 'undy', 'share', 'dr'], lp = K.find((z) => z.s === o && z.dl && z.f > q.f + 20 && z.f - z.dl <= q.f + 20 && PK.some((y) => z.T.has(y))); if (lp && !m.all) { H.push('기절 때문에 ' + nm(o, lp.x) + '의 ' + ((t) => t + jo(t, '이', '가'))(TAGS[PK.find((y) => lp.T.has(y))][0]) + ' 늦습니다'); im = 10; X2.push(lp.x); }
          if (am && am.t) H.push('하지만 도발한 ' + nj(o, am.t.x, '이', '가') + ' 대신 맞습니다');
          if (m.all) H.push(q.k === 'D' ? nm(o, m.all.x) + '의 무적이 켜져 있는 동안은 대미지가 들어가지 않습니다' : nm(o, m.all.x) + '의 무적에 막힙니다');
          else { if (m.once) H.push(nj(o, m.once.x, '은', '는') + ' 불굴로 한 번 버팁니다'); else {
            if (m.soft) H.push(m.soft.k === 'share' ? (TT.link[o] && canon(TT.link[o].j) === canon(m.soft.x) ? nj(o, m.soft.x, '과', '와') + ' 연결된 니케들이' : nm(o, m.soft.x) + '의 버스트로 모두가') + ' 대미지를 나눠 맞습니다' : nm(o, m.soft.x) + '의 버스트로 대미지가 줄어듭니다');
            if (m.one) { const U = TT.cand[o]; H.push(U.length === 1 ? nj(o, U[0], '은', '는') + ' ' + nm(o, m.one.x) + '의 불굴로 버팁니다' : nm(o, m.one.x) + '의 불굴을 받은 한 명은 쓰러지지 않습니다'); }
            if (m.self.length) H.push(js(o, m.self.map((w) => w.x), '은', '는') + ' ' + AK[m.self[0].k] + jr(AK[m.self[0].k]) + ' 버팁니다');
            if (m.cls) H.push((q.k === 'N' && hvy(q)) || (q.k === 'P' && pc(d) >= 2500) ? '방어형도 한 번에 쓰러지면 ' + nm(o, m.cls.x) + '의 무적이 켜지지 않습니다' : nm(o, m.cls.x) + '의 무적이 켜지면 방어형은 살아남습니다'); }
            const SH = SM && q.k !== 'D' ? hitBy(q) : null; if (SH && SH.length) { SH.forEach((x) => used.push([o + x, qf])); const mn = SH.some((x) => z3 && canon(x) === canon(z3.x)) && q.f < z3.f; im = mn ? 10 : 8; const DF = m.cls && !m.all && SH.find((x) => (E.get(x) || {}).c === 2); H.length = DF ? 0 : Math.min(H.length, 1); H.push(DF ? nj(o, DF, '이', '가') + ' 한 번에 쓰러져 ' + nm(o, m.cls.x) + '의 무적이 켜지지 않습니다' : js(o, SH, '이', '가') + (mn && SH.length < 2 ? ' 3버스트를 쓰기 전에' : '') + ' 쓰러집니다'); X2.push(SH[0]); }
            else if (!H.length && q.k !== 'D' && SM) { im = 5; H.push('한 번에 쓰러지는 상대는 없습니다'); }
            else if (!H.length && q.k !== 'D') { const b4 = z3 && q.f + 20 < z3.f && (!am || am.L.some((x) => canon(x) === canon(z3.x))); im = b4 ? 10 : 5; if (b4) X2.push(z3.x);
              H.push(b4 ? '상대에게 막을 스킬이 없어 ' + (q.k === 'N' ? nm(o, z3.x) + '의 3버스트 전에 여럿이 쓰러질 수 있습니다' : nj(o, z3.x, '이', '가') + ' 3버스트를 쓰기 전에 쓰러질 수 있습니다') : am && z3 && q.f + 20 < z3.f ? '상대에게 막을 스킬이 없어 ' + nj(o, am.L[0], '이', '가') + ' 먼저 쓰러질 수 있습니다' : z3 && z3.f >= q.f - NEARF && q.n === 3 ? '상대에게 막을 스킬은 없지만 두 덱의 3버스트가 비슷한 때에 나옵니다' : z3 ? '상대에게 막을 스킬은 없지만 ' + nm(o, z3.x) + '의 3버스트가 먼저 나옵니다' : '상대에게 막을 스킬이 없어 여럿이 쓰러질 수 있습니다'); if (q.k === 'N') dn[o] = Math.min(dn[o], q.f); } } }
        P.push(me + h, ...(H.length > 2 ? [H[0], H[H.length - 1]] : H)); }
      else { const inv = get('inv'), un = get('undy'), st0 = get('stun'), sh = get('share'), dr = get('dr'), ta = get('taunt'), hp = get('hp'), he = get('heal'), rv = get('rev'), big = (d, v) => /아군 전체/.test(d) && +(/([\d.]+)%/.exec(d) || [])[1] >= v, cut = (d, w) => { const e = q.f + sec(d, 10) * 60; if (nx && nx.f + 20 >= q.f && nx.f + 20 <= e) P.push(foe() + ' 대미지가 ' + w); };
        if (/아군 전체/.test(inv)) { ic = 'inv'; const e = q.f + sec(inv, 3) * 60; P.push(me + ' 아군 전체에게 ' + sec(inv, 3) + '초 무적을 겁니다'); if (nx) P.push(nx.f + 20 < q.f ? foe() + '가 먼저 나와 막지 못합니다' : nx.f + 20 <= e ? (nx.k === 'D' ? foe() + '가 켜진 뒤 ' + (Math.round((e - nx.f) / 6) / 10).toFixed(1) + '초를 막습니다' : foe() + '를 막아 냅니다') : foe() + '가 나오기 전에 끝납니다'); }
        else if (/1기/.test(un)) { ic = 'undy'; const u = t3 && t3.x, Z = TT.to[q.s], w = sec(un, 10) + '초 불굴을 겁니다'; P.push(!Z && TT.cand[q.s].length === 1 && canon(TT.cand[q.s][0]) !== canon(q.x) ? me + ' ' + nm(q.s, TT.cand[q.s][0]) + '에게 ' + w : Z ? me + (Z.length > 1 ? ' 대미지를 나눠 맞는 ' + js(q.s, Z, '', '') + ' 중 최대 체력이 낮은 쪽에게 ' : ' ' + nm(q.s, Z[0]) + '에게 ') + w : me + ' 체력이 가장 낮은 아군에게 ' + w); if (!Z && u && canon(u) !== canon(q.x) && TT.cand[q.s].length > 1) P.push(nj(q.s, u, '이', '가') + ' 받아야 유리합니다'); }
        else if (sh) { ic = 'share'; P.push(/전체/.test(sh) ? nm(q.s, q.x) + '의 버스트로 아군 모두가 대미지를 나눠 맞습니다' : me + ' 공격력이 높은 아군 2명의 대미지를 나눠 맞습니다'); cut(sh, '나뉩니다'); }
        else if (big(dr, 15)) { ic = 'dr'; P.push(me + (ta ? ' 상대 전체를 도발하고' : '') + ' 아군이 받는 대미지를 ' + pc(dr) + '% 줄입니다'); cut(dr, '줄어듭니다'); }
        else if (get('wind')) { ic = 'wind'; P.push(me + ' 아군이 받는 풍압 대미지를 ' + pc(get('wind')) + '% 줄입니다'); if (nx && (E.get(nx.x) || {}).e === 2) { if (nx.f + 20 < q.f) P.push(foe() + '가 먼저 나와 막지 못합니다'); else cut(get('wind'), '크게 줄어듭니다'); } }
        else if (st0) { ic = 'stun'; const all = /전체/.test(st0), Z = K.filter((y) => y.s === o && y.f > q.f && y.f <= q.f + 70), im1 = (y) => imm(o, y.x, q.f + 10), z = Z.find((y) => im1(y) === false) || Z.find((y) => im1(y) === null), zi = !z && Z.find((y) => im1(y)); P.push(me + ' 상대 ' + (all ? '전체를 ' : '2명을 무작위로 ') + sec(st0, 1) + '초 기절시킵니다'); const L8 = K.find((y) => y.late === q) || z; if (L8) { P.push(L8.dl ? late(L8) : nj(o, L8.x, '이', '가') + ' 걸리면' + (/무작위/.test(st0) ? '(40%)' : '') + ' ' + (altB(V, L8) ? nj(o, altB(V, L8), '이', '가') + ' 대신 ' + L8.n + '버스트를 켭니다' : L8.n + '버스트가 늦어집니다') + (im1(L8) === null ? '. 무적이 켜져 있으면 걸리지 않습니다' : '')); X2.push(L8.x); im = 8; } else if (zi) P.push(nj(o, zi.x, '은', '는') + ' 무적이 켜져 있어 걸리지 않습니다'); }
        else if (rv) { ic = 'rev'; P.push(me + (tagL(q.x, 'rev', /쓰러졌을 때/) ? ' 아군 3명 이상이 쓰러졌으면 모두 되살립니다' : ' 쓰러진 아군을 되살립니다')); if (tagL(q.x, 'stun', /이하일 때/)) P.push(nm(q.s, q.x) + '의 체력이 30% 아래면 상대 전체가 1초 기절합니다'); }
        else if (/적 전체/.test(ta)) { ic = 'taunt'; P.push(me + ' 상대 전체를 도발합니다'); if (t3 && canon(t3.x) !== canon(q.x)) P.push(nm(q.s, t3.x) + ' 대신 공격을 받아 냅니다'); }
        else if (big(hp, 30)) { ic = 'hp'; P.push(me + ' 아군 전체의 최대 체력을 ' + pc(hp) + '% 늘립니다'); }
        else if (big(he, 30)) { ic = 'heal'; P.push(me + ' 아군 전체의 체력을 크게 채웁니다'); } }
      if (!P.length) return; out.push({ f: qf, s: q.s, i: im, r: rc, t: (!SM && q.f > dn[q.s] + 20 ? '살아남으면 ' : '') + P.join('. '), G: [[q.x, ic]].concat([...new Set(X2)].slice(0, 1).map((x) => [x, null, 1])) });
    });
    /* 두 덱이 모두 블랑: 불굴이 끝나는 때 */
    if (TT.mu && (!SM || SE > TT.und[1 - TT.mu.L].f + 600 && [0, 1].every((s) => !TT.mu.n[s] || SD(s, TT.mu.a[s]) >= Math.min(TT.und[0].f, TT.und[1].f) + 594))) { const m = TT.mu, e = 1 - m.L, u = TT.und, A = m.a[m.L]; out.push({ f: u[e].f + 600, s: m.d ? m.L : 2, i: 9, t: (m.d ? nm(e, u[e].x) + '의 불굴이 ' + m.d + 'f 먼저 끝납니다. ' : '두 덱의 불굴이 동시에 끝납니다. ') + (m.ok ? '그 사이에 ' + (m.n[m.L] ? nj(m.L, A, '이', '가') + ' ' : '상대가 ') + '마무리할 수 있습니다' : m.d ? (m.n[m.L] ? nj(m.L, A, '은', '는') + ' 약 ' + (m.p.c / 60).toFixed(1) + '초에 한 번 공격해 ' : '') + '그 사이에 맞히기는 어렵습니다' : '먼저 맞히는 쪽이 유리합니다'), G: [[u[e].x, 'undy']] }); }
    if (SM) smRows(V, SM, SE, used, out, { nm, nj, js, side });
    out.sort((x, y) => x.f - y.f || (x.m || 0) - (y.m || 0) || (x.end || 0) - (y.end || 0) || x.s - y.s); { const w = winKey(V, 0, side(0), p); if (w) { out.push(w); const y = winKey(V, 1, side(1), 100 - p, w.c || {}); if (y) out.push(y); } }
    return out;
  }
  const seg = (k, L) => '<span class="ar-seg">' + L.map(([v, t]) => '<button type="button" data-rk="' + k + ':' + v + '" class="' + (RK[k] === v ? 'on' : '') + '">' + t + '</button>').join('') + '</span>';
  function vsStats() { const S = tierStats(); if (S.vs) return S.vs; const m = new Map(); S.R.forEach((r) => { const w = r.w.map(canon), l = r.l.map(canon); w.forEach((a) => l.forEach((b) => { if (a === b) return; let k = a + '>' + b, x = m.get(k); if (x) { x[0]++; x[1]++; } else m.set(k, [1, 1]); k = b + '>' + a; x = m.get(k); if (x) x[1]++; else m.set(k, [0, 1]); })); }); return (S.vs = m); }
  /* 니케 하나와 짝(같은 편)·상대(적)로 만난 니케: 판 수가 적으면 50%로 당겨 줄 세움 */
  function mates(c, foe) {
    const S = tierStats(), out = []; S.nk.forEach((o, k) => { if (k === c || k[0] === '?') return; const x = foe ? vsStats().get(c + '>' + k) : S.co.get(c < k ? c + '|' + k : k + '|' + c); if (x && x[1] >= 8) out.push({ id: o.id, x }); });
    return out.sort((a, b) => (foe ? adj(a.x) - adj(b.x) : adj(b.x) - adj(a.x)) || b.x[1] - a.x[1]);
  }
  const mini = (id) => pkCard(id, 'mn'), COLS = [['t', '티어'], ['w', '승률'], ['p', '픽률'], ['n', '판']], COLD = COLS.concat([['f', '3버스트']]);
  function nkDetail(o, c) {
    const S = tierStats(), tot = o.p.reduce((a, x) => a + x[1], 0), best = o.p.map((x, i) => [x[1] >= 5 ? adj(x) : 0, i]).sort((a, b) => b[0] - a[0])[0], row = (t, L) => (L.length ? '<div><h4>' + t + '</h4><span class="lg-ms">' + L.slice(0, 5).map((m) => '<span>' + mini(m.id) + '<small>' + pct(m.x) + '</small></span>').join('') + '</span></div>' : '');
    const D = [...S.dk.values()].filter((d) => d.k.split(',').indexOf(c) >= 0).sort((a, b) => b.n - a.n).slice(0, 3), foe = mates(c, true).filter((m) => m.x[0] / m.x[1] < 0.5);
    return '<div class="lg-dx">' + nkTips(c) + (st.tg || !tgOf(o.id).length ? '' : '<div class="w"><h4>스킬</h4>' + tgHtml(o.id, 1) + '</div>') + (tot ? '<div><h4>포지션 승률</h4><span class="lg-ps">' + o.p.map((x, i) => '<span class="' + (best[0] && best[1] === i ? 'b' : '') + '"><b>P' + (i + 1) + '</b><i style="--h:' + Math.round(x[1] / tot * 100) + '%"></i>' + (x[1] ? pct(x) : '-') + '<small>' + x[1] + '판</small></span>').join('') + '</span></div>' : '')
      + row('함께 쓰면 좋은 니케', mates(c, false)) + row('상대하기 어려운 니케', foe)
      + (D.length ? '<div class="w"><h4>많이 쓰는 덱</h4><span class="lg-dd">' + D.map((d) => '<button type="button" class="lg-gb" data-rkd="' + esc(d.k) + '"' + dmA(d.deck) + '>' + miniDeck(d.deck) + '<small>' + pct([d.w, d.n]) + ' · ' + d.n + '판</small></button>').join('') + '</span></div>' : '') + '</div>';
  }
  /* ---------- 버스트 프레임 비교: 이 덱과 고른 상대 덱의 충전 과정을 같은 시간축에 그림(nikke.top 방식) ----------
     상대 = 누른 덱 → 검색한 상대 덱 → 상대하기 어려운 덱 → 쉬운 덱 → 지금 핫한 덱. 티어 탭에서 '방어'를 보고 있으면 이 덱이 방어 */
  const FR = { k: '', d: null };
  const frSet = (k) => { if (FR.k !== k) { FR.k = k; FR.d = null; } };
  /* 분석 표의 '버스트' 칸: 공격할 때 마지막(3) 버스트가 켜지는 프레임 */
  const b3Of = (o) => bdMute(() => { const S = tierStats(), M = S.b3 || (S.b3 = new Map()), df = RK.s === 'd', k = (df ? 'd' : '') + o.k; if (!M.has(k)) { const f = popular(2).find((c) => c.k !== o.k), r = burstTime(o.deck, f && f.deck, df); M.set(k, r && r.cast.length ? r.cast[r.cast.length - 1].f : 0); } return M.get(k); });
  function frChart(A, B, ra, rb, nm) {
    const mx = Math.max(...[ra, rb].map((r) => Math.max(r.full, ...r.cast.map((c) => c.f)))) + 14, X = (f) => (f / mx * 100).toFixed(2) + '%', W = Math.min(1080, innerWidth) - (innerWidth > 600 ? 210 : 138), gp = innerWidth > 600 ? 46 : 31, tt = 32 / mx * W < (innerWidth > 600 ? 46 : 29), has = (id) => A.concat(B).some((x) => { const n = E.get(x); return n && n.id.replace('treasure', '') === id; });
    const dots = (F, to) => { let p = -9; return F.filter((f) => f <= to && (f - p >= 4) && ((p = f), 1)).map((f) => '<i data-f="' + f + '" style="left:' + X(f) + '"></i>').join(''); }, bar = (a, b) => '<u style="left:' + X(a) + ';width:' + ((b - a) / mx * 100).toFixed(2) + '%"></u>';
    const side = (D, r, c, t) => D.map((x, i) => { const F = (r.rows[i] || []).filter((f) => f <= r.full); return '<div class="r c' + i + '" data-n="' + esc(nameOf(x)) + '"><span>' + esc(nameOf(x)) + '</span><span class="t">' + (F.length ? bar(F[0], F[F.length - 1]) + dots(F, r.full) : '') + '</span></div>'; }).join('')
      + '<div class="r sum ' + c + '" data-n="' + (t[0] === '<' ? VSN['ab'.indexOf(c)] : t) + '"><span>' + t + '<small>' + r.full + 'f 충전</small></span><span class="t">' + bar(r.all[0], r.full) + dots(r.all, r.full) + (r.cast.length ? bar(r.cast[0].f, r.cast[r.cast.length - 1].f) : '') + r.cast.map((q, j) => (tt ? '<i data-f="' + q.f + '" data-n="' + esc(nameOf(q.id)) + ' ' + q.b + '버스트" style="left:' + X(q.f) + '"></i>' : '') + '<b style="left:' + (tt ? 'calc(clamp(' + gp * r.cast.length / 2 + 'px,' + X((r.cast[0].f + r.cast[r.cast.length - 1].f) / 2) + ',100% - ' + (gp * r.cast.length / 2 - 8) + 'px) + ' + (j - (r.cast.length - 1) / 2) * gp + 'px)' : X(q.f)) + '" data-f="' + q.f + '" data-n="' + esc(nameOf(q.id)) + ' ' + q.b + '버스트">' + mini(q.id).replace(/ title="[^"]*"/, '') + '<em>' + q.f + 'f</em></b>').join('') + '</span></div>';
    const V = RLN.filter((r, i) => i % 2 === 0 && r[0] <= mx).map((r) => ['rl', r[0], r[1]]); if (has('c280')) V.push(['ev', 108, '로산나']); if (has('c513')) V.push(['ev', 208, '머메이드 기절']);
    const T = []; for (let f = 0; f <= mx; f += 40 / mx * W < 27 ? 80 : 40) T.push('<i style="left:' + X(f) + '">' + f + '</i>');
    return '<div class="lg-fc' + (tt ? ' tt' : '') + '"><div class="ln">' + V.filter((v) => v[1] <= mx).map(([c, f, t]) => '<i class="' + c + '" style="left:' + X(f) + '"><b>' + t + '</b></i>').join('') + '<i class="a" style="left:' + X(ra.full) + '"></i><i class="b" style="left:' + X(rb.full) + '"></i></div>' + side(A, ra, 'a', nm === VSN ? VSI(0) : nm ? nm[0] : '이 덱') + '<hr>' + side(B, rb, 'b', nm === VSN ? VSI(1) : nm ? nm[1] : '상대') + '<div class="r ax"><span>프레임</span><span class="t">' + T.join('') + '</span></div></div>';
  }
  /* 점에 커서를 대거나 누르면 몇 프레임인지: 그 줄에서 가장 가까운 점 */
  function frTip(e) {
    const r = e.target.closest && e.target.closest('.lg-fc .r'), w = document.getElementById('lg-tip'), off = () => { if (w) w.hidden = true; }; if (!r) return off();
    let b = e.target.closest('.t>b'), d = b ? 0 : PHONE ? 18 : 12; r.querySelectorAll('[data-f]').forEach((x) => { const q = x.getBoundingClientRect(), D = Math.max(0, Math.abs(q.left + q.width / 2 - e.clientX) - (x.tagName === 'B' ? q.width / 2 : 0)); if (D < d) { d = D; b = x; } }); if (!b) return off();
    const t = w || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'lg-tip' })), q = (b.querySelector('.ar-pk') || b).getBoundingClientRect(); t.textContent = (b.dataset.n || r.dataset.n) + ' ' + b.dataset.f + 'f'; t.hidden = false; t.style.top = q.top - 6 + 'px'; t.style.left = Math.max(t.offsetWidth / 2 + 4, Math.min(innerWidth - t.offsetWidth / 2 - 4, q.left + q.width / 2)) + 'px';
  }
  ['pointermove', 'pointerdown'].forEach((k) => document.addEventListener(k, frTip, { passive: true })); window.addEventListener('scroll', () => { const t = document.getElementById('lg-tip'); if (t) t.hidden = true; }, { passive: true, capture: true });
  /* 이 덱(k)이 싸운 상대 덱 → [이긴 판, 전체 판] */
  function foesOf(k) {
    const S = tierStats(), M = S.foe || (S.foe = new Map()); if (M.has(k)) return M.get(k); const m = new Map();
    S.R.forEach((x) => { if (x.w.length !== 5 || x.l.length !== 5) return; const a = setKey(x.w), b = setKey(x.l), t = a === b ? '' : a === k ? b : b === k ? a : ''; if (!t || !S.dk.has(t)) return; const f = m.get(t) || [0, 0]; if (a === k) f[0]++; f[1]++; m.set(t, f); });
    M.set(k, m); return m;
  }
  /* 상대하기 어려운 덱(이 덱을 더 많이 이긴 덱) · 쉬운 덱(이 덱이 더 많이 이긴 덱). 많이 진(이긴) 순서로 3개씩 */
  function hardEasy(k) {
    const S = tierStats(), L = [...foesOf(k).entries()].map(([x, v]) => ({ o: S.dk.get(x), w: v[0], l: v[1] - v[0] })), top = (sg) => L.filter((x) => (x.w - x.l) * sg > 0).sort((a, b) => sg * (adj([b.w, b.w + b.l]) - adj([a.w, a.w + a.l])) || b.w + b.l - a.w - a.l).slice(0, 3);
    return { hard: top(-1), easy: top(1) };
  }
  /* 자주 쓰는 배치 한 줄 → 두 덱의 버스트 차이(크게) → 충전 그림 */
  function btHtml(deck, foe, df, side, nm) {
    const a = foe && burstTime(deck, foe, df), b = foe && burstTime(foe, deck, !df), last = (r) => r.cast[r.cast.length - 1];
    const no3 = (r, t) => (r.cast.length ? '' : '<p class="lg-fn">' + t + ': 1·2·3버스트가 모두 있어야 켜집니다</p>');
    const NG = deck.concat(foe || []).filter((x) => { const n = E.get(x); return !n || !n.g; }).map(nameOf); let h = foe ? '<p class="lg-none">' + (NG.length ? esc([...new Set(NG)].join(', ')) + '의 충전량 자료가 아직 없습니다' : '계산할 수 없는 덱입니다') + '</p>' : '', ch = '';
    if (a && b) { const d = a.cast.length && b.cast.length ? last(a).f - last(b).f : a.full - b.full, t = Math.abs(d) + 'f(' + (Math.abs(d) / 60).toFixed(1) + '초)'; h = '<p class="lg-fd' + (Math.abs(d) > NEARF ? (d < 0 ? ' g' : ' r') : '') + '">' + (Math.abs(d) > NEARF ? '<b>' + (nm ? nm[d < 0 ? 0 : 1] + ' 덱이 ' : d < 0 ? '이 덱이 ' : '상대가 ') + t + ' 먼저</b> 버스트를 켭니다' : d ? '두 덱이 비슷한 때에 버스트를 켭니다 <small>' + Math.abs(d) + 'f 차이</small>' : '두 덱이 <b>같은 때</b>에 버스트를 켭니다') + '</p>' + no3(a, nm ? nm[0] : '이 덱') + no3(b, nm ? nm[1] : '상대'); ch = frChart(deck, foe, a, b, nm); }
    return h || side ? '<div class="w lg-frw">' + side + h + (isPro() ? ch : '') + '</div>' : '';
  }
  /* 덱 자세히. foe0 = 검색한 상대 덱(이기는 덱에서 펼쳤을 때), inS = 공격 탭(어려운 덱·쉬운 덱은 티어 탭에서만, 버스트는 항상 이 덱이 공격·상대가 방어) */
  function dkDetail(o, foe0, inS, D0, near) { /* D0 = 카드에 보이는 배치, near = 비슷한 덱을 상대한 기록 */
    frSet(o.k + (foe0 ? '|' + setKey(foe0) : '')); const OD = [...o.od.values()].sort((a, b) => b.n - a.n || b.w - a.w).slice(0, 3), HE = hardEasy(o.k), hot = popular(6).find((c) => c.k !== o.k);
    const f0 = HE.hard[0] || HE.easy[0], foe = FR.d || foe0 || (f0 ? f0.o.deck : hot && hot.deck), fk = foe && foe.length === 5 ? setKey(foe) : '';
    const three = !inS && HE.hard.length + HE.easy.length > 0, list = (t, c, L) => '<div class="' + c + '"><h4>' + t + '</h4><span class="lg-dd">' + (L.length ? L.map((x) => '<button type="button" class="lg-gb' + (x.o.k === fk ? ' on' : '') + '" data-frd="' + esc(x.o.deck.join(',')) + '" aria-pressed="' + (x.o.k === fk) + '"' + dmA(x.o.deck) + '>' + miniDeck(x.o.deck) + '<small>' + (x.w ? '<b>' + x.w + '승</b>' : '') + (x.w && x.l ? ' ' : '') + (x.l ? '<b class="r">' + x.l + '패</b>' : '') + '</small></button>').join('') : '<small class="muted">기록 없음</small>') + '</span></div>';
    const od = OD.length > (three ? 0 : 1) ? '<div class="lg-od"><h4>자주 쓰는 배치</h4><span class="lg-dd">' + OD.map((q) => '<span class="lg-gb st" role="button" tabindex="0"' + dmA(q.deck) + '>' + miniDeck(q.deck) + '<small>' + pct([q.w, q.n]) + ' · ' + q.n + '판</small></span>').join('') + '</span></div>' : '';
    return '<div class="lg-dx">' + (typeOf(o.deck) ? '' : '<div class="w">' + ntLine(dkNote(o.deck)) + '</div>') + (three ? '<div class="w lg-he">' + list('상대하기 어려운 덱', 'h', HE.hard) + list('상대하기 쉬운 덱', 'e', HE.easy) + od + '</div>' : '')
      + (near || (!three && od) ? '<div class="w lg-two">' + (near || '') + (three ? '' : od) + '</div>' : '') + (inS && foe && foe.length === 5 ? flowKey(D0 || o.deck, foe, ['이 덱', '상대 덱']) : '') + btHtml(D0 || (OD.length ? OD[0].deck : o.deck), foe, !inS && RK.s === 'd', '') + ((g) => (g ? '<div class="w">' + g + '</div>' : ''))(inS ? '' : growD([[D0 || (OD.length ? OD[0].deck : o.deck), foe, !inS && RK.s === 'd']])) + '</div>';
  }
  /* 지금 고른 보기(덱/니케, 공격/방어, 정렬)대로 줄 세운 목록 */
  function rankList(S) {
    const nk = RK.v === 'n', min = RKN[RK.s], tot = 2 * (RK.s === 'n' ? S.N : S.na / 2) || 1, so = RK.o || 't', src = nk ? [...S.nk.entries()].filter(([c, o]) => { const e = E.get(o.id); return c[0] !== '?' && e && (!RK.b || e.b === +RK.b || e.b === 0); }) : [...S.dk.entries()];
    const L = src.map(([k, o]) => { const x = wn(o, RK.s); return { k, o, x, t: adj(x), w: x[0] / (x[1] || 1), p: x[1] / tot, n: x[1] }; }).filter((y) => y.n >= min || (y.n && y.k === RK.x)), mx = L.reduce((a, y) => Math.max(a, y.n), 1);
    L.forEach((y) => { if (!nk) y.f = b3Of(y.o); y.g = grade(y.x, nk ? 'n' : 'd', mx, RK.s !== 'n'); });
    return L.sort((a, b) => (so === 't' ? a.g.i - b.g.i : so === 'f' ? (a.f || 9999) - (b.f || 9999) : (b[so] || 0) - (a[so] || 0)) || b.g.s - a.g.s || b.n - a.n);
  }
  /* 태그 필터: 고른 태그를 모두 가진 덱·니케만. 덱은 줄에 보이는 태그와 유형 이름, 니케는 스킬 태그. RK.tg = 고른 태그('=' + 유형), RK.to = 고르는 칸을 폈는지 */
  const rkKeys = (y) => { if (RK.v === 'n') return tgOf(y.o.id).map((x) => x[0]); const t = typeOf(y.o.deck); return (t ? ['=' + t.id] : []).concat(dkTags(y.o).map((x) => x[0])); };
  const rkTag = (k) => { RK.tg = RK.tg.indexOf(k) >= 0 ? RK.tg.filter((x) => x !== k) : RK.tg.concat(k); RK.x = ''; delete MORE.rk; renderLog(); };
  /* 태그 칩. n = 이 태그까지 고르면 남는 수(0이면 못 누름) */
  const rkChip = (k, n) => { const on = RK.tg.indexOf(k) >= 0, ty = k[0] === '=' && TYPES.find((t) => t.id === k.slice(1)), T = TAGS[k]; return !ty && !T ? '' : '<button type="button" class="lg-tg ' + (ty ? 'ty' : 'k' + T[1]) + (on ? ' on' : '') + '" data-rkt="' + k + '" aria-pressed="' + on + '"' + (on || n ? '' : ' disabled') + ' title="' + esc(ty ? ty.how : MEAN.get(k) || '') + '">' + (ty ? '' : IC(T[2])) + esc(ty ? ty.t : T[0]) + (on ? I_X : '') + '</button>'; };
  /* 표의 제목 줄에 덱·니케와 필터 단추(리스트 위에는 버튼을 두지 않음, 2026-12-31 사용자) */
  const rkOn = () => RK.s !== 'n' || (RK.v === 'n' && RK.b) || RK.tg.length > 0, rkVt = () => [['d', '덱'], ['n', '니케']].map(([v, t]) => '<button type="button" class="vt" data-rk="v:' + v + '" aria-pressed="' + (RK.v === v) + '">' + t + '</button>').join('') + '<button type="button" class="fb' + (rkOn() ? ' has' : '') + '" data-rkto aria-expanded="' + RK.to + '" aria-label="필터" title="필터">' + I_FLT + '</button>';
  /* 제목 줄 아래. 접혀 있으면 고른 조건만 칩으로(누르면 풀림), 펴면 모든 조건. A = 전체 목록(단추 순서), L = 고른 태그로 거른 목록 */
  function rkBar(A, L) {
    const nk = RK.v === 'n', x = (k, t, n) => '<button type="button" class="lg-tg ty on" data-rk="' + k + '" aria-label="' + (n || t) + ' 풀기">' + t + I_X + '</button>', C = (RK.s === 'n' ? '' : x('s:n', VSI(RK.s === 'a' ? 0 : 1), RK.s === 'a' ? '공격' : '방어')) + (nk && RK.b ? x('b:', ['Ⅰ', 'Ⅱ', 'Ⅲ'][RK.b - 1]) : '') + RK.tg.map((k) => rkChip(k, 1)).join('');
    if (!RK.to) return C ? '<div class="lg-tf c"><div>' + C + '</div></div>' : ''; const cnt = (X) => { const N = new Map(); X.forEach((y) => new Set(rkKeys(y)).forEach((k) => N.set(k, (N.get(k) || 0) + 1))); return N; }, all = cnt(A), N = cnt(L), K = [...new Set(RK.tg.concat([...all.keys()].sort((a, b) => all.get(b) - all.get(a))))].sort((a, b) => (all.get(b) || 0) - (all.get(a) || 0)), row = (B) => (B.length ? '<div>' + B.map((k) => rkChip(k, N.get(k))).join('') + '</div>' : '');
    return '<div class="lg-tf"><div class="sg">' + seg('s', [['n', '전체'], ['a', VSI(0)], ['d', VSI(1)]]) + (nk ? seg('b', [['', '전체'], ['1', 'Ⅰ'], ['2', 'Ⅱ'], ['3', 'Ⅲ']]) : '') + '</div>' + (isPro() ? row(K.filter((k) => k[0] !== '=')) : '') + row(K.filter((k) => k[0] === '=')) + (isPro() || C ? '<div class="ft">' + (isPro() ? '<button type="button" class="lg-tt' + (st.tg ? ' on' : '') + '" data-tagd aria-pressed="' + !!st.tg + '">태그 자세히</button>' : '') + (C ? '<button type="button" class="lg-tt x" data-rktx>모두 지우기</button>' : '') + '</div>' : '') + '</div>';
  }
  function rankHtml() {
    if (!isPro()) RK.tg = RK.tg.filter((k) => k[0] === '='); /* 초보 모드에는 스킬 태그가 보이지 않으므로 걸어 두지 않음 */
    const S = tierStats(), nk = RK.v === 'n', so = RK.o || 't', L = rankList(S), was = new Map(); if (so !== 'f') rankList(deckPrev()).forEach((y, i) => was.set(y.k, i));
    const mv = (k, i) => { const d = was.has(k) ? was.get(k) - i : 0; return d ? '<em class="' + (d > 0 ? 'up' : 'dn') + '" title="7일 전보다 ' + Math.abs(d) + '계단 ' + (d > 0 ? '오름' : '내림') + '">' + (d > 0 ? '+' : '-') + Math.abs(d) + '</em>' : ''; };
    const T = (y) => GN[y.g.i], cap = MORE.rk || 30;
    if (RK.v === 'n') RK.tg = RK.tg.filter((k) => k[0] !== '='); const LF = L.map((y, i) => [y, i]).filter(([y]) => { if (!RK.tg.length) return true; const K = rkKeys(y); return RK.tg.every((k) => K.indexOf(k) >= 0); }); /* 순위 번호는 전체에서의 순위 그대로 */
    let h = '<div class="lg-tb2 ' + (nk ? 'nk' : 'dk') + '" role="table"><div class="lg-th" role="row"><span role="columnheader">#</span><span role="columnheader" class="nm">' + rkVt() + '</span>' + (nk ? COLS : COLD).map(([v, t]) => '<span role="columnheader" class="c' + v + '"' + (so === v ? ' aria-sort="descending"' : '') + '><button type="button" data-rk="o:' + v + '" class="' + (so === v ? 'on' : '') + '">' + t + '</button></span>').join('') + '<span role="columnheader" class="cx">' + (nk ? '상대하기 어려움' : '카운터') + '</span></div>' + rkBar(L, LF.map((x) => x[0])) + (LF.length ? '' : '<p class="lg-none">' + (L.length ? '이 태그의 ' + (nk ? '니케가' : '덱이') + ' 없습니다' : '기록이 더 모이면 나옵니다') + '</p>')
      + LF.filter(([y], j) => j < cap || y.k === RK.x).map(([y, i]) => { /* 펼친 줄은 목록 밖이어도 보임 */
        const o = y.o, t = T(y), op = RK.x === y.k; let ct = '';
        if (nk) ct = mates(y.k, true).filter((m) => m.x[0] / m.x[1] < 0.5).slice(0, 3).map((m) => mini(m.id)).join('');
        else { const b = [...o.lo.entries()].map(([k, n]) => [S.dk.get(k), n]).filter((z) => z[0]).sort((a, b2) => b2[1] - a[1] || adj([b2[0].w, b2[0].n]) - adj([a[0].w, a[0].n]))[0]; ct = b ? b[0].deck.map(mini).join('') : ''; }
        return '<div class="lg-td' + (op ? ' op' : '') + '" role="row" tabindex="0" data-k="' + esc(y.k) + '" ' + 'data-rk="x:' + (op ? '' : esc(y.k)) + '" aria-expanded="' + op + '"><span class="no">' + (i + 1) + mv(y.k, i) + '</span><span class="nm">' + (nk ? pkCard(o.id) + '<span class="lg-nn"><b>' + esc(nameOf(o.id)) + '</b>' + (st.tg ? '' : tgHtml(o.id)) + '</span>' : '<span class="dk5"' + dmA(o.deck) + '>' + o.deck.map((x) => pkCard(x)).join('') + '</span><span class="lg-dtg">' + (st.tg ? '' : dkTgHtml(o)) + '</span>') + '</span><span class="ct2"><b class="lg-tn t' + t + '">' + t + '</b></span><span class="cw ' + (y.t >= 0.55 ? 'g' : y.t < 0.45 ? 'r' : '') + '">' + (y.w * 100).toFixed(y.n >= 100 ? 1 : 0) + '%</span><span class="cp">' + (y.p * 100).toFixed(1) + '%</span><span class="cn">' + y.n + '</span>' + (nk ? '' : '<span class="cf">' + (y.f ? y.f + 'f' : '-') + '</span>') + '<span class="cx">' + (ct || '<small>-</small>') + '</span>' + (st.tg ? '<span class="lg-tgw">' + (nk ? tgHtml(o.id, 1) : dkTgHtml(o, 1)) + '</span>' : '') + '</div>' + (op ? (nk ? nkDetail(o, y.k) : dkDetail(o)) : '');
      }).join('') + '</div>' + (LF.length > cap ? '<button type="button" class="lg-lk" data-more="rk" data-c="' + cap + '" data-n="' + LF.length + '">' + Math.min(10, LF.length - cap) + (nk ? '명' : '덱') + ' 더 보기</button>' : '');
    return h;
  }
  /* ---------- 통합 검색 ----------
     검색창의 글을 니케(n)·유형(t)·태그(g)·코드와 무기 등(a)·정렬(o)·카운터(c)로 나눠 읽음. 같은 뜻의 낱말 = js/arena-notes.js 의 kw.
     덱 하나로 읽히는 글(자블마비홍, 니케 3명 이상, 유형 이름만)은 예전처럼 그 덱의 카운터를, 나머지는 관련 니케·유형·태그와 덱 목록을 보여 줌 */
  let KWD = false, KWV = null, SGF = false, SGI = -1; /* SGF = 검색창을 누르고 있음, SGI = 화살표로 고른 예상 검색어 */
  function kwVoc() {
    if (KWV && KWV.al === alSig) return KWV; const V = new Map(), N = new Map(), put = (M, w, x) => { const k = nkN(w); if (k && !M.has(k)) M.set(k, x); };
    Object.keys(TAGS).forEach((id) => put(V, TAGS[id][0], { k: 'g', id })); TYPES.forEach((t) => put(V, tyKey(t.t), { k: 't', id: t.id })); tipL('kw').forEach(([k, id, L]) => L.split(' ').forEach((w) => (k === 'n' ? put(N, w, { k, id: (byKo[id] || {}).id }) : put(V, w, { k, id, al: 1 }))));
    const I = nameIdx(); Object.keys(I).forEach((w) => put(N, w, { k: 'n', id: I[w] })); ALL.forEach((n) => { if (/^[A-Za-z]$/.test(n.ko)) put(N, n.ko, { k: 'n', id: n.id }); if ((n.en || '').length > 1) put(N, n.en, { k: 'n', id: idOfDisp(dispOf(n)) || n.id }); }); return (KWV = { V, N, al: alSig });
  }
  const kwEx = (w) => { const o = kwVoc(), x = ((w.length > 1 || /[a-z]/.test(w)) && o.N.get(w)) || o.V.get(w); return x ? { k: x.k, id: x.id } : null; };
  /* 붙여 쓴 글(나유타일섬덱)을 아는 낱말로만 나눔. 안 나눠지면 null */
  function kwSeg(w) { const B = Array(w.length + 1).fill(null); B[0] = []; for (let i = 0; i < w.length; i++) if (B[i]) for (let l = Math.min(12, w.length - i); l; l--) { const x = (l > 1 || w[i] === '덱' || !iniList(w[i]).length) && kwEx(w.substr(i, l)); if (x && (!B[i + l] || B[i + l].length > B[i].length + 1)) B[i + l] = B[i].concat(x); } return B[w.length]; }
  /* 영문 자판으로 친 한글(skdbxk = 나유타) */
  const EK = { r: 'ㄱ', R: 'ㄲ', s: 'ㄴ', e: 'ㄷ', E: 'ㄸ', f: 'ㄹ', a: 'ㅁ', q: 'ㅂ', Q: 'ㅃ', t: 'ㅅ', T: 'ㅆ', d: 'ㅇ', w: 'ㅈ', W: 'ㅉ', c: 'ㅊ', z: 'ㅋ', x: 'ㅌ', v: 'ㅍ', g: 'ㅎ', rt: 'ㄳ', sw: 'ㄵ', sg: 'ㄶ', fr: 'ㄺ', fa: 'ㄻ', fq: 'ㄼ', ft: 'ㄽ', fx: 'ㄾ', fv: 'ㄿ', fg: 'ㅀ', qt: 'ㅄ' }, EV = ['k', 'o', 'i', 'O', 'j', 'p', 'u', 'P', 'h', 'hk', 'ho', 'hl', 'y', 'n', 'nj', 'np', 'nl', 'b', 'm', 'ml', 'l'], CHO19 = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const kwEK = (s) => { const o = s.replace(/([rRseEfaqQtTdwWczxvg])(hk|ho|hl|nj|np|nl|ml|[koiOjpuPhynbml])((?:rt|sw|sg|fr|fa|fq|ft|fx|fv|fg|qt|[rRsefaqtTdwczxvg])(?![koiOjpuPhynbml]))?/g, (_, c, v, j) => String.fromCharCode(0xac00 + (CHO19.indexOf(EK[c]) * 21 + EV.indexOf(v)) * 28 + (j ? JONG.indexOf(EK[j]) + 1 : 0))); return /^[가-힣0-9]+$/.test(o) && /[가-힣]/.test(o) ? o : ''; };
  /* 오타: 자모로 풀어 한두 개만 다른 낱말 */
  const kwJm = (s) => [...s].map((c) => { const u = c.charCodeAt(0) - 0xac00; return u < 0 || u > 11171 ? c : CHO19[Math.floor(u / 588)] + String.fromCharCode(0x314f + Math.floor(u % 588 / 28)) + (u % 28 ? JONG[u % 28 - 1] : ''); }).join('');
  function kwFz(w) {
    const a = kwJm(w); if (a.length < 5 || !/[가-힣]/.test(w)) return null; const mx = a.length < 9 ? 1 : 2, o = kwVoc(); let best = null, bd = mx + 1;
    const ds = (b) => { if (Math.abs(a.length - b.length) >= bd) return 99; let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; let lo = i; for (let j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (q[j] < lo) lo = q[j]; } if (lo >= bd) return 99; p = q; } return p[b.length]; };
    [o.N, o.V].forEach((M) => M.forEach((x, k) => { if (x.k === 's' || !/[가-힣]/.test(k) || k.length < 2) return; const d = ds(x.jm = x.jm || kwJm(k)); if (d < bd || (d === bd && d <= mx && best && x.k === 'n' && best.k === 'n' && rkOf(E.get(x.id)) < rkOf(E.get(best.id)))) { bd = d; best = x; } })); return best && { k: best.k, id: best.id };
  }
  /* 덜 친 글·초성: 비슷한 것 전부(잘 맞는 순). 맨 앞을 뜻으로 씀 */
  function kwLike(w) {
    const Q = nkQ(w), wj = kwJm(w); if (!Q.length || (jSpl(w).length < 2 && !/[가-힣]/.test(w))) return []; const sc = (n) => Math.max(...Q.map((q) => nkSt(n, q))), N = (nkFind(ALL, w) || []).slice(0, 8).map((n) => ({ k: 'n', id: idOfDisp(dispOf(n)) || n.id, s: sc(n) })), G = new Map();
    kwVoc().V.forEach((x, k) => { if ('gta'.indexOf(x.k) < 0) return; const p = Math.max(...Q.map((q) => { const i = nkPos(k, q); return i < 0 ? (kwJm(k).startsWith(wj) ? 2 : -1) : i ? 0 : k.length === q.length ? 3 : 2; })), y = G.get(x.k + x.id); if (p >= 0 && (!y || y.s < p)) G.set(x.k + x.id, { k: x.k, id: x.id, s: p }); });
    const lit = (x) => (x.k === 'n' ? [E.get(x.id).ko].concat(NICKS[x.id] || []) : x.k === 't' ? [tyOf(x.id).t] : [x.k === 'g' ? TAGS[x.id][0] : kwAN(x.id)]).some((y) => y.startsWith(w)), v = (x) => (x.s ? 2 : 0) + lit(x); return N.concat([...G.values()]).sort((a, b) => v(b) - v(a) || (b.k === 'n') - (a.k === 'n') || b.s - a.s);
  }
  const kwKey = (x) => x.k + ':' + (x.k === 'n' ? canon(x.id) : x.id);
  /* KWM = 단추로 만든 검색어의 뜻. 이름이 겹치는 니케(베스티·브래디)도 고른 그대로 */
  const kwC = new Map(), KWM = new Map(); let kwCs = null;
  /* '도로시 : 갓데스', '에이다 웡'처럼 띄어 쓴 이름을 그대로 치면 두 낱말로 나누지 않고 한 니케로 읽음(여러 덱·vs·방어 탭도 같음) */
  let fnC = null; const kwFull = (s) => { if (!/[가-힣A-Za-z]\s*[:：\s]\s*[가-힣A-Za-z(]/.test(s)) return s; if (!fnC || fnC.n !== ALL.length) fnC = { n: ALL.length, re: new RegExp('(^|[^가-힣A-Za-z])(' + ALL.filter((n) => /\s/.test(n.ko.replace(/\(.*?\)/g, '').trim())).sort((a, b) => b.ko.length - a.ko.length).map((n) => n.ko.split(' : ').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*')).join('\\s*[:：]\\s*')).join('|') + ')(?![가-힣A-Za-z])', 'g') }; return s.replace(fnC.re, (m, a, x) => a + ' ' + x.replace(/[^가-힣A-Za-z0-9]/g, '') + ' ').trim(); }; /* 긴 이름부터 한 번에 바꿈('라피 : 레드 후드' 안의 '레드 후드'가 따로 읽히지 않게) */
  function kwRead(text) { const s = kwFull(String(text || '').trim()), S = deckStats(); if (!s || s.length > 60 || /^[ㄱ-ㅎ]$/.test(jSpl(s)) || /[<>\n¤|]|(덱|대|방|적|나|내|저)\s*[:：]/.test(s) || vsOf(s + ' ')) return null; if (kwCs !== S || kwC.size > 400) { kwC.clear(); kwCs = S; } if (!kwC.has(s)) kwC.set(s, kwRd(s)); return kwC.get(s); }
  function kwRd(s) {
    const W = s.replace(/\(.*?\)/g, ' ').replace(/(프로덕트)\s+(?=\d)/g, '$1').split(/[\s,./·+&:]+/).map((w) => (/^[A-Za-z]+$/.test(w) ? w : w.toLowerCase())).filter(Boolean), I = [], D = [], miss = []; let alt = [], ct = false;
    const add = (x) => { if (x.k === 'c') ct = true; else if (x.k !== 's' && !I.some((y) => kwKey(y) === kwKey(x))) I.push(x); };
    const one = (w0, last) => { /* 낱말 하나. last = 마지막 낱말(아직 치는 중일 수 있음) */
      const w = nkN(w0), b = w.replace(/덱$/, ''); if (!w) return; if (/^[ㄱ-ㅎ]$/.test(jSpl(w)) && W.length > 1) return;
      if (/^[가-힣]$/.test(w) && !kwEx(w) && iniList(w).length) { D.push(w); if (last) alt = iniList(w).slice(0, 4).map((id) => ({ k: 'n', id, s: 1 })); return; }
      const x = kwEx(w); if (x) {
        if (x.k === 'n' && W.length === 1 && asIni(w)) { D.push(w); alt = [x]; return; }
        if (x.k === 't' && W.length === 1 && expandWord(w)) { if (kwVoc().V.get(w).al) tyOf(x.id).all.forEach((c) => add({ k: 'n', id: kwId(c) })); else D.push(w); return; } /* 유형 이름이 앞글자로도 읽히면(자블·자홍) '덱'까지 쳤을 때만 유형 */
        if (x.k === 'n' && last) { x.last = 1; alt = kwLike(w).filter((y) => y.k === 'n' && canon(y.id) !== canon(x.id)).slice(0, 3); } add(x); return; }
      const sg = kwSeg(w), U = expandWord(b); if (sg && !(b === w && U && U.length > 2 && sg.every((y) => y.k === 'n' || y.k === 't' || y.k === 's'))) { if (last && sg[0].k === 'n' && sg.filter((y) => y.k !== 's').length === 1) { sg[0].last = 1; alt = kwLike(b).filter((y) => y.k === 'n' && canon(y.id) !== canon(sg[0].id)).slice(0, 3); } sg.forEach(add); return; }
      if (U && !(U.length === 2 && b.length === 2)) { const z = (U.length === 3 || U.length === 4) && U.every((u) => u.ch) && U.some((u) => rare(iniList(u.ch)[0])) && kwFz(b); if (z && z.k === 'n' && !rare(z.id)) add(z); else D.push(b); return; } /* 나유티 = 나유타 */
      const L = kwLike(b), n0 = L[0]; if (U && !(n0 && n0.s && !(n0.k === 'n' && rare(n0.id)))) { D.push(b); return; }
      if (n0) { add(Object.assign({}, n0, { like: 1 })); if (last) alt = L; return; }
      const ek = /^[A-Za-z]+$/.test(w0) && kwEK(w0); if (ek && ek !== w0) { one(ek, last); return; }
      if (last && /[가-힣]([ㄱ-ㅎ]+|[더데])$/.test(w)) { one(w.replace(/([ㄱ-ㅎ]+|[더데])$/, ''), last); return; } /* 다음 글자를 치는 중 */
      /* 뒷부분만 아는 낱말(나유티일섬덱): 아는 끝을 떼고 앞을 다시 읽음 */
      for (let i = 2; i < w.length; i++) { const r = kwSeg(w.slice(i)), h = w.slice(0, i); if (r) { const y = kwEx(h) || kwFz(h) || (kwLike(h)[0] || {}).s && kwLike(h)[0]; if (y) { add(y); r.forEach(add); return; } } }
      const f = kwFz(b) || kwFz(w); if (f) add(f); else miss.push(w0);
    };
    if (W.length > 2 && W.every((w) => /^[가-힣A-Za-z]$/.test(w))) return { mode: 'deck', deck: W.join(' '), I, ct, alt: [] }; /* 앞글자를 띄어 쓴 덱 */
    if (KWM.has(s)) { I.push(...KWM.get(s).I.map((x) => ({ k: x.k, id: x.id }))); ct = KWM.get(s).ct; const z = I.filter((x) => x.k === 'n').pop(); if (z && I[I.length - 1] === z) { z.last = 1; alt = kwLike(nkN(nameOf(z.id))).filter((y) => y.k === 'n' && canon(y.id) !== canon(z.id)).slice(0, 3); } }
    else for (let i = 0; i < W.length; i++) { let n = 1; for (let l = Math.min(5, W.length - i); l > 1; l--) { const P = W.slice(i, i + l), j = nkN(P.join('')), x = P.some((w) => { const y = kwEx(nkN(w)); return !y || y.k !== 'n'; }) && P.every((w) => nkN(w)) && !kwStop(P) && (kwEx(j) || (/덱$/.test(j) && kwEx(j.slice(0, -1)))); if (x) { add(x); n = l; break; } } if (n > 1) i += n - 1; else one(W[i], i === W.length - 1); }
    const nk = () => I.filter((x) => x.k === 'n'), ex = I.filter((x) => 'gao'.indexOf(x.k) >= 0), ty = I.filter((x) => x.k === 't');
    if (D.length) { const x0 = nk().map((x) => nameOf(x.id)).concat(D).join(' '), P = parseDecks(x0), n = P.reduce((a, d) => a + d.filter((x) => x && x[0] !== '?').length, 0); if (n > 4 && !ct && !ex.length && I.length) { const R = parseDecks(s), f = (L) => L.filter((d) => d.filter((x) => x && x[0] !== '?').length === 5).length; if (f(R) > 1 && f(R) >= f(P)) return { mode: 'deck', deck: s, I, ct, alt: [] }; } /* 여러 덱을 이어 쓴 글은 쓴 차례 그대로 */ if (n > 4 || (n > 2 && !ty.length && ex.every((x) => x.k === 'o'))) return { mode: 'deck', deck: x0, I, ct, alt: [] }; if (!n && !I.length) return { mode: 'none', miss: W, I, alt }; (P[0] || []).forEach((x) => { if (x && x[0] !== '?') add({ k: 'n', id: x, last: 1 }); }); }
    if (ty.length && !nk().length && !ex.length && !ty.some((x) => x.like)) return { mode: 'deck', deck: ty.map((x) => tyKey(tyOf(x.id).t) + '덱').join(' '), ty: ty.length === 1, I, alt, ct };
    if (nk().length > 2 && !ex.length && !ty.length) return { mode: 'deck', deck: nk().map((x) => nameOf(x.id)).join(' '), I, ct, alt: [] };
    if (!I.length && miss.length) return { mode: 'none', miss, I, alt }; return { mode: 'kw', I, alt, ct, miss };
  }
  const kwId = (c) => { const n = ALL.find((x) => canon(x.id) === c); return n ? idOfDisp(dispOf(n)) || n.id : c; };
  const kwStop = (P) => P.every((w) => (kwEx(nkN(w)) || {}).k === 's');
  const tyOf = (id) => TYPES.find((t) => t.id === id), kwA = (id) => (n) => (id[0] === 'e' ? n.e === +id[1] : id[0] === 'c' ? n.c === +id[1] : id[0] === 'b' ? n.b === +id[1] || n.b === 0 : id[0] === 'w' ? n.w === id.slice(1) : n.sq === id.slice(1));
  const kwAN = (id) => ({ e: ['', '작열', '풍압', '철갑', '전격', '수냉'], c: ['', '화력형', '방어형', '지원형'], b: ['', '1버스트', '2버스트', '3버스트'] }[id[0]] || [])[+id[1]] || id.slice(1);
  const ON = { d: '방', a: '공', best: '강한', hot: '인기', t0: 'OP', t1: '1티어', t2: '2티어', t3: '3티어', t4: '4티어', t5: '5티어' };
  /* 읽은 것 → 검색어. 다시 읽으면 같은 뜻이 됨 */
  function kwTx(I, ct) {
    I = [].concat(...I.map((x) => (x.k === 't' && / 덱$/.test(tyOf(x.id).t) ? tyOf(x.id).all.map((c) => ({ k: 'n', id: kwId(c) })) : [x]))).filter((x, i, L) => L.findIndex((y) => kwKey(y) === kwKey(x)) === i); /* '블랑 덱' = 블랑이 든 덱 */
    const of = (k) => I.filter((x) => x.k === k), o = of('o').map((x) => x.id), A = o.filter((x) => 'da'.indexOf(x) < 0).map((x) => ON[x]).concat(of('t').map((x) => tyOf(x.id).t.replace(/\s*덱$/, '')), of('n').map((x) => nameOf(x.id)), of('a').map((x) => kwAN(x.id)), of('g').map((x) => TAGS[x.id][0])), e = o.filter((x) => 'da'.indexOf(x) >= 0).map((x) => ON[x])[0];
    const s = A.join(' ') + (ct ? ' 카운터' : e ? (A.length ? ' ' : '') + e + '덱' : A.length ? '덱' : ''); if (s) KWM.set(s, { I, ct: !!ct }); return s;
  }
  const kwPop = (c) => c.h + 2 * c.r;
  /* 조건을 모두 만족하는 덱. 없으면 코드 → 태그 → 유형 순으로 조건을 빼고 다시 찾음. used = 실제로 쓴 조건 */
  function kwFind(r) {
    const S = deckStats(), key = r.I.map(kwKey).join() + (r.ct ? '!' : '') + st.ltab, M = S.kwF || (S.kwF = new Map()); if (M.has(key)) return M.get(key); let U = r.I.slice(), L = [];
    const has = (o, g) => dkTags(o).some((x) => x[0] === g), rl = (o) => { const f = popular(2).find((c) => c.k !== o.k), b = burstTime(o.deck, f && f.deck, false); return !!b && b.rl === '2RL'; }, any = (o, g) => o.deck.some((x) => tgOf(x).some((y) => y[0] === g));
    const go = (I) => {
      const of = (k) => I.filter((x) => x.k === k), nk = of('n').map((x) => canon(x.id)), O = of('o').map((x) => x.id), ti = O.filter((x) => /^t\d/.test(x)).map((x) => +x[1]); let F = [...S.dk.values()].filter((o) => { if (!nk.length && o.n < 2) return false; const c = o.k.split(','); return nk.every((x) => c.indexOf(x) >= 0) && of('t').every((x) => (typeOf(o.deck) || {}).id === x.id); });
      of('a').forEach((x) => { if (x.id[0] === 'b') return; const f = kwA(x.id), n = (o) => o.deck.filter((y) => E.get(y) && f(E.get(y))).length, G = F.filter((o) => n(o) >= 3); F = G.length >= 3 ? G : F.filter((o) => n(o) >= 2); });
      if (ti.length) F = F.filter((o) => { const q = tierStats().dk.get(o.k); return q && ti.indexOf(GN.indexOf(deckTier(q))) >= 0; });
      F.sort((a, b) => kwPop(b) - kwPop(a) || b.n - a.n); if (of('g').length && F.length > 500) F = F.slice(0, 500);
      of('g').forEach((x) => { const G = F.filter((o) => (x.id === 'rl2' ? rl(o) : has(o, x.id))); F = G.length ? G : F.filter((o) => any(o, x.id)); });
      const sd = O.indexOf('d') >= 0 || (st.ltab === 'd' && !O.length), sa = O.indexOf('a') >= 0, sc = (x) => (x[0] + 1) / (x[1] + 3);
      if (sd || sa) { const f = (o) => (sd ? o.d : o.a), G = F.filter((o) => f(o)[1] >= 2); F = (G.length ? G.sort((a, b) => sc(f(b)) - sc(f(a)) || f(b)[1] - f(a)[1]) : []).concat(F.filter((o) => f(o)[1] < 2)); }
      else if (O.indexOf('best') >= 0 || ti.length) { const mx = Math.max(...[...tierStats().dk.values()].map((c) => c.n)), g = new Map(F.map((o) => [o, grade([o.w, o.n], 'd', mx)])); F.sort((a, b) => g.get(a).i - g.get(b).i || g.get(b).s - g.get(a).s); }
      return F;
    };
    for (const k of ['', 'a', 'o', 'g', 't']) { if (k && !U.some((x) => x.k === k)) continue; if (k) U = U.filter((x) => x.k !== k); L = go(U); if (L.length) break; }
    if ((!U.length && r.I.length) || (U.length && U.every((x) => x.id[0] === 'b' && x.k === 'a'))) L = []; /* 남은 조건이 없으면 아무 덱이나 보이지 않게 */
    let C = null; if (r.ct && U.length && L.length) { /* 카운터: 찾은 덱들을 이긴 덱 */
      const W = new Map(), F = new Set(L.map((o) => o.k)); L.forEach((o) => o.lo.forEach((n, k) => { if (!F.has(k)) W.set(k, (W.get(k) || 0) + n); })); C = [...W].map(([k, w]) => { const o = S.dk.get(k); let l = 0; if (o) o.lo.forEach((n, q) => { if (F.has(q)) l += n; }); return o && { o, w, l }; }).filter((x) => x && x.w > x.l).sort((a, b) => adj([b.w, b.w + b.l]) - adj([a.w, a.w + a.l]) || b.w - a.w); if (!C.length) C = null; }
    const R = { L, U, C }; M.set(key, R); return R;
  }
  /* 함께 볼 니케·유형·태그: 검색어에 있는 것 → 덜 친 글과 비슷한 것 → 찾은 덱에 많이 나오는 것 */
  function kwRelOf(r) {
    const F = kwFind(r), T = F.L.slice(0, 40), cn = (f) => { const M = new Map(); T.forEach((o) => f(o).forEach((x) => { const y = M.get(x) || M.set(x, [0, 0]).get(x); y[0] += kwPop(o) + 0.1; y[1]++; })); return [...M].sort((a, b) => b[1][0] - a[1][0]).map((x) => x[0]); };
    const idc = new Map(); T.forEach((o) => o.deck.forEach((x) => idc.set(canon(x), x))); const g = r.I.filter((x) => x.k === 'g').map((x) => x.id), a = r.I.filter((x) => x.k === 'a').map((x) => kwA(x.id)), on = new Set(r.I.map(kwKey)), seen = new Set(), nm = r.I.filter((x) => x.k === 'n').map((x) => canon(x.id));
    const own = !nm.length && (g.length || a.length) ? ALL.filter((n) => dispOf(n) && (idOfDisp(dispOf(n)) || n.id) === n.id && a.every((f) => f(n)) && g.every((x) => x === 'rl2' || tgOf(n.id).some((y) => y[0] === x))).filter((n) => a.length || g.some((x) => x !== 'rl2')).sort((x, y) => rkOf(x) - rkOf(y) || ((deckStats().nk.get(canon(y.id)) || { n: 0 }).n - (deckStats().nk.get(canon(x.id)) || { n: 0 }).n)).map((n) => n.id) : [];
    const pick = (k, L, cap) => { const o = []; r.I.filter((x) => x.k === k).concat(r.alt.filter((x) => x.k === k), L.map((id) => ({ k, id }))).forEach((x) => { const y = kwKey(x); if (seen.has(y) || (o.length >= cap && !on.has(y))) return; seen.add(y); o.push({ k, id: x.id, on: on.has(y) }); }); return o; };
    return { F, n: pick('n', own.concat(cn((o) => o.k.split(',')).map((c) => idc.get(c))), own.length ? 12 : 6), t: pick('t', cn((o) => [(typeOf(o.deck) || {}).id].filter(Boolean)).filter((id) => { const t = tyOf(id); return !t.all.every((c) => nm.indexOf(c) >= 0); }), 5), g: pick('g', cn((o) => dkTags(o).map((x) => x[0])), 6), a: pick('a', [], 4) };
  }
  function kwPan(r) {
    const R = kwRelOf(r), bt = (x, cl, h, t) => '<button type="button" class="' + cl + (x.on ? ' on' : '') + '" data-kwt="' + x.k + ':' + esc(x.id) + '" aria-pressed="' + !!x.on + '" title="' + esc(t) + '">' + h + '</button>', box = (t, c, L) => (L.length ? '<div class="' + c + '"><h3>' + t + '</h3><div>' + L.join('') + '</div></div>' : '');
    return '<div class="lg-kw">' + box('니케', 'n', R.n.map((x) => bt(x, 'lg-kn', pkCard(x.id), ''))) + box('덱 유형', 't', R.t.map((x) => bt(x, 'lg-tg ty', esc(tyOf(x.id).t) + (x.on ? I_X : ''), tyOf(x.id).how))) + box('태그', 'g', R.a.map((x) => bt(x, 'lg-tg ty', esc(kwAN(x.id)) + (x.on ? I_X : ''), '')).concat(R.g.map((x) => bt(x, 'lg-tg k' + TAGS[x.id][1], IC(TAGS[x.id][2]) + TAGS[x.id][0] + (x.on ? I_X : ''), MEAN.get(x.id) || '')))) + '</div>';
  }
  /* 기록이 없는 니케가 PvP에 쓰일지 스킬로 유추: 버스트 단계·역할·무기·코드·기능 태그·버스트 충전이 비슷한 니케들이 쓰였는지로 점수를 매기고(커널 회귀, 한 명씩 가림), 점수가 가장 가까운 니케 40명 중 실제로 쓰인 비율(챔피언 기록 30판 이상).
     시험(2026-12-31): 쓰인 니케를 안 쓰인 니케보다 높게 본 비율 78%. 누구와 쓸지·얼마나 강한지는 맞히지 못해서(찍기와 비슷) 보여 주지 않음 */
  let upC = null; function usePct(id) {
    if (!upC) {
      const L = [], S = new Set(), T = gpIx().tag, n0 = {}; cup().forEach((r) => r.w.concat(r.l).forEach((x) => { const k = canon(x); n0[k] = (n0[k] || 0) + r.n; })); ALL.forEach((n) => { const k = canon(n.id); if (!n.bl || S.has(k)) return; S.add(k); L.push([k, n]); });
      const X = L.map(([, n]) => { const v = [], h = (x, A, w) => A.forEach((a) => v.push(x === a ? w : 0)), g = n.g || [0, 0, 0]; h(n.b, [1, 2, 3], 1); h(n.c, [1, 2, 3], 0.7); h(n.w, ['AR', 'SMG', 'SG', 'SR', 'RL', 'MG'], 0.7); h(n.e, [1, 2, 3, 4, 5], 0.3); v.push(n.r === 1 ? 1 : 0, g[0] / 30, g[2] / 40, 0.5); const t = (n.tg || []).map((x) => x[0]); T.forEach((i, k) => v.push(t.indexOf(k) >= 0 ? 1.2 : 0)); return v; });
      const y = L.map(([k]) => +((n0[k] || 0) >= 30)), n = L.length, m = y.reduce((a, b) => a + b, 0) / n, A = X.map((a, i) => { const r = new Float64Array(2 * n); X.forEach((b, j) => { let d = 0, e = 0; for (let t = 0; t < a.length; t++) { d += a[t] * b[t]; e += (a[t] - b[t]) * (a[t] - b[t]); } r[j] = d / 2 + Math.exp(-e / 6); }); r[i] += 2; r[n + i] = 1; return r; });
      for (let i = 0; i < n; i++) { const p = A[i][i]; for (let j = i; j <= n + i; j++) A[i][j] /= p; for (let k = 0; k < n; k++) { const f = k === i ? 0 : A[k][i]; if (f) for (let j = i; j <= n + i; j++) A[k][j] -= f * A[i][j]; } }
      const s = y.map((v, i) => { let z = 0; for (let j = 0; j < n; j++) z += A[i][n + j] * (y[j] - m); return v - z / A[i][n + i]; }); /* 한 명을 가리고 구한 점수 */
      upC = new Map(L.map(([k], i) => [k, () => { const N = s.map((v, j) => [Math.abs(v - s[i]), j]).filter((x) => x[1] !== i).sort((a, b) => a[0] - b[0]).slice(0, 40); return N.reduce((a, x) => a + y[x[1]], 0) / N.length; }]));
    }
    const f = upC.get(canon(id)); return f ? f() : null;
  }
  function kwHtml(r) {
    if (r.mode === 'none') return '<p class="lg-none">\'' + esc(r.miss.join(' ')) + '\' 검색 결과가 없습니다</p>';
    const F = kwFind(r), L = F.C || F.L, cap = MORE.kw || 10, dfn = st.ltab === 'd', O = F.U.filter((x) => x.k === 'o').map((x) => x.id), nm = kwTx(F.U) || '많이 쓰는 덱';
    const stt = (x) => (F.C ? ps('승률', [x.w, x.w + x.l], x.w + '승 ' + x.l + '패') : O.indexOf('d') >= 0 || (dfn && !O.length) ? dfL(x) : O.indexOf('a') >= 0 && x.a[1] ? ps(VSI(0, 1) + '승률', x.a, x.a[0] + '승 ' + (x.a[1] - x.a[0]) + '패') : ps('승률', [x.w, x.n], x.n + '판'));
    if (L.length && L.some((c) => (c.o || c).n) && cup().length) cupU = true;
    return kwPan(r) + (L.length ? '<div class="lg-sec lg-kd"><div class="lg-hh"><h2>' + esc(F.C ? nm.replace(/덱$/, '') + ' 덱을 이긴 덱' : nm) + '<small>' + L.length + '덱</small></h2></div><div class="lg-pops">' + L.slice(0, cap).map((x) => { const c = x.o || x; return '<div class="lg-pp" role="button" tabindex="0" ' + (dmA(c.deck) || (dfn ? 'data-kwd="' : 'data-lq-set="') + esc(c.deck.join(',')) + '"') + '><span>' + c.deck.map((y) => pkCard(y)).join('') + '</span>' + dkTg5(c.deck) + '<div class="lg-pst">' + stt(x) + '</div>' + '</div>'; }).join('') + '</div>' + (L.length > cap ? '<button type="button" class="lg-lk" data-more="kw" data-c="' + cap + '" data-n="' + L.length + '">' + Math.min(10, L.length - cap) + '덱 더 보기</button>' : '') + '</div>' : r.I.every((x) => x.k === 'a') ? '' : ((u) => '<p class="lg-none">' + (u === null ? '이 ' + (F.U.length === 1 && F.U[0].k === 'n' ? '니케' : '덱') + '의 기록이 없습니다' : '이 니케의 기록이 없습니다<br>스킬이 비슷한 니케가 PvP에 쓰인 비율 <b>' + Math.round(u * 100) + '%</b>') + '</p>')(F.U.length === 1 && F.U[0].k === 'n' && !deckStats().nk.has(canon(F.U[0].id)) ? usePct(F.U[0].id) : null));
  }
  /* 지금 화면이 보여 줄 검색: 글이 있으면 글, 없으면 칸에 넣은 니케 1~2명 */
  function kwNow() {
    if (st.vs || (st.ltab !== 's' && st.ltab !== 'd')) return null; const q = $('#lg-q'), v = q ? q.value : ''; if (v.trim()) return kwRead(v);
    if (st.ltab !== 's' || st.lqs.length > 1 || (st.lqxs[0] || []).length) return null; const Q = logQuery(0).filter((x) => x && x[0] !== '?'); return Q.length && Q.length < 3 ? { mode: 'kw', I: Q.map((id) => ({ k: 'n', id })), alt: [] } : null;
  }
  /* 예상 검색어: 덜 친 글은 이어 쓰고, 다 친 글에는 많이 나오는 태그·니케·유형을 붙여 봄 */
  /* 최근 검색: 검색창을 비우고 눌렀을 때 먼저 보임(이 브라우저에만 저장) */
  let RC = null; const rcAll = () => { if (!RC) { try { RC = JSON.parse(localStorage.getItem('dorosync-ar-rc') || '[]').filter((x) => typeof x === 'string'); } catch (e) { RC = []; } } return RC; };
  const rcSet = (L) => { RC = L; try { localStorage.setItem('dorosync-ar-rc', JSON.stringify(RC)); } catch (e) { /* 저장 못 해도 됨 */ } };
  const rcAdd = (v) => { const s = String(v || '').trim(), k = nkN(s); if (!k || s.length > 40 || /\n/.test(s)) return; const r = kwRead(s); if (!r || r.mode === 'none') return; rcSet([s].concat(rcAll().filter((x) => nkN(x) !== k)).slice(0, 8)); };
  function kwSug() {
    const q = $('#lg-q'), v = q ? q.value.trim() : '', out = [], K = new Set([nkN(v)]), put = (t) => { const k = nkN(t); if (t && !K.has(k)) { K.add(k); out.push(t); } }, cap = 6;
    if (!v) { if (!SGF || st.lqs.some((d) => d.some(Boolean)) && st.ltab === 's') return []; const P = popular(40), c = (f) => { const M = new Map(); P.forEach((o) => f(o).forEach((x) => M.set(x, (M.get(x) || 0) + 1))); return [...M].sort((a, b) => b[1] - a[1]).map((x) => x[0]); }, T = c((o) => [(typeOf(o.deck) || {}).id].filter(Boolean)), G = c((o) => dkTags(o).map((x) => x[0])), N = c((o) => o.deck.map((x) => canon(x))), id = new Map(); P.forEach((o) => o.deck.forEach((x) => id.set(canon(x), x)));
      rcAll().slice(0, 3).forEach(put); [0, 1].forEach((i) => { if (T[i]) put(kwTx([{ k: 't', id: T[i] }])); if (G[i]) put(kwTx([{ k: 'g', id: G[i] }])); if (N[i]) put(kwTx([{ k: 'n', id: id.get(N[i]) }])); }); return out.slice(0, cap); }
    const r = kwRead(v); if (!r || (r.mode === 'deck' && !r.ty)) return []; if (r.mode === 'none') return [];
    if (st.ltab === 'd' && dvOn()) { const b = r.I.filter((x) => !x.like && !x.last); r.alt.filter((x) => x.k === 'n').slice(0, cap).forEach((x) => { const I = b.concat({ k: 'n', id: x.id }), t = I.map((y) => nameOf(y.id)).join(' '); KWM.set(t, { I, ct: false }); kwC.delete(t); put(t); }); return out; }
    const li = r.I.some((x) => x.like), base = r.I.filter((x) => !x.like && !x.last); if (r.alt.length) r.alt.slice(0, li ? 4 : 2).forEach((x) => put(kwTx(base.concat(x))));
    const R = kwRelOf(r), I = r.I, w = (x) => kwTx(I.concat({ k: x.k, id: x.id })), G = R.g.filter((x) => !x.on), N = I.filter((x) => x.k === 'n').length < 2 ? R.n.filter((x) => !x.on && !r.alt.some((y) => kwKey(y) === kwKey(x))) : [], T = I.some((x) => x.k === 't') ? [] : R.t.filter((x) => !x.on);
    if (r.mode === 'kw' && I.length) { if (G[0]) put(w(G[0])); if (N[0]) put(w(N[0])); if (T[0] && !I.some((x) => x.k === 'n')) put(kwTx([T[0]])); if (G[1]) put(w(G[1])); if (I.some((x) => x.k === 'n') && !r.ct && st.ltab !== 'd') put(kwTx(I, true)); if (G[2]) put(w(G[2])); if (N[1]) put(w(N[1])); if (!I.some((x) => x.k === 'o')) put(kwTx(I.concat({ k: 'o', id: 'd' }))); } else { G.slice(0, 3).forEach((x) => put(w(x))); N.slice(0, 2).forEach((x) => put(w(x))); }
    return out.slice(0, cap);
  }
  function kwPills() {
    const e = $('#lg-sg'); if (!e) return; const q = $('#lg-q'), L = st.ltab === 'r' || st.ltab === 'a' ? [] : kwSug(), bk = bkTop(); SGI = -1;
    e.innerHTML = (bk ? '<button type="button" class="bk" data-bk>' + IC('<path d="M15 5l-7 7 7 7"/>') + esc(bk.nm) + '</button>' : '') + L.map((t) => { const rc = !q.value.trim() && rcAll().indexOf(t) >= 0, b = '<button type="button" data-kwq="' + esc(t) + '">' + (rc ? IC('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>') : I_SEARCH) + esc(t) + '</button>'; return rc ? '<span class="rc">' + b + '<button type="button" class="x" data-rcx="' + esc(t) + '" title="검색기록 지우기" aria-label="' + esc(t) + ' 검색기록 지우기">' + I_X + '</button></span>' : b; }).join(''); e.hidden = !e.innerHTML;
    const hint = !bk && !q.value.trim() && L.length > 0; e.classList.toggle('hint', hint); e.style.width = hint ? $('#lg-bar').offsetWidth + 'px' : '';
    if (window.innerWidth > 760) { const B = [...e.children], y = B[0] && B[0].offsetTop; B.forEach((b) => { if (b.offsetTop > y + 4) b.remove(); }); } /* PC: 한 줄에 들어가는 만큼만 */
  }
  function kwSet(t) { const q = $('#lg-q'); q.value = t; delete MORE.kw; q.dispatchEvent(new Event('input', { bubbles: true })); clearTimeout(logT); if (st.ltab === 'd') dvGo(); else renderLog(); }
  function kwClick(t) {
    const rx = t.closest('[data-rcx]'); if (rx) { rcSet(rcAll().filter((x) => x !== rx.dataset.rcx)); kwPills(); return true; }
    const p = t.closest('[data-kwq]'); if (p) { BK.length = 0; rcAdd(p.dataset.kwq); kwSet(p.dataset.kwq); return true; }
    const b = t.closest('[data-kwt]'); if (b) { const i = b.dataset.kwt.indexOf(':'), x = { k: b.dataset.kwt.slice(0, i), id: b.dataset.kwt.slice(i + 1) }, r = kwNow() || { I: [], alt: [] }, k = kwKey(x), on = r.I.some((y) => kwKey(y) === k && !y.like), al = r.alt.some((y) => kwKey(y) === k); kwSet(kwTx(on ? r.I.filter((y) => kwKey(y) !== k) : r.I.filter((y) => kwKey(y) !== k && !(al && (y.like || y.last))).concat(x), r.ct)); dfFoc('#tab-arena [data-kwt="' + b.dataset.kwt + '"]'); return true; }
    const d = t.closest('[data-kwd]'); if (d) { const D = d.dataset.kwd.split(','), q = $('#lg-q'); if (trPut(D)) { q.value = ''; q.style.height = ''; dvGo(); window.scrollTo({ top: 0, behavior: 'smooth' }); } else trDraw(); return true; }
    return false;
  }
  /* 덜 넣은 덱·여러 뜻으로 읽히는 글 → 기록에 있는 덱 중에서 고르기 */
  const miniDeck = (d, Q) => (Q ? dfDeck(d, Q) : d.map((x) => pkCard(x)).join(''));
  const NOGS = new Set(); /* '다른 덱인가요?'를 x로 지운 덱 */
  function guessHtml(k, Q, cap) {
    if (NOGS.has(setKey(Q))) return '';
    let L = [], t = ''; const A = ALTQ[k] || []; if (A.some((d) => d.length === 5)) { L = A; t = '다른 덱인가요?'; }
    else if (Q.length && Q.length < 5 && Q.every((x) => x[0] !== '?')) { const q = Q.map(canon); L = [...deckStats().dk.values()].filter((c) => { const s = c.k.split(','); return q.every((x) => s.indexOf(x) >= 0); }).sort((a, b) => b.h - a.h || b.n - a.n).map((c) => c.deck).slice(0, A.length ? 5 : 6).concat(A); t = '이 덱인가요?'; }
    else if (A.length) { L = A; t = '다른 덱인가요?'; }
    const oth = new Set(); if (!st.vs) st.lqs.forEach((d, i) => { if (i !== k) d.forEach((x) => { if (x) oth.add(canon(x)); }); }); L = L.filter((d) => !d.some((x) => oth.has(canon(x)))); /* 다른 검색 덱에 있는 니케가 든 덱은 뺌 */
    if (!L.length) return ''; const S = deckStats();
    return '<div class="lg-gs"><small>' + t + '<button type="button" class="lg-gx" data-gsx="' + k + '" title="아니요" aria-label="아니요, 지우기">' + I_X + '</button></small>' + L.slice(0, cap || 6).map((d) => { const o = S.dk.get(setKey(d)); return '<button type="button" class="lg-gb" data-guess="' + k + ':' + esc(d.join(',')) + '">' + miniDeck(d, Q) + (o ? '<small>' + o.n + '판</small>' : '') + '</button>'; }).join('') + '</div>';
  }
  /* 이긴 기록이 없는 상대: 많이 이긴 덱 60개 가운데 이 상대를 이길 가능성이 가장 높은 덱 */
  function fallback(Q) {
    const me5 = setKey(Q), L = [...deckStats().dk.values()].filter((c) => c.k !== me5 && c.w > c.n - c.w && c.n >= 3).sort((a, b) => lacks(a.deck).length - lacks(b.deck).length || adj([b.w, b.n]) - adj([a.w, a.n])).slice(0, 60).map((c) => [c, lacks(c.deck).length, vsCalc(c.deck, Q).p]).sort((a, b) => a[1] - b[1] || b[2] - a[2]).slice(0, 3);
    return L.length ? '<h3 class="lg-fb">이길 가능성이 높은 덱 <small>이 상대와 싸운 기록은 아님</small></h3><div class="lg-pops">' + L.map(([c, , p]) => '<div class="lg-pp sm" role="button" tabindex="0"' + dmA(c.deck) + '><span>' + c.deck.map((x) => pkCard(x, lacks(c.deck).indexOf(x) >= 0 ? 'no' : '')).join('') + '</span>' + dkTg5(c.deck) + wpHtml(p) + '</div>').join('') + '</div>' : '';
  }
  /* ---------- 분석: 전투 화면(화면 공유·영상)을 읽어 왜 졌는지, 다음에 무엇을 쓸지 ----------
     읽기는 js/arena-video.js(처음 쓸 때 받음). 상대 버스트는 계산값 대신 영상에서 잰 값을 써서(큐브·차지 속도 포함) 이기는 덱을 다시 고름 */
  const AN = { L: [], i: 0, job: '', pr: 0, stop: false, sh: null, msg: '', pq: [], lq: [] }; let avP = null;
  const avLoad = () => window.doroBattle ? Promise.resolve() : avP || (avP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = window.doroJs.av; s.onload = res; s.onerror = () => { avP = null; s.remove(); rej(new Error('load')); }; document.head.appendChild(s); }));
  const anSt = () => { const e = $('#an-st'); if (e) e.textContent = AN.job === 'file' ? '영상 ' + (AN.fi || '') + '읽는 중 ' + Math.round(AN.pr * 100) + '%' : AN.job === 'share' ? (AN.live || '전투를 기다리는 중') : AN.msg; };
  /* 초상화와 다른 스킨을 입은 얼굴 견본(위쪽 얼굴 칸을 12×11로 줄인 값) */
  const BTF = [['헬름', 'HCAeGiAfGSAjMTc9f4CHqaavtrbBk5WjfYSUHCUrGyEgGiEeHR8fHSAiRkpRpqq0mpynr7C7qKu3h4mVVF9rcnyDcnx+LjQ2HCIjLzg+l56snZ2ynJ+0nKS4anaIa3qJdoeUjKGvdoeVanaDHCMranaHiZWsnKG9kpe1XXCMfImkipiyepGpd4+oXnmSRFZuKzNFfommgZGtnaTAiJGsbYGcn6C1oJGihISZf4ypb4OhSVdzMkVgfIioc4unj524dYKbkYiaso6Qs5OWn46YjZCsaXWWW1t5VmqNYnubaYekf5CpaWl9ZUZOmXF3qoSCp4yPj5SrcHyUY2WBSGKFZnKTYnyaZ3ucnIKLnnd8hGlzwpaRro2JloqZgG+AfGyFQ1Fxg3+aVl56QFt8gnuE1KKc3KWZ362eypuRkV9cmWtwZ2JzZHOQcH2Xc2mGPFd6iX6H3aqh4K2i3a2i06uilW9ycFlcS01eW3aQV3iUPU9rPVt5k3+G4a6k4rOn37Gk4bCn0JybWkhXSFR4'], ['스노우 화이트 : 헤비암즈', 'jIiYQTtFgXqALSYsMywyYVlgYlpnZ19wUUlYVU1Xxb7E8enugX2PqaKsfXZ8KCAmNC0zVU5VR0BMRj5OYFlmraav1M3R187SVVBkKiQuf3h+tq+1eHB2PTU8LycwV09b39rk7Oju5Nzbxba1Ix4rLykyRT5EbWVsy8TK5d3kopqhpp6lsa617+/y7+bgpZR1Ozg9VU9VV09XcGdvf3Z+r6Wt49ri0sjReXR8UU9UVUxKrJ5/Rz9Ef3eAfHR/fXF9iXmGh3aDiHiFxLfC6d/qvLXBioKM6uHpQTpAhX2Gi4KOlYiUmIeUlYKPk4GJeWptfHB1wLbAqKCt4drnOTI3h4CIh4CKjYOOmouYoYuYoIqQiHNygnFsgHJ5fnF+qqCrLSgsjoePh3+KdW54loqWtJ2qwKStuZ6eooqHkXyDfWt3cmVwIh0hhHyFm5OepJ2nu6+7xq68w6iswaWltZqilX6JdmNucWVvHxohZ19pvLS/qJ6p0MLOvKm2xq+5zbO8u6CsoIaNg3B7aV1q'], ['자칼', 'fnF7a19mZl1eWExMsqKitqKiv6WnrI6Pl36BZFJcJhgoJQ8qsJ2ggnN0amBgmI2M2svJy7m3zbi207y6y6ysrZiadWhrLRwro5iTRTY2mYyM2NDO9fDt8efh+e/p4dPM4MvGyYuZyLCwVkpPqZ6Xh3V049PU9vLu5+bg8e3m9e/m+PHm6N3T6Juv6cvNpp+jjnhzv6in383N7Obh1dLM6eTd/ffu+u7k9ejf5pap9t/hq6Gmp4yIvqai69nU49LN4t7V3trQ7uTb8t7W7NjS55ei9+jn2szLo4aBuJ6Z2bi1yqyo6drS0sS81MS828S80Lix4qer89nY4czLgGtmyry32MC9pnB0m3167NrU4dLK6dTL7tjQ3bi27tHQ2rq6ST4508TC3MvK5dDO+uTh/O7q9urkmoB5l312wqSg8NnVvZyaKiEcaFtZ9OPi/O3q+ezo/Ozo/uvm8c7LwZqXp4WB07+6ooGALyciMCoo9u7r++ri6NnR8d7Z+ubi/uLf4Lu5wqCey8G6dFlU'], ['아니스 : 스타', 'dl9jybW6r52dp5WGg25ZhG1XwaiQzbOY28Gn1rym49zJ6+bUUUNSrZyegW5koY18xa+ZxK2WspiAu6GF07md2L+i8OjS7OjcjICMaldQkHpth3Fhzreg2cGo1r2l0bqesZl80LiV9OfN3tXLrpijcVlRclhOdFpPhGpcrZR+w6uR1L+j1sCjyLCPzribxLmmdltbeF5TblRKhWtkinJsgGVWjXRewaqQ2MOl2MKh5tCxsaSKbFhKgGhYeV9Uj3lxuLOlk3dok3RkjHBez7ub1cKazbiU1MCldWRWbVZDgWdVo4p9indkkG9blHVgtZaAspyIyLWfxrGWy7abZlNCclhEk3dex6uYknRenHpgo4JrpoRxwqeZuaSXu6afuKSQbFlEbldBd19NnINtn4Rxmn9fs5SBt5KFxqSXuayqt6CqrKKkVD80d2dSdV5Nw6CLx6uFwqabw6SYyKKXrYl/wrGvwqelqpugX0dAhnVpi21d16yf1bil2Les48S/0bGzwqewtqGrk4CSlYOZ'], ['센티', 'ur29b3BwMzEwdXRWd3g+VEc5OB8fJCIiICIiICIgIiIfIyMfj5CPQ0JBMywpPzghY1U6azMqlTVAKh0eHyAeHh8cIiIdHB0YfnppgHlpdmlcbFxPd0lGuk9ZoiMtWSAdp6GU2dHEj4B3HhoU7OPI7uTL4tPAy7qo4dXC4dC+5cm5yrmn5NjF7N3KuaGUNzEp6N7D6NzD4NO8x7eg6d7Ex7Od0cav3NC72cq35dLAuaCSRTw07N7E3su03s66x62gvaOXvJuOwqeXyLCd2sSw17+rt5eJh2di3tC21L6n0sCsq42Lc1leiGtm3Lyr7s26z6+bxKKPp35wkXFq2cav2sOt28ax4MWy4ci77tLI+tW/+tO978m03bumpYh2k4d8rpaC1r6pzbaf+eDG++DH/NzF/tnC9dK70rWipYyCo45+ko6BfmVRt52K172n+t/J+93G+9rD/tvE68iz276sv6ieaVRFjYl8i3JenYBt2r2q+93K4cKvy7We+dfD+dnE+dnD0K2ZgGxeiH5y'], ['트리나', '5N7Z2NTBubKcxL6zw8bC3+fj5/PurbSsc3VpZGRYFBQPCwsL0c66vbyq09fO4ufl4ebi4uvk6vXs4Onh193XiI2HDA4LCwwMxMCz8O7n9/f09Pn03+fhsL651eLf4+zp09rZ3OLhmZ6dPkBB2dbT+ff0+fj39vn39fn49vv95fHx1+Tk5Orr19zd5+zuy8/Q8PLv9vTz+/r69vn68vj57PP35u/w3ubo3+Xo2+Dj193fvsTFytrTzczJ+fX27/H07fT52+Lq4efo3+bk1N3f3eXoydLUm6ao7fLuz83L4Nvd7e/z5O3uwsnHwsbFw8fIxc3Q1N3fx9LUlKKj4+Xky8jJ1dHS09PU2d/fwsLCxrK9u6WwsLO0yNnZssHEs8DE0NvczMvOysHC3NjV6OLf7eDg5tfW2sjGzMnHtc3Mt8jMxNHW2ebouLm9zsDC69nZ8ODf8uLh7d3d49XS1tvWwNPTscHGsb/Fvc7SvsXLybq+69nZ59PU4b3F7NPY9N/jxtHQuMjLuMbMprO6']];
  /* 얼굴 10개 → 니케. 칸마다 닮은 순서에, 버스트 단계·기록에 있는 덱을 더해 가장 그럴듯한 5명 */
  async function anName(r) {
    await loadPorts(); const PA = ports.concat(portsX), P = new Map(PA.map((p) => [p.c, p.S])), EL = Object.assign({}, ELS), mem = lmGet().bt || {}, M = []; portsX.forEach((p) => { EL[p.c] = new Set([E.get(p.c.slice(3)).e]); }); BTF.forEach(([k, v]) => { const n = byKo[k]; if (n) M.push({ c: String(n.bl || 'id:' + n.id), v: unb64(v) }); }); Object.keys(mem).forEach((c) => mem[c].forEach((v) => M.push({ c, v: unb64(v) })));
    const C = r.live && r.C || window.doroBattle.names(r.face, r.wpn, { ports: PA, wpOf: (c) => (((byCode[c] || [])[0] || E.get(c.replace('id:', '')) || {}).w || ''), grid, pGrid, corr, ELS: EL, byPort: (c) => P.get(c), mem: M }), S = deckStats(), codeOf = (id) => { const n = E.get(id); return n ? (n.bl ? String(n.bl) : 'id:' + n.id) : ''; };
    if (r.live) r.C = C; const kn = []; r.g = C.map((c) => c.g.v); r.ids = [0, 1].map((s) => {
      const B = {}; r.cast[s].forEach((c, k) => { if (c) B[c.by - s * 5] = k + 1; });
      const sc = [0, 1, 2, 3, 4].map((i) => { const m = new Map(); C[s * 5 + i].L.forEach((x) => { const n = (byCode[x.c] || [])[0] || E.get(x.c.replace('id:', '')); if (n) m.set(canon(n.id), [x.s - (B[i] && n.b && n.b !== B[i] ? 0.15 : 0) + (x.s < 0.7 ? 0.015 * Math.max(0, 8 - rkOf(n)) : 0), n.id]); /* 스킨이라 초상화와 다른 칸은 PvP 티어가 높은 쪽으로 */ }); return m; });
      const own = []; { const T = []; sc.forEach((m, i) => m.forEach((v) => T.push([v[0], i, v[1]]))); T.sort((a, b) => b[0] - a[0]).forEach(([v, i, id]) => { if (!own[i] && !own.some((o) => o && canon(o[1]) === canon(id))) own[i] = [v, id]; }); }
      let q = 0; for (let i = 0; i < 5; i++) q += own[i] ? own[i][0] : 0; let bst = { q, d: [0, 1, 2, 3, 4].map((i) => (own[i] ? own[i][1] : null)) };
      const tryD = (d, add) => { if (d.length !== 5) return; const left = d.slice(), out = [], T = []; d.forEach((id) => sc.forEach((m, i) => { const v = m.get(canon(id)); T.push([v ? v[0] : 0.35, i, id]); })); T.sort((a, b) => b[0] - a[0]); let t = add; T.forEach(([v, i, id]) => { const k = left.indexOf(id); if (out[i] || k < 0) return; out[i] = id; left.splice(k, 1); t += v; }); if (t > bst.q) bst = { q: t, d: out, known: 1 }; };
      S.dk.forEach((o) => tryD(o.deck, 0.12)); kn[s] = bst.known; return bst.d;
    });
    /* 확실하지 않은 칸(점수가 낮거나 고른 니케가 그 칸에서 1등이 아님)은 점선 → 눌러서 고침 */
    anBy(r);
    r.low = r.ids.map((d, s) => d.map((id, i) => { const L = C[s * 5 + i].L, v = L.find((x) => x.c === codeOf(id)); (r.cs = r.cs || [])[s * 5 + i] = v ? v.s : 0; return !id || !v || v.s < (kn[s] ? 0.6 : 0.7); }));
  }
  /* 로그 카드가 누구인지: 같은 얼굴의 카드끼리 묶어 한 명으로 정함. 카드 그림이 위쪽 얼굴 칸과 다른 니케(스킨)가 있어 초상화와도 비교하고,
     버스트는 그 단계의 니케, 불굴·무적·부활은 그 스킬이 있는 니케만 쓸 수 있음(얼굴이 뚜렷이 맞은 카드는 그대로) */
  function anFace(e) { if (e.gf || !e.im) return; const y0 = /[123]/.test(e.k) ? 29 : 0, f = e.pf = new Uint8Array(49 * 58 * 3), D = new Uint8ClampedArray(49 * 58 * 4); for (let y = 0; y < 58; y++) for (let x = 0; x < 49; x++) for (let k = 0; k < 3; k++) f[(y * 49 + x) * 3 + k] = D[(y * 49 + x) * 4 + k] = e.im[((y + y0) * 57 + x + 4) * 3 + k]; e.gf = grid(D, 49, 7, 10, 36, 32, 12, 11); }
  function anPort(e, ids) { /* 카드 얼굴 ↔ 그 덱 니케 5명의 초상화 */
    e.ps = e.ps || {}; const cs = ids.map((id) => { const n = id && E.get(id); return n ? String(n.bl || 'id:' + n.id) : ''; }), need = cs.filter((c) => c && e.ps[c] === undefined), PA = ports ? ports.concat(portsX).filter((p) => need.indexOf(p.c) >= 0) : [];
    if (PA.length) window.doroBattle.names([e.pf], [''], { ports: PA, wpOf: () => '', grid, pGrid, corr, ELS: {}, byPort: (c) => PA.find((p) => p.c === c).S, mem: [] })[0].L.forEach((x) => { e.ps[x.c] = x.s; });
    return cs.map((c) => (c && e.ps[c]) || -1);
  }
  function anBy(r) {
    const GR = []; (r.ev || []).forEach((e) => { if (!e.v) return; if (e.by0 === undefined) e.by0 = e.by; anFace(e); const g = e.gf && GR.find((x) => x.t === e.t && x.L[0].gf && corr(x.L[0].gf, e.gf) >= 0.9); if (g) g.L.push(e); else GR.push({ t: e.t, L: [e] }); });
    GR.forEach(({ t, L }) => {
      const ids = r.ids[t], v = [0, 1, 2, 3, 4].map((i) => L.reduce((a, e) => a + e.v[i], 0) / L.length), weak = Math.max(...v) < 0.85, ps = weak && L[0].pf ? anPort(L[0], ids) : null;
      const can = (e, id) => { const n = id && E.get(id); return !n || (/[123]/.test(e.k) ? !n.b || n.b === +e.k : e.k === 'hit' || e.k === 'kill' || tgOf(id).some((x) => x[0] === e.k)); };
      const sc = v.map((x, i) => { const q = ps ? Math.max(x, ps[i]) : x; return q > 0.85 || L.every((e) => can(e, ids[i])) ? q : q - 0.35; }), b = sc.indexOf(Math.max(...sc)); L.forEach((e) => { const o = e.by0 % 5; e.by = t * 5 + (sc[b] - sc[o] > 0.02 ? b : o); });
    });
    if (r.cast) r.cast.forEach((L, s) => L.forEach((x, k) => { const e = x && r.ev.find((q) => q.t === s && q.k === String(k + 1)); if (e) x.by = e.by; }));
  }
  /* 전투보다 먼저 본 기록 창(pq)과 BATTLE LOG(lq)는 기억해 두었다가 전투를 읽을 때마다 맞는 것을 찾아 씀 */
  function anKeep(q) { const i = AN.pq.findIndex((y) => sameSig(y.hash, q.hash)); if (i < 0) AN.pq.push(q); else if (qN(q) > qN(AN.pq[i])) AN.pq[i] = q; AN.pq = AN.pq.slice(-9); }
  function anKeepL(G) { if (AN.lq.indexOf(G) < 0) AN.lq = AN.lq.concat(G).slice(-9); }
  function anUse() { let n = 0; AN.pq = AN.pq.filter((q) => { try { if (anFix(q)) { n++; return false; } } catch (e) { return false; } return true; }); AN.lq = AN.lq.filter((G) => { try { if (anLogFix(G)) { n++; return false; } } catch (e) { return false; } return true; }); return n; }
  const AN_NEXT = '기록을 읽었습니다. 전투를 보여주세요';
  async function anAdd(r) { try { await anName(r); } catch (e) { r.ids = [E5(), E5()]; r.low = [[], []]; } r.no = AN.L.length ? AN.L[AN.L.length - 1].no + 1 : 1; AN.L.push(r); if (AN.L.length > 10) AN.L.shift(); AN.lg = null; anUse(); AN.i = AN.L.length - 1; anRegs(); if (st.ltab === 'a') renderLog(); }
  /* 분석한 전투를 자동으로 등록: 니케 10명이 모두 확실하고 한쪽이 전멸한 전투만. 나중에 니케나 승패를 고치면 먼저 올린 기록을 지우고 고친 것으로 다시 올림.
     r.rk = 등록하려던 기록, r.rg = 'add' 내가 올림 · 'dup' 이미 있던 기록 */
  const anRec = (r) => { const w = r.win, l = 1 - w; if (w < 0 || r.ids.some((d) => !d.every((x) => x && E.get(x))) || r.low.some((d) => d.some(Boolean)) || r.ids.some((d) => new Set(d.map(canon)).size < 5)) return null; const n = r.dead.slice(l * 5, l * 5 + 5).filter((x) => x !== null).length; return n === 5 || (n === 4 && r.end && r.end[l] < 0.01) ? { w: r.ids[w].slice(), l: r.ids[l].slice(), a: r.att === w ? 'w' : 'l', v: 'w' } : null; };
  function anReg(r) {
    if (!me()) return; const x = anRec(r), k = x ? recKeyOf(x) : ''; if ((r.rk || '') === k) return;
    if (r.rg === 'add') { const L = logGet(), j = L.recs.findIndex((q) => !q.s && recKeyOf(q) === r.rk); if (j >= 0) { const q = L.recs[j]; L.recs.splice(j, 1); logSave(L); if (!q.p) api({ del: [r.rk] }); } }
    r.rk = k; r.rg = !x ? '' : hasRec(x.w, x.l) ? 'dup' : logAdd([x]) > 0 ? 'add' : '';
  }
  const anRegs = () => AN.L.forEach((r) => { try { anRes(r); anReg(r); } catch (e) { /* 등록이 안 돼도 분석은 그대로 */ } });
  const anRgT = (r) => (r.rg === 'add' ? '등록됨' : r.rg === 'dup' ? '이미 있는 기록' : '');
  /* ---------- 전투가 끝난 뒤 게임의 '전투 기록' 창(니케 이름이 나옴)이 보이면 읽어서, 얼굴로 잘못 읽은 니케를 고침 ---------- */
  const PK = { h: null, p: null, c: null, on: false }; /* on = 지금 화면에 기록 창이 있고 아직 못 읽은 칸이 있음 */
  function anPeek(src) { /* 화면 한 장 → 기록 창에서 읽은 것 또는 null. 창 찾기는 무거우므로 화면이 멈췄고 전에 찾아본 화면과 다를 때만 */
    const th = frameOfSrc(src, 64); if (!th) return null; const L = new Float32Array(th.W * th.H); for (let i = 0; i < L.length; i++) L[i] = 0.299 * th.d[i * 4] + 0.587 * th.d[i * 4 + 1] + 0.114 * th.d[i * 4 + 2];
    const df = (P) => { if (!P || P.length !== L.length) return 1; let c = 0; for (let i = 0; i < L.length; i++) if (Math.abs(L[i] - P[i]) > 14) c++; return c / L.length; }, still = df(PK.p) < 0.008, seen = df(PK.c) < 0.008; PK.p = L; if (!still || (seen && !PK.on)) return null; PK.on = false;
    const D = frameOfSrc(src, dsW(src)); if (!D || D.W < 400) return null; const s0 = Math.min(D.W / 2000, D.H / 1125), seed = { s: s0, ox: (D.W - 2000 * s0) / 2, oy: (D.H - 1125 * s0) / 2 };
    let a = alignTo(D, RDLG, PK.h && PK.h.W === D.W && PK.h.H === D.H ? PK.h.f : seed); if (a.sc < WSURE && !seen) { const b = findWin(D, RDLG); if (b.sc > a.sc) a = b; } PK.c = L; if (a.sc < 0.75) return null;
    const F = frameOfSrc(src, 3840), k = F.W / D.W, f = { s: a.f.s * k, ox: a.f.ox * k, oy: a.f.oy * k }; if (!blReal(D, a.f) && !blReal(F, f)) return null; PK.h = { W: D.W, H: D.H, f: a.f };
    let al = alignTo(F, RDLG, f); if (al.sc < WSURE && !seen) { const x = findWin(F, RDLG, true); if (x.sc > al.sc) al = x; } const q = blProcess(F, '', al, true); if (q.err) return null; PK.on = qN(q) < 10; return q;
  }
  /* 읽은 기록이 어느 전투인지: 같은 자리 니케가 5명 이상, 쓰러진 칸이 8개 이상 같은 전투(게임 기록 창은 왼쪽이 공격이라 좌우가 바뀔 수 있음) */
  function anFix(q) {
    let b = null; const C = [q.cells.L, q.cells.R], Q = [q.L, q.R];
    AN.L.forEach((r, n) => [0, 1].forEach((o) => { let m = 0, d = 0; for (let s = 0; s < 2; s++) for (let i = 0; i < 5; i++) { const D = o ? 1 - s : s, x = r.ids[D][i], y = Q[s][i]; if (x && y && canon(x) === canon(y)) m++; if (!!C[s][i].dead === (r.dead[D * 5 + i] !== null)) d++; } if (m >= 5 && d >= 8 && (!b || m + d >= b.v)) b = { r, o, n, v: m + d }; }));
    if (!b) return null; const r = b.r; let ch = 0;
    [0, 1].forEach((s) => { const D = b.o ? 1 - s : s; Q[s].forEach((y, i) => { if (!y || !E.get(y)) return; const x = r.ids[D][i], same = x && canon(x) === canon(y); if (same && !r.low[D][i]) return; if (!same) { const j = r.ids[D].findIndex((z, k) => k !== i && z && canon(z) === canon(y)); if (j >= 0 && !Q[s][j]) { r.ids[D][j] = null; r.low[D][j] = true; } r.ids[D][i] = y; ch++; } r.low[D][i] = false; anLearn(r, D, i); }); });
    r.fix = r.low.every((d) => !d.some(Boolean)); anBy(r); return { r, ch };
  }
  /* ---------- 전투 뒤 BATTLE LOG 창을 스크롤해 보여 주면 전투 순서를 그대로 고침 ---------- */
  const evSig = (r) => r.ev.map((e) => [e.t, e.k, e.by, e.to].join()).join('|') + '/' + r.win;
  function anLogFix(G) { /* G = 이어 붙인 카드들. 가장 잘 맞는 전투를 골라 고침 */
    const L = AN.L.map((r) => Object.assign(window.doroBattle.logFit(r, G.S), { r })).filter((x) => x.ok).sort((a, b) => b.q + b.f - a.q - a.f || b.r.no - a.r.no), x = L[0]; if (!x) return null;
    const r = x.r, a = evSig(r); if (G.r !== r) { G.r = r; G.ev = r.ev; } r.ev = G.ev.map((e) => Object.assign({}, e)); r.lok = false; window.doroBattle.relog(r, G.S); /* 스크롤할 때마다 창을 열기 전 기록에서 다시 맞춤(덜 읽은 상태가 쌓이지 않게) */ anBy(r); return { r, ch: evSig(r) !== a };
  }
  function anLog(src) { /* 화면 공유: 창이 보이는 동안 이어서 읽음 */
    const G = AN.lg = AN.lg || window.doroBattle.logs(), n = G.push(src);
    if (n === null) { if (G.n && ++G.miss > 2) AN.lg = null; return !!(AN.lg && G.n); } G.miss = 0; if (!n && G.bad !== 1) return true; if (G.n < 3) return true;
    const x = anLogFix(G); G.bad = x ? 0 : 1; if (!x) { anKeepL(G); AN.live = AN_NEXT; anLvDraw(); return true; } AN.lq = AN.lq.filter((g) => g !== G);
    const r = x.r; AN.i = AN.L.indexOf(r); AN.lv = Object.assign({}, r, { id: 'r' + r.no, why: anWhy(r, anSum(r)) }); AN.live = '전투 ' + r.no + ' BATTLE LOG ' + G.n + '장 확인'; if (x.ch) renderLog(); anLvDraw(); return true;
  }
  const qN = (q) => q.L.concat(q.R).filter(Boolean).length;
  /* 영상 여러 개(한 덱에 하나씩 녹화한 것)도 한 번에 */
  async function anFiles(L) { if (AN.job) return; for (let i = 0; i < L.length; i++) { AN.fi = L.length > 1 ? (i + 1) + '/' + L.length + ' ' : ''; await anFile(L[i]); if (AN.stop) break; } AN.fi = ''; }
  async function anFile(f) {
    if (AN.job || !f) return; AN.job = 'file'; AN.pr = 0; AN.stop = false; AN.msg = ''; AN.nx = 0; renderLog(); let n = 0, bad = false, q = Promise.resolve(); const PQ = [], LQ = []; let lm = 9; const n0 = AN.L.length;
    try { await avLoad(); loadPorts(); const L = await window.doroBattle.file(f, { prog: (p) => { AN.pr = p; anSt(); }, stop: () => AN.stop, onIdle: (v) => { try { const x = anPeek(v); if (!x) return; const i = PQ.findIndex((y) => sameSig(y.hash, x.hash)); if (i < 0) PQ.push(x); else if (qN(x) > qN(PQ[i])) PQ[i] = x; } catch (e) { /* 기록 창은 없어도 됨 */ } }, onLog: (v) => { try { if (lm > 2) LQ.push(window.doroBattle.logs()); const k = LQ[LQ.length - 1].push(v); if (k === null) { if (!LQ[LQ.length - 1].n) { LQ.pop(); lm = 9; } else lm++; return lm < 3; } lm = 0; return true; } catch (e) { return false; } }, onBattle: (r) => { n++; q = q.then(() => anAdd(r)); } }); bad = !L; await q; PQ.forEach(anKeep); LQ.forEach((G) => { if (G.n > 2) anKeepL(G); }); const had = PQ.length + LQ.length; if (anUse() || (had && !n)) AN.nx = 1; } catch (e) { bad = !n; }
    anRegs(); AN.job = ''; AN.msg = bad ? '이 영상은 열 수 없습니다' : n || AN.stop ? '' : AN.nx ? (AN.pq.length + AN.lq.length ? AN_NEXT : '') : '영상에서 전투 화면을 찾지 못했습니다'; if (n > 1) AN.i = Math.max(0, Math.min(n0, AN.L.length - n)); renderLog();
  }
  /* ---------- 화면 공유 중 실시간 표시: 지금 읽은 덱과 로그. 탭 안과 떠 있는 작은 창에 같은 내용 ---------- */
  const anGrp = (ev) => { const G = []; ev.forEach((e) => { const g = G.find((x) => x.by === e.by && x.k === e.k && Math.abs(x.f - e.f) <= 8); if (g) { if (e.to != null) g.to.push(e.to); } else G.push({ by: e.by, k: e.k, f: e.f, t: e.t, to: e.to != null ? [e.to] : [] }); }); return G; }; /* 한 니케가 여럿에게 동시에 한 일은 한 줄로 */
  /* 전투 로그: '결정적인 순간' 옆 세모를 누르면 펴짐 */
  const anLogs = (r) => '<ol class="an-log">' + anGrp(r.ev).sort((x, y) => x.f - y.f).map((g) => { const T = [...new Set(g.to)].filter((i) => i !== g.by); return '<li><b>' + g.f + 'f</b>' + (g.by == null ? '' : anCard(r, g.by, 'mn')) + anIcon(g.k, g.t === r.att ? 1 : 0) + T.map((i) => anCard(r, i, 'mn' + (g.k === 'kill' ? ' dead' : ''))).join('') + '<small>' + AK[g.k] + '</small></li>'; }).join('') + '</ol>';
  function anLvHtml(pip) {
    const v = AN.lv; if (!v) return pip ? '<p class="wt">아레나 전투를 시작해 주세요</p>' : ''; const C = (i, c) => { const id = v.ids[i > 4 ? 1 : 0][i % 5]; return pip ? (id ? pipCard(id, c) : '<span class="p' + c + '">' + askCard((v.pic = v.pic || {})[i] || (v.pic[i] = anPic(v, i))) + '<em>?</em></span>') : anCard(v, i, 'mn' + c); };
    const G = anGrp(v.ev);
    return [0, 1].map((s) => '<div class="lr"><small>' + (s ? '상대' : '내 덱') + '<br>' + VSI(s === v.att ? 0 : 1) + '</small>' + [0, 1, 2, 3, 4].map((i) => C(s * 5 + i, v.dead[s * 5 + i] !== null ? ' dead' : '')).join('') + '</div>').join('') + (v.why ? '<p class="wy">' + v.why + '</p>' : '') + (v.fix ? '' : '<p class="tp">인식한 니케가 틀리다면 전투 기록 창을 추가로 보여주세요</p>') + (v.live || v.lok ? '' : '<p class="tp">분석이 틀리다면 BATTLE LOG를 천천히 내려주세요</p>')
      + '<div class="ll">' + G.slice(-6).reverse().map((g) => { const to = anTo(v, g, 0, C); return '<div><b>' + g.f + 'f</b>' + C(g.by, '') + anIcon(g.k, g.t === v.att ? 1 : 0) + to[0] + '<small>' + to[1] + '</small></div>'; }).join('') + '</div>';
  }
  function anLvDraw() {
    const t = AN.live || '전투를 기다리는 중', e = $('#an-lv'), w = AN.pip, k = AN.lv ? [AN.lv.id, AN.lv.ev.length, AN.lv.ids, AN.lv.why, AN.lv.fix, AN.lv.lok, AN.lv.ev.map((x) => x.by + ',' + x.to)].join() : ''; anSt();
    const n = w && !w.closed && w.document.getElementById('n'); if (n && n.textContent !== t) n.textContent = t;
    if (k === AN.lk) return; AN.lk = k; if (e) e.innerHTML = anLvHtml(false); if (n) { w.document.getElementById('v').innerHTML = anLvHtml(true); w.document.getElementById('c').textContent = AN.lv ? '기록 ' + AN.lv.ev.length + '개' : ''; }
  }
  function anLive(v) {
    if (!AN.lv || AN.lv.id !== v.id) { const o = AN.lv = Object.assign(v, { live: 1, ids: [E5(), E5()], low: [[], []], cast: [[null, null, null], [null, null, null]] }); anName(o).then(() => { AN.lk = ''; if (AN.lv === o) anLvDraw(); }).catch(() => {}); }
    else { const o = Object.assign(AN.lv, { ev: v.ev, att: v.att, dead: v.dead }), B = v.ev.filter((e) => /[123]/.test(e.k)); if (o.C && B.length !== o.nb) { o.nb = B.length; o.cast = [0, 1].map((s) => ['1', '2', '3'].map((k) => { const e = B.find((x) => x.t === s && x.k === k); return e ? { by: e.by0 === undefined ? e.by : e.by0 } : null; })); anName(o).then(anLvDraw).catch(() => {}); } else anBy(o); } /* 버스트를 쓸 때마다 단계에 맞춰 이름을 다시 봄 */
    anLvDraw();
  }
  async function anPipOpen() {
    const P = window.documentPictureInPicture; if (!P) return; let w; try { w = await P.requestWindow({ width: 360, height: 550, preferInitialWindowPlacement: true, disallowReturnToOpener: true }); } catch (e) { return; }
    AN.pip = w; AN.lk = ''; const d = w.document; d.title = 'DOROSYNC 분석'; pipHead(d, AN_PIP);
    d.body.innerHTML = '<div id="h"><span id="n"></span><span id="c"></span></div><div id="v"></div><div id="b"><button type="button">끝내기</button></div>'; d.querySelector('button').addEventListener('click', () => { if (AN.sh) AN.sh.stop('user'); });
    w.addEventListener('pagehide', () => { if (AN.pip !== w) return; AN.pip = null; if (AN.sh) AN.sh.stop('user'); }); anLvDraw();
  }
  const AN_PIP = AN_LV + 'body{height:100vh}#v{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:8px}.lr{padding:4px;border-radius:10px;background:#1d2129}.lr .p{--cw:44px}.lr>small,.ll small{color:#9aa5b8}.ll .p{--cw:22px}.ll .p em{display:none}.wt{margin:auto;color:#9aa5b8}.an-ic{flex:none;display:grid;place-items:center;width:24px;height:24px;border-radius:6px;background:#8c2b39}.an-ic.t1{background:#1d6f82}.an-ic img{width:22px;height:22px}';
  const anPipClose = () => { const w = AN.pip; AN.pip = null; if (w && !w.closed) { try { w.close(); } catch (e) { /* 무시 */ } } };
  async function anShare() {
    if (AN.job || AN.ask || AN.sh || WATCH.ask) return; AN.ask = true; if (WATCH.on || WATCH.stream) watchStop(); AN.msg = ''; AN.live = ''; AN.lv = null;
    try {
      await Promise.all([avLoad(), pipFirst(anPipOpen, anPipClose)]); AN.live = ''; AN.lv = null; AN.lk = ''; let was = 0, lt = 0;
      AN.sh = await window.doroBattle.share({
        onState: (R) => { try { const s = R.on ? '전투 읽는 중 ' + Math.floor(R.at) + '초' : ''; if (s !== was) { was = AN.live = s; anLvDraw(); } const now = performance.now(); if (R.on && now - lt > 180) { lt = now; const v = R.look(); if (v) anLive(v); } } catch (e) { /* 표시가 잘못돼도 읽기는 계속 */ } },
        onBattle: (r) => { anAdd(r).then(() => { AN.lv = Object.assign({}, r, { id: 'r' + r.no, why: anWhy(r, anSum(r)) }); AN.live = '전투 ' + r.no + ' 분석 완료' + (anRgT(r) ? ' · ' + anRgT(r) : ''); anLvDraw(); }); },
        onLog: (src) => { try { const k = anLog(src); if (k) anRegs(); return k; } catch (e) { return false; } },
        onIdle: (src) => { try { const q = anPeek(src); if (!q) return; const x = anFix(q); if (!x) { anKeep(q); AN.live = AN_NEXT; anLvDraw(); return; } const r = x.r; anRegs(); AN.i = AN.L.indexOf(r); AN.lv = Object.assign({}, r, { id: 'r' + r.no, why: anWhy(r, anSum(r)) }); AN.live = '전투 ' + r.no + (r.fix ? ' 니케 확인 완료' : ' 니케 확인 중'); if (x.ch || st.ltab === 'a') renderLog(); anLvDraw(); } catch (e) { /* 기록 창은 없어도 됨 */ } },
        onStop: () => { AN.job = ''; AN.sh = null; flushUp(); AN.lv = null; AN.lg = null; anPipClose(); if (window.doroAccount && window.doroAccount.hold) window.doroAccount.hold(false); renderLog(); },
      });
      AN.job = 'share'; loadPorts(); if (window.doroAccount && window.doroAccount.hold) window.doroAccount.hold(true);
    } catch (e) { AN.job = ''; AN.msg = shareErr(e); anPipClose(); }
    AN.ask = false;
    renderLog();
  }
  const AK = { 1: '1버스트', 2: '2버스트', 3: '풀버스트', hit: '강한 공격', kill: '전투 불능', inv: '무적', undy: '불굴', rev: '부활', stun: '기절', purge: '버프 해제' }, lastF = (r) => (r && r.cast.length ? r.cast[r.cast.length - 1].f : null);
  /* 전투 하나의 판정: 진 쪽(l)·이긴 쪽(w), 풀버스트를 켠 때(잰 값·계산값), 진 쪽을 가장 많이 쓰러뜨린 니케 */
  const anSd = (r, fn) => (r.ex ? bdMute(fn) : bdAs(r.att ? 'd' : 'a', fn)); /* 내 덱의 차지 속도를 넣어 계산 */
  function anSum(r) { return anSd(r, () => anSum0(r)); }
  function anSum0(r) {
    const w = r.win < 0 ? 0 : r.win, l = 1 - w, ok = r.ids.map((d) => d.every(Boolean)), fb = [0, 1].map((s) => (r.cast[s][2] ? r.cast[s][2].f : null)), lowN = r.low.map((d) => d.some(Boolean)), calc = [0, 1].map((s) => (ok[0] && ok[1] && !lowN[s] ? lastF(burstTime(r.ids[s], r.ids[1 - s], s !== r.att)) : null));
    const K = r.ev.filter((e) => e.k === 'kill' && e.ft === l), by = new Map(); K.forEach((e) => { const a = by.get(e.by) || []; a.push(e); by.set(e.by, a); }); const cl = (L) => Math.max(...L.map((e, i) => L.slice(i).filter((y) => y.f - e.f <= 60).length)), top = [...by.entries()].sort((a, b) => cl(b[1]) - cl(a[1]) || b[1].length - a[1].length || a[1][0].f - b[1][0].f)[0] || null;
    return { w, l, fb, calc, lowN, K, top, meas: !r.slow, d: !r.slow && fb[0] !== null && fb[1] !== null ? fb[l] - fb[w] : null, pre: K.filter((e) => fb[l] === null || e.f < fb[l]).length };
  }
  /* 불굴·무적이 이어지는 시간(초): 스킬 글에서 읽음 */
  const skSec = (id, k) => { const x = id && tgOf(id).find((y) => y[0] === k), m = x && /(?:무적|불굴) ([\d.]+)초/.exec(x.slice(1).join(' ')); return m ? +m[1] : 0; };
  /* 진 덱의 마지막 니케가 불굴(무적)이 끝나는 때 쓰러졌고, 이긴 덱의 불굴은 그때 아직 남아 있었는지 */
  function anEnd(r, a) {
    if (r.win < 0) return null; const S = (s) => r.ev.filter((e) => e.t === s && (e.k === 'undy' || e.k === 'inv') && e.to != null).map((e) => { const z = skSec(r.ids[s][e.by % 5], e.k); return { e, z, end: e.f + z * 60 }; }).filter((x) => x.z >= 3);
    const last = [0, 1, 2, 3, 4].map((i) => a.l * 5 + i).reduce((x, i) => ((r.dead[i] === null ? 1e9 : r.dead[i]) > (r.dead[x] === null ? 1e9 : r.dead[x]) ? i : x), a.l * 5), d = r.dead[last]; if (d === null) return null;
    const m = S(a.l).filter((x) => x.e.to === last && d >= x.end - 25 && d <= x.end + 60).pop(); if (!m) return null;
    const o = S(a.w).filter((x) => (r.dead[x.e.to] === null || r.dead[x.e.to] > d) && x.e.f < d && x.end >= m.end + 10).sort((x, y) => y.end - x.end)[0]; return o ? { m, o, d, gap: o.e.f - m.e.f, i: last } : null;
  }
  function anWhy(r, a) {
    const su = a.l ? '상대는 ' : '아군은 ', nm = (i) => esc(r.ids[i > 4 ? 1 : 0][i % 5] ? nameOf(r.ids[i > 4 ? 1 : 0][i % 5]) : 'P' + (i % 5 + 1)), T = a.top && a.top[1], sp = T ? T[T.length - 1].f - T[0].f : 0, bk = T ? r.cast[a.w].findIndex((c, k) => c && c.by === a.top[0] && T[0].f >= c.f - 12 && T[0].f <= c.f + (k > 1 ? 600 : 90)) : -1, hit = T ? '<b>' + nm(a.top[0]) + '</b>' + (bk >= 0 && T.length > 1 ? '의 ' + (bk + 1) + '버스트에 ' : '에게 ') + T.length + '명이 ' + (T.length > 1 ? sp < 3 ? '한꺼번에 ' : sp + 'f 사이에 ' : '') + '쓰러졌습니다' : '';
    if (r.win < 0 || !r.ev.length) return '전투 기록을 읽지 못했습니다';
    const en = anEnd(r, a); if (en) { const k = jo(AK[en.m.e.k], '이', '가'); return su + (en.gap >= 10 ? (a.d !== null && a.d < 0 ? '버스트를' : AK[en.m.e.k] + jo(AK[en.m.e.k], '을', '를')) + ' <b>' + en.gap + 'f 먼저</b> 켜서, ' : '') + '<b>' + nm(en.i) + '</b>의 ' + AK[en.m.e.k] + k + ' 상대보다 먼저 끝나 졌습니다'.replace('상대', a.l ? '아군' : '상대'); }
    if (a.fb[a.l] === null && a.K.length) return su + '풀버스트를 켜기 전에 ' + hit;
    if (a.d > 0 && a.pre) return su + '풀버스트가 <b>' + a.d + 'f 늦어</b>, 켜기도 전에 ' + a.pre + '명이 쓰러졌습니다';
    if (a.d >= 3) return su + '풀버스트가 <b>' + a.d + 'f 늦었고</b>, ' + (hit || '화력에서 밀렸습니다');
    if (a.d !== null && a.d <= -3) return su + '풀버스트를 ' + -a.d + 'f 먼저 켰지만, ' + (hit || '화력에서 밀렸습니다');
    return su + (hit || '화력에서 밀렸습니다');
  }
  /* 결정적인 순간(최대 4개). 로그·게이지로 확인되는 일만 적고, 화면에 안 나오는 원인(기절·디코이 충전·큐브)은 '추정'으로 적음 */
  const jo = (w, a, b) => { const c = String(w).replace(/[^가-힣A-Za-z0-9]/g, '').slice(-1), k = c.charCodeAt(0); return k >= 0xac00 && k <= 0xd7a3 ? ((k - 0xac00) % 28 ? a : b) : /[13678lmnr]/i.test(c) ? a : b; };
  function anKey(r, a) { return anSd(r, () => anKey0(r, a)); }
  function anKey0(r, a) {
    const { l, w, fb } = a, cut = r.halt > 1 || r.dim > 1, out = [], raw = (i) => { const id = r.ids[i > 4 ? 1 : 0][i % 5]; return id ? nameOf(id) : 'P' + (i % 5 + 1); }, N = (i) => '<b>' + esc(raw(i)) + '</b>', NJ = (i, x, y) => N(i) + jo(raw(i), x, y), LJ = (L, x, y) => L.map(N).join('·') + jo(raw(L[L.length - 1]), x, y), add = (f, v, t, ev) => out.push({ f, v, t, ev: ev || [] });
    const bt = [0, 1].map((s) => (r.ids[0].every(Boolean) && r.ids[1].every(Boolean) && !a.lowN[s] ? burstTime(r.ids[s], r.ids[1 - s], s !== r.att) : null)), al = (i, f) => r.dead[i] === null || r.dead[i] > f, idx = (s) => [0, 1, 2, 3, 4].map((i) => s * 5 + i), nk = (i) => E.get(r.ids[i > 4 ? 1 : 0][i % 5]) || {}, tag = (s, ks) => idx(s).filter((i) => nk(i).id && tgOf(nk(i).id).some((x) => ks.indexOf(x[0]) >= 0)), who = (s) => (s ? '상대 ' : '아군 '), stF = (s, x, y) => r.stun.filter((q) => (q.i > 4 ? 1 : 0) === s && q.f <= y && q.e >= x && q.e - q.f >= 20), endF = r.dur * 60;
    let g = [], T = -1, left = 0; /* ① 가장 많이 쓰러뜨린 니케가 1초 안에 몰아서 쓰러뜨린 때 */
    if (a.top) { T = a.top[0]; const K = a.top[1]; K.forEach((e, i) => { const x = K.slice(i).filter((y) => y.f - e.f <= 60); if (x.length > g.length) g = x; }); const f0 = g[0].f, n0 = idx(l).filter((i) => al(i, f0 - 1)).length, c1 = r.cast[w][0], mine = r.cast[w].findIndex((c, k) => c && c.by === T && f0 >= c.f - 12 && f0 <= c.f + (k > 1 ? 600 : 90)), ph = (left = n0 - g.length, !c1) || f0 < c1.f - 12 ? '버스트를 쓰기도 전에 ' : ''; add(f0, 100, ph + who(w) + N(T) + '의 ' + (mine >= 0 ? (mine + 1) + '버스트' : '공격') + '에 ' + who(l) + LJ(g.map((e) => e.to), '이', '가') + ' 쓰러져 ' + n0 + '명 → ' + (n0 - g.length) + '명', g); }
    const g0 = g.length ? g[0].f : 1e9, hit = new Set(g.map((e) => e.to));
    [l].forEach((s) => { /* ② 버스트가 끊긴 때: 게이지 → 1 → 2 → 3단계 사이가 정상(24~32f)보다 길거나 다음 단계를 못 씀 */
      for (let k = 0; k < 3; k++) {
        const c = r.cast[s][k], pv = k ? r.cast[s][k - 1] && r.cast[s][k - 1].f : r.fl[s]; if (pv == null) continue; const C = idx(s).filter((i) => { const n = nk(i); return n.id && (n.b === k + 1 || n.b === 0); }), pl = bt[s] && bt[s].cast.find((x) => x.b === k + 1), pi = pl ? idx(s).find((i) => nk(i).id && nk(i).id.replace('treasure', '') === pl.id) : undefined, st2 = stF(s, pv - 10, (c ? c.f : pv + 90) - 5).filter((q) => C.indexOf(q.i) >= 0), sus = st2.length ? '(' + NJ(st2[0].i, '이', '가') + ' ' + ((st2[0].e - st2[0].f) / 60).toFixed(1) + '초 기절)' : '', ev = r.ev.filter((e) => k && e.t === s && e.k === String(k));
        if (!c) { if (endF < pv + 90) break; const D = C.filter((i) => !al(i, pv + 40)); if (C.length && D.length === C.length && s === l && D.every((i) => hit.has(i))) { if (left > 1) out[0].t += '. ' + (k + 1) + '버스트를 이을 니케도 없어졌습니다'; } else if (C.length && D.length === C.length) add(pv, s === l ? 92 : 55, who(s) + LJ(D, '이', '가') + ' 쓰러져 ' + (k + 1) + '버스트를 이을 니케가 없었습니다', ev); else if (C.length && sus && !(cut)) add(pv, s === l ? 90 : 50, who(s) + (k + 1) + '버스트를 켜지 못했습니다 ' + sus, ev); break; }
        const d = c.f - pv - (k ? 32 : 26); if (cut || d < 20) continue; const dd = pi !== undefined && pi !== c.by && !al(pi, c.f); add(c.f, (s === l ? 86 : 50) + Math.min(6, d / 20), who(s) + (k + 1) + '버스트가 <b>' + d + 'f</b> 끊겼습니다 ' + (dd ? '(' + NJ(pi, '이', '가') + ' 먼저 쓰러짐)' : sus), r.ev.filter((e) => e.t === s && e.k === String(k + 1)));
      }
    });
    const A = r.cast[l][2] ? r.cast[l][2].by : bt[l] && bt[l].cast.length ? idx(l).find((i) => nk(i).id && nk(i).id.replace('treasure', '') === bt[l].cast[bt[l].cast.length - 1].id) : undefined; /* 진 덱의 주력: 3버스트를 쓴(쓸) 니케 */
    if (A !== undefined) { /* ③ 보호 스킬이 주력에게 안 들어감 */
      const G = new Map(); r.ev.forEach((e) => { if (e.t === l && (e.k === 'undy' || e.k === 'inv') && e.f >= 60 && e.to != null) { const k = e.k + e.by + ':' + Math.round(e.f / 12); (G.get(k) || G.set(k, []).get(k)).push(e); } });
      G.forEach((L) => { const lim = tgOf(nk(L[0].by).id || '').filter((x) => x[0] === L[0].k).map((x) => x.slice(1).join(' ')).join(' '), a0 = nk(A), b0 = nk(L[0].to); if ((/(?:방어형|화력형|지원형) 아군/.test(lim) && a0.c !== b0.c) || (/코드 아군/.test(lim) && a0.e !== b0.e)) return; if (L.some((e) => e.to === A) || L[0].by === A || (L.length === 1 && L[0].to === L[0].by)) return; const f = L[0].f, da = r.dead[A]; const P5 = l * 5 + 4, k5 = r.ev.find((e) => e.k === 'kill' && e.to === P5 && e.f < f && nk(e.by).w === 'SR'), sr = idx(w).filter((i) => nk(i).w === 'SR'), low = tgOf(nk(L[0].by).id || '').some((x) => x.slice(1).some((t) => t.indexOf('체력 낮은') >= 0)), why = who(l) + (k5 ? '5번 ' + NJ(P5, '이', '가') + ' ' + N(k5.by) + '의 저격에 먼저 쓰러지고, ' : low && L.some((e) => e.to === P5) && sr.length ? sr.map(N).join('·') + '의 저격이 5번에 몰려(추정) ' : ''); if (da !== null && da > f && da - f < 240) add(f, 88, why + N(L[0].by) + '의 ' + AK[L[0].k] + '이 ' + LJ(L.map((e) => e.to), '으로', '로').replace(/으로$|로$/, '') + '에게 들어가, 주력인 ' + NJ(A, '이', '가') + ' 보호 없이 ' + da + 'f에 쓰러졌습니다', L); });
      if (r.dead[A] !== null && !r.cast[l][2] && !hit.has(A)) add(r.dead[A], 84, who(l) + '주력인 ' + NJ(A, '이', '가') + ' 풀버스트를 켜기 전에 쓰러졌습니다', r.ev.filter((e) => e.k === 'kill' && e.to === A));
    }
    if (T >= 0) { /* ④ 상대 주력이 산 이유: 보호 스킬 · 앞자리(P1)가 오래 맞아 줌 */
      const secs = (e) => skSec(nk(e.by).id, e.k), pr = r.ev.filter((e) => e.t === w && (e.k === 'inv' || e.k === 'undy') && e.to === T && e.f < g0).pop();
      if (pr && al(T, g0 + 60)) { const z = secs(pr), en = pr.f + z * 60, hb = z ? r.ev.filter((e) => e.t === l && (e.to === T || e.k === '3') && e.f >= pr.f && e.f <= en) : [], tm = z ? ' ' + z + '초(' + pr.f + '~' + Math.round(en) + 'f)' : ''; add(pr.f, hb.length ? 78 : 58, who(w) + (pr.by === T ? NJ(T, '이', '가') : N(pr.by) + '의 스킬로 ' + NJ(T, '이', '가')) + ' ' + AK[pr.k] + tm + (hb.length ? ' 상태라 ' + who(l) + N(hb[hb.length - 1].by) + (hb[hb.length - 1].k === '3' ? '의 풀버스트 시작을' : '의 공격을') + ' 버텼습니다' : '이 됐습니다'), [pr]); }
      const P1 = w * 5, fd = r.dead[P1]; if (T % 5 >= 2 && al(T, g0 + 60) && (fd === null || fd > g0 + 30)) add(fd === null ? Math.round(endF) : fd, 72, who(w) + N(P1) + '(P1)' + jo('일', '이', '가') + ' ' + (fd === null ? '끝까지' : fd + 'f까지') + ' 버티는 동안 ' + N(T) + '(P' + (T % 5 + 1) + ')' + jo('이삼사오'[T % 5 - 1], '이', '가') + ' 안전했습니다', r.ev.filter((e) => e.k === 'kill' && e.to === P1));
    }
    if (!r.slow) { /* ⑤ 충전 */
      const d = r.fl[l] !== null && r.fl[w] !== null ? r.fl[l] - r.fl[w] : 0; if (d >= 8 && r.fl[l] > g0 && g.length > 2) add(r.fl[w], 88, who(w) + '게이지가 먼저 차, ' + (l ? '상대는' : '아군은') + ' 버스트를 켜기 전에 당했습니다'); else if (d >= 8) add(r.fl[l], 70 + Math.min(18, d / 3), who(l) + '게이지가 <b>' + d + 'f</b> 늦게 찼습니다');
      const x = bt[w] && r.fl[w] !== null ? bt[w].full - r.fl[w] : 0, sh = tag(l, ['decoy', 'shield']); if (x >= 8) add(r.fl[w], 66, who(w) + '게이지가 계산보다 <b>' + x + 'f</b> 빨리 찼습니다 (' + (sh.length ? sh.map(N).join('·') + '의 디코이·보호막을 때려 찼거나 ' : '') + '큐브·차지 속도로 추정)');
    }
    [l, w].forEach((s) => idx(s).forEach((i) => { /* ⑥ 아군이 쓰러지면 충전(로산나) */
      const x = tgOf(nk(i).id || '').find((y) => y[0] === 'gauge'), t = x && x.slice(1).find((y) => /^아군이 쓰러지면/.test(y)); if (!t) return; const lim = r.fl[s] !== null ? r.fl[s] + 6 : r.cast[s][0] ? r.cast[s][0].f : 0, D = r.ev.filter((e) => e.k === 'kill' && e.ft === s && e.to !== i && e.f <= lim && al(i, e.f)), m = /([\d.]+)% 충전/.exec(t); if (!D.length) return;
      add(D[0].f, s === w ? 83 : 45, who(s) + (D[0].to % 5 + 1) + '번 ' + NJ(D[0].to, '이', '가') + ' 일찍 쓰러져 ' + NJ(i, '이', '가') + ' 버스트 게이지' + (m ? ' ' + +(m[1] * D.length).toFixed(1) + '%' : '') + '를' + ' 얻었습니다', D);
    }));
    r.purge.forEach((q) => { const pg = tag(1 - q.s, ['purge']); if (q.s !== l || !pg.length || cut) return; add(q.f, q.to.indexOf(A) >= 0 ? 86 : 74, who(w) + NJ(pg[0], '이', '가') + ' ' + LJ(q.to, '의', '의') + ' 버프를 해제했습니다', [q]); }); /* ⑦ 버프 해제: 얼굴 위 아이콘이 줄어든 때 */
    stF(l, 0, 1e9).filter((q) => q.e - q.f >= 40 && !out.some((x) => x.t.indexOf('초 기절') >= 0 && Math.abs(x.f - q.e) < 60)).sort((x, y) => (y.i === A) - (x.i === A) || (y.e - y.f) - (x.e - x.f)).slice(0, 1).forEach((q) => { const z = (q.e - q.f) / 60, by = tag(w, ['stun']), solo = idx(l).filter((i) => al(i, q.f + 30)).length === 1; add(q.f, (q.i === A ? 80 : solo ? 76 : 62) + Math.min(8, z * 2), who(l) + (q.i === A ? '주력인 ' : solo ? '마지막 남은 ' : '') + NJ(q.i, '이', '가') + ' ' + (by.length === 1 ? N(by[0]) + '에게 ' : '') + z.toFixed(1) + '초 기절했습니다', [q]); });
    { /* ⑧ 상대 체력이 다시 오른 때(위쪽 체력 막대) */
      let lo = 9, b = null; const H = r.hp.map((x, i, S) => [x[0], [0, 1, 2, 3, 4].map((d) => (S[i + d - 2] || x)[w + 1]).sort((p, q) => p - q)[2]]); let at = 0; H.forEach(([t, v]) => { if (t * 60 < 60) return; if (v < lo) { lo = v; at = t; } else if (v - lo > (b ? b.d : 0.08)) b = { d: v - lo, lo, v, t, at }; });
      if (b && b.lo > 0.02 && !(cut)) { const HL = ['heal', 'hot', 'lifesteal'], f0 = b.at * 60, f1 = b.t * 60, bs = [], ps = [];
        idx(w).forEach((i) => { const n = nk(i), c = r.cast[w].find((x) => x && x.by === i); if (c && c.f <= f1) ((n.fx && n.fx.acts) || []).forEach((q) => (q.eff || []).forEach((e) => { if (HL.indexOf(e.k) >= 0 && c.f + (e.s || 1) * 60 >= f0 && (q.to === 'ally' || (q.to === 'self' && al(i, f1))) && bs.indexOf(i) < 0) bs.push(i); })); if (al(i, f0) && (n.pas || []).some((q) => (q.to === 'ally' || q.to === 'self') && (q.eff || []).some((e) => HL.indexOf(e.k) >= 0))) ps.push(i); });
        const hs = (bs.length ? bs : ps).slice(0, 2); add(Math.round(f1), 60 + Math.min(25, b.d * 100), (w ? '상대가 ' : '아군이 ') + (hs.length ? hs.map(N).join('·') + '의 회복(추정)으로 ' : '') + '체력을 ' + Math.round(b.lo * 100) + '% → ' + Math.round(b.v * 100) + '%로 되찾았습니다'); }
    }
    { const en = anEnd(r, a); if (en) { const q = AK[en.m.e.k], q2 = AK[en.o.e.k]; add(en.d, 110, who(l) + N(en.i) + '의 ' + q + jo(q, '이', '가') + ' 끝나 쓰러졌습니다 (' + en.m.e.f + '~' + Math.round(en.m.end) + 'f). ' + who(w) + N(en.o.e.to) + '의 ' + q2 + jo(q2, '은', '는') + ' ' + Math.round(en.o.end) + 'f까지 남아 있었습니다', [en.m.e, en.o.e].concat(r.ev.filter((e) => e.k === 'kill' && e.to === en.i))); } } /* ⑨ 불굴·무적이 먼저 끝남 */
    [l, w].forEach((s) => { /* ⑩ 그 밖에 한 니케가 여럿을 한꺼번에 쓰러뜨린 때. 진 쪽이 한 것도 넣음 */
      const by = new Map(); r.ev.forEach((e) => { if (e.k === 'kill' && e.t === s && g.indexOf(e) < 0 && e.to != null) (by.get(e.by) || by.set(e.by, []).get(e.by)).push(e); });
      by.forEach((K, i) => { let b = []; K.forEach((e, k) => { const x = K.slice(k).filter((y) => y.f - e.f <= 60); if (x.length > b.length) b = x; }); if (b.length < 2) return; const f0 = b[0].f, o = 1 - s, n0 = idx(o).filter((q) => al(q, f0 - 1)).length, m = r.cast[s].findIndex((c, k) => c && c.by === i && f0 >= c.f - 12 && f0 <= c.f + (k > 1 ? 600 : 90)); add(f0, 83 + 4 * b.length, who(s) + N(i) + '의 ' + (m >= 0 ? (m + 1) + '버스트' : '공격') + '에 ' + who(o) + LJ(b.map((e) => e.to), '이', '가') + ' 쓰러져 ' + n0 + '명 → ' + (n0 - b.length) + '명', b); });
    });
    return out.sort((x, y) => y.v - x.v).slice(0, 4).sort((x, y) => x.f - y.f);
  }
  /* 이긴 덱을 잡는 덱. 상대 풀버스트는 영상에서 잰 때로 보고, 공격 탭과 같이 이길 확률 순. 확률이 같으면 ① 그보다 먼저 켜는 덱 ② 버티는 스킬(무적·불굴·부활·보호막·도발…)이 있는 덱 ③ 나머지 순 */
  const HOLD = new Set(['wind', 'elec', 'zombie', 'inv', 'undy', 'rev', 'taunt', 'decoy', 'shield', 'share', 'hide']);
  /* 분석한 전투로 본 육성 차이: 내 덱의 공격력·체력을 바꿔 가며 시뮬레이션해, 이긴 쪽과 쓰러진 때가 실제와 가장 비슷한 배수를 찾음. 한 판에는 운도 섞이므로 절반만 씀(여러 판이면 평균) */
  function anGap(r) { return bdMute(() => anGap0(r)); }
  function anGap0(r) {
    if (r.gap && r.gap.k === r.ids.join('>') + r.win) return r.gap.g; const S = smGet(); let g = 1; if (S && r.win >= 0 && r.ids.every((d) => d.length === 5 && d.every((x) => x && E.get(x)))) { const A = r.ids[r.att], B = r.ids[1 - r.att], at = (s) => [0, 1, 2, 3, 4].map((i) => r.dead[s * 5 + i]), W = [at(r.att), at(1 - r.att)], w = r.win === r.att ? 0 : 1; let best = 1e9;
      [0.65, 0.72, 0.8, 0.88, 0.94, 1, 1.06, 1.14, 1.25, 1.4, 1.55].forEach((q) => { let e = 1.5 * Math.abs(Math.log(q)); [7, 138, 269].forEach((sd) => { const o = S.run(A, B, { g: [[q, q], [1, 1]], seed: sd }); if (!o) return; e += (o.win === w ? 0 : 1) / 1.5; W.forEach((T, s) => T.forEach((f, i) => { const y = o.dead[s][i]; e += (f === null || y === null ? (f === y ? 0 : 1) : Math.min(1, Math.abs(f - y) / 300)) / 15; })); }); if (e < best - 1e-9) { best = e; g = q; } }); if (r.att) g = 1 / g; }
    r.gap = { k: r.ids.join('>') + r.win, g }; return g; /* 1보다 작으면 내 덱이 약함 */
  }
  const anGapR = (F) => { const L = F.filter((r) => !r.ex).map((r) => Math.log(anGap(r))); return L.length ? Math.exp(0.5 * L.reduce((a, b) => a + b, 0) / L.length) - 1 : 0; };
  const withGap = (F, fn) => { const o = smR; smR = +anGapR(F).toFixed(3); try { return fn(); } finally { smR = o; } };
  const anRecs = (r, a) => withGap([r], () => anRecs0(r, a));
  function anRecs0(r, a) {
    const Q = r.ids[a.w], bad = setKey(r.ids[a.l].filter(Boolean)), foe = a.meas && a.fb[a.w] !== null ? a.fb[a.w] : a.calc[a.w], S = deckStats(); let L = recsFor(Q, true).filter((x) => setKey(x.deck) !== bad), rec = L.length > 0; const met = (x) => x.c.W + x.c.L > 0;
    if (!rec) { const k = setKey(Q); L = [...S.dk.values()].filter((o) => o.k !== k && o.k !== bad && o.n >= 3 && o.w > o.n - o.w).sort((x, y) => adj([y.w, y.n]) - adj([x.w, x.n])).slice(0, 60).map((o) => [o, clampP(vsModel()(o.deck, Q))]).sort((x, y) => y[1] - x[1]).slice(0, 40).map(([o, p]) => ({ p, deck: o.deck, c: { deck: o.deck, w: [0, 0, 0], l: [0, 0, 0], W: 0, L: 0, near: new Map() }, no: lacks(o.deck), rt: '승률 ' + pct([o.w, o.n]) + ' · ' + o.n + '판' })); }
    const en = anEnd(r, a); L.forEach((x, i) => { const f = lastF(burstTime(x.deck, Q, a.l !== r.att)), o = S.dk.get(setKey(x.deck)); x.i = i; x.d = f !== null && foe !== null ? f - foe : null; x.gr = en ? 0 : x.d !== null && x.d < -SAME ? 0 : o && dkTags(o).some((t) => HOLD.has(t[0])) ? 1 : 2; x.nt = (x.rt ? x.rt + '<br>' : '') + (x.d === null ? '' : x.d ? (a.w ? '상대' : '내 덱') + '보다<br><b class="' + (x.d < 0 ? 'g' : 'r') + '">' + Math.abs(x.d) + 'f ' + (x.d < 0 ? '빠름' : '느림') + '</b>' : (a.w ? '상대' : '내 덱') + (a.w ? '와' : '과') + ' 같은 때 버스트'); });
    L = L.sort((x, y) => x.no.length - y.no.length || y.p - x.p || x.gr - y.gr || x.i - y.i).slice(0, 3); return { rec: L.some(met), L };
  }
  const anIc = {}; const icFill = () => avLoad().then(() => document.querySelectorAll('[data-ic]:empty').forEach((x) => { const k = x.dataset.ic; x.innerHTML = '<img alt="" src="' + (anIc[k] || (anIc[k] = window.doroBattle.icon(k))) + '">'; })).catch(() => {}); /* 아이콘은 분석 파일에 들어 있어, 아직 안 받았으면 받은 뒤 채움 */
  function anIcon(k, t) { if (!anIc[k] && !window.doroBattle) return '<i class="an-ic t' + t + '" data-ic="' + k + '"></i>'; if (!anIc[k]) anIc[k] = window.doroBattle.icon(k); return '<i class="an-ic t' + t + '"><img alt="" src="' + anIc[k] + '"></i>'; }
  function anPic(r, i) { const c = r.face[i], cv = document.createElement('canvas'); cv.width = 49; cv.height = 58; const g = cv.getContext('2d'), d = g.createImageData(49, 58); for (let p = 0, q = 0; p < c.length; p += 3, q += 4) { d.data[q] = c[p]; d.data[q + 1] = c[p + 1]; d.data[q + 2] = c[p + 2]; d.data[q + 3] = 255; } g.putImageData(d, 0, 0); return cv.toDataURL(); }
  function anCard(r, i, cls) { const s = i > 4 ? 1 : 0, id = r.ids[s][i % 5]; return id ? pkCard(id, cls) : '<span class="ar-pk ' + cls + '">' + askCard((r.pic = r.pic || {})[i] || (r.pic[i] = anPic(r, i))) + '<em>?</em></span>'; }
  function anRow(r, a, s) { /* 한 덱: 니케 5명(쓰러진 때)과 풀버스트를 켠 때 */
    const f = a.fb[s], c = a.calc[s], df = f !== null && c !== null && a.meas ? f - c : 0;
    return '<div class="an-dk ' + (s === a.w ? 'w' : 'l') + '"><div class="an-hd"><b>' + (s === a.w ? '이긴 덱' : '진 덱') + '</b><small>' + (s ? '상대' : '내 덱') + VSI(s === r.att ? 0 : 1) + '</small></div><div class="an-ns">' + [0, 1, 2, 3, 4].map((i) => { const k = s * 5 + i, x = r.dead[k]; return (r.ex ? '<span>' : '<button type="button" data-anfix="' + k + '" title="다른 니케로 바꾸기">') + anCard(r, k, (x !== null ? 'dead' : '') + (r.low[s] && r.low[s][i] ? ' ask' : '')) + '<small>' + (x !== null ? x + 'f' : '생존') + '</small>' + (r.ex ? '</span>' : '</button>'); }).join('') + '</div>'
      + '<div class="an-fb"><small>풀버스트</small><b>' + (f === null ? '못 켬' : a.meas ? f + 'f' : '-') + '</b>' + (f !== null && !a.meas ? '<small>컷신 켜짐</small>' : '') + (c !== null && f !== null && a.meas ? '<small>계산 ' + c + 'f' + (Math.abs(df) >= 3 ? ' <em class="' + (df < 0 ? 'q' : '') + '">' + Math.abs(df) + 'f ' + (df < 0 ? '빠름' : '느림') + '</em>' : '') + '</small>' : '') + (r.fl[s] !== null && a.meas ? '<small class="ch">충전 ' + r.fl[s] + 'f</small>' : '') + '</div></div>';
  }
  /* 받은 니케: 모두면 '전체', 넷부터(번호가 붙은 줄은 셋부터)는 둘만 보이고 나머지는 +n */
  function anTo(r, g, hot, C) {
    const T = [...new Set(g.to)], N = T.length; if (!N || (N === 1 && T[0] === g.by)) return ['', AK[g.k]]; const s = T[0] > 4 ? 5 : 0, lv = [0, 1, 2, 3, 4].filter((i) => { const d = r.dead[s + i]; return d === null || d >= g.f - 8; }).length;
    if (N > 3 && N >= lv) return ['', '전체 ' + AK[g.k]]; const m = N > 3 || (N === 3 && hot) ? 2 : N;
    return ['<span class="to">' + T.slice(0, m).map((i) => C(i, g.k === 'kill' ? ' dead' : '')).join('') + (N > m ? '<em>+' + (N - m) + '</em>' : '') + '</span>', (N > 1 && g.k !== 'purge') || hot > 1 || (hot && g.k === 'kill') ? '' : AK[g.k]];
  }
  function anMo(r, a, ev) { /* 결정적인 순간에 나온 니케와 아이콘: 같은 니케가 한 같은 일은 하나로 */
    const who = (s, k) => { const L = [0, 1, 2, 3, 4].map((i) => s * 5 + i).filter((i) => { const id = r.ids[s][i % 5]; return id && tgOf(id).some((x) => x[0] === k); }); return L.length === 1 ? L[0] : null; }, G = [];
    ev.forEach((e) => { const x = e.k ? { by: e.by, k: e.k, t: e.t, to: e.to == null ? [] : [e.to] } : e.to ? { by: who(1 - e.s, 'purge'), k: 'purge', to: e.to } : { by: who(e.i > 4 ? 0 : 1, 'stun'), k: 'stun', to: [e.i] }, g = G.find((q) => q.by === x.by && q.k === x.k); if (g) g.to.push(...x.to); else G.push(Object.assign(x, { to: x.to.slice() })); });
    return G.length ? '<div class="an-mo">' + G.map((g) => { const T = [...new Set(g.to)].filter((i) => i !== g.by); return '<span>' + (g.by == null ? '' : anCard(r, g.by, 'mn')) + (g.k === 'stun' || g.k === 'purge' ? '' : anIcon(g.k, g.t === r.att ? 1 : 0)) + T.map((i) => anCard(r, i, 'mn' + (g.k === 'kill' ? ' dead' : ''))).join('') + '</span>'; }).join('') + '</div>' : '';
  }
  const I_REC = '<em><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.750 5.700 6.250.85-4.550 4.350 1.120 6.200L12 17.100 6.430 20.100l1.120-6.200L3 9.550l6.250-.85z" fill="#ffc81e" stroke="#ffc81e" stroke-width="2.600" stroke-linejoin="round"/></svg>추천</em>'; /* 등록·분석의 '화면 공유'에 붙는 추천 표시 */
  function anPanel() {
    return (AN.job ? '<div class="an-job"><span id="an-st"></span><button type="button" class="ghost sm" data-anstop>중지</button></div>' + (AN.job === 'share' ? '<div id="an-lv" class="an-lv">' + anLvHtml(false) + '</div>' : '') : '<div class="lg-rg">' + (canWatch() ? '<button type="button" class="lg-rb" data-anshare>' + I_REC + I_SCREEN + '<b>화면 공유</b></button>' : '') + '<label class="lg-rb">' + I_VID + '<b>영상</b><input type="file" id="an-file" accept="video/*" multiple hidden></label></div><p class="an-tip" id="an-st"></p>') + '<p class="an-tip">게임 설정에서 스킬 컷신을 끄면 더 정확합니다</p>';
  }
  /* 분석한 전투가 없을 때 보여 주는 예시: 실제로 분석했던 전투 하나(사용법 '분석' 장면과 같은 전투). [프레임, 쪽(0 = 내 덱), 한 일, 한 니케, 받은 니케] */
  const EX_D = [['자칼', '블랑', '스노우 화이트 : 헤비암즈', '리버렐리오', '홍련 : 신살'], ['목단', '신 : 스위프트 바니', '블랑', '홍련 : 신살', '스노우 화이트 : 헤비암즈']], exD = () => EX_D.map((d) => d.map((x) => byKo[x].id));
  const EX_LV = [[165, 0, '1', 0], [198, 0, '2', 1], [198, 0, 'undy', 1, 2], [217, 1, '1', 5], [225, 0, '3', 2], [235, 0, 'kill', 4, 6], [248, 1, '2', 7], [250, 1, 'undy', 7, 9], [262, 1, 'kill', 9, 4], [270, 1, 'kill', 5, 0], [274, 1, '3', 8], [292, 1, 'kill', 9, 1], [293, 1, 'kill', 8, 3], [377, 0, 'kill', 2, 5], [398, 0, 'kill', 2, 8], [793, 1, 'kill', 9, 2]];
  function anEx() {
    const dead = Array(10).fill(null), cast = [[null, null, null], [null, null, null]], ev = EX_LV.map(([f, t, k, by, to]) => { if (k === 'kill') dead[to] = f; if (/[123]/.test(k)) cast[t][k - 1] = { f, by }; return { f, t, k, by, to, ft: k === 'kill' ? 1 - t : t }; });
    const ids = exD(); return { ex: 1, no: 0, ids, exp: bdMute(() => vsCalc(ids[0], ids[1]).p), low: [[], []], win: 1, att: 0, ev, cast, dead, fl: [null, null], stun: [], purge: [], hp: [], dur: 14, halt: 0, dim: 0, slow: false };
  }
  /* ---------- 예상과 다른 점 ----------
     싸우기 전의 예상(이길 확률·승부처·풀버스트)과 실제 전투를 견줌. r.pre = { k 두 덱, p 내가 이길 확률 }: 이 전투를 기록으로 배우기 전에 한 번만 계산해 둠. 추천받고 싸운 덱이면 추천할 때 보인 확률 */
  function anPre(r) { return anSd(r, () => anPre0(r)); }
  function anPre0(r) {
    if (r.win < 0 || !anRec(r)) return null; const k = r.ids.map((d) => d.join()).join('>') + r.att; if (r.pre && r.pre.k === k) return r.pre; const A = r.ids[r.att], B = r.ids[1 - r.att], e = r.att ? null : rsNow(A, B), q = vsCalc(A, B).p; return (r.pre = { k, p: e && e.p ? e.p / 100 : r.att ? 1 - q : q });
  }
  /* 분석한 전투를 '싸운 결과'로도 남김(내가 공격한 전투만). 니케나 승패를 고치면 고친 대로 */
  function anRes(r) {
    const P = r.ex ? null : anPre(r), k = P ? P.k + '=' + r.win : ''; if ((r.rsk || '') === k) return; if (r.rsd) { rsSet(r.rsd[0], r.rsd[1], null); r.rsd = null; } r.rsk = k; if (!P || r.att) return; rsSet(r.ids[0], r.ids[1], r.win ? 0 : 1, P.p * 100); r.rsd = [r.ids[0].slice(), r.ids[1].slice()]; rsApply();
  }
  /* 승부처 조건이 실제로 이루어졌는지. c = winKey 의 조건, me = 내 쪽(0·1). 화면에서 확인할 수 없는 조건은 null */
  const skLk = (V, e, x) => (skT(V).to[e] || []).some((y) => canon(y) === canon(x));
  function anHit(r, c, me, V, s) { /* V·s = 예상(vsPlan)과 그 안에서 내 쪽 번호 */
    const fo = 1 - me, at = (e, x) => { const i = r.ids[e].findIndex((y) => y && canon(y) === canon(x)); return i < 0 ? -1 : e * 5 + i; }, dI = (i) => (i < 0 || r.dead[i] === null ? Infinity : r.dead[i]), dead = (e, x) => dI(at(e, x)), cast = (e, x) => { const i = at(e, x), q = r.cast[e].find((y) => y && y.by === i); return q ? q.f : Infinity; }, c3 = (e) => (r.cast[e][2] ? r.cast[e][2].f : Infinity), evs = (e, x, k) => { const i = at(e, x); return r.ev.filter((v) => v.k === k && v.by === i); }, held = (e, x) => { const i = at(e, x); return r.stun.some((q) => q.i === i && q.e - q.f >= 20); };
    const x = c.x, y = c.y, t = c.t, M = V && V.main[s], F = V && V.main[1 - s]; if (!x) return null;
    switch (c.k) {
      case 'kill': return dead(fo, y) <= c3(fo);
      case 'race': return c3(me) < Math.min(cast(fo, y), 1e8);
      case 'last': return c3(me) < Infinity;
      case 'stun': case 'mystun': return cast(me, x) <= Math.min(cast(fo, y), 1e8) + 10;
      case 'pierce': return evs(me, x, 'kill').length >= (/여럿/.test(t) ? 2 : 1);
      case 'guard': case 'guardD': { const f = cast(fo, y); return f === Infinity ? true : [0, 1, 2, 3, 4].filter((i) => { const d = dI(me * 5 + i); return d >= f - 5 && d <= f + 70; }).length < 2; }
      case 'undyf': { const f = cast(fo, y); return evs(me, x, 'kill').some((e) => e.f <= Math.min(f, 1e8) + 10); }
      case 'ros': { const f = cast(fo, y); return evs(me, x, 'kill').filter((e) => e.f <= Math.min(f, 1e8) + 10).length > 1; }
      case 'mu': { const m = V && skT(V).mu, all = (e) => Math.max(...[0, 1, 2, 3, 4].map((i) => dI(e * 5 + i))), a = m && !m.n[s] ? all(me) : dead(me, x), b = m && !m.n[1 - s] ? all(fo) : dead(fo, y); return a === b ? null : b < a; } /* 불굴이 끝난 뒤 누구의 딜러가 먼저 쓰러졌는지 */
      case 'buff': return cast(me, x) <= Math.min(cast(fo, y), 1e8) + 20;
      case 'rev': return null;
      case 'bait': return dead(me, y) < cast(me, x);
      case 'undy': { if (/한 명만/.test(t)) { const U = evs(fo, y, 'undy')[0]; return U && F ? r.ids[fo].some((z, i) => skLk(V, 1 - s, z) && fo * 5 + i !== U.to && dI(fo * 5 + i) < U.f + 600) : null; } const mine = at(me, y) >= 0 && !/대신|버티면/.test(t), U = mine ? evs(me, x, 'undy') : evs(fo, y, 'undy'); if (mine) return U.some((e) => e.to === at(me, y)); return /대신/.test(t) && F ? !U.some((e) => e.to === at(fo, F)) : null; }
      case 'bis': { if (/먼저 켜지면/.test(t)) { const I = evs(me, x, 'inv')[0]; return !!I && I.f <= cast(fo, y) + 20; } if (!/한 번에/.test(t)) return null; const I = evs(fo, y, 'inv')[0], K = evs(me, x, 'kill'); return K.length > 0 && K[0].f <= (I ? I.f : Infinity); }
      case 'rnd': return at(me, x) < 0 ? null : /비켜 가/.test(t) ? !held(me, x) && cast(me, x) < Infinity : r.stun.length ? held(fo, y) : null;
      case 'taunt': return at(me, y) < 0 && /끌려가더라도/.test(t) ? (F ? dead(fo, F) < Infinity : null) : M ? dead(me, M) > Math.min(cast(fo, y), 1e8) + 70 : null;
      case 'bay': return /3버스트가 나오기 전에/.test(t) ? cast(me, x) < c3(fo) : dead(fo, y) < cast(fo, y);
      case 'tex': return /3버스트를 켜기 전에/.test(t) ? dI(fo * 5) <= c3(fo) : c3(me) < dI(me * 5);
      case 'purge': return /살아남으면/.test(t) ? dead(me, x) > c3(me) : null;
      default: return null;
    }
  }
  function anDiff(r, a) { return anSd(r, () => anDiff0(r, a)); }
  function anDiff0(r, a) {
    const P = r.pre || (r.ex ? { p: r.exp } : null); if (!P || r.win < 0) return ''; const won = r.win === 0, p = Math.round(P.p * 100), A = r.ids[r.att], B = r.ids[1 - r.att], L = [], li = (c, t, x, em, bad) => L.push('<li' + (c ? ' class="' + c + '"' : '') + '><b>' + t + '</b><span>' + x + '</span>' + (em ? '<em' + (bad ? ' class="r"' : '') + '>' + em + '</em>' : '') + '</li>');
    const off = won !== p >= 50; li('', '결과', '이길 확률을 <strong>' + p + '%</strong>로 예상했습니다', won ? '승리' : '패배', !won); let df = off ? 1 : 0;
    const V = vsPlan(A, B), s = r.att === 0 ? 0 : 1; if (V) { const z = winKey(V, s, '내 덱', p), y = winKey(V, 1 - s, '상대 덱', 100 - p, (z && z.c) || {}) || ((w) => (w && w.c && z && z.c && [w.c.x, w.c.y].map(canon).sort().join() !== [z.c.x, z.c.y].map(canon).sort().join() ? w : null))(winKey(V, 1 - s, '상대 덱', 100 - p)), ok = z && z.c ? anHit(r, z.c, 0, V, s) : null, no = y && y.c ? anHit(r, y.c, 1, V, 1 - s) : null, wd = (v) => (v === null ? '' : v ? '성공' : '실패');
      if (z) { li('k', '승부처', z.t, wd(ok), ok === false); if (ok !== null && ok !== won) df++; } if (y) { li('', '변수', y.t, wd(no), no === true); if (no && !won) df++; } }
    { const g = r.ex ? 1 : anGap(r), n = Math.round(Math.abs(g - 1) * 100); if (n >= 10) li('', '육성 차이', '내 덱이 상대보다 약 ' + n + '% ' + (g < 1 ? '약한' : '강한') + ' 것으로 보고 이기는 덱을 골랐습니다', ''); }
    if (a.meas && !r.slow) { const G = [0, 1].map((q) => (a.fb[q] !== null && a.calc[q] !== null ? a.fb[q] - a.calc[q] : 0)), W = [0, 1].map((q) => [q, G[q], q ? -G[q] : G[q]]).filter((x) => Math.abs(x[1]) >= 6).sort((x, y) => (won ? x[2] - y[2] : y[2] - x[2]))[0], pre = a.calc[0] !== null && a.calc[1] !== null ? a.calc[0] - a.calc[1] : 0, now = a.fb[0] !== null && a.fb[1] !== null ? a.fb[0] - a.fb[1] : 0;
      if (pre * now < 0 && Math.abs(pre - now) >= 4) { li('', '풀버스트', (pre < 0 ? '아군이 ' : '상대가 ') + Math.abs(pre) + 'f 먼저 켤 것으로 예상했지만 ' + (now < 0 ? '아군이 ' : '상대가 ') + Math.abs(now) + 'f 먼저 켰습니다', '순서 바뀜', now > 0); df++; } else if (W) { li('', '풀버스트', (W[0] ? '상대' : '아군') + ' 예상 ' + a.calc[W[0]] + 'f → 실제 ' + a.fb[W[0]] + 'f', Math.abs(W[1]) + 'f ' + (W[1] > 0 ? '늦음' : '빠름'), W[2] > 0); df++; } }
    return '<div class="lg-hh"><h2>' + (df ? '예상과 다른 점' : '예상대로 된 전투') + '</h2></div><ul class="an-df">' + L.join('') + '</ul>';
  }
  /* 여러 판을 분석하면(최대 5덱) 상대마다 니케가 겹치지 않게 덱을 다시 나눔. 내가 공격한 전투만, 같은 상대는 마지막 전투만 */
  function anFoes() { const M = new Map(); AN.L.forEach((r) => { if (r.att || r.win < 0 || !r.ids[1].every(Boolean)) return; const k = setKey(r.ids[1]); M.delete(k); M.set(k, r); }); return [...M.values()].slice(-5); }
  function anPlan(F) {
    const QS = F.map((r) => r.ids[1]), RS = withGap(F, () => QS.map((Q) => recsFor(Q, true))), N = F.length, mj = majority(N), part = N >= 3 && st.need !== 'all', plan = (part && planMaj(RS, mj)) || planFor(RS, N) || [], tw = plan.length >= (part ? mj : N) ? planP(plan.map((p) => canP(p.x)), part ? mj : N) : 0, no = (k) => '전투 ' + F[k].no;
    return '<div class="lg-sec lg-plan"><div class="lg-hh"><h2>이기는 덱' + (tw ? '<small>' + (part ? '전체' : N + '덱 모두') + ' 이길 확률 <b class="' + (tw >= 0.55 ? 'g' : tw < 0.45 ? 'r' : '') + '">' + Math.round(tw * 100) + '%</b></small>' : '') + '</h2>' + (N >= 3 ? '<span class="lg-op"><span class="ar-seg"><button type="button" data-need="" class="' + (part ? 'on' : '') + '">' + mj + '승전략</button><button type="button" data-need="all" class="' + (part ? '' : 'on') + '">' + N + '승전략</button></span></span>' : '') + '</div><div class="lg-pg">'
      + QS.map((Q, k) => { const p = plan.find((x) => x.k === k); return p ? recHtml(p.x, no(k), true, Q) : '<div class="lg-cw"><p class="lg-none">' + no(k) + ' · 다른 덱과 니케가 겹치지 않는 덱이 없습니다</p></div>'; }).join('') + '</div></div>';
  }
  function anHtml() {
    const r = AN.L[AN.i] || (AN.job ? null : anEx()); if (!r) return ''; if (r.ex) icFill(); const a = anSum(r), K = r.win < 0 ? [] : anKey(r, a), full = r.ids[a.w].every(Boolean), F = r.ex ? [] : anFoes(), all = F.length > 1 && F.indexOf(r) >= 0, Q = r.ids[a.w], wt = full && !anGo(all ? F : [r], all ? F.map((x) => x.ids[1]) : [Q]), R = full && !all && !wt ? anRecs(r, a) : null;
    return (AN.L.length > 1 ? '<div class="ar-seg an-sg">' + AN.L.map((x, i) => '<button type="button" data-ani="' + i + '" class="' + (i === AN.i ? 'on' : '') + '">전투 ' + x.no + (x.win < 0 ? '' : '<small' + (x.win ? ' class="r">패' : '>승') + '</small>') + '</button>').join('') + '</div>' : '')
      + (r.ex ? '<div class="lg-hh an-ex"><h2>분석 예시</h2></div>' : '') + '<div class="an-bx"><div class="an-wd' + (r.ex ? ' ex' : '') + '"><p class="an-why">' + anWhy(r, a) + '</p>' + (r.ex ? '' : '<button type="button" class="lg-tb" data-andel="' + r.no + '" title="이 전투 지우기" aria-label="전투 ' + r.no + ' 지우기">' + I_TRASH + '</button>') + '</div>' + (r.ex ? '' : anRgT(r) ? '<small class="an-rg' + (r.rg === 'add' ? ' on' : '') + '">' + anRgT(r) + '</small>' : !signed() && anRec(r) ? '<button type="button" class="lg-lk an-rg" data-arlogin>로그인하고 등록하기</button>' : '') + anRow(r, a, a.l) + anRow(r, a, a.w) + anDiff(r, a) + (r.ev.length ? '<div class="lg-hh"><h2>' + (K.length ? '결정적인 순간' : '전투 로그') + '</h2><button type="button" class="an-tg" data-anlog aria-expanded="' + !!AN.lo + '" aria-label="전투 로그" title="전투 로그"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M4 7.5h16L12 18z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button></div>' : '') + (AN.lo && r.ev.length ? anLogs(r) : '') + (K.length ? '<ol class="an-key">' + K.map((k, i) => '<li><i class="an-n">' + (i + 1) + '</i><b>' + k.f + 'f</b><span>' + k.t + '</span>' + anMo(r, a, k.ev) + '</li>').join('') + '</ol>' : '') + (a.lowN[0] || a.lowN[1] ? '<p class="an-tip">점선으로 표시된 니케를 눌러 확인하면 등록됩니다</p>' : '') + '</div>'
      + (wt ? skHtml() : all ? anPlan(F) : '<div class="lg-sec"><div class="lg-hh"><h2>' + (a.w ? '이 상대를' : '내 덱을') + ' 이기는 덱' + (R && !R.rec && R.L.length ? '<small>' + (a.w ? '이 상대와' : '내 덱과') + ' 싸운 기록은 아님</small>' : '') + '</h2></div>' + (R ? (R.L.length ? '<div class="lg-ls">' + R.L.map((x, i) => recHtml(x, i + 1, i === 0, Q)).join('') + '</div>' : '<p class="lg-none">추천할 덱이 아직 없습니다</p>') : '<p class="lg-none">이긴 덱의 니케를 모두 고르면 나옵니다</p>') + '</div>');
  }
  function anPicked(s, i) { /* 직접 고친 칸은 얼굴 모습을 기억해 다음에 바로 알아봄 */
    const r = AN.L[AN.i]; if (!r) return; if (r.low[s]) r.low[s][i] = false; anBy(r); anLearn(r, s, i); anRes(r); anReg(r);
  }
  function anLearn(r, s, i) {
    const n = E.get(r.ids[s][i]), g = r.g && r.g[s * 5 + i]; if (!n || !g) return;
    const m = lmGet(), k = n.bl ? String(n.bl) : 'id:' + n.id; m.bt = m.bt || {}; (m.bt[k] = (m.bt[k] || []).slice(-2)).push(b64(g)); lmSave(m);
  }
  function anClick(t) {
    if (t.closest('[data-anshare]')) { anShare(); return true; }
    if (t.closest('[data-anlog]')) { if (AN.lo) { foldOff($('#lg-res .an-log'), () => { AN.lo = false; renderLog(); }); return true; } AN.lo = true; renderLog(); foldAn($('#lg-res .an-log'), true); const b = $('[data-anlog]'); if (b) b.focus({ preventScroll: true }); return true; }
    if (t.closest('[data-anstop]')) { if (AN.sh) AN.sh.stop(); else AN.stop = true; return true; }
    const x = t.closest('[data-andel]'); if (x) { /* 보고 있는 전투만 지움. 다음 전투가 그 자리에 보임 */
      const i = AN.L.findIndex((r) => r.no === +x.dataset.andel); if (i < 0) return true; AN.L.splice(i, 1); AN.lg = null; if (AN.i > i || AN.i >= AN.L.length) AN.i = Math.max(0, AN.i - 1);
      if (AN.lv && AN.lv.id === 'r' + x.dataset.andel) { AN.lv = null; AN.live = ''; } renderLog(); if (AN.sh) anLvDraw(); return true;
    }
    const s = t.closest('[data-ani]'); if (s) { AN.i = +s.dataset.ani; renderLog(); return true; }
    const f = t.closest('[data-anfix]'); if (f) { openPick('n' + (f.dataset.anfix > 4 ? 1 : 0), f.dataset.anfix % 5); return true; }
    return false;
  }
  /* 추천 묶음. 니케를 넣기 전(any 아님): 단추로 하나씩(FDE. 보정한·새로운 방덱만 넓은 화면에서 둘 다 보임). 니케를 넣은 뒤: 접어 두고 단추를 누르면 하나만 폄(FDV) */
  let FDV = '', FDE = 'h', FDO = 'o'; /* FDO = 보정한 방덱(o)·새로운 방덱(n) */ function fdH(any, L) {
    const o = L[0][0] === 'o'; if (!any && !o) FDV = ''; L = L.filter((x) => x[2]); if (!L.length) return ''; const v = any ? FDV : L.some((x) => x[0] === (o ? FDO : FDE)) ? (o ? FDO : FDE) : L[0][0];
    return '<div class="lg-2s' + (any ? ' f' : '') + '" data-v="' + v + '"><div class="lg-2t">' + L.map((x) => '<button type="button" data-fd="' + x[0] + '" aria-expanded="' + (v === x[0]) + '">' + x[1].replace(/(id="|url\(#|href="#)/g, '$1t') + I_CHEV + '</button>').join('') + '</div>' + L.map((x) => '<div class="v ' + x[0] + '">' + x[2] + '</div>').join('') + '</div>';
  }
  function fdClick(b) { const w = b.closest('.lg-2s'), f = w.classList.contains('f'), k = b.dataset.fd, v = f && FDV === k ? '' : k; if (f) FDV = v; else if (/[on]/.test(k)) FDO = v; else FDE = v; const was = w.dataset.v, pn = (x) => w.querySelector(':scope>.v.' + x); w.querySelectorAll('[data-fd]').forEach((x) => x.setAttribute('aria-expanded', x.dataset.fd === v)); if (f && !v && was) { foldAn(pn(was), false, () => { w.dataset.v = FDV; }); return; } w.dataset.v = v; if (f && v && !was) foldAn(pn(v), true); if (v) inAn('.lg-2s>.v.' + v + ' .lg-pp'); }
  /* 좁은 화면: 덱 단추(P1·P2…)로 한 덱씩 봄. LTB.d = 방어 탭, LTB.q = 공격 탭에서 열린 덱. 칸이 바뀌면 바뀐 덱을 엶(LTB.h = 이번에 꼭 열 덱) */
  const LTB = { d: 0, q: 0, h: null, p: {} };
  function lnAuto(g, A) {
    const o = LTB.p[g], c = o && o.length === A.length ? A.map((x, i) => i).filter((i) => A[i] !== o[i] && /\d/.test(A[i])) : [];
    if (LTB.h != null) { LTB[g] = LTB.h; LTB.h = null; } else if (o && g === 'q' && A.length > o.length) LTB[g] = A.length - 1; else if (o && g === 'd' && A.length !== o.length) LTB[g] = 0; else if (c.length && c.indexOf(LTB[g]) < 0) LTB[g] = c[0];
    LTB[g] = Math.max(0, Math.min(LTB[g], A.length - 1)); LTB.p[g] = A;
  }
  const lnH = (g, n, cl) => '<div class="lg-lt" role="tablist">' + [...Array(n)].map((_, i) => '<button type="button" role="tab" data-lt="' + g + i + '" aria-selected="' + (i === LTB[g]) + '" class="' + cl(i) + '">' + (g === 'q' ? '상대 ' : 'P') + (i + 1) + '</button>').join('') + (g === 'q' && n < 5 ? '<button type="button" class="ad" data-qadd aria-label="덱 추가">' + I_PLUS + '</button>' : '') + '</div>';
  function lnSet(g, i) {
    const w = i - LTB[g]; LTB[g] = i; document.querySelectorAll('#tab-arena [data-lt^="' + g + '"]').forEach((b) => b.setAttribute('aria-selected', b.dataset.lt === g + i)); const L = [...document.querySelectorAll(g === 'd' ? '#tab-arena .lg-dv .r:not(.h)' : '#lg-decks>.lg-dk')]; L.forEach((e, k) => e.classList.toggle('cur', k === i));
    if (w && L[i] && fxOn() && !DG.on) L[i].animate([{ opacity: 0, transform: 'translateX(' + (w > 0 ? 40 : -40) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: FXE });
  }
  /* 오래 걸리는 검색은 빈 카드를 먼저 보이고 나눠서 계산한 뒤 그림. 돌려주는 값 = 지금 바로 그려도 되는지 */
  let SRJ = null, SRT = 0; const skHtml = () => '<div class="lg-sec lg-sk" aria-busy="true"><div class="lg-hh"><h2>이기는 덱</h2></div><div class="lg-ls">' + '<div class="lg-cw"><div class="lg-cd"></div></div>'.repeat(3) + '</div></div>';
  function* srchG(QS, vs) { while (!vsStep(1)) yield; if (vs) return; const N = QS.length; for (const Q of QS) if (Q.length >= 3) yield* recsG(Q, N > 1); }
  function srchGo(QS, vs) { return jobGo(JSON.stringify([QS, !!vs]), () => srchG(QS, vs), (f) => f()); }
  /* 전투 분석의 이기는 덱도 같은 방법으로. 영상에서 잰 육성 차이(withGap)는 계산하는 동안에만 켬 */
  const anGo = (F, L) => jobGo('an' + JSON.stringify(L) + F.map((r) => r.no || 0).join() + anGapR(F).toFixed(3), function* () { while (!vsStep(1)) yield; for (const Q of L) yield* recsG(Q, true); }, (f) => withGap(F, f));
  function jobGo(key, mk, wr) {
    clearTimeout(SRT); if (SRJ) SRJ.on = false; if (!RSA) rsApply(); const S = deckStats(), k = key + wr(bdK); if (!SRJ || SRJ.S !== S || SRJ.R !== RSA || SRJ.t !== tierC || SRJ.k !== k) SRJ = { S, R: RSA, t: tierC, k, g: mk(), ok: false }; const J = SRJ;
    const step = (ms) => { const t = performance.now(); return wr(() => { while (!J.ok && performance.now() - t < ms) J.ok = !!J.g.next().done; return J.ok; }); }; if (J.ok || step(50)) return true; J.on = true;
    const go = () => { if (SRJ !== J) return; if (step(28)) { renderLog(); inAn('#lg-res .lg-cw,#lg-res .lg-vp', 30); cntUp($('#lg-res'), 1); } else SRT = setTimeout(go, 0); }; SRT = setTimeout(go, 0); return false;
  }
  /* 검색창 높이를 글에 맞춤. 지우기(×) 단추가 나타나면 칸이 좁아져 줄이 늘 수 있어, 그린 뒤에도 다시 잼 */
  const qFit = () => { const q = $('#lg-q'); if (!q) return; q.style.height = ''; if (q.value && q.scrollHeight > q.clientHeight) q.style.height = Math.min(160, q.scrollHeight) + 'px'; };
  function renderLog() {
    buildLog(); const el = $('#ar-vl'); if (!el) return; document.getElementById('tab-arena').classList.toggle('nb', !isPro()); logState(); { const k = JSON.stringify([st.lqs, st.vs]); if (k !== rsQ) { rsQ = k; rsApply(); } }
    const R = logAll(), N = st.lqs.length;
    renderDecks(); tabFit();
    const wb = $('#lg-wb'); wb.classList.toggle('on', WATCH.on); $('#lg-now').hidden = !WATCH.on; wb.title = WATCH.on ? '게임 화면 인식 멈추기' : '게임 화면 인식';
    $('#lg-st').textContent = blMsg || logNote || (WATCH.on ? stLine() : '');
    const reg = st.ltab === 'r', an = st.ltab === 'a', dvt = st.ltab === 'd', rank = st.ltab === 't' || an || dvt;
    el.querySelectorAll('#lg-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.ltab === TABS(st.ltab))); document.querySelectorAll('#subtabs [data-al]').forEach((b) => b.classList.toggle('on', b.dataset.al === TABS(st.ltab))); tabInd();
    $('#lg-q').placeholder = window.innerWidth <= 480 && st.ltab !== 'd' ? '예: 자블마비홍' : (st.ltab === 'd' ? '내 방덱 vs 상대 덱' : '상대 덱·니케·태그 (예: 자블마비홍, 나유타덱)'); $('.lg-mo').classList.toggle('new', !st.hv);
    /* 등록은 화면 공유와 이미지로만(손으로 만든 기록을 막음) */
    $('#lg-bar').hidden = reg || an;
    $('#lg-addp').innerHTML = an ? anPanel() : !reg ? '' : signed() || WATCH.on ? '<div class="lg-rg">' + (canWatch() ? '<button type="button" class="lg-rb" data-watch="toggle" id="lg-rw">' + I_REC + '' + I_SCREEN + '<b></b></button>' : '') + '<button type="button" class="lg-rb" data-rfile>' + I_IMG + '<b>이미지</b></button></div>' : '<button type="button" class="primary" data-arlogin>로그인하고 등록하기</button>'; rwSync(); anSt();
    $('#lg-blq').innerHTML = reg ? blHtml() : '';
    let h = ''; cupU = false;
    const dfN = (c, i) => ['<b class="lg-no">' + (i + 1) + '</b>', dfL(c)], sec = (t, L, f, cl) => (L.length ? '<div class="lg-sec"><div class="lg-hh"><h2>' + t + '</h2></div><div class="lg-pops' + (cl || '') + '">' + L.map((c, i) => { const [no, sm] = f(c, i); return '<div class="lg-pp' + (no && !i ? ' n1' : '') + '" role="button" tabindex="0"' + dmA(c.deck) + '>' + no + '<span>' + c.deck.map((t2) => pkCard(t2, '')).join('') + '</span>' + dkTg5(c.deck) + '<div class="lg-pst">' + sm + '</div>' + '</div>'; }).join('') + '</div></div>' : '');
    const hot = () => sec(I_BUL + '지금 핫한 덱', popular(), (c) => ['', ps('승률', [c.w, c.n], c.n + '판')]);
    /* 스레나·챔레나 방덱 추천: ‹ › 로 다른 추천, 아래 버튼으로 방어 탭의 내 방덱에 넣음 */
    const df = (n) => { const L = defSets(n), x = dfCur(n); if (x) x.sn = 1; return !x || !x.L.length ? '' : '<div class="lg-sec" id="lg-d' + n + '"><div class="lg-hh"><h2>' + wdI(n, 1) + '</h2>' + '<span class="lg-hs">' + pgn(dfI[n], L.length, 'data-dfp', n) + '<button type="button" class="lg-rf" data-dfr="' + n + '" aria-label="추천 새로고침" title="새로고침">' + I_RE + '</button><button type="button" class="lg-set" data-dfm="' + n + '">내 방덱으로 설정</button></span></div><div class="lg-pops df" data-swp="' + n + '">'
      + x.L.map((c, k) => '<div class="lg-pp" role="button" tabindex="0"' + dmA(c.deck) + '><b class="lg-no">' + (k + 1) + '</b>' + dfR(c.deck) + dkTg5(c.deck) + '<div class="lg-pst">' + dfL(c) + '</div>' + '</div>').join('') + '</div></div>'; }; dfH = df;
    const dfS = () => df(dvS().n); /* 고른 아레나의 추천만 */ dfsH = dfS;
    const QS = st.lqs.map((_, k) => logQuery(k)), anyQ = QS.some((Q) => Q.length), KR = kwNow(); kwPills();
    const wt = !reg && !rank && anyQ && !(KR && KR.mode !== 'deck' && !st.vs) && !srchGo(QS, st.vs); if (!an && (reg || rank || !anyQ)) { clearTimeout(SRT); if (SRJ) SRJ.on = false; }
    if (wt) h = skHtml();
    else if (!reg && !rank && anyQ && st.vs) h = vsHtml(QS);
    else if (!reg && !rank && KR && KR.mode !== 'deck') { h = kwHtml(KR); if (anyQ && N === 1) { const T = logSearch(QS[0]), V = T.slice(0, QS[0].length).reduce((a, x) => a.concat(x), []), f = (k) => nOf(V.filter((x) => x.res === k)); if (V.length) h += '<details class="lg-dt" data-dt="0"' + (DT[0] ? ' open' : '') + '><summary>전투 기록 · 뚫음 ' + f('l') + ' · 막힘 ' + f('w') + '</summary><div class="lg-db">' + (DT[0] ? battlesHtml(0, T) : '') + '</div></details>'; } }
    else if (!reg && !rank && anyQ) {
      const RS = QS.map((Q) => { const L = Q.length >= 3 ? recsFor(Q, N > 1) : []; return L; });
      const idxQ = QS.map((Q, k) => k).filter((k) => QS[k].length), NQ = idxQ.length, noRec = (k) => '<p class="lg-none">' + (N > 1 ? '상대 ' + (k + 1) + ' · ' : '') + ((st.lqxs[k] || []).length && QS[k].length < 3 ? '\'' + esc(st.lqxs[k].map((x) => x.slice(1)).join(', ')) + '\' 검색 결과가 없습니다' : QS[k].length < 3 ? '니케를 3명 이상 넣으면 이기는 덱이 나옵니다' : '이 상대를 이긴 기록이 아직 없습니다' + (QS[k].length === 5 ? ' ' + goReg('첫 기록 올리기') : '')) + '</p>' + (NQ === 1 && QS[k].length === 5 && !(st.lqxs[k] || []).length ? fallback(QS[k]) : '');
      const histOf = (k) => { if (!isPro()) return ''; const Q = QS[k], T = logSearch(Q), V = T.slice(0, Q.length).reduce((a, x) => a.concat(x), []), l = nOf(V.filter((x) => x.res === 'l')), w = nOf(V.filter((x) => x.res === 'w')), open = DT[k] != null ? DT[k] : !RS[k].length && V.length > 0; return V.length ? '<details class="lg-dt" data-dt="' + k + '"' + (open ? ' open' : '') + '><summary>전투 기록 · 뚫음 ' + l + ' · 막힘 ' + w + '</summary><div class="lg-db">' + (open ? battlesHtml(k, T) : '') + '</div></details>' : ''; };
      const PX = pnOf(QS, RS), RP = RS.map((L, k) => (PX[k] ? [PX[k]] : pnLs(L, k, PX))), opk = (s, k) => (NQ > 1 ? s.replace('<div class="lg-cw"', '<div class="lg-cw" data-opk="' + k + '"') : s); PNX = { RS, at: {} };
      const goReg = (t) => '<button type="button" class="lg-rgb" data-goreg>' + t + '</button>';
      const listOf = (k) => { const R3 = N > 1 ? pnLs(RS[k], k, PX) : RS[k], cap = MORE['r' + k] || 3; return R3.length ? '<div class="lg-ls">' + R3.slice(0, cap).map((x, i) => opk(recHtml(x, i + 1, i === 0, QS[k]), k)).join('') + '</div>' + (R3.length > cap ? '<button type="button" class="lg-lk" data-more="r' + k + '" data-c="' + cap + '" data-n="' + R3.length + '">' + Math.min(10, R3.length - cap) + '덱 더 보기</button>' : '') : noRec(k); };
      const os = NQ === 1 && QS[idxQ[0]].length === 5 ? deckStats().dk.get(setKey(QS[idxQ[0]])) : null, ot = os && tierStats().dk.get(os.k), guess = N === 1 ? guessHtml(0, QS[0]) : ''; /* 덱이 여럿이면 각 덱 칸 아래에(renderDecks) */
      h = guess; if (NQ === 1) h += '<div class="lg-sec solo"><div class="lg-hh"><h2>이기는 덱' + (isPro() && os && os.n >= 3 ? '<small>상대 승률 ' + pct([os.w, os.n]) + ' · ' + os.n + '판' + (ot && ot.n >= 5 ? ' · ' + tierNm(deckTier(ot)) : '') + '</small>' : '') + '</h2></div>' + (isPro() && QS[idxQ[0]].length === 5 && !RS[idxQ[0]].some((x) => x.c.w[0] + x.c.l[0]) ? tyBest(QS[idxQ[0]]) : '') + listOf(idxQ[0]) + histOf(idxQ[0]) + '</div>';
      else { /* 여러 덱: 겹치지 않는 추천 조합만 바로 보이고, 상대별 다른 후보는 접어 둠 */
        const mj = majority(NQ), part = NQ >= 3 && st.need !== 'all', fk = QS.map(setKey).join('|'); if (FG.k !== fk) FG = { k: fk, L: null };
        let sel = part ? FG.L : null, pk = Object.keys(PX).map(Number), plan = null; if (sel && pk.some((k) => !sel.includes(k))) sel = FG.L = pk.concat(sel.filter((k) => !pk.includes(k))).slice(0, Math.max(mj, pk.length)); plan = part ? fgPlan(RP, sel, mj) : planFor(RP, NQ) || []; if (part && !sel) { FG.all = plan.length >= NQ; if (FG.add && !plan.some((p) => p.k === FG.add[FG.add.length - 1])) { sel = FG.L = FG.add; plan = fgPlan(RP, sel, mj); } if (pk.some((k) => !plan.some((p) => p.k === k))) { sel = FG.L = [...new Set(pk.concat(plan.map((p) => p.k)))].slice(0, Math.max(mj, pk.length)); plan = fgPlan(RP, sel, mj); } } /* 방금 더한 상대가 자동에서 빠지면 넣어서 다시 */
        const want = sel ? sel.length : part ? mj : NQ, go = sel || plan.slice().sort((a, b) => a.x.p - b.x.p).map((p) => p.k); FG.go = go; FG.mj = mj; FG.n = NQ; const tw = NQ >= 3 && plan.length >= mj ? planP(plan.map((p) => canP(p.x)), mj) : 0; /* 과반을 이길 확률. 안 싸우는 상대에게는 지는 것으로 셈 */
        h += '<div class="lg-sec lg-plan"><div class="lg-hh"><h2>이기는 덱' + (tw ? '<small>전체 이길 확률 <b class="' + (tw >= 0.55 ? 'g' : tw < 0.45 ? 'r' : '') + '">' + Math.round(tw * 100) + '%</b></small>' : '') + '</h2>' + (NQ < 3 ? '' : '<span class="lg-op">' + (part ? '<span class="lg-ck' + (NQ > 3 ? ' n' : '') + '" role="group" aria-label="싸울 상대">' + idxQ.map((k) => '<button type="button" data-fight="' + k + '" class="' + (go.includes(k) ? 'on' : '') + '" aria-pressed="' + go.includes(k) + '">' + I_OK + '상대 ' + (k + 1) + '</button>').join('') + '</span>' : '') + '<span class="ar-seg"><button type="button" data-need="" class="' + (part ? 'on' : '') + '" title="' + mj + '덱 이상 이길 확률이 가장 높게 고름">' + mj + '승전략</button><button type="button" data-need="all" class="' + (part ? '' : 'on') + '" title="' + NQ + '덱 모두 이기기">' + NQ + '승전략</button></span></span>') + '</div>'
          + '<div class="lg-pg">' + idxQ.map((k) => { /* 상대마다 한 칸. 고르지 않은 상대는 X 카드 */
            const p = plan.find((x) => x.k === k); if (p) { PNX.at[k] = setKey(p.x.deck); return opk(recHtml(p.x.pin || p.x, '상대 ' + (k + 1) + (p.x.pin ? ' · 고정' : ''), true, QS[k]), k); }
            if (sel ? !sel.includes(k) : part && plan.length >= want) return '<div class="lg-cw"><div class="lg-cd lg-skip" role="button" tabindex="0" data-fight="' + k + '" aria-label="상대 ' + (k + 1) + '와 싸우기" ><b class="lg-no">상대 ' + (k + 1) + '</b><span>이 상대와 싸우기</span></div></div>';
            return '<div class="lg-cw">' + (RS[k].length ? '<p class="lg-none">상대 ' + (k + 1) + ' · 다른 덱과 니케가 겹치지 않는 덱이 없습니다</p>' : noRec(k)) + '</div>';
          }).join('') + '</div></div>';
        ALTR = () => idxQ.map((k) => '<div class="lg-sec"><div class="lg-hh"><h2>상대 ' + (k + 1) + '</h2></div>' + listOf(k) + histOf(k) + '</div>').join('');
        if (isPro()) h += '<details class="lg-dt" data-alt' + (ALTO ? ' open' : '') + '><summary>상대별 다른 후보</summary><div class="lg-alt">' + (ALTO ? ALTR() : '') + '</div></details>';
      }
      if (KR && KR.ty) h += '<div class="lg-sec"><div class="lg-hh"><h2>관련 검색</h2></div>' + kwPan(KR) + '</div>';
    } else if (an) h = anHtml();
    else if (dvt) { const rt = rtOn(), rb = '<div id="lg-rt">' + (rt ? rtHtml() : '') + '</div>', hit = rt && dvS().p[dvS().n].some((p, i) => p && dvFull(dvMine()[i])); /* 뚫린 덱을 고치는 중이면 남은 덱 추천은 접어 둠 */ h = (KR && KR.mode === 'kw' && !dvOn() ? kwHtml(KR) : '') + dvHtml() + (rt && !hit ? rb : '') + fdH([].concat(...dvS().m[dvS().n], ...dvS().f[dvS().n]).some(Boolean), [['h', I_SHD + '지금 핫한 덱', sec(I_SHD + '지금 핫한 덱', defOk(dvS().n) ? defTop() : [], dfN) || '<div id="lg-dfh"></div>'], rt ? ['r', rtT(), hit ? rb : ''] : ['r', wdI(dvS().n, 1), defOk(dvS().n) ? dfS() : '<div id="lg-dfs"></div>']]); } /* 추천은 방어 탭에(2026-12-30 사용자) */
    else if (rank) h = rankHtml();
    else if (!reg) { /* 아무것도 안 넣었을 때: 지금 핫한 덱(누르면 검색) */
      h = hot();
    }
    if (wt) FDV = ''; else if (isPro() && !reg && !rank && anyQ && !st.vs && !(KR && KR.mode !== 'deck')) h += fdH(true, [['h', I_BUL + '지금 핫한 덱', hot()]]); else if (!reg && !rank) FDV = '';
    if ((cupU || rank || (!reg && !anyQ)) && !an && cup().length) h += '<p class="lg-src">챔피언 아레나 기록 · ' + window.DORO_ARENA_CUP.at.replace(/-/g, '.') + ' 기준</p>';
    const NC = reg || rank ? 0 : st.vs ? 1 : Math.min(3, QS.filter((Q) => Q.length).length); /* PC: 상대 3명까지 나란히 */
    $('#lg-res').innerHTML = h; if (dvt) { dvHi(); dvRun(); rtRun(); } const dq = $('#lg-dfs'); if (dq) setTimeout(() => { if (dq.isConnected) defPrep(() => { if (!dq.isConnected) return; dq.outerHTML = dfsH(); const dh = $('#lg-dfh'); if (dh) dh.outerHTML = sec(I_SHD + '지금 핫한 덱', defTop(), dfN); inAn('#tab-arena [id^="lg-d"].lg-sec:not(#lg-do,#lg-dn)'); }); }, 60); /* 방덱 추천은 계산이 오래 걸려서 화면을 먼저 보여 준 뒤 채움 */
    $('#lg-res').style.opacity = ''; $('#lg-res').className = NC > 1 ? 'cols' : ''; $('#lg-res').style.setProperty('--n', NC || 1);
    KWD = dvt && !!(KR && KR.mode === 'kw') && !dvOn(); $('#lg-cl').hidden = reg || an || (rank && !dvt) || !((anyQ && !dvt) || $('#lg-q').value); el.querySelector('.lg').classList.toggle('wide', NC > 1); el.querySelector('.lg').style.setProperty('--n', NC || 1);
    qFit(); upDraw(reg ? nAll() : null); arsNote();
    pipPaint(); trDraw(); goPill(); rlAn();
    if (!WARM) { WARM = 1; const f = () => { if (st.ltab === 'd') defPrep(); else { srchPrep(); setTimeout(() => defPrep(), 2500); } }; setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2000 }) : f()), 300); } /* 첫 화면이 나온 뒤 한가할 때 미리 계산 */ srchPrep();
  }
  /* 관리자: 이 전투들을 서버(모든 유저)와 이 브라우저에서 지움 */
  async function recKill(keys) { const j = await api({ adel: keys }); if (!j || !j.ok) return false; const D = new Set(keys), L = logGet(); L.recs = L.recs.filter((r) => !D.has(recKeyOf(r))); logSave(L); SHARED = SHARED.filter((r) => !D.has(recKeyOf(r))); keys.forEach((k) => HIDE.add(k)); return true; }
  /* ---------- 관리 탭 > 아레나: 누가 어떤 덱을 올렸는지, 삭제·차단 ---------- */
  const AD = { users: null, open: '', q: '', msg: '', n: 100, el: null };
  const adTime = (t) => { if (!t) return '-'; const k = new Date(t + 9 * 3600000), p = (x) => String(x).padStart(2, '0'); return (k.getUTCMonth() + 1) + '/' + k.getUTCDate() + ' ' + p(k.getUTCHours()) + ':' + p(k.getUTCMinutes()); };
  async function adLoad() { AD.msg = '불러오는 중…'; adDraw(); const j = await api({ list: 1 }); AD.users = j && j.ok ? j.users.map((u) => Object.assign(u, { recs: Array.isArray(u.recs) ? u.recs : [] })) : AD.users; AD.msg = j && j.ok ? '' : '불러오지 못했습니다: ' + ({ login: '관리자 계정으로 로그인해 주세요.', admin: '관리자 계정이 아닙니다.', network: '네트워크를 확인해 주세요.' }[j && j.error] || (j && j.error) || '?'); adDraw(); }
  function adRecs(u) { /* u = 유저 하나, 없으면 모든 유저의 최근 기록 */
    const L = (u ? u.recs.map((r) => ({ r, u })) : AD.users.reduce((a, x) => a.concat(x.recs.map((r) => ({ r, u: x }))), [])).sort((a, b) => (b.r.t || 0) - (a.r.t || 0)), D = (d) => d.map((t) => esc(nameOf(t))).join(' ');
    return '<div class="ada-r">' + (L.length ? '<div class="adm-act" style="margin:0 0 6px"><label><input type="checkbox" data-ada="all"> 보이는 것 모두 고르기</label><button type="button" class="adm-b r sm" data-ada="del">고른 기록 삭제</button></div>' : '<p class="adm-note">올린 기록이 없습니다.</p>')
      + L.slice(0, AD.n).map(({ r, u: x }) => '<label class="ada-l"><input type="checkbox" value="' + esc(recKeyOf(r)) + '"><small>' + adTime(r.t) + (u ? '' : ' · ' + esc(x.nick || x.uid.slice(0, 8))) + '</small><span><b>승</b> ' + D(r.w) + (r.a === 'w' ? ' (공격)' : '') + '</span><span><i>패</i> ' + D(r.l) + (r.a === 'l' ? ' (공격)' : '') + '</span></label>').join('')
      + (L.length > AD.n ? '<button type="button" class="adm-b g sm" data-ada="more">' + (L.length - AD.n) + '판 더 보기</button>' : '') + '</div>';
  }
  /* 추천한 덱으로 실제로 싸운 결과: 추천할 때의 확률과 실제 승률을 견줌 */
  function adCal(U) {
    const R = [].concat(...U.map((u) => (Array.isArray(u.rs) && !u.ban ? u.rs : []))).filter((r) => r[1] > 0); if (!R.length) return ''; const f = (L) => '예상 ' + Math.round(L.reduce((a, r) => a + r[1], 0) / L.length) + '% · 실제 ' + Math.round(100 * L.filter((r) => r[0]).length / L.length) + '% · ' + L.length + '판', B = [[0, 60], [60, 70], [70, 80], [80, 90], [90, 101]].map(([a, b]) => [a, b, R.filter((r) => r[1] >= a && r[1] < b)]).filter((x) => x[2].length);
    return '<div class="ada-r"><b>추천한 덱으로 싸운 결과 · ' + f(R) + '</b>' + B.map(([a, b, L]) => '<p class="adm-note" style="margin:4px 0 0">' + (a ? a + (b > 100 ? '% 이상' : '%대') : '60% 미만') + ' · ' + f(L) + '</p>').join('') + '</div>';
  }
  function adDraw() {
    const el = AD.el && AD.el.querySelector('#ada-rc'); if (!el || !el.isConnected) return; const U = AD.users || [], day = Date.now() - 86400000, q = AD.q.trim().toLowerCase(), today = (u) => u.recs.filter((r) => (r.t || 0) > day).length, sum = U.reduce((a, u) => a + u.recs.length, 0);
    const L = U.filter((u) => !q || String(u.nick || '').toLowerCase().includes(q) || u.uid.toLowerCase().startsWith(q)).sort((a, b) => today(b) - today(a) || b.recs.length - a.recs.length || (b.at || 0) - (a.at || 0));
    el.innerHTML = '<div class="adm-p"><h3>아레나 기록 <small>' + (AD.users ? '올린 유저 ' + U.length + '명 · 기록 ' + sum + '판' : '') + '</small></h3><div class="adm-act" style="margin:0 0 10px"><input id="ada-q" placeholder="닉네임 찾기" value="' + esc(AD.q) + '"><button type="button" class="adm-b g sm" data-ada="load">새로고침</button><button type="button" class="adm-b g sm" data-ada="recent">' + (AD.open === '*' ? '최근 기록 닫기' : '모든 유저 최근 기록') + '</button><span class="adm-msg">' + esc(AD.msg) + '</span></div>'
      + adCal(U) + (AD.open === '*' && AD.users ? adRecs(null) : '')
      + L.map((u) => '<div class="ada-u' + (u.ban ? ' ban' : '') + '" data-u="' + esc(u.uid) + '"><div class="ada-h"><b>' + esc(u.nick || '(이름 없음)') + '</b><small>' + esc(u.uid.slice(0, 8)) + ' · ' + u.recs.length + '판' + (today(u) ? ' · <em>오늘 +' + today(u) + '</em>' : '') + ' · 마지막 ' + adTime(u.at) + (u.ban ? ' · 차단됨' : '') + '</small><span>'
        + (u.recs.length ? '<button type="button" class="adm-b g sm" data-ada="open">' + (AD.open === u.uid ? '닫기' : '기록 보기') + '</button><button type="button" class="adm-b g sm" data-ada="wipe">기록 모두 삭제</button>' : '') + (u.ban ? '<button type="button" class="adm-b g sm" data-ada="unban">차단 해제</button>' : '<button type="button" class="adm-b r sm" data-ada="ban">삭제 후 차단</button>') + '</span></div>' + (AD.open === u.uid ? adRecs(u) : '') + '</div>').join('')
      + (AD.users && !L.length ? '<p class="adm-note">' + (q ? '찾는 유저가 없습니다.' : '아직 올린 유저가 없습니다.') + '</p>' : '') + '</div>';
  }
  async function adClick(e) {
    const b = e.target.closest('[data-ada]'); if (!b) return; const a = b.dataset.ada, box = b.closest('.ada-u'), uid = box && box.dataset.u, u = uid && AD.users.find((x) => x.uid === uid), nm = u ? u.nick || u.uid.slice(0, 8) : '';
    if (a === 'all') { b.closest('.ada-r').querySelectorAll('.ada-l input').forEach((x) => { x.checked = b.checked; }); return; }
    if (a === 'load') { adLoad(); return; } if (a === 'recent' || a === 'open') { const k = a === 'open' ? uid : '*'; AD.open = AD.open === k ? '' : k; AD.n = 100; adDraw(); return; } if (a === 'more') { AD.n += 200; adDraw(); return; }
    const run = async (body, ok) => { AD.msg = '처리 중…'; adDraw(); const j = await api(body); if (j && j.ok) { sharedAt = 0; sharedLoad(); await adLoad(); AD.msg = ok; } else AD.msg = '처리하지 못했습니다 (' + ((j && j.error) || '?') + ')'; adDraw(); };
    if (a === 'del') { const K = [...b.closest('.ada-r').querySelectorAll('.ada-l input:checked')].map((x) => x.value); if (!K.length) { AD.msg = '지울 기록을 골라 주세요.'; adDraw(); return; } if (!window.confirm(K.length + '판을 모든 유저에게서 지울까요? 같은 전투는 다시 올라오지 않습니다.')) return; AD.msg = '지우는 중…'; adDraw(); let ok = true; for (let i = 0; i < K.length && ok; i += 200) ok = await recKill(K.slice(i, i + 200)); await adLoad(); AD.msg = ok ? K.length + '판을 지웠습니다.' : '지우지 못했습니다.'; adDraw(); return; }
    if (a === 'wipe' && window.confirm(nm + '님이 올린 기록 ' + u.recs.length + '판을 모두 지울까요? 되돌릴 수 없습니다. (차단은 하지 않습니다)')) run({ awipe: uid }, nm + '님의 기록을 지웠습니다.');
    if (a === 'ban' && window.confirm(nm + '님의 기록 ' + u.recs.length + '판과 코멘트를 모두 지우고, 앞으로 올리지 못하게 막을까요? 지운 기록은 되돌릴 수 없습니다.')) run({ ban: uid }, nm + '님을 차단했습니다.');
    if (a === 'unban') run({ unban: uid }, nm + '님의 차단을 풀었습니다.');
  }
  /* ---------- 관리 탭 > 아레나 > 니케 줄임말: 한 번 누를 때마다 바로 저장 ---------- */
  const NN = { q: '', L: [], busy: false, msg: {} };
  const nnOf = (d) => { const L = Object.keys(AL).filter((k) => dispOf(byKo[AL[k]] || { ko: '' }) === d), f = NICK[idOfDisp(d)]; return L.sort((a, b) => (b === f) - (a === f) || TYPO.has(a) - TYPO.has(b)); };
  function nnFind() {
    const q = jSpl(NN.q.replace(/\s+/g, '').toLowerCase()), isCho = /^[ㄱ-ㅎ]+$/.test(q), has = (s) => { s = s.replace(/\s+/g, '').toLowerCase(); return isCho ? cho(s).includes(q) : s.includes(q); };
    const M = new Map(); Object.keys(DISP).forEach((d) => M.set(d, [])); Object.keys(AL).forEach((k) => { const n = byKo[AL[k]], L = n && M.get(dispOf(n)); if (L) L.push(k); });
    NN.L = [...M].filter(([d, L]) => !q || has(d) || L.some(has)).sort((a, b) => !!b[1].length - !!a[1].length || a[0].localeCompare(b[0], 'ko')).map((x) => x[0]);
  }
  function nnRow(d) {
    const L = nnOf(d), n = E.get(idOfDisp(d)), m = NN.msg[d];
    return '<div class="nn-r" data-nn="' + esc(d) + '"><span class="nn-n">' + (img(n) ? '<img alt="" loading="lazy" src="' + esc(img(n)) + '">' : '<i></i>') + '<b>' + esc(d) + '</b></span><span class="nn-l">'
      + L.map((k, i) => '<span class="nn-c' + (i ? '' : ' on') + '"><button type="button" data-nnf="' + esc(k) + '"' + (i ? ' title="카드에 이 이름으로 표시"' : ' title="카드에 표시되는 이름" aria-pressed="true"') + '>' + esc(k) + '</button><button type="button" data-nnx="' + esc(k) + '" aria-label="' + esc(k) + ' 삭제">×</button></span>').join('')
      + '<input maxlength="60" placeholder="줄임말 추가" aria-label="' + esc(d) + ' 줄임말 추가"><button type="button" class="adm-b g sm" data-nna>추가</button>' + (alCfg()[d] == null ? '' : '<button type="button" class="adm-b g sm" data-nnr>기본값으로</button>') + (m ? '<small role="status" class="' + (m[0] ? 'ok' : 'bad') + '">' + esc(m[1]) + '</small>' : '') + '</span></div>';
  }
  const nnDraw = () => { const b = document.getElementById('nn-b'); if (b) b.innerHTML = NN.L.map(nnRow).join('') || '<p class="adm-note">찾는 니케가 없습니다.</p>'; };
  const nnOne = (d, foc) => { const r = [...document.querySelectorAll('#nn-b .nn-r')].find((x) => x.dataset.nn === d); if (!r) return; const v = r.querySelector('input').value; r.outerHTML = nnRow(d); const i = [...document.querySelectorAll('#nn-b .nn-r')].find((x) => x.dataset.nn === d).querySelector('input'); if (foc !== 'clear') i.value = v; if (foc) i.focus(); };
  async function nnSave(d, L, foc) { /* L = null이면 기본값으로 */
    if (NN.busy) return; NN.busy = true; NN.msg = {}; NN.msg[d] = [1, '저장 중…']; nnOne(d);
    const j = window.doroAdmin && window.doroAdmin.post ? await window.doroAdmin.post({ al: { n: d, L } }) : { error: 'admin' }; NN.busy = false;
    if (j && j.ok) { window.doroCfg.setAl(d, L && L.join(' ')); cfgSync(); NN.msg[d] = [1, '저장했습니다.']; nnOne(d, foc); }
    else { NN.msg[d] = [0, '저장하지 못했습니다: ' + ({ login: '관리자 계정으로 로그인해 주세요.', admin: '관리자 계정이 아닙니다.', network: '네트워크를 확인해 주세요.' }[j && j.error] || (j && j.error) || '?')]; nnOne(d); }
  }
  function nnAdd(d, v) {
    const L = nnOf(d), W = v.split(/[\s,]+/).filter(Boolean), flat = (s) => s.replace(/\s+/g, '').toLowerCase(); let bad = W.length ? '' : '줄임말을 적어 주세요.';
    W.forEach((k) => {
      if (bad || L.includes(k)) return; const o = hasOwn(AL, k) && dispOf(byKo[AL[k]]), nm = Object.keys(DISP).find((x) => x !== d && flat(x) === flat(k));
      if (!/^[가-힣A-Za-z0-9]{1,12}$/.test(k)) bad = "'" + k + "': 한글·영문·숫자 12자까지 됩니다."; else if (o) bad = "'" + k + "'은(는) 이미 " + o + '의 줄임말입니다.'; else if (nm && !(AL0[k] && dispOf(byKo[AL0[k]]) === d)) bad = "'" + k + "'은(는) 다른 니케의 이름입니다."; else L.push(k);
    });
    if (!bad && L.length > 20) bad = '한 니케에 20개까지 됩니다.'; if (!bad && L.length === nnOf(d).length) bad = '이미 있는 줄임말입니다.';
    if (bad) { NN.msg = {}; NN.msg[d] = [0, bad]; nnOne(d, true); } else nnSave(d, L, 'clear');
  }
  function nnMount(el) {
    el.innerHTML = '<div class="adm-p"><h3>니케 줄임말 <small>노란색 = 카드에 표시</small></h3><input id="nn-q" placeholder="니케 이름·줄임말 찾기" value="' + esc(NN.q) + '"><div id="nn-b"></div></div>'; NN.msg = {}; nnFind(); nnDraw();
    el.addEventListener('input', (e) => { if (e.target.id === 'nn-q') { NN.q = e.target.value; nnFind(); nnDraw(); } });
    el.addEventListener('keydown', (e) => { const r = e.target.closest('.nn-r'); if (r && e.target.tagName === 'INPUT' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); nnAdd(r.dataset.nn, e.target.value); } });
    el.addEventListener('click', (e) => {
      const r = e.target.closest('.nn-r'), b = e.target.closest('button'); if (!r || !b) return; const d = r.dataset.nn, L = nnOf(d);
      if (b.dataset.nnx) nnSave(d, L.filter((k) => k !== b.dataset.nnx)); else if (b.dataset.nnf) { if (L[0] !== b.dataset.nnf) nnSave(d, [b.dataset.nnf].concat(L.filter((k) => k !== b.dataset.nnf))); }
      else if (b.dataset.nna != null) nnAdd(d, r.querySelector('input').value); else if (b.dataset.nnr != null) nnSave(d, null);
    });
  }
  const AD_CSS = '#adm-ar #nn-q,#adm-ar .nn-l input{padding:8px 10px;border-radius:8px;border:1px solid var(--line,#2a3140);background:transparent;color:inherit;font:inherit;font-size:13px}#adm-ar #nn-q{width:min(100%,280px);box-sizing:border-box}#adm-ar #nn-b{max-height:420px;overflow:auto;margin-top:10px}#adm-ar .nn-r{display:grid;grid-template-columns:230px minmax(0,1fr);gap:6px 12px;align-items:center;padding:8px 0;border-top:1px solid var(--line,#2a3140);font-size:13px}#adm-ar .nn-n{display:flex;align-items:center;gap:8px}#adm-ar .nn-n :is(img,i){flex:none;width:32px;height:32px;border-radius:50%;object-fit:cover;object-position:50% 8%;background:rgba(127,127,127,.2)}#adm-ar .nn-l{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#adm-ar .nn-l input{width:110px;padding:5px 9px}#adm-ar .nn-c{display:inline-flex;border-radius:99px;background:rgba(127,127,127,.18)}#adm-ar .nn-c button{border:0;background:none;box-shadow:none;color:inherit;font:inherit;padding:6px 4px 6px 11px;cursor:pointer}#adm-ar .nn-c button+button{padding:6px 10px 6px 4px;opacity:.65}#adm-ar .nn-c button+button:hover{opacity:1}#adm-ar .nn-c.on{background:var(--accent,#f5b301);color:#14161c;font-weight:700}#adm-ar .nn-l small.ok{color:var(--ok,#2fb36a)}#adm-ar .nn-l small.bad{color:#e5534b}@media(max-width:700px){#adm-ar .nn-r{grid-template-columns:minmax(0,1fr)}}'
    + '#adm-ar .ada-u{border-top:1px solid var(--line,#2a3140);padding:10px 0}#adm-ar .ada-h{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}#adm-ar .ada-h small{color:var(--muted,#9aa5b8);font-size:12px}#adm-ar .ada-h em{font-style:normal;font-weight:700;color:var(--accent,#f5b301)}#adm-ar .ada-h>span{margin-left:auto;display:flex;flex-wrap:wrap;gap:6px}#adm-ar .ada-u.ban{opacity:.6}'
    + '#adm-ar .ada-r{margin:10px 0;padding:10px 12px;border-radius:10px;background:rgba(127,127,127,.1);font-size:13px}#adm-ar .ada-l{display:grid;grid-template-columns:auto 150px 1fr 1fr;gap:4px 10px;align-items:center;padding:6px 0;border-top:1px solid var(--line,#2a3140);cursor:pointer}#adm-ar .ada-l small{color:var(--muted,#9aa5b8)}#adm-ar .ada-l b{color:var(--ok,#2fb36a)}#adm-ar .ada-l i{font-style:normal;font-weight:700;color:#e5534b}#adm-ar #ada-q{padding:8px 10px;border-radius:8px;border:1px solid var(--line,#2a3140);background:transparent;color:inherit;font:inherit;font-size:13px}'
    + '@media(max-width:700px){#adm-ar .ada-l{grid-template-columns:auto 1fr}#adm-ar .ada-l span{grid-column:2}#adm-ar .ada-h>span{margin-left:0}}';
  function admin(el) {
    if (!document.getElementById('ada-css')) { const c = document.createElement('style'); c.id = 'ada-css'; c.textContent = AD_CSS; document.head.appendChild(c); }
    cfgSync(); AD.el = el; if (!el.dataset.on) { el.dataset.on = 1; el.innerHTML = '<div id="ada-nk"></div><div id="ada-rc"></div>'; nnMount(el.firstChild); el.addEventListener('click', adClick); el.addEventListener('input', (e) => { if (e.target.id !== 'ada-q') return; AD.q = e.target.value; adDraw(); const q = document.getElementById('ada-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }); }
    adDraw(); adLoad();
  }
  function logClick(t) {
    if (DM.go ? 0 : dmClick(t)) return true;
    if (rsClick(t)) return true;
    if (anClick(t)) return true;
    if (blClick(t)) return true;
    if (t.closest('[data-arhelp]')) { dmHide(); helpOpen(); return true; }
    if (t.closest('#tab-arena [data-grme]')) { grMe(); return true; } const ms = t.closest('[data-mdsw]'); if (ms) { st.md = isPro() ? 0 : 1; ms.setAttribute('aria-checked', isPro()); save(); renderLog(); inAn('#lg-res>*'); return true; }
    if (t.closest('[data-rpl]')) { rpOpen(t.closest('[data-rpl]').dataset.rpl); return true; }
    if (t.closest('[data-gropen]')) { dmHide(); grOpen(); return true; }
    if (t.closest('[data-lclear]')) { const q = $('#lg-q'); if (st.ltab !== 'd') qUndo('상대 덱을 지웠습니다'); q.value = ''; q.style.height = ''; logNote = ''; BK.length = 0; clearTimeout(logT); if (st.ltab !== 'd') setDecks([]); renderLog(); q.focus(); return true; }
    if (abClick(t)) return true;
    const rv = t.closest('[data-rkv]'); if (rv) { const v = rv.dataset.rkv, inf = (x) => x === 't' || x === 's'; if (inf(v) && !inf(UPV)) UPB = UPV; UPV = v; upDraw(nAll()); return true; }
    if (t.closest('[data-goreg]')) { mode('r'); window.scrollTo(0, 0); return true; }
    const gs = t.closest('[data-guess]'); if (gs) { const [k, ids] = gs.dataset.guess.split(':'); if (st.lqs[+k]) { st.lqs[+k] = ids.split(','); st.lqxs[+k] = []; logQueryTouched(); SAC[+k] = null; SASK[+k] = []; save(); renderLog(); } return true; }
    const sx = t.closest('[data-sx]'); if (sx && (t.closest('[data-sxb]') || !t.closest('button,a,input,.lg-nr'))) { detGo(sx, () => { SX = SX === sx.dataset.sx ? '' : sx.dataset.sx; }); return true; }


    const frd = t.closest('[data-frd]'); if (frd) { FR.d = frd.classList.contains('on') && FR.d ? null : frd.dataset.frd.split(','); renderLog(); return true; }
    const rkt = t.closest('[data-rkt]'); if (rkt) { rkTag(rkt.dataset.rkt); dfFoc('#tab-arena [data-rkt="' + rkt.dataset.rkt + '"]'); return true; }
    if (t.closest('[data-rktx]')) { RK.tg = []; RK.s = 'n'; RK.b = ''; RK.x = ''; delete MORE.rk; renderLog(); return true; }
    if (t.closest('[data-rkto]')) { if (RK.to) { foldOff($('#lg-res .lg-tf'), () => { RK.to = false; renderLog(); }); return true; } RK.to = true; renderLog(); foldAn($('#lg-res .lg-tf'), true); return true; }
    if (t.closest('[data-tagd]')) { st.tg = st.tg ? 0 : 1; save(); renderLog(); return true; }
    const rk = t.closest('[data-rk]'); if (rk) { const [a, b] = rk.dataset.rk.split(':'); if (a === 'x') { const f = document.activeElement === rk; detGo(rk, () => { RK.x = b; }, rkDraw); if (f) { const e = detAt(rk.dataset.k); if (e) e.focus({ preventScroll: true }); } return true; } RK[a] = b; if (a !== 'o') { RK.x = ''; delete MORE.rk; } renderLog(); return true; }
    const rkd = t.closest('[data-rkd]'); if (rkd) { RK.tg = []; RK.v = 'd'; RK.s = 'n'; RK.x = rkd.dataset.rkd; if (st.ltab !== 't') { st.ltab = 't'; save(); } renderLog(); const e = document.querySelector('#tab-arena .lg-td.op'); if (e) e.scrollIntoView({ block: 'center', behavior: 'smooth' }); return true; }
    if (t.closest('[data-lpaste]')) { logPaste(); return true; }
    if (t.closest('[data-vstop]')) { VID.stop = true; return true; }
    if (t.closest('[data-rfile]')) { $('#lg-file').click(); return true; }
    if (t.closest('[data-arlogin]')) { if (window.doroAccount) window.doroAccount.open(); return true; }
    const x = t.closest('[data-x]'); if (x && x.dataset.x[0] === 'q') logQueryTouched();
    const dp = t.closest('[data-dfp]'); if (dp) { const n = +dp.dataset.n, N = defSets(n).length, w = dp.dataset.dfp; dfI[n] = (dfI[n] + +w + N) % N; dfDraw(n); dfFoc('#lg-d' + n + ' [data-dfp="' + w + '"]'); pgAn('#lg-d' + n + ' .lg-pops', +w); return true; }
    const dr = t.closest('[data-dfr]'); if (dr) { dfNew(+dr.dataset.dfr, dr); return true; }
    const dx = t.closest('[data-dfm]'); if (dx) { const S = fxGet([...document.querySelectorAll('#lg-d' + dx.dataset.dfm + ' .lg-pp>span')]); if (dvMine().some((a) => a.some(Boolean)) || dvS().m[+dx.dataset.dfm].some((a) => a.some(Boolean))) dvUndo('방덱을 바꿨습니다'); const n = +dx.dataset.dfm, d = dvS(); d.n = n; d.m[n] = dfCur(n).L.map((c) => c.deck.slice()); d.f[n] = dvNew(n); d.p[n] = Array(n).fill(0); const q = $('#lg-q'); q.value = ''; q.style.height = ''; st.ltab = 'd'; dvGo(); window.scrollTo({ top: 0, behavior: S.length ? 'instant' : 'smooth' }); fxFly(S, '.lg-dv [data-slot^="m"]'); return true; }
    if (kwClick(t)) return true;
    if (dvClick(t) || rtClick(t)) return true;
    const set = t.closest('[data-lq-set]'); if (set) { atkGo(set.dataset.lqSet.split(','), set); return true; }
    const dq = t.closest('[data-dsk]'); if (dq) { dskPick(dq.dataset.dsk); return true; } const sq = t.closest('[data-sask]'); if (sq) { saskPick(sq); return true; }
    const vw = t.closest('[data-vsw]'); if (vw) { const i = +vw.dataset.vsw, D = st.lqs[0]; if (!D || !D[i]) return true; const tx = nm4(D[i]) + jo(nm4(D[i]), '을', '를') + ' ' + nm4(vw.dataset.to) + jr(nm4(vw.dataset.to)) + ' 바꿨습니다'; qUndo(tx); logQueryTouched(); PAIR = null; st.lqs[0] = D.map((x, j) => (j === i ? vw.dataset.to : x)); save(); renderLog(); return true; }
    const qd = t.closest('[data-qdel]'); if (qd) { fxOut(qd.closest('.lg-dk')); qUndo('덱을 지웠습니다'); const k = +qd.dataset.qdel; logQueryTouched(); PAIR = null; st.vs = false; SAC = []; SASK = []; if (st.lqs.length > 1) { st.lqs.splice(k, 1); st.lqxs.splice(k, 1); } else { st.lqs = [E5()]; st.lqxs = [[]]; } save(); renderLog(); return true; }
    if (t.closest('[data-vswap]')) { const R = ['q0', 'q1'].map((k) => { const e = dgQ(k); return e && e.getBoundingClientRect(); }); pairSwap(); dgFly(dgQ('q0'), R[1]); dgFly(dgQ('q1'), R[0]); return true; }
    { const b = t.closest('[data-gsx]'); if (b) { const k = +b.dataset.gsx; NOGS.add(setKey(logQuery(k))); save(); renderLog(); return true; } }
    { const b = t.closest('[data-pair]'); if (b) { const m = b.dataset.pair; pairGo(m === 'v' ? m : +m); return true; } }
    if (t.closest('[data-qadd]')) { PAIR = null; st.lqs.push(E5()); st.lqxs.push([]); save(); renderLog(); openPick('q' + (st.lqs.length - 1), 0); return true; }
    const lt = t.closest('[data-ltab]'); if (lt) { BK.length = 0; TR.pend = null; const t0 = st.ltab; st.ltab = TABS(lt.dataset.ltab); if (WATCH.on && st.ltab === 'd' && t0 !== 'd') { WATCH.changed = true; WATCH.lastRes = ''; } /* 방어 탭으로 오면 떠 있는 화면에서 내 덱까지 다시 읽음 */ const q = $('#lg-q'); q.value = ''; q.style.height = ''; save(); renderLog(); return true; }
    const nb = t.closest('[data-near]'); if (nb) { const k = nb.dataset.near, on = !NOPEN.has(k); if (on) NOPEN.add(k); else NOPEN.delete(k);
      document.querySelectorAll('#tab-arena [data-near]').forEach((b) => { if (b.dataset.near !== k) return; b.setAttribute('aria-expanded', on); const cd = b.closest('.lg-cd'), old = cd.querySelector('.lg-nr'); if (old) foldOff(old, () => old.remove()); if (on) { cd.insertAdjacentHTML('beforeend', nearHtml(k)); foldAn(cd.lastElementChild, true); } }); return true; }
    const ft = t.closest('[data-fight]'); if (ft) { const k = +ft.dataset.fight, fc = ft.matches('.lg-ck button'); FG.L = fgTap(FG.go || [], k, FG.all, FG.mj, FG.n); FG.add = null; if (FG.L) st.lqs.forEach((_, j) => { if (!FG.L.includes(j)) PN.delete(setKey(logQuery(j))); }); /* 싸우지 않는 상대의 고정은 풂 */ renderLog(); if (fc) { const b = document.querySelector('#lg-res .lg-ck [data-fight="' + k + '"]'); if (b) b.focus({ preventScroll: true }); } return true; }
    const nd = t.closest('[data-need]'); if (nd) { st.need = nd.dataset.need; FG.L = null; save(); renderLog(); return true; }
    const mo = t.closest('[data-more]'); if (mo) { const k = mo.dataset.more; MORE[k] = Math.min(+mo.dataset.n, +mo.dataset.c + 10); const p = mo.previousElementSibling, q = p && p.classList[0] ? '#lg-res .' + p.classList[0] : '', i = q ? [...document.querySelectorAll(q)].indexOf(p) : -1, n = p ? p.children.length : 0; renderLog(); if (i >= 0 && fxOn()) { const z = document.querySelectorAll(q)[i]; if (z) [...z.children].slice(n).forEach((e, j) => e.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: Math.min(j, 9) * 32, easing: FXE, fill: 'backwards' })); } return true; }
    if (t.closest('[data-svopen]')) { dmHide(); svOpen(); return true; }
    if (t.closest('[data-fbopen]')) { dmHide(); const mo = $('[data-mo]'); if (mo) mo.focus({ preventScroll: true }); window.doroFeedback('arena' + st.ltab, '예: ○○ 덱을 검색하면 결과가 이상해요'); return true; }
    if (t.closest('[data-exopen]')) { dmHide(); openPick('ex', 0); return true; }
    return false;
  }
  /* ---------- 사용법: 한 장면씩 '다음'으로 넘김. 장면 = [이름, 영상, 길이(초), 한 줄 설명]. 카드와 승패는 실제 기록 ---------- */
  const dfFoc = (q, sc) => { const b = document.querySelector(q); if (!b) return; b.focus({ preventScroll: true }); if (sc) { const r = b.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) b.scrollIntoView({ block: 'center' }); } };
  let hvI = 0, hvBack = null; const hvRec = (Q) => counters(Q).map((c) => Object.assign(c, { p: winQ({ deck: c.deck, c }, Q) })).sort((a, b) => b.p - a.p);
  /* 두벌식으로 칠 때 화면에 보이는 글을 키마다: 자블 → ㅈ·자·잡·자브·자블. [보이는 글, 몇 번째 글자] */
  const KO1 = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', KO2 = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', KO3 = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ', KO2X = { ㅘ: 'ㅗ', ㅙ: 'ㅗ', ㅚ: 'ㅗ', ㅝ: 'ㅜ', ㅞ: 'ㅜ', ㅟ: 'ㅜ', ㅢ: 'ㅡ' }, KO3X = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' };
  function keyTx(t) {
    const out = [], S = (a, b, c) => String.fromCharCode(44032 + a * 588 + b * 28 + c); let pre = '';
    [...t].forEach((ch, i) => {
      const n = ch.charCodeAt(0) - 44032; if (n < 0 || n > 11171) { out.push([pre + ch, i]); pre += ch; return; }
      const a = Math.floor(n / 588), b = Math.floor((n % 588) / 28), c = n % 28, J = KO1[a], q = pre ? pre.charCodeAt(pre.length - 1) - 44032 : -1, z = q % 28; let s = pre + J;
      if (q >= 0 && q <= 11171) { const w = z ? Object.keys(KO3X).find((k) => KO3X[k] === KO3[z] + J) : KO3.indexOf(J) > 0 ? J : ''; if (w) s = pre.slice(0, -1) + String.fromCharCode(44032 + q - z + KO3.indexOf(w)); } /* 다음 글자의 첫소리는 먼저 앞 글자의 받침으로 붙음 */
      out.push([s, i]); const v = KO2X[KO2[b]]; if (v) out.push([pre + S(a, KO2.indexOf(v), 0), i]); out.push([pre + S(a, b, 0), i]); if (c) { const x = KO3X[KO3[c]]; if (x) out.push([pre + S(a, b, KO3.indexOf(x[0])), i]); out.push([pre + S(a, b, c), i]); } pre += ch;
    });
    return out;
  }
  /* 글칸에 치는 모습: a초에 눌러 깜박이는 표시가 나오고, D(i)초에 i번째 글자가 다 써지고, b초에 다른 곳을 눌러 표시가 사라짐 */
  function typ(t, D, a, b) {
    const K = keyTx(t), n = K.length, T = K.map(([, i], j) => { const L = K.filter((x) => x[1] === i).length, q = j - K.findIndex((x) => x[1] === i) + 1, p = i ? D(i - 1) : a + 0.1; return D(i) - Math.min(D(i) - p, 0.5) * (L - q) / L; }), k = (s, x, y, c) => '<span class="k' + c + '" style="--a:' + x.toFixed(3) + 's;--b:' + y.toFixed(3) + 's">' + esc(s) + (c === ' z' ? '' : '<i></i>') + '</span>';
    return '<span class="av-ty">' + k('', a, T[0], ' w') + K.map(([s], j) => k(s, T[j], j < n - 1 ? T[j + 1] : b || 99, j < n - 1 ? '' : ' w')).join('') + (b ? k(t, b, 99, ' z') : '') + '</span>';
  }
  function helpScenes(io) { /* io = 첫 방문 소개에 쓸 장면만 */
    const Q = withBase(() => deckOf('자블마비홍')), card = (t, d) => pkCard(t).replace('class="ar-pk', 'style="--d:' + d.toFixed(2) + 's" class="ar-pk'), dk = (d, cls, d0, step, no) => '<div class="av-dk ' + cls + '">' + d.map((t, i) => { const h = card(t, d0 + i * (step || 0)); return no && canon(t) === canon(no) ? h.replace('class="ar-pk', 'class="ar-pk no') : h; }).join('') + '</div>';
    const up = (d, h) => '<div class="av-up" style="--d:' + d + 's">' + h + '</div>', ph = (a, b, h) => '<div class="av-ph" style="--a:' + a + 's;--b:' + b + 's">' + h + '</div>';
    const tap = (d, h) => '<span class="av-tap" style="--d:' + d + 's">' + h + '</span>', tabs = (on, d) => '<div class="av-tabs">' + [['공격', 's'], ['방어', 'd'], ['티어', 't'], ['분석', 'a'], ['등록', 'r']].map(([t, k]) => (t === on ? '<span class="on av-tap" style="--d:' + d + 's">' : '<span>') + tabIn(k) + '</span>').join('') + '</div>';
    /* 실제 게임 화면(assets/img/ar-h1~3.webp, 닉네임·유니온은 덮어 둠). x·y = 누르는 자리(%), a = 나오는 때 */
    const gm = (n, a, x, y) => '<div class="av-gm" style="--x:' + x + '%;--y:' + y + '%;--z:1.45;--d:' + (a + 0.5) + 's"><img src="assets/img/ar-h' + n + '.webp" width="560" height="' + (n > 1 ? 711 : 847) + '" alt=""><i class="av-hit" style="--d:' + (a + 1.3) + 's"></i></div>';
    const g3 = (a) => '<div class="av-gm sc" style="--z:1;--d:0s;--sd:' + (a + 0.4) + 's"><img src="assets/img/ar-h3.webp" alt=""></div>';
    const CS = hvRec(Q).slice(0, 2), cd = CS[0] ? CS[0].deck : withBase(() => deckOf('목단 노아 스화 헬름 트리나'));
    const rec = (c, k, no) => '<div class="av-rec' + (k ? '' : ' top') + '" style="--cw:28px">' + dk(c.deck, '', 0, 0, no) + '<div><span class="av-tag">이길 확률</span><span class="av-tag"><b>' + Math.round(c.p * 100) + '%</b></span></div></div>';
    const SQ = withBase(() => parseDecks('노이즈레듀듀홍북이블자')[0]);
    /* 상태 창: a초까지 기다리는 중 → 10칸을 읽음 → e초에 기록함. 두 덱은 게임 화면 3과 같음 */
    const GD = [['자칼', '노아', '마리안 : 퀸', '비스킷', '센티'], ['아니스 : 스타', '노아', '프리바티', '홍련 : 신살', '베스티 : 택티컬 업']].map((d) => d.map((x) => byKo[x].id)), sx = (a, b, t, c) => '<span class="av-sx" style="--a:' + a + 's;--b:' + b + 's' + (c ? ';color:' + c : '') + '">' + t + '</span>';
    const pip = (a, e) => '<div class="av-pip" style="--e:' + e + 's"><div class="h"><span class="av-ts">' + sx(0, a, '전투 기록 창을 기다리는 중') + sx(a, e, '(10/10) 니케 인식 중…', '#5ab8ff') + sx(e, 99, '(10/10) 기록했습니다', '#2fe06a') + '</span><span>' + sx(0, e, '기록 0판') + sx(e, 99, '기록 1판') + '</span></div>'
      + GD.map((d, k) => '<div class="r' + (k ? ' l' : '') + '"><span>' + VSI(k) + (k ? '<b>패</b>' : '<b>승</b>') + '</span>' + d.map((t, i) => '<span class="c">' + card(t, a + 0.1 + (k * 5 + i) * 0.07) + '</span>').join('') + '</div>').join('') + '<div class="b"><span>지금 읽기</span><span>' + sx(0, e, '끝내기') + sx(e, 99, '끝내고 올리기 (1)') + '</span></div></div>';
    if (io) return introScenes({ Q, CS, card, dk, up, tap, rec });
    /* 여러 덱: 실제로 검색했을 때 나오는 덱과 추천 */
    const TW = ['노홍루블자', '은플베로엠', '베나비헬아'], tri = withBase(() => parseDecks(TW.join(' '))).map((d) => ({ d, R: hvRec(d).slice(0, 10).map((x) => ({ deck: x.deck, p: x.p, no: [], c: x })) }));
    const RA = withBase(() => tri.map((x) => recsFor(x.d, true))), pOf = (S) => withBase(() => fgPlan(RA, S, 2)), ps1 = pOf(null), MS = [{ p: ps1, S: ps1.slice().sort((a, b) => a.x.p - b.x.p).map((p) => p.k), t: 0 }], MA = ps1.length > 2;
    /* 후반: 버튼으로 상대 1·2를 끄고 상대 1을 다시 켜서 상대 1과 상대 3을 고름(2026-12-31 사용자). 실제 화면의 버튼과 같은 규칙(fgTap) */
    [0, 1, 0, 2].forEach((k, j) => { const S0 = MS[MS.length - 1].S, on = S0.includes(k); if (j < 2 ? !on || S0.length < 2 : on) return; const S = fgTap(S0, k, MA, 2, 3); MS.push({ p: pOf(S), S: S || [0, 1, 2], t: 6 + (MS.length - 1) * 1.5, k }); }); const p2 = MS[MS.length - 1].p;
    const multi = () => { /* 상대마다 상태(고른 덱 또는 X)를 겹쳐 두고 누른 때에 바꿈 */
      const cells = tri.map((x, k) => { const L = []; MS.forEach((m) => { const y = m.p.find((q) => q.k === k), id = y ? y.x.deck.join() : 'x', z = L[L.length - 1]; if (!z || z.id !== id) L.push({ id, D: y && y.x.deck, a: m.t }); }); return L.map((o, i) => { const n = L[i + 1]; return '<div' + (n ? ' class="av-off" style="--b:' + (n.a + 0.12).toFixed(2) + 's"' : '') + '><div>' + (i ? '<div class="av-pn" style="--d:' + (o.a + 0.25).toFixed(2) + 's">' : '<div class="av-up" style="--d:' + (o.D ? 3.7 + k * 0.3 : 4.6) + 's">') + (o.D ? dk(o.D, 'c', 0) : dk(x.d, 'xx', 0)) + '</div></div></div>'; }).join(''); });
      const pill = (k) => { let on = MS[0].S.includes(k); const c = on ? 'on' : '', an = []; MS.slice(1).forEach((m) => { const v = m.S.includes(k); if (v !== on) { an.push((v ? 'avOn' : 'avOf') + ' .2s ' + (m.t + 0.12).toFixed(2) + 's forwards'); on = v; } }); return '<span class="ck ' + c + '"' + (an.length ? ' style="animation:' + an.join(',') + '"' : '') + '>' + MS.filter((m) => m.k === k).map((m) => '<i data-tp="' + m.t + '"></i>').join('') + I_OK + '상대 ' + (k + 1) + '</span>'; };
      return '<div class="av-col"><div class="av-in wd sm" data-tp=".35">' + I_SEARCH + '<b>' + typ(TW.join(' '), (i) => 0.65 + i * 0.15, 0.4, MS[1] ? MS[1].t : 0) + '</b></div>' + up(3.4, '<div class="av-tabs">' + tri.map((_, k) => pill(k)).join('') + '</div>') + tri.map((x, k) => up(1.35 + k * 0.9, '<div class="av-row" style="--cw:24px">' + dk(x.d, 'o', 0) + '<span class="av-tag" style="animation:avPop .25s ' + (3.6 + k * 0.3) + 's both">→</span><div class="av-xw av-ly">' + cells[k] + '</div></div>')).join('') + '</div>';
    };
    /* 이기는 덱: 누르면 3버스트가 켜지는 때를 비교 */
    const fa = burstTime(cd, Q, false), fb = burstTime(Q, cd, true), fr = (r) => (r && r.cast.length ? r.cast[r.cast.length - 1].f : 0), fm = Math.max(fr(fa), fr(fb)), fl = (t, c, r) => '<span><b>' + t + '</b><i><u class="' + c + '" style="width:' + Math.round(fr(r) / fm * 100) + '%"></u></i>' + fr(r) + 'f</span>';
    /* 안 키운 니케: 1위 덱에만 있는 니케를 고르면 1·2위가 바뀜 */
    const nx = CS[1] ? CS[0].deck.find((x) => !CS[1].deck.some((y) => canon(x) === canon(y))) : null, GR = nx ? [nx].concat(Q.filter((x) => canon(x) !== canon(nx))).slice(0, 5) : Q; if (nx) { GR.shift(); GR.splice(2, 0, nx); }
    /* 티어: 누르면 어려운 덱·쉬운 덱 */
    const best = [...tierStats().dk.values()].filter((o) => o.n >= 5).map((o) => ({ o, t: deckTier(o) })).sort((a, b) => GN.indexOf(a.t) - GN.indexOf(b.t) || b.o.n - a.o.n).slice(0, 3), he = best[0] ? hardEasy(best[0].o.k) : {};
    /* vs: 두 덱을 붙여 봄 · 분석: 실제 영상(불굴이 먼저 끝나 진 판)에서 읽은 것 */
    const VB = withBase(() => deckOf('노홍루블자')), vp = VB.length === 5 && Q.length === 5 ? Math.round(vsCalc(Q, VB).p * 100) : 50, AD = exD();
    const sel = (a) => '<div class="av-sel"><b>공유할 창 선택</b><div><span class="av-win p" style="--d:' + (a + 0.6) + 's"><i class="g">VS</i>NIKKE</span><span class="av-win"><i></i>다른 창</span></div><span class="av-ok av-tap" style="--d:' + (a + 1.5) + 's">공유</span></div>';
    /* 분석 장면: 졌어요 → (PC) 공유할 창 → H0 전투 기록 → V0 전투(교전 부분, 영상의 WO초부터) → VE → (폰) 영상 고르기 → VR 진 이유와 다시 추천한 덱 → VM 여러 전투.
       옆의 실시간 창은 이 전투를 실제로 분석한 기록이 그때그때 올라옴. cl(f, V) = 영상이 V초에 시작할 때 f프레임이 나오는 때 */
    const WO = 4.4, H0 = PHONE ? 2.4 : 5.8, V0 = H0 + 4.6, VE = V0 + 6.8, VR = PHONE ? VE + 2 : VE, VM = VR + 5.4, cl = (f, V) => (V + (f > 700 ? 9.4 + (f - 760) / 60 : 4.7 + (f - 130) / 60) + 0.2).toFixed(2);
    const vd = (o) => '<div class="av-vd"><video src="assets/img/ar-an.mp4?v=2' + (o ? '#t=' + o + '" data-o="' + o : '" poster="assets/img/ar-an.webp?v=2') + '" muted playsinline preload="auto" disablepictureinpicture></video></div>'; /* o = 영상의 이 초부터 */
    const LV = EX_LV, at = (i) => card(AD[i > 4 ? 1 : 0][i % 5], 0), die = (i) => (LV.find((e) => e[2] === 'kill' && e[4] === i) || [])[0];
    const pip2 = (V, B0 = V + 4.3) => '<div class="av-pip lv"><div class="h"><span class="av-ts">' + sx(0, B0, '전투를 기다리는 중') + [...Array(7)].map((_, k) => sx(B0 + k, k < 6 ? B0 + k + 1 : 99, '전투 읽는 중 ' + [0, 3, 4, 5, 6, 13, 14][k] + '초', '#5ab8ff')).join('') + '</span></div>'
      + [0, 1].map((d) => '<div class="r"><span>' + (d ? '상대<br>' : '내 덱<br>') + VSI(d) + '</span>' + AD[d].map((t, i) => { const x = die(d * 5 + i); return '<span class="c' + (x ? ' dd" style="--k:' + cl(x, V) + 's' : '') + '">' + card(t, B0 + 0.1 + i * 0.05) + '</span>'; }).join('') + '</div>').join('')
      + '<div class="lw">' + LV.slice().reverse().map(([f, d, k, a, b]) => '<div style="--d:' + cl(f, V) + 's"><div><b>' + f + 'f</b>' + at(a) + '<i class="an-ic t' + (d ? 0 : 1) + '" data-ic="' + k + '"></i>' + (b === undefined ? '' : at(b)) + '<small>' + AK[k] + '</small></div></div>').join('') + '</div></div>';
    /* 승부처: 실제 계산에서 나온 문장 */
    const ky = (() => { try { const V = CS[0] && vsPlan(cd, Q), z = V && winKey(V, 0, '', Math.round(CS[0].p * 100)); return z && z.c ? z.c.t.replace(/면$/, '기') : ''; } catch (e) { return ''; } })(), kyB = (d) => up(d, '<p class="av-ky"><small>승부처</small><span>' + ky + '</span></p>');
    const rx = hvRec(AD[1]).filter((x) => setKey(x.deck) !== setKey(AD[0]))[0], rw = (t, D, c) => '<div class="av-row" style="--cw:24px"><span class="av-tag">' + t + '</span>' + dk(D, c, 0) + '</div>', foe = rw('상대', AD[1], 'o');
    /* 여러 전투를 분석하면 겹치지 않게 다시 나눔 */
    const p3 = [withBase(() => planFor(tri.map((x) => recsFor(x.d, true)), 3)) || [], p2].sort((a, b) => b.length - a.length)[0], many = (a) => ph(a, 99, '<div class="av-col"><div class="av-tabs">' + tri.map((_, k) => '<span class="' + (p3.some((x) => x.k === k) ? 'on' : '') + '">전투 ' + (k + 1) + '</span>').join('') + '</div>' + tri.map((x, k) => { const y = p3.find((q) => q.k === k); return y ? up(a + 0.4 + k * 0.4, '<div class="av-row" style="--cw:24px">' + dk(x.d, 'o', 0) + '<span class="av-tag">→</span>' + dk(y.x.deck, 'c', 0) + '</div>') : ''; }).join('') + '</div>');
    /* 유형 이름 검색 */
    const kwE = (() => { try { const r = kwRead('나유타 일섬덱'), R = r && r.mode === 'kw' && kwRelOf(r); return R && R.F.L.length > 1 ? { d: R.F.L.slice(0, 2).map((o) => o.deck), g: R.g.slice(0, 3).map((x) => x.id) } : null; } catch (e) { return null; } })();
    const dvD = withBase(() => deckOf('노홍루블자')), dvE = (() => { if (dvD.length !== 5) return null; const o = st.dv; st.dv = { n: 3, m: { 3: [dvD].concat(dvNew(2)) }, f: {}, p: { 3: [1, 0, 0] } }; try { const r = withBase(() => dvFix()); return r && r.F[0] && r.O.length ? r : null; } catch (e) { return null; } finally { st.dv = o; } })();
    /* [이름, 영상, 길이(초), 한 줄 설명] */
    return [
      ['공격', ph(0, 99, '<div class="av-in" data-tp=".45">' + I_SEARCH + '<b>' + typ('자블마비홍', (i) => 0.9 + i * 0.5, 0.5) + '</b></div><div class="av-ch" style="--cw:46px">' + Q.map((t, i) => '<span><b style="--d:' + (1.1 + i * 0.5) + 's">' + '자블마비홍'[i] + '</b>' + card(t, 1.1 + i * 0.5) + '</span>').join('') + '</div>' + (CS[0] ? up(3.8, rec(CS[0], 0)) : '')), 7.4, '상대할 덱을 말씀해 주십시오. 이길&nbsp;덱은 제가 찾겠습니다.'],
      ['고급검색', ph(0, 10.5, '<div class="av-in wd" data-tp=".45">' + I_SEARCH + '<b>' + typ('노이즈레듀듀홍북이블자', (i) => [1, 2.7, 3, 4.3, 4.6, 4.9, 6, 6.3, 6.6, 7.7, 8.3][i], 0.5) + '</b></div>'
        + '<div class="av-ch" style="--cw:' + (PHONE ? 46 : 50) + 'px">' + [['노이즈', 2.7], ['레듀듀', 4.6], ['홍북이', 6.3], ['블', 7.4], ['자', 8]].map(([w, d0], i, _a, d = d0 + 0.5) => '<span class="av-sl">' + (i ? '' : '<span class="av-sx" style="--a:1.2s;--b:' + d + 's"><b>노</b>' + card(byKo['노아'].id, 1.2) + '</span>') + '<span><b style="--d:' + d + 's">' + w + '</b>' + card(SQ[i], d) + '</span></span>').join('') + '</div>') + (kwE ? ph(10.5, 99, '<div class="av-in" data-tp="11">' + I_SEARCH + '<b>' + typ('나유타 일섬덱', (i) => 11.4 + i * 0.2, 11.05) + '</b></div>' + up(13, '<div class="av-tgs">' + kwE.g.map((id) => '<span class="k' + TAGS[id][1] + '">' + IC(TAGS[id][2]) + TAGS[id][0] + '</span>').join('') + '</div>') + kwE.d.map((d, k) => up(13.4 + k * 0.4, '<div style="--cw:' + (PHONE ? 34 : 38) + 'px">' + dk(d, '', 0) + '</div>')).join('')) : ''), kwE ? 17 : 11.1, '이름, 별명, 덱 유형, 태그. 무엇으로 부르셔도 알아듣겠습니다.'],
      ['여러 덱', multi(), MS[MS.length - 1].t + 3, '싸울 상대만 골라 주십시오. 니케가 겹치지 않게 덱을 나누겠습니다.'],
      ['결과', '<div class="av-col"><div class="av-row" style="--cw:24px"><span class="av-tag">상대</span>' + dk(Q, 'o', 0) + '</div>' + CS.map((c, k) => up(0.3 + k * 0.3, k ? (ky ? '<div class="av-ly"><div class="av-off" style="--b:3.7s">' + rec(c, k) + '</div>' + kyB(3.9) + '</div>' : rec(c, k)) : tap(2, rec(c, k)) + (fm ? '<div class="av-more" style="--d:2.4s"><small>3버스트</small>' + fl('이 덱', 'a', fa) + fl('상대', 'b', fb) + '</div>' : ''))).join('') + '</div>', ky ? 9 : 7, '이길 확률이 높은 덱부터 세워 두었습니다. 누르시면 자세히 보고드리겠습니다.'],
      ['vs', '<div class="av-col"><div class="av-in wd" data-tp=".45">' + I_SEARCH + '<b>' + typ('자블마비홍 vs 노홍루블자', (i) => 0.9 + i * 0.16, 0.5) + '</b></div>' + up(3.7, '<div class="av-row av-vv" style="--cw:' + (PHONE ? 25 : 30) + 'px">' + dk(Q, 'c', 0) + '<span class="av-tag">VS</span>' + dk(VB, 'o', 0) + '</div>') + up(4.7, '<div class="av-vp"><b>' + vp + '%</b><i><u style="width:' + vp + '%"></u></i><b>' + (100 - vp) + '%</b></div>') + '</div>', 8, '두 덱 사이에 vs를 넣어 주십시오. 싸우기 전에 결과를 보여 드리겠습니다.'],
      ['분석', ph(0, PHONE ? H0 : 3.4, '<div class="av-col">' + foe + tap(0.6, rw('내 덱', AD[0], 'c')) + up(1, '<div class="av-bt"><span>' + I_TU + '이겼어요</span><span class="p r" style="--d:1.6s">' + I_TD + '졌어요</span></div>') + (PHONE ? '' : up(2, '<div class="av-bt"><span class="p" style="--d:2.7s">' + I_SCREEN + '화면 공유로 분석</span></div>')) + '</div>')
        + (PHONE ? '' : ph(3.4, H0, sel(3.4)))
        + ph(H0, VE, '<div class="av-wt an"><div class="av-wl">' + ph(H0, H0 + 2.4, gm(1, H0, 84.4, 24.7)) + ph(H0 + 2.4, V0, gm(2, H0 + 2.4, 13.9, 40.7)) + ph(V0, 99, vd(WO)) + '</div>' + (PHONE ? '<span class="av-rcg">녹화 중</span>' : pip2(V0 - WO)) + '</div>')
        + (PHONE ? ph(VE, VR, '<div class="av-bt"><span class="p" style="--d:' + (VE + 0.8) + 's">' + I_VID + '영상으로 분석</span></div>') : '')
        + ph(VR, VM, '<div class="av-col">' + foe + '<div class="av-ly"><div class="av-off" style="--b:' + (rx ? VR + 2.8 : 99) + 's">' + rw('내 덱', AD[0], 'c') + up(VR + 0.5, '<p class="av-why" style="margin-top:14px">버스트를 <b>52f 먼저</b> 켜서, 불굴이 먼저 끝나 졌습니다</p>') + '</div>' + (rx ? '<div class="av-off2" style="--a:' + (VR + 3) + 's">' + rec(rx, 0) + '</div>' : '') + '</div></div>')
        + many(VM), VM + 4.6, '지셨다면 전투 ' + (PHONE ? '영상을' : '화면이나 영상을') + ' 보여 주십시오. 이유를 찾아 다시&nbsp;짜겠습니다. 다섯&nbsp;덱도 한&nbsp;번에 가능합니다.'],
      ['상대 연동', (() => { /* 실제 창과 같은 순서: 세 칸 → 찾기 → 연동됨 / 이미지로 찾기 → 프로필 화면에서 닉네임·레벨·유니온을 읽음 → 연동됨. 이름은 지어낸 것, 프로필 화면(ar-h4.webp)의 사람 정보도 모두 지어낸 값 */
        const ok = (d, n, s) => up(d, '<span class="ok"><span>' + n + '<small>' + s + '</small></span><i>' + I_OK + '</i></span>'), P = [['지휘관도로', '도로시티'], ['라피팬', '방주탐사대']];
        const hd = (d) => '<div class="av-hd2"><span aria-hidden="true">⋯</span><span class="av-tap" style="--d:' + d + 's">상대 연동</span></div>', F = (a) => '<div class="av-gf"><div><small>서버</small><b>한국</b></div><div' + (a ? ' data-tp="' + (a - 0.1) + '"' : '') + '><small>인게임 닉네임</small><b>' + (a ? typ(P[0][0], (i) => a + 0.1 + i * 0.16, a - 0.05, a + 1) : '') + '</b></div><div' + (a ? ' data-tp="' + (a + 1) + '"' : '') + '><small>지휘관 레벨</small><b>' + (a ? typ('531', (i) => a + 1.3 + i * 0.16, a + 1.05, a + 2) : '') + '</b></div><b class="go' + (a ? ' av-tap' : '') + '" style="--d:' + (a + 2) + 's">찾기</b><b class="im' + (a ? '' : ' av-tap') + '" style="--d:7.2s">' + I_IMG + '이미지로 찾기</b></div>';
        return ph(0, 6.4, hd(0.6) + up(1, F(1.6)) + '<div class="av-gl">' + ok(4.4, P[0][0], '싱크로 462 · ' + P[0][1]) + '</div>') + ph(6.4, 8.4, F(0)) + ph(8.4, 11.4, '<div class="av-gm sc av-pf" style="--z:1;--d:0s;--sd:8.8s"><img src="assets/img/ar-h4.webp" alt="">' + [[30.5, 16.5, 16.5, 8.5, 10], [12, 24.3, 11, 7.4, 10.3], [20.5, 47.6, 29, 7.4, 10.6]].map((x) => '<i class="av-hb" style="left:' + x[0] + '%;top:' + x[1] + '%;width:' + x[2] + '%;height:' + x[3] + '%;--d:' + x[4] + 's"></i>').join('') + '</div>') + ph(11.4, 99, '<div class="av-gl">' + ok(11.5, P[1][0], '싱크로 440 · ' + P[1][1]) + '</div>' + (CS[0] ? up(12.6, '<div class="av-rec top" style="--cw:28px">' + dk(cd, '', 0) + '<div><span class="av-tag">이길 확률</span><span class="av-tag"><b>' + Math.round(CS[0].p * 100) + '%</b></span><span class="av-tag">' + I_CP + '613K <u class="g">+4%</u></span></div></div>') : '')); })(), 15.6, '서버, 닉네임, 지휘관 레벨이나 이미지&nbsp;한&nbsp;장이면 됩니다. 상대의 육성을 불러오겠습니다.'],
      ['안 키운 니케', ph(0, 4, '<div class="av-hd2"><span aria-hidden="true">⋯</span><span class="av-tap" style="--d:.6s">안 키운 니케</span></div>' + up(1.3, '<div class="av-ch av-gr" style="--cw:46px">' + GR.map((t) => (t === nx ? '<span class="av-tap" style="--d:2.3s">' + card(t, 0) + '<i class="x" style="--d:2.5s">안 키움</i></span>' : '<span>' + card(t, 0) + '</span>')).join('') + '</div>'))
        + ph(4, 99, CS[1] ? '<div class="av-sw"><div style="--d:4.9s;--m:calc(100% + 8px)">' + rec(CS[0], 1, nx) + '</div><div style="--d:4.9s;--m:calc(-100% - 8px)">' + rec(CS[1], 1, nx) + '</div></div>' : ''), 8, '안 키운 니케를 알려 주십시오. 그 니케가 든 덱은 뒤로 미루겠습니다.'],
      dvE ? ['방어', '<div class="av-col av-ts2">' + tabs('방어', 0.5) + '<div class="av-dv" style="--cw:' + (PHONE ? 30 : 26) + 'px">' + up(0.8, '<div class="av-bx a">' + dk(dvD, '', 0) + '</div>') + up(0.8, '<div class="av-vw av-tap" style="--d:2.3s"><i class="l"></i><b>VS</b><i class="w"></i></div>') + up(1.5, '<div class="av-bx b">' + dk(dvE.F[0][0][0], '', 0) + '</div>') + '</div>'
        + up(3.8, '<div class="av-row" style="--cw:' + (PHONE ? 38 : 44) + 'px"><span class="av-dk">' + dvE.O[0].L[0].deck.map((x) => '<span class="hb">' + card(x, 0) + (inDeck(dvD, x) ? '' : '<i class="av-hv" style="--a:4.5s;--b:99s"></i>') + '</span>').join('') + '</span></div>') + up(4.8, '<div class="av-row av-pr"><span class="av-tag">막을 확률</span><span class="av-tag">' + Math.round(dvE.base.a * 100) + '% → <b>' + Math.round(dvE.O[0].a * 100) + '%</b></span></div>') + '</div>', 8, 'VS를 눌러 진 덱을 알려 주십시오. 조금만 바꿔서 막는 덱을 찾겠습니다.'] : null,
      ['티어', '<div class="av-col">' + tabs('티어', 0.6) + best.slice(0, 1).map((x) => up(1.1, tap(2.4, '<div class="av-row av-tr" style="--cw:26px"><b class="av-tn t' + x.t + '">' + x.t + '</b>' + dk(x.o.deck, '', 0) + '<span class="av-tag"><b>' + pct([x.o.w, x.o.n]) + '</b> ' + x.o.n + '판</span></div>'))).join('')
        + up(3, '<div class="av-hs" style="--cw:22px"><span>상대하기 어려운 덱</span><span>상대하기 쉬운 덱</span>' + [0, 1].map((k) => ['hard', 'easy'].map((w, j) => (he[w] && he[w][k] ? dk(he[w][k].o.deck, j ? 'c' : 'o', 0) : '<span></span>')).join('')).join('') + '</div>') + '</div>', 8, '요즘 강한 덱과 니케의 순위를 정리해 두었습니다.'],
      PHONE ? null /* 휴대폰은 화면 공유가 안 됨 */
        : ['등록', ph(0, 2, tabs('등록', 0.5) + '<div class="av-bt"><span class="p" style="--d:1.3s">' + I_SCREEN + '화면 공유</span><span>' + I_IMG + '이미지</span></div>') + ph(2, 4.4, sel(2))
          + ph(4.4, 99, '<div class="av-wt"><div class="av-wl">' + ph(4.4, 7, gm(1, 4.4, 84.4, 24.7)) + ph(7, 9.6, gm(2, 7, 19.1, 35.3)) + ph(9.6, 99, g3(9.6)) + '</div>' + pip(11.2, 12.6) + '</div>'), 17, '전투 기록만 열어 주십시오. 모일수록 제 추천이 정확해집니다.']
    ].filter(Boolean);
  }
  /* 튜토리얼 두 갈래: 초보 모드(아래 네 장면, 이 순서) · 악귀 모드(2026-12-30 사용자. 바로가기·태그 장면은 써 보면 알 수 있어 삭제) */
  const HV_E = ['공격', '결과', '여러 덱', '티어'], HV_P = ['상대 연동', '고급검색', 'vs', '분석', '방어', '안 키운 니케']; /* 승패와 전투 분석은 '분석' 하나로, 티어는 초보로(2026-12-31 사용자). 악귀는 쓰는 순서대로: 연동 → 찾기 → 분석 → 막기(2026-12-31 사용자) */
  function helpMode(k) {
    const m = document.getElementById('ar-help'), A = helpShow.A; const R = A.filter((x) => x[0] === '등록'); /* 등록(PC만)은 두 모드 모두 맨 끝 */ helpShow.S = (k ? HV_P : HV_E).map((t) => A.find((x) => x[0] === t)).filter(Boolean).concat(R);
    m.querySelector('.av').classList.toggle('hd', !!k); m.querySelector('.av-md').classList.toggle('p', !!k); m.querySelectorAll('[data-avm]').forEach((b) => { const on = +b.dataset.avm === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); helpShow(0);
  }
  function helpShow(i) {
    const m = document.getElementById('ar-help'), S = helpShow.S, N = S.length; hvI = Math.max(0, Math.min(N - 1, i)); const s = S[hvI];
    m.querySelector('.av-nv').innerHTML = S.map((x, k) => '<button type="button" data-avi="' + k + '"' + (k === hvI ? ' class="on" aria-current="step"' : x[0] === '등록' ? ' class="hot"' : '') + '>' + x[0] + '</button>').join('');
    m.querySelector('.av-cp').innerHTML = '<span>' + s[3] + '</span>'; helpPlay(); /* 설명은 라피의 말(2026-12-31 사용자) */
    m.querySelector('.av-no').textContent = (hvI + 1) + ' / ' + N; m.querySelector('[data-av="-1"]').disabled = !hvI; m.querySelector('[data-av="1"]').textContent = hvI < N - 1 ? '다음' : s[0] === '등록' ? '등록하러 가기' : '시작하기';
  }
  /* 영상 재생: 아래 진행 막대가 끝까지 차면 처음부터 다시. 영상을 누르면 멈춤·이어 보기 */
  /* 누르는 곳에 커서(PC)·손가락(폰)을 보여 줌(2026-12-31 사용자). 장면 안의 누르는 자리([data-tp]·av-tap·av-hit 등)를 그 순간의 화면에서 재서 한 줄의 움직임으로 만듦 → 멈춤·이어 보기·재생선 옮기기도 다른 움직임과 똑같이 됨 */
  const PTI = PHONE ? '<svg viewBox="0 0 24 24" width="40" height="40" style="left:-13px;top:-5px"><path d="M6 14V4a2 2 0 0 1 4 0v5a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v3a8 8 0 0 1-8 8h-2c-2.800 0-4.500-.86-5.990-2.340l-3.600-3.600a2 2 0 0 1 2.830-2.820z"/></svg>' : '<svg viewBox="0 0 24 24" width="30" height="30" style="left:-6px;top:-3px"><path d="M5 2.500v16l4.300-3.900 2.700 6.200 2.900-1.300-2.700-6h6z"/></svg>';
  function hvPt(e, T) {
    const A = e.getAnimations ? e.getAnimations({ subtree: true }) : [], P = [...e.querySelectorAll('[data-tp],.av-tap,.av-bt .p,.av-win.p,.av-hit')].map((x) => ({ x, t: parseFloat(x.dataset.tp || x.style.getPropertyValue('--d')) })).filter((o) => o.t >= 0 && o.t < T).sort((a, b) => a.t - b.t); if (!A.length || !P.length || !e.offsetWidth) return;
    const C = A.map((a) => a.currentTime), R = e.getBoundingClientRect(), z = R.width / e.offsetWidth, W = e.offsetWidth, H = e.offsetHeight;
    P.forEach((o) => { A.forEach((a) => { a.currentTime = o.t * 1000; }); const r = o.x.getBoundingClientRect(), b = e.getBoundingClientRect(); o.X = Math.max(8, Math.min(W - 26, (r.left - b.left + r.width * (r.width > 170 * z ? 0.66 : 0.5)) / z)); o.Y = Math.max(8, Math.min(H - 30, (r.top - b.top + r.height * 0.55) / z)); }); A.forEach((a, i) => { a.currentTime = C[i]; });
    const K = [], G = [], at = (t, x, y, s, o) => K.push([Math.min(T, Math.max(K.length ? K[K.length - 1][0] + 0.02 : 0, t)), 'transform:translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s + ');opacity:' + o]), ring = (t, s, o) => G.push([Math.min(T, Math.max(G.length ? G[G.length - 1][0] + 0.01 : 0, t)), 'transform:scale(' + s + ');opacity:' + o]);
    P.forEach((o, i) => {
      const q = P[i - 1], far = !q || o.t - q.t > 2.2, sx = Math.min(W - 26, o.X + 54), sy = Math.min(H - 30, o.Y + 46);
      if (far) { if (q) at(q.t + 1, q.X, q.Y, 1, 1), at(q.t + 1.25, q.X, q.Y, 1, 0); at(o.t - 0.95, sx, sy, 1, 0); at(o.t - 0.75, sx, sy, 1, 1); } else at(Math.max(q.t + 0.3, o.t - 0.75), q.X, q.Y, 1, 1);
      at(o.t - 0.14, o.X, o.Y, 1, 1); at(o.t, o.X, o.Y, 0.78, 1); at(o.t + 0.22, o.X, o.Y, 1, 1); ring(o.t - 0.02, 0.3, 0); ring(o.t, 0.3, 1); ring(o.t + 0.42, 1.5, 0);
    });
    const l = P[P.length - 1]; at(l.t + 1, l.X, l.Y, 1, 1); at(l.t + 1.25, l.X, l.Y, 1, 0); const kf = (n, L) => '@keyframes ' + n + '{' + L.map((k) => (k[0] / T * 100).toFixed(3) + '%{' + k[1] + '}').join('') + 'to{opacity:0}}';
    const d = document.createElement('div'); d.className = 'av-pt'; d.style.setProperty('--t', T + 's'); d.innerHTML = '<style>' + kf('avPt', K) + kf('avPr', G) + '</style><i></i>' + PTI; e.appendChild(d);
  }
  const HVR = 1.3; /* 튜토리얼 재생 속도. 장면의 초는 1배 기준이고, 전투 영상도 같은 속도로 재생해 옆의 실시간 창과 맞음 */
  let hvA = [], hvT = 0, hvD = false; /* 이 장면의 움직임 전부(모두 같은 때 시작), 옮긴 자리(초), 재생선을 끄는 중 */
  const hvVid = () => document.querySelector('#ar-help .av-vd video');
  function helpVid() { /* 전투 영상을 지금 자리에 맞춤 */
    const v = hvVid(); if (!v) return; const p = v.closest('.av-ph'), a = parseFloat(p.style.getPropertyValue('--a')) || 0, x = hvT - a, o = +v.dataset.o || 0;
    if (x < 0) { v.pause(); delete v.dataset.on; try { v.currentTime = o; } catch (e) { /* 아직 못 불러옴 */ } return; }
    v.dataset.on = 1; v.playbackRate = HVR; const go = () => { try { v.currentTime = Math.min(o + x, v.duration || o + x); } catch (e) { /* 위와 같음 */ } }; if (v.readyState) go(); else v.addEventListener('loadedmetadata', go, { once: true });
  }
  function helpSeek(x) { /* 재생선에서 누른 자리로 */
    const q = document.querySelector('#ar-help .av-sk').getBoundingClientRect(), t = helpShow.S[hvI][2]; hvT = Math.max(0, Math.min(0.998, (x - q.left) / q.width)) * t; hvA.forEach((a) => { try { a.currentTime = hvT * 1000; } catch (e) { /* 끝난 장면 */ } }); helpVid();
  }
  function helpHold(on) { /* 끄는 동안 멈춤, 놓으면 이어서(멈춰 둔 상태였으면 그대로) */
    const e = document.querySelector('#ar-help .av-st'), k = document.querySelector('#ar-help .av-sk'), pz = e.classList.contains('pz'), v = hvVid(); hvD = on; e.classList.toggle('sk', on); k.classList.toggle('pz', on || pz); if (!v) return; if (on) v.pause(); else if (!pz && v.dataset.on && !(v.duration && v.currentTime >= v.duration - 0.05)) v.play().catch(() => {});
  }
  /* 작은 폰에서 장면이 넘치면 줄임. 펼쳐지는 칸도 있으므로 마지막 순간의 크기로 잼 */
  function hvFit(e, T) {
    const A = e.getAnimations ? e.getAnimations({ subtree: true }) : [], q = (x) => x.getBoundingClientRect(), R = q(e), fit = (c, v, m) => { if (v > m) c.style.zoom = (+getComputedStyle(c).zoom || 1) * m / v; }; A.forEach((a) => { a.currentTime = T * 1000; });
    e.querySelectorAll('.av-row,.av-rec,.av-ch,.av-in').forEach((c) => fit(c, c.scrollWidth * q(c).width / (c.offsetWidth || 1), R.width * 0.96));
    e.querySelectorAll('.av-col').forEach((c) => fit(c, q(c).height, R.height * 0.95));
    e.querySelectorAll('.av-ph').forEach((c) => { const L = [...c.children].filter((x) => !x.matches('.av-gm,.av-wt,.av-vd')).map(q).filter((r) => r.height); if (L.length) fit(c, Math.max(...L.map((r) => r.bottom)) - Math.min(...L.map((r) => r.top)), R.height * 0.95); });
    A.forEach((a) => { a.currentTime = 0; });
  }
  function helpPlay() { const e = document.querySelector('#ar-help .av-st'), s = helpShow.S[hvI]; const k = document.querySelector('#ar-help .av-sk'); e.classList.remove('pz'); k.classList.remove('pz'); e.innerHTML = s[1]; hvFit(e, s[2]); hvPt(e, s[2]); k.innerHTML = '<i class="av-pg" style="--t:' + s[2] + 's"></i><i class="av-kn" style="--t:' + s[2] + 's"></i>'; hvA = e.getAnimations ? e.getAnimations({ subtree: true }).concat(k.getAnimations({ subtree: true })) : []; hvA.forEach((a) => { a.playbackRate = HVR; }); if (e.querySelector('[data-ic]')) avLoad().then(() => e.querySelectorAll('[data-ic]').forEach((x) => { const k = x.dataset.ic; x.innerHTML = '<img alt="" src="' + (anIc[k] || (anIc[k] = window.doroBattle.icon(k))) + '">'; })).catch(() => {}); }
  function helpClose() { const m = document.getElementById('ar-help'); if (!m || m.hidden) return; m.hidden = true; hvA = []; hvD = false; m.querySelector('.av-st').classList.remove('sk'); m.querySelector('.av-st').innerHTML = m.querySelector('.av-sk').innerHTML = ''; if (hvBack && hvBack.isConnected) hvBack.focus(); }
  const helpGo = (d) => { if (hvI + d >= helpShow.S.length) { const go = helpShow.S[hvI][0] === '등록'; helpClose(); if (go) mode('r'); } else helpShow(hvI + d); };
  /* 창이 열려 있으면 Tab이 창 안에서만 돎 */
  const tabIn1 = (m) => m.addEventListener('keydown', (e) => { if (e.key !== 'Tab') return; const L = [...m.querySelectorAll('button:not(:disabled)')].filter((x) => x.offsetParent), a = document.activeElement, z = L[L.length - 1]; if (!L.length) return; if (e.shiftKey ? a === L[0] || !m.contains(a) : a === z || !m.contains(a)) { e.preventDefault(); (e.shiftKey ? z : L[0]).focus(); } });
  function helpOpen() {
    let m = document.getElementById('ar-help');
    if (!m) {
      m = document.createElement('div'); m.id = 'ar-help'; m.hidden = true;
      m.innerHTML = '<div class="av" role="dialog" aria-modal="true" aria-label="아레나 사용법"><div class="av-hd"><div class="av-md"><i></i><button type="button" data-avm="0">초보 모드</button><button type="button" data-avm="1">악귀 모드</button></div><button type="button" class="av-io" data-avio><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M7 4.500v15a1 1 0 0 0 1.500.860l12-7.500a1 1 0 0 0 0-1.720l-12-7.500A1 1 0 0 0 7 4.500z"/></svg>소개</button><button type="button" class="av-cl" data-av="x" aria-label="닫기">' + IC('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></div><div class="av-nv"></div><div class="av-st" aria-hidden="true"></div><div class="av-sk" aria-hidden="true"></div><div class="av-rp"><img alt="" src="' + RAPI + '"><p class="av-cp" aria-live="polite"></p></div><div class="av-ft"><button type="button" class="ghost" data-av="-1">이전</button><span class="av-no"></span><button type="button" class="primary" data-av="1">다음</button></div></div>';
      document.body.appendChild(m);
      m.addEventListener('animationstart', (e) => { const v = e.target.classList.contains('av-ph') && e.target.querySelector(':scope>.av-vd video'); if (v && !v.dataset.on && !hvD) { v.dataset.on = 1; v.playbackRate = HVR; if (v.dataset.o && v.currentTime < +v.dataset.o - 0.2) try { v.currentTime = +v.dataset.o; } catch (x) { /* 아직 못 불러옴 */ } v.play().catch(() => {}); } }); /* 전투 영상은 그 장면이 나올 때 재생 */
      m.addEventListener('click', (e) => { const n = e.target.closest('[data-avi]'), b = e.target.closest('[data-av]'), k = e.target.closest('[data-avm]'); if (e.target.closest('[data-avio]')) { helpClose(); introOpen(); } else if (k) helpMode(+k.dataset.avm); else if (n) helpShow(+n.dataset.avi); else if (e.target.closest('.av-st')) { const z = m.querySelector('.av-st').classList.toggle('pz'); m.querySelector('.av-sk').classList.toggle('pz', z); const v = m.querySelector('.av-vd video'); if (v && v.dataset.on && !v.ended) { if (z) v.pause(); else v.play().catch(() => {}); } } else if (e.target === m || (b && b.dataset.av === 'x')) helpClose(); else if (b) helpGo(+b.dataset.av); });
      tabIn1(m); const sk = m.querySelector('.av-sk'); sk.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); try { sk.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 됨 */ } helpHold(true); helpSeek(e.clientX); }); sk.addEventListener('pointermove', (e) => { if (hvD) helpSeek(e.clientX); }); ['pointerup', 'pointercancel'].forEach((k) => sk.addEventListener(k, () => { if (hvD) helpHold(false); }));
      m.addEventListener('animationend', (e) => { if (e.target.className === 'av-pg' && !hvD) helpPlay(); }); if (!PHONE) [1, 2, 3, 4].forEach((n) => { new Image().src = 'assets/img/ar-h' + n + '.webp'; });
      document.addEventListener('keydown', (e) => { if (m.hidden) return; if (e.key === 'Escape') helpClose(); else if (e.key === 'ArrowRight' && hvI < helpShow.S.length - 1) helpGo(1); else if (e.key === 'ArrowLeft') helpGo(-1); });
    }
    hvBack = document.activeElement; helpShow.A = bdMute(() => helpScenes()); m.hidden = false; helpMode(0); /* 악귀 모드를 켜 두었어도 초보 모드부터(2027-01-01 사용자) */ m.querySelector('[data-av="1"]').focus();
    if (!st.hv) { st.hv = 1; save(); renderLog(); }
  }
  /* ---------- 첫 방문 소개 ----------
     아레나 탭에 처음 오면 한 번만. 사용법 창의 '소개'로 다시 봄. 라피가 다섯 장면으로 소개하고 저절로 넘어감(마지막에서 멈춤). [큰 말, 작은 말, 그림, 길이(초)] (2026-12-31 사용자) */
  const IOK = 'dorosync-arena-io', RAPI = 'portraits/5129.webp'; let ioS = [], ioI = 0;
  const ioCount = () => cup().reduce((a, r) => a + (r.n || 1), 0) + logAll().length;
  function introScenes(H) {
    const { Q, CS, card, dk, up, tap, rec } = H, z = PHONE ? 0.74 : 1, W = [['프레임 계산', -118, -98], ['차지 속도', 112, -84], ['큐브', -148, -14], ['전투력', 146, 10], ['조합', -104, 84], ['버스트 순서', 88, 96]], AD = exD(), rx = hvRec(AD[1]).filter((x) => setKey(x.deck) !== setKey(AD[0]))[0], row = (t, D, c) => '<div class="av-row" style="--cw:' + (PHONE ? 25 : 27) + 'px"><span class="av-tag">' + t + '</span>' + dk(D, c, 0) + '</div>';
    const F = [...Q, ...(CS[0] ? CS[0].deck : []), ...AD[0]].slice(0, 14);
    return [
      ['오셨군요, 지휘관!', '아레나의 복잡한 계산은 모두 제게 맡겨 주십시오.', '<div class="io-w">' + W.map((x, i) => '<span style="--x:' + Math.round(x[1] * z) + 'px;--y:' + x[2] + 'px;--d:' + (0.25 + i * 0.09).toFixed(2) + 's">' + x[0] + '</span>').join('') + '<img alt="" src="' + RAPI + '"></div>', 4.6],
      ['상대 덱만 보여 주십시오.', '화면에서 바로 읽고, 이길&nbsp;덱을 찾아&nbsp;드리겠습니다.', '<div class="av-col">' + up(0.1, '<div class="io-sc" style="--cw:' + (PHONE ? 36 : 40) + 'px">' + dk(Q, 'o', 0) + '</div>') + CS.map((c, k) => up(2.1 + k * 0.35, rec(c, k))).join('') + '</div>', 5.4],
      ['입력은 하지 않으셔도 됩니다.', '지휘관은 연동 한&nbsp;번, 상대는 사진 한&nbsp;장으로 육성을 찾아오겠습니다.', '<div class="io-2"><div class="av-gm sc av-pf" style="--z:1;--d:0s;--sd:.4s"><img src="assets/img/ar-h4.webp" alt=""></div><div class="io-ls">' + ['전투력', '스킬', '장비', '차지 속도', '큐브'].map((t, i) => '<span style="--d:' + (1.2 + i * 0.3).toFixed(1) + 's">' + t + I_OK + '</span>').join('') + '</div></div>', 5.8],
      ['지더라도 괜찮습니다.', '왜 졌는지 찾아내, 이길&nbsp;덱으로 다시&nbsp;짜겠습니다.', '<div class="av-col">' + row('상대', AD[1], 'o') + '<div class="av-ly"><div class="av-off" style="--b:3s">' + row('내 덱', AD[0], 'c') + up(0.4, '<div class="av-bt" style="margin-top:12px"><span class="p r" style="--d:.9s">' + I_TD + '졌어요</span></div>') + up(1.5, '<p class="av-why" style="margin-top:12px">상대가 버스트를 <b>52f 먼저</b> 켰습니다</p>') + '</div>' + (rx ? '<div class="av-off2" style="--a:3.2s">' + rec(rx, 0) + '</div>' : '') + '</div></div>', 6],
      ['함께할수록 정확해집니다.', '지휘관들이 올린 전투가 다음 승리의 근거가 됩니다. 이제 명령만 내려&nbsp;주십시오.', '<div class="io-fl">' + F.map((t, i) => { const a = i * 2.4, r = 150 + (i % 3) * 26; return '<span style="--x:' + Math.round(Math.cos(a) * r * z) + 'px;--y:' + Math.round(Math.sin(a) * r * 0.72) + 'px;--d:' + (i * 0.13).toFixed(2) + 's">' + card(t, i * 0.13) + '</span>'; }).join('') + '</div><div class="io-n"><b data-io="' + ioCount() + '">0</b><small>전투 기록</small></div>', 0]
    ];
  }
  function ioShow(i) {
    const m = document.getElementById('ar-io'), N = ioS.length, last = i >= N - 1; ioI = i; const s = ioS[i];
    m.querySelector('.io-br').innerHTML = ioS.map((x, k) => '<i class="' + (k < i || (last && k === i) ? 'dn' : k === i ? 'on' : '') + '" style="--t:' + x[3] + 's"><u></u></i>').join(''); const e = m.querySelector('.io-st'); e.classList.remove('pz'); e.innerHTML = s[2]; hvPt(e, 6);
    m.querySelector('.io-tx').innerHTML = '<h3' + (i ? '' : ' class="r"') + '>' + s[0] + '</h3><p>' + s[1] + '</p>';
    m.querySelector('.io-ft').innerHTML = last ? '<button type="button" class="ghost" data-io-a="help">사용법</button><button type="button" class="primary" data-io-a="go">시작하기</button>' : '<button type="button" class="ghost" data-io-a="x">건너뛰기</button><button type="button" class="primary" data-io-a="next">다음</button>'; m.querySelector('.io-ft .primary').focus({ preventScroll: true });
    const c = e.querySelector('[data-io]'); if (c) { const n = +c.dataset.io, t0 = performance.now() + 500, f = (t) => { if (!c.isConnected) return; const q = fxOn() ? Math.max(0, Math.min(1, (t - t0) / 1900)) : 1; c.textContent = Math.round(n * (1 - Math.pow(1 - q, 3))).toLocaleString('ko-KR'); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  }
  function ioClose() { const m = document.getElementById('ar-io'); if (!m || m.hidden) return; m.classList.add('out'); setTimeout(() => { m.hidden = true; m.classList.remove('out'); m.querySelector('.io-st').innerHTML = ''; }, fxOn() ? 200 : 0); }
  function introOpen() {
    let m = document.getElementById('ar-io'); try { localStorage.setItem(IOK, '1'); } catch (e) { /* 저장 불가 */ } ioS = bdMute(() => helpScenes(1));
    if (!m) {
      m = document.createElement('div'); m.id = 'ar-io'; m.innerHTML = '<div class="av" role="dialog" aria-modal="true" aria-label="아레나 소개"><div class="io-hd"><div class="io-br" aria-hidden="true"></div><button type="button" class="io-x" data-io-a="x" aria-label="닫기">' + IC('<path d="M6 6l12 12M18 6L6 18"/>') + '</button></div><div class="av-st io-st" aria-hidden="true"></div><div class="io-sp"><img alt="" src="' + RAPI + '"><div class="io-tx" aria-live="polite"></div></div><div class="io-ft"></div></div>'; document.body.appendChild(m);
      const go = (d) => { const i = ioI + d; if (i >= 0 && i < ioS.length) ioShow(i); };
      m.addEventListener('click', (e) => { const a = (e.target.closest('[data-io-a]') || { dataset: {} }).dataset.ioA; if (a === 'next') go(1); else if (a === 'x') ioClose(); else if (a === 'help') { ioClose(); helpOpen(); } else if (a === 'go') { ioClose(); if (!PHONE) { const q = $('#lg-q'); if (q) q.focus(); } } else { const s = e.target.closest('.io-st'); if (s) { const r = s.getBoundingClientRect(); go(e.clientX < r.left + r.width * 0.3 ? -1 : 1); } } });
      tabIn1(m); m.addEventListener('animationend', (e) => { if (e.animationName === 'ioBr') go(1); });
      document.addEventListener('keydown', (e) => { if (m.hidden || m.classList.contains('out')) return; if (e.key === 'Escape') ioClose(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); });
    }
    m.hidden = false; ioShow(0);
  }
  /* 공유받은 덱을 보러 온 사람은 막지 않음(다음에 올 때 보임). 첫 설정 창이 열려 있으면 닫힌 뒤에 */
  function introTry() {
    try { if (localStorage.getItem(IOK)) return; } catch (e) { return; } const t = document.getElementById('tab-arena'), w = document.getElementById('wel'); if (!t || !t.classList.contains('on') || document.getElementById('ar-io')) return;
    if ((w && !w.hidden) || !RAPI) { setTimeout(introTry, 1200); return; } const g = new Image(); g.onload = g.onerror = () => { if (t.classList.contains('on') && !document.getElementById('ar-io')) introOpen(); }; g.src = RAPI; new Image().src = 'assets/img/ar-h4.webp';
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
  const DISP = {}; ALL.forEach((n) => { (DISP[n.ko] = DISP[n.ko] || []).push(n); }); /* 게임 화면 이름 → 니케 */
  const dispOf = (n) => n.ko, idOfDisp = (k) => ((DISP[k] || [])[0] || {}).id || null;
  const DEL = {}; Object.keys(DISP).forEach((k) => { DEL[k] = new Set(DISP[k].map((n) => n.e)); });
  /* 게임 화면에는 다른 이름(짧은 이름 등)으로 나오는 니케: 화면에 적히는 이름 → 우리 이름. 화면 인식에서만 씀 */
  const RN = {}; Object.entries({ '퀸 (니지마 마코토)': ['퀸(마코토)', '퀸 (마코토)', '퀸', '니지마 마코토'], '아마기 유키코': ['유키코'], '리틀 머메이드': ['세이렌'], '니시키기 치사토': ['치사토'], '이노우에 타키나': ['타키나'], '시키나미 아스카 랑그레이': ['아스카'], '시키나미 아스카 랑그레이 : WILLE': ['아스카 : WILLE'], '아야나미 레이': ['레이'], '아야나미 레이 (가칭)': ['레이 (가칭)', '레이(가칭)'], '마키나미 마리 일러스트리어스': ['마리'], '카츠라기 미사토': ['미사토'], '에이다 웡': ['에이다'], '질 발렌타인': ['질'], '클레어 레드필드': ['클레어'], '맥스웰 : 오디너리 미케닉': ['맥스웰 : 오디너리 메카닉'], '아르카나 : 포츈 메이트': ['아르카나 : 포춘 메이트'], '브래디': ['브레디'], '메어리 : 베이 갓데스': ['메리 : 베이 갓데스'], 'iDoll 플라워': ['아이돌 플라워'], 'iDoll 썬': ['아이돌 선'], 'iDoll 오션': ['아이돌 오션'], '솔져 E.G.': ['솔저 EG'], '솔져 F.A.': ['솔저 FA'], '솔져 O.W.': ['솔저 OW'] })
    .forEach(([ko, L]) => { if (DISP[ko]) L.forEach((x) => { if (!DISP[x]) { RN[x] = ko; DEL[x] = DEL[ko]; } }); });
  const rNames = () => Object.keys(DISP).concat(Object.keys(RN));
  let BLQ = [], blMsg = '';
  const lmGet = () => { let m = null; try { m = JSON.parse(localStorage.getItem(LOGM) || 'null'); } catch (e) { /* 없음 */ } return m && m.nm && m.pt ? m : { nm: {}, pt: {}, cl: {} }; };
  const lmSave = (m) => { try { localStorage.setItem(LOGM, JSON.stringify(m)); } catch (e) { /* 용량 초과 */ } };
  const b64 = (a) => { let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(Math.max(0, Math.min(255, Math.round(a[i])))); return btoa(s); };
  const sigC = new Map(), memSig = (m) => { let r = sigC.get(m.v); if (!r) { r = { w: m.w, v: unb64(m.v) }; sigC.set(m.v, r); } return r; };
  const unb64 = (s) => { const t = atob(s), a = new Float32Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };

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
  function matchBL(cg, el, mem, codes) {
    if (!ports) { loadPorts(); return []; }
    const out = [];
    ports.forEach((p) => {
      if (codes ? codes.indexOf(p.c) < 0 : el && !(ELS[p.c] && ELS[p.c].has(el))) return;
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

  /* 한 칸 판별 → { id, how: 'name'|'port'|'', ts 이름 일치도, sug: [후보 id], cg(초상화), el, dead, nm·pt(못 읽은 칸의 그림) } */
  function blCell(D, f, s, i, dead, mem) {
    const y = BLG.row(i), el = blElem(D, f, s, y), cell = { el, dead, how: '', id: null, ts: 0, sug: [], cg: blPort(D, f, s, y) };
    const nX = f.ox + (s ? 1032 : 853) * f.s, nY = f.oy + (y + 9) * f.s, T = lnFind(el ? [el] : null, (names) => lnRead(D, 'log', nX, nY, f.s, s ? 'r' : 'l', names)); cell.nr = lnNr('log', D, nX, nY, f.s);
    const hit = lnPick(T, dead ? null : (codes) => matchBL(cell.cg, null, mem, codes)); cell.sug = lnSug(T);
    const ln = nrFind(cell.nr, el, hit && idOfDisp(hit.k)); if (ln) { cell.id = ln.id; cell.how = 'mem'; cell.ts = ln.s; return cell; }
    if (hit) { cell.id = cell.id0 = idOfDisp(hit.k); cell.how = 'name'; cell.ts = hit.s; return cell; }
    if (!dead && (!T[0] || T[0].s < 0.5)) { /* 이름을 못 읽음 → 초상화 */
      const P = matchBL(cell.cg, el, mem); if (P[0] && P[0].s >= 0.6 && P[0].s - (P[1] ? P[1].s : 0) >= 0.1) { cell.id = (pickVariant(P[0].c) || {}).id || null; cell.how = 'port'; cell.ts = 0.4; }
      if (P.length) cell.sug = P.slice(0, 4).map((x) => (pickVariant(x.c) || {}).id).filter(Boolean);
    }
    if (!cell.id) { cell.nm = thumb(D, f, BLG.nx[s] - 2, y + BLG.ny - 2, BLG.nw + 4, BLG.nh + 4, 1.6); cell.pt = thumb(D, f, BLG.px[s], y, BLG.pw, BLG.ph, 0.7); }
    return cell;
  }
  /* 같은 전투인지: 전투불능 칸과 딜·받은 피해·회복 막대 길이(기준 px)가 거의 같으면 같은 화면 */
  const blSig = (R) => [R.mine, R.opp].map((o) => o.dead.map((d) => (d ? 1 : 0)).join('')).join('') + '|' + [R.mine, R.opp].map((o) => o.dealt.concat(o.taken, o.heal).join(',')).join(',');
  const sameSig = (a, b) => { if (!a || !b || a.indexOf('|') < 0 || b.indexOf('|') < 0) return a === b; const [da, va] = a.split('|'), [db, vb] = b.split('|'); if (da !== db) return false; const x = va.split(',').map(Number), y = vb.split(',').map(Number); return x.length === y.length && x.every((v, i) => Math.abs(v - y[i]) <= 2.5); };
  /* 화면 한 장(이미지·게임 화면) → 판별 결과 q. al: 이미 찾은 창 위치(없으면 찾음), only: 한쪽('R')만 읽기 */
  /* 창 윤곽만 비슷한 다른 창을 거름: 10칸 중 7칸 이상에서 속성 아이콘 색이 보여야 전투 기록 */
  const blReal = (D, f) => { let k = 0; for (let s = 0; s < 2; s++) for (let i = 0; i < 5; i++) if (blElem(D, f, s, BLG.row(i))) k++; return k >= 7; };
  function blProcess(D, name, al, noCommit, only, src) {
    al = al || alignTo(D, RDLG, null, true);
    if (al.sc >= 0.6 && !blReal(D, al.f)) return { name, err: '전투 기록 창이 아닌 것 같습니다(니케 속성 아이콘이 보이지 않음).' };
    if (al.sc < 0.6) return { name, err: '전투 기록 화면을 찾지 못했습니다 (일치도 ' + Math.round(al.sc * 100) + '%).' };
    const f = al.f, R = readResult(D, al), mem = lmGet(), q = { name, hash: blSig(R), src: src || 'w', L: [], R: [], cells: { L: [], R: [] } };
    q.f = f; ['L', 'R'].forEach((sd, s) => { if (only && sd !== only) return; for (let i = 0; i < 5; i++) q.cells[sd].push(blCell(D, f, s, i, (sd === 'L' ? R.mine : R.opp).dead[i], mem)); lnUniq(q.cells[sd]); q[sd] = q.cells[sd].map((c) => c.id); });
    const dl = R.mine.dead.filter(Boolean).length, dr = R.opp.dead.filter(Boolean).length;
    q.win = dl === 5 && dr < 5 ? 'R' : dr === 5 && dl < 5 ? 'L' : null; q.winAuto = q.win;
    if (noCommit) return q;
    if (q.win && q.L.every(Boolean) && q.R.every(Boolean)) blCommit(q, true);
    return q;
  }
  /* 인식 모드: 게임에서 연 전투 기록 창 → 실전기록 */
  function blSay(q) {
    if (WATCH.on && !q.added) return; /* 확인 필요·이미 기록함 등은 현황 한 줄로 */
    const need = q.L.concat(q.R).filter((x) => !x).length, deck = (a) => a.map((x) => (x ? nameOf(x) : '?')).join(' ');
    if (q.dup) watchLog(DUPT[q.dup]);
    else if (q.nologin) watchLog('전투 기록을 읽었습니다. 로그인하면 기록됩니다.', true, 'w');
    else if (q.added) { WATCH.added = (WATCH.added || 0) + 1; watchLog('인식 완료 · 기록함: ' + deck(q[q.win]) + ' > ' + deck(q[q.win === 'L' ? 'R' : 'L']), true, 'ok'); }
    else watchLog('전투 기록을 읽었습니다. ' + (need ? '확인이 필요한 칸 ' + need + '개' : '') + (need && !q.win ? ', ' : '') + (!q.win ? '승패 선택' : '') + ' — 등록 탭에서 골라 주세요.', true, 'w');
  }
  function blWatch(D, al, force) {
    const reg = st.ltab === 'r', q = blProcess(D, '게임 화면 ' + new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }), al, !reg, reg || st.ltab === 'd' ? null : 'R');
    if (q.err) { watchLog(q.err, false, 'w'); return; }
    if (st.ltab === 'd') { const k = dvPair(q); watchLog(k < 0 ? '전투 기록을 읽지 못했습니다.' : '인식 완료 · 내 방덱 ' + (k + 1) + '번과 상대 덱을 넣었습니다', k >= 0, k < 0 ? 'w' : 'ok'); return; }
    if (!reg) { watchKeep('log', q.cells.R, al.f, q.hash, searchDeck(q.cells.R, { ping: true, force })); return; } /* 공격 탭: 방어(오른쪽) 덱으로 검색 */
    const was = q.dup ? null : BLQ.find((x) => !x.err && !x.added && sameSig(x.hash, q.hash)); if (was) { WATCH.view = { q: was }; if (!WATCH.on) watchLog('이미 읽은 전투 기록입니다. 등록 탭에서 확인을 기다리고 있습니다.'); return; }
    WATCH.view = { q };
    if (!(WATCH.on && q.dup)) { BLQ.unshift(q); BLQ = BLQ.slice(0, 20); } renderLog(); blSay(q);
    WATCH.cur = q.L.concat(q.R).some((x) => !x) ? { t: 'rec', q, f: al.f, sig: q.hash, end: Date.now() + 9000 } : null;
  }
  /* 못 읽은 칸이 있으면 같은 화면이 떠 있는 동안(9초까지) 그 칸만 다시 읽음: 긴 이름은 옆으로 흘러가며 다른 부분이 보임 */
  function watchKeep(t, C, f, sig, k) { WATCH.view = k >= 0 ? { k, C } : null; if (k < 0) WATCH.why = 'small'; WATCH.cur = k >= 0 && C.some((c) => !c.id) ? { t, C, f, sig, k, end: Date.now() + 9000 } : null; }
  function watchMore(F) {
    const u = WATCH.cur; if (!u) return; if (Date.now() > u.end) { WATCH.cur = null; return; }
    if (u.t !== 'deck' && !sameSig(u.sig, blSig(readResult(F, { f: u.f, sc: 1 })))) return;
    if (u.t === 'deck' && [0, 1, 2, 3, 4].some((i) => { const e = elemOf(F, cardRect(u.f, 'o', i)); return (e ? e[0] : 0) !== u.C[i].el; })) return;
    const mem = lmGet(), one = (C, s) => { let n = 0; C.forEach((c, i) => { if (c.id || c.how === 'user') return; const x = u.t === 'deck' ? saCell(F, u.f, i) : blCell(F, u.f, s, i, c.dead, mem); if (x.id && !C.some((y) => y.id && canon(y.id) === canon(x.id))) { Object.assign(c, x); n++; } }); return n; };
    if (u.t === 'rec') { const q = u.q; if (BLQ.indexOf(q) < 0 || q.added || q.dup) { WATCH.cur = null; return; }
      const n = ['L', 'R'].reduce((a, sd, s) => { const C = q.cells[sd]; C.forEach((c, i) => { if (q[sd][i]) { c.id = q[sd][i]; } }); const m = one(C, s); C.forEach((c, i) => { q[sd][i] = q[sd][i] || c.id; }); return a + m; }, 0);
      if (!n) return; if (q.L.every(Boolean) && q.R.every(Boolean)) { WATCH.cur = null; if (q.win) blCommit(q, true); blSay(q); } renderLog(); return; }
    if (u.M) { const oneM = (C, row) => C.reduce((n, c, i) => { if (c.id) return n; const x = saCell(F, u.f, i, row); if (!x.id || C.some((y) => y.id && canon(y.id) === canon(x.id))) return n; Object.assign(c, x); return n + 1; }, 0); if (st.ltab !== 'd') { WATCH.cur = null; return; } if (oneM(u.C) + oneM(u.M, 'm') < 1) return; dvShot(u, { ping: true }); if (u.C.concat(u.M).every((c) => c.id)) WATCH.cur = null; return; }
    if (!one(u.C, 1)) return; searchDeck(u.C, { ping: true, into: u.k }); if (u.C.every((c) => c.id)) WATCH.cur = null;
  }
  function blCommit(q, auto) {
    ['L', 'R'].forEach((sd) => q.cells[sd].forEach((c, i) => { if (c.how === 'user') nrLearn(c, q[sd][i]); })); /* 이미 있는 전투여도 고쳐 준 이름은 기억 */
    const w = q[q.win], l = q[q.win === 'L' ? 'R' : 'L'], t = Date.now();
    if (hasRec(w, l)) { q.dup = isMine(w, l) ? 'me' : 'srv'; return; } /* 이미 있는 전투(구성·순서 같음) */
    if (!signed()) { q.nologin = true; return; } q.nologin = false;
    logAdd([{ w: w.slice(), l: l.slice(), a: q.win === 'L' ? 'w' : 'l', v: q.src || 'w', t }]); q.added = t; q.auto = auto; /* 전투 기록 창은 왼쪽이 공격, 오른쪽이 방어 */
    /* 기억: 살아 있는 칸에서 초상화가 약했으면(스킨 등) 그 모습을 */
    const mem = lmGet();
    ['L', 'R'].forEach((sd) => q.cells[sd].forEach((c, i) => {
      const id = q[sd][i], n = id && id[0] !== '?' ? E.get(id) : null; if (!n) return;
      if (!c.dead && n.bl && ports) { const P = matchBL(c.cg, null, { nm: {}, pt: {} }, [n.bl])[0]; if (!P || P.s < 0.6) { const A = mem.pt[n.bl] = (mem.pt[n.bl] || []).slice(-2); A.push({ gh: c.cg.gh, v: b64(c.cg.g.v) }); } }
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
      const st0 = q.added ? '기록함' : q.dup ? DUPT[q.dup] : q.nologin ? '로그인하면 기록할 수 있습니다' : need ? need + '칸 확인 필요' : !q.win ? '이긴 쪽을 골라 주세요' : '';
      const side = (sd) => {
        const cells = q.cells[sd].map((c, i) => { const id = q[sd][i];
          const inner = id ? pkCard(id, c.dead ? 'dead' : '') : '<span class="ar-pk ask">' + askCard(c.pt) + '<em>?</em></span>';
          return lock ? inner : '<button type="button" class="lg-cell" data-slot="b' + k + sd + i + '" title="눌러서 고르기">' + inner + '</button>'; }).join('');
        const asks = lock ? '' : q.cells[sd].map((c, i) => (q[sd][i] ? '' : '<div class="lg-askr"><img alt="" src="' + c.nm + '">' + c.sug.map((s) => '<button type="button" class="lg-cell" data-bl-sug="' + k + sd + i + ':' + esc(s) + '">' + pkCard(s) + '</button>').join('') + '<button type="button" class="ghost sm" data-bl-type="' + k + sd + i + '">직접 입력</button></div>')).join('');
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
    const un = t.closest('[data-bl-undo]'); if (un) { const q = BLQ[+un.dataset.blUndo]; if (q && q.added) { const L = logGet(), j = L.recs.findIndex((r) => r.t === q.added); if (j >= 0) { const r0 = L.recs[j], key = recKeyOf(r0); L.recs.splice(j, 1); logSave(L); if (me() && !r0.p) api({ del: [key] }); live(); } q.added = null; q.auto = false; renderLog(); } return true; }
    return false;
  }


  /* 하단 메뉴의 하위 탭(검색·등록). 인자 없이 부르면 지금 탭 */
  const mode = (m) => { if (m) { st.ltab = TABS(m); const q = $('#lg-q'); if (q) { q.value = ''; q.style.height = ''; } save(); renderLog(); } return TABS(st.ltab); };
  window.doroArena = { show, reload: () => { if (!built) return; sharedAt = 0; sharedLoad(); }, /* 내 프로필·닉네임 표시가 바뀌면 순위를 바로 다시 받음 */ admin, mode, share: shOpen, _test: { an: () => ({ defSets, dsF, lacks, faded, fadeS, setKs, canon, nOf: (x) => E.get(x), growOf, btK, bdNow, bdWith, isCh, AN, anEx, anRegs, anSum, anHit, anDiff, vsPlan, winKey, vsCalc, deckStats, renderLog, rsGet, rsa: () => RSA }), dbg: () => ({ part: (D) => alignTo(D, DLG, null, 'part'), rd: (D, al) => saRound(D, al.f), DLG, lnFind, lnRead, lnGrab, lnPick, SA, LN, idOfDisp, dlg: (D) => alignTo(D, DLG), saCell, readShotSA, matchSA, cellOf, cardRect, elemOf, loadPorts, ELS, byCode, pGrid, corr, grid, getPorts: () => ports }), parseDecks: (t) => parseDecks(t), st: () => st, blq: () => BLQ, lm: () => lmGet(), watchState: () => WATCH, logImages: (L) => logImages(L), imgData: (f) => imgData(f) } }; /* _test: 점검용 */
})();
