// Nối giọng đọc Vbee (trả phí). Mã API chỉ nằm trên máy chủ; phải nhập mật khẩu mới dùng được vì mỗi lượt đọc trừ điểm Vbee.
// Chỉ bật khi có đủ VBEE_APP_ID, VBEE_TOKEN, VBEE_PASSWORD. Tài liệu API: https://api-docs.vbee.vn
const crypto = require('crypto');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { maxChars } = require('./giong-doc');

const MAU = 'https://vbee.s3.ap-southeast-1.amazonaws.com/'; // nơi Vbee để file nghe thử, đã cho phép trong CSP ở app.js
const COOKIE = 'vbee_phien';
const HAN = 30 * 24 * 60 * 60; // giữ đăng nhập 30 ngày (giây)

class LoiVbee extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function createVbee({ env = process.env, siteUrl, secure }) {
  const appId = env.VBEE_APP_ID;
  const token = env.VBEE_TOKEN;
  const password = env.VBEE_PASSWORD;
  const enabled = Boolean(appId && token && password);
  const apiBase = (env.VBEE_API_BASE || 'https://api.vbee.vn').replace(/\/$/, '');
  const voicesUrl = env.VBEE_VOICES_URL || 'https://vbee.vn/api/public/v1/voices';

  /* ---------- Phiên đăng nhập: cookie có chữ ký, đổi mật khẩu hoặc mã API là hết hiệu lực ---------- */
  const khoa = crypto.createHash('sha256').update(`${password}\n${token}`).digest();
  const ky = (s) => crypto.createHmac('sha256', khoa).update(s).digest('hex');
  const bang = (a, b) => {
    const [x, y] = [a, b].map((s) => crypto.createHash('sha256').update(String(s)).digest());
    return crypto.timingSafeEqual(x, y);
  };
  function isLoggedIn(req) {
    if (!enabled) return false;
    const m = String(req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d+)\\.([0-9a-f]{64})(?:;|$)`));
    return Boolean(m && +m[1] > Date.now() / 1000 && bang(m[2], ky(m[1])));
  }

  /* ---------- Gọi API Vbee ---------- */
  async function goi(url, body) {
    let res;
    try {
      res = await fetch(url, {
        method: body ? 'POST' : 'GET',
        headers: { Authorization: `Bearer ${token}`, 'App-Id': appId, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      });
    } catch (err) {
      console.error('[vbee] Không kết nối được:', err.message);
      throw new LoiVbee(502, 'Không kết nối được tới Vbee. Bạn thử lại sau ít phút.');
    }
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch { /* xử lý ngay dưới */ }
    if (res.ok && data) return data;

    const e = (data && typeof data.error === 'object' && data.error) || data || {};
    const chiTiet = String(e.message || e.error_message || '').slice(0, 200);
    console.error(`[vbee] HTTP ${res.status} ${e.code || e.error_code || ''} ${chiTiet}`);
    if (res.status === 401 || res.status === 403) throw new LoiVbee(502, 'Vbee từ chối mã API. Kiểm tra lại App ID, Token và hạn dùng của gói.');
    if (res.status === 429) throw new LoiVbee(429, 'Vbee đang quá tải hoặc hết lượt gọi. Bạn đợi một phút rồi thử lại.');
    throw new LoiVbee(502, `Vbee báo lỗi${chiTiet ? `: ${chiTiet}` : ''}. Kiểm tra số điểm còn lại và giọng đang chọn.`);
  }
  const ruot = (d) => (d.result && typeof d.result === 'object' ? d.result : d);

  let khoGiong = { luc: 0, ds: [] };
  async function dsGiong() {
    if (khoGiong.ds.length && Date.now() - khoGiong.luc < 60 * 60 * 1000) return khoGiong.ds;
    const ds = [];
    let cursor = '';
    for (let trang = 0; trang < 10; trang++) {
      const q = new URLSearchParams({ voiceOwnership: 'VBEE', languageCode: 'vi-VN', limit: '100', ...(cursor ? { cursor } : {}) });
      const kq = ruot(await goi(`${voicesUrl}?${q}`));
      const moi = (kq.voices || []).filter((v) => v && v.code).map((v) => ({ code: String(v.code), name: String(v.name || v.code), gender: v.gender || '',
        he_so: Number(v.credit_factor) || 1, demo: String(v.demo || '').startsWith(MAU) ? v.demo : '' }));
      ds.push(...moi);
      const p = kq.pagination || {};
      const sau = p.nextCursor || p.next_cursor || '';
      if (!sau || sau === cursor || !moi.length) break;
      cursor = sau;
    }
    ds.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    khoGiong = { luc: Date.now(), ds };
    return ds;
  }

  async function trangThai(id) {
    const d = ruot(await goi(`${apiBase}/v1/tts/requests/${id}`));
    const link = d.audioLink || d.audio_link;
    if (link) return { xong: true, link };
    if (d.error_code || d.errorCode || /FAIL|ERROR|CANCEL/i.test(String(d.status))) {
      console.error('[vbee] Tạo giọng thất bại:', d.status, d.error_code || d.errorCode || '', d.error_message || d.errorMessage || '');
      throw new LoiVbee(502, 'Vbee không tạo được giọng cho nội dung này. Bạn thử giọng khác hoặc kiểm tra số điểm còn lại.');
    }
    return { xong: false };
  }

  /* ---------- Đường dẫn /api/vbee/* ---------- */
  const router = express.Router();
  const gioiHan = (limit) =>
    rateLimit({
      windowMs: 10 * 60 * 1000, limit, standardHeaders: 'draft-7', legacyHeaders: false,
      handler: (req, res) => res.status(429).json({ ok: false, message: 'Bạn thao tác hơi nhiều lần, vui lòng thử lại sau ít phút.' }),
    });
  const boc = (f) => (req, res) =>
    f(req, res).catch((err) => {
      if (!(err instanceof LoiVbee)) console.error('[vbee]', err);
      if (res.headersSent) return res.destroy();
      res.status(err instanceof LoiVbee ? err.status : 500).json({ ok: false, message: err instanceof LoiVbee ? err.message : 'Đã có lỗi xảy ra. Bạn thử lại nhé.' });
    });

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!enabled) return res.status(404).json({ ok: false, message: 'Giọng Vbee chưa được cài đặt.' });
    next();
  });

  // API của Vbee bắt buộc có webhook. Trang tự hỏi kết quả nên ở đây chỉ cần trả lời đã nhận.
  router.post('/webhook', (req, res) => res.sendStatus(204));

  router.post('/dang-nhap', gioiHan(10), (req, res) => {
    if (!req.is('json') || !bang(req.body.password || '', password)) return res.status(401).json({ ok: false, message: 'Mật khẩu chưa đúng.' });
    const han = String(Math.floor(Date.now() / 1000) + HAN);
    res.cookie(COOKIE, `${han}.${ky(han)}`, { httpOnly: true, sameSite: 'strict', secure, maxAge: HAN * 1000, path: '/' });
    res.json({ ok: true });
  });

  router.use((req, res, next) => (isLoggedIn(req) ? next() : res.status(401).json({ ok: false, message: 'Bạn cần nhập mật khẩu để dùng giọng Vbee.' })));

  router.get('/giong', boc(async (req, res) => res.json({ ok: true, voices: await dsGiong() })));

  router.post('/doc', gioiHan(40), boc(async (req, res) => {
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    const speed = Number(req.body.speed);
    if (!req.is('json') || !text) throw new LoiVbee(422, 'Chưa có chữ để đọc.');
    if (text.length > maxChars) throw new LoiVbee(422, `Nội dung dài quá ${maxChars.toLocaleString('vi-VN')} ký tự.`);
    if (!(speed >= 0.5 && speed <= 1.9)) throw new LoiVbee(422, 'Tốc độ đọc chưa hợp lệ.');
    if (!(await dsGiong()).some((v) => v.code === req.body.voice)) throw new LoiVbee(422, 'Bạn chọn lại giọng đọc nhé.');
    const kq = ruot(await goi(`${apiBase}/v1/tts`, {
      text, voiceCode: req.body.voice, mode: 'async', outputFormat: 'mp3', bitrate: 128, speed,
      webhookUrl: `${siteUrl.replace(/\/$/, '')}/api/vbee/webhook`,
    }));
    const id = String(kq.requestId || kq.request_id || '');
    if (!/^[\w-]{6,80}$/.test(id)) throw new LoiVbee(502, 'Vbee trả lời không đúng định dạng. Bạn thử lại nhé.');
    res.json({ ok: true, id });
  }));

  router.param('id', (req, res, next, id) => (/^[\w-]{6,80}$/.test(id) ? next() : res.status(404).json({ ok: false, message: 'Không tìm thấy.' })));
  router.get('/trang-thai/:id', boc(async (req, res) => res.json({ ok: true, xong: (await trangThai(req.params.id)).xong })));

  // Liên kết của Vbee hết hạn sau vài phút nên máy chủ tải hộ và chuyển thẳng cho trình duyệt.
  router.get('/tai/:id', boc(async (req, res) => {
    const { xong, link } = await trangThai(req.params.id);
    if (!xong) throw new LoiVbee(409, 'Giọng đọc chưa tạo xong.');
    const f = await fetch(link, { signal: AbortSignal.timeout(60000) }).catch(() => null);
    if (!f || !f.ok || !f.body) throw new LoiVbee(502, 'Chưa tải được file từ Vbee. Bạn thử lại nhé.');
    res.type('audio/mpeg');
    await pipeline(Readable.fromWeb(f.body), res);
  }));

  return { enabled, isLoggedIn, router };
}

module.exports = { createVbee };
