/* Mộc Nhiên – Chỉnh ảnh: giao diện & công cụ. Mọi xử lý diễn ra trên máy, ảnh không gửi đi đâu. */
'use strict';
(function () {
  const IMG = self.IMG;
  const $ = (s, r = document) => r.querySelector(s);
  const MAX_WORK = 2048; // cạnh dài tối đa khi chỉnh (đủ nét cho Facebook/Zalo/Instagram)
  const MAX_PREVIEW = 1080; // cạnh dài khi xem trước thanh trượt
  const MAX_HISTORY = 6;

  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctxOf = (c) => c.getContext('2d', { willReadFrequently: true });
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

  const S = {
    base: null,
    baseCanvas: mk(1, 1),
    preview: null,
    previewCanvas: mk(1, 1),
    originalCanvas: mk(1, 1),
    history: [],
    future: [],
    tool: null,
    comparing: false,
    dirty: false,
    view: { z: 1, x: 0, y: 0 },
    tab: 'dep',
  };

  /* ---------------- Icon (nét 1.75, kiểu Lucide) ---------------- */
  const P = {
    filter: '<circle cx="9" cy="9" r="5.5"/><circle cx="15" cy="9" r="5.5"/><circle cx="12" cy="15" r="5.5"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
    face: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8"/><path d="M9 9.5h.01M15 9.5h.01"/>',
    body: '<circle cx="12" cy="4.5" r="2"/><path d="M8 9h8l-1.5 5 1.5 8M8 9l1.5 5L8 22M12 14v8"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    drop: '<path d="M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3z"/>',
    dot: '<circle cx="12" cy="12" r="8"/><circle cx="10" cy="10" r="1.6"/><circle cx="14.5" cy="13" r="1.2"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-1.2-1-1.4-1-2.4 0-.9.7-1.5 1.6-1.5H17a4 4 0 0 0 4-4C21 6.7 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    waist: '<path d="M7 3c0 5 3 6 3 9s-3 4-3 9M17 3c0 5-3 6-3 9s3 4 3 9"/><path d="M4 12h3M20 12h-3"/>',
    arm: '<path d="M5 20c2-6 3-9 6-11 2-1.3 4-1 5 .5 1.2 1.8 0 3.5-2 4.5l-3 1.5"/><path d="M15 3l2 3M19 5l-2 1"/>',
    height: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>',
    rotL: '<path d="M3 4v5h5"/><path d="M3.5 13a8.5 8.5 0 1 0 2-7.5L3 9"/>',
    rotR: '<path d="M21 4v5h-5"/><path d="M20.5 13a8.5 8.5 0 1 1-2-7.5L21 9"/>',
    flipH: '<path d="M12 3v18"/><path d="M8 7L3 12l5 5V7zM16 7l5 5-5 5V7z"/>',
    flipV: '<path d="M3 12h18"/><path d="M7 8l5-5 5 5H7zM7 16l5 5 5-5H7z"/>',
  };
  const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[name] || ''}</svg>`;

  /* ---------------- Màn hình hiển thị ---------------- */
  const stage = $('#stage');
  const view = $('#view');
  const vctx = view.getContext('2d');
  let vw = 1, vh = 1, dpr = 1;

  function resizeView() {
    const r = stage.getBoundingClientRect();
    dpr = Math.min(3, window.devicePixelRatio || 1);
    vw = Math.max(1, r.width); vh = Math.max(1, r.height);
    view.width = Math.round(vw * dpr); view.height = Math.round(vh * dpr);
    draw(true);
  }
  new ResizeObserver(resizeView).observe(stage);

  function currentSource() {
    if (S.comparing) return S.tool ? S.baseCanvas : S.originalCanvas;
    return (S.tool && S.tool.canvas) || S.baseCanvas;
  }
  function layout(src = currentSource()) {
    const pad = 12;
    const fit = Math.min((vw - pad * 2) / src.width, (vh - pad * 2) / src.height);
    const sc = fit * S.view.z;
    return { sc, fit, w: src.width, h: src.height, ox: vw / 2 - (src.width * sc) / 2 + S.view.x, oy: vh / 2 - (src.height * sc) / 2 + S.view.y };
  }
  let drawQueued = false;
  function draw(now) {
    if (now === true) { drawQueued = false; render(); return; }
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => { drawQueued = false; render(); });
  }
  function render() {
    vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    vctx.clearRect(0, 0, vw, vh);
    if (!S.base) return;
    const src = currentSource();
    const m = layout(src);
    S.map = m;
    vctx.imageSmoothingEnabled = true;
    vctx.imageSmoothingQuality = 'high';
    vctx.drawImage(src, m.ox, m.oy, m.w * m.sc, m.h * m.sc);
    if (!S.comparing && S.tool && S.tool.drawOverlay) S.tool.drawOverlay(vctx, m);
  }
  function resetView() { S.view = { z: 1, x: 0, y: 0 }; draw(); }
  function toSrc(e) {
    const r = view.getBoundingClientRect();
    const m = layout();
    S.map = m;
    return { x: (e.clientX - r.left - m.ox) / m.sc, y: (e.clientY - r.top - m.oy) / m.sc, sx: e.clientX - r.left, sy: e.clientY - r.top };
  }

  /* ---------------- Thông báo / bận ---------------- */
  const busy = $('#busy');
  async function work(label, fn) {
    $('#busyText').textContent = label || 'Đang xử lý…';
    busy.hidden = false;
    await nextFrame();
    try { return await fn(); } finally { busy.hidden = true; }
  }
  let toastTimer = 0;
  function toast(msg, ms = 2600) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), ms);
  }

  /* ---------------- Ảnh & lịch sử ---------------- */
  function setBase(data) {
    S.base = data;
    const c = S.baseCanvas;
    c.width = data.width; c.height = data.height;
    ctxOf(c).putImageData(data, 0, 0);
    const sc = Math.min(1, MAX_PREVIEW / Math.max(data.width, data.height));
    const pc = S.previewCanvas;
    pc.width = Math.max(1, Math.round(data.width * sc)); pc.height = Math.max(1, Math.round(data.height * sc));
    const pctx = ctxOf(pc);
    pctx.imageSmoothingQuality = 'high';
    pctx.drawImage(c, 0, 0, pc.width, pc.height);
    S.preview = pctx.getImageData(0, 0, pc.width, pc.height);
    draw();
  }
  function commit(data) {
    S.history.push(S.base);
    if (S.history.length > MAX_HISTORY) S.history.shift();
    S.future = [];
    S.dirty = true;
    setBase(data);
    updateUndo();
  }
  function undo() {
    if (S.tool) { if (S.tool.undo) S.tool.undo(); return; }
    if (!S.history.length) return;
    S.future.push(S.base);
    setBase(S.history.pop());
    updateUndo();
  }
  function redo() {
    if (S.tool || !S.future.length) return;
    S.history.push(S.base);
    setBase(S.future.pop());
    updateUndo();
  }
  function updateUndo() {
    if (S.tool) {
      $('#btnUndo').disabled = !(S.tool.canUndo && S.tool.canUndo());
      $('#btnRedo').disabled = true;
    } else {
      $('#btnUndo').disabled = !S.history.length;
      $('#btnRedo').disabled = !S.future.length;
    }
  }

  function drawScaled(src, w, h) {
    // thu nhỏ từng nấc 1/2 để ảnh không bị răng cưa
    let cur = src, cw = src.width, ch = src.height;
    while (cw / 2 > w && ch / 2 > h) {
      const nw = Math.round(cw / 2), nh = Math.round(ch / 2);
      const t = mk(nw, nh), tc = t.getContext('2d');
      tc.imageSmoothingQuality = 'high';
      tc.drawImage(cur, 0, 0, nw, nh);
      cur = t; cw = nw; ch = nh;
    }
    const out = mk(w, h), oc = ctxOf(out);
    oc.imageSmoothingQuality = 'high';
    oc.drawImage(cur, 0, 0, w, h);
    return out;
  }

  async function decode(file) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch (e) {
      const url = await new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.onerror = rej;
        fr.readAsDataURL(file);
      });
      return await new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = url;
      });
    }
  }

  async function loadFile(file) {
    if (!file) return;
    if (S.dirty && !confirm('Ảnh đang chỉnh chưa lưu. Mở ảnh mới?')) return;
    await work('Đang mở ảnh…', async () => {
      let bmp;
      try { bmp = await decode(file); } catch (e) { toast('Không đọc được ảnh này. Hãy thử ảnh JPG/PNG khác.'); return; }
      const iw = bmp.width || bmp.naturalWidth, ih = bmp.height || bmp.naturalHeight;
      const sc = Math.min(1, MAX_WORK / Math.max(iw, ih));
      const w = Math.max(1, Math.round(iw * sc)), h = Math.max(1, Math.round(ih * sc));
      const c = drawScaled(bmp, w, h);
      if (bmp.close) bmp.close();
      const data = ctxOf(c).getImageData(0, 0, w, h);
      if (S.tool) closeTool();
      S.originalCanvas.width = w; S.originalCanvas.height = h;
      ctxOf(S.originalCanvas).putImageData(data, 0, 0);
      S.history = []; S.future = []; S.dirty = false;
      setBase(data);
      resetView();
      document.body.classList.add('has-image');
      updateUndo();
      renderMenu();
    });
  }

  /* ---------------- Thành phần giao diện ---------------- */
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function slider(parent, { label, min, max, value, step = 1, def = 0, fmt, onInput }) {
    const row = el('div', 'srow');
    const lab = el('label', 'srow-label');
    lab.textContent = label;
    const input = el('input');
    input.type = 'range'; input.min = min; input.max = max; input.step = step; input.value = value;
    const out = el('output', 'srow-val');
    const show = () => { const v = +input.value; out.textContent = fmt ? fmt(v) : (v > 0 && min < 0 ? '+' : '') + v; };
    input.addEventListener('input', () => { show(); onInput(+input.value); });
    let lastTap = 0;
    input.addEventListener('pointerdown', () => {
      const now = Date.now();
      if (now - lastTap < 300) { input.value = def; show(); onInput(def); }
      lastTap = now;
    });
    const id = 's' + Math.random().toString(36).slice(2, 8);
    input.id = id; lab.htmlFor = id;
    row.append(lab, input, out);
    parent.append(row);
    show();
    return {
      row,
      set(v, l) { input.value = v; if (l) lab.textContent = l; show(); },
      setRange(a, b) { input.min = a; input.max = b; },
    };
  }
  function chipRow(parent, items, active, onSelect) {
    const row = el('div', 'chips');
    const btns = {};
    items.forEach((it) => {
      const b = el('button', 'chip' + (it.id === active ? ' on' : ''));
      b.type = 'button';
      b.innerHTML = (it.icon ? svg(it.icon) : '') + `<span>${it.label}</span>`;
      b.addEventListener('click', () => {
        Object.values(btns).forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        onSelect(it.id);
      });
      btns[it.id] = b;
      row.append(b);
    });
    parent.append(row);
    return btns;
  }

  /* ---------------- Công cụ: thanh trượt (xem trước nhanh, áp dụng ở độ phân giải đầy đủ) ---------------- */
  function sliderTool({ title, hint, params, render }) {
    return () => {
      const vals = {};
      params.forEach((p) => (vals[p.key] = p.def || 0));
      const canvas = mk(S.preview.width, S.preview.height);
      const cctx = ctxOf(canvas);
      cctx.putImageData(S.preview, 0, 0);
      const pcache = {};
      let running = false, pending = false;
      const refresh = () => {
        if (running) { pending = true; return; }
        running = true;
        requestAnimationFrame(() => {
          const out = render(S.preview, vals, pcache);
          cctx.putImageData(out, 0, 0);
          running = false;
          draw();
          if (pending) { pending = false; refresh(); }
        });
      };
      return {
        title, hint, canvas, zoom: true,
        build(body) {
          if (params.length === 1) {
            const p = params[0];
            slider(body, { label: p.label, min: p.min, max: p.max, value: vals[p.key], def: p.def || 0, onInput: (v) => { vals[p.key] = v; refresh(); } });
            return;
          }
          let cur = params[0];
          const btns = chipRow(body, params.map((p) => ({ id: p.key, label: p.label, icon: p.icon })), cur.key, (k) => {
            cur = params.find((p) => p.key === k);
            s.setRange(cur.min, cur.max);
            s.set(vals[k], cur.label);
          });
          const s = slider(body, {
            label: cur.label, min: cur.min, max: cur.max, value: vals[cur.key],
            onInput: (v) => {
              vals[cur.key] = v;
              btns[cur.key].classList.toggle('changed', v !== 0);
              refresh();
            },
          });
        },
        apply() {
          if (params.every((p) => (vals[p.key] || 0) === (p.def || 0))) return null;
          return render(S.base, vals, {});
        },
      };
    };
  }

  /* ---------------- Công cụ: bộ lọc ---------------- */
  function filterTool() {
    let sel = IMG.FILTERS[0], amount = 100;
    const canvas = mk(S.preview.width, S.preview.height);
    const cctx = ctxOf(canvas);
    cctx.putImageData(S.preview, 0, 0);
    const refresh = () => { cctx.putImageData(IMG.applyFilter(S.preview, sel, amount / 100), 0, 0); draw(); };
    return {
      title: 'Bộ lọc màu', canvas, zoom: true,
      build(body) {
        const strip = el('div', 'filters');
        const T = 128;
        const s = Math.min(S.preview.width, S.preview.height);
        const tc = mk(T, T), tctx = ctxOf(tc);
        tctx.imageSmoothingQuality = 'high';
        tctx.drawImage(S.previewCanvas, (S.preview.width - s) / 2, (S.preview.height - s) / 2, s, s, 0, 0, T, T);
        const small = tctx.getImageData(0, 0, T, T);
        const btns = [];
        IMG.FILTERS.forEach((f) => {
          const b = el('button', 'fthumb' + (f === sel ? ' on' : ''));
          b.type = 'button';
          const c = mk(T, T);
          ctxOf(c).putImageData(IMG.applyFilter(small, f, 1), 0, 0);
          const name = el('span');
          name.textContent = f.name;
          b.append(c, name);
          b.addEventListener('click', () => {
            btns.forEach((x) => x.classList.remove('on'));
            b.classList.add('on');
            sel = f;
            refresh();
          });
          btns.push(b);
          strip.append(b);
        });
        body.append(strip);
        slider(body, { label: 'Cường độ', min: 0, max: 100, value: amount, def: 100, fmt: (v) => v + '%', onInput: (v) => { amount = v; refresh(); } });
      },
      apply() { return sel.id === 'goc' || amount === 0 ? null : IMG.applyFilter(S.base, sel, amount / 100); },
    };
  }

  /* ---------------- Công cụ: cắt, xoay, lật ---------------- */
  function cropTool() {
    const st = { rot: 0, fh: false, fv: false, ang: 0, aspect: null, r: { x: 0, y: 0, w: 1, h: 1 } };
    let canvas = mk(1, 1);
    const coverScale = (w, h, a) => {
      const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
      return Math.max((w * c + h * s) / w, (w * s + h * c) / h);
    };
    function transformed(src) {
      const W0 = src.width, H0 = src.height;
      const tw = st.rot % 2 ? H0 : W0, th = st.rot % 2 ? W0 : H0;
      const c = mk(tw, th), x = ctxOf(c);
      const a = (st.ang * Math.PI) / 180;
      x.imageSmoothingQuality = 'high';
      x.translate(tw / 2, th / 2);
      x.rotate(a);
      const s = coverScale(tw, th, a);
      x.scale(s, s);
      x.scale(st.fh ? -1 : 1, st.fv ? -1 : 1);
      x.rotate((st.rot * Math.PI) / 2);
      x.drawImage(src, -W0 / 2, -H0 / 2);
      return c;
    }
    function fitAspect() {
      const W = canvas.width, H = canvas.height;
      if (!st.aspect) { st.r = { x: 0, y: 0, w: 1, h: 1 }; return; }
      let w = W, h = W / st.aspect;
      if (h > H) { h = H; w = H * st.aspect; }
      st.r = { x: (W - w) / 2 / W, y: (H - h) / 2 / H, w: w / W, h: h / H };
    }
    function rebuild(resetRect) {
      canvas = transformed(S.previewCanvas);
      tool.canvas = canvas;
      if (resetRect) fitAspect();
      draw();
    }
    let drag = null;
    const tool = {
      title: 'Cắt & xoay', canvas, zoom: false,
      hint: 'Kéo các góc khung để cắt ảnh',
      build(body) {
        const aspects = [
          { id: 'free', label: 'Tự do', v: null },
          { id: 'orig', label: 'Gốc', v: 'orig' },
          { id: '1:1', label: '1:1', v: 1 },
          { id: '4:5', label: '4:5', v: 4 / 5 },
          { id: '3:4', label: '3:4', v: 3 / 4 },
          { id: '9:16', label: '9:16', v: 9 / 16 },
          { id: '4:3', label: '4:3', v: 4 / 3 },
          { id: '16:9', label: '16:9', v: 16 / 9 },
        ];
        chipRow(body, aspects, 'free', (id) => {
          const a = aspects.find((x) => x.id === id).v;
          st.aspect = a === 'orig' ? canvas.width / canvas.height : a;
          fitAspect();
          draw();
        });
        const row = el('div', 'actions');
        const act = (icon, label, fn) => {
          const b = el('button', 'act', svg(icon) + `<span>${label}</span>`);
          b.type = 'button';
          b.addEventListener('click', fn);
          row.append(b);
        };
        const flipAspect = () => { if (st.aspect) st.aspect = 1 / st.aspect; };
        act('rotL', 'Xoay trái', () => { st.rot = (st.rot + 3) % 4; flipAspect(); rebuild(true); });
        act('rotR', 'Xoay phải', () => { st.rot = (st.rot + 1) % 4; flipAspect(); rebuild(true); });
        act('flipH', 'Lật ngang', () => { st.fh = !st.fh; rebuild(false); });
        act('flipV', 'Lật dọc', () => { st.fv = !st.fv; rebuild(false); });
        body.append(row);
        slider(body, { label: 'Thẳng ảnh', min: -45, max: 45, step: 0.5, value: 0, fmt: (v) => v + '°', onInput: (v) => { st.ang = v; rebuild(false); } });
      },
      init() { rebuild(true); },
      drawOverlay(ctx, m) {
        const W = canvas.width, H = canvas.height;
        const x = m.ox + st.r.x * W * m.sc, y = m.oy + st.r.y * H * m.sc, w = st.r.w * W * m.sc, h = st.r.h * H * m.sc;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        ctx.beginPath();
        ctx.rect(m.ox, m.oy, W * m.sc, H * m.sc);
        ctx.rect(x, y, w, h);
        ctx.fill('evenodd');
        ctx.strokeStyle = 'rgba(255,255,255,.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 1; i < 3; i++) {
          ctx.moveTo(x + (w * i) / 3, y); ctx.lineTo(x + (w * i) / 3, y + h);
          ctx.moveTo(x, y + (h * i) / 3); ctx.lineTo(x + w, y + (h * i) / 3);
        }
        ctx.stroke();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);
        ctx.lineWidth = 4;
        const L = Math.min(22, w / 3, h / 3);
        [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([cx, cy, sx, sy]) => {
          ctx.beginPath();
          ctx.moveTo(cx, cy + L * sy); ctx.lineTo(cx, cy); ctx.lineTo(cx + L * sx, cy);
          ctx.stroke();
        });
        ctx.restore();
      },
      pointerDown(p) {
        const W = canvas.width, H = canvas.height, m = S.map;
        const R = { x: st.r.x * W, y: st.r.y * H, w: st.r.w * W, h: st.r.h * H };
        const tol = 30 / m.sc;
        const corners = { nw: [R.x, R.y], ne: [R.x + R.w, R.y], sw: [R.x, R.y + R.h], se: [R.x + R.w, R.y + R.h] };
        let hit = null, bd = Infinity;
        for (const k in corners) {
          const d = Math.hypot(p.x - corners[k][0], p.y - corners[k][1]);
          if (d < tol && d < bd) { bd = d; hit = k; }
        }
        if (!hit && p.x > R.x && p.x < R.x + R.w && p.y > R.y && p.y < R.y + R.h) hit = 'move';
        drag = hit ? { mode: hit, p0: p, R0: R } : null;
      },
      pointerMove(p) {
        if (!drag) return;
        const W = canvas.width, H = canvas.height, R0 = drag.R0;
        const min = 40 / S.map.sc;
        let { x, y, w, h } = R0;
        if (drag.mode === 'move') {
          x = Math.min(W - w, Math.max(0, R0.x + p.x - drag.p0.x));
          y = Math.min(H - h, Math.max(0, R0.y + p.y - drag.p0.y));
        } else {
          const ax = drag.mode.includes('w') ? R0.x + R0.w : R0.x; // góc đối diện cố định
          const ay = drag.mode.includes('n') ? R0.y + R0.h : R0.y;
          const px = Math.min(W, Math.max(0, p.x)), py = Math.min(H, Math.max(0, p.y));
          w = Math.max(min, Math.abs(px - ax));
          h = Math.max(min, Math.abs(py - ay));
          if (st.aspect) {
            if (w / h > st.aspect) w = h * st.aspect; else h = w / st.aspect;
            const maxW = drag.mode.includes('w') ? ax : W - ax, maxH = drag.mode.includes('n') ? ay : H - ay;
            if (w > maxW) { w = maxW; h = w / st.aspect; }
            if (h > maxH) { h = maxH; w = h * st.aspect; }
          }
          x = drag.mode.includes('w') ? ax - w : ax;
          y = drag.mode.includes('n') ? ay - h : ay;
          x = Math.max(0, x); y = Math.max(0, y);
          w = Math.min(w, W - x); h = Math.min(h, H - y);
        }
        st.r = { x: x / W, y: y / H, w: w / W, h: h / H };
        draw();
      },
      pointerUp() { drag = null; },
      apply() {
        const unchanged = !st.rot && !st.fh && !st.fv && !st.ang && st.r.x === 0 && st.r.y === 0 && st.r.w === 1 && st.r.h === 1;
        if (unchanged) return null;
        const full = transformed(S.baseCanvas);
        const W = full.width, H = full.height;
        const x = Math.round(st.r.x * W), y = Math.round(st.r.y * H);
        const w = Math.max(1, Math.min(W - x, Math.round(st.r.w * W))), h = Math.max(1, Math.min(H - y, Math.round(st.r.h * H)));
        return ctxOf(full).getImageData(x, y, w, h);
      },
    };
    return tool;
  }

  /* ---------------- Công cụ: cọ (xóa mụn, xóa thâm) – chạy trực tiếp ở độ phân giải đầy đủ ---------------- */
  function brushTool({ title, hint, dab, size = 22, spacing = 0.6, withStrength = false }) {
    return () => {
      const work = IMG.copy(S.base);
      const canvas = mk(work.width, work.height);
      const cctx = ctxOf(canvas);
      cctx.putImageData(work, 0, 0);
      const snapshot = new Uint8ClampedArray(work.data.length);
      const undoStack = [];
      let radius = size, strength = 60, last = null, cursor = null, bbox = null, cursorTimer = 0;
      const doDab = (p) => {
        const r = radius / S.map.sc;
        const rect = dab(work, p.x, p.y, r, strength / 100);
        cctx.putImageData(work, 0, 0, rect.x, rect.y, rect.w, rect.h);
        bbox = bbox
          ? { x0: Math.min(bbox.x0, rect.x), y0: Math.min(bbox.y0, rect.y), x1: Math.max(bbox.x1, rect.x + rect.w), y1: Math.max(bbox.y1, rect.y + rect.h) }
          : { x0: rect.x, y0: rect.y, x1: rect.x + rect.w, y1: rect.y + rect.h };
        draw();
      };
      return {
        title, hint, canvas, zoom: true,
        build(body) {
          slider(body, { label: 'Cỡ cọ', min: 6, max: 80, value: radius, def: size, onInput: (v) => {
            radius = v;
            cursor = { sx: vw / 2, sy: vh / 2 };
            clearTimeout(cursorTimer);
            cursorTimer = setTimeout(() => { cursor = null; draw(); }, 900);
            draw();
          } });
          if (withStrength) slider(body, { label: 'Độ mạnh', min: 10, max: 100, value: strength, def: 60, onInput: (v) => (strength = v) });
        },
        pointerDown(p) {
          snapshot.set(work.data);
          bbox = null;
          last = p;
          cursor = p;
          doDab(p);
        },
        pointerMove(p) {
          cursor = p;
          if (!last) return;
          const step = (radius * spacing);
          const d = Math.hypot(p.sx - last.sx, p.sy - last.sy);
          if (d >= step) { doDab(p); last = p; } else draw();
        },
        pointerUp() {
          if (bbox) {
            const x = bbox.x0, y = bbox.y0, w = bbox.x1 - x, h = bbox.y1 - y;
            const patch = new Uint8ClampedArray(w * h * 4);
            for (let r = 0; r < h; r++) patch.set(snapshot.subarray(((y + r) * work.width + x) * 4, ((y + r) * work.width + x + w) * 4), r * w * 4);
            undoStack.push({ x, y, w, h, patch });
            if (undoStack.length > 30) undoStack.shift();
          }
          last = null; cursor = null; bbox = null;
          updateUndo();
          draw();
        },
        canUndo: () => undoStack.length > 0,
        undo() {
          const u = undoStack.pop();
          if (!u) return;
          for (let r = 0; r < u.h; r++) work.data.set(u.patch.subarray(r * u.w * 4, (r + 1) * u.w * 4), ((u.y + r) * work.width + u.x) * 4);
          cctx.putImageData(work, 0, 0, u.x, u.y, u.w, u.h);
          updateUndo();
          draw();
        },
        drawOverlay(ctx, m) {
          if (!cursor) return;
          const sx = cursor.sx != null ? cursor.sx : m.ox + cursor.x * m.sc;
          const sy = cursor.sy != null ? cursor.sy : m.oy + cursor.y * m.sc;
          ctx.save();
          ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.5)';
          ctx.beginPath(); ctx.arc(sx, sy, radius + 1, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff';
          ctx.beginPath(); ctx.arc(sx, sy, radius, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        },
        apply() { return undoStack.length ? work : null; },
      };
    };
  }

  /* ---------------- Công cụ: bóp dáng (đẩy / thu nhỏ / phóng to) ---------------- */
  function liquifyTool({ title, hint, mode: startMode }) {
    return () => {
      const src = S.preview, w = src.width, h = src.height;
      const dx = new Float32Array(w * h), dy = new Float32Array(w * h);
      const canvas = mk(w, h), cctx = ctxOf(canvas);
      const out = IMG.copy(src);
      cctx.putImageData(out, 0, 0);
      let mode = startMode, radius = 60, strength = 50, last = null, cursor = null, holdTimer = 0, cursorTimer = 0, changed = false;
      const undoStack = [];

      function renderRect(x0, y0, x1, y1) {
        x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
        x1 = Math.min(w - 1, Math.ceil(x1)); y1 = Math.min(h - 1, Math.ceil(y1));
        if (x1 < x0 || y1 < y0) return;
        const d = src.data, o = out.data;
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const i = y * w + x;
            IMG.sampleInto(d, w, h, x + dx[i], y + dy[i], o, i * 4);
          }
        }
        cctx.putImageData(out, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
      }
      // dịch chuyển mới: d_new(p) = (q - p) + d_old(q), với q = ánh xạ của nét cọ
      function deform(cx, cy, R, mapFn) {
        const x0 = Math.max(0, Math.floor(cx - R)), y0 = Math.max(0, Math.floor(cy - R));
        const x1 = Math.min(w - 1, Math.ceil(cx + R)), y1 = Math.min(h - 1, Math.ceil(cy + R));
        const ox = dx.slice(), oy = dy.slice();
        const R2 = R * R;
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const q = ((x - cx) * (x - cx) + (y - cy) * (y - cy)) / R2;
            if (q >= 1) continue;
            const f = (1 - q) * (1 - q);
            const [mx, my] = mapFn(x, y, f);
            const qx = x + mx, qy = y + my;
            const i = y * w + x;
            dx[i] = mx + IMG.bilerpField(ox, w, h, qx, qy);
            dy[i] = my + IMG.bilerpField(oy, w, h, qx, qy);
          }
        }
        changed = true;
        renderRect(x0, y0, x1, y1);
        draw();
      }
      const radiusSrc = () => radius / S.map.sc;
      function applyAt(p, prev) {
        const R = radiusSrc();
        if (mode === 'push') {
          if (!prev) return;
          const mx = p.x - prev.x, my = p.y - prev.y;
          const k = 0.35 + (strength / 100) * 0.65;
          deform(p.x, p.y, R, (x, y, f) => [-mx * f * k, -my * f * k]);
        } else {
          const k = (mode === 'shrink' ? 1 : -1) * (0.015 + (strength / 100) * 0.05);
          deform(p.x, p.y, R, (x, y, f) => [(x - p.x) * f * k, (y - p.y) * f * k]);
        }
      }
      return {
        title, hint, canvas, zoom: true,
        build(body) {
          chipRow(body, [
            { id: 'push', label: 'Đẩy vào', icon: 'waist' },
            { id: 'shrink', label: 'Thu nhỏ', icon: 'arm' },
            { id: 'grow', label: 'Phóng to', icon: 'sparkle' },
          ], mode, (m) => (mode = m));
          slider(body, { label: 'Cỡ cọ', min: 20, max: 160, value: radius, def: 60, onInput: (v) => {
            radius = v;
            cursor = { sx: vw / 2, sy: vh / 2 };
            clearTimeout(cursorTimer);
            cursorTimer = setTimeout(() => { if (!last) { cursor = null; draw(); } }, 900);
            draw();
          } });
          slider(body, { label: 'Độ mạnh', min: 10, max: 100, value: strength, def: 50, onInput: (v) => (strength = v) });
        },
        pointerDown(p) {
          undoStack.push([dx.slice(), dy.slice()]);
          if (undoStack.length > 12) undoStack.shift();
          last = p; cursor = p;
          if (mode !== 'push') {
            applyAt(p);
            clearInterval(holdTimer);
            holdTimer = setInterval(() => { if (last) applyAt(last); }, 60);
          }
          updateUndo();
          draw();
        },
        pointerMove(p) {
          cursor = p;
          if (!last) { draw(); return; }
          if (mode === 'push') applyAt(p, last); else applyAt(p);
          last = p;
        },
        pointerUp() { clearInterval(holdTimer); last = null; cursor = null; draw(); },
        canUndo: () => undoStack.length > 0,
        undo() {
          const u = undoStack.pop();
          if (!u) return;
          dx.set(u[0]); dy.set(u[1]);
          renderRect(0, 0, w - 1, h - 1);
          updateUndo();
          draw();
        },
        dispose() { clearInterval(holdTimer); },
        drawOverlay(ctx, m) {
          if (!cursor) return;
          const sx = cursor.sx != null ? cursor.sx : m.ox + cursor.x * m.sc;
          const sy = cursor.sy != null ? cursor.sy : m.oy + cursor.y * m.sc;
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff';
          ctx.beginPath(); ctx.arc(sx, sy, radius, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        },
        apply() {
          clearInterval(holdTimer);
          if (!changed) return null;
          let any = false;
          for (let i = 0; i < dx.length; i++) if (dx[i] || dy[i]) { any = true; break; }
          return any ? IMG.warpFull(S.base, dx, dy, w, h) : null;
        },
      };
    };
  }

  /* ---------------- Công cụ: làm cao ---------------- */
  function heightTool() {
    const st = { y1: 0.55, y2: 0.95, amt: 0 };
    const src = S.preview;
    let canvas = mk(src.width, src.height);
    ctxOf(canvas).putImageData(src, 0, 0);
    let drag = null;
    const refresh = () => {
      const out = IMG.stretchBand(src, st.y1, st.y2, st.amt);
      if (canvas.width !== out.width || canvas.height !== out.height) { canvas = mk(out.width, out.height); tool.canvas = canvas; }
      ctxOf(canvas).putImageData(out, 0, 0);
      draw();
    };
    const lines = () => {
      const H = src.height, a = Math.min(st.y1, st.y2) * H, b = Math.max(st.y1, st.y2) * H;
      return [a, a + (b - a) * (1 + st.amt)];
    };
    const tool = {
      title: 'Làm cao', canvas, zoom: false,
      hint: 'Kéo 2 đường kẻ để chọn vùng chân, rồi kéo thanh trượt',
      build(body) {
        slider(body, { label: 'Độ cao', min: 0, max: 30, value: 0, fmt: (v) => '+' + v + '%', onInput: (v) => { st.amt = v / 100; refresh(); } });
      },
      drawOverlay(ctx, m) {
        const [a, b] = lines();
        const ya = m.oy + a * m.sc, yb = m.oy + b * m.sc, x0 = m.ox, x1 = m.ox + m.w * m.sc;
        ctx.save();
        ctx.fillStyle = 'rgba(200,112,58,.16)';
        ctx.fillRect(x0, ya, x1 - x0, yb - ya);
        [ya, yb].forEach((y) => {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
          ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#C8703A';
          ctx.beginPath(); ctx.arc(x1 - 22, y, 11, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x1 - 26, y - 3); ctx.lineTo(x1 - 22, y - 7); ctx.lineTo(x1 - 18, y - 3);
          ctx.moveTo(x1 - 26, y + 3); ctx.lineTo(x1 - 22, y + 7); ctx.lineTo(x1 - 18, y + 3); ctx.stroke();
        });
        ctx.restore();
      },
      pointerDown(p) {
        const [a, b] = lines();
        const tol = 34 / S.map.sc;
        const da = Math.abs(p.y - a), db = Math.abs(p.y - b);
        drag = da < tol || db < tol ? (da <= db ? 'a' : 'b') : null;
      },
      pointerMove(p) {
        if (!drag) return;
        const H = src.height;
        const lo = Math.min(st.y1, st.y2), hi = Math.max(st.y1, st.y2);
        if (drag === 'a') {
          const v = Math.min(hi - 0.05, Math.max(0, p.y / H));
          st.y1 = v; st.y2 = hi;
        } else {
          const top = lo * H;
          const v = Math.min(1, Math.max(lo + 0.05, (top + (p.y - top) / (1 + st.amt)) / H));
          st.y1 = lo; st.y2 = v;
        }
        refresh();
      },
      pointerUp() { drag = null; },
      apply() { return st.amt > 0 ? IMG.stretchBand(S.base, st.y1, st.y2, st.amt) : null; },
    };
    return tool;
  }

  /* ---------------- Danh mục công cụ ---------------- */
  const TOOLS = {
    filter: { label: 'Bộ lọc', icon: 'filter', create: filterTool },
    adjust: {
      label: 'Chỉnh màu', icon: 'sliders',
      create: sliderTool({
        title: 'Chỉnh màu',
        params: [
          { key: 'brightness', label: 'Độ sáng', min: -100, max: 100, icon: 'sun' },
          { key: 'contrast', label: 'Tương phản', min: -100, max: 100, icon: 'palette' },
          { key: 'saturation', label: 'Bão hòa', min: -100, max: 100, icon: 'drop' },
          { key: 'sharpness', label: 'Độ nét', min: -100, max: 100, icon: 'sparkle' },
        ],
        render: (img, v) => IMG.adjust(img, v),
      }),
    },
    crop: { label: 'Cắt & xoay', icon: 'crop', create: cropTool },
    whiten: {
      label: 'Trắng da', icon: 'sun',
      create: sliderTool({ title: 'Làm trắng da', hint: 'Tự nhận vùng da và làm sáng', params: [{ key: 'v', label: 'Trắng da', min: 0, max: 100 }], render: (img, v, c) => IMG.whiten(img, v.v, c) }),
    },
    smooth: {
      label: 'Mịn da', icon: 'face',
      create: sliderTool({ title: 'Mịn da', hint: 'Làm mịn da, giữ nét mắt và tóc', params: [{ key: 'v', label: 'Mịn da', min: 0, max: 100 }], render: (img, v, c) => IMG.smoothSkin(img, v.v, c) }),
    },
    acne: {
      label: 'Xóa mụn', icon: 'dot',
      create: brushTool({ title: 'Xóa mụn', hint: 'Chạm vào nốt mụn. Dùng 2 ngón để phóng to', size: 18, dab: (img, x, y, r) => IMG.heal(img, x, y, r), spacing: 0.9 }),
    },
    dark: {
      label: 'Xóa thâm', icon: 'moon',
      create: brushTool({ title: 'Xóa thâm', hint: 'Tô lên vết thâm, quầng mắt. 2 ngón để phóng to', size: 26, withStrength: true, dab: (img, x, y, r, s) => IMG.lightenSpot(img, x, y, r, s * 0.6), spacing: 0.35 }),
    },
    tone: {
      label: 'Đều màu da', icon: 'palette',
      create: sliderTool({ title: 'Đều màu da', hint: 'Tự làm mờ vết thâm, sạm trên da', params: [{ key: 'v', label: 'Đều màu', min: 0, max: 100 }], render: (img, v, c) => IMG.evenTone(img, v.v, c) }),
    },
    enhance: {
      label: 'Làm nét', icon: 'sparkle',
      create: sliderTool({ title: 'Làm nét ảnh', hint: 'Làm rõ chi tiết ảnh bị mờ', params: [{ key: 'v', label: 'Làm nét', min: 0, max: 100 }], render: (img, v, c) => IMG.enhance(img, v.v, c) }),
    },
    waist: { label: 'Bóp eo', icon: 'waist', create: liquifyTool({ title: 'Bóp eo', hint: 'Đặt ngón tay ở mép eo, đẩy nhẹ vào trong', mode: 'push' }) },
    arm: { label: 'Bóp tay', icon: 'arm', create: liquifyTool({ title: 'Bóp tay', hint: 'Giữ ngón tay trên bắp tay để thu nhỏ, hoặc chọn Đẩy vào', mode: 'shrink' }) },
    tall: { label: 'Làm cao', icon: 'height', create: heightTool },
  };
  const TABS = {
    loc: { label: 'Bộ lọc', icon: 'filter', items: ['filter'] },
    chinh: { label: 'Chỉnh màu', icon: 'sliders', items: ['adjust'] },
    cat: { label: 'Cắt xoay', icon: 'crop', items: ['crop'] },
    dep: { label: 'Làm đẹp', icon: 'face', items: ['whiten', 'smooth', 'acne', 'dark', 'tone', 'enhance'] },
    dang: { label: 'Chỉnh dáng', icon: 'body', items: ['waist', 'arm', 'tall'] },
  };

  const tabsEl = $('#tabs'), menuEl = $('#menuItems');
  function renderTabs() {
    tabsEl.innerHTML = '';
    Object.entries(TABS).forEach(([id, t]) => {
      const b = el('button', 'tab' + (id === S.tab ? ' on' : ''), svg(t.icon) + `<span>${t.label}</span>`);
      b.type = 'button';
      b.addEventListener('click', () => {
        S.tab = id;
        renderTabs();
        renderMenu();
        if (t.items.length === 1) openTool(t.items[0]);
      });
      tabsEl.append(b);
    });
  }
  function renderMenu() {
    menuEl.innerHTML = '';
    TABS[S.tab].items.forEach((k) => {
      const t = TOOLS[k];
      const b = el('button', 'tool', `<span class="tool-ic">${svg(t.icon)}</span><span>${t.label}</span>`);
      b.type = 'button';
      b.addEventListener('click', () => openTool(k));
      menuEl.append(b);
    });
  }

  function openTool(key) {
    if (!S.base) { pickFile(); return; }
    if (S.tool) closeTool();
    const t = TOOLS[key].create();
    S.tool = t;
    $('#toolTitle').textContent = t.title;
    const body = $('#toolBody');
    body.innerHTML = '';
    t.build(body);
    if (t.init) t.init();
    document.body.classList.add('tool-open');
    if (!t.zoom) resetView();
    if (t.hint) toast(t.hint, 3400);
    updateUndo();
    draw();
  }
  function closeTool() {
    if (S.tool && S.tool.dispose) S.tool.dispose();
    S.tool = null;
    document.body.classList.remove('tool-open');
    updateUndo();
    draw();
  }
  async function applyTool() {
    const t = S.tool;
    if (!t) return;
    const res = await work('Đang áp dụng…', () => t.apply());
    closeTool();
    if (res) commit(res);
  }

  /* ---------------- Cử chỉ chạm ---------------- */
  const ptrs = new Map();
  let gesture = null, stroke = false, pan = null;
  const canZoom = () => !S.tool || S.tool.zoom;
  function gestureInfo() {
    const [a, b] = [...ptrs.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }
  function zoomAround(z, mx, my, z0, x0, y0, mx0, my0) {
    z = Math.min(8, Math.max(1, z));
    const cx = vw / 2, cy = vh / 2;
    let x = mx - cx - (mx0 - cx - x0) * (z / z0), y = my - cy - (my0 - cy - y0) * (z / z0);
    if (z <= 1.001) { z = 1; x = 0; y = 0; }
    S.view = { z, x, y };
    draw();
  }
  view.addEventListener('pointerdown', (e) => {
    if (!S.base) { pickFile(); return; }
    view.setPointerCapture(e.pointerId);
    const r = view.getBoundingClientRect();
    ptrs.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    if (ptrs.size === 2) {
      if (stroke && S.tool && S.tool.pointerUp) S.tool.pointerUp();
      stroke = false; pan = null;
      if (canZoom()) { const g = gestureInfo(); gesture = { ...g, z0: S.view.z, x0: S.view.x, y0: S.view.y }; }
      return;
    }
    if (ptrs.size > 2) return;
    if (S.tool && S.tool.pointerDown) { stroke = true; S.tool.pointerDown(toSrc(e)); }
    else if (S.view.z > 1) pan = { x: e.clientX, y: e.clientY, vx: S.view.x, vy: S.view.y };
  });
  view.addEventListener('pointermove', (e) => {
    const r = view.getBoundingClientRect();
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    if (gesture && ptrs.size === 2) {
      const g = gestureInfo();
      zoomAround(gesture.z0 * (g.d / gesture.d), g.mx, g.my, gesture.z0, gesture.x0, gesture.y0, gesture.mx, gesture.my);
      return;
    }
    if (stroke && S.tool && S.tool.pointerMove) { S.tool.pointerMove(toSrc(e)); return; }
    if (pan) { S.view.x = pan.vx + e.clientX - pan.x; S.view.y = pan.vy + e.clientY - pan.y; draw(); }
  });
  const endPtr = (e) => {
    ptrs.delete(e.pointerId);
    if (stroke && ptrs.size === 0) { stroke = false; if (S.tool && S.tool.pointerUp) S.tool.pointerUp(); }
    if (ptrs.size < 2) gesture = null;
    if (ptrs.size === 0) pan = null;
  };
  view.addEventListener('pointerup', endPtr);
  view.addEventListener('pointercancel', endPtr);
  view.addEventListener('wheel', (e) => {
    if (!S.base || !canZoom()) return;
    e.preventDefault();
    const r = view.getBoundingClientRect();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    const z0 = S.view.z;
    zoomAround(z0 * Math.exp(-e.deltaY * 0.0015), mx, my, z0, S.view.x, S.view.y, mx, my);
  }, { passive: false });
  view.addEventListener('dblclick', () => { if (canZoom()) resetView(); });

  /* ---------------- So sánh trước / sau ---------------- */
  const cmp = $('#btnCompare');
  const cmpOn = (e) => { e.preventDefault(); if (!S.base) return; S.comparing = true; cmp.classList.add('on'); draw(); };
  const cmpOff = () => { if (!S.comparing) return; S.comparing = false; cmp.classList.remove('on'); draw(); };
  cmp.addEventListener('pointerdown', cmpOn);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => cmp.addEventListener(ev, cmpOff));
  cmp.addEventListener('contextmenu', (e) => e.preventDefault());

  /* ---------------- Mở / lưu ảnh ---------------- */
  const fileInput = $('#file');
  function pickFile() { fileInput.value = ''; fileInput.click(); }
  fileInput.addEventListener('change', () => loadFile(fileInput.files[0]));
  $('#btnOpen').addEventListener('click', pickFile);
  $('#btnPick').addEventListener('click', pickFile);
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    const f = [...(e.dataTransfer.files || [])].find((x) => x.type.startsWith('image/'));
    if (f) loadFile(f);
  });

  const dlg = $('#saveDialog');
  let saved = null;
  async function save() {
    if (!S.base) { pickFile(); return; }
    if (S.tool) {
      await applyTool();
    }
    const quality = 0.92;
    const blob = await work('Đang chuẩn bị ảnh…', () => new Promise((r) => S.baseCanvas.toBlob(r, 'image/jpeg', quality)));
    if (!blob) { toast('Không tạo được ảnh, hãy thử lại.'); return; }
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    const name = `mocnhien-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.jpg`;
    saved = { blob, name, file: new File([blob], name, { type: 'image/jpeg' }) };
    $('#saveInfo').textContent = `${S.base.width} × ${S.base.height} px · ${(blob.size / 1024 / 1024).toFixed(1)} MB · JPG`;
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [saved.file] }));
    $('#btnShare').hidden = !canShare;
    dlg.showModal();
  }
  $('#btnSave').addEventListener('click', save);
  $('#btnDownload').addEventListener('click', async () => {
    if (!saved) return;
    if (window.AndroidBridge) {
      // Bản APK: lưu thẳng vào thư viện ảnh (Pictures/MocNhien)
      const b64 = await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.readAsDataURL(saved.blob); });
      const r = window.AndroidBridge.saveImage(b64, saved.name);
      dlg.close();
      if (r === 'ok') { S.dirty = false; toast('Đã lưu vào thư viện ảnh (album MocNhien)'); } else toast('Chưa lưu được ảnh: ' + r);
      return;
    }
    const url = URL.createObjectURL(saved.blob);
    const a = document.createElement('a');
    a.href = url; a.download = saved.name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    S.dirty = false;
    dlg.close();
    toast('Đã lưu ảnh vào máy');
  });
  $('#btnShare').addEventListener('click', async () => {
    if (!saved) return;
    try {
      await navigator.share({ files: [saved.file], title: 'Ảnh đã chỉnh' });
      S.dirty = false;
      dlg.close();
    } catch (e) { /* người dùng đóng bảng chia sẻ */ }
  });
  $('#btnCloseSave').addEventListener('click', () => dlg.close());

  /* ---------------- Thanh trên & bảng công cụ ---------------- */
  $('#btnUndo').addEventListener('click', undo);
  $('#btnRedo').addEventListener('click', redo);
  $('#btnApply').addEventListener('click', applyTool);
  $('#btnCancel').addEventListener('click', closeTool);
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    if (e.key === 'Escape' && S.tool && !dlg.open) closeTool();
  });
  window.addEventListener('beforeunload', (e) => { if (S.dirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------------- Cài app & offline ---------------- */
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('#btnInstall').hidden = false; });
  $('#btnInstall').addEventListener('click', async () => {
    if (!installEvt) return;
    installEvt.prompt();
    await installEvt.userChoice;
    installEvt = null;
    $('#btnInstall').hidden = true;
  });
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (isIOS && !standalone) $('#iosTip').hidden = false;

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      if (!navigator.serviceWorker.controller) {
        const sw = reg.installing || reg.waiting;
        if (sw) sw.addEventListener('statechange', () => { if (sw.state === 'activated') toast('App đã sẵn sàng dùng offline'); });
      }
    }).catch(() => {});
  }

  // Nút Back của Android (bản APK): đóng hộp thoại / công cụ trước khi thoát app
  window.__back = () => {
    if (dlg.open) { dlg.close(); return true; }
    if (S.tool) { closeTool(); return true; }
    return false;
  };
  if (window.AndroidBridge) $('#btnDownload').textContent = 'Lưu vào thư viện ảnh';

  renderTabs();
  renderMenu();
  updateUndo();
})();
