/* Nhận diện cơ thể & khuôn mặt (MediaPipe, chạy trên máy) và tạo biến dạng tự động theo từng bộ phận. */
'use strict';
(function (global) {
  const BODY = {};
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

  /* ---------------- Tải mô hình (chỉ một lần) ---------------- */
  const root = () => new URL('.', location.href).href;
  let modP = null, poseP = null, faceP = null;
  const mod = () => modP || (modP = import(root() + 'vendor/vision_bundle.mjs').catch((e) => { modP = null; throw e; }));
  const fileset = () => ({ wasmLoaderPath: root() + 'vendor/vision_wasm_internal.js', wasmBinaryPath: root() + 'vendor/vision_wasm_internal.wasm' });
  function poseModel() {
    return poseP || (poseP = mod().then((m) => m.PoseLandmarker.createFromOptions(fileset(), {
      baseOptions: { modelAssetPath: root() + 'models/pose_landmarker_full.task', delegate: 'CPU' },
      runningMode: 'IMAGE', numPoses: 3, outputSegmentationMasks: true,
      minPoseDetectionConfidence: 0.4, minPosePresenceConfidence: 0.4,
    })).catch((e) => { poseP = null; throw e; }));
  }
  function faceModel() {
    return faceP || (faceP = mod().then((m) => m.FaceLandmarker.createFromOptions(fileset(), {
      baseOptions: { modelAssetPath: root() + 'models/face_landmarker.task', delegate: 'CPU' },
      runningMode: 'IMAGE', numFaces: 4, minFaceDetectionConfidence: 0.4,
    })).catch((e) => { faceP = null; throw e; }));
  }

  /* ---------- Nhận diện trong Web Worker (giao diện không bị treo, lỗi thì tắt worker tạo lại) ---------- */
  let worker = null, seq = 0, noWorker = false;
  const pending = new Map();
  function killWorker(err) {
    if (worker) { worker.terminate(); worker = null; }
    pending.forEach((p) => p.reject(err || new Error('Đã dừng')));
    pending.clear();
  }
  function getWorker() {
    if (worker) return worker;
    worker = new Worker(root() + 'detect-worker.js');
    worker.onmessage = (e) => {
      const d = e.data, p = pending.get(d.id);
      if (!p) return;
      if (d.stage) { p.stage(d.stage); return; }
      pending.delete(d.id);
      if (d.error) {
        const err = new Error(d.error);
        err.logs = d.logs || [];
        killWorker(err); // bộ nhận diện có thể đã hỏng: bỏ worker, lần sau tạo mới
        p.reject(err);
      } else p.resolve(d);
    };
    worker.onerror = (e) => { e.preventDefault(); killWorker(new Error('Lỗi luồng nhận diện: ' + (e.message || 'không rõ'))); };
    return worker;
  }
  function call(msg, stage = () => {}) {
    return new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject, stage });
      try { getWorker().postMessage(Object.assign({ id }, msg)); } catch (e) { pending.delete(id); reject(e); }
    });
  }
  const canWorker = () => !noWorker && typeof Worker === 'function' && location.protocol !== 'file:';

  /** Dừng nhận diện đang chạy (khi người dùng bấm thoát / quá thời gian). */
  BODY.cancel = function (why) { killWorker(new Error(why || 'Đã hủy')); };

  /** Tải trước mô hình (chạy nền, bỏ qua lỗi). */
  BODY.preload = function (kind) {
    if (canWorker()) call({ kind, preload: true }).catch(() => {});
    else (kind === 'face' ? faceModel() : poseModel()).catch(() => {});
  };

  /** Kiểm tra các file cần thiết có tải được không (để báo lỗi rõ ràng). */
  BODY.diagnose = async function () {
    const files = ['vendor/vision_bundle.mjs', 'vendor/vision_wasm_internal.js', 'vendor/vision_wasm_internal.wasm', 'models/pose_landmarker_full.task', 'models/face_landmarker.task'];
    const out = [];
    for (const f of files) {
      try { const r = await fetch(root() + f); out.push(f.split('/').pop() + ': ' + r.status + ' ' + (r.headers.get('content-type') || '')); } catch (e) { out.push(f.split('/').pop() + ': ' + e.message); }
    }
    out.push('wasm=' + (typeof WebAssembly) + ', webgl2=' + !!document.createElement('canvas').getContext('webgl2') + ', offscreen=' + (typeof OffscreenCanvas));
    return out.join('\n');
  };

  async function detectInPage(kind, canvas, W, H, stage) {
    // Kết quả theo toạ độ của ảnh `full`, nhưng nhận diện trên bản thu nhỏ (nhanh hơn trên điện thoại).
    const ready = kind === 'face' ? !!faceP : !!poseP;
    stage(ready ? 'Đang chuẩn bị…' : 'Đang tải bộ nhận diện (lần đầu mất vài giây)…');
    await mod();
    if (kind === 'face') {
      const fm = await faceModel();
      stage('Đang tìm khuôn mặt…');
      await new Promise((r) => setTimeout(r, 30));
      const r = fm.detect(canvas);
      return { faces: (r.faceLandmarks || []).map((lm) => lm.map((p) => ({ x: p.x * W, y: p.y * H }))) };
    }
    const pm = await poseModel();
    stage('Đang nhận diện dáng người…');
    await new Promise((r) => setTimeout(r, 30));
    const r = pm.detect(canvas);
    const masks = r.segmentationMasks || [];
    const poses = (r.landmarks || []).map((lm, i) => {
      const m = masks[i];
      return {
        lm: lm.map((p) => ({ x: p.x * W, y: p.y * H, v: p.visibility == null ? 1 : p.visibility })),
        mask: m ? { w: m.width, h: m.height, data: m.getAsFloat32Array().slice() } : null,
      };
    });
    masks.forEach((m) => m.close && m.close());
    if (r.close) r.close();
    return { poses, W, H };
  }

  BODY.detect = async function (kind, full, stage = () => {}) {
    // Kết quả theo toạ độ của ảnh `full`, nhưng nhận diện trên bản thu nhỏ (nhanh hơn trên điện thoại).
    const W = full.width, H = full.height, sc = Math.min(1, 640 / Math.max(W, H));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(W * sc)); canvas.height = Math.max(1, Math.round(H * sc));
    const x = canvas.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(full, 0, 0, canvas.width, canvas.height);
    if (!canWorker()) return detectInPage(kind, canvas, W, H, stage);
    const image = x.getImageData(0, 0, canvas.width, canvas.height);
    let d;
    for (let attempt = 0; ; attempt++) {
      try {
        d = await call({ kind, image }, stage);
        break;
      } catch (e) {
        if (/^Đã hủy|Quá \d+ giây/.test(e.message)) throw e;
        // Máy không cho worker tải file (một số WebView cũ): chạy như trước, ngay trong trang
        if (attempt === 0 && /Lỗi luồng nhận diện|importScripts|Failed to fetch|NetworkError|failed to load/i.test(e.message)) { noWorker = true; return detectInPage(kind, canvas, W, H, stage); }
        if (attempt >= 1) throw e;
        stage('Bộ nhận diện bị lỗi, đang thử lại…');
      }
    }
    if (kind === 'face') return { faces: d.faces.map((lm) => lm.map((p) => ({ x: p[0] * W, y: p[1] * H }))) };
    return { poses: d.poses.map((P) => ({ lm: P.lm.map((p) => ({ x: p[0] * W, y: p[1] * H, v: p[2] })), mask: P.mask })), W, H };
  };

  /* ---------------- Danh sách bộ phận ---------------- */
  BODY.BODY_FEATURES = [
    { key: 'eo', label: 'Eo thon', min: 0, max: 100 },
    { key: 'chandai', label: 'Chân dài', min: 0, max: 100 },
    { key: 'chanthon', label: 'Chân thon', min: 0, max: 100 },
    { key: 'tay', label: 'Tay thon', min: 0, max: 100 },
    { key: 'vai', label: 'Vai gọn', min: 0, max: 100 },
    { key: 'nguc', label: 'Vòng 1', min: 0, max: 100 },
    { key: 'hong', label: 'Vòng 3', min: 0, max: 100 },
    { key: 'dau', label: 'Đầu nhỏ', min: 0, max: 100 },
  ];
  BODY.FACE_FEATURES = [
    { key: 'mat', label: 'Mặt thon', min: 0, max: 100 },
    { key: 'cam', label: 'Cằm', min: -100, max: 100 },
    { key: 'matto', label: 'Mắt to', min: 0, max: 100 },
    { key: 'mui', label: 'Mũi gọn', min: 0, max: 100 },
    { key: 'gomat', label: 'Gò má', min: 0, max: 100 },
  ];

  const VIS = 0.5;
  function geom(P) {
    const L = P.lm, ok = (...ids) => ids.every((i) => L[i] && L[i].v > VIS);
    const g = { L, ok };
    if (ok(11, 12)) { g.sm = mid(L[11], L[12]); g.sw = dist(L[11], L[12]); }
    if (ok(23, 24)) { g.hm = mid(L[23], L[24]); g.hw = dist(L[23], L[24]); }
    if (g.sm && g.hm) g.torso = dist(g.sm, g.hm);
    return g;
  }
  /** Trả về các bộ phận dùng được với kết quả nhận diện. */
  BODY.available = function (kind, det) {
    const a = {};
    if (kind === 'face') {
      const n = det.faces.length > 0;
      BODY.FACE_FEATURES.forEach((f) => (a[f.key] = n));
      return a;
    }
    det.poses.map(geom).forEach((g) => {
      if (g.torso) { a.eo = a.nguc = a.hong = true; }
      if (g.sw) a.vai = true;
      if (g.hm && g.ok(25, 26)) a.chandai = a.chanthon = true;
      if (g.ok(11, 13) || g.ok(12, 14)) a.tay = true;
      if (g.sw && (g.ok(7, 8) || g.ok(0))) a.dau = true;
      if (g.hm && !g.sw) a.hong = true;
    });
    return a;
  };

  /* ---------------- Công cụ tạo trường dịch chuyển ----------------
     Ảnh kết quả tại p lấy màu từ ảnh gốc tại p + d(p).  */
  function region(F, x0, y0, x1, y1, fn) {
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
    x1 = Math.min(F.w - 1, Math.ceil(x1)); y1 = Math.min(F.h - 1, Math.ceil(y1));
    const o = [0, 0];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (fn(x, y, o)) { const i = y * F.w + x; F.dx[i] += o[0]; F.dy[i] += o[1]; }
      }
    }
  }
  /** Bóp ngang về trục x=c trong dải quanh yc (k>0: thon lại, k<0: nở ra). */
  function squeezeX(F, c, yc, hw, up, down, k) {
    if (!k || hw <= 0) return;
    region(F, c - hw * 2.4, yc - up, c + hw * 2.4, yc + down, (x, y, o) => {
      const dy = y - yc, t = dy < 0 ? -dy / up : dy / down;
      if (t >= 1) return false;
      const wy = (1 - t * t) * (1 - t * t);
      const r = Math.abs(x - c);
      const wx = r < hw * 1.15 ? 1 : 1 - smooth(hw * 1.15, hw * 2.3, r);
      if (wx <= 0) return false;
      o[0] = k * (x - c) * wx * wy; o[1] = 0;
      return true;
    });
  }
  /** Phồng (k>0) hoặc thu nhỏ (k<0) quanh tâm c bán kính R. */
  function bulge(F, c, R, k) {
    if (!k || R <= 0) return;
    region(F, c.x - R, c.y - R, c.x + R, c.y + R, (x, y, o) => {
      const q = ((x - c.x) ** 2 + (y - c.y) ** 2) / (R * R);
      if (q >= 1) return false;
      const f = (1 - q) * (1 - q);
      o[0] = -k * (x - c.x) * f; o[1] = -k * (y - c.y) * f;
      return true;
    });
  }
  /** Thon một chi theo đường gấp khúc pts (vai→khuỷu→cổ tay, hông→gối→cổ chân). */
  function limb(F, pts, hw, k) {
    if (!k || hw <= 0 || pts.length < 2) return;
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), pad = hw * 2.6;
    region(F, Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad, (x, y, o) => {
      let best = Infinity, vx = 0, vy = 0, over = 0;
      for (let s = 0; s < pts.length - 1; s++) {
        const a = pts[s], b = pts[s + 1], ex = b.x - a.x, ey = b.y - a.y, len2 = ex * ex + ey * ey || 1;
        const tr = ((x - a.x) * ex + (y - a.y) * ey) / len2, t = Math.min(1, Math.max(0, tr));
        const qx = a.x + ex * t, qy = a.y + ey * t, d2 = (x - qx) ** 2 + (y - qy) ** 2;
        if (d2 < best) {
          best = d2;
          let ov = 0;
          if (s === 0 && tr < 0) ov = -tr * Math.sqrt(len2);
          if (s === pts.length - 2 && tr > 1) ov = (tr - 1) * Math.sqrt(len2);
          // chỉ bóp theo phương vuông góc với chi
          const L = Math.sqrt(len2), nx = -ey / L, ny = ex / L, pd = (x - qx) * nx + (y - qy) * ny;
          vx = nx * pd; vy = ny * pd; over = ov;
        }
      }
      const dd = Math.sqrt(best);
      const wr = dd < hw * 1.1 ? 1 : 1 - smooth(hw * 1.1, hw * 2.4, dd);
      const we = 1 - smooth(0, hw * 1.6, over);
      const w = wr * we;
      if (w <= 0) return false;
      o[0] = k * vx * w; o[1] = k * vy * w;
      return true;
    });
  }
  /** Dời các điểm src[i] tới dst[i] (trung bình có trọng số, không cộng dồn). */
  function moveMany(F, src, dst, R) {
    const xs = dst.map((p) => p.x), ys = dst.map((p) => p.y);
    region(F, Math.min(...xs) - R, Math.min(...ys) - R, Math.max(...xs) + R, Math.max(...ys) + R, (x, y, o) => {
      let nx = 0, ny = 0, den = 0;
      for (let i = 0; i < src.length; i++) {
        const q = ((x - dst[i].x) ** 2 + (y - dst[i].y) ** 2) / (R * R);
        if (q >= 1) continue;
        const f = (1 - q) * (1 - q);
        nx += f * (src[i].x - dst[i].x); ny += f * (src[i].y - dst[i].y); den += f;
      }
      if (den <= 0) return false;
      const n = Math.max(1, den);
      o[0] = nx / n; o[1] = ny / n;
      return true;
    });
  }

  /* ---------------- Đo bề rộng cơ thể bằng mặt nạ người ---------------- */
  function maskAt(P, F, x, y) {
    const m = P.mask;
    if (!m) return 0;
    const mx = Math.round((x * m.w) / F.w), my = Math.round((y * m.h) / F.h);
    if (mx < 0 || my < 0 || mx >= m.w || my >= m.h) return 0;
    return m.data[my * m.w + mx];
  }
  /** Mép trái/phải của thân tại hàng y, bắt đầu từ cx. */
  function edgesAt(P, F, cx, y, maxR) {
    if (!P.mask) return null;
    const res = [];
    for (const dy of [-3, 0, 3]) {
      let l = 0, r = 0;
      while (l < maxR && maskAt(P, F, cx - l, y + dy) > 0.5) l++;
      while (r < maxR && maskAt(P, F, cx + r, y + dy) > 0.5) r++;
      res.push([l, r]);
    }
    res.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    const [l, r] = res[1];
    if (l + r < 4) return null;
    return { c: cx + (r - l) / 2, hw: (l + r) / 2 };
  }
  /** Nửa bề rộng của chi tại trung điểm đoạn a→b (đo theo phương vuông góc). */
  function limbHalfWidth(P, F, a, b, lo, hi, fallback) {
    if (!P.mask) return fallback;
    const m = mid(a, b), L = dist(a, b) || 1, nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
    const scan = (sgn) => { let s = 0; while (s < hi * 1.5 && maskAt(P, F, m.x + nx * s * sgn, m.y + ny * s * sgn) > 0.5) s++; return s; };
    const w = Math.min(scan(1), scan(-1));
    return w < 2 ? fallback : Math.min(hi, Math.max(lo, w));
  }

  /* ---------------- Dựng trường dịch chuyển cho các thanh trượt ---------------- */
  BODY.buildField = function (F, kind, det, v) {
    F.dx.fill(0); F.dy.fill(0);
    if (kind === 'face') return faceField(F, det, v);
    det.poses.forEach((P) => {
      const g = geom(P), L = P.lm;
      if (g.torso) {
        if (v.eo) {
          const y = g.sm.y + g.torso * 0.68;
          const e = edgesAt(P, F, g.hm.x, y, g.sw * 1.2) || { c: (g.sm.x + g.hm.x) / 2, hw: g.sw * 0.36 };
          squeezeX(F, e.c, y, e.hw, g.torso * 0.5, g.torso * 0.42, 0.0025 * v.eo);
        }
        if (v.hong) {
          const y = g.hm.y + g.torso * 0.05;
          const e = edgesAt(P, F, g.hm.x, y, g.sw * 1.4) || { c: g.hm.x, hw: g.hw * 0.9 };
          squeezeX(F, e.c, y, e.hw, g.torso * 0.35, g.torso * 0.45, -0.0016 * v.hong);
        }
        if (v.nguc) {
          const y = g.sm.y + g.torso * 0.3, R = g.sw * 0.3;
          [L[11], L[12]].forEach((s) => bulge(F, { x: g.sm.x + (s.x - g.sm.x) * 0.45, y }, R, 0.0026 * v.nguc));
        }
      } else if (g.hm && v.hong) {
        squeezeX(F, g.hm.x, g.hm.y, g.hw * 0.9, g.hw * 0.8, g.hw, -0.0016 * v.hong);
      }
      if (g.sw && v.vai) {
        const e = edgesAt(P, F, g.sm.x, g.sm.y + g.sw * 0.08, g.sw) || { c: g.sm.x, hw: g.sw * 0.6 };
        squeezeX(F, e.c, g.sm.y, Math.max(e.hw, g.sw * 0.5), g.sw * 0.22, (g.torso || g.sw) * 0.35, 0.0014 * v.vai);
      }
      if (v.tay) {
        [[11, 13, 15], [12, 14, 16]].forEach(([s, e, w]) => {
          if (!g.ok(s, e)) return;
          const pts = g.ok(w) ? [L[s], L[e], L[w]] : [L[s], L[e]];
          const ref = g.sw || dist(L[s], L[e]) * 1.3;
          const hw = limbHalfWidth(P, F, L[s], L[e], ref * 0.06, ref * 0.22, ref * 0.12);
          limb(F, pts, hw, 0.0024 * v.tay);
        });
      }
      if (v.chanthon && g.hm) {
        [[23, 25, 27], [24, 26, 28]].forEach(([h, k, a]) => {
          if (!g.ok(h, k)) return;
          const pts = g.ok(a) ? [L[h], L[k], L[a]] : [L[h], L[k]];
          const ref = g.hw || dist(L[h], L[k]) * 0.6;
          const hw = limbHalfWidth(P, F, L[h], L[k], ref * 0.22, ref * 0.85, ref * 0.45);
          limb(F, pts, hw, 0.002 * v.chanthon);
        });
      }
      if (v.dau && g.sw) {
        const c = g.ok(7, 8) ? mid(L[7], L[8]) : L[0];
        const R = Math.max(g.ok(7, 8) ? dist(L[7], L[8]) * 1.6 : 0, g.sw * 0.6);
        bulge(F, { x: c.x, y: c.y - R * 0.1 }, R, -0.0024 * v.dau);
      }
    });
  };

  /** Dải chân cần kéo dài: {y1, y2, amt} (y theo tỉ lệ 0..1) hoặc null. */
  BODY.legBand = function (kind, det, v, H) {
    if (kind !== 'body' || !v.chandai) return null;
    let best = null;
    det.poses.forEach((P) => {
      const g = geom(P);
      if (!g.hm || !g.ok(25, 26)) return;
      const size = g.torso || g.hw;
      if (!best || size > best.size) best = { size, g };
    });
    if (!best) return null;
    const { g } = best, L = g.L;
    const y1 = g.hm.y + (g.torso || g.hw) * 0.04;
    const feet = [27, 28, 29, 30, 31, 32].filter((i) => L[i] && L[i].v > 0.3).map((i) => L[i].y);
    const knee = Math.max(L[25].y, L[26].y);
    const y2 = feet.length ? Math.max(...feet) - (Math.max(...feet) - knee) * 0.08 : Math.min(H, knee + (knee - y1));
    if (y2 - y1 < H * 0.05) return null;
    return { y1: y1 / H, y2: Math.min(1, y2 / H), amt: v.chandai * 0.0025 };
  };

  /* ---------------- Khuôn mặt (478 điểm mốc) ---------------- */
  const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
  function faceField(F, det, v) {
    det.faces.forEach((lm) => {
      const P = (i) => lm[i];
      const oval = OVAL.map(P);
      const c = { x: oval.reduce((s, p) => s + p.x, 0) / oval.length, y: oval.reduce((s, p) => s + p.y, 0) / oval.length };
      const fw = dist(P(234), P(454)), fh = dist(P(10), P(152));
      const ax = (P(152).x - P(10).x) / (fh || 1), ay = (P(152).y - P(10).y) / (fh || 1); // trục dọc mặt (xử lý mặt nghiêng)
      const nx = ay, ny = -ax;
      const along = (p) => (p.x - c.x) * ax + (p.y - c.y) * ay;
      const across = (p) => (p.x - c.x) * nx + (p.y - c.y) * ny;
      if (v.mat || v.gomat) {
        const src = [], dst = [];
        oval.forEach((p) => {
          const t = along(p) / (fh / 2); // -1 (trán) .. 1 (cằm)
          const s = across(p);
          let k = 0;
          if (v.mat && t > -0.1) k += v.mat * 0.0016 * smooth(-0.1, 0.55, t);
          if (v.gomat && t > -0.45 && t < 0.35) k += v.gomat * 0.0012 * (1 - Math.abs(t + 0.05) / 0.4);
          if (k <= 0) return;
          src.push(p);
          dst.push({ x: p.x - nx * s * k, y: p.y - ny * s * k });
        });
        if (src.length) moveMany(F, src, dst, fw * 0.3);
      }
      if (v.cam) {
        const off = (v.cam / 100) * 0.09 * fh;
        const ids = [152, 148, 377, 176, 400, 149, 378];
        const wts = [1, 0.8, 0.8, 0.55, 0.55, 0.3, 0.3];
        const src = ids.map(P), dst = src.map((p, i) => ({ x: p.x + ax * off * wts[i], y: p.y + ay * off * wts[i] }));
        moveMany(F, src, dst, fw * 0.32);
      }
      if (v.matto) {
        const eye = (iris, a, b) => ({ c: lm.length > 473 ? P(iris) : mid(P(a), P(b)), w: dist(P(a), P(b)) });
        [eye(468, 33, 133), eye(473, 362, 263)].forEach((e) => bulge(F, e.c, e.w * 1.05, v.matto * 0.0028));
      }
      if (v.mui) {
        const tip = P(4), wl = P(129), wr = P(358), top = P(168), base = P(2);
        const hw = dist(wl, wr) / 2, len = dist(top, base);
        squeezeX(F, (wl.x + wr.x) / 2, tip.y, hw, len * 0.75, len * 0.35, v.mui * 0.0032);
      }
    });
  }

  global.BODY = BODY;
})(typeof self !== 'undefined' ? self : this);
