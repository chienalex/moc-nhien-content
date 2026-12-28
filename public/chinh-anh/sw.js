/* Service worker: lưu toàn bộ app vào máy để dùng khi không có mạng. Đổi VERSION mỗi lần cập nhật code. */
const VERSION = 'chinh-anh-v18';
const ASSETS = ['./', './index.html', './style.css', './imaging.js', './body.js', './detect-worker.js', './app.js', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png',
  './fonts/be-vietnam-pro-latin-800-normal.woff2', './fonts/be-vietnam-pro-latin-ext-800-normal.woff2', './fonts/be-vietnam-pro-vietnamese-800-normal.woff2', './fonts/dancing-script-latin-700-normal.woff2', './fonts/dancing-script-latin-ext-700-normal.woff2', './fonts/dancing-script-vietnamese-700-normal.woff2', './fonts/fonts.css', './fonts/lobster-latin-400-normal.woff2', './fonts/lobster-latin-ext-400-normal.woff2', './fonts/lobster-vietnamese-400-normal.woff2', './fonts/oswald-latin-700-normal.woff2', './fonts/oswald-latin-ext-700-normal.woff2', './fonts/oswald-vietnamese-700-normal.woff2', './fonts/pacifico-latin-400-normal.woff2', './fonts/pacifico-latin-ext-400-normal.woff2', './fonts/pacifico-vietnamese-400-normal.woff2', './fonts/playfair-display-latin-700-normal.woff2', './fonts/playfair-display-latin-ext-700-normal.woff2', './fonts/playfair-display-vietnamese-700-normal.woff2'];

self.addEventListener('install', (e) => {
  // cache: 'reload' = luôn lấy file mới từ máy chủ, không dùng bản cũ trong bộ nhớ đệm HTTP của trình duyệt
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('chinh-anh-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Ưu tiên bản trong máy (chạy ngay cả khi offline), đồng thời cập nhật ngầm khi có mạng.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const net = fetch(req, { cache: 'no-cache' })
        .then((res) => { if (res.ok) cache.put(req, res.clone()); return res; })
        .catch(() => hit);
      return hit || net;
    })
  );
});
