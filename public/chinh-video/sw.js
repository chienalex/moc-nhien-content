/* Service worker: lưu toàn bộ app vào máy để dùng khi không có mạng.
   Mỗi lần cập nhật code: tăng V ở đây và mọi ?v=, data-v trong index.html cho bằng nhau (npm test có kiểm tra).
   Số ?v= giúp vượt qua bộ nhớ đệm OneShield của hosting, vốn giữ file .js, .css cũ một thời gian sau khi cập nhật. */
const V = 18;
const VERSION = `chinh-video-v${V}`;
const FONTS = '../chinh-anh/fonts/';
const ASSETS = ['./', ...['style.css', 'transitions.js', 'render.js', 'export.js', 'gallery.js', 'app.js'].map((f) => `./${f}?v=${V}`), './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png',
  './vendor/mediabunny.js', './vendor/aac-encoder.js', './vendor/aac-encoder.worker.js', `${FONTS}fonts.css`,
  ...['be-vietnam-pro-800', 'dancing-script-700', 'lobster-400', 'oswald-700', 'pacifico-400', 'playfair-display-700'].flatMap((f) => {
    const i = f.lastIndexOf('-');
    return ['latin', 'latin-ext', 'vietnamese'].map((s) => `${FONTS}${f.slice(0, i)}-${s}${f.slice(i)}-normal.woff2`);
  })];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('chinh-video-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Dùng bản trong máy; các file luôn cùng một phiên bản, chỉ đổi khi VERSION đổi.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || fetch(req)));
});
