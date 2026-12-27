const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const express = require('express');
const { createVbee } = require('../src/vbee');

const nghe = (h) => new Promise((ok) => { const s = http.createServer(h).listen(0, '127.0.0.1', () => ok({ s, url: `http://127.0.0.1:${s.address().port}` })); });

test('luồng Vbee: đăng nhập, chọn giọng, tạo và tải file', async (t) => {
  const nhan = [];
  let hoi = 0;
  const gia = await nghe((req, res) => {
    let b = '';
    req.on('data', (c) => (b += c)).on('end', () => {
      nhan.push({ url: req.url, h: req.headers, body: b && JSON.parse(b) });
      const j = (o, m = 200) => { res.writeHead(m, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
      if (req.url.startsWith('/voices')) return j({ status: 1, result: { voices: [{ code: 'hn_a', name: 'HN - A', gender: 'female', credit_factor: 2, demo: 'https://la.vn/a.mp3' }], pagination: { has_next_page: false, next_cursor: null } } });
      if (req.url === '/v1/tts') return nhan.at(-1).body.text === 'hết điểm' ? j({ error: { code: 'BAD_REQUEST', message: 'insufficient credit' } }, 400) : j({ requestId: 'yeu-cau-123', status: 'IN_PROGRESS' });
      if (req.url.startsWith('/v1/tts/requests/')) return ++hoi < 2 ? j({ requestId: 'yeu-cau-123', status: 'IN_PROGRESS' }) : j({ status: 'COMPLETED', audioLink: `${gia.url}/file.mp3` });
      if (req.url === '/file.mp3') return res.end('ID3am-thanh');
      j({}, 404);
    });
  });
  const app = express().use(express.json());
  const env = { VBEE_APP_ID: 'app', VBEE_TOKEN: 'bi-mat-token', VBEE_PASSWORD: 'mat-khau-dai', VBEE_API_BASE: gia.url, VBEE_VOICES_URL: `${gia.url}/voices` };
  app.use('/api/vbee', createVbee({ env, siteUrl: 'https://vd.vn/', secure: true }).router);
  const web = await nghe(app);
  t.after(() => { gia.s.close(); web.s.close(); });

  let cookie = '';
  const goi = (d, body, ck = cookie) => fetch(`${web.url}/api/vbee/${d}`, { method: body ? 'POST' : 'GET', headers: { cookie: ck, ...(body && { 'Content-Type': 'application/json' }) }, body: body && JSON.stringify(body) });

  for (const d of ['giong', 'trang-thai/yeu-cau-123', 'tai/yeu-cau-123']) assert.strictEqual((await goi(d)).status, 401);
  assert.strictEqual((await goi('doc', { text: 'a', voice: 'hn_a', speed: 1 })).status, 401);
  assert.strictEqual((await goi('dang-nhap', { password: 'sai' })).status, 401);
  assert.strictEqual((await goi('giong', null, `vbee_phien=9999999999.${'0'.repeat(64)}`)).status, 401);
  assert.strictEqual(nhan.length, 0, 'chưa đăng nhập thì không được gọi Vbee');

  const vao = await goi('dang-nhap', { password: 'mat-khau-dai' });
  const sc = vao.headers.get('set-cookie');
  assert.match(sc, /HttpOnly/); assert.match(sc, /Secure/); assert.match(sc, /SameSite=Strict/);
  cookie = sc.split(';')[0];

  assert.deepStrictEqual((await (await goi('giong')).json()).voices, [{ code: 'hn_a', name: 'HN - A', gender: 'female', he_so: 2, demo: '' }]);
  assert.strictEqual((await goi('doc', { text: 'a', voice: 'la', speed: 1 })).status, 422);
  assert.strictEqual((await goi('doc', { text: 'x'.repeat(3001), voice: 'hn_a', speed: 1 })).status, 422);
  const loi = await (await goi('doc', { text: 'hết điểm', voice: 'hn_a', speed: 1 })).text();
  assert.match(loi, /insufficient credit/); assert.doesNotMatch(loi, /bi-mat-token/);

  assert.strictEqual((await (await goi('doc', { text: 'Xin chào', voice: 'hn_a', speed: 1.1 })).json()).id, 'yeu-cau-123');
  const gui = nhan.at(-1);
  assert.strictEqual(gui.h.authorization, 'Bearer bi-mat-token'); assert.strictEqual(gui.h['app-id'], 'app');
  assert.deepStrictEqual(gui.body, { text: 'Xin chào', voiceCode: 'hn_a', mode: 'async', outputFormat: 'mp3', bitrate: 128, speed: 1.1, webhookUrl: 'https://vd.vn/api/vbee/webhook' });
  assert.strictEqual((await (await goi('trang-thai/yeu-cau-123')).json()).xong, false);
  assert.strictEqual((await (await goi('trang-thai/yeu-cau-123')).json()).xong, true);
  const tep = await goi('tai/yeu-cau-123');
  assert.match(tep.headers.get('content-type'), /audio\/mpeg/);
  assert.strictEqual(await tep.text(), 'ID3am-thanh');
});

test('thiếu cấu hình thì tắt hẳn', async (t) => {
  const v = createVbee({ env: {}, siteUrl: 'https://vd.vn', secure: true });
  assert.strictEqual(v.enabled, false);
  const web = await nghe(express().use(express.json()).use('/api/vbee', v.router));
  t.after(() => web.s.close());
  assert.strictEqual((await fetch(`${web.url}/api/vbee/dang-nhap`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"password":"undefined"}' })).status, 404);
});
