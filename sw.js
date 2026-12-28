/* ① 안드로이드 앱(홈 화면에 추가)의 '공유' 목록에서 받은 스크린샷·녹화를 아레나 탭으로 넘김
   ② 그림·스크립트·스타일은 받아 둔 것을 바로 쓰고, 뒤에서 새것을 받아 바꿔 둠(다시 올 때 빠름).
      첫 페이지(index.html)는 저장하지 않으므로 새 버전(?v=)은 늦지 않게 보임 */
const C = 'doro-files-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const mine = (u) => u.origin === location.origin && /\/(js|css|assets|portraits|vendor)\//.test(u.pathname);
async function fresh(q, u) {
  const r = await fetch(q); if (r.status !== 200 || r.type !== 'basic') return r;
  const copy = r.clone(), c = await caches.open(C);
  await c.put(q.url, copy);
  if (u.search) for (const k of await c.keys(q.url, { ignoreSearch: true })) if (k.url !== q.url) await c.delete(k); /* 같은 파일의 옛 버전은 지움 */
  return r;
}
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method === 'GET') {
    if (!mine(u) || q.headers.has('range') || q.cache === 'no-store' || q.cache === 'reload') return;
    e.respondWith((async () => {
      let hit; try { hit = await (await caches.open(C)).match(q.url); } catch (x) { /* 저장소를 못 쓰면 그냥 받음 */ }
      if (!hit) { try { return await fresh(q, u); } catch (x) { return fetch(q); } }
      e.waitUntil(fresh(q, u).catch(() => {}));
      return hit;
    })());
    return;
  }
  if (q.method !== 'POST' || u.origin !== location.origin || !u.pathname.endsWith('/share-arena')) return;
  e.respondWith((async () => {
    const to = new URL('./?shot=1#arena', self.registration.scope).href;
    try {
      const L = (await q.formData()).getAll('shot').filter((f) => f && f.size), c = await caches.open('doro-share');
      for (const k of await c.keys()) await c.delete(k);
      await Promise.all(L.slice(0, 20).map((f, i) => c.put('share-' + i, new Response(f, { headers: { 'Content-Type': f.type || 'image/png' } }))));
    } catch (x) { /* 못 받으면 탭만 엶 */ }
    return Response.redirect(to, 303);
  })());
});
