const C = 'winlog-v12';
const CORE = ['./', 'index.html', 'logic.js', 'manifest.webmanifest'];
const OPT = ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const fresh = u => new Request(u, { cache: 'reload' }); // ブラウザのHTTPキャッシュを使わず取得

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C);
  await c.addAll(CORE.map(fresh));                          // 必須ファイル（無ければインストール失敗）
  await Promise.allSettled(OPT.map(u => c.add(fresh(u))));  // アイコンは無くても失敗させない
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())
));

// ネット優先：オンラインなら常に最新を取得。オフライン／3秒応答なしのときだけキャッシュを使う。
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const net = fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); }
    return r;
  });
  const cached = () => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('./'));
  e.respondWith(Promise.race([net, new Promise((_, no) => setTimeout(no, 3000))]).catch(cached));
});