/**
 * DOROSYNC 중계 서버 (Cloudflare Worker)
 *
 * 사용: GET /sync?openid=<블라블라링크 프로필 openid 또는 공유 링크>&area=<서버 번호>
 *   서버 번호: 83 한국 · 81 일본 · 84 글로벌 · 82 북미 · 85 동남아
 * 응답: DOROSYNC 연동 데이터 { area, me, clear, nikkes }
 * 사용: GET /who?name=<닉네임>&lv=<지휘관 레벨>&area=<서버 번호>&from=<몇 번째부터>[&u=<유니온 이름>]  또는  /who?openid=<프로필>
 *   아레나 상대 찾기. 맞는 계정을 찾으면 니케 정보(sync)까지 한 번에 돌려줌. 한 번에 WHO_N명씩 확인하고, 남았으면 next
 * 상대 연동 제한(로그인한 유저만 서버가 셈): 상대 추가 3일에 한 번 · 재연동은 상대마다 하루에 한 번. /sync 에 foe=1(추가)·foe=2(재연동)를 붙임. POST /foe = 제한 상태와 초기화(기록 10개)
 *
 * 필요한 설정 (Cloudflare 대시보드 → Worker → 설정 → 변수 및 비밀):
 *   BLA_COOKIE    (비밀/Secret) 운영자 블라블라링크 로그인 쿠키. 만료되면 다시 넣어야 합니다.
 *   FIREBASE_SA   (비밀/Secret) Firebase 서비스 계정 키(JSON 전체). 아이디 로그인(/login)에 사용.
 *   ALLOW_ORIGINS (텍스트, 선택) 호출을 허용할 사이트 주소. 쉼표로 구분.
 *   ALLOW_PREVIEW (텍스트, 선택) 1이면 Claude 미리보기 주소에서도 로그인·연동·칩 저장을 허용(시험용). 비워 두면 미리보기는 공개 자료(/config·/img)만.
 *
 * 예약 실행(Cron, 트리거 이벤트에 등록): 매 2분, UTC 20시대 = 한국 오전 5시~6시
*   cron "매 2분, 20시(UTC)" → 매일 자동 기록(AUTO)을 켠 유저의 싱크로·전초기지 레벨을 계정 기록(hist)에 추가
 *                 비워 두면 기본값(아래 DEFAULT_ORIGINS)만 허용합니다.
 *
 * 다른 사람의 정보는 그 사람이 블라블라링크에서 "공개"로 설정했을 때만 받을 수 있습니다.
 */

const API = 'https://api.blablalink.com/api/game/proxy/Game/';
const DEFAULT_ORIGINS = ['https://levelinfinikke.github.io'];
const CACHE_SEC = 300; // 같은 계정을 5분 안에 다시 요청하면 저장해 둔 결과를 돌려줌
const AREAS = [81, 82, 83, 84, 85];

/* AI 수집기: 이름으로 막음(이름을 속이는 것까지는 못 막음). 목록은 tools/site-root/robots.txt 와 같게 */
const AI_BOT = /GPTBot|ChatGPT-User|OAI-SearchBot|ClaudeBot|Claude-User|Claude-SearchBot|Claude-Web|anthropic-ai|Google-CloudVertexBot|CCBot|Bytespider|TikTokSpider|PerplexityBot|Perplexity-User|Amazonbot|Meta-ExternalAgent|Meta-ExternalFetcher|FacebookBot|cohere-ai|cohere-training-data-crawler|Diffbot|ImagesiftBot|Omgilibot|omgili|webzio-extended|YouBot|Timpibot|DuckAssistBot|MistralAI-User|PetalBot|AI2Bot|Kangaroo Bot|PanguBot|DeepSeekBot|GrokBot|xAI-Bot|Scrapy|FirecrawlAgent/i;
export default {
  async scheduled(event, env, ctx) { ctx.waitUntil((async () => { let did = false; try { did = await arenaSeason(env); } catch (e) { did = true; /* 못 읽었거나 쓰는 사이 바뀜 → 다음 실행(2분 뒤)에 이어서 */ } if (!did) try { did = await clearMonthly(env); } catch (e) { /* 위와 같음 */ } if (!did) await autoRecord(env); })()); }, /* 한 번에 부를 수 있는 요청 수가 정해져 있어 시즌 보상이나 매달 보정을 한 실행에서는 자동 기록을 쉼 */
  async fetch(req, env, ctx) {
    if (new URL(req.url).pathname === '/robots.txt') return new Response('User-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain' } });
    if (AI_BOT.test(req.headers.get('User-Agent') || '')) return new Response('AI crawling is not allowed', { status: 403 });
    const origin = req.headers.get('Origin') || '';
    const allow = (env.ALLOW_ORIGINS ? env.ALLOW_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean) : DEFAULT_ORIGINS);
    const prev = /^https:\/\/[0-9a-f-]+\.frame\.claudeusercontent\.com$/.test(origin) && env.ALLOW_PREVIEW === '1'; /* 미리보기에서 로그인·연동까지 시험할 때만 ALLOW_PREVIEW=1 */
    const okOrigin = allow.includes(origin) || prev;
    const cors = {
      'Access-Control-Allow-Origin': okOrigin || /^https:\/\/[0-9a-f-]+\.frame\.claudeusercontent\.com$/.test(origin) ? origin : allow[0], /* 공개 읽기(/config·/img)는 미리보기에서도 보이게 */
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
    };
    const out = (status, body, extra) => new Response(typeof body === 'string' ? body : JSON.stringify(body), {
      status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors, ...(extra || {}) },
    });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try { return await route(req, env, ctx, { out, cors, okOrigin }); }
    catch (e) { return out(500, { ok: false, error: 'server' }); } /* 처리 중 예외: Cloudflare 오류 페이지(CORS 없음) 대신 JSON으로 */
  },
};
async function route(req, env, ctx, { out, cors, okOrigin }) {
  {
    const url = new URL(req.url);
    if (url.pathname === '/chips') {
      if (req.method !== 'POST') return out(405, { ok: false, error: 'method' });
      if (!okOrigin) return out(403, { ok: false, error: 'origin' });
      if (!rlHit('chips:' + ipOf(req), 60000, 40)) return out(429, { ok: false, error: 'too_many' });
      return chipsClaim(req, env, out);
    }
    if (url.pathname === '/login') {
      if (req.method !== 'POST') return out(405, { ok: false, error: 'method' });
      if (!okOrigin) return out(403, { ok: false, error: 'origin' });
      return idLogin(req, env, out);
    }
    if (url.pathname === '/raid') {
      if (req.method !== 'POST') return out(405, { ok: false, error: 'method' });
      if (!okOrigin) return out(403, { ok: false, error: 'origin' });
      if (!rlHit('raid:' + ipOf(req), 60000, 60)) return out(429, { ok: false, error: 'too_many' });
      return raid(req, env, out);
    }
    if (url.pathname === '/arena') { if (!okOrigin) return out(403, { ok: false, error: 'origin' }); if (!rlHit('arena:' + ipOf(req), 60000, 120)) return out(429, { ok: false, error: 'too_many' }); return arena(req, env, out); }
    if (url.pathname === '/clear') { if (req.method !== 'POST') return out(405, { ok: false, error: 'method' }); if (!okOrigin) return out(403, { ok: false, error: 'origin' }); if (!rlHit('clear:' + ipOf(req), 60000, 10)) return out(429, { ok: false, error: 'too_many' }); return clearLog(req, env, out); }
    if (url.pathname === '/feedback') { if (req.method !== 'POST') return out(405, { ok: false, error: 'method' }); if (!okOrigin) return out(403, { ok: false, error: 'origin' }); return feedback(req, env, out); }
    if (url.pathname === '/foe') { if (!okOrigin) return out(403, { ok: false, error: 'origin' }); return foe(req, env, out); }
    if (url.pathname === '/config') { if (req.method !== 'GET') return out(405, { ok: false, error: 'method' }); return siteConfig(env, out); }
    if (url.pathname.startsWith('/img/')) { if (req.method !== 'GET') return out(405, { ok: false, error: 'method' }); return siteImg(url.pathname.slice(5), env, out); }
    if (url.pathname === '/admin') { if (!okOrigin) return out(403, { ok: false, error: '허용되지 않은 사이트입니다.' }); return adminView(req, env, out); }
    if (req.method !== 'GET') return out(405, { ok: false, error: 'method' });
    if (url.pathname === '/' || url.pathname === '/health') {
      let auto = null; /* 마지막 자동 기록(AUTO) 실행 결과: 성공·실패 수와 오류 코드 */
      try { if (env.FIREBASE_SA) { const sa = JSON.parse(env.FIREBASE_SA), at = await saToken(sa, 'https://www.googleapis.com/auth/datastore'); const d = await (await fetch(FS + '/meta/autoRun', { headers: { Authorization: 'Bearer ' + at } })).json(); auto = d && d.fields ? dec({ mapValue: { fields: d.fields } }) : null; } } catch (e) { auto = { err: 'read' }; }
      return out(200, { ok: true, cookie: !!env.BLA_COOKIE, login: !!env.FIREBASE_SA, auto });
    }
    if (!okOrigin) return out(403, { ok: false, error: '허용되지 않은 사이트입니다.' });
    if (url.pathname === '/who' ? !rlHit('who:' + ipOf(req), 600000, 60) : !rlHit('bla:' + ipOf(req), 600000, 30)) return out(429, { ok: false, error: '요청이 너무 많습니다. 잠시 뒤 다시 시도해 주세요.' }); /* 블라블라링크 조회(/sync·/check): IP당 10분 30회 */
    if (url.pathname === '/who') return who(req, url, env, ctx, out);
    if (url.pathname === '/check') { /* 자동 기록 설정 전 확인: 서버별 닉네임·레벨 (닉네임 비공개여도 레벨만 나오면 기록 가능) */
      const id = toIntlId(url.searchParams.get('openid'));
      if (!id) return out(400, { ok: false, error: 'OPENID' });
      if (!env.BLA_COOKIE) return out(500, { ok: false, error: 'CFG' });
      const res = [];
      for (const ar of AREAS) {
        const q = { intl_open_id: id, nikke_area_id: ar };
        try {
          const oi = (await post('GetUserProfileOutpostInfo', q, env.BLA_COOKIE)).outpost_info || {}, s = Number(oi.synchro_level) || 0;
          if (!s) continue;
          let role = ''; try { const bi = (await post('GetUserProfileBasicInfo', q, env.BLA_COOKIE)).basic_info || {}; role = String(bi.nickname || bi.role_name || ''); } catch (e) { /* 닉네임 없음 */ }
          res.push({ area: ar, role, s, o: Number(oi.outpost_battle_level) || 0 });
        } catch (e) { if (/^LOGIN/.test(String(e && e.message))) return out(503, { ok: false, error: 'LOGIN' }); }
      }
      return out(200, { ok: true, res });
    }
    if (url.pathname !== '/sync') return out(404, { ok: false, error: 'not found' });

    const area = Number(url.searchParams.get('area'));
    if (!AREAS.includes(area)) return out(400, { ok: false, error: '서버(area)를 확인해 주세요.' });
    const id = toIntlId(url.searchParams.get('openid'));
    if (!id) return out(400, { ok: false, error: '프로필 링크 또는 계정 ID를 확인해 주세요.' });
    if (!env.BLA_COOKIE) return out(500, { ok: false, error: '서버에 로그인 쿠키(BLA_COOKIE)가 설정되지 않았습니다.' });

    const op = { 1: 'add', 2: 're' }[url.searchParams.get('foe')], F = op ? await foeOpen(req, env) : null, w0 = F && await foeWait(F, F.cur, op, id, area); if (w0) return foeNo(out, F.cur, w0);
    /* 받은 자료를 넘기기 직전에 한 번 쓴 것으로 셈(숨긴 계정처럼 자료가 없으면 안 셈) */
    const give = async (b, x) => { let s = b; if (F && (JSON.parse(b).nikkes || []).length >= 5) { const r = await foeTake(F, op, id, area); if (r.wait) return foeNo(out, r.cur, r.wait); s = '{"lim":' + JSON.stringify(r.lim) + ',' + b.slice(1); } return new Response(s, { headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors, 'X-Cache': x } }); };

    // 캐시: 같은 계정·서버는 5분 동안 저장된 결과 사용 (블라블라링크 호출 수 절약)
    const cache = caches.default;
    const key = new Request('https://cache.dorosync/sync/' + area + '/' + id);
    const hit = await cache.match(key);
    if (hit) return give(await hit.text(), 'HIT');

    try {
      const data = await sync(id, area, env.BLA_COOKIE);
      const body = JSON.stringify({ ok: true, ...data });
      ctx.waitUntil(cache.put(key, new Response(body, { headers: { 'Cache-Control': 'max-age=' + CACHE_SEC } })));
      return await give(body, 'MISS');
    } catch (e) {
      const m = String((e && e.message) || e);
      const st = m === 'LOGIN' ? 503 : m === 'PRIVATE' ? 403 : m === 'BUSY' ? 429 : 502;
      const msg = m === 'LOGIN' ? '중계 서버의 로그인 정보가 만료되었습니다. 운영자에게 알려 주세요.'
        : m === 'PRIVATE' ? '정보를 찾지 못했습니다. 서버 선택, 프로필 주소, 블라블라링크 공개 설정을 확인해 주세요.'
        : m === 'BUSY' ? '요청이 많습니다. 잠시 후 다시 시도해 주세요.'
        : '블라블라링크에서 정보를 받지 못했습니다. (' + m + ')';
      return out(st, { ok: false, code: m, error: msg });
    }
  }
}

/* 프로필 openid(base64 "게임ID-계정번호") 또는 공유 링크 → 계정번호(intl_open_id) */
function toIntlId(v) {
  v = String(v || '').trim();
  if (!v) return '';
  const m = v.match(/[?&]openid=([^&#\s]+)/i);
  if (m) v = m[1];
  try { v = decodeURIComponent(v); } catch (e) { /* 그대로 */ }
  if (/^\d{6,25}$/.test(v)) return v;
  try {
    const s = atob(v.replace(/-/g, '+').replace(/_/g, '/'));
    const n = s.split('-').pop();
    if (/^\d{6,25}$/.test(n)) return n;
  } catch (e) { /* 잘못된 값 */ }
  return '';
}

/* 아레나 상대 찾기 = 블라블라링크 이름 검색(한 이름에 최대 200명) → 계정마다 게임 정보 한 번(서버·지휘관 레벨·인게임 닉네임) → 레벨이 같으면 멈춤.
   이름 검색에는 레벨을 함께 넣을 수 없고, 유니온원 목록은 그 유니온 사람만 볼 수 있어서(user not in guild) 이 방법이 요청이 가장 적음(2026-12-31 확인).
   블라블라링크는 짧은 시간에 10번쯤 넘게 부르면 막으므로(212000·212001) 처음 6명만 함께, 나머지는 한 명씩 확인하고 막히면 쉬었다가 다시 함.
   게임을 연동하지 않은 계정 = 1303005, 비공개 계정 = 레벨 0 */
const WHO_N = 24, WHO_B = 29; /* 요청 1회당 하위 요청 50개 제한 안쪽(로그인·제한 확인 4 + 이름 검색 4 + 계정 확인 29까지 + 유니온 1 + 니케 정보 8) */
const findKey = (s) => String(s || '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();
/* 유니온 이름이 같은지. 이미지에서 읽은 이름은 작은 가나(ァ·ア)처럼 한두 글자가 다를 수 있어 절반 넘게 겹치면 같은 것으로 봄 */
const smallKana = (s) => findKey(s).replace(/[ァィゥェォッャュョヮㇺぁぃぅぇぉっゃゅょゎ]/g, (c) => ({ ㇺ: 'ム' }[c] || String.fromCharCode(c.charCodeAt(0) + 1)));
const sameGuild = (a, b) => { const x = [...smallKana(a)], y = [...smallKana(b)]; if (!x.length || !y.length) return false; const n = x.filter((c) => { const i = y.indexOf(c); if (i < 0) return false; y.splice(i, 1); return true; }).length; return n * 2 > Math.max(x.length, y.length + n); };
async function ugc(path, body, cookie) {
  const r = await fetch('https://api.blablalink.com/api/ugc/direct/standalonesite/User/' + path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json;charset=UTF-8', 'x-language': 'ko', 'x-channel-type': '2',
      'x-common-params': JSON.stringify({ area_id: 'global', game_id: '16', intl_game_id: '29080', language: 'ko', source: 'pc_web', env: 'prod' }),
      'Origin': 'https://www.blablalink.com', 'Referer': 'https://www.blablalink.com/', 'User-Agent': 'Mozilla/5.0 (DOROSYNC relay)', ...(cookie ? { Cookie: cookie } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json(), c = String(j && j.code); if (c === '0') return j.data || {};
  throw new Error(/^21200\d$|^1300015$/.test(c) || /too frequently/.test(String(j && j.msg)) ? 'BUSY' : c === '300001' ? 'LOGIN' : c === '1303005' ? 'UNBOUND' : c);
}
/* 계정 하나 = { a 서버, l 지휘관 레벨, n 인게임 닉네임 } · { x: 'u' } 게임 미연동 · { x: 'h' } 비공개 · { x: 'e' } 확인 못 함 */
async function whoIs(id, area, cookie, B) {
  for (let t = 0; t < 3; t++) {
    try {
      B.n++; let d; try { d = await ugc('GetUserGamePlayerInfo', { intl_openid: '29080-' + id }, cookie); } catch (e) {
        if (e.message !== '103001') throw e; /* 이 조회가 안 되는 로그인이면 서버를 정해 묻는 조회로 */
        const b = (await post('GetUserProfileBasicInfo', { intl_open_id: id, nikke_area_id: area }, cookie, 1)).basic_info || {}; B.n++; d = { area_id: b.area_id || area, player_level: b.lv, role_name: b.nickname || b.role_name };
      }
      const l = Number(d.player_level) || 0, a = Number(d.area_id) || area; return l ? { a, l, n: String(d.role_name || '') } : { x: 'h' };
    } catch (e) {
      const m = String((e && e.message) || e); if (m === 'UNBOUND' || /^1303005/.test(m)) return { x: 'u' }; if (m === 'PRIVATE') return { x: 'h' }; if (m === 'LOGIN') throw e;
      if (m !== 'BUSY' && !/^21200\d/.test(m)) return { x: 'e' }; if (t === 2 || B.n >= WHO_B) throw new Error('BUSY'); await new Promise((ok) => setTimeout(ok, 1200 + 800 * t));
    }
  }
}
async function who(req, url, env, ctx, out) {
  const g = (k) => String(url.searchParams.get(k) || ''), name = g('name').normalize('NFC').trim().slice(0, 40), lv = Math.floor(Number(g('lv'))) || 0, un = g('u').trim().slice(0, 40), from = Math.max(0, Math.min(400, Math.floor(Number(g('from'))) || 0)), area = AREAS.includes(Number(g('area'))) ? Number(g('area')) : 83, one = toIntlId(g('openid'));
  if (!one && !name) return out(400, { ok: false, code: 'NAME', error: '닉네임을 입력해 주세요.' });
  if (!one && !(lv > 0 && lv < 3000)) return out(400, { ok: false, code: 'LV', error: '지휘관 레벨을 입력해 주세요.' });
  if (!env.BLA_COOKIE) return out(500, { ok: false, code: 'CFG', error: '상대를 찾을 수 없습니다.' });
  const F = await foeOpen(req, env), w0 = F && await foeWait(F, F.cur, 'add', '', 0); if (w0) return foeNo(out, F.cur, w0); /* 추가할 수 없는 때면 블라블라링크를 부르지 않음 */
  const give = async (R, h) => { if (F && R.sync && (R.sync.nikkes || []).length >= 5) { const r = await foeTake(F, 'add', h.id, h.area); if (r.wait) return foeNo(out, r.cur, r.wait); R.lim = r.lim; } return out(200, R); };
  const cache = caches.default, C = env.BLA_COOKIE, B = { n: 0 } /* 이번 요청에서 물어본 횟수(다시 물은 것까지) */, put = (k, v, s) => ctx.waitUntil(cache.put(k, new Response(JSON.stringify(v), { headers: { 'Cache-Control': 'max-age=' + s } })));
  /* 맞는 계정의 유니온과 니케 정보까지 */
  const guild = async (id, a) => { try { const c = (await post('GetMyGuildInfo', { target_intl_open_id: id, target_nikke_area_id: a }, C, 1)).card || {}; return String(c.guild_name || ''); } catch (e) { return ''; } };
  const full = async (h) => {
    const key = new Request('https://cache.dorosync/sync/' + h.area + '/' + h.id), hit = await cache.match(key); if (hit) return { sync: await hit.json() };
    try { const d = { ok: true, ...(await sync(h.id, h.area, C)) }; put(key, d, CACHE_SEC); return { sync: d }; } catch (e) { const m = String((e && e.message) || e); if (m === 'PRIVATE') return { hid: true }; throw e; }
  };
  try {
    if (one) { const w = await whoIs(one, area, C, B), h = { id: one, area: w.a || area, name: w.n || '', lv: w.l || 0 }; if (w.x === 'u') return out(200, { ok: true, link: true, unb: 1, hit: [] }); h.union = w.x ? '' : await guild(one, h.area); return await give({ ok: true, link: true, hit: [h], ...(await full(h)) }, h); }
    const k = findKey(name), key = new Request('https://cache.dorosync/who/' + encodeURIComponent(k)); let S = null; const old = await cache.match(key); if (old) S = await old.json();
    if (!S) {
      const all = new Map(); let cur = '';
      for (let p = 0; p < 4; p++) {
        const d = await ugc('SearchUser', { user_name: name, next_page_cursor: cur, limit: 50 });
        (d.list || []).forEach((u) => { const id = String(u.intl_openid || '').split('-').pop(); if (/^\d{6,25}$/.test(id)) all.set(id, String(u.username || '')); });
        cur = (d.page_info || {}).next_page_cursor || ''; if (!cur || (d.page_info || {}).is_finish) break;
      }
      /* 이름이 같은 계정 먼저, 그다음 이름에 닉네임이 들어 있는 계정 20명(인게임 닉네임까지 같아야 함) */
      const A = [...all], ex = A.filter((x) => findKey(x[1]) === k); S = { ex: ex.length, over: ex.length >= 190, L: ex.concat(A.filter((x) => findKey(x[1]) !== k && findKey(x[1]).includes(k)).slice(0, 20)).map((x) => [x[0]]), t: Date.now() };
    }
    const T = S.L, end = Math.min(T.length, from + WHO_N), hit = [], near = [], other = []; let i = from, stop = false, busy = false, asked = 0;
    /* [번호, 정보]. 한 번 확인한 계정은 1시간 동안 다시 묻지 않음 */
    const step = async (j) => { const x = T[j]; if (!x[1]) { asked++; const w = await whoIs(x[0], area, C, B); if (w.x === 'e') { x[2] = 1; return; } x[1] = w; } const w = x[1]; if (w.x || (j >= S.ex && findKey(w.n) !== k)) return; const h = { id: x[0], area: w.a, name: w.n || name, lv: w.l }; if (w.a !== area) { if (w.l === lv) other.push(h); } else if (w.l === lv) hit.push(h); else if (w.l > lv && w.l <= lv + 3) near.push(h); };
    try {
      const f = Math.min(end, from + 6); await Promise.all(T.slice(from, f).map((x, j) => step(from + j))); i = f;
      const check = async () => { const h = hit[hit.length - 1]; if (!h || h.union !== undefined) return; for (const y of hit) if (y.union === undefined) y.union = await guild(y.id, y.area); const m = un ? hit.filter((y) => sameGuild(y.union, un)) : []; if (hit.length === 1 && (!un || !hit[0].union || m.length)) stop = true; else if (m.length === 1) { hit.splice(0, hit.length, m[0]); stop = true; } };
      await check(); while (!stop && i < end && B.n < WHO_B) { await step(i); i++; await check(); }
    } catch (e) { if (e.message !== 'BUSY') throw e; busy = true; }
    if (asked) put(key, S, 3600);
    const D = T.slice(from, i).filter((x) => x[1]), n = (c) => D.filter((x) => x[1].x === c).length, ask = stop && !un && T.length - i > 40, next = (ask || !stop) && i < T.length ? i : 0; /* ask = 흔한 이름이라 뒤에 같은 레벨이 또 있을 수 있음 → 유니온을 보여 주고 유저가 고름 */
    const R = { ok: true, total: T.length, same: S.ex, over: S.over, seen: i, unb: n('u'), hide: n('h'), miss: T.slice(from, i).filter((x) => x[2] && !x[1]).length, busy, hit, near, other, ask, next };
    /* 하나로 정해졌으면 니케 정보까지 한 번에. unb·hide·miss·hit·near 는 이번에 확인한 것만 → 화면이 더함. other = 레벨은 같지만 다른 서버인 계정 */
    if (hit.length === 1 && stop && !ask) Object.assign(R, await full(hit[0]));
    return await give(R, hit[0]);
  } catch (e) {
    const m = String((e && e.message) || e);
    return out(m === 'BUSY' ? 429 : m === 'LOGIN' ? 503 : 502, { ok: false, code: m, error: m === 'BUSY' ? '요청이 많습니다. 잠시 후 다시 시도해 주세요.' : m === 'LOGIN' ? '중계 서버의 로그인 정보가 만료되었습니다. 운영자에게 알려 주세요.' : '블라블라링크에서 정보를 받지 못했습니다. 게임 점검 중이면 점검이 끝난 뒤 다시 시도해 주세요.' });
  }
}

/* ---------- 상대 연동 제한(2026-12-31 사용자: 서버 부하를 막고 기록 등록을 늘리려고) ----------
 * arlink/<uid> = { a 마지막으로 새 상대를 추가한 때, r { 상대 표시: 마지막으로 받은 때 }, u 초기화한 횟수, z 마지막으로 초기화한 때 }. 서버만 읽고 씀
 *   상대 표시는 되돌릴 수 없게 바꾼 값(sha256) → 누가 누구를 연동했는지는 남지 않음
 * 초기화 = FOE_T0 뒤에 등록한 기록 10개마다 한 번. 남은 기록은 다음 초기화에 이어서 셈. 지웠다 다시 올린 기록은 처음 등록한 때가 남아 새로 세지 않음(arena 의 dl)
 * 로그인하지 않은 유저는 화면이 같은 규칙으로 셈(IP는 여러 사람이 함께 쓰는 일이 많아 며칠씩 막지 않음). 저장소를 못 읽거나 못 쓰면 막지 않음 */
const FOE_ADD = 3 * 86400000, FOE_RE = 86400000, FOE_N = 10, FOE_T0 = 1798728070508;
async function foeOpen(req, env) { /* 로그인한 유저가 아니면 null */
  const idt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''); if (!idt || !env.FIREBASE_SA) return null;
  try {
    const lk = await (await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FB_API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: idt }) })).json(), uid = lk.users && lk.users[0] && lk.users[0].localId; if (!uid) return null;
    const H = await saHead(env); return { uid, H, cur: await fsGet('arlink/' + uid, H) };
  } catch (e) { return null; }
}
const foeKey = async (uid, id, area) => 'f' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(uid + '|' + area + '|' + id)))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
/* 남은 시간(ms). 0이면 할 수 있음 */
async function foeWait(F, cur, op, id, area) { const f = (cur && cur.f) || {}, now = Date.now(); return Math.max(0, op === 'add' ? (f.a || 0) + FOE_ADD - now : ((f.r || {})[await foeKey(F.uid, id, area)] || 0) + FOE_RE - now); }
/* 화면에 주는 값: ago 새 상대를 추가한 지, z 초기화한 지(ms, -1 = 없음). 기기의 시계가 달라도 맞게 지난 시간으로 줌 */
const foeLim = (cur) => { const f = (cur && cur.f) || {}, now = Date.now(); return { ago: f.a ? now - f.a : -1, z: f.z ? now - f.z : -1 }; };
const foeNo = (out, cur, wait) => out(429, { ok: false, code: 'WAIT', error: '아직 연동할 수 없습니다.', wait, lim: foeLim(cur) });
const foePut = async (F, cur, fields) => (await fetch(FS_COMMIT, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, F.H), body: JSON.stringify({ writes: [{ update: { name: FS_DOC('arlink/' + F.uid), fields: fsv(fields).mapValue.fields }, updateMask: { fieldPaths: Object.keys(fields) }, currentDocument: cur ? { updateTime: cur.updateTime } : { exists: false } }] }) })).ok;
/* 한 번 쓴 것으로 적음. 그 사이 다른 창에서 썼으면 다시 읽어 확인 */
async function foeTake(F, op, id, area) {
  try {
    const k = await foeKey(F.uid, id, area); let cur = F.cur;
    for (let t = 0; t < 2; t++) {
      if (t) { cur = await fsGet('arlink/' + F.uid, F.H); const w = await foeWait(F, cur, op, id, area); if (w) return { wait: w, cur }; }
      const f = (cur && cur.f) || {}, now = Date.now(), R = f.r || {}, a = op === 'add' && !R[k] ? now : f.a || 0; /* 전에 추가했던 상대를 다시 넣는 것은 새 상대로 세지 않음 */
      const r = Object.fromEntries(Object.entries(Object.assign({}, R, { [k]: now })).sort((x, y) => y[1] - x[1]).slice(0, 60)); if (await foePut(F, cur, { a, r })) return { lim: foeLim({ f: Object.assign({}, f, { a }) }) };
    }
    return { lim: foeLim(cur) };
  } catch (e) { return { lim: foeLim(F.cur) }; }
}
/* POST /foe {} → { lim, have 초기화에 쓸 수 있는 기록 수 } · {reset:1} → 기록 10개를 쓰고 추가·재연동 제한을 모두 풂 */
async function foe(req, env, out) {
  if (req.method !== 'POST') return out(405, { ok: false, error: 'method' });
  if (!rlHit('foe:' + ipOf(req), 60000, 30)) return out(429, { ok: false, error: 'rate' });
  let b = null; try { b = await req.json(); } catch (e) { /* 상태만 */ }
  const F = await foeOpen(req, env); if (!F) return out(401, { ok: false, error: 'login' });
  for (let t = 0; t < 3; t++) {
    const cur = t ? await fsGet('arlink/' + F.uid, F.H) : F.cur, f = (cur && cur.f) || {}, d = await fsGet('arena/' + F.uid, F.H), n = d && !d.f.ban ? arRecs(d.f.j).filter((x) => (x.t || 0) >= FOE_T0).length : 0, have = Math.max(0, n - FOE_N * (f.u || 0));
    if (!b || !b.reset) return out(200, { ok: true, lim: foeLim(cur), have });
    if (have < FOE_N) return out(409, { ok: false, error: 'few', lim: foeLim(cur), have });
    const x = { a: 0, r: Object.fromEntries(Object.keys(f.r || {}).map((k) => [k, 1])), u: (f.u || 0) + 1, z: Date.now() }; if (await foePut(F, cur, x)) return out(200, { ok: true, lim: foeLim({ f: x }), have: have - FOE_N });
  }
  return out(409, { ok: false, error: 'busy' });
}

async function post(name, body, cookie, tries) {
  for (let t = 0; t < (tries || 3); t++) {
    const r = await fetch(API + name, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json;charset=UTF-8',
        'Cookie': cookie,
        'Origin': 'https://www.blablalink.com',
        'Referer': 'https://www.blablalink.com/',
        'User-Agent': 'Mozilla/5.0 (DOROSYNC relay)',
      },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const code = String(j && j.code);
    if (code === '0') return j.data || {};
    if (code === '1300015' || code === '212000' || code === '212001') { if (tries === 1) break; await new Promise((ok) => setTimeout(ok, 1500)); continue; } // 요청 과다
    if (code === '300001') throw new Error('LOGIN');            // game not login
    if (code === '1303002') throw new Error('PRIVATE');         // 비공개 또는 없는 계정
    throw new Error(code + ' ' + ((j && (j.msg || j.message)) || ''));
  }
  throw new Error('BUSY');
}

async function sync(id, area, cookie) {
  const q = { intl_open_id: id, nikke_area_id: area };
  const [basic, outpost, chars] = await Promise.all([
    post('GetUserProfileBasicInfo', q, cookie),
    post('GetUserProfileOutpostInfo', q, cookie),
    post('GetUserCharacters', q, cookie),
  ]);
  const base = {};
  (chars.characters || []).forEach((c) => { base[String(c.name_code)] = c; });
  const codes = Object.keys(base);
  if (!codes.length) throw new Error('PRIVATE');

  // 장비 상세: 40명씩 (요청 1회당 하위 요청 50개 제한 안쪽)
  const groups = [];
  for (let i = 0; i < codes.length; i += 40) groups.push(codes.slice(i, i + 40).map(Number));
  const details = [];
  for (const g of groups) {
    const d = await post('GetUserCharacterDetails', { ...q, name_codes: g }, cookie);
    (d.character_details || []).forEach((x) => details.push(x));
  }

  const slots = ['head', 'torso', 'arm', 'leg'];
  const nikkes = details.map((c) => {
    const b0 = base[String(c.name_code)] || {};
    const n = (k) => Number(c[k]) || Number(b0[k]) || 0;
    const parts = {}, eq = {};
    slots.forEach((s) => {
      parts[s] = [1, 2, 3].map((i) => Number(c[s + '_equip_option' + i + '_id']) || 0);
      eq[s] = n(s + '_equip_lv');
    });
    const cb = n('arena_harmony_cube_tid') ? 'arena_' : ''; /* 아레나 큐브, 없으면 보통 큐브 */
    return {
      code: String(c.name_code), name: '', combat: n('combat'), ac: n('arena_combat'), cube: { tid: n(cb + 'harmony_cube_tid'), lv: n(cb + 'harmony_cube_lv') }, lv: n('lv'), core: n('core'), grade: n('grade'),
      sk: [n('skill1_lv'), n('skill2_lv'), n('ulti_skill_lv')], eq,
      fav: { tid: n('favorite_item_tid'), lv: n('favorite_item_lv') }, parts,
    };
  });

  const bi = basic.basic_info || {}, oi = outpost.outpost_info || {};
  // 1군 전투력: 연동 스크립트와 같게 전투력 상위 5명 합산
  const top5 = nikkes.map((x) => x.combat).sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b, 0);
  return {
    area,
    me: { role: String(bi.nickname || bi.role_name || ''), synchro: Number(oi.synchro_level) || 0, outpost: Number(oi.outpost_battle_level) || 0, top5 },
    clear: null, // 클리어 덱(GetMainQuestClearLineup)은 로그인 본인 것만 조회 가능 → 진행도만 전달
    progress: { normal: Number(bi.progress_normal_campaign) || 0, hard: Number(bi.progress_hard_campaign) || 0 },
    src: 'relay',
    nikkes,
  };
}


/* ================= 아이디 로그인 (Firebase) =================
 * 1) usernames/{아이디} → uid (공개 문서)
 * 2) users/{uid}.email  (서비스 계정 권한으로 읽음 — 이메일은 응답에 넣지 않음)
 * 3) 이메일+비밀번호를 Firebase에 확인
 * 4) 맞으면 그 uid의 커스텀 토큰을 발급 → 사이트가 signInWithCustomToken으로 로그인
 */
const FB_PROJECT = 'dorosync-2b9f5';
const FB_API_KEY = 'AIzaSyC8UPIEelNUmd4XSDTJ4aX4BgYq5YOOSK0'; // 웹 공개용 키(비밀 아님)
const FS = 'https://firestore.googleapis.com/v1/projects/' + FB_PROJECT + '/databases/(default)/documents';
const ID_RE = /^[a-z0-9_]{3,16}$/;
const tries = new Map(); // 같은 작업 단위 안에서의 간단한 시도 제한(IP별 1분 10회)
/* 가벼운 요청 제한: 같은 IP가 짧은 시간에 너무 많이 부르면 거절(작업 단위 메모리라 완벽하진 않지만 대량 남용은 막음) */
const RL = new Map();
function rlHit(key, winMs, max) { const now = Date.now(), L = (RL.get(key) || []).filter((t) => now - t < winMs); if (L.length >= max) { RL.set(key, L); return false; } L.push(now); RL.set(key, L); if (RL.size > 20000) RL.clear(); return true; }
const ipOf = (req) => req.headers.get('CF-Connecting-IP') || '?';

async function idLogin(req, env, out) {
  if (!env.FIREBASE_SA) return out(503, { ok: false, error: 'not_ready' });
  const ip = req.headers.get('CF-Connecting-IP') || '?', now = Date.now();
  const t = (tries.get(ip) || []).filter((x) => now - x < 60000); t.push(now); tries.set(ip, t);
  if (t.length > 10 || !rlHit('login:' + ip, 3600000, 30)) return out(429, { ok: false, error: 'too_many' });
  let body; try { body = await req.json(); } catch (e) { return out(400, { ok: false, error: 'bad' }); }
  const id = String(body.id || '').toLowerCase(), pw = String(body.pw || '');
  const fail = () => out(401, { ok: false, error: 'invalid' });
  if (!ID_RE.test(id) || !pw) return fail();
  try {
    const sa = JSON.parse(env.FIREBASE_SA);
    const un = await (await fetch(FS + '/usernames/' + id)).json();
    const uid = un && un.fields && un.fields.uid && un.fields.uid.stringValue; if (!uid) return fail();
    const at = await saToken(sa, 'https://www.googleapis.com/auth/datastore');
    const ud = await (await fetch(FS + '/users/' + uid, { headers: { Authorization: 'Bearer ' + at } })).json();
    const email = ud && ud.fields && ud.fields.email && ud.fields.email.stringValue; if (!email) return fail();
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + FB_API_KEY, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pw, returnSecureToken: false }),
    });
    const j = await r.json();
    if (!r.ok) return (j.error && /TOO_MANY/.test(j.error.message || '')) ? out(429, { ok: false, error: 'too_many' }) : fail();
    if (j.localId !== uid) return fail();
    return out(200, { ok: true, token: await customToken(sa, uid) });
  } catch (e) {
    return out(500, { ok: false, error: 'server' });
  }
}

/* ---- 서비스 계정 JWT (RS256) ---- */
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uStr = (s) => b64u(new TextEncoder().encode(s));
let keyCache = null;
async function signJwt(sa, payload) {
  if (!keyCache || keyCache.id !== sa.private_key_id) {
    const pem = sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
    const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
    keyCache = { id: sa.private_key_id, key: await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']) };
  }
  const head = b64uStr(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: sa.private_key_id }));
  const data = head + '.' + b64uStr(JSON.stringify(payload));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', keyCache.key, new TextEncoder().encode(data));
  return data + '.' + b64u(sig);
}
let atCache = null;
async function saToken(sa, scope) {
  const now = Math.floor(Date.now() / 1000);
  if (atCache && atCache.exp - 60 > now) return atCache.token;
  const jwt = await signJwt(sa, { iss: sa.client_email, scope, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt });
  const j = await r.json(); if (!j.access_token) throw new Error('sa token');
  atCache = { token: j.access_token, exp: now + (j.expires_in || 3600) };
  return atCache.token;
}
function customToken(sa, uid) {
  const now = Math.floor(Date.now() / 1000);
  return signJwt(sa, { iss: sa.client_email, sub: sa.client_email, aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, uid });
}


/* ================= 매일 자동 기록 (AUTO) =================
 * users 문서: auto {on, area, openid, since, last}, autoDue "YYYY-MM-DD"(한국 날짜, 이 날짜 이하면 처리 대상), hist [{d,s,o}]
 * 한 번 실행에 최대 BATCH명. 무료 요금제의 외부 요청 한도(50) 안: 조회 2 + 1명당 2(블라블라 1 + 저장 1) */
const BATCH = 20;
const kstDay = (ms) => new Date(ms + 9 * 3600000).toISOString().slice(0, 10);
/* 오늘(한국 날짜) 칩 사용·당첨 기록: chipDay.u[게임] = { d: 쓴 싱크칩, r: 쓴 DORO칩, wd: 받은 싱크칩, wr: 받은 DORO칩 }. 관리 현황에서 봄 */
const dayUse = (f, key, sd, sr, wd, wr) => { const today = kstDay(Date.now()), c = f && f.chipDay; const day = c && c.d === today ? JSON.parse(JSON.stringify(c)) : { d: today, n: 0, r: 0, g: 0, a: 0 };
  const u = day.u = day.u || {}, o = u[key] = u[key] || {}; [['d', sd], ['r', sr], ['wd', wd], ['wr', wr]].forEach(([k, v]) => { v = Math.floor(+v || 0); if (v > 0) o[k] = (o[k] || 0) + v; }); return day; };
const fsv = (v) => {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fsv(x)])) } };
};
async function autoRecord(env) {
  if (!env.FIREBASE_SA || !env.BLA_COOKIE) return;
  const sa = JSON.parse(env.FIREBASE_SA), at = await saToken(sa, 'https://www.googleapis.com/auth/datastore');
  const H = { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' };
  const today = kstDay(Date.now()), tomorrow = kstDay(Date.now() + 86400000);
  const q = await fetch(FS + ':runQuery', { method: 'POST', headers: H, body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: 'users' }],
    where: { compositeFilter: { op: 'AND', filters: [
      { fieldFilter: { field: { fieldPath: 'autoDue' }, op: 'GREATER_THAN', value: { stringValue: '' } } },
      { fieldFilter: { field: { fieldPath: 'autoDue' }, op: 'LESS_THAN_OR_EQUAL', value: { stringValue: today } } },
    ] } },
    limit: BATCH,
  } }) });
  const rows = (await q.json()).filter((r) => r.document);
  const run = { at: Date.now(), n: rows.length, ok: 0, fail: 0, codes: {}, stop: '' };
  for (const r of rows) {
    const doc = r.document, f = doc.fields || {}, au = (f.auto && f.auto.mapValue && f.auto.mapValue.fields) || {};
    const area = Number(au.area && au.area.stringValue), id = toIntlId(au.openid && au.openid.stringValue);
    let last, entry = null, fixArea = 0;
    try {
      if (!(au.on && au.on.booleanValue) || !AREAS.includes(area)) throw new Error('CFG');
      if (!id) throw new Error('OPENID'); /* 저장된 프로필 주소가 공유 링크·계정 ID 형식이 아님 (닉네임 등) */
      const lv = async (ar) => { const oi = (await post('GetUserProfileOutpostInfo', { intl_open_id: id, nikke_area_id: ar }, env.BLA_COOKIE)).outpost_info || {}; return [Number(oi.synchro_level) || 0, Number(oi.outpost_battle_level) || 0]; };
      let s = 0, o = 0;
      try { [s, o] = await lv(area); } catch (e1) { if (!/^(114002|1302125)\s/.test(String(e1 && e1.message))) throw e1; }
      if (!s) { /* 서버를 잘못 고른 경우(기본값 한국 그대로 등): 다른 서버에서 찾으면 서버 설정도 바로잡음 */
        for (const ar of AREAS) { if (ar === area) continue; try { const [s2, o2] = await lv(ar); if (s2 > s) { s = s2; o = o2; fixArea = ar; } } catch (e2) { /* 다음 서버 */ } } /* 빈 계정(레벨 1)보다 실제로 키운 서버 우선 */
      }
      if (!s) throw new Error('NOLEVEL');
      entry = { d: today, s, o }; last = { at: Date.now(), ok: true, s, o };
    } catch (e) {
      const m = String((e && e.message) || e), code = errCode(m);
      last = { at: Date.now(), ok: false, code, err: ERR_TXT[code] || m.slice(0, 80) };
      run.fail++; run.codes[code] = (run.codes[code] || 0) + 1;
      if (code === 'E_LOGIN') { run.stop = code; break; } /* 운영자 쿠키 만료: 오늘은 중단 (autoDue 그대로 → 쿠키 갱신 후 다시 처리) */
      /* 같은 서버 오류가 연달아 나면 개인 문제가 아니라 전체 장애 → 중단하고 다음 실행에서 다시 */
      if (/^E_(HTTP|API|NET)/.test(code) && run.codes[code] >= 3 && run.ok === 0) { run.stop = code; break; }
    }
    if (entry) run.ok++;
    const af = { last: fsv(last) }; if (fixArea) af.area = { stringValue: String(fixArea) };
    const w = { update: { name: doc.name, fields: { autoDue: fsv(tomorrow), auto: { mapValue: { fields: af } } } }, updateMask: { fieldPaths: ['autoDue', 'auto.last'].concat(fixArea ? ['auto.area'] : []) } };
    if (entry) w.updateTransforms = [{ fieldPath: 'hist', appendMissingElements: { values: [fsv(entry)] } }];
    await fetch(FS.replace(/\/documents$/, '/documents:commit'), { method: 'POST', headers: H, body: JSON.stringify({ writes: [w] }) });
  }
  if (rows.length || run.stop) { /* 실행 결과를 meta/autoRun에 남김 → /health 에서 확인 */
    const fields = { at: fsv(run.at), n: fsv(run.n), ok: fsv(run.ok), fail: fsv(run.fail), stop: fsv(run.stop), codes: fsv(run.codes) };
    await fetch(FS + '/meta/autoRun', { method: 'PATCH', headers: H, body: JSON.stringify({ fields }) }).catch(() => {});
  }
}
/* 오류 코드(파악용): E_LOGIN 쿠키 만료 · E_PRIVATE 비공개/없는 계정 · E_BUSY 요청 과다 · E_HTTP_### 블라블라 응답 오류 · E_API_### 블라블라 오류 코드 · E_NET 연결 실패 · E_CFG 설정 없음 · E_OPENID 프로필 주소 형식 오류 · E_NOLEVEL 레벨 정보 없음 */
const ERR_TXT = { E_LOGIN: '중계 서버 로그인 만료', E_PRIVATE: '비공개 또는 없는 계정', E_BUSY: '요청 과다', E_CFG: 'AUTO 설정 없음', E_OPENID: '프로필 주소 형식 오류 (공유 링크를 다시 넣어 주세요)', E_NOLEVEL: '레벨 정보 없음', E_NET: '블라블라링크 연결 실패' };
function errCode(m) {
  if (m === 'LOGIN') return 'E_LOGIN'; if (m === 'PRIVATE') return 'E_PRIVATE'; if (m === 'BUSY') return 'E_BUSY'; if (m === 'CFG') return 'E_CFG'; if (m === 'OPENID') return 'E_OPENID'; if (m === 'NOLEVEL') return 'E_NOLEVEL';
  let x = m.match(/^HTTP (\d+)/); if (x) return 'E_HTTP_' + x[1];
  x = m.match(/^(\d{3,})\s/); if (x) return 'E_API_' + x[1];
  if (/fetch|network|connect/i.test(m)) return 'E_NET';
  return 'E_OTHER';
}
const dec = (v) => {
  if (!v) return null; if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return +v.integerValue; if ('doubleValue' in v) return v.doubleValue; if ('booleanValue' in v) return v.booleanValue; if ('nullValue' in v) return null; if ('timestampValue' in v) return v.timestampValue;
  if ('mapValue' in v) { const o = {}; Object.entries(v.mapValue.fields || {}).forEach(([k, x]) => { o[k] = dec(x); }); return o; }
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec); return null;
};

/* ================= 싱크칩 지급 검증 =================
 * 사이트가 칩을 얻을 때마다 기록(source·종류·개수·시각)을 모아 보냄 → 서버가 검사 후 계정의 chipsV에 더함.
 * 계정 문서의 chipsV(검증된 잔고)·chipDay(하루 사용량)는 서버만 쓸 수 있음(Firestore 규칙).
 * 검사: 로그인 토큰 확인 · 출처별 허용 종류 · 1회 요청 최대 건수 · 시각이 미래/너무 과거면 거절
 * 하루 지급 상한 없음(비회원 칩 옮기기만 상한). daily(출석 100)는 하루(한국 시간) 한 번. spend(DORO MODE 뽑기)는 잔고에서 뺌(0 아래로는 안 내려감) */
const CHIP_VAL = { b: 1, s: 5, g: 10 }, CHIP_SRC = { ssr: 'bsgr', label: 'b', cap: 'bsgr', streak: 'bsgr', guest: 'bsgr', daily: 'b', spend: 'b' };
const MAX_EV = 300, GUEST_CAP_D = 3000, GUEST_CAP_R = 5, DAILY_D = 100, GM_CAP_D = 100000, GM_CAP_R = 100; /* GM_CAP: 가챠 머신에서 하루(한국 시간 자정 기준)에 얻을 수 있는 싱크칩(환산)·DORO칩 상한 */
async function chipsClaim(req, env, out) {
  if (!env.FIREBASE_SA) return out(503, { ok: false, error: 'not_ready' });
  const idt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!idt) return out(401, { ok: false, error: 'auth' });
  const lk = await (await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FB_API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: idt }) })).json();
  const uid = lk && lk.users && lk.users[0] && lk.users[0].localId; if (!uid) return out(401, { ok: false, error: 'auth' });
  let body; try { body = await req.json(); } catch (e) { return out(400, { ok: false, error: 'bad' }); }
  const evs = Array.isArray(body.events) ? body.events.slice(0, MAX_EV) : [];
  const sa = JSON.parse(env.FIREBASE_SA), at = await saToken(sa, 'https://www.googleapis.com/auth/datastore'), H = { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' };
  for (let attempt = 0; attempt < 3; attempt++) {
    const dr = await fetch(FS + '/users/' + uid, { headers: H }); if (dr.status === 404) return out(404, { ok: false, error: 'nouser' });
    const doc = await dr.json(), f = doc.fields || {}, today = kstDay(Date.now());
    let cv = dec(f.chipsV) || null; const old = dec(f.chips) || {};
    if (!cv) cv = { d: Math.max(0, Math.floor(+old.d || 0)), r: Math.max(0, Math.floor(+old.r || 0)) }; /* 처음 1회: 검증 전에 모아 둔 계정 잔고는 그대로 옮김 */
    let day = dec(f.chipDay) || {}; if (day.d !== today) day = { d: today, n: 0, r: 0, g: 0, a: 0 };
    let okD = 0, okR = 0, rej = 0; const now = Date.now(); let idleT = +dec(f.idleT) || 0, idleSet = false;
    for (const e of evs) {
      const k = String(e && e.k || ''), n = Math.floor(+(e && e.n) || 0), src = String(e && e.src || ''), t = +(e && e.t) || 0;
      if (src === 'idle') { /* 싱크칩 상자: 1분에 1개, 최대 10,000. 보낸 수량은 믿지 않고 마지막 수령 시각으로 계산(첫 수령만 최대 1,000까지 인정) */
        if (idleSet) { rej++; continue; } const m = idleT ? Math.min(10000, Math.floor((now - idleT) / 60000)) : Math.max(0, Math.min(1000, n)); if (idleT && m < 1) { rej++; continue; } okD += m; day.i = (day.i || 0) + m; idleT = now; idleSet = true; continue; }
      const allow = CHIP_SRC[src] || ''; if (!allow.includes(k) || n < 1 || n > 500 || t > now + 120000 || t < now - 3 * 86400000) { rej++; continue; }
      if (src === 'spend') { const m = Math.min(n, cv.d + okD); okD -= m; day.s = (day.s || 0) + m; continue; } /* 뽑기에 쓴 칩 */
      if (src === 'daily') { if (day.a) { rej++; continue; } day.a = 1; okD += DAILY_D; continue; } /* 출석: 하루 한 번 100 */
      if (k === 'r') { const m = src === 'guest' ? Math.max(0, Math.min(n, GUEST_CAP_R - (day.gr || 0))) : Math.max(0, Math.min(n, GM_CAP_R - (day.r || 0))); if (src === 'guest') day.gr = (day.gr || 0) + m; else day.r += m; okR += m; if (m < n) rej++; continue; }
      const v = CHIP_VAL[k] * n, m = src === 'guest' ? Math.min(v, Math.max(0, GUEST_CAP_D - (day.g || 0))) : Math.min(v, Math.max(0, GM_CAP_D - (day.n || 0)));
      if (src === 'guest') day.g = (day.g || 0) + m; else day.n += m; okD += m; if (m < v) rej++;
    }
    const nv = { d: Math.max(0, cv.d + okD), r: cv.r + okR };
    const w = { update: { name: doc.name, fields: Object.assign({ chipsV: fsv(nv), chipDay: fsv(day) }, idleSet ? { idleT: fsv(idleT) } : {}) }, updateMask: { fieldPaths: ['chipsV', 'chipDay'].concat(idleSet ? ['idleT'] : []) }, currentDocument: { updateTime: doc.updateTime } };
    const cr = await fetch(FS.replace(/\/documents$/, '/documents:commit'), { method: 'POST', headers: H, body: JSON.stringify({ writes: [w] }) });
    if (cr.ok) return out(200, { ok: true, chips: nv, added: { d: okD, r: okR }, rejected: rej, day: { used: day.n, spent: day.s || 0, r: day.r, att: !!day.a } });
    if (cr.status !== 400 && cr.status !== 409) return out(502, { ok: false, error: 'write' }); /* 400/409: 그 사이 문서가 바뀜 → 다시 */
  }
  return out(409, { ok: false, error: 'busy' });
}

/* ================= 포커레이드 =================
 * 카드는 서버가 뽑음: 덱 순서·손패는 서버 문서(raid_시즌/계정)에만 있고, 사이트는 고른 카드 코드만 보냄.
 * 덱 = 블라블라링크에서 서버가 직접 읽은 보유 SSR(명함 1 + 돌파 + 코강) + 계정 문서 dex(웹에서 얻은 카드), 니케당 최대 11장.
 * 점수 = 칩 합계 × 배수 합계 × 버스트 보정(우월코드 칩 +2, 3버스트 우월코드 +5). 돌파·코강 장당 칩 +1. 버리기는 기본 1회 + 전체 풀코강 대비 카드 25%마다 1회(최대 4), 필터는 한 판에 한 번·조건 1개·장당 500. 하루(한국 시간) 3회, 시작하는 순간 1회 차감. 진행 중인 판은 다시 들어와도 그대로 이어짐.
 * RAID_OPEN이 false면 관리자만 사용할 수 있음(미공개). */
const RAID_OPEN = true, RAID_TRIES = 3;
/* 코드를 바로잡은 신규 니케: 옛 코드로 쌓인 카드를 새 코드로 합침(다음 저장 때 옛 칸은 사라짐) */
const DEX_ALIAS = { 9001: '5188' };
const dexFix = (d) => { const o = Object.assign({}, d || {}); Object.keys(DEX_ALIAS).forEach((a) => { if (o[a] != null) { const k = DEX_ALIAS[a]; o[k] = Math.min(11, (+o[k] || 0) + (+o[a] || 0)); delete o[a]; } }); return o; };
const RAID_NK0 = {"1007":["엘리시온","풍","SMG",3,3],"1010":["미실리스","철","RL",3,6],"1012":["테트라","작","SR",1,5],"1019":["미실리스","풍","AR",3,5],"1020":["미실리스","철","RL",1,2],"1021":["테트라","전","AR",1,8],"1022":["테트라","수","SG",2,5],"3004":["테트라","작","RL",1,3],"5001":["미실리스","철","SR",3,6],"5002":["테트라","철","SG",3,7],"5003":["테트라","전","SR",1,5],"5004":["테트라","작","SR",3,7],"5005":["엘리시온","작","MG",1,1],"5006":["미실리스","작","RL",2,1],"5007":["엘리시온","수","AR",3,8],"5008":["테트라","풍","AR",2,6],"5009":["테트라","풍","SG",3,5],"5010":["테트라","철","SR",1,4],"5011":["미실리스","철","SMG",1,7],"5012":["필그림","철","AR",3,7],"5013":["필그림","전","SG",3,7],"5014":["미실리스","철","AR",3,5],"5015":["엘리시온","작","SMG",2,1],"5016":["엘리시온","수","SG",2,4],"5017":["엘리시온","작","SMG",1,7],"5018":["엘리시온","수","AR",3,1],"5019":["엘리시온","철","SMG",3,4],"5020":["엘리시온","풍","MG",2,4],"5021":["미실리스","철","RL",2,6],"5022":["엘리시온","수","RL",3,2],"5023":["엘리시온","작","SR",2,1],"5024":["미실리스","작","SG",3,7],"5025":["미실리스","작","SMG",3,2],"5026":["테트라","수","SG",1,1],"5027":["미실리스","풍","SG",1,3],"5028":["테트라","수","SR",1,3],"5029":["테트라","작","SR",3,4],"5030":["미실리스","풍","SR",2,3],"5031":["엘리시온","전","MG",3,4],"5032":["엘리시온","전","SG",3,3],"5033":["테트라","수","SMG",1,2],"5034":["테트라","철","AR",2,3],"5035":["테트라","작","RL",1,2],"5036":["테트라","풍","SR",2,5],"5037":["테트라","철","SMG",2,4],"5038":["미실리스","풍","SMG",3,3],"5039":["테트라","수","AR",2,3],"5040":["필그림","철","RL",1,5],"5041":["필그림","전","AR",3,5],"5042":["필그림","전","SR",3,1],"5043":["필그림","풍","RL",2,3],"5044":["필그림","작","MG",3,5],"5045":["테트라","전","MG",1,6],"5046":["테트라","풍","AR",2,3],"5048":["엘리시온","철","SG",2,5],"5049":["테트라","전","SR",1,7],"5050":["테트라","작","SR",1,3],"5051":["테트라","작","MG",1,2],"5053":["미실리스","작","MG",3,1],"5054":["테트라","전","RL",2,4],"5055":["미실리스","풍","SG",2,5],"5056":["필그림","작","SR",2,2],"5059":["미실리스","전","AR",2,2],"5061":["필그림","수","AR",1,5],"5064":["테트라","수","SR",1,4],"5065":["필그림","철","MG",2,9],"5066":["엘리시온","수","SR",3,7],"5068":["테트라","작","SMG",2,2],"5069":["테트라","수","SMG",1,1],"5070":["테트라","수","MG",2,3],"5071":["엘리시온","수","MG",3,2],"5074":["테트라","전","RL",1,5],"5075":["테트라","풍","SMG",1,6],"5077":["미실리스","전","SR",3,6],"5078":["미실리스","전","SMG",2,3],"5079":["엘리시온","전","SMG",2,4],"5081":["미실리스","수","AR",1,7],"5082":["엘리시온","풍","RL",3,2],"5085":["미실리스","풍","RL",2,3],"5087":["테트라","전","AR",1,2],"5088":["엘리시온","전","SG",1,7],"5089":["어브노멀","수","SMG",2,2],"5090":["어브노멀","작","RL",3,3],"5092":["테트라","수","SG",2,5],"5094":["어브노멀","작","AR",3,4],"5095":["어브노멀","작","RL",3,4],"5097":["테트라","전","SG",3,7],"5098":["엘리시온","철","AR",2,6],"5099":["미실리스","전","SG",2,6],"5100":["미실리스","철","RL",1,6],"5101":["필그림","철","SR","A",7],"5102":["필그림","철","AR",3,4],"5103":["테트라","수","MG",3,7],"5104":["테트라","철","SMG",1,5],"5105":["필그림","풍","RL",3,8],"5106":["엘리시온","전","SG",3,5],"5107":["미실리스","전","MG",2,4],"5108":["어브노멀","수","MG",2,5],"5109":["어브노멀","수","RL",3,4],"5110":["엘리시온","작","SR",1,6],"5111":["테트라","작","RL",2,3],"5112":["미실리스","작","SR",3,3],"5113":["테트라","철","SG",3,6],"5114":["테트라","수","SMG",1,5],"5115":["테트라","전","SMG",2,5],"5116":["테트라","풍","AR",2,6],"5117":["테트라","풍","AR",3,5],"5118":["어브노멀","작","AR",3,5],"5119":["어브노멀","작","MG",3,6],"5120":["어브노멀","전","SR",2,6],"5121":["미실리스","수","SMG",3,6],"5122":["엘리시온","수","AR",3,6],"5123":["필그림","철","SR",1,3],"5124":["필그림","전","RL",3,8],"5125":["필그림","작","AR",2,7],"5126":["미실리스","전","MG",2,8],"5127":["엘리시온","전","RL",3,7],"5128":["엘리시온","수","AR",3,6],"5129":["엘리시온","작","MG",3,9],"5130":["엘리시온","수","MG",2,8],"5131":["엘리시온","수","RL",2,7],"5132":["어브노멀","풍","AR",3,6],"5133":["어브노멀","풍","MG",3,7],"5134":["미실리스","전","RL",2,5],"5135":["테트라","수","SR",3,6],"5136":["테트라","수","RL",2,5],"5137":["필그림","풍","SMG",1,8],"5138":["미실리스","작","MG",3,8],"5139":["미실리스","풍","AR",2,2],"5140":["엘리시온","전","RL",2,7],"5141":["엘리시온","전","SMG",3,4],"5142":["어브노멀","철","AR",3,6],"5143":["어브노멀","철","RL",3,7],"5144":["엘리시온","풍","RL",1,3],"5145":["필그림","수","SG",3,8],"5146":["미실리스","수","MG",3,7],"5147":["엘리시온","작","MG",1,6],"5148":["엘리시온","작","RL",3,5],"5149":["엘리시온","작","SR",2,6],"5150":["테트라","철","SR",3,7],"5151":["테트라","철","SR",2,7],"5152":["어브노멀","전","RL",3,7],"5153":["어브노멀","전","AR",3,5],"5154":["엘리시온","수","MG",2,5],"5155":["필그림","풍","SMG",2,8],"5156":["필그림","풍","SR",3,8],"5157":["필그림","철","SMG",2,5],"5158":["엘리시온","수","SG",1,6],"5159":["엘리시온","작","RL",3,8],"5160":["엘리시온","작","SG",2,7],"5161":["필그림","수","SR",3,9],"5162":["엘리시온","철","AR",1,5],"5163":["테트라","풍","SR",2,7],"5164":["어브노멀","철","SMG",3,6],"5165":["어브노멀","철","SR",2,6],"5166":["엘리시온","풍","SMG",3,5],"5167":["엘리시온","작","SG",2,7],"5168":["미실리스","수","SR",2,3],"5169":["테트라","전","RL",1,9],"5170":["미실리스","전","RL",3,8],"5171":["엘리시온","전","MG",1,4],"5172":["테트라","철","RL",2,8],"5173":["테트라","수","SR",2,8],"5174":["테트라","풍","AR",3,6],"5175":["필그림","철","MG",3,9],"5176":["엘리시온","철","AR",3,6],"5177":["미실리스","풍","RL",3,7],"5178":["미실리스","풍","SR",2,6],"5179":["어브노멀","작","SG",3,6],"5180":["어브노멀","작","MG",3,7],"5181":["미실리스","풍","SG",3,7],"5182":["미실리스","수","SR",3,6],"5183":["미실리스","수","SR",3,6],"5184":["테트라","수","RL",2,6],"5185":["필그림","작","MG",3,9],"5186":["필그림","작","AR",3,9],"5187":["필그림","작","RL",2,6]}; /* 코드: [기업, 우월코드, 총기, 버스트, 티어 점수] (js/app.js 기본 솔레 티어에서 생성) */
const TABS_OUT = (() => { const o = []; [['S', 5], ['SS', 2], ['SSS', 1], ['r', 1], ['g20', 1], ['g10', 1], ['g3', 4], ['g1', 10]].forEach((x) => { for (let i = 0; i < x[1]; i++) o.push(x[0]); }); while (o.length < 100) o.push(''); return o; })(); /* 한 상자 100장: SSS 1 · SS 2 · S 5 · DORO칩 1 · 골드칩 20·10·3×4·1×10 */
const tabsRng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const tabsOrder = (seed) => { const r = tabsRng(seed), a = TABS_OUT.map((_, i) => i); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
let RAID_NK = RAID_NK0, RAID_TVK = '', RAID_TBD = new Set(); /* RAID_TBD: 정보(기업·코드·총기·버스트)가 '미정'인 신규 니케 — 카드팩엔 나오지만 포커레이드에는 안 나옴 */
const isTbd = (k) => RAID_TBD.has(String(k)); /* 실제로 쓰는 표: 관리 탭의 절대 티어표(meta/site의 tv: 코드→등급 1~9)가 있으면 등급만 덮어씀 */
const RAID_SETS0 = [['5130', '5131'], ['5172', '5173'], ['5008', '5009'], ['5140', '5013'], ['5180', '5179']]; let RAID_SETS = RAID_SETS0; /* 세트 니케(숨은 규칙: 둘 다 편성하면 각각 칩 +2). 관리 탭에서 저장한 목록(sets)이 있으면 그것을 씀 */
const R_CRIT = { base: 0.15, rng: 0.5, rl: 0.25, dmg: 0.5 }, R_CORE = [0, 0.1, 0.25, 0.5]; /* 크리티컬: 기본 15% · 추천 총기 +50% · RL +25%, 대미지 +50%. 코어 판정(꽝·1존·2존·3존): 대미지 +0·10·25·50%. 둘은 더함 */
const R_CYC = ['작', '풍', '철', '전', '수'], R_RNG = { NEAR: ['SG', 'SMG'], MID: ['AR', 'MG'], FAR: ['SR'], MGSR: ['MG', 'SR'] };
const rSup = (e) => R_CYC[(R_CYC.indexOf(e) + 4) % 5];
const rBrk = (cnt) => Math.min(10, Math.max(0, cnt - 1)); /* 돌파·코강 한 장당 +1(풀코강 11장 = +10) */
function rHand(vals) {
  const n = vals.length; if (!n) return 0; const m = {}; vals.forEach((v) => { m[v] = (m[v] || 0) + 1; });
  const c = Object.values(m).sort((a, b) => b - a), a = c[0], b = c[1] || 0;
  if (a === 5) return 11; if (a === 4) return 8; if (a === 3 && b === 2) return 6; if (a === 3) return 4; if (a === 2 && b === 2) return 3; if (a === 2) return 2; return n === 5 ? 3 : 1; /* 배수: 하이카드 1 · 페어 2 · 투페어 3 · 스트레이트(전부 다름) 3 · 트리플 4 · 풀하우스 6 · 포카드 8 · 플러시(전부 같음) 11 */
}
function rEval(codes, cnt, boss) { /* 니케별 칩과 크리티컬 확률, 배수, 버스트 보정. score = 크리·코어 없는 기본 점수 */
  const sp = rSup(boss.e), bs = new Set(), D = codes.map((k) => RAID_NK[k]), inSet = {};
  RAID_SETS.forEach((p) => { if (codes.includes(p[0]) && codes.includes(p[1])) { inSet[p[0]] = 1; inSet[p[1]] = 1; } });
  const ch = D.map((x, i) => { bs.add(x[3]); return x[4] + rBrk(cnt[codes[i]] || 1) + (x[1] === sp ? (x[3] === 3 || x[3] === 'A' ? 5 : 2) : 0) + (inSet[codes[i]] ? 2 : 0); }); /* 우월코드 +2, 3버스트 우월코드 +5, 세트 +2 */
  const pc = D.map((x) => Math.min(1, R_CRIT.base + (R_RNG[boss.r].includes(x[2]) ? R_CRIT.rng : x[2] === 'RL' ? R_CRIT.rl : 0)));
  const chips = ch.reduce((a, v) => a + v, 0), mult = rHand(D.map((x) => x[0])) + rHand(D.map((x) => x[1]));
  const n123 = [1, 2, 3].filter((b) => bs.has(b)).length, f = n123 === 3 || (bs.has('A') && n123 >= 2) ? 1 : 0.8;
  return { ch, pc, chips, mult, f, score: Math.round(chips * mult * f) };
}
/* 랭킹의 AI 기록: 순위표가 비어 보이지 않게, 시즌마다 정해진 가상 참가자(12~20명)가 시간이 지나며 하나씩 들어오고 조금씩 기록을 올림. DB에 쓰지 않고 시즌 ID로 매번 똑같이 만들어 냄.
 * 점수는 낮은 쪽부터 실제 참가자 상위 10% 경계 바로 아래까지 넓게 퍼짐(참가자가 4명 미만이면 1,200 기준). 관리자에게만 AI 표시가 감 */
const BOT_A = ['도로', '라피', '네온', '아니스', '방주', '전초', '셔플', '럭키', '밤샘', '코어', '버스트', '홍련', '모더', '엘리', '미실', '테트라', '필그림', '라플', '앨리스', '루주', '헬름', '슈가', '프리바', '율하', '디젤', '메이든', '노아', '사쿠라', '블랑', '누아르', 'Rapi', 'Neon', 'doro', 'Ark', 'Nikke'], BOT_B = ['', '', '짱', '단', '러', '킹', '님', '77', '99', '0', '7', '123', '_kr', '02', '츄', '쓰', 'x', '11'];
function raidBots(sid, sn, now, real, final) {
  let h = 2166136261; for (const ch of String(sid)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const r0 = tabsRng(h), K = 12 + Math.floor(r0() * 9), st = +sn.start || 0, len = Math.max(1, (+sn.end || now) - st), prog = final || !st ? 1 : (now - st) / len, codes = Object.keys(RAID_NK).filter((k) => !isTbd(k)), sTop = codes.filter((k) => RAID_NK[k][4] >= 7), out = [];
  const ref = real.length >= 4 ? real[Math.floor(real.length * 0.1)].sc : 1200, boss = { e: R_CYC.includes(sn.e) ? sn.e : '작', r: R_RNG[sn.r] ? sn.r : 'MID' };
  for (let i = 0; i < K && codes.length >= 5; i++) {
    const pre = i < 5, rb = tabsRng(h ^ Math.imul(i + 1, 2654435761)), join = pre ? 0 : 0.02 + rb() * 0.85, /* 앞의 다섯은 시즌 시작부터 있는 기록(700~1,200) */ lvl = 0.12 + 0.88 * rb(), s1 = join + (1 - join) * (0.2 + 0.3 * rb()), s2 = s1 + (1 - s1) * (0.3 + 0.4 * rb()), nick = BOT_A[Math.floor(rb() * BOT_A.length)] + BOT_B[Math.floor(rb() * BOT_B.length)];
    if (!pre && prog < join) continue; const stage = pre || prog >= s2 ? 2 : prog >= s1 ? 1 : 0, target = pre ? 700 + 500 * (i + rb()) / 5 : ref * lvl * [0.6, 0.82, 1][stage], rc = tabsRng(h ^ Math.imul(i + 1, 40503) ^ (stage + 1) * 977); let best = null;
    for (let q = 0; q < 160; q++) { const cs = []; while (cs.length < 5) { const k = codes[Math.floor(rc() * codes.length)]; if (!cs.includes(k)) cs.push(k); } const cnt = {}; cs.forEach((k) => { cnt[k] = 1 + Math.floor(Math.pow(rc(), 2.2 - 1.6 * lvl) * 11); });
      const R = rEval(cs, cnt, boss), sc = Math.round(R.score * (1 + rc() * 0.9)), d = Math.abs(sc - target); if (sc > 0 && (pre ? sc >= 700 && sc <= 1200 : sc < ref * 0.97) && (!best || d < best.d)) best = { d, sc, cs, cnt, R }; }
    if (!best) continue;
    out.push({ uid: 'ai:' + i, ai: 1, nick, sc: best.sc, at: st + (pre ? i * 60000 : Math.round([join, s1, s2][stage] * len)), deck: best.cs.map((k) => k + ':' + best.cnt[k]).join(','), chips: best.R.chips, mult: best.R.mult, f: best.R.f, pf: sTop.length ? sTop[Math.floor(rb() * sTop.length)] : best.cs[0], fr: 0 }); /* 프로필 사진: S급 이상 니케 가운데 */
  }
  return out;
}
const rShuffle = (a) => { const r = new Uint32Array(a.length); crypto.getRandomValues(r); for (let i = a.length - 1; i > 0; i--) { const j = r[i] % (i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const rList = (s) => (s ? String(s).split(',').filter(Boolean) : []);
let RANK_MEM = null; /* 순위 자료 기억(45초) */
/* 순위 자료 공용 캐시: 워커 인스턴스마다 따로 기억하면 자주 빗나가 DB를 다시 읽으므로, Cloudflare 캐시에 함께 둠.
   시즌 중 60초 · 시즌이 끝난 뒤(최종 랭킹은 안 바뀜) 10분 · 시즌 없음 5분. 새 최고 기록·프로필 변경 때는 지움 */
const RANK_KEY = () => new Request('https://cache.dorosync/rank/v1');
const rankTtl = (m, now) => (!m.sn ? 300000 : now >= m.sn.end ? 600000 : 60000);
const rankDrop = async () => { RANK_MEM = null; try { await caches.default.delete(RANK_KEY()); } catch (e) { /* 캐시 없음 */ } };
const rankKeep = async (m) => { RANK_MEM = m; try { await caches.default.put(RANK_KEY(), new Response(JSON.stringify(m), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=600' } })); } catch (e) { /* 캐시 없음 */ } };
const rankLoad = async (now) => { if (RANK_MEM && now - RANK_MEM.t < 45000) return RANK_MEM; try { const r = await caches.default.match(RANK_KEY()); if (r) { const m = await r.json(); if (m && m.t && now - m.t < rankTtl(m, now)) { RANK_MEM = Object.assign({}, m, { t: now - Math.max(0, 45000 - (rankTtl(m, now) - (now - m.t))) }); return m; } } } catch (e) { /* 캐시 없음 */ } return null; };
async function raid(req, env, out) {
  if (!env.FIREBASE_SA) return out(503, { ok: false, error: 'not_ready' });
  let B; try { B = await req.json(); } catch (e) { return out(400, { ok: false, error: 'bad' }); }
  const a = String(B.a || 'state');
  const idt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  let uid = ''; /* 순위표(rank)만은 로그인하지 않아도 볼 수 있음. 그 밖의 모든 동작은 로그인 필요 */
  if (idt) { const lk = await (await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FB_API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: idt }) })).json();
    uid = (lk && lk.users && lk.users[0] && lk.users[0].localId) || ''; }
  /* 비로그인 참가: 연동한 게임 계정(프로필 주소)이 곧 참가자. 같은 게임 계정은 어느 기기에서 해도 한 사람(하루 횟수·기록 공유).
     포커레이드 진행과 순위표만 가능하고, 싱크칩을 쓰는 추천·필터와 카드팩 등 다른 동작은 로그인 필요 */
  let guest = false, gKey = ''; if (!idt) { const gid = toIntlId(B.openid), ga = Number(B.area); if (gid && /^[0-9A-Za-z]{6,40}$/.test(gid) && AREAS.includes(ga)) { uid = 'g' + ga + '_' + gid; guest = true; gKey = ga + '_' + gid; } }
  if (!uid && (idt || a !== 'rank')) return out(401, { ok: false, error: 'auth' });
  if (!guest && uid) { const gid = toIntlId(B.openid), ga = Number(B.area); if (gid && AREAS.includes(ga)) gKey = ga + '_' + gid; } /* 로그인한 사람도 연동한 게임 계정의 기록(비로그인으로 낸 기록 포함)을 자기 것으로 봄: 내 순위 · 테두리 보상 */
  if (guest && !['rank', 'state', 'start', 'giveup', 'lock', 'discard', 'play', 'hint'].includes(a)) return out(401, { ok: false, error: 'login' });
  const admin = !!uid && ADMIN_UIDS.includes(uid); if (!RAID_OPEN && !admin) return out(403, { ok: false, error: 'closed' });
  let SITE = null; /* 관리 탭 설정: 절대 티어표의 등급(tv), 신규 니케 카드(nk), 부스터팩(packs) */
  try { SITE = await siteTv(env); RAID_SETS = SITE && SITE.sets ? SITE.sets : RAID_SETS0; const tv = SITE && SITE.tv, key = JSON.stringify([tv || {}, (SITE && SITE.nk) || []]); if (key !== RAID_TVK) { const nk = {};
      const tbd = new Set(); ((SITE && SITE.nk) || []).forEach((x) => { const k = String(x.code); if (/^\d{3,6}$/.test(k) && !RAID_NK0[k]) { nk[k] = [x.corp || '', x.el || '', x.wp || '', x.bu === 'A' || x.bu === '?' ? x.bu : +x.bu || 3, 9]; if ([x.corp, x.el, x.wp, x.bu].includes('?')) tbd.add(k); } }); RAID_TBD = tbd; /* 신규 니케: 등급은 티어표에 없으면 SSS(★) */
      Object.keys(RAID_NK0).forEach((k) => { nk[k] = RAID_NK0[k].slice(); }); Object.keys(nk).forEach((k) => { const v = tv && +tv[k]; if (v >= 1 && v <= 9) nk[k][4] = Math.floor(v); }); RAID_NK = nk; RAID_TVK = key; } } catch (e) { /* 설정을 못 읽으면 직전 표 그대로 */ }
  const sa = JSON.parse(env.FIREBASE_SA), at = await saToken(sa, 'https://www.googleapis.com/auth/datastore'), H = { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' };
  const getDoc = async (path) => { const r = await fetch(FS + '/' + path, { headers: H }); if (r.status === 404) return null; const d = await r.json(); const o = {}; Object.entries(d.fields || {}).forEach(([k, v]) => { o[k] = dec(v); }); return { name: d.name, updateTime: d.updateTime, f: o }; };
  const commit = async (writes) => (await fetch(FS.replace(/\/documents$/, '/documents:commit'), { method: 'POST', headers: H, body: JSON.stringify({ writes }) })).ok;
  const docName = (path) => 'projects/' + FB_PROJECT + '/databases/(default)/documents/' + path;
  const now = Date.now(), today = kstDay(now);
  /* 순위: 점수 높은 순, 같은 점수는 먼저 낸 순 */
  const rankOf = async (colId) => { const q = await (await fetch(FS + ':runQuery', { method: 'POST', headers: H, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: colId }], where: { fieldFilter: { field: { fieldPath: 'sc' }, op: 'GREATER_THAN', value: { integerValue: '0' } } }, orderBy: [{ field: { fieldPath: 'sc' }, direction: 'DESCENDING' }], limit: 1000 } }) })).json();
    const rows = (Array.isArray(q) ? q : []).filter((x) => x.document).map((x) => { const f = {}; Object.entries(x.document.fields || {}).forEach(([k, v]) => { f[k] = dec(v); }); return { uid: x.document.name.split('/').pop(), k: f.oid ? (f.area || 0) + '_' + f.oid : '', nick: f.nick || '', sc: f.sc || 0, at: f.at || 0, deck: f.bd || '', chips: f.bc || 0, mult: f.bm || 0, f: f.bf || 1, pf: f.pf || '', fr: f.fr || 0, pn: f.pn ? 1 : 0 }; });
    rows.sort((x, y) => y.sc - x.sc || x.at - y.at);
    const seen = {}, one = []; rows.forEach((x) => { const k = x.k || x.uid; if (seen[k]) { seen[k].al.push(x.uid); return; } x.al = []; seen[k] = x; one.push(x); }); return one; }; /* 같은 게임 계정(로그인 + 비로그인으로 각각 도전)은 가장 높은 기록 한 줄만 */
  const isMe = (x) => !!uid && (x.uid === uid || (x.al || []).includes(uid) || (!!gKey && x.k === gKey));
  const rankAll = async (colId, snx, final) => { const real = await rankOf(colId); let bots = []; try { bots = raidBots(String(colId).replace(/^raid_/, ''), snx || {}, now, real, final); } catch (e) { bots = []; } return real.concat(bots).sort((x, y) => y.sc - x.sc || x.at - y.at); }; /* 실제 기록 + AI 기록 */
  const tierOf = (i, N) => (i < 0 ? 0 : i < Math.max(3, Math.ceil(N * 0.03)) ? 1 : i < Math.max(10, Math.ceil(N * 0.1)) ? 2 : i < Math.max(30, Math.ceil(N * 0.3)) ? 3 : 0); /* 테두리: 3%·3위 / 10%·10위 / 30%·30위 */
  if (a === 'set') { /* 관리자: 시즌 열기·닫기 { e, r, days } / { off: true } */
    if (!admin) return out(403, { ok: false, error: 'admin' });
    const e = R_CYC.includes(B.e) ? B.e : R_CYC[now % 5], r = R_RNG[B.r] ? B.r : ['NEAR', 'MID', 'FAR'][now % 3], days = Math.max(1, Math.min(31, Math.floor(+B.days || 5)));
    const sn = B.off ? { on: false } : { id: String(B.id || today.slice(0, 7) + '-' + String(now).slice(-5)).replace(/[^0-9a-zA-Z-]/g, '').slice(0, 20), e, r, start: now, end: now + days * 86400000, on: true };
    const old = await getDoc('meta/raid'); /* 직전 시즌을 기억해 두었다가 끝난 뒤 테두리를 줌 */
    const prev = old && old.f.id && old.f.on ? { id: old.f.id, end: Math.min(old.f.end || now, now) } : (old && old.f.prev) || null; if (prev) sn.prev = prev;
    const ok = await commit([{ update: { name: docName('meta/raid'), fields: fsv(sn).mapValue.fields } }]);
    return out(ok ? 200 : 502, { ok, season: sn });
  }
  if (a === 'pack') { /* 카드팩: 서버가 뽑아 계정에 기록. 1팩 5장 · 박스 30팩 · 일반/기업 100싱크칩(일반 박스 2,700) · 필그림 1 DORO칩 · 풀코강 초과분은 골드칩(싱크칩 10) */
    const kind = String(B.kind || 'std'), pil = kind === 'pil', co = kind.startsWith('co:') ? kind.slice(3) : '';
    const bo = kind.startsWith('bo:') ? ((SITE && SITE.packs) || []).find((x) => x && 'bo:' + x.id === kind) : null, boCode = bo ? String(bo.code || '') : ''; /* 픽업 부스터팩: 픽업 카드 1장 확정 + 일반팩 4장. 1팩 100 · 하프박스(20팩) 1,500 */
    if (kind.startsWith('bo:') && (!bo || !RAID_NK[boCode])) return out(400, { ok: false, error: 'bad' });
    const n = bo ? (+B.n === 20 ? 20 : 1) : +B.n === 30 ? 30 : 1;
    if (!bo && !pil && kind !== 'std' && !['엘리시온', '미실리스', '테트라', '어브노멀'].includes(co)) return out(400, { ok: false, error: 'bad' });
    const price = bo ? (n === 20 ? 1500 : 75) : pil ? n : kind === 'std' && n === 30 ? 2700 : 100 * n, TW = { 9: 2, 8: 5, 7: 10, 6: 16, 5: 20, 4: 18, 3: 14, 2: 9, 1: 6 }, by = {};
    Object.keys(RAID_NK).forEach((k) => { const x = RAID_NK[k]; if (pil ? x[0] !== '필그림' : co ? x[0] !== co : x[0] === '필그림') return; const tv = Math.max(1, Math.min(9, +x[4] || 1)); (by[tv] = by[tv] || []).push(k); });
    const tvs = Object.keys(by), tot = tvs.reduce((s2, t) => s2 + TW[t], 0); if (!tvs.length) return out(400, { ok: false, error: 'bad' });
    const one = () => { let u = Math.random() * tot; for (const t of tvs) { u -= TW[t]; if (u <= 0) return by[t][Math.floor(Math.random() * by[t].length)]; } return by[tvs[0]][0]; };
    for (let attempt = 0; attempt < 3; attempt++) {
      const ud = await getDoc('users/' + uid); if (!ud) return out(404, { ok: false, error: 'nouser' });
      const cv = ud.f.chipsV || { d: 0, r: 0 }; if ((pil ? cv.r || 0 : cv.d || 0) < price) return out(409, { ok: false, error: 'chips' });
      const dex = dexFix(ud.f.dex), LK = ud.f.dexL || {}, packs = []; let gold = 0;
      const puP = bo ? (+bo.rate === 1 ? 0.01 : 0.02) : 0, draw = []; for (let q = 0; q < n * 5; q++) draw.push(bo && Math.random() < puP ? boCode : one()); /* 부스터팩: 카드마다 픽업 확률(일반 2% · 필그림/오버스펙 1%) */
      if (bo && n === 20 && !draw.includes(boCode)) draw[Math.floor(Math.random() * draw.length)] = boCode; /* 하프박스: 픽업 최소 1장 */
      for (let p = 0; p < n; p++) { const cards = []; for (let i = 0; i < 5; i++) { const k = draw[p * 5 + i], have = Math.min(11, (+LK[k] || 0) + (+dex[k] || 0)), dup = have >= 11; if (dup) gold++; else dex[k] = (+dex[k] || 0) + 1; cards.push([k, dup ? 1 : 0, dup ? 11 : have + 1]); } packs.push(cards); }
      const chips = { d: (cv.d || 0) - (pil ? 0 : price) + gold * 10, r: (cv.r || 0) - (pil ? price : 0) };
      const day = dayUse(ud.f, 'pk', pil ? 0 : price, pil ? price : 0, gold * 10, 0);
      if (await commit([{ update: { name: ud.name, fields: { chipsV: fsv(chips), dex: fsv(dex), chipDay: fsv(day) } }, updateMask: { fieldPaths: ['chipsV', 'dex', 'chipDay'] }, currentDocument: { updateTime: ud.updateTime } }])) return out(200, { ok: true, packs, chips, gold, dex });
    }
    return out(409, { ok: false, error: 'busy' });
  }
  if (a === 'tabs') { /* DORO TABS(풀탭): 한 상자 1,000장의 당첨 수와 순서가 미리 정해져 있음(씨앗으로 섞은 순서). 1장 = 싱크칩 10. n = 0 이면 상자 상태만 */
    const TB = TABS_OUT.length, want = B.reset ? 0 : [0, 1, 5, 10].includes(+B.n) ? +B.n : 1, TVT = { S: 7, SS: 8, SSS: 9 }, DUPG = { 7: 1, 8: 1, 9: 1 }; /* 풀코강 초과: 카드팩과 같이 장당 골드칩 1 */
    for (let attempt = 0; attempt < 3; attempt++) {
      const ud = await getDoc('users/' + uid); if (!ud) return out(404, { ok: false, error: 'nouser' });
      const cv = ud.f.chipsV || { d: 0, r: 0 }; let pt = !B.reset && ud.f.pt && ud.f.pt.s && ud.f.pt.i < TB ? ud.f.pt : { s: crypto.getRandomValues(new Uint32Array(1))[0], i: 0 }; /* reset: 새 상자로 바꿈 */
      const ord = tabsOrder(pt.s), n = Math.min(want, TB - pt.i), leftOf = (i0) => { const L = { n: TB - i0 }; for (let q = i0; q < TB; q++) { const k = TABS_OUT[ord[q]]; if (k) L[k] = (L[k] || 0) + 1; } return L; };
      if (!n) { if (B.reset && !(await commit([{ update: { name: ud.name, fields: { pt: fsv(pt) } }, updateMask: { fieldPaths: ['pt'] }, currentDocument: { updateTime: ud.updateTime } }]))) continue; return out(200, { ok: true, tix: [], left: leftOf(pt.i), chips: { d: cv.d || 0, r: cv.r || 0 } }); }
      if ((cv.d || 0) < 10 * n) return out(409, { ok: false, error: 'chips' });
      const dex = dexFix(ud.f.dex), LK = ud.f.dexL || {}, tix = []; let d = (cv.d || 0) - 10 * n, r = cv.r || 0;
      for (let j = 0; j < n; j++) { const idx = ord[pt.i + j], k = TABS_OUT[idx];
        if (!k) tix.push(['']); else if (k === 'r') { r++; tix.push(['r']); } else if (k[0] === 'g') { d += 10 * +k.slice(1); tix.push([k]); }
        else { const tv = TVT[k]; let pool = Object.keys(RAID_NK).filter((c) => +RAID_NK[c][4] === tv); if (!pool.length) pool = Object.keys(RAID_NK); const rr = tabsRng(pt.s ^ Math.imul(idx + 1, 2654435761)), code = pool[Math.floor(rr() * pool.length)], have = Math.min(11, (+LK[code] || 0) + (+dex[code] || 0)), dup = have >= 11;
          if (dup) d += 10 * DUPG[tv]; else dex[code] = (+dex[code] || 0) + 1; tix.push([k, code, dup ? 1 : 0, dup ? 11 : have + 1]); } }
      pt = { s: pt.s, i: pt.i + n }; const chips = { d, r }, day = dayUse(ud.f, 'tb', 10 * n, 0, d - ((cv.d || 0) - 10 * n), r - (cv.r || 0));
      if (await commit([{ update: { name: ud.name, fields: { chipsV: fsv(chips), dex: fsv(dex), pt: fsv(pt), chipDay: fsv(day) } }, updateMask: { fieldPaths: ['chipsV', 'dex', 'pt', 'chipDay'] }, currentDocument: { updateTime: ud.updateTime } }])) return out(200, { ok: true, tix, chips, dex, left: leftOf(pt.i) });
    }
    return out(409, { ok: false, error: 'busy' });
  }
  if (a === 'g2048') { /* 2048: 시작할 때 씨앗을 주고(입장 싱크칩 10), 정산 때 움직인 기록을 같은 규칙으로 다시 돌려 가장 큰 타일을 확인 */
    const REW = { 6: [5, 0], 7: [10, 0], 8: [20, 0], 9: [50, 0], 10: [120, 0], 11: [300, 1], 12: [800, 3], 13: [2000, 10] };
    for (let attempt = 0; attempt < 3; attempt++) {
      const ud = await getDoc('users/' + uid); if (!ud) return out(404, { ok: false, error: 'nouser' }); const cv = ud.f.chipsV || { d: 0, r: 0 };
      if (B.start) { if ((cv.d || 0) < 10) return out(409, { ok: false, error: 'chips' }); const seed = crypto.getRandomValues(new Uint32Array(1))[0], chips = { d: cv.d - 10, r: cv.r || 0 };
        if (await commit([{ update: { name: ud.name, fields: { chipsV: fsv(chips), g48: fsv({ s: seed, t: now }), chipDay: fsv(dayUse(ud.f, 'g4', 10, 0, 0, 0)) } }, updateMask: { fieldPaths: ['chipsV', 'g48', 'chipDay'] }, currentDocument: { updateTime: ud.updateTime } }])) return out(200, { ok: true, seed, chips }); continue; }
      const gm = ud.f.g48; if (!gm || gm.s == null) return out(409, { ok: false, error: 'nogame' });
      const rr = tabsRng(gm.s), c = Array(16).fill(0), sp = () => { const e = []; for (let i = 0; i < 16; i++) if (!c[i]) e.push(i); if (!e.length) return; const i = e[Math.floor(rr() * e.length)]; c[i] = rr() < 0.9 ? 1 : 2; };
      const LN = { L: [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((q) => r * 4 + q)), R: [0, 1, 2, 3].map((r) => [3, 2, 1, 0].map((q) => r * 4 + q)), U: [0, 1, 2, 3].map((q) => [0, 1, 2, 3].map((r) => r * 4 + q)), D: [0, 1, 2, 3].map((q) => [3, 2, 1, 0].map((r) => r * 4 + q)) };
      sp(); sp(); const mv = String(B.moves || '').slice(0, 30000);
      for (const ch of mv) { const L = LN[ch]; if (!L) continue; let moved = false; L.forEach((ln) => { const t = ln.map((i) => c[i]).filter(Boolean), o = []; for (let i = 0; i < t.length; i++) { if (i + 1 < t.length && t[i] === t[i + 1]) { o.push(t[i] + 1); i++; } else o.push(t[i]); } ln.forEach((ci, k) => { const nv = o[k] || 0; if (nv !== c[ci]) moved = true; c[ci] = nv; }); }); if (moved) sp(); }
      const mx = Math.max.apply(null, c); let rw = [0, 0]; Object.keys(REW).forEach((k) => { if (mx >= +k) rw = REW[k]; });
      const chips = { d: (cv.d || 0) + rw[0], r: (cv.r || 0) + rw[1] };
      if (await commit([{ update: { name: ud.name, fields: { chipsV: fsv(chips), g48: fsv(null), chipDay: fsv(dayUse(ud.f, 'g4', 0, 0, rw[0], rw[1])) } }, updateMask: { fieldPaths: ['chipsV', 'g48', 'chipDay'] }, currentDocument: { updateTime: ud.updateTime } }])) return out(200, { ok: true, max: mx, d: rw[0], r: rw[1], chips });
    }
    return out(409, { ok: false, error: 'busy' });
  }
  if (a === 'ach') { /* 가챠 머신 업적: 보상은 계정당 한 번. 달성 조건은 기기의 기록 기준(보상이 작고 1회성이라 서버는 중복 지급만 막음) */
    const ACH_RW = { n1: [50, 0], n2: [100, 0], n3: [300, 0], n4: [1000, 1], n5: [3000, 5], s1: [50, 0], s2: [100, 0], s3: [300, 0], s4: [1000, 1], p1: [50, 0], p2: [100, 0], p3: [300, 0], p4: [1000, 1], c1: [50, 0], c2: [200, 0], c3: [500, 0], c4: [2000, 3], r1: [100, 0], r2: [300, 0], r3: [1000, 0], d1: [50, 0], d2: [150, 0], d3: [500, 0], t1: [150, 0], t2: [500, 0], q1: [500, 1], k1: [100, 0], k2: [500, 0], k3: [300, 1], f1: [100, 0], f2: [300, 0], f3: [1000, 0], l2: [200, 0], l3: [500, 1], l4: [1000, 2], x1: [100, 0], x2: [300, 0] };
    const ids = Array.isArray(B.ids) ? Array.from(new Set(B.ids.slice(0, 60).map(String))).filter((x) => ACH_RW[x]) : [];
    for (let attempt = 0; attempt < 3; attempt++) {
      const ud = await getDoc('users/' + uid); if (!ud) return out(404, { ok: false, error: 'nouser' });
      const cv = ud.f.chipsV || { d: 0, r: 0 }, ach = Object.assign({}, ud.f.ach || {}), got = []; let d = cv.d || 0, r = cv.r || 0;
      ids.forEach((x) => { if (ach[x]) return; ach[x] = 1; got.push(x); d += ACH_RW[x][0]; r += ACH_RW[x][1]; });
      const chips = { d, r };
      if (!got.length) return out(200, { ok: true, got, ach: Object.keys(ach), chips });
      if (await commit([{ update: { name: ud.name, fields: { chipsV: fsv(chips), ach: fsv(ach), chipDay: fsv(dayUse(ud.f, 'ac', 0, 0, d - (cv.d || 0), r - (cv.r || 0))) } }, updateMask: { fieldPaths: ['chipsV', 'ach', 'chipDay'] }, currentDocument: { updateTime: ud.updateTime } }])) return out(200, { ok: true, got, ach: Object.keys(ach), chips });
    }
    return out(409, { ok: false, error: 'busy' });
  }
  if (a === 'plinko') { /* 플링코: 서버가 결과를 정함. 환수율 약 95%, 양 끝 칸은 DORO칩 반드시 지급 */
    const rows = Math.floor(+B.rows), risk = Math.floor(+B.risk), val = { b: 1, s: 5, g: 10 }[B.bet], n = Math.max(1, Math.min(50, Math.floor(+B.n) || 1));
    if (rows !== 12 || !(risk >= 0 && risk <= 2) || !val) return out(400, { ok: false, error: 'bad' });
    const m0 = [0.5, 0.35, 0.2][risk], cc = [1.42, 1.85, 2.7][risk], raw = []; let bb = 1, sum = 0;
    for (let k = 0; k <= rows; k++) { const pk = bb / Math.pow(2, rows); bb = bb * (rows - k) / (k + 1); raw.push(m0 * Math.pow(cc, Math.abs(k - rows / 2))); sum += pk * raw[k]; }
    const tb = raw.map((v) => { v *= 0.95 / sum; return v < 10 ? Math.max(0.1, Math.round(v * 10) / 10) : v < 100 ? Math.round(v) : Math.round(v / 10) * 10; }), cost = val * n;
    for (let attempt = 0; attempt < 3; attempt++) {
      const ud = await getDoc('users/' + uid); if (!ud) return out(404, { ok: false, error: 'nouser' });
      const cv = ud.f.chipsV || { d: 0, r: 0 }; if ((cv.d || 0) < cost) return out(409, { ok: false, error: 'chips' });
      const balls = []; let win = 0, wr = 0;
      for (let i = 0; i < n; i++) { let k = 0; for (let q = 0; q < rows; q++) if (Math.random() < 0.5) k++; const x = val * tb[k], pay = Math.floor(x) + (Math.random() < x - Math.floor(x) ? 1 : 0); const dr = k === 0 || k === rows ? Math.max(1, Math.round(val * Math.pow(2, rows - 1) / 4000)) : 0; /* 끝 칸: DORO칩 반드시 지급(4,000당 1개꼴, 최소 1 → 싱크칩 1·실버 3·골드 5) */ win += pay; wr += dr; balls.push([k, pay, dr]); }
      const chips = { d: (cv.d || 0) - cost + win, r: (cv.r || 0) + wr };
      if (await commit([{ update: { name: ud.name, fields: { chipsV: fsv(chips), chipDay: fsv(dayUse(ud.f, 'pl', cost, 0, win, wr)) } }, updateMask: { fieldPaths: ['chipsV', 'chipDay'] }, currentDocument: { updateTime: ud.updateTime } }])) return out(200, { ok: true, balls, chips });
    }
    return out(409, { ok: false, error: 'busy' });
  }
  /* 순위표 응답. 순위 자료는 45초 동안 기억해 두고 다시 씀: 로비의 실시간 랭킹이 사람마다 주기적으로 물어 오므로, 매번 DB를 읽으면 무료 한도(하루 읽기 5만)를 넘김 */
  const rankOut = (sn, season, all) => { const N = all.length, pub = (x, k) => Object.assign({ rank: k + 1, me: isMe(x), nick: x.pn ? String(x.nick || '지휘관') : maskNick(x.nick), pn: x.pn ? 1 : 0, sc: x.sc, deck: x.deck, chips: x.chips, mult: x.mult, f: x.f, pf: x.pf, fr: x.fr }, admin && x.ai ? { ai: 1 } : {}); /* AI 표시는 관리자에게만 */
    const mi = uid ? all.findIndex(isMe) : -1;
    return out(200, { ok: true, season, total: N, cut: [Math.max(3, Math.ceil(N * 0.03)), Math.max(10, Math.ceil(N * 0.1)), Math.max(30, Math.ceil(N * 0.3))], rows: all.slice(0, 100).map(pub), mine: mi >= 0 ? pub(all[mi], mi) : null }); };
  if (a === 'rank') { const m = await rankLoad(now); if (m) return m.sn ? rankOut(m.sn, Object.assign({}, m.season, { active: now >= m.sn.start && now < m.sn.end }), m.all) : out(200, { ok: true, season: null, admin }); }
  const md = await getDoc('meta/raid'), sn = md && md.f.on && md.f.id ? md.f : null, active = !!(sn && now >= sn.start && now < sn.end);
  const season = sn ? { id: sn.id, e: sn.e, r: sn.r, start: sn.start, end: sn.end, active } : null;
  if (a === 'g48') { /* 2048에서 합성한 단계를 이번(또는 곧 시작할) 시즌의 픽업 니케 카드 수로 인정. 보낸 씨앗·움직임을 같은 규칙으로 다시 돌려 확인 */
    if (!sn || now >= sn.end) return out(409, { ok: false, error: 'noseason' });
    const GL = ((SITE && SITE.gacha) || []).filter((x) => x && x.n); let code = '';
    if (GL.length) { const pin = GL.find((x) => x.pin), act = GL.filter((x) => (x.s || x.e) && (!x.s || now >= x.s) && (!x.e || now < x.e)).sort((x, y) => (y.s || 0) - (x.s || 0)), nx = GL.filter((x) => x.s && now < x.s).sort((x, y) => x.s - y.s); code = String((pin || act[0] || nx[0] || GL[0]).code || ''); const want = String(B.code || '').replace(/\D/g, ''); if (want) { if (!GL.some((x) => String(x.code || '') === want)) return out(409, { ok: false, error: 'nopick' }); code = want; } } /* 가챠 머신에 올린 니케 가운데 고른 것(지난·예정 픽업 포함) */
    if (!code) code = String(B.code || '').replace(/\D/g, '').slice(0, 6); /* 가챠 머신 목록을 서버에 저장하기 전: 사이트가 보낸 대표 픽업 */
    if (!RAID_NK[code] || isTbd(code)) return out(409, { ok: false, error: 'nopick' });
    const rr = tabsRng(+B.seed >>> 0), c = Array(16).fill(0), sp = () => { const e = []; for (let i = 0; i < 16; i++) if (!c[i]) e.push(i); if (!e.length) return; const i = e[Math.floor(rr() * e.length)]; c[i] = rr() < 0.9 ? 1 : 2; };
    const LN = { L: [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((q) => r * 4 + q)), R: [0, 1, 2, 3].map((r) => [3, 2, 1, 0].map((q) => r * 4 + q)), U: [0, 1, 2, 3].map((q) => [0, 1, 2, 3].map((r) => r * 4 + q)), D: [0, 1, 2, 3].map((q) => [3, 2, 1, 0].map((r) => r * 4 + q)) };
    sp(); sp(); let mx = 0;
    for (const ch of String(B.moves || '').slice(0, 30000)) { const L = LN[ch]; if (!L || mx >= 11) continue; let moved = false; L.forEach((ln) => { const t = ln.map((i) => c[i]).filter(Boolean), o = []; for (let i = 0; i < t.length; i++) { if (i + 1 < t.length && t[i] === t[i + 1]) { o.push(t[i] + 1); i++; } else o.push(t[i]); } ln.forEach((ci, k) => { const nv = o[k] || 0; if (nv !== c[ci]) moved = true; c[ci] = nv; }); }); if (moved) { mx = Math.max(mx, Math.max.apply(null, c)); sp(); } }
    mx = Math.min(11, Math.max(mx, Math.max.apply(null, c)));
    for (let attempt = 0; attempt < 3; attempt++) { const ud = await getDoc('users/' + uid); if (!ud) return out(404, { ok: false, error: 'nouser' }); const old = ud.f.g48b, m = old && old.sid === sn.id ? Object.assign({}, old.m || (old.code ? { [old.code]: +old.v || 0 } : {})) : {}, v = Math.max(+m[code] || 0, mx); /* 시즌마다 니케별 최고 단계 */
      if (+m[code] >= v && old && old.sid === sn.id && old.m) return out(200, { ok: true, v, code, sid: sn.id });
      m[code] = v;
      if (await commit([{ update: { name: ud.name, fields: { g48b: fsv({ sid: sn.id, m }) } }, updateMask: { fieldPaths: ['g48b'] }, currentDocument: { updateTime: ud.updateTime } }])) return out(200, { ok: true, v, code, sid: sn.id }); }
    return out(409, { ok: false, error: 'busy' });
  }
  if (!sn) { if (a === 'rank') await rankKeep({ t: now, sn: null }); return out(200, { ok: true, season: null, admin }); }
  const col = 'raid_' + sn.id;
  if (a === 'rank') { const all = await rankAll(col, sn, now >= sn.end); await rankKeep({ t: now, sn, season, all }); return rankOut(sn, season, all); }
  for (let attempt = 0; attempt < 3; attempt++) {
    const my = await getDoc(col + '/' + uid), f = my ? my.f : {};
    const n = f.day === today ? (f.n || 0) : 0, g = f.g && f.g.hand ? f.g : null;
    const mx = RAID_TRIES + (f.x1 ? 1 : 0); /* 도감 100%: 하루 핸드 +1 */
    const view = (g2, extra) => Object.assign({ ok: true, season, admin, tries: n, max: mx, best: f.sc || 0, game: g2 ? { hand: rList(g2.hand).map((k) => [k, g2.cnt[k] || 1]), rd: g2.rd, fu: g2.fu ? 1 : 0, sq: g2.sq ? rList(g2.sq) : null, cr: g2.sq ? String(g2.cr || '').split('').map(Number) : null, left: rList(g2.deck).length, pool: rList(g2.deck).sort().map((k) => [k, g2.cnt[k] || 1]), total: g2.total } : null }, extra || {});
    const pre = my ? { updateTime: my.updateTime } : { exists: false };
    const save = (fields, mask) => ({ update: { name: docName(col + '/' + uid), fields: fsv(fields).mapValue.fields }, updateMask: { fieldPaths: mask }, currentDocument: pre });
    const pfFr = (rf) => pfFrOf(B, rf); /* 랭킹에 보일 프로필 니케·테두리(가진 테두리만) */
    if (a === 'state') { const ud = await getDoc('users/' + uid); let fr = (ud && ud.f.raidFrames) || {}, newFrame = 0;
      { const junk = Object.keys(fr).filter((k) => /^test/i.test(k)); /* 시험용 시즌(test-…)에서 받은 임시 테두리는 지움 */
        if (junk.length && ud) { const f2 = Object.assign({}, fr); junk.forEach((k) => { delete f2[k]; }); if (await commit([{ update: { name: ud.name, fields: { raidFrames: fsv(f2) } }, updateMask: { fieldPaths: ['raidFrames'] } }])) fr = f2; } }
      const ended = now >= sn.end ? sn : (sn.prev && sn.prev.id ? sn.prev : null); /* 끝난 시즌의 순위로 프로필 테두리 지급(한 번만) */
      if (ended && ud && fr[ended.id] == null) { const all = await rankAll('raid_' + ended.id, ended, true), t = tierOf(all.findIndex(isMe), all.length); fr = Object.assign({}, fr, { [ended.id]: t });
        if (await commit([{ update: { name: ud.name, fields: { raidFrames: fsv(fr) } }, updateMask: { fieldPaths: ['raidFrames'] } }])) newFrame = t; }
      if (my && B.pf != null) { const [p2, f2] = pfFr(fr), n2 = B.pn != null ? (+B.pn ? 1 : 0) : (f.pn ? 1 : 0); if (p2 !== String(f.pf || '') || String(f2) !== String(f.fr || 0) || n2 !== (f.pn ? 1 : 0)) { await commit([{ update: { name: docName(col + '/' + uid), fields: fsv({ pf: p2, fr: f2, pn: n2 }).mapValue.fields }, updateMask: { fieldPaths: ['pf', 'fr', 'pn'] }, currentDocument: { exists: true } }]); await rankDrop(); } } /* pn: 랭킹에 닉네임 공개(1) · 기본은 가림 */ /* 프로필 니케·테두리를 바꾸면 순위표에도 반영 */
      return out(200, view(g, { chips: (ud && ud.f.chipsV && ud.f.chipsV.d) || 0, frames: Array.from(new Set(Object.values(fr).map(Number).filter((t) => t > 0))), newFrame })); }
    if (a === 'giveup') { /* 진행 중인 판 포기: 쓴 횟수는 돌아오지 않고 기록도 남지 않음 */
      if (!g) return out(200, view(null));
      if (await commit([save({ g: null }, ['g'])])) return out(200, view(null));
      continue;
    }
    if (!active) return out(409, { ok: false, error: 'inactive' });
    if (a === 'start') {
      if (g) return out(200, view(g)); /* 진행 중인 판이 있으면 그 판을 이어감 */
      if (n >= mx) return out(409, { ok: false, error: 'tries' });
      const id = toIntlId(B.openid), area = Number(B.area);
      if (!id || !AREAS.includes(area)) return out(400, { ok: false, error: 'link' });
      if (f.oid && (f.oid !== id || f.area !== area)) return out(409, { ok: false, error: 'oid' }); /* 시즌 중에는 처음 쓴 게임 계정으로 고정 */
      let chars; try { chars = (await post('GetUserCharacters', { intl_open_id: id, nikke_area_id: area }, env.BLA_COOKIE)).characters || []; } catch (e) { return out(502, { ok: false, error: 'bla', msg: String((e && e.message) || e).slice(0, 80) }); }
      const ud = await getDoc('users/' + uid), web = dexFix(ud && ud.f.dex), cnt = {};
      chars.forEach((c) => { const k = String(c.name_code); if (RAID_NK[k]) cnt[k] = 1 + Math.min(3, Number(c.grade) || 0) + Math.min(7, Number(c.core) || 0); }); const dexL = Object.assign({}, cnt); /* 연동 보유 수: 카드팩의 풀코강 초과 판정에 씀 */
      Object.keys(web).forEach((k) => { if (RAID_NK[k]) cnt[k] = Math.min(11, (cnt[k] || 0) + Math.max(0, Math.floor(+web[k] || 0))); });
      { const gb = ud && ud.f.g48b, gm = gb && gb.sid === sn.id ? gb.m || (gb.code ? { [gb.code]: gb.v } : {}) : {}; Object.keys(gm).forEach((k) => { if (RAID_NK[k]) cnt[k] = Math.max(cnt[k] || 0, Math.min(11, Math.floor(+gm[k] || 0))); }); } /* 2048에서 합성한 픽업 니케 단계(이번 시즌만) */
      const codes = Object.keys(cnt).filter((k) => cnt[k] > 0 && !isTbd(k)); if (codes.length < 7) return out(409, { ok: false, error: 'deck', have: codes.length });
      rShuffle(codes);
      const NKN = Object.keys(RAID_NK).filter((k) => !isTbd(k)).length, CN = codes.reduce((t, k) => t + Math.min(11, cnt[k] || 0), 0), x1 = CN >= NKN * 11 ? 1 : 0, rd = 1 + Math.min(3, Math.floor(CN / (NKN * 11) * 4)); /* 버리기: 기본 1회 + 모든 카드 풀코강(니케당 11장) 대비 25%마다 +1(최대 4회). 100%는 하루 핸드 +1 */
      const g2 = { hand: codes.slice(0, 7).join(','), deck: codes.slice(7).join(','), cnt, rd, total: codes.length, t: now };
      let nick = String((ud && (ud.f.nickname || ud.f.username)) || '').slice(0, 24);
      if (guest) { try { const bi = (await post('GetUserProfileBasicInfo', { intl_open_id: id, nikke_area_id: area }, env.BLA_COOKIE)).basic_info || {}; nick = String(bi.nickname || bi.role_name || '').slice(0, 24); } catch (e) { nick = ''; } } /* 비로그인: 게임 닉네임으로 등재 */
      const [pf, fr] = pfFr((ud && ud.f.raidFrames) || {});
      if (await commit([save({ uid, nick, oid: id, area, day: today, n: n + 1, g: g2, pf, fr, x1 }, ['uid', 'nick', 'oid', 'area', 'day', 'n', 'g', 'pf', 'fr', 'x1'])].concat(ud ? [{ update: { name: ud.name, fields: { dexL: fsv(dexL) } }, updateMask: { fieldPaths: ['dexL'] } }] : []))) { const v = view(g2); v.tries = n + 1; v.max = RAID_TRIES + x1; return out(200, v); }
      continue;
    }
    if (!g) return out(409, { ok: false, error: 'nogame' });
    const hand = rList(g.hand), pick = Array.from(new Set((Array.isArray(B.codes) ? B.codes : []).map(String))).filter((k) => hand.includes(k));
    if (a === 'hint') { /* 추천 보기: 싱크칩 100 */
      const ud = await getDoc('users/' + uid), cv = (ud && ud.f.chipsV) || { d: 0, r: 0 }; if (!ud || (cv.d || 0) < 100) return out(409, { ok: false, error: 'chips' });
      const chips = cv.d - 100;
      if (await commit([{ update: { name: ud.name, fields: { chipsV: fsv({ d: chips, r: cv.r || 0 }), chipDay: fsv(dayUse(ud.f, 'rd', 100, 0, 0, 0)) } }, updateMask: { fieldPaths: ['chipsV', 'chipDay'] }, currentDocument: { updateTime: ud.updateTime } }])) return out(200, { ok: true, chips });
      continue;
    }
    if (a === 'lock') { /* 편성 확정: 이때 크리티컬을 굴려 판에 적어 둠(사격 판정 전에 알려 주되, 다시 굴리거나 편성을 바꿀 수 없음) */
      if (g.sq) return out(200, { ok: true, sq: rList(g.sq), crit: String(g.cr || '').split('').map(Number) });
      if (pick.length !== 5) return out(400, { ok: false, error: 'bad' });
      const R0 = rEval(pick, g.cnt, sn), cr = R0.pc.map((p0) => (Math.random() < p0 ? 1 : 0)), g2 = Object.assign({}, g, { sq: pick.join(','), cr: cr.join('') });
      if (await commit([save({ g: g2 }, ['g'])])) return out(200, { ok: true, sq: pick, crit: cr });
      continue;
    }
    if (a === 'discard') {
      if (pick.length < 1 || pick.length > 5 || g.rd < 1 || g.sq) return out(400, { ok: false, error: 'bad' });
      const fl = B.flt || {}, conds = ['e', 'c', 'b', 'r'].filter((k) => fl[k]); if (conds.length > 1 || (conds.length && g.fu)) return out(400, { ok: false, error: 'bad' }); /* 필터: 한 판에 한 번, 조건 1개 */
      const cost = conds.length ? 500 * pick.length * (fl.c === '필그림' ? 2 : 1) * (fl.e && fl.e === rSup(sn.e) ? 2 : 1) : 0; /* 버리는 카드 한 장당 500. 필그림 지정과 약점 우월코드 지정은 2배 */
      const match = (k) => { const x = RAID_NK[k]; return (!fl.e || x[1] === fl.e) && (!fl.c || x[0] === fl.c) && (!fl.b || String(x[3]) === String(fl.b) || x[3] === 'A') && (!fl.r || (R_RNG[fl.r] || []).includes(x[2])); };
      const deck = rList(g.deck), got = [];
      for (let i = 0; i < pick.length && deck.length; i++) { let j = cost ? deck.findIndex(match) : 0; if (j < 0) j = 0; got.push(deck.splice(j, 1)[0]); }
      const g2 = Object.assign({}, g, { hand: hand.filter((k) => !pick.includes(k)).concat(got).join(','), deck: deck.join(','), rd: g.rd - 1 }, cost ? { fu: 1 } : {});
      const writes = [save({ g: g2 }, ['g'])]; let chips;
      if (cost && guest) return out(409, { ok: false, error: 'chips' }); /* 비로그인은 서버에 싱크칩이 없음 */
      if (cost) { const ud = await getDoc('users/' + uid), cv = (ud && ud.f.chipsV) || { d: 0, r: 0 }; if ((cv.d || 0) < cost) return out(409, { ok: false, error: 'chips' });
        chips = cv.d - cost; writes.push({ update: { name: ud.name, fields: { chipsV: fsv({ d: chips, r: cv.r || 0 }), chipDay: fsv(dayUse(ud.f, 'rd', cost, 0, 0, 0)) } }, updateMask: { fieldPaths: ['chipsV', 'chipDay'] }, currentDocument: { updateTime: ud.updateTime } }); }
      if (await commit(writes)) return out(200, view(g2, { got: got.map((k) => [k, g.cnt[k] || 1]), chips }));
      continue;
    }
    if (a === 'play') {
      const sq = g.sq ? rList(g.sq) : pick; if (sq.length !== 5) return out(400, { ok: false, error: 'bad' }); /* 확정한 편성이 있으면 그것으로 */
      const R = rEval(sq, g.cnt, sn), zs = Array.isArray(B.core) ? B.core : [];
      R.crit = g.sq ? String(g.cr || '').split('').map((v) => (+v ? 1 : 0)) : R.pc.map((p0) => (Math.random() < p0 ? 1 : 0)); while (R.crit.length < 5) R.crit.push(0); R.core = sq.map((k, i) => { const z = Math.floor(+zs[i]); return z >= 0 && z <= 3 ? z : 0; }); /* 크리티컬은 서버가 굴림. 코어 판정(0~3존)은 기기에서 한 사격 결과 */
      R.dmg = R.ch.map((c, i) => Math.round(c * R.mult * R.f * (1 + R_CRIT.dmg * R.crit[i] + R_CORE[R.core[i]]))); R.base = R.score; R.score = R.dmg.reduce((a, v) => a + v, 0); delete R.pc;
      const up = R.score > (f.sc || 0);
      const fields = { g: null }, mask = ['g'];
      if (up) { Object.assign(fields, { sc: R.score, at: now, bd: sq.map((k) => k + ':' + (g.cnt[k] || 1)).join(','), bc: R.chips, bm: R.mult, bf: R.f }); mask.push('sc', 'at', 'bd', 'bc', 'bm', 'bf'); }
      if (await commit([save(fields, mask)])) { if (up) await rankDrop(); return out(200, { ok: true, season, tries: n, max: mx, best: up ? R.score : (f.sc || 0), result: R, newBest: up, game: null }); }
      continue;
    }
    return out(400, { ok: false, error: 'bad' });
  }
  return out(409, { ok: false, error: 'busy' });
}

/* ================= 관리자 현황 =================
 * 관리자(아래 UID)만: 계정별 싱크칩 잔고·오늘 기록·싱크로 자동 기록 설정. 이메일·연동 상세는 보내지 않음 */
/* 남에게 보일 프로필: B = { pf 니케 코드, fr 테두리 }, rf = 그 계정이 받은 테두리(가진 것만 인정) → [pf, fr] */
const pfFrOf = (B, rf) => { rf = rf || {}; const pf = String(B.pf || '').replace(/\D/g, '').slice(0, 6), fm = String(B.fr || '').match(/^([0-9a-zA-Z-]{1,20}):([123])$/), fr = fm ? (+rf[fm[1]] === +fm[2] ? fm[0] : 0) : [1, 2, 3].includes(+B.fr) && Object.values(rf).map(Number).includes(+B.fr) ? +B.fr : 0; return [pf, fr]; };
const maskNick = (v) => { const c = Array.from(String(v || '지휘관')); return c.length <= 2 ? c[0] + '*' : c[0] + '*'.repeat(c.length - 2) + c[c.length - 1]; };
const ADMIN_UIDS = ['bAdQg5xtIsbCntzxuEjBoSB93T22', 'PdkjvEMLcaR76Ie7h13N6cnpDvT2'];
async function adminView(req, env, out) {
  if (!env.FIREBASE_SA) return out(503, { ok: false, error: 'not_ready' });
  const idt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!idt) return out(401, { ok: false, error: 'auth' });
  const lk = await (await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FB_API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: idt }) })).json();
  const uid = lk && lk.users && lk.users[0] && lk.users[0].localId; if (!uid || !ADMIN_UIDS.includes(uid)) return out(403, { ok: false, error: 'admin' });
  const sa = JSON.parse(env.FIREBASE_SA), at = await saToken(sa, 'https://www.googleapis.com/auth/datastore'), H = { Authorization: 'Bearer ' + at };
  if (req.method === 'POST') { /* 관리자 대리 수정: 자동 기록 프로필 주소·서버만 고침 { fix: { id: 문서ID 앞 6자, openid, area } } */
    let b = {}; try { b = await req.json(); } catch (e) { /* 빈 요청 */ }
    if (b.cfg || b.al || b.img || b.imgDel || b.raid || b.grant || b.fb || b.fbDel) return adminSite(b, H, out);
    const fx = b.fix || b.probe || {}, area = Number(fx.area), raw = String(fx.openid || '').trim();
    if (!/^[A-Za-z0-9]{6,40}$/.test(String(fx.id || '')) || (b.fix && ((raw && !toIntlId(raw)) || !AREAS.includes(area)))) return out(400, { ok: false, error: 'bad' });
    const ids = []; let p2 = '';
    for (let i = 0; i < 20; i++) { const r = await (await fetch(FS + '/users?pageSize=300&mask.fieldPaths=auto' + (p2 ? '&pageToken=' + encodeURIComponent(p2) : ''), { headers: H })).json(); (r.documents || []).forEach((d) => { if (d.name.split('/').pop().startsWith(fx.id)) ids.push(d); }); p2 = r.nextPageToken; if (!p2) break; }
    if (ids.length !== 1) return out(404, { ok: false, error: ids.length ? 'ambiguous' : 'notfound' });
    const d = ids[0], au = (d.fields && d.fields.auto && d.fields.auto.mapValue && d.fields.auto.mapValue.fields) || {};
    if (!(au.on && au.on.booleanValue)) return out(409, { ok: false, error: 'auto_off' }); /* 자동 기록을 켠 계정만 */
    if (b.probe) { /* 저장된 주소로 서버별 조회: 주소는 돌려주지 않고 서버별 레벨·오류만 */
      const sid = toIntlId(au.openid && au.openid.stringValue); if (!sid) return out(200, { ok: true, openid: false });
      const res = {}; for (const ar of AREAS) { try { const oi = (await post('GetUserProfileOutpostInfo', { intl_open_id: sid, nikke_area_id: ar }, env.BLA_COOKIE)).outpost_info || {}; res[ar] = { s: Number(oi.synchro_level) || 0, o: Number(oi.outpost_battle_level) || 0 }; } catch (e) { res[ar] = { err: String((e && e.message) || e).slice(0, 80) }; } }
      return out(200, { ok: true, openid: true, area: au.area && au.area.stringValue, res });
    }
    const today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
    const q = (raw ? ['auto.openid', 'auto.area', 'autoDue'] : ['auto.area', 'autoDue']).map((f) => 'updateMask.fieldPaths=' + encodeURIComponent(f)).join('&');
    const w = await fetch('https://firestore.googleapis.com/v1/' + d.name + '?' + q, { method: 'PATCH', headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify({ fields: { autoDue: { stringValue: today }, auto: { mapValue: { fields: Object.assign(raw ? { openid: { stringValue: raw } } : {}, { area: { stringValue: String(area) } }) } } } }) });
    return out(w.ok ? 200 : 502, { ok: w.ok, error: w.ok ? undefined : 'write_' + w.status });
  }
  const mask = ['nickname', 'username', 'chipsV', 'chipDay', 'createdAt', 'updatedAt', 'auto', 'autoDue', 'nsl', 'dex', 'ach', 'raidFrames'].map((f) => 'mask.fieldPaths=' + f).join('&');
  const users = []; let pt = '';
  for (let i = 0; i < 20; i++) {
    const r = await (await fetch(FS + '/users?pageSize=300&' + mask + (pt ? '&pageToken=' + encodeURIComponent(pt) : ''), { headers: H })).json();
    (r.documents || []).forEach((d) => { const f = {}; Object.entries(d.fields || {}).forEach(([k, v]) => { f[k] = dec(v); }); const au = f.auto || null;
      users.push({ id: d.name.split('/').pop().slice(0, 6), nick: f.nickname || f.username || '', created: f.createdAt || d.createTime, updated: f.updatedAt || d.updateTime, chips: f.chipsV || null, day: f.chipDay || null,
        auto: au ? { on: !!au.on, area: String(au.area || '').slice(0, 3), since: Number(au.since) || 0, last: au.last ? { at: Number(au.last.at) || 0, ok: !!au.last.ok, s: Number(au.last.s) || 0, o: Number(au.last.o) || 0, code: String(au.last.code || '').slice(0, 24) } : null } : null, /* auto는 유저가 직접 쓸 수 있는 필드 → 숫자·짧은 글자로만 */ autoDue: f.autoDue || '', admin: ADMIN_UIDS.includes(d.name.split('/').pop()),
        nsl: f.nsl || null, dex: f.dex && typeof f.dex === 'object' ? Object.keys(f.dex).filter((k) => +f.dex[k] > 0).length : 0, ach: f.ach && typeof f.ach === 'object' ? Object.keys(f.ach).length : 0, frames: f.raidFrames && typeof f.raidFrames === 'object' ? Object.keys(f.raidFrames).length : 0 }); }); /* 니슬렁 기록: nsl은 기기가 보낸 값, 도감·업적·테두리는 서버가 지급한 값 */
    pt = r.nextPageToken; if (!pt) break;
  }
  let run = null; try { const d = await (await fetch(FS + '/meta/autoRun', { headers: H })).json(); if (d && d.fields) { run = {}; Object.entries(d.fields).forEach(([k, v]) => { run[k] = dec(v); }); } } catch (e) { /* 무시 */ }
  return out(200, { ok: true, users, autoRun: run });
}

/* ================= 사이트 설정(관리 탭) =================
 * meta/site: 가챠 머신 목록·보스 이름/이미지·공지(JSON 문자열 j). img/<id>: 관리자가 올린 이미지(base64).
 * meta/site.al: 니케 줄임말(이름 → '줄임말 줄임말 …'). 고친 니케만 들어 있고, 설정(j) 저장과 서로 덮어쓰지 않음.
 * GET /config, GET /img/<id>는 누구나 읽음. 쓰기는 /admin(POST, 관리자만). */
let CFG_MEM = null;
const FS_COMMIT = FS.replace(/\/documents$/, '/documents:commit'), FS_DOC = (path) => 'projects/' + FB_PROJECT + '/databases/(default)/documents/' + path;
async function saHead(env) { const sa = JSON.parse(env.FIREBASE_SA); return { Authorization: 'Bearer ' + await saToken(sa, 'https://www.googleapis.com/auth/datastore') }; }
async function fsGet(path, H) { const r = await fetch(FS + '/' + path, { headers: H }); if (!r.ok) return null; const d = await r.json(), o = {}; Object.entries(d.fields || {}).forEach(([k, v]) => { o[k] = dec(v); }); return { name: d.name, updateTime: d.updateTime, f: o }; }
/* ================= 보스 클리어 기록 → 매달 자동 보정 =================
 * 보스 탭에서 참여를 누른 로그인 유저만 보냄. 문서 clears/<uid를 되돌릴 수 없게 바꾼 값> { j: JSON [{ b 'h41-40', p 클리어 투력, s 싱크로, d 날짜, e 1=추정 }], up }
 *   닉네임·계정 번호·uid는 저장하지 않음. 문서 이름은 같은 유저의 기록이 두 번 세어지지 않게 하고, 그만둘 때 지우는 데만 씀
 * 매달 첫 예약 실행(1일 오전 5시)에 보스마다 최근 1년 기록의 중간값을 meta/clr { m 'YYYY-MM', u 유저 수, j: JSON { b: [중간값, 기록 수] } } 에 저장 → /config 로 사이트에 전달
 *   기록이 CLR_MIN개보다 적은 보스는 뺌. 지난달 값에서 한 번에 10%까지만 움직임 */
const CLR_MIN = 10, CLR_STEP = 0.1, CLR_BOSS = /^[nh]\d{1,2}-\d{1,2}$/, CLR_KEY = () => new Request('https://cache.dorosync/clr/v1');
let CLR_MEM = null;
const clrId = async (uid, sa) => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(sa.private_key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode('clears|' + uid)))].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join(''); };
const clrRow = (r, today) => { if (!r || !CLR_BOSS.test(r.b)) return null; const p = Math.round(+r.p), s = Math.round(+r.s) || 0, d = /^20\d\d-\d\d-\d\d$/.test(r.d) && r.d <= today ? r.d : today; return p >= 1000 && p <= 2e7 && s >= 0 && s <= 1500 ? { b: r.b, p, s, d, e: r.e ? 1 : 0 } : null; };
async function clearLog(req, env, out) {
  if (!env.FIREBASE_SA) return out(503, { ok: false, error: 'not_ready' });
  const idt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''); if (!idt) return out(401, { ok: false, error: 'auth' });
  const lk = await (await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FB_API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: idt }) })).json();
  const uid = lk && lk.users && lk.users[0] && lk.users[0].localId; if (!uid) return out(401, { ok: false, error: 'auth' });
  let body; try { body = await req.json(); } catch (e) { return out(400, { ok: false, error: 'bad' }); }
  const H = Object.assign({ 'Content-Type': 'application/json' }, await saHead(env)), id = await clrId(uid, JSON.parse(env.FIREBASE_SA)), at = FS + '/clears/' + id;
  if (body.off) { const r = await fetch(at, { method: 'DELETE', headers: H }); return r.ok || r.status === 404 ? out(200, { ok: true }) : out(502, { ok: false, error: 'write' }); }
  const today = kstDay(Date.now()), add = (Array.isArray(body.r) ? body.r.slice(0, 20) : []).map((r) => clrRow(r, today)).filter(Boolean); if (!add.length) return out(400, { ok: false, error: 'empty' });
  const res = await fetch(at, { headers: H }); if (!res.ok && res.status !== 404) return out(502, { ok: false, error: 'read' });
  let old = []; if (res.ok) { try { old = JSON.parse(dec(((await res.json()).fields || {}).j) || '[]'); } catch (e) { old = []; } }
  const m = new Map(old.map((r) => [r.b, r])); add.forEach((r) => { const o = m.get(r.b); if (!o || o.e || !r.e) m.set(r.b, r); }); /* 보스마다 하나: 실제 클리어 투력이 추정값보다 먼저 */
  const j = JSON.stringify([...m.values()].slice(-110)); if (j === JSON.stringify(old)) return out(200, { ok: true, n: m.size });
  const w = await fetch(at, { method: 'PATCH', headers: H, body: JSON.stringify({ fields: { j: fsv(j), up: fsv(Date.now()) } }) }); return w.ok ? out(200, { ok: true, n: m.size }) : out(502, { ok: false, error: 'write' });
}
function clrMedians(docs, prev, since) {
  const by = {}, o = {}; docs.forEach((L) => { const seen = new Set(); (Array.isArray(L) ? L : []).forEach((r) => { if (!r || !CLR_BOSS.test(r.b) || !(r.p > 0) || !(r.d >= since) || seen.has(r.b)) return; seen.add(r.b); (by[r.b] = by[r.b] || []).push(r.p); }); });
  Object.keys(by).forEach((b) => { const a = by[b].sort((x, y) => x - y), n = a.length; if (n < CLR_MIN) return; let v = n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; const q = prev && prev[b] && prev[b][0]; if (q > 0) v = Math.min(q * (1 + CLR_STEP), Math.max(q * (1 - CLR_STEP), v)); o[b] = [Math.round(v), n]; });
  return o;
}
async function clearMonthly(env) {
  if (!env.FIREBASE_SA) return false; const now = Date.now(), month = kstDay(now).slice(0, 7), H = Object.assign({ 'Content-Type': 'application/json' }, await saHead(env));
  const cr = await fetch(FS + '/meta/clr', { headers: H }); if (!cr.ok && cr.status !== 404) return false;
  const cf = cr.ok ? (await cr.json()).fields || {} : {}; if (dec(cf.m) === month) return false; let prev = {}; try { prev = JSON.parse(dec(cf.j) || '{}'); } catch (e) { prev = {}; }
  const docs = []; let pt = ''; for (let i = 0; i < 20; i++) { const r = await fetch(FS + '/clears?pageSize=300' + (pt ? '&pageToken=' + encodeURIComponent(pt) : ''), { headers: H }); if (!r.ok) throw new Error('read'); const x = await r.json(); (x.documents || []).forEach((d) => { try { docs.push(JSON.parse(dec((d.fields || {}).j) || '[]')); } catch (e) { /* 깨진 기록은 뺌 */ } }); pt = x.nextPageToken; if (!pt) break; }
  const w = await fetch(FS + '/meta/clr', { method: 'PATCH', headers: H, body: JSON.stringify({ fields: { m: fsv(month), at: fsv(now), u: fsv(docs.length), j: fsv(JSON.stringify(clrMedians(docs, prev, kstDay(now - 365 * 86400000)))) } }) }); if (!w.ok) throw new Error('write');
  CLR_MEM = null; CFG_MEM = null; try { await caches.default.delete(CLR_KEY()); } catch (e) { /* 캐시 없음 */ } return true;
}
/* 한 달에 한 번만 바뀌는 값이라 6시간 저장해 두고 씀 */
async function clrGet(H) {
  const now = Date.now(); if (CLR_MEM && now - CLR_MEM.t < 21600000) return CLR_MEM.v;
  try { const c = await caches.default.match(CLR_KEY()); if (c) { CLR_MEM = await c.json(); if (now - CLR_MEM.t < 21600000) return CLR_MEM.v; } } catch (e) { /* 캐시 없음 */ }
  try { const r = await fetch(FS + '/meta/clr', { headers: H }); if (!r.ok && r.status !== 404) return CLR_MEM ? CLR_MEM.v : null; const f = r.ok ? (await r.json()).fields || {} : {}; let b = {}; try { b = JSON.parse(dec(f.j) || '{}'); } catch (e) { b = {}; } CLR_MEM = { t: now, v: Object.keys(b).length ? { m: dec(f.m), b } : null }; } catch (e) { return null; }
  try { await caches.default.put(CLR_KEY(), new Response(JSON.stringify(CLR_MEM), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=21600' } })); } catch (e) { /* 캐시 저장 실패는 무시 */ } return CLR_MEM.v;
}
async function siteConfig(env, out) {
  if (!env.FIREBASE_SA) return out(503, { ok: false, error: 'not_ready' });
  const now = Date.now();
  if (!CFG_MEM || now - CFG_MEM.t > 30000) {
    const H = await saHead(env), [st, rd, clr] = await Promise.all([fsGet('meta/site', H), fsGet('meta/raid', H), clrGet(H)]);
    let cfg = null; try { cfg = st && st.f.j ? JSON.parse(st.f.j) : null; if (cfg) delete cfg.tv; } catch (e) { cfg = null; }
    if (st && st.f.al && Object.keys(st.f.al).length) cfg = Object.assign(cfg || {}, { al: st.f.al });
    const f = rd && rd.f, season = f && f.on && f.id ? { id: f.id, e: f.e, r: f.r, start: f.start, end: f.end } : null;
    CFG_MEM = { t: now, body: { cfg, season, clr } };
  }
  return out(200, Object.assign({ ok: true, now }, CFG_MEM.body), { 'Cache-Control': 'public, max-age=30' });
}
let TV_MEM = null;
async function siteTv(env) { const now = Date.now(); if (TV_MEM && now - TV_MEM.t < 30000) return TV_MEM.tv; const st = await fsGet('meta/site', await saHead(env)); let tv = null; try { const c = st && st.f.j ? JSON.parse(st.f.j) : null; tv = c ? { tv: c.tv || null, nk: c.nk || [], packs: c.packs || [], gacha: c.gacha || [], sets: Array.isArray(c.sets) ? c.sets : null } : null; } catch (e) { tv = null; } TV_MEM = { t: now, tv }; return tv; }
async function siteImg(id, env, out) {
  if (!/^[a-z0-9]{8,24}$/.test(id) || !env.FIREBASE_SA) return out(404, { ok: false, error: 'not found' });
  const ck = new Request('https://cache.dorosync/img/' + id); try { const c = await caches.default.match(ck); if (c) return c; } catch (e) { /* 캐시 없음 */ } /* 방문자마다 Firestore에서 다시 읽지 않게 */
  const d = await fsGet('img/' + id, await saHead(env)); if (!d || !d.f.b) return out(404, { ok: false, error: 'not found' });
  const bin = atob(d.f.b), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const rs = new Response(u8, { status: 200, headers: { 'Content-Type': /^image\/(webp|jpeg|png)$/.test(d.f.t) ? d.f.t : 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable', 'Access-Control-Allow-Origin': '*' } });
  try { const c = new Response(rs.clone().body, rs); c.headers.set('X-Cache', 'HIT'); await caches.default.put(ck, c); } catch (e) { /* 캐시 저장 실패는 무시 */ } return rs;
}
async function adminSite(b, H0, out) {
  const H = Object.assign({ 'Content-Type': 'application/json' }, H0), now = Date.now();
  const commit = async (writes) => (await fetch(FS_COMMIT, { method: 'POST', headers: H, body: JSON.stringify({ writes }) })).ok;
  const str = (v, n) => String(v == null ? '' : v).replace(/[<>\u0000-\u001f]/g, '').slice(0, n), ref = (v) => (/^(img:[a-z0-9]{8,24}|assets\/img\/[A-Za-z0-9._-]{1,80})$/.test(String(v || '')) ? String(v) : ''), ms = (v) => { const n = Math.floor(+v || 0); return n > 1e12 && n < 5e12 ? n : 0; };
  if (b.img) { /* 이미지 올리기 { img: { data: base64, type } } → { id } */
    const data = String(b.img.data || ''), type = String(b.img.type || 'image/webp');
    if (!/^image\/(webp|jpeg|png)$/.test(type) || data.length < 100 || data.length > 940000 || !/^[A-Za-z0-9+/]+=*$/.test(data)) return out(400, { ok: false, error: 'img' });
    const id = Array.from(crypto.getRandomValues(new Uint8Array(8))).map((x) => x.toString(16).padStart(2, '0')).join('');
    const ok = await commit([{ update: { name: FS_DOC('img/' + id), fields: { t: fsv(type), b: fsv(data), at: fsv(now) } } }]);
    return out(ok ? 200 : 502, { ok, id });
  }
  if (b.imgDel) { const id = String(b.imgDel); if (!/^[a-z0-9]{8,24}$/.test(id)) return out(400, { ok: false, error: 'bad' }); const ok = await commit([{ delete: FS_DOC('img/' + id) }]); return out(ok ? 200 : 502, { ok }); }
  if (b.al) { /* 니케 줄임말 { al: { n: 니케 이름, L: [줄임말…] } } L이 null이면 기본값으로(지움). 니케 하나씩만 고침 */
    const n = String(b.al.n || ''), L = b.al.L; if (!/^[가-힣A-Za-z0-9 :.\-&'+()]{1,40}$/.test(n) || !(L === null || (Array.isArray(L) && L.length <= 20 && L.every((v) => /^[가-힣A-Za-z0-9]{1,12}$/.test(v))))) return out(400, { ok: false, error: 'bad' });
    const ok = await commit([{ update: { name: FS_DOC('meta/site'), fields: L ? { al: fsv({ [n]: L.join(' ') }) } : {} }, updateMask: { fieldPaths: ['al.`' + n + '`'] } }]); CFG_MEM = null;
    return out(ok ? 200 : 502, { ok });
  }
  if (b.cfg) { /* 가챠 머신 목록·보스 이름/이미지·공지 */
    const nmL = (L) => (Array.isArray(L) ? L : []).slice(0, 400).map((v) => str(v, 40)).filter(Boolean);
    const c = b.cfg, g = (Array.isArray(c.gacha) ? c.gacha : []).slice(0, 12).map((x) => ({ id: str(x.id, 20).replace(/[^0-9a-zA-Z_-]/g, '') || String(now), n: str(x.n, 40), rate: +x.rate === 2 ? 2 : 1, corp: ['엘리시온', '미실리스', '테트라', '필그림', '어브노멀', '?'].includes(x.corp) ? x.corp : '', cover: ref(x.cover), face: ref(x.face), s: ms(x.s), e: ms(x.e), pin: x.pin ? 1 : 0, code: String(x.code || '').replace(/\D/g, '').slice(0, 6), el: R_CYC.concat('?').includes(x.el) ? x.el : '', wp: ['AR', 'SMG', 'SG', 'SR', 'RL', 'MG', '?'].includes(x.wp) ? x.wp : '', cls: ['화력형', '방어형', '지원형', '?'].includes(x.cls) ? x.cls : '', bu: ['1', '2', '3', 'A', '?'].includes(String(x.bu)) ? String(x.bu) : '', pool: { out: nmL(x.pool && x.pool.out), inc: nmL(x.pool && x.pool.inc) } })).filter((x) => x.n && x.cover);
    const cfg = { gacha: g, raid: { nm: str(c.raid && c.raid.nm, 30), img: ref(c.raid && c.raid.img) }, notice: str(c.notice, 200), frames: {}, at: now };
    Object.keys(c.frames && typeof c.frames === 'object' ? c.frames : {}).slice(0, 40).forEach((sid) => { if (!/^[0-9a-zA-Z-]{1,20}$/.test(sid)) return; const o = {}; [1, 2, 3].forEach((t) => { const v = ref(c.frames[sid] && c.frames[sid][t]); if (v) o[t] = v; }); if (Object.keys(o).length) cfg.frames[sid] = o; }); /* 시즌별 순위 보상 테두리(1 = 상위 3%, 2 = 10%, 3 = 30%) */
    cfg.nk = (Array.isArray(c.nk) ? c.nk : []).slice(0, 40).map((x) => ({ n: str(x.n, 40), code: String(x.code || '').replace(/\D/g, '').slice(0, 6), corp: ['엘리시온', '미실리스', '테트라', '필그림', '어브노멀', '?'].includes(x.corp) ? x.corp : '', el: R_CYC.concat('?').includes(x.el) ? x.el : '', wp: ['AR', 'SMG', 'SG', 'SR', 'RL', 'MG', '?'].includes(x.wp) ? x.wp : '', bu: x.bu === 'A' || x.bu === '?' ? x.bu : [1, 2, 3].includes(+x.bu) ? +x.bu : 3, img: ref(x.img) })).filter((x) => x.n && x.code.length >= 3 && x.corp && x.el && x.wp && !RAID_NK0[x.code]); /* 도감에 없는 신규 니케의 카드 정보 */
    if (Array.isArray(c.sets)) cfg.sets = c.sets.slice(0, 60).map((p) => (Array.isArray(p) ? p.slice(0, 2).map((k) => String(k || '').replace(/\D/g, '').slice(0, 6)) : [])).filter((p) => p.length === 2 && p[0].length >= 3 && p[1].length >= 3 && p[0] !== p[1]); /* 세트 니케(숨은 규칙) */
    cfg.packs = (Array.isArray(c.packs) ? c.packs : []).slice(0, 12).map((x) => ({ id: str(x.id, 20).replace(/[^0-9a-zA-Z_-]/g, ''), n: str(x.n, 40), code: String(x.code || '').replace(/\D/g, '').slice(0, 6), cover: ref(x.cover), c2: /^#[0-9a-fA-F]{6}$/.test(x.c2) ? x.c2 : '#ffcf5a', rate: +x.rate === 1 ? 1 : 2 })).filter((x) => x.id && x.n && x.code && x.cover); /* 픽업 부스터팩 */
    if (c.tiers && typeof c.tiers === 'object') { /* 절대 티어표: 이름→티어(솔레·PvP), 픽업(★) 목록, 서버용 코드→등급 */
      const LV = ['SSS', 'SS', 'S', 'A', 'B', 'C', 'D', 'E', 'F'], tm = (m) => { const o = {}; Object.keys(m && typeof m === 'object' ? m : {}).slice(0, 600).forEach((n) => { const k = str(n, 40); if (k && LV.includes(m[n])) o[k] = m[n]; }); return o; };
      cfg.tiers = { boss: tm(c.tiers.boss), pvp: tm(c.tiers.pvp), pu: (Array.isArray(c.tiers.pu) ? c.tiers.pu : []).slice(0, 60).map((n) => str(n, 40)).filter(Boolean) };
      cfg.tv = {}; Object.keys(c.tv && typeof c.tv === 'object' ? c.tv : {}).slice(0, 800).forEach((k) => { const v = Math.floor(+c.tv[k]); if (/^\d{1,6}$/.test(k) && v >= 1 && v <= 9) cfg.tv[k] = v; });
    }
    const ok = await commit([{ update: { name: FS_DOC('meta/site'), fields: { j: fsv(JSON.stringify(cfg)), at: fsv(now) } }, updateMask: { fieldPaths: ['j', 'at'] } }]); CFG_MEM = null; TV_MEM = null;
    return out(ok ? 200 : 502, { ok, cfg });
  }
  if (b.raid) { /* 시즌 일정·약점: 같은 id면 수정, 다른 id면 새 시즌(순위 새로 시작), off면 닫기 */
    const q = b.raid, old = await fsGet('meta/raid', H0), of = (old && old.f) || {};
    let sn;
    if (q.off) { sn = { on: false }; const prev = of.id && of.on ? { id: of.id, end: Math.min(of.end || now, now) } : of.prev || null; if (prev) sn.prev = prev; }
    else {
      const id = str(q.id, 20).replace(/[^0-9a-zA-Z-]/g, ''), start = ms(q.start), end = ms(q.end);
      if (!id || !R_CYC.includes(q.e) || !R_RNG[q.r] || !start || end <= start) return out(400, { ok: false, error: 'bad' });
      sn = { id, e: q.e, r: q.r, start, end, on: true };
      const prev = of.id && of.on && of.id !== id ? { id: of.id, end: Math.min(of.end || now, now) } : of.prev || null; if (prev) sn.prev = prev;
    }
    const ok = await commit([{ update: { name: FS_DOC('meta/raid'), fields: fsv(sn).mapValue.fields } }]); CFG_MEM = null; if (ok) await rankDrop(); /* 시즌을 바꾸면 랭킹 캐시도 바로 새로 */
    return out(ok ? 200 : 502, { ok, season: sn });
  }
  if (b.fb) { /* 피드백 목록(최근 100개) */
    const q = await (await fetch(FS + ':runQuery', { method: 'POST', headers: H, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'feedback' }], orderBy: [{ field: { fieldPath: 't' }, direction: 'DESCENDING' }], limit: 100 } }) })).json();
    const rows = (Array.isArray(q) ? q : []).filter((x) => x.document).map((x) => { const f = {}; Object.entries(x.document.fields || {}).forEach(([k, v]) => { f[k] = dec(v); }); return { id: x.document.name.split('/').pop(), t: f.t || 0, text: f.text || '', page: f.page || '', nick: f.nick || '', uid: String(f.uid || '').slice(0, 6) }; });
    return out(200, { ok: true, rows });
  }
  if (b.fbDel) { const id = String(b.fbDel); if (!/^[a-z0-9]{8,24}$/.test(id)) return out(400, { ok: false, error: 'bad' }); const ok = await commit([{ delete: FS_DOC('feedback/' + id) }]); return out(ok ? 200 : 502, { ok }); }
  if (b.grant) { /* 칩 지급·회수 { grant: { id: 문서ID 앞 6자, d, r } } */
    const gid = String(b.grant.id || ''), dd = Math.floor(+b.grant.d || 0), dr = Math.floor(+b.grant.r || 0);
    if (!/^[A-Za-z0-9]{6,40}$/.test(gid) || (!dd && !dr) || Math.abs(dd) > 1000000 || Math.abs(dr) > 10000) return out(400, { ok: false, error: 'bad' });
    const ids = []; let p2 = '';
    for (let i = 0; i < 20; i++) { const r = await (await fetch(FS + '/users?pageSize=300&mask.fieldPaths=chipsV&mask.fieldPaths=chips' + (p2 ? '&pageToken=' + encodeURIComponent(p2) : ''), { headers: H0 })).json(); (r.documents || []).forEach((d) => { if (d.name.split('/').pop().startsWith(gid)) ids.push(d); }); p2 = r.nextPageToken; if (!p2) break; }
    if (ids.length !== 1) return out(404, { ok: false, error: ids.length ? 'ambiguous' : 'notfound' });
    const d = ids[0], f = d.fields || {}, old = dec(f.chips) || {}, cv = dec(f.chipsV) || { d: Math.max(0, Math.floor(+old.d || 0)), r: Math.max(0, Math.floor(+old.r || 0)) };
    const nv = { d: Math.max(0, (cv.d || 0) + dd), r: Math.max(0, (cv.r || 0) + dr) };
    const ok = await commit([{ update: { name: d.name, fields: { chipsV: fsv(nv) } }, updateMask: { fieldPaths: ['chipsV'] }, currentDocument: { updateTime: d.updateTime } }]);
    return out(ok ? 200 : 409, { ok, chips: nv, error: ok ? undefined : 'busy' });
  }
  return out(400, { ok: false, error: 'bad' });
}

/* ================= 피드백 · 버그 제보 =================
 * 누구나 보낼 수 있음(로그인하면 닉네임이 함께 남음). feedback/<id>에 저장하고 관리 탭에서 읽음. 같은 주소에서 1분에 3건까지 */
const FB_RATE = new Map();
async function feedback(req, env, out) {
  if (!env.FIREBASE_SA) return out(503, { ok: false, error: 'not_ready' });
  let b = {}; try { b = await req.json(); } catch (e) { return out(400, { ok: false, error: 'bad' }); }
  const text = String(b.text || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 1000); if (text.length < 5) return out(400, { ok: false, error: 'short' });
  if (b.hp || (+b.ms > 0 && +b.ms < 2500)) return out(200, { ok: true }); /* 스팸 방지: 사람에겐 안 보이는 칸을 채웠거나 창을 연 지 2.5초 안에 보냄 → 저장하지 않고 성공처럼 응답 */
  { const ip0 = ipOf(req), hsh = text.toLowerCase().replace(/\s+/g, ' ').slice(0, 200); if (!rlHit('fbday:' + ip0, 86400000, 10)) return out(429, { ok: false, error: 'too_many' }); if (!rlHit('fbdup:' + ip0 + ':' + hsh, 3600000, 1)) return out(429, { ok: false, error: 'dup' }); }
  const ip = req.headers.get('CF-Connecting-IP') || '?', now = Date.now(), L = (FB_RATE.get(ip) || []).filter((t) => now - t < 60000); if (L.length >= 3) return out(429, { ok: false, error: 'too_many' }); L.push(now); FB_RATE.set(ip, L); if (FB_RATE.size > 5000) FB_RATE.clear();
  let uid = '', nick = ''; const H0 = await saHead(env);
  const idt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (idt) { try { const lk = await (await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FB_API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: idt }) })).json(); uid = (lk && lk.users && lk.users[0] && lk.users[0].localId) || ''; if (uid) { const ud = await fsGet('users/' + uid, H0); nick = String((ud && (ud.f.nickname || ud.f.username)) || '').slice(0, 24); } } catch (e) { /* 비로그인으로 처리 */ } }
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8))).map((x) => x.toString(16).padStart(2, '0')).join('');
  const r = await fetch(FS_COMMIT, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, H0), body: JSON.stringify({ writes: [{ update: { name: FS_DOC('feedback/' + id), fields: { t: fsv(now), text: fsv(text), page: fsv(String(b.page || '').replace(/[^a-z0-9]/gi, '').slice(0, 20)), uid: fsv(uid), nick: fsv(nick) } } }] }) });
  return out(r.ok ? 200 : 502, { ok: r.ok });
}

/* ================= 아레나 실전기록 공유 =================
 * arena/<uid>: 그 유저가 올린 기록 j(JSON [{w,l,a,t}]), n(판 수), nick(로그인 아이디, 관리자만 봄), ban(차단), at,
 *   남에게 보이는 프로필 nk(닉네임)·pf(니케)·fr(테두리)·pn(1 = 닉네임 그대로, 0 = 가운데를 가림). 아직 안 보낸 유저는 올린 사람 표시가 없음
 *   w 이긴 덱 · l 진 덱(니케 id 5개씩), a 공격한 쪽('w' 이긴 쪽 · 'l' 진 쪽 · '' 모름)
 * GET  /arena                 모든 유저 기록(차단된 유저 제외, 같은 전투는 먼저 올린 유저 것 하나). recs[].u = users[] 번호(올린 유저 {n, pf, fr}). 2분 캐시
 *   다시 읽을 때는 지난번 뒤로 바뀐 유저 문서만 읽음(up = 마지막으로 바뀐 때). 12시간마다 한 번 전체를 다시 읽음. arena 문서를 고칠 때는 꼭 up도 함께 써야 함(commit이 넣음)
 * POST /arena {prof:{pf,fr,pn}} 내 프로필 갱신(기록을 올린 적이 있을 때만 저장). add와 함께 보내면 같이 저장
 * POST /arena {add:[{w,l,a,v}]} 로그인한 유저가 자기 기록 추가(한 번에 100판). v = 읽은 곳('w' 화면 공유·영상, 'i' 이미지), 없으면 안 받음(직접 입력 막기) · {del:['w>l', …]} 자기 기록 삭제 · {wipe:1} 자기 기록 전부 삭제
 * POST /arena {res:[{m,o,y,p,t}]} 로그인한 유저가 추천 덱으로 싸운 결과(m 내 덱 · o 상대 덱 · y 1 이김 0 짐 -1 취소 · p 추천할 때의 이길 확률 · t 유저 기기의 때 = 번호). 한 번에 60개, 하루 200개.
 *   arena/<uid>.rs(JSON, 최근 400개)에 따로 둠 → 등록 랭킹·시즌 보상에는 안 셈. GET /arena의 rs = 유저마다 같은 대진의 이김·짐을 한 번씩만 센 합계 [{m,o,w,l}] · 누구 것인지는 안 내보냄
 * POST /arena {list:1} · {ban:uid} · {unban:uid}   관리자: 유저별 기록(전체) · 그 유저 기록·코멘트 전량 삭제 + 영구 차단 · 차단 해제
 * POST /arena {adel:['w>l', …]} · {awipe:uid}      관리자: 그 전투를 모든 유저에게서 삭제(다시 올라오지 않게 숨김 목록에도) · 그 유저 기록만 전량 삭제
 * arenavotes/_sum: 숨긴 전투 hide(JSON [키]) · 코멘트 수 cn
 * GET  /arena?c=<대상>        코멘트 목록 [{id,t,x,n,pf,fr,o}] 최신순. 대상 = n_<니케> 또는 d_<니케>_…(5명, 정렬). o = 작성자 확인용(작성자만 맞춰 볼 수 있는 값). 1분 캐시
 * POST /arena {cmt:대상, x:'글', prof:{…}} 로그인한 유저의 코멘트(200자, 대상마다 최근 200개) · {cdel:대상, id} 자기 코멘트 삭제(관리자는 모두)
 * arenacmt/<대상>: 코멘트 j(JSON [{id,uid,t,x,n,pf,fr}]) · 코멘트 수는 arenavotes/_sum.cn{대상:수}에 두어 GET /arena와 함께 줌
 * 유저의 쓰기는 ban 필드를 건드리지 않고(updateMask), 읽은 뒤 문서가 바뀌었으면 다시 읽어 씀(updateTime 조건) */
/* ---------- 등록 시즌(14일마다 수요일 05:00, 게임의 스페셜 아레나와 같은 때) ----------
 * 시즌에 등록한 기록 수로 순위를 매겨, 끝나면 싱크칩을 자동 지급(cron 05:00~05:59). 첫 시즌만 2026-12-29 05:00 ~ 2027-01-13 05:00.
 * 화면(js/arena.js)의 순위와 같은 규칙: 같은 전투는 먼저 올린 유저 것, 숨긴 기록·차단된 유저 제외, 같은 수면 같은 등수.
 * users/<uid>.arS = { k 시즌, rk 등수, n 등록 수, d 받은 싱크칩 } (받았다는 표시이자 화면 알림) · meta/arseason = { k 지급을 끝낸 시즌, at, u 인원, d 합계 } */
const ARS_0 = Date.UTC(2026, 11, 28, 20), ARS_1 = Date.UTC(2027, 0, 12, 20), ARS_L = 14 * 86400000;
const arsOf = (t) => (t < ARS_1 ? 1 : 2 + Math.floor((t - ARS_1) / ARS_L)), arsEnd = (k) => ARS_1 + (k - 1) * ARS_L, arsStart = (k) => (k < 2 ? ARS_0 : arsEnd(k - 1));
const ARS_PAY = [[3, 30000], [6, 27000], [10, 24000], [30, 20000], [60, 16000], [90, 12000], [120, 8000], [Infinity, 3000]], arsPay = (rk) => ARS_PAY.find((x) => rk <= x[0])[1];
const arRecs = (j) => { try { const a = JSON.parse(j || '[]'); return Array.isArray(a) ? a.filter((r) => r && Array.isArray(r.w) && Array.isArray(r.l)) : []; } catch (e) { return []; } }, arKey = (r) => r.w.join(',') + '>' + r.l.join(',');
/* 유저 문서들 → 시즌 k 순위 [{ uid, n, rk }] */
function arsRank(L, hide, k) {
  const HS = new Set(hide), best = new Map(), c = new Map(), a = arsStart(k), b = arsEnd(k);
  L.forEach((u) => { if (u.ban) return; arRecs(u.j).forEach((r) => { const q = arKey(r), t = r.t || 0, o = best.get(q); if (!HS.has(q) && (!o || t < o.t)) best.set(q, { t, u }); }); });
  best.forEach(({ t, u }) => { if (u.nk && t >= a && t < b) c.set(u.uid, (c.get(u.uid) || 0) + 1); });
  const A = [...c].map(([uid, n]) => ({ uid, n })).sort((x, y) => y.n - x.n); A.forEach((x, i) => { x.rk = i && A[i - 1].n === x.n ? A[i - 1].rk : i + 1; }); return A;
}
async function arenaSeason(env) {
  if (!env.FIREBASE_SA) return false; const now = Date.now(), k = arsOf(now) - 1; if (k < 1) return false;
  const H = Object.assign({ 'Content-Type': 'application/json' }, await saHead(env)), flat = (d) => { const o = {}; Object.entries(d.fields || {}).forEach(([x, v]) => { o[x] = dec(v); }); o.uid = d.name.split('/').pop(); return o; };
  const mr = await fetch(FS + '/meta/arseason', { headers: H }); if (!mr.ok && mr.status !== 404) throw new Error('read'); if (mr.ok && +flat(await mr.json()).k >= k) return false;
  const L = []; let pt = ''; for (let i = 0; i < 20; i++) { const r = await fetch(FS + '/arena?pageSize=300' + (pt ? '&pageToken=' + encodeURIComponent(pt) : ''), { headers: H }); if (!r.ok) throw new Error('read'); const x = await r.json(); (x.documents || []).forEach((d) => L.push(flat(d))); pt = x.nextPageToken; if (!pt) break; }
  const sr = await fetch(FS + '/arenavotes/_sum', { headers: H }); if (!sr.ok && sr.status !== 404) throw new Error('read'); let hide = []; if (sr.ok) { try { hide = JSON.parse(flat(await sr.json()).hide || '[]'); } catch (e) { throw new Error('read'); } }
  const A = arsRank(L, Array.isArray(hide) ? hide : [], k); let paid = 0, sum = 0;
  for (let i = 0; i < A.length; i += 100) { /* 100명씩: 칩과 '받음' 표시를 한 번에 씀 → 중간에 멈춰도 두 번 주지 않음 */
    const G = A.slice(i, i + 100), br = await fetch(FS + ':batchGet', { method: 'POST', headers: H, body: JSON.stringify({ documents: G.map((x) => FS_DOC('users/' + x.uid)), mask: { fieldPaths: ['chipsV', 'chips', 'chipDay', 'arS'] } }) }); if (!br.ok) throw new Error('read');
    const D = new Map(); (await br.json()).forEach((x) => { if (x.found) D.set(x.found.name.split('/').pop(), x.found); }); const writes = [];
    G.forEach((x) => { const d = D.get(x.uid); if (!d) return; const f = flat(d), pay = arsPay(x.rk); if (f.arS && +f.arS.k >= k) { paid++; sum += +f.arS.d || 0; return; } paid++; sum += pay;
      const old = f.chips || {}, cv = f.chipsV || { d: Math.max(0, Math.floor(+old.d || 0)), r: Math.max(0, Math.floor(+old.r || 0)) };
      writes.push({ update: { name: d.name, fields: { chipsV: fsv({ d: (cv.d || 0) + pay, r: cv.r || 0 }), chipDay: fsv(dayUse(f, 'as', 0, 0, pay, 0)), arS: fsv({ k, rk: x.rk, n: x.n, d: pay }) } }, updateMask: { fieldPaths: ['chipsV', 'chipDay', 'arS'] }, currentDocument: { updateTime: d.updateTime } }); });
    if (writes.length) { const w = await fetch(FS_COMMIT, { method: 'POST', headers: H, body: JSON.stringify({ writes }) }); if (!w.ok) throw new Error('write'); }
  }
  const w = await fetch(FS + '/meta/arseason', { method: 'PATCH', headers: H, body: JSON.stringify({ fields: { k: fsv(k), at: fsv(now), u: fsv(paid), d: fsv(sum) } }) }); if (!w.ok) throw new Error('write'); return true;
}
const ARENA_TTL = 120000, ARENA_FULL = 43200000, ARENA_BACK = 120000; /* 목록 캐시 2분 · 전체 다시 읽기 12시간 · 겹쳐 읽는 시간(커밋이 늦은 것 대비) */
let ARENA_ST = null; /* { t 읽은 때, full 전체를 읽은 때, L 유저 문서들 } */
let ARENA_MEM = null;
const CMT_ID = /^(n_c[0-9A-Za-z]{1,16}|d_c[0-9A-Za-z]{1,16}(_c[0-9A-Za-z]{1,16}){4})$/, cmtKey = (id) => new Request('https://cache.dorosync/arena/c1/' + id);
const ARENA_KEY = () => new Request('https://cache.dorosync/arena/v1');
const ARENA_STK = () => new Request('https://cache.dorosync/arena/st1');
const arenaDrop = async () => { ARENA_MEM = null; try { await caches.default.delete(ARENA_KEY()); } catch (e) { /* 캐시 없음 */ } };
async function arena(req, env, out) {
  if (!env.FIREBASE_SA) return out(503, { ok: false, error: 'not_ready' });
  const parse = (j) => { try { const a = JSON.parse(j || '[]'); return Array.isArray(a) ? a.filter((r) => r && Array.isArray(r.w) && Array.isArray(r.l)) : []; } catch (e) { return []; } };
  const resOf = (j) => { try { const a = JSON.parse(j || '[]'); return Array.isArray(a) ? a.filter((r) => r && Array.isArray(r.m) && Array.isArray(r.o)) : []; } catch (e) { return []; } };
  const keyOf = (r) => r.w.join(',') + '>' + r.l.join(',');
  const head = async () => Object.assign({ 'Content-Type': 'application/json' }, await saHead(env));
  /* 읽기 실패(429·5xx)를 '기록 없음'으로 보지 않도록, 실패하면 예외 */
  const all = async (H) => { const L = []; let pt = ''; for (let i = 0; i < 20; i++) { const res = await fetch(FS + '/arena?pageSize=300' + (pt ? '&pageToken=' + encodeURIComponent(pt) : ''), { headers: H }); if (!res.ok) throw new Error('read'); const r = await res.json(); (r.documents || []).forEach((d) => { const o = {}; Object.entries(d.fields || {}).forEach(([k, v]) => { o[k] = dec(v); }); o.uid = d.name.split('/').pop(); L.push(o); }); pt = r.nextPageToken; if (!pt) break; } return L; };
  /* 모든 유저 문서: 가지고 있는 것에 그 뒤 바뀐 문서만 더함 → 유저가 늘어도 읽기 수가 늘지 않음 */
  const allNew = async (H) => {
    const now = Date.now(); if (!ARENA_ST) { try { const c = await caches.default.match(ARENA_STK()); if (c) { const s = await c.json(); if (s && Array.isArray(s.L)) ARENA_ST = s; } } catch (e) { /* 캐시 없음 */ } }
    let S = ARENA_ST; if (!S || now - S.full > ARENA_FULL) S = { t: now, full: now, L: await all(H) };
    else {
      const res = await fetch(FS + ':runQuery', { method: 'POST', headers: H, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'arena' }], where: { fieldFilter: { field: { fieldPath: 'up' }, op: 'GREATER_THAN', value: { integerValue: String(S.t - ARENA_BACK) } } } } }) }); if (!res.ok) throw new Error('read');
      const m = new Map(S.L.map((u) => [u.uid, u])); (await res.json()).forEach((x) => { if (!x.document) return; const o = {}; Object.entries(x.document.fields || {}).forEach(([k, v]) => { o[k] = dec(v); }); o.uid = x.document.name.split('/').pop(); m.set(o.uid, o); }); S = { t: now, full: S.full, L: [...m.values()] };
    }
    ARENA_ST = S; try { await caches.default.put(ARENA_STK(), new Response(JSON.stringify(S), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=43200' } })); } catch (e) { /* 캐시 저장 실패는 무시 */ }
    return S.L;
  };
  const one = async (H, id, col) => { const res = await fetch(FS + '/' + (col || 'arena') + '/' + id, { headers: H }); if (res.status === 404) return null; if (!res.ok) throw new Error('read'); const d = await res.json(), f = {}; Object.entries(d.fields || {}).forEach(([k, v]) => { f[k] = dec(v); }); return { updateTime: d.updateTime, f }; };
  const arr = (j) => { try { const a = JSON.parse(j || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const wr = (path, fields, cur) => ({ update: { name: FS_DOC(path), fields: fsv(fields).mapValue.fields }, updateMask: { fieldPaths: Object.keys(fields) }, currentDocument: cur ? { updateTime: cur.updateTime } : { exists: false } });
  const multi = async (H, writes) => (await fetch(FS_COMMIT, { method: 'POST', headers: H, body: JSON.stringify({ writes }) })).status;
  /* 숨긴 전투 목록을 읽고 → 더하고 → 그 사이 안 바뀌었을 때만 씀 */
  const hideAdd = async (H, D) => { for (let t = 0; t < 5; t++) { const sm = await one(H, '_sum', 'arenavotes'), h = arr(sm && sm.f.hide), n0 = h.length; D.forEach((k) => { if (h.indexOf(k) < 0) h.push(k); }); if (h.length === n0) return 200; if (h.length > 3000) h.splice(0, h.length - 3000); const st = await multi(H, [wr('arenavotes/_sum', { hide: JSON.stringify(h) }, sm)]); if (st === 200 || (st !== 400 && st !== 409)) return st; await new Promise((res) => setTimeout(res, 60 + Math.random() * 200)); } return 409; };
  /* 기록 옆에 보일 프로필. 닉네임은 계정에 저장된 인게임 닉네임만 쓰고, 없으면 가린 아이디 */
  const profOf = async (H, id, b) => { const d = await one(H, id, 'users'), f = (d && d.f) || {}, nk = String(f.nickname || '').slice(0, 24), pp = pfFrOf(b && typeof b === 'object' ? b : {}, f.raidFrames); return { nk: nk || maskNick(String(f.username || '').slice(0, 24)), pf: pp[0], fr: String(pp[1] || ''), pn: nk && +b.pn ? 1 : 0 }; };
  const pubOf = (u) => ({ n: u.pn ? u.nk : maskNick(u.nk), pf: u.pf || '', fr: u.fr || '' });
  const commit = async (H, id, f0, m0, pre, fields = Object.assign({ up: Date.now() }, f0), mask = m0.concat('up')) => (await fetch(FS_COMMIT, { method: 'POST', headers: H, body: JSON.stringify({ writes: [Object.assign({ update: { name: FS_DOC('arena/' + id), fields: fsv(fields).mapValue.fields }, updateMask: { fieldPaths: mask } }, pre ? { currentDocument: pre } : {})] }) })).status;
  /* 코멘트: uid는 밖으로 내보내지 않음. o = sha256(uid|코멘트 id) 앞 16자 → 본인 브라우저만 자기 글인지 알 수 있음 */
  const cmtOut = async (L) => Promise.all(L.slice().reverse().map(async (c) => ({ id: c.id, t: c.t, x: c.x, n: c.n || '', pf: c.pf || '', fr: c.fr || '', o: [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(c.uid + '|' + c.id)))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('') })));
  const cmtPut = async (id, L) => { const b = JSON.stringify({ ok: true, c: await cmtOut(L) }); try { await caches.default.put(cmtKey(id), new Response(b, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=60' } })); } catch (e) { /* 캐시 없음 */ } return b; };
  /* 코멘트 문서와 개수(_sum.cn)를 한 번에 씀. fn(목록)이 새 목록을 돌려줌(null이면 그대로) */
  const cmtEdit = async (H, id, fn) => { for (let t = 0; t < 4; t++) { const cur = await one(H, id, 'arenacmt'), L = fn(arr(cur && cur.f.j)); if (!L) return null; const st = await multi(H, [wr('arenacmt/' + id, { j: JSON.stringify(L), up: Date.now() }, cur), { update: { name: FS_DOC('arenavotes/_sum'), fields: { cn: { mapValue: { fields: L.length ? { [id]: { integerValue: String(L.length) } } : {} } } } }, updateMask: { fieldPaths: ['cn.`' + id + '`'] } }]); if (st === 200) return L; if (st !== 400 && st !== 409) throw new Error('save'); await new Promise((res) => setTimeout(res, 60 + Math.random() * 200)); } throw new Error('busy'); };
  if (req.method === 'GET' && new URL(req.url).searchParams.has('c')) {
    const id = String(new URL(req.url).searchParams.get('c')); if (!CMT_ID.test(id)) return out(400, { ok: false, error: 'bad' });
    try { const c = await caches.default.match(cmtKey(id)); if (c) return out(200, await c.text(), { 'X-Cache': 'HIT' }); } catch (e) { /* 캐시 없음 */ }
    if (!rlHit('arc:' + ipOf(req), 60000, 60)) return out(429, { ok: false, error: 'rate' });
    try { const d = await one(await head(), id, 'arenacmt'); return out(200, await cmtPut(id, arr(d && d.f.j))); } catch (e) { return out(502, { ok: false, error: 'read' }); }
  }
  if (req.method === 'GET') {
    const now = Date.now(); if (ARENA_MEM && now - ARENA_MEM.t < ARENA_TTL) return out(200, ARENA_MEM.b, { 'X-Cache': 'MEM' });
    try { const c = await caches.default.match(ARENA_KEY()); if (c) { const t = +c.headers.get('X-T') || 0; if (now - t < ARENA_TTL) { ARENA_MEM = { t, b: await c.text() }; return out(200, ARENA_MEM.b, { 'X-Cache': 'HIT' }); } } } catch (e) { /* 캐시 없음 */ }
    let L, sm; const f0 = (ARENA_ST || {}).full; try { const H = await head(); [L, sm] = await Promise.all([allNew(H), one(H, '_sum', 'arenavotes')]); } catch (e) { return ARENA_MEM ? out(200, ARENA_MEM.b) : out(502, { ok: false, error: 'read' }); } /* 못 읽으면 지난 결과, 없으면 오류(빈 목록을 저장해 두지 않음) */
    const hide = arr(sm && sm.f.hide), HS = new Set(hide), best = new Map(), users = [], uix = new Map();
    L.forEach((u) => { if (u.ban) return; parse(u.j).forEach((r) => { const k = keyOf(r), t = r.t || 0, o = best.get(k); if (!HS.has(k) && (!o || t < o.t)) best.set(k, { r, t, u }); }); });
    const uOf = (u) => { if (!u.nk) return -1; if (!uix.has(u.uid)) { uix.set(u.uid, users.length); users.push(pubOf(u)); } return uix.get(u.uid); };
    const recs = [...best.values()].map(({ r, t, u }) => { const o = { w: r.w, l: r.l, a: r.a || '', t }, i = uOf(u); if (i >= 0) o.u = i; return o; });
    const RS = new Map(); L.forEach((u) => { if (u.ban) return; const mine = new Set(); resOf(u.rs).forEach((r) => { if (r.y !== 0 && r.y !== 1) return; const k = r.m.join(',') + '>' + r.o.join(','), q = k + r.y; if (mine.has(q)) return; mine.add(q); const x = RS.get(k) || { m: r.m, o: r.o, w: 0, l: 0, t: 0 }; if (r.y) x.w++; else x.l++; x.t = Math.max(x.t, r.t || 0); RS.set(k, x); }); });
    const rs = [...RS.values()].sort((a, b) => b.t - a.t).slice(0, 1000).map((x) => ({ m: x.m, o: x.o, w: x.w, l: x.l }));
    ARENA_MEM = { t: now, b: JSON.stringify({ ok: true, recs, users, hide, rs, cn: (sm && sm.f.cn) || {} }) }; /* 글자로 두어 캐시에서 줄 때 다시 풀고 묶지 않음 */
    try { await caches.default.put(ARENA_KEY(), new Response(ARENA_MEM.b, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=120', 'X-T': String(now) } })); } catch (e) { /* 캐시 저장 실패는 무시 */ }
    return out(200, ARENA_MEM.b, { 'X-Cache': ARENA_ST.full === now || (f0 !== ARENA_ST.full && ARENA_ST.full === ARENA_ST.t) ? 'FULL' : 'PART' }); /* FULL = 유저 문서 전체를 읽음, PART = 바뀐 것만 읽음 */
  }
  if (req.method !== 'POST') return out(405, { ok: false, error: 'method' });
  if (!rlHit('arena:' + ipOf(req), 60000, 40)) return out(429, { ok: false, error: 'rate' });
  const idt = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!idt) return out(401, { ok: false, error: 'login' });
  let lk = null; try { lk = await (await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FB_API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: idt }) })).json(); } catch (e) { return out(502, { ok: false, error: 'auth' }); }
  const uid = lk && lk.users && lk.users[0] && lk.users[0].localId; if (!uid) return out(401, { ok: false, error: 'login' });
  if (!rlHit('arena:u:' + uid, 60000, 30)) return out(429, { ok: false, error: 'rate' });
  let body = null; try { body = await req.json(); } catch (e) { /* 아래에서 거름 */ }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return out(400, { ok: false, error: 'bad' });
  const H = await head(), okId = (x) => typeof x === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(x), now = Date.now();
  try {
    if (body.list || body.ban || body.unban || body.adel || body.awipe) {
      if (!ADMIN_UIDS.includes(uid)) return out(403, { ok: false, error: 'admin' });
      if (body.list) return out(200, { ok: true, users: (await all(H)).map((u) => ({ uid: u.uid, nick: String(u.nick || '').slice(0, 24), recs: parse(u.j), rs: resOf(u.rs).filter((r) => r.y >= 0).map((r) => [r.y, r.p, r.t]), ban: !!u.ban, at: Number(u.at) || 0 })) });
      if (body.adel) {
        const D = new Set((Array.isArray(body.adel) ? body.adel : []).filter((x) => typeof x === 'string' && x.length < 500).slice(0, 200)); if (!D.size) return out(400, { ok: false, error: 'bad' });
        let st = await hideAdd(H, D), removed = 0; if (st !== 200) return out(502, { ok: false, error: 'save' });
        for (const u of await all(H)) { if (!parse(u.j).some((r) => D.has(keyOf(r)))) continue;
          for (let t = 0; t < 3; t++) { const cur = await one(H, u.uid); if (!cur) break; const a = parse(cur.f.j), b = a.filter((r) => !D.has(keyOf(r))); st = await commit(H, u.uid, { j: JSON.stringify(b), n: b.length }, ['j', 'n'], { updateTime: cur.updateTime }); if (st === 200) { removed += a.length - b.length; break; } } if (st !== 200) return out(502, { ok: false, error: 'save' }); }
        await arenaDrop(); return out(200, { ok: true, removed });
      }
      const tid = body.ban || body.unban || body.awipe; if (!okId(tid)) return out(400, { ok: false, error: 'bad' });
      if (body.ban) { /* 그 유저의 코멘트도 삭제 */
        let pt = ''; do { const res = await fetch(FS + '/arenacmt?pageSize=300' + (pt ? '&pageToken=' + encodeURIComponent(pt) : ''), { headers: H }); if (!res.ok) return out(502, { ok: false, error: 'read' }); const j = await res.json();
          for (const d of j.documents || []) { const id = d.name.split('/').pop(); if (!arr(d.fields && d.fields.j ? dec(d.fields.j) : '').some((c) => c.uid === tid)) continue; const L = await cmtEdit(H, id, (a) => a.filter((c) => c.uid !== tid)); await cmtPut(id, L); } pt = j.nextPageToken; } while (pt);
      }
      const st = body.awipe ? await commit(H, tid, { j: '[]', n: 0, rs: '[]' }, ['j', 'n', 'rs']) : body.ban ? await commit(H, tid, { j: '[]', n: 0, rs: '[]', ban: true, at: now }, ['j', 'n', 'rs', 'ban', 'at']) : await commit(H, tid, { ban: false, at: now }, ['ban', 'at']);
      await arenaDrop(); return out(st === 200 ? 200 : 502, { ok: st === 200 });
    }
    const okTok = (x) => typeof x === 'string' && x.length >= 1 && x.length <= 40 && !/[<>"'\\,&|]/.test(x) && x !== '__proto__';
    const okDeck = (d) => Array.isArray(d) && d.length === 5 && d.every(okTok) && new Set(d).size === 5;
    if (Array.isArray(body.res)) { /* 추천 덱으로 싸운 결과 */
      const P = body.res.slice(0, 60).filter((r) => r && okDeck(r.m) && okDeck(r.o) && (r.y === 0 || r.y === 1 || r.y === -1) && Number.isInteger(r.t) && r.t > now - 90 * 86400000 && r.t < now + 600000).map((r) => ({ m: r.m, o: r.o, y: r.y, p: Math.max(0, Math.min(100, Math.round(+r.p) || 0)), t: r.t }));
      if (!P.length) return out(200, { ok: true, res: 0 });
      for (let t = 0; t < 3; t++) {
        const cur = await one(H, uid), f = (cur && cur.f) || {}; if (f.ban) return out(403, { ok: false, error: 'ban' }); const M = new Map(resOf(f.rs).map((r) => [r.t, r])); let left = 200 - [...M.values()].filter((r) => r.t > now - 86400000).length;
        P.forEach((r) => { if (r.y < 0) M.delete(r.t); else if (M.has(r.t) || left-- > 0) M.set(r.t, r); }); const L = [...M.values()].sort((a, b) => a.t - b.t).slice(-400);
        const st = await commit(H, uid, { rs: JSON.stringify(L) }, ['rs'], cur ? { updateTime: cur.updateTime } : { exists: false }); if (st === 200) return out(200, { ok: true, res: P.length }); if (st !== 400 && st !== 409) return out(502, { ok: false, error: 'save' });
      }
      return out(409, { ok: false, error: 'busy' });
    }
    if (body.cmt != null) {
      const id = String(body.cmt), x = String(body.x == null ? '' : body.x).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!CMT_ID.test(id) || (id[0] === 'd' && id.slice(2).split('_').sort().join('_') !== id.slice(2)) || !x || Array.from(x).length > 200) return out(400, { ok: false, error: 'bad' });
      if (!rlHit('arcm:' + uid, 60000, 5) || !rlHit('arcd:' + uid, 86400000, 100)) return out(429, { ok: false, error: 'rate' });
      const [mine, sm] = await Promise.all([one(H, uid), one(H, '_sum', 'arenavotes')]); if (mine && mine.f.ban) return out(403, { ok: false, error: 'ban' });
      const cn = (sm && sm.f.cn) || {}; if (!cn[id] && Object.keys(cn).length >= 4000) return out(409, { ok: false, error: 'full' });
      const p = pubOf(Object.assign({ uid }, await profOf(H, uid, body.prof || {}))), c = { id: now.toString(36) + Math.random().toString(36).slice(2, 7), uid, t: now, x, n: p.n, pf: p.pf, fr: p.fr };
      let dup = false; const L = await cmtEdit(H, id, (a) => { dup = a.slice(-20).some((y) => y.uid === uid && y.x === x); return dup ? null : a.concat(c).slice(-200); }); if (dup) return out(409, { ok: false, error: 'dup' });
      await arenaDrop(); return out(200, await cmtPut(id, L));
    }
    if (body.cdel != null) {
      const id = String(body.cdel), adm = ADMIN_UIDS.includes(uid); if (!CMT_ID.test(id) || !okId(body.id)) return out(400, { ok: false, error: 'bad' });
      let no = ''; const L = await cmtEdit(H, id, (a) => { const c = a.find((y) => y.id === body.id); no = !c ? 'gone' : c.uid !== uid && !adm ? 'own' : ''; return no ? null : a.filter((y) => y !== c); }); if (no) return out(no === 'own' ? 403 : 404, { ok: false, error: no });
      await arenaDrop(); return out(200, await cmtPut(id, L));
    }
    if (body.prof && !Array.isArray(body.add) && !Array.isArray(body.del) && !body.wipe) { /* 프로필만 갱신 */
      const cur = await one(H, uid); if (!cur || cur.f.ban) return out(200, { ok: true, set: 0 });
      const p = await profOf(H, uid, body.prof); if (Object.keys(p).every((k) => String(cur.f[k] == null ? '' : cur.f[k]) === String(p[k]))) return out(200, { ok: true, set: 0 });
      const st = await commit(H, uid, p, Object.keys(p), { exists: true }); if (st !== 200) return out(502, { ok: false, error: 'save' }); await arenaDrop(); return out(200, { ok: true, set: 1 });
    }
    if (Array.isArray(body.add) && body.add.some((r) => !r || (r.v !== 'w' && r.v !== 'i'))) return out(400, { ok: false, error: 'src' }); /* 화면·이미지에서 읽은 기록만 */
    const PR = body.prof && Array.isArray(body.add) ? await profOf(H, uid, body.prof) : {};
    const hid = Array.isArray(body.add) ? new Set(arr(((await one(H, '_sum', 'arenavotes')) || { f: {} }).f.hide)) : null;
    for (let t = 0; t < 3; t++) { /* 읽고 → 고치고 → 그 사이 안 바뀌었을 때만 씀 */
      const cur = await one(H, uid), f = (cur && cur.f) || {};
      if (f.ban) return out(403, { ok: false, error: 'ban' });
      let recs = parse(f.j); const have = new Set(recs.map(keyOf)), gone = new Map(arr(f.dl)); let added = 0, removed = 0; /* dl = 지운 기록의 처음 등록 시각. 지웠다 다시 올려도 새 등록으로 세지 않음 */
      const bury = (r) => { const q = keyOf(r); gone.delete(q); gone.set(q, r.t || 0); };
      if (body.wipe) { removed = recs.length; recs.forEach(bury); recs = []; }
      if (Array.isArray(body.add)) body.add.slice(0, 100).forEach((r) => { if (!r || !okDeck(r.w) || !okDeck(r.l)) return; const x = { w: r.w, l: r.l, a: r.a === 'w' || r.a === 'l' ? r.a : '', t: now }, k = keyOf(x); if (have.has(k) || hid.has(k) || recs.length >= 5000) return; if (gone.has(k)) x.t = gone.get(k) || now; have.add(k); recs.push(x); added++; });
      if (Array.isArray(body.del)) { const D = new Set(body.del.filter((x) => typeof x === 'string').slice(0, 200)), n0 = recs.length; recs = recs.filter((r) => { if (!D.has(keyOf(r))) return true; bury(r); return false; }); removed += n0 - recs.length; }
      if (!added && !removed) return out(200, { ok: true, added: 0, removed: 0, n: recs.length });
      const DL = removed ? { dl: JSON.stringify([...gone].slice(-1500)) } : {}, st = await commit(H, uid, Object.assign({ j: JSON.stringify(recs), n: recs.length, nick: String(body.nick || f.nick || '').slice(0, 24), at: now }, PR, DL), ['j', 'n', 'nick', 'at'].concat(Object.keys(PR), Object.keys(DL)), cur ? { updateTime: cur.updateTime } : { exists: false });
      if (st === 200) return out(200, { ok: true, added, removed, n: recs.length }); /* 다른 유저에게는 2분 캐시가 지난 뒤 보임 */
      if (st !== 400 && st !== 409) return out(502, { ok: false, error: 'save' });
    }
    return out(409, { ok: false, error: 'busy' });
  } catch (e) { return out(502, { ok: false, error: e && e.message === 'busy' ? 'busy' : 'read' }); }
}
