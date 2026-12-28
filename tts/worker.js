/* Đọc văn bản bằng AI ngay trên máy người dùng (Web Worker).
   Mô hình: Supertonic 3 (© Supertone Inc., OpenRAIL-M) chạy bằng ONNX Runtime Web (MIT).
   Cách chạy mô hình bám theo mã mẫu MIT của Supertonic và bản C++ trong sherpa-onnx. */
/* global ort, ChuanHoa */
'use strict';
importScripts('/giong-doc/may/vendor/ort.wasm.min.js', '/tts/chuan-hoa.js?v=2');

ort.env.wasm.wasmPaths = '/giong-doc/may/vendor/';
// Đa luồng chỉ chạy được khi trang được cách ly (header COOP/COEP); nếu không thì dùng 1 luồng.
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)) : 1;

const CACHE = 'giong-doc-supertonic-3-int8';
const GOC = '/giong-doc/may/model/';
const KHOA = '/tts/model/'; // khoá trong bộ nhớ đệm, giữ nguyên để người dùng cũ không phải tải lại
const TEP = [
  ['duration_predictor.int8.onnx', 3700147],
  ['text_encoder.int8.onnx', 36416150],
  ['vector_estimator.int8.onnx', 78400833],
  ['vocoder.int8.onnx', 25991073],
  ['unicode_indexer.bin', 262144],
  ['voice.bin', 517168],
];
const TONG = TEP.reduce((s, t) => s + t[1], 0);
const KHUC = 8 * 1024 * 1024, CHO_TOI_DA = 15000; // cỡ mỗi khúc tải; quá 15 giây không có dữ liệu thì tải lại
const HZ = 44100, KHUNG = 512 * 6, CHIEU = 24 * 6;

let may = null; // các phiên mô hình đã nạp
let huy = 0;

async function taiTep(ten, co, bao) {
  const url = GOC + ten, khoa = KHOA + ten;
  const kho = await caches.open(CACHE).catch(() => null);
  const co_san = kho && (await kho.match(khoa));
  if (co_san) {
    const buf = await co_san.arrayBuffer();
    if (buf.byteLength === co) { bao(co); return buf; }
    await kho.delete(khoa);
  }
  // Tải theo từng khúc và tải tiếp từ chỗ dở: hosting đôi khi treo hoặc cắt ngang lượt tải dài.
  const out = new Uint8Array(co);
  let n = 0, hong = 0;
  while (n < co) {
    const dau = n, ngat = new AbortController();
    let hen;
    const canh = () => { clearTimeout(hen); hen = setTimeout(() => ngat.abort(), CHO_TOI_DA); };
    try {
      canh();
      const res = await fetch(url, {
        headers: { Range: `bytes=${n}-${Math.min(n + KHUC, co) - 1}` }, cache: 'no-store', signal: ngat.signal,
      });
      if (res.status === 404) throw Object.assign(new Error('HTTP 404'), { ma: 'chua-cai' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      if (res.status !== 206) { bao(-n); n = 0; } // máy chủ trả cả tệp thay vì một khúc
      const doc = res.body.getReader();
      for (;;) {
        const { done, value } = await doc.read();
        if (done) break;
        if (n + value.length > co) throw new Error('Sai kích thước ' + ten);
        out.set(value, n);
        n += value.length;
        bao(value.length);
        canh();
      }
      if (n <= dau) throw new Error('Không nhận được dữ liệu ' + ten);
      hong = 0;
    } catch (err) {
      ngat.abort();
      if (err.ma) throw err;
      if (++hong > 5) throw Object.assign(err instanceof Error ? err : new Error(String(err)), { ma: 'mang' });
      await new Promise((r) => setTimeout(r, 500 * hong));
    } finally {
      clearTimeout(hen);
    }
  }
  // Máy đầy bộ nhớ thì vẫn đọc được, chỉ là lần sau phải tải lại.
  if (kho) await kho.put(khoa, new Response(out.slice())).catch(() => {});
  return out.buffer;
}

async function nap() {
  if (may) return may;
  let da = 0;
  const bao = (n) => { da += n; postMessage({ loai: 'tai', phan: da / TONG }); };
  const phien = [];
  const tuy = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
  // Nạp lần lượt để không giữ hết các tệp trong bộ nhớ cùng lúc (quan trọng trên điện thoại).
  for (const [ten, co] of TEP.slice(0, 4)) phien.push(await ort.InferenceSession.create(new Uint8Array(await taiTep(ten, co, bao)), tuy));
  const bang = new Int32Array(await taiTep(TEP[4][0], TEP[4][1], bao));
  const giong = await taiTep(TEP[5][0], TEP[5][1], bao);
  const d = Array.from(new BigInt64Array(giong, 0, 6), Number);
  const nTtl = d[1] * d[2], nDp = d[4] * d[5];
  may = {
    dai: phien[0], chu: phien[1], uoc: phien[2], tieng: phien[3], bang,
    kieu: (i) => ({
      ttl: new ort.Tensor('float32', new Float32Array(giong, 48 + i * nTtl * 4, nTtl), [1, d[1], d[2]]),
      dp: new ort.Tensor('float32', new Float32Array(giong, 48 + d[0] * nTtl * 4 + i * nDp * 4, nDp), [1, d[4], d[5]]),
    }),
  };
  return may;
}

function maHoa(text, bang) {
  let t = text.replace(/["`]/g, '').trim();
  if (!/[.!?;:,')]$/.test(t)) t += '.';
  t = ('<vi>' + t + '</vi>').normalize('NFKD');
  const ids = new BigInt64Array(t.length);
  for (let i = 0; i < t.length; i++) ids[i] = BigInt(bang[t.charCodeAt(i)] ?? 0);
  return ids;
}

function nhieu(n) {
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  return a;
}

async function docCau(m, text, giong, tocDo, soBuoc, luot) {
  const T = ort.Tensor;
  const ids = maHoa(text, m.bang);
  const tIds = new T('int64', ids, [1, ids.length]);
  const matChu = new T('float32', new Float32Array(ids.length).fill(1), [1, 1, ids.length]);
  const k = m.kieu(giong);
  const chay = async (p, vao) => (await p.run(vao))[p.outputNames[0]];

  const giay = (await chay(m.dai, { text_ids: tIds, style_dp: k.dp, text_mask: matChu })).data[0] / tocDo;
  const soMau = Math.max(1, Math.floor(giay * HZ));
  const L = Math.ceil(soMau / KHUNG);
  const nghia = await chay(m.chu, { text_ids: tIds, style_ttl: k.ttl, text_mask: matChu });
  const matTieng = new T('float32', new Float32Array(L).fill(1), [1, 1, L]);
  const tong = new T('float32', [soBuoc], [1]);
  let x = new T('float32', nhieu(CHIEU * L), [1, CHIEU, L]);
  for (let b = 0; b < soBuoc; b++) {
    // Nhường một nhịp để worker kịp nhận lệnh dừng (ONNX chạy liền mạch, không tự nhường).
    await new Promise((r) => setTimeout(r));
    if (luot !== huy) return null;
    x = await chay(m.uoc, {
      noisy_latent: x, text_emb: nghia, style_ttl: k.ttl, latent_mask: matTieng, text_mask: matChu,
      current_step: new T('float32', [b], [1]), total_step: tong,
    });
  }
  return (await chay(m.tieng, { latent: x })).data.slice(0, soMau);
}

// Bỏ khoảng lặng thừa ở hai đầu để nhịp nghỉ giữa các câu đều nhau.
function gotLang(a) {
  let i = 0, j = a.length - 1;
  while (i < j && Math.abs(a[i]) < 0.008) i++;
  while (j > i && Math.abs(a[j]) < 0.008) j--;
  return a.subarray(Math.max(0, i - 1300), Math.min(a.length, j + 2600));
}

function dongWav(cac, dai) {
  const b = new ArrayBuffer(44 + dai * 2), v = new DataView(b);
  const chu = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  chu(0, 'RIFF'); v.setUint32(4, 36 + dai * 2, true); chu(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, HZ, true); v.setUint32(28, HZ * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); chu(36, 'data'); v.setUint32(40, dai * 2, true);
  let dinh = 0;
  for (const mau of cac) for (let i = 0; i < mau.length; i++) dinh = Math.max(dinh, Math.abs(mau[i]));
  const he = dinh > 0 ? Math.min(4, 0.89 / dinh) : 1; // đưa âm lượng về mức −1 dB
  let o = 44;
  for (const mau of cac) for (let i = 0; i < mau.length; i++, o += 2) v.setInt16(o, Math.max(-1, Math.min(1, mau[i] * he)) * 32767, true);
  return b;
}

// Xếp hàng: lượt mới chỉ chạy khi lượt vừa bị dừng đã thoát hẳn, vì mô hình không chạy chồng nhau được.
let hang = Promise.resolve();
self.onmessage = (e) => {
  const luot = ++huy;
  if (e.data.loai === 'doc') hang = hang.then(() => doc(e.data, luot));
};

async function doc({ text, giong, tocDo, soBuoc }, luot) {
  if (luot !== huy) return;
  try {
    const doan = ChuanHoa.chiaCau(ChuanHoa.chuanHoa(text));
    if (!doan.length) throw Object.assign(new Error('Không có chữ để đọc'), { ma: 'trong' });
    const m = await nap();
    const mau = [];
    const tongChu = doan.reduce((s, d) => s + d.text.length, 0);
    let da = 0;
    if (luot !== huy) return;
    postMessage({ loai: 'doc', phan: 0 });
    for (let i = 0; i < doan.length; i++) {
      const a = await docCau(m, doan[i].text, giong, tocDo, soBuoc, luot);
      if (!a) return;
      mau.push(gotLang(a).slice());
      if (i < doan.length - 1) mau.push(new Float32Array(Math.round(doan[i].nghi / tocDo * HZ)));
      da += doan[i].text.length;
      postMessage({ loai: 'doc', phan: da / tongChu });
    }
    if (luot !== huy) return;
    const dai = mau.reduce((s, a) => s + a.length, 0);
    const wav = dongWav(mau, dai);
    postMessage({ loai: 'xong', wav, giay: dai / HZ }, [wav]);
  } catch (err) {
    if (luot !== huy) return;
    if (!err.ma) console.error(err);
    postMessage({ loai: 'loi', ma: err.ma || (err instanceof TypeError ? 'mang' : err instanceof RangeError || /memory|alloc/i.test(err.message) ? 'may' : 'mo') });
  }
}
