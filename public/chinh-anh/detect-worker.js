/* Chạy nhận diện cơ thể / khuôn mặt trong luồng riêng để giao diện không bị treo.
   Nếu bộ nhận diện lỗi hoặc kẹt, trang chính chỉ cần tắt worker này và tạo cái mới. */
'use strict';
const base = new URL('.', self.location.href).href;
const logs = [];
['error', 'warn'].forEach((k) => {
  const orig = console[k].bind(console);
  console[k] = (...a) => { logs.push(a.map(String).join(' ').slice(0, 200)); if (logs.length > 6) logs.shift(); orig(...a); };
});
let V = null, pose = null, face = null;
const fileset = { wasmLoaderPath: base + 'vendor/vision_wasm_internal.js', wasmBinaryPath: base + 'vendor/vision_wasm_internal.wasm' };
const stage = (id, text) => self.postMessage({ id, stage: text });

async function getPose() {
  return pose || (pose = V.PoseLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: base + 'models/pose_landmarker_full.task', delegate: 'CPU' },
    runningMode: 'IMAGE', numPoses: 3, outputSegmentationMasks: true,
    minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4,
  }).catch((e) => { pose = null; throw e; }));
}
async function getFace() {
  return face || (face = V.FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: base + 'models/face_landmarker.task', delegate: 'CPU' },
    runningMode: 'IMAGE', numFaces: 4, minFaceDetectionConfidence: 0.4,
  }).catch((e) => { face = null; throw e; }));
}

self.onmessage = async (e) => {
  const { id, kind, image, preload } = e.data;
  try {
    if (!V) { importScripts(base + 'vendor/vision_bundle_worker.js'); V = self.MPVision; }
    const ready = kind === 'face' ? !!face : !!pose; // (promise đã tạo = đang/đã tải)
    if (!preload) stage(id, ready ? 'Đang chuẩn bị…' : 'Đang tải bộ nhận diện (lần đầu mất vài giây)…');
    if (kind === 'face') {
      const fm = await getFace();
      if (preload) return self.postMessage({ id, ok: true });
      stage(id, 'Đang tìm khuôn mặt…');
      const r = fm.detect(image);
      self.postMessage({ id, ok: true, faces: (r.faceLandmarks || []).map((lm) => lm.map((p) => [p.x, p.y])) });
      return;
    }
    const pm = await getPose();
    if (preload) return self.postMessage({ id, ok: true });
    stage(id, 'Đang nhận diện dáng người…');
    const r = pm.detect(image);
    const masks = r.segmentationMasks || [], transfer = [];
    const poses = (r.landmarks || []).map((lm, i) => {
      const m = masks[i];
      let mask = null;
      if (m) { const data = m.getAsFloat32Array().slice(); transfer.push(data.buffer); mask = { w: m.width, h: m.height, data }; }
      return { lm: lm.map((p) => [p.x, p.y, p.visibility == null ? 1 : p.visibility]), mask };
    });
    masks.forEach((m) => m.close && m.close());
    if (r.close) r.close();
    self.postMessage({ id, ok: true, poses }, transfer);
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err), logs: logs.slice() });
  }
};
