// Điểm khởi chạy (cPanel "Setup Node.js App" của iNET dùng file này làm Application startup file).
require('dotenv').config();

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const { site, industries, services, steps, promises, homeFaqs, findService } = require('./src/data');
const { validateLead, sendToSheet } = require('./src/leads');
const { voices, sampleText, maxChars, voiceFaqs } = require('./src/giong-doc');
const photoApp = require('./src/chinh-anh');
const { icon } = require('./src/icons');

const app = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1);
app.disable('x-powered-by');

// App chỉnh ảnh (/chinh-anh) nhận diện cơ thể bằng WebAssembly nên cũng cần 'wasm-unsafe-eval'.
// Trang giọng đọc chạy AI bằng WebAssembly trong Web Worker nên cần nới CSP; các trang khác giữ nguyên.
// App chỉnh video (/chinh-video) phát video từ bộ nhớ máy (blob:) và nén tiếng bằng WebAssembly.
const security = (tts, wasm = false, video = false) =>
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https://www.facebook.com', ...(video ? ['blob:'] : [])],
        scriptSrc: ["'self'", 'https://connect.facebook.net', ...(tts || wasm ? ["'wasm-unsafe-eval'"] : [])],
        ...(tts || video ? { workerSrc: ["'self'", 'blob:'], mediaSrc: ["'self'", 'blob:'] } : {}),
        connectSrc: ["'self'", 'https://www.facebook.com', 'https://connect.facebook.net'],
        formAction: ["'self'"],
        upgradeInsecureRequests: isProd ? [] : null,
      },
    },
    // Cùng với COOP mặc định của helmet, header này cho phép chạy đa luồng (tạo giọng nhanh hơn).
    crossOriginEmbedderPolicy: tts ? { policy: 'credentialless' } : false,
  });
const pageSecurity = security(false);
const ttsSecurity = security(true);
const photoSecurity = security(false, true);
const videoSecurity = security(false, true, true);
app.use((req, res, next) =>
  (/^\/(giong-doc|tts)(\/|$)/.test(req.path) ? ttsSecurity : /^\/chinh-anh(\/|$)/.test(req.path) ? photoSecurity : /^\/chinh-video(\/|$)/.test(req.path) ? videoSecurity : pageSecurity)(req, res, next));
app.use(compression());
app.use(express.urlencoded({ extended: true, limit: '20kb' }));
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: isProd ? '7d' : 0 }));
// Phần chạy AI của trang giọng đọc phải nằm ngoài thư mục public: hosting (LiteSpeed) trả thẳng tệp trong public,
// không kèm header COEP và sai kiểu tệp .mjs, nên trình duyệt sẽ chặn worker.
// Đường dẫn worker không có đuôi .js: OneShield lưu đệm theo đuôi tệp và làm mất header COEP trong bản lưu.
app.get('/giong-doc/may/worker', (req, res) => {
  res.set('Cache-Control', 'private, no-cache');
  res.type('js').sendFile(path.join(__dirname, 'tts', 'worker.js'), { cacheControl: false });
});
// Bộ giọng cũng đi qua app để luôn tải được từng khúc (Range); hosting trả thẳng thì bỏ qua Range.
app.use('/giong-doc/may/model', express.static(path.join(__dirname, 'public', 'tts', 'model'), { maxAge: isProd ? '7d' : 0 }));
app.use('/giong-doc/may', express.static(path.join(__dirname, 'tts'), { maxAge: isProd ? '7d' : 0 }));

app.locals.site = site;
app.locals.services = services;
app.locals.industries = industries;
app.locals.year = new Date().getFullYear();
app.locals.icon = icon;

app.use((req, res, next) => {
  res.locals.path = req.path;
  res.locals.canonical = site.url.replace(/\/$/, '') + req.path;
  next();
});

app.get('/', (req, res) => {
  res.render('pages/home', {
    title: `${site.name} — Content & quảng cáo Facebook cho người bán hàng online`,
    description: site.description,
    steps,
    promises,
    faqs: homeFaqs,
  });
});

app.get('/dich-vu/:slug', (req, res, next) => {
  const service = findService(req.params.slug);
  if (!service) return next();
  res.render('pages/service', {
    title: `${service.name} | ${site.name}`,
    description: `${service.short} Đăng ký tư vấn miễn phí cùng ${site.name}.`,
    service,
    steps,
    faqs: service.faqs,
  });
});

app.get('/giong-doc', (req, res) => {
  res.render('pages/giong-doc', {
    title: `Giọng đọc AI tiếng Việt miễn phí | ${site.name}`,
    description: 'Chuyển văn bản thành giọng đọc tiếng Việt miễn phí: 10 giọng nam nữ, tự đọc số tiền, số điện thoại, tải file âm thanh để ghép video quảng cáo.',
    voices,
    sampleText,
    maxChars,
    faqs: voiceFaqs,
  });
});

app.get(photoApp.slug, (req, res) => {
  res.render('pages/chinh-anh', {
    title: `App chỉnh sửa ảnh trên điện thoại miễn phí, chạy offline | ${site.name}`,
    description: 'App Mộc Photo của Mộc Nhiên cho Android và trình duyệt: làm trắng da, xóa mụn, chỉnh dáng tự động, chèn chữ và logo, ghép ảnh. Miễn phí, chạy offline, ảnh không rời khỏi máy.',
    canonical: site.url.replace(/\/$/, '') + photoApp.slug,
    apk: photoApp.latestApk(),
    apkUrl: photoApp.apkUrl,
    webApp: photoApp.webApp,
    shots: photoApp.shots,
    featureGroups: photoApp.featureGroups,
    promises: photoApp.promises,
    installSteps: photoApp.installSteps,
    faqs: photoApp.faqs,
  });
});

// Tải APK từ chính tên miền (luôn là bản mới nhất trong thư mục dist).
const sendApk = (app) => (req, res, next) => {
  const apk = photoApp.latestApk(app);
  if (!apk) return next();
  res.set('Cache-Control', 'no-cache');
  res.type('application/vnd.android.package-archive');
  res.download(apk.file, apk.name);
};
app.get(photoApp.apkUrl, sendApk('MocNhienAds'));
app.get('/tai-app/MocNhienVideo.apk', sendApk('MocNhienVideo'));

app.get('/cam-on', (req, res) => {
  res.render('pages/thanks', { title: `Cảm ơn bạn | ${site.name}`, description: site.description, noindex: true });
});

const leadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => respond(req, res, 429, { ok: false, message: 'Bạn gửi hơi nhiều lần, vui lòng thử lại sau ít phút.' }),
});

// Form gửi bằng fetch (JSON) hoặc submit thường khi trình duyệt tắt JavaScript.
function respond(req, res, status, payload) {
  if (req.accepts(['html', 'json']) === 'json') return res.status(status).json(payload);
  if (payload.ok) return res.redirect(303, '/cam-on');
  return res.status(status).render('pages/form-error', {
    title: `Chưa gửi được | ${site.name}`,
    description: site.description,
    noindex: true,
    payload,
    back: /^\/dich-vu\/[a-z-]+$/.test(req.body.page || '') ? `${req.body.page}#dang-ky` : '/#dich-vu',
  });
}

app.post('/api/dang-ky', leadLimiter, async (req, res) => {
  // Ô bẫy ẩn: người thật không điền, bot thì có.
  if (req.body.website) return respond(req, res, 200, { ok: true });

  const { data, errors } = validateLead(req.body);
  if (errors) return respond(req, res, 422, { ok: false, message: 'Vui lòng kiểm tra lại thông tin.', errors });

  try {
    await sendToSheet({ ...data, userAgent: String(req.get('user-agent') || '').slice(0, 200) });
    return respond(req, res, 200, { ok: true });
  } catch (err) {
    console.error('[leads] Gửi Google Sheet thất bại:', err.message);
    return respond(req, res, 502, {
      ok: false,
      message: `Hệ thống đang bận. Bạn vui lòng nhắn Zalo ${site.phoneDisplay} để Mộc Nhiên hỗ trợ ngay.`,
    });
  }
});

app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /cam-on\nSitemap: ${site.url.replace(/\/$/, '')}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const base = site.url.replace(/\/$/, '');
  const urls = ['/', '/giong-doc', photoApp.slug, '/chinh-video/', ...services.map((s) => `/dich-vu/${s.slug}`)];
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${base}${u}</loc></url>`)
      .join('\n')}\n</urlset>\n`
  );
});

app.use((req, res) => {
  res.status(404).render('pages/404', { title: `Không tìm thấy trang | ${site.name}`, description: site.description, noindex: true });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Đã có lỗi xảy ra. Vui lòng thử lại sau.');
});

app.listen(PORT, () => console.log(`Mộc Nhiên Content đang chạy tại http://localhost:${PORT}`));
