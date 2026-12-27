// Tải mô hình giọng đọc AI (~145 MB) vào public/tts/model/. Chạy 1 lần trên máy chủ: npm run tai-giong
// Mô hình không nằm trong Git vì quá nặng. Chạy lại lệnh này an toàn: tệp đã đúng thì bỏ qua.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');
const unbzip2 = require('unbzip2-stream');
const tar = require('tar-stream');

const URL_MO_HINH =
  'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2';
const DICH = path.join(__dirname, '..', 'public', 'tts', 'model');
const TEP = {
  'duration_predictor.int8.onnx': 'c3eb91414d5ff8a7a239b7fe9e34e7e2bf8a8140d8375ffb14718b1c639325db',
  'text_encoder.int8.onnx': 'c7befd5ea8c3119769e8a6c1486c4edc6a3bc8365c67621c881bbb774b9902ff',
  'vector_estimator.int8.onnx': '20cd86fa5c6effedfda0e7cffe5b0569ca401c440a0c3a1d72bf39286c0db3fd',
  'vocoder.int8.onnx': 'e923d60f53f95eb1ce235f1dc33ec56d9c057823c96fa6f8acf98f32b0da6152',
  'unicode_indexer.bin': '8402ca48e5189a8950138580b0fff64db6f072f24ac07cd54ba8b2fbb9883b30',
  'voice.bin': '67d5209b0ee8ce6c74105ffbe12fe6a7628aea3b4ba2fcb308a4a67938a93ce8',
};

async function bam(tep) {
  const h = crypto.createHash('sha256');
  await pipeline(fs.createReadStream(tep), h);
  return h.digest('hex');
}

async function daDu() {
  for (const [ten, ma] of Object.entries(TEP)) {
    const p = path.join(DICH, ten);
    if (!fs.existsSync(p) || (await bam(p)) !== ma) return false;
  }
  return true;
}

async function main() {
  if (await daDu()) return console.log('Giọng đọc đã có sẵn, không cần tải lại.');
  fs.mkdirSync(DICH, { recursive: true });
  console.log('Đang tải và giải nén giọng đọc AI (~130 MB), mất vài phút…');
  const res = await fetch(URL_MO_HINH);
  if (!res.ok) throw new Error(`Tải thất bại: HTTP ${res.status}`);

  const giai = tar.extract();
  const ghi = (async () => {
    for await (const muc of giai) {
      const ten = path.basename(muc.header.name);
      if (muc.header.type !== 'file' || !Object.hasOwn(TEP, ten)) {
        muc.resume();
        continue;
      }
      const tam = path.join(DICH, `${ten}.tam`);
      await pipeline(muc, fs.createWriteStream(tam));
      if ((await bam(tam)) !== TEP[ten]) throw new Error(`Tệp ${ten} bị lỗi khi tải, hãy chạy lại lệnh.`);
      fs.renameSync(tam, path.join(DICH, ten));
      console.log(`  ✓ ${ten}`);
    }
  })();
  await Promise.all([pipeline(Readable.fromWeb(res.body), unbzip2(), giai), ghi]);
  if (!(await daDu())) throw new Error('Còn thiếu tệp, hãy chạy lại lệnh.');
  console.log('Xong. Trang /giong-doc đã dùng được.');
}

main().catch((err) => {
  console.error('Lỗi:', err.message);
  process.exit(1);
});
