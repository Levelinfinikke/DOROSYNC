/* 안드로이드 앱(홈 화면에 추가)의 '공유' 목록에서 받은 스크린샷·녹화를 아레나 탭으로 넘김.
   그 요청 하나만 처리하고, 나머지 요청은 건드리지 않음(페이지를 저장해 두지 않으므로 새 버전이 늦게 보이는 일도 없음) */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'POST' || u.origin !== location.origin || !u.pathname.endsWith('/share-arena')) return;
  e.respondWith((async () => {
    const to = new URL('./?shot=1#arena', self.registration.scope).href;
    try {
      const L = (await e.request.formData()).getAll('shot').filter((f) => f && f.size), c = await caches.open('doro-share');
      for (const k of await c.keys()) await c.delete(k);
      await Promise.all(L.slice(0, 20).map((f, i) => c.put('share-' + i, new Response(f, { headers: { 'Content-Type': f.type || 'image/png' } }))));
    } catch (x) { /* 못 받으면 탭만 엶 */ }
    return Response.redirect(to, 303);
  })());
});
