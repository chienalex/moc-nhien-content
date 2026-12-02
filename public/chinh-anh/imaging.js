/* Mộc Nhiên – Chỉnh ảnh: các thuật toán xử lý điểm ảnh (chạy hoàn toàn trên máy, không cần mạng). */
'use strict';
(function (global) {
  const IMG = {};

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smooth = (a, b, x) => {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

  IMG.copy = (img) => new ImageData(new Uint8ClampedArray(img.data), img.width, img.height);

  /* ---------------- Làm mờ (box blur tách trục) ---------------- */
  function blurH(s, d, w, h, r) {
    const div = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      const row = y * w * 4;
      let sr = 0, sg = 0, sb = 0;
      for (let i = -r; i <= r; i++) {
        const k = row + (i < 0 ? 0 : i >= w ? w - 1 : i) * 4;
        sr += s[k]; sg += s[k + 1]; sb += s[k + 2];
      }
      for (let x = 0; x < w; x++) {
        const k = row + x * 4;
        d[k] = sr / div; d[k + 1] = sg / div; d[k + 2] = sb / div; d[k + 3] = s[k + 3];
        const ka = row + (x + r + 1 < w ? x + r + 1 : w - 1) * 4;
        const kr = row + (x - r > 0 ? x - r : 0) * 4;
        sr += s[ka] - s[kr]; sg += s[ka + 1] - s[kr + 1]; sb += s[ka + 2] - s[kr + 2];
      }
    }
  }
  function blurV(s, d, w, h, r) {
    const div = 2 * r + 1, stride = w * 4;
    for (let x = 0; x < w; x++) {
      const col = x * 4;
      let sr = 0, sg = 0, sb = 0;
      for (let i = -r; i <= r; i++) {
        const k = col + (i < 0 ? 0 : i >= h ? h - 1 : i) * stride;
        sr += s[k]; sg += s[k + 1]; sb += s[k + 2];
      }
      for (let y = 0; y < h; y++) {
        const k = col + y * stride;
        d[k] = sr / div; d[k + 1] = sg / div; d[k + 2] = sb / div; d[k + 3] = s[k + 3];
        const ka = col + (y + r + 1 < h ? y + r + 1 : h - 1) * stride;
        const kr = col + (y - r > 0 ? y - r : 0) * stride;
        sr += s[ka] - s[kr]; sg += s[ka + 1] - s[kr + 1]; sb += s[ka + 2] - s[kr + 2];
      }
    }
  }
  /** Làm mờ ảnh RGBA, trả về mảng mới. passes=2–3 cho kết quả gần Gaussian. */
  IMG.blur = function (src, w, h, r, passes = 2) {
    r = Math.max(1, Math.round(r));
    const tmp = new Uint8ClampedArray(src.length);
    const out = new Uint8ClampedArray(src.length);
    blurH(src, tmp, w, h, r); blurV(tmp, out, w, h, r);
    for (let p = 1; p < passes; p++) { blurH(out, tmp, w, h, r); blurV(tmp, out, w, h, r); }
    return out;
  };

  /** Làm mờ mặt nạ 1 kênh (Float32). */
  function blur1(src, w, h, r, passes = 2) {
    r = Math.max(1, Math.round(r));
    const div = 2 * r + 1;
    let a = src, tmp = new Float32Array(src.length), out = new Float32Array(src.length);
    for (let p = 0; p < passes; p++) {
      for (let y = 0; y < h; y++) {
        const row = y * w; let s = 0;
        for (let i = -r; i <= r; i++) s += a[row + (i < 0 ? 0 : i >= w ? w - 1 : i)];
        for (let x = 0; x < w; x++) {
          tmp[row + x] = s / div;
          s += a[row + (x + r + 1 < w ? x + r + 1 : w - 1)] - a[row + (x - r > 0 ? x - r : 0)];
        }
      }
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let i = -r; i <= r; i++) s += tmp[(i < 0 ? 0 : i >= h ? h - 1 : i) * w + x];
        for (let y = 0; y < h; y++) {
          out[y * w + x] = s / div;
          s += tmp[(y + r + 1 < h ? y + r + 1 : h - 1) * w + x] - tmp[(y - r > 0 ? y - r : 0) * w + x];
        }
      }
      a = out;
    }
    return out;
  }

  /* ---------------- Độ nét ---------------- */
  function sharpenRaw(src, w, h, amount) {
    const out = new Uint8ClampedArray(src.length);
    const k = amount / 100;
    if (k > 0) {
      const bl = IMG.blur(src, w, h, Math.max(1, Math.round(Math.min(w, h) / 900)), 1);
      const a = k * 1.8;
      for (let i = 0; i < src.length; i += 4) {
        out[i] = src[i] + (src[i] - bl[i]) * a;
        out[i + 1] = src[i + 1] + (src[i + 1] - bl[i + 1]) * a;
        out[i + 2] = src[i + 2] + (src[i + 2] - bl[i + 2]) * a;
        out[i + 3] = src[i + 3];
      }
    } else {
      const bl = IMG.blur(src, w, h, Math.max(1, Math.round(Math.min(w, h) / 500)), 2);
      const a = -k;
      for (let i = 0; i < src.length; i += 4) {
        out[i] = src[i] + (bl[i] - src[i]) * a;
        out[i + 1] = src[i + 1] + (bl[i + 1] - src[i + 1]) * a;
        out[i + 2] = src[i + 2] + (bl[i + 2] - src[i + 2]) * a;
        out[i + 3] = src[i + 3];
      }
    }
    return out;
  }

  /* ---------------- Chỉnh màu cơ bản ---------------- */
  function toneLut(brightness, contrast) {
    const b = brightness / 100, c = contrast / 100;
    const cf = c >= 0 ? 1 + c * 1.2 : 1 + c * 0.75;
    const lut = new Float32Array(256);
    for (let v = 0; v < 256; v++) {
      let x = v / 255;
      if (b > 0) x = 1 - Math.pow(1 - x, 1 + b * 1.2);
      else if (b < 0) x = Math.pow(x, 1 - b * 1.2);
      x = (x - 0.5) * cf + 0.5;
      lut[v] = x * 255;
    }
    return lut;
  }

  /** p: { brightness, contrast, saturation, sharpness } trong khoảng -100..100 */
  IMG.adjust = function (img, p) {
    const w = img.width, h = img.height;
    const src = p.sharpness ? sharpenRaw(img.data, w, h, p.sharpness) : img.data;
    const out = new ImageData(w, h), o = out.data;
    const lut = toneLut(p.brightness || 0, p.contrast || 0);
    const s = 1 + (p.saturation || 0) / 100;
    for (let i = 0; i < src.length; i += 4) {
      let r = lut[src[i]], g = lut[src[i + 1]], b = lut[src[i + 2]];
      if (s !== 1) {
        const L = lum(r, g, b);
        r = L + (r - L) * s; g = L + (g - L) * s; b = L + (b - L) * s;
      }
      o[i] = r; o[i + 1] = g; o[i + 2] = b; o[i + 3] = src[i + 3];
    }
    return out;
  };

  /* ---------------- Bộ lọc màu ---------------- */
  IMG.FILTERS = [
    { id: 'goc', name: 'Gốc' },
    { id: 'trong', name: 'Trong trẻo', bright: 8, contrast: 10, sat: 12, temp: -4 },
    { id: 'kem', name: 'Kem sữa', bright: 12, contrast: -12, fade: 14, temp: 8, sat: -8 },
    { id: 'hong', name: 'Hồng đào', bright: 8, sat: 4, rgb: [10, -4, 8], hl: [6, 0, 4] },
    { id: 'am', name: 'Nắng ấm', bright: 4, temp: 22, sat: 8, contrast: 6 },
    { id: 'lanh', name: 'Mát lạnh', bright: 4, temp: -22, contrast: 6, sat: -4 },
    { id: 'film', name: 'Film Mộc', contrast: 10, fade: 18, sat: -12, sh: [-8, 6, 12], hl: [12, 6, -6] },
    { id: 'hoaico', name: 'Hoài cổ', contrast: -8, fade: 28, sat: -22, temp: 14 },
    { id: 'suong', name: 'Sương sớm', bright: 12, fade: 26, sat: -28, temp: -8 },
    { id: 'rucro', name: 'Rực rỡ', sat: 38, contrast: 16, bright: 2 },
    { id: 'dienanh', name: 'Điện ảnh', contrast: 18, sat: -6, sh: [-14, 4, 16], hl: [16, 6, -12] },
    { id: 'reu', name: 'Rêu xanh', contrast: 8, sat: -10, rgb: [-6, 8, -2], sh: [-6, 8, 2] },
    { id: 'sepia', name: 'Nâu sepia', sepia: 1, contrast: 6, fade: 8 },
    { id: 'denTrang', name: 'Đen trắng', gray: true, contrast: 18 },
    { id: 'xamMem', name: 'Xám mềm', gray: true, fade: 18, contrast: -6, bright: 4 },
  ];

  IMG.applyFilter = function (img, f, amount = 1) {
    const w = img.width, h = img.height, src = img.data;
    const out = new ImageData(w, h), o = out.data;
    if (!f || f.id === 'goc' || amount <= 0) { o.set(src); return out; }
    const base = toneLut(f.bright || 0, f.contrast || 0);
    const t = (f.temp || 0) * 0.9, rgb = f.rgb || [0, 0, 0];
    const fd = ((f.fade || 0) / 100) * 0.9;
    const luts = [0, 1, 2].map((ch) => {
      const L = new Float32Array(256);
      const off = (ch === 0 ? t : ch === 2 ? -t : 0) + rgb[ch];
      for (let v = 0; v < 256; v++) {
        let x = base[v] + off;
        x = fd * 64 + x * (1 - fd * 0.35); // nâng vùng tối, hạ nhẹ vùng sáng → “phai màu”
        L[v] = x;
      }
      return L;
    });
    const sh = f.sh || [0, 0, 0], hl = f.hl || [0, 0, 0];
    const split = !!(f.sh || f.hl);
    const s = 1 + (f.sat || 0) / 100;
    const sep = f.sepia || 0;
    for (let i = 0; i < src.length; i += 4) {
      let r = luts[0][src[i]], g = luts[1][src[i + 1]], b = luts[2][src[i + 2]];
      if (split) {
        const l = lum(r, g, b) / 255, ls = (1 - l) * (1 - l), lh = l * l;
        r += sh[0] * ls + hl[0] * lh; g += sh[1] * ls + hl[1] * lh; b += sh[2] * ls + hl[2] * lh;
      }
      if (f.gray) {
        r = g = b = lum(r, g, b);
      } else if (s !== 1) {
        const L = lum(r, g, b);
        r = L + (r - L) * s; g = L + (g - L) * s; b = L + (b - L) * s;
      }
      if (sep) {
        const sr = 0.393 * r + 0.769 * g + 0.189 * b;
        const sg = 0.349 * r + 0.686 * g + 0.168 * b;
        const sb = 0.272 * r + 0.534 * g + 0.131 * b;
        r += (sr - r) * sep; g += (sg - g) * sep; b += (sb - b) * sep;
      }
      if (amount < 1) {
        r = src[i] + (r - src[i]) * amount;
        g = src[i + 1] + (g - src[i + 1]) * amount;
        b = src[i + 2] + (b - src[i + 2]) * amount;
      }
      o[i] = r; o[i + 1] = g; o[i + 2] = b; o[i + 3] = src[i + 3];
    }
    return out;
  };

  /* ---------------- Nhận diện vùng da ---------------- */
  /** Trả về mặt nạ 0..1 cho vùng có màu da (theo không gian YCbCr), đã làm mềm biên. */
  IMG.skinMask = function (img) {
    const w = img.width, h = img.height, d = img.data;
    const m = new Float32Array(w * h);
    for (let i = 0, j = 0; i < m.length; i++, j += 4) {
      const r = d[j], g = d[j + 1], b = d[j + 2];
      const y = lum(r, g, b);
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      const dcb = (cb - 110) / 21, dcr = (cr - 150) / 19;
      let v = clamp01(1.7 - (dcb * dcb + dcr * dcr));
      v *= smooth(30, 75, y);
      if (!(r > b && r >= g * 0.95)) v *= 0.25;
      m[i] = v;
    }
    return blur1(m, w, h, Math.max(1, Math.round(Math.min(w, h) / 140)));
  };
  const getMask = (img, cache) => (cache ? cache.mask || (cache.mask = IMG.skinMask(img)) : IMG.skinMask(img));

  /* ---------------- Làm trắng da ---------------- */
  IMG.whiten = function (img, amount, cache) {
    const w = img.width, h = img.height, d = img.data;
    const mask = getMask(img, cache);
    const out = new ImageData(w, h), o = out.data;
    const k = amount / 100;
    for (let i = 0, j = 0; i < mask.length; i++, j += 4) {
      let r = d[j], g = d[j + 1], b = d[j + 2];
      const t = mask[i] * k;
      if (t > 0.002) {
        const L = lum(r, g, b);
        // bớt vàng/xỉn
        r += (L - r) * t * 0.22; g += (L - g) * t * 0.18; b += (L - b) * t * 0.1 + t * 5;
        // nâng sáng mềm (kiểu screen)
        const lift = t * 0.55;
        r += (255 - r) * lift; g += (255 - g) * lift; b += (255 - b) * lift;
        r += t * 3; // giữ sắc hồng
      }
      o[j] = r; o[j + 1] = g; o[j + 2] = b; o[j + 3] = d[j + 3];
    }
    return out;
  };

  /* ---------------- Mịn da (giữ chi tiết mắt, môi, tóc) ---------------- */
  IMG.smoothSkin = function (img, amount, cache) {
    const w = img.width, h = img.height, d = img.data;
    const mask = getMask(img, cache);
    let bl = cache && cache.smoothBlur;
    if (!bl) {
      bl = IMG.blur(d, w, h, Math.max(2, Math.round(Math.min(w, h) / 170)), 2);
      if (cache) cache.smoothBlur = bl;
    }
    const out = new ImageData(w, h), o = out.data;
    const k = amount / 100;
    const sig = 12 + k * 20, inv = 1 / (2 * sig * sig);
    for (let i = 0, j = 0; i < mask.length; i++, j += 4) {
      const r = d[j], g = d[j + 1], b = d[j + 2];
      const t = mask[i] * k;
      if (t > 0.002) {
        const diff = (Math.abs(r - bl[j]) + Math.abs(g - bl[j + 1]) + Math.abs(b - bl[j + 2])) / 3;
        const a = t * Math.exp(-diff * diff * inv) * 0.95;
        o[j] = r + (bl[j] - r) * a; o[j + 1] = g + (bl[j + 1] - g) * a; o[j + 2] = b + (bl[j + 2] - b) * a;
      } else {
        o[j] = r; o[j + 1] = g; o[j + 2] = b;
      }
      o[j + 3] = d[j + 3];
    }
    return out;
  };

  /* ---------------- Đều màu da / xóa thâm tự động ---------------- */
  IMG.evenTone = function (img, amount, cache) {
    const w = img.width, h = img.height, d = img.data;
    const mask = getMask(img, cache);
    let bl = cache && cache.toneBlur;
    if (!bl) {
      bl = IMG.blur(d, w, h, Math.max(4, Math.round(Math.min(w, h) / 45)), 3);
      if (cache) cache.toneBlur = bl;
    }
    const out = new ImageData(w, h), o = out.data;
    const k = amount / 100;
    for (let i = 0, j = 0; i < mask.length; i++, j += 4) {
      let r = d[j], g = d[j + 1], b = d[j + 2];
      const t = mask[i] * k;
      if (t > 0.002) {
        const L = lum(r, g, b), Lb = lum(bl[j], bl[j + 1], bl[j + 2]);
        if (L < Lb) {
          const nl = L + (Lb - L) * t * 0.9;
          const sc = nl / Math.max(L, 1);
          r *= sc; g *= sc; b *= sc;
          const c = t * 0.3;
          r += (bl[j] - r) * c; g += (bl[j + 1] - g) * c; b += (bl[j + 2] - b) * c;
        }
      }
      o[j] = r; o[j + 1] = g; o[j + 2] = b; o[j + 3] = d[j + 3];
    }
    return out;
  };

  /* ---------------- Làm nét ảnh HD (nét chi tiết + tăng độ trong) ---------------- */
  IMG.enhance = function (img, amount, cache) {
    const w = img.width, h = img.height, d = img.data;
    let fine = cache && cache.fine, wide = cache && cache.wide;
    if (!fine) {
      fine = IMG.blur(d, w, h, Math.max(1, Math.round(Math.min(w, h) / 1000)), 1);
      wide = IMG.blur(d, w, h, Math.max(3, Math.round(Math.min(w, h) / 60)), 2);
      if (cache) { cache.fine = fine; cache.wide = wide; }
    }
    const k = amount / 100, a = k * 1.6, c = k * 0.35;
    const out = new ImageData(w, h), o = out.data;
    for (let j = 0; j < d.length; j += 4) {
      for (let ch = 0; ch < 3; ch++) {
        const v = d[j + ch];
        let x = v + (v - fine[j + ch]) * a; // chi tiết nhỏ
        x += (v - wide[j + ch]) * c; // độ trong (clarity)
        o[j + ch] = x;
      }
      o[j + 3] = d[j + 3];
    }
    return out;
  };

  /* ---------------- Xóa mụn (cọ chữa lành) ---------------- */
  function ringSamples(d, w, h, cx, cy, R, N) {
    const out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const x = Math.round(cx + Math.cos(a) * R), y = Math.round(cy + Math.sin(a) * R);
      let r = 0, g = 0, b = 0, n = 0;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const xx = Math.min(w - 1, Math.max(0, x + ox)), yy = Math.min(h - 1, Math.max(0, y + oy));
          const k = (yy * w + xx) * 4;
          r += d[k]; g += d[k + 1]; b += d[k + 2]; n++;
        }
      }
      out[i * 3] = r / n; out[i * 3 + 1] = g / n; out[i * 3 + 2] = b / n;
    }
    return out;
  }
  function meanOf(arr) {
    let r = 0, g = 0, b = 0;
    const n = arr.length / 3;
    for (let i = 0; i < arr.length; i += 3) { r += arr[i]; g += arr[i + 1]; b += arr[i + 2]; }
    return [r / n, g / n, b / n];
  }

  /** Xóa mụn tại (cx,cy) bán kính R. Sửa trực tiếp img, trả về vùng đã đổi {x,y,w,h}. */
  IMG.heal = function (img, cx, cy, R) {
    const w = img.width, h = img.height, d = img.data;
    R = Math.max(2, R);
    const Ro = R * 1.3, Rr = R * 1.1, N = 32;
    const T = ringSamples(d, w, h, cx, cy, Rr, N);
    const Tm = meanOf(T);

    // tìm vùng da “sạch” lân cận có viền giống nhất
    let best = null, bestScore = Infinity;
    for (const mul of [2.3, 3.0, 4.0]) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const sx = cx + Math.cos(a) * R * mul, sy = cy + Math.sin(a) * R * mul;
        if (sx - Ro < 0 || sy - Ro < 0 || sx + Ro >= w || sy + Ro >= h) continue;
        const S = ringSamples(d, w, h, sx, sy, Rr, N);
        const inner = ringSamples(d, w, h, sx, sy, R * 0.5, 8);
        const Sm = meanOf(S), Im = meanOf(inner);
        let score = 0;
        for (let i = 0; i < S.length; i++) score += Math.abs(S[i] - T[i]);
        score += (Math.abs(Im[0] - Sm[0]) + Math.abs(Im[1] - Sm[1]) + Math.abs(Im[2] - Sm[2])) * N * 0.8;
        score += (Math.abs(Sm[0] - Tm[0]) + Math.abs(Sm[1] - Tm[1]) + Math.abs(Sm[2] - Tm[2])) * N * 0.3;
        score *= 1 + (mul - 2.3) * 0.15; // ưu tiên chỗ gần
        if (score < bestScore) { bestScore = score; best = { sx, sy, S }; }
      }
    }

    const x0 = Math.max(0, Math.floor(cx - Ro)), y0 = Math.max(0, Math.floor(cy - Ro));
    const x1 = Math.min(w - 1, Math.ceil(cx + Ro)), y1 = Math.min(h - 1, Math.ceil(cy + Ro));

    // sao chép vùng nguồn trước khi ghi đè
    let srcBuf = null, bx0 = 0, by0 = 0, bw = 0, dx = 0, dy = 0;
    if (best) {
      dx = Math.round(best.sx - cx); dy = Math.round(best.sy - cy);
      bx0 = Math.max(0, x0 + dx); by0 = Math.max(0, y0 + dy);
      const bx1 = Math.min(w - 1, x1 + dx), by1 = Math.min(h - 1, y1 + dy);
      bw = bx1 - bx0 + 1;
      srcBuf = new Uint8ClampedArray(bw * (by1 - by0 + 1) * 4);
      for (let y = by0; y <= by1; y++) {
        srcBuf.set(d.subarray((y * w + bx0) * 4, (y * w + bx1 + 1) * 4), (y - by0) * bw * 4);
      }
    }
    const ringX = new Float32Array(N), ringY = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      ringX[i] = cx + Math.cos(a) * Rr; ringY[i] = cy + Math.sin(a) * Rr;
    }
    const S = best ? best.S : null;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dist = Math.hypot(x - cx, y - cy);
        if (dist > Ro) continue;
        const alpha = dist <= R * 0.85 ? 1 : 1 - smooth(R * 0.85, Ro, dist);
        if (alpha <= 0) continue;
        // nội suy độ lệch màu từ viền (healing)
        let wsum = 0, or = 0, og = 0, ob = 0;
        for (let i = 0; i < N; i++) {
          const ddx = x - ringX[i], ddy = y - ringY[i];
          const wt = 1 / (ddx * ddx + ddy * ddy + 1);
          wsum += wt;
          if (S) {
            or += wt * (T[i * 3] - S[i * 3]); og += wt * (T[i * 3 + 1] - S[i * 3 + 1]); ob += wt * (T[i * 3 + 2] - S[i * 3 + 2]);
          } else {
            or += wt * T[i * 3]; og += wt * T[i * 3 + 1]; ob += wt * T[i * 3 + 2];
          }
        }
        or /= wsum; og /= wsum; ob /= wsum;
        let r = or, g = og, b = ob;
        if (srcBuf) {
          const sx = Math.min(w - 1, Math.max(0, x + dx)) - bx0, sy = Math.min(h - 1, Math.max(0, y + dy)) - by0;
          const k = (sy * bw + sx) * 4;
          r += srcBuf[k]; g += srcBuf[k + 1]; b += srcBuf[k + 2];
        }
        const k = (y * w + x) * 4;
        d[k] += (r - d[k]) * alpha; d[k + 1] += (g - d[k + 1]) * alpha; d[k + 2] += (b - d[k + 2]) * alpha;
      }
    }
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };

  /* ---------------- Xóa thâm (cọ làm sáng vùng tối theo da xung quanh) ---------------- */
  IMG.lightenSpot = function (img, cx, cy, R, strength) {
    const w = img.width, h = img.height, d = img.data;
    R = Math.max(2, R);
    const N = 24;
    const ring = ringSamples(d, w, h, cx, cy, R * 1.08, N);
    const ls = [];
    for (let i = 0; i < N; i++) ls.push([lum(ring[i * 3], ring[i * 3 + 1], ring[i * 3 + 2]), i]);
    ls.sort((a, b) => a[0] - b[0]);
    let rr = 0, rg = 0, rb = 0, n = 0;
    for (let q = Math.floor(N / 2); q < N; q++) {
      const i = ls[q][1];
      rr += ring[i * 3]; rg += ring[i * 3 + 1]; rb += ring[i * 3 + 2]; n++;
    }
    rr /= n; rg /= n; rb /= n;
    const ringL = lum(rr, rg, rb);
    const x0 = Math.max(0, Math.floor(cx - R)), y0 = Math.max(0, Math.floor(cy - R));
    const x1 = Math.min(w - 1, Math.ceil(cx + R)), y1 = Math.min(h - 1, Math.ceil(cy + R));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const q = ((x - cx) * (x - cx) + (y - cy) * (y - cy)) / (R * R);
        if (q >= 1) continue;
        const f = (1 - q) * (1 - q);
        const k = (y * w + x) * 4;
        let r = d[k], g = d[k + 1], b = d[k + 2];
        const L = lum(r, g, b);
        if (L >= ringL) continue;
        const t = f * strength;
        const sc = (L + (ringL - L) * t) / Math.max(L, 1);
        r *= sc; g *= sc; b *= sc;
        const c = t * 0.35;
        r += (rr - r) * c; g += (rg - g) * c; b += (rb - b) * c;
        d[k] = r; d[k + 1] = g; d[k + 2] = b;
      }
    }
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };

  /* ---------------- Làm cao: kéo giãn một dải ngang ---------------- */
  IMG.stretchBand = function (img, y1n, y2n, amt) {
    const w = img.width, h = img.height, d = img.data;
    const Y1 = Math.min(y1n, y2n) * h, Y2 = Math.max(y1n, y2n) * h;
    const band = Y2 - Y1;
    const H = Math.max(1, Math.round(h + band * amt));
    const out = new ImageData(w, H), o = out.data;
    const rowBytes = w * 4;
    for (let Y = 0; Y < H; Y++) {
      let sy;
      if (Y < Y1) sy = Y;
      else if (Y < Y1 + band * (1 + amt)) sy = Y1 + (Y - Y1) / (1 + amt);
      else sy = Y - band * amt;
      sy = Math.min(h - 1, Math.max(0, sy));
      const a = Math.floor(sy), b = Math.min(h - 1, a + 1), f = sy - a;
      const oa = a * rowBytes, ob = b * rowBytes, oo = Y * rowBytes;
      if (f < 0.001) { o.set(d.subarray(oa, oa + rowBytes), oo); continue; }
      for (let i = 0; i < rowBytes; i++) o[oo + i] = d[oa + i] + (d[ob + i] - d[oa + i]) * f;
    }
    return out;
  };

  /* ---------------- Bóp dáng (liquify) ---------------- */
  function bilerp(arr, w, h, x, y) {
    if (x < 0) x = 0; else if (x > w - 1) x = w - 1;
    if (y < 0) y = 0; else if (y > h - 1) y = h - 1;
    const x0 = x | 0, y0 = y | 0, x1 = x0 + 1 < w ? x0 + 1 : x0, y1 = y0 + 1 < h ? y0 + 1 : y0;
    const fx = x - x0, fy = y - y0;
    const a = arr[y0 * w + x0], b = arr[y0 * w + x1], c = arr[y1 * w + x0], e = arr[y1 * w + x1];
    return (a + (b - a) * fx) * (1 - fy) + (c + (e - c) * fx) * fy;
  }
  IMG.bilerpField = bilerp;

  /** Lấy mẫu RGBA song tuyến tại (x,y), ghi vào o[k..k+3]. */
  function sampleInto(d, w, h, x, y, o, k) {
    if (x < 0) x = 0; else if (x > w - 1) x = w - 1;
    if (y < 0) y = 0; else if (y > h - 1) y = h - 1;
    const x0 = x | 0, y0 = y | 0, x1 = x0 + 1 < w ? x0 + 1 : x0, y1 = y0 + 1 < h ? y0 + 1 : y0;
    const fx = x - x0, fy = y - y0;
    const i00 = (y0 * w + x0) * 4, i10 = (y0 * w + x1) * 4, i01 = (y1 * w + x0) * 4, i11 = (y1 * w + x1) * 4;
    for (let c = 0; c < 4; c++) {
      const top = d[i00 + c] + (d[i10 + c] - d[i00 + c]) * fx;
      const bot = d[i01 + c] + (d[i11 + c] - d[i01 + c]) * fx;
      o[k + c] = top + (bot - top) * fy;
    }
  }
  IMG.sampleInto = sampleInto;

  /** Áp trường dịch chuyển (đo ở độ phân giải xem trước fw×fh) lên ảnh gốc độ phân giải đầy đủ. */
  IMG.warpFull = function (img, fdx, fdy, fw, fh) {
    const w = img.width, h = img.height, d = img.data;
    const out = new ImageData(w, h), o = out.data;
    const sx = fw / w, sy = fh / h;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const fx = x * sx, fy = y * sy;
        const ddx = bilerp(fdx, fw, fh, fx, fy) / sx, ddy = bilerp(fdy, fw, fh, fx, fy) / sy;
        const k = (y * w + x) * 4;
        if (ddx === 0 && ddy === 0) { o[k] = d[k]; o[k + 1] = d[k + 1]; o[k + 2] = d[k + 2]; o[k + 3] = d[k + 3]; continue; }
        sampleInto(d, w, h, x + ddx, y + ddy, o, k);
      }
    }
    return out;
  };

  /* ---------------- Xóa phông: giữ nét vùng chọn, làm mờ dần ra ngoài ---------------- */
  /** p: { cx, cy (0..1), r (tỉ lệ theo cạnh ngắn), feather (0..1), shape: 'tron' | 'ngang' } */
  IMG.focusBlur = function (img, blurred, p) {
    const w = img.width, h = img.height, d = img.data;
    const out = new ImageData(w, h), o = out.data;
    const base = Math.min(w, h), R = Math.max(1, p.r * base), F = R * (0.15 + p.feather * 1.6);
    const cx = p.cx * w, cy = p.cy * h;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dist = p.shape === 'ngang' ? Math.abs(y - cy) : Math.hypot(x - cx, y - cy);
        const t = smooth(R, R + F, dist);
        const k = (y * w + x) * 4;
        if (t <= 0) { o[k] = d[k]; o[k + 1] = d[k + 1]; o[k + 2] = d[k + 2]; }
        else if (t >= 1) { o[k] = blurred[k]; o[k + 1] = blurred[k + 1]; o[k + 2] = blurred[k + 2]; }
        else {
          o[k] = d[k] + (blurred[k] - d[k]) * t;
          o[k + 1] = d[k + 1] + (blurred[k + 1] - d[k + 1]) * t;
          o[k + 2] = d[k + 2] + (blurred[k + 2] - d[k + 2]) * t;
        }
        o[k + 3] = d[k + 3];
      }
    }
    return out;
  };

  /** Làm trong suốt các điểm ảnh gần màu trắng (xóa nền trắng của logo). */
  IMG.removeWhite = function (img) {
    const out = IMG.copy(img), o = out.data;
    for (let k = 0; k < o.length; k += 4) {
      const m = Math.min(o[k], o[k + 1], o[k + 2]);
      if (m > 200) o[k + 3] = o[k + 3] * (1 - smooth(200, 245, m));
    }
    return out;
  };

  global.IMG = IMG;
})(typeof self !== 'undefined' ? self : this);
