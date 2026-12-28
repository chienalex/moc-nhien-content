/* Chỉnh Sửa Ảnh (Mộc Nhiên): giao diện & công cụ. Mọi xử lý diễn ra trên máy, ảnh không gửi đi đâu. */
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
    type: '<path d="M4 7V5h16v2M9 19h6M12 5v14"/>',
    badge: '<path d="M12 3l2.4 1.8 3-.2.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.2L12 21l-2.4-1.8-3 .2-.9-2.9L3.3 14.7l1-2.8-1-2.8 2.4-1.8.9-2.9 3 .2z"/><path d="M9 12l2 2 4-4"/>',
    sticker: '<path d="M15.5 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h7l8-8V6a3 3 0 0 0-3-3h-2.5z"/><path d="M13 21v-5a3 3 0 0 1 3-3h5"/><path d="M8.5 10h.01M13.5 10h.01"/>',
    frame: '<rect x="3" y="3" width="18" height="18" rx="2"/><rect x="7" y="7" width="10" height="10" rx="1"/>',
    aperture: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M12 3v5.5M21 12h-5.5M12 21v-5.5M3 12h5.5" opacity=".5"/>',
    grid: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
    vface: '<path d="M6 8c0-3 2.7-5 6-5s6 2 6 5c0 5-3.5 11-6 11S6 13 6 8z"/><path d="M3 11l2 1M21 11l-2 1"/>',
    eye: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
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
  /* Dấu chìm "mocnhienads": hiện ngay trên ảnh khi chỉnh và được đóng vào ảnh khi lưu. */
  // Mặc định luôn bật: mỗi lần mở app hoặc thêm ảnh mới đều có dấu chìm (chỉ tắt cho ảnh đang chỉnh).
  const WM_TEXT = 'mocnhienads';
  let wmEnabled = true;
  function paintWM(ctx, x, y, w, h) {
    const short = Math.min(w, h);
    const size = Math.max(9, short * 0.042), pad = short * 0.03;
    ctx.save();
    ctx.font = `800 ${size}px "Be Vietnam Pro", system-ui, sans-serif`;
    ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = size * 0.25; ctx.shadowOffsetY = size * 0.04;
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.fillText(WM_TEXT, x + w - pad, y + h - pad);
    ctx.restore();
  }
  function setWM(on, say) {
    wmEnabled = on;
    $('#wmOn').checked = on;
    const b = $('#btnWM'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    draw(); refreshSaved();
    if (say) toast(on ? 'Đã bật dấu chìm mocnhienads' : 'Đã tắt dấu chìm · ảnh lưu ra không có dấu');
  }
  /* Muốn tắt dấu chìm: phải ghé mocnhienads.com trước (mở tab/trình duyệt mới, ảnh đang chỉnh vẫn giữ nguyên).
     Quay lại app thì dấu chìm mới được tắt. */
  const WM_SITE = 'https://mocnhienads.com/';
  let wmPending = false, wmLeftAt = 0;
  function openSite() {
    if (window.AndroidBridge && window.AndroidBridge.openUrl) return window.AndroidBridge.openUrl(WM_SITE) === 'ok';
    const w = window.open(WM_SITE, '_blank');
    return !!w;
  }
  function askTurnOff() {
    if (!wmEnabled) return;
    wmPending = true; wmLeftAt = Date.now();
    toast('Đang mở mocnhienads.com · quay lại app để tắt dấu chìm', 4000);
    if (!openSite()) { // trình duyệt chặn cửa sổ mới: mở ngay trong trang hiện tại sẽ mất ảnh nên chỉ báo
      wmPending = false;
      toast('Trình duyệt đã chặn mở mocnhienads.com. Hãy cho phép cửa sổ bật lên rồi bấm lại.', 6000);
    }
  }
  function backFromSite() {
    if (!wmPending || document.visibilityState !== 'visible') return;
    if (Date.now() - wmLeftAt < 1500) return; // chưa thật sự rời app
    wmPending = false;
    setWM(false, true);
  }
  document.addEventListener('visibilitychange', backFromSite);
  window.addEventListener('focus', backFromSite);
  $('#btnWM').addEventListener('click', () => { if (wmEnabled) askTurnOff(); else setWM(true, true); });
  if (document.fonts) document.fonts.load('800 20px "Be Vietnam Pro"').then(() => draw()).catch(() => {});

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
    if (!S.base && !(S.tool && S.tool.canvas)) return;
    const src = currentSource();
    const m = layout(src);
    S.map = m;
    vctx.imageSmoothingEnabled = true;
    vctx.imageSmoothingQuality = 'high';
    vctx.drawImage(src, m.ox, m.oy, m.w * m.sc, m.h * m.sc);
    if (wmEnabled && !S.comparing && !(S.tool && S.tool.noWM)) paintWM(vctx, m.ox, m.oy, m.w * m.sc, m.h * m.sc);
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
    scheduleDraft();
  }
  function undo() {
    if (S.tool) { if (S.tool.undo) S.tool.undo(); return; }
    if (!S.history.length) return;
    S.future.push(S.base);
    setBase(S.history.pop());
    updateUndo();
    scheduleDraft();
  }
  function redo() {
    if (S.tool || !S.future.length) return;
    S.history.push(S.base);
    setBase(S.future.pop());
    updateUndo();
    scheduleDraft();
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
    await flushDraft(); // ảnh đang chỉnh đã nằm trong Bản nháp, không cần hỏi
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
      setNewImage(data, false);
    });
  }
  /** Đặt một ảnh mới làm ảnh gốc (mở ảnh hoặc ghép ảnh). */
  function setNewImage(data, dirty = true, draftId = null) {
    S.originalCanvas.width = data.width; S.originalCanvas.height = data.height;
    ctxOf(S.originalCanvas).putImageData(data, 0, 0);
    S.history = []; S.future = []; S.dirty = dirty;
    S.draftId = draftId || ('d' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    S.draftHasOrig = !!draftId;
    if (!draftId) scheduleDraft();
    setWM(true); // ảnh mới: bật lại dấu chìm
    setBase(data);
    resetView();
    document.body.classList.add('has-image');
    updateUndo();
    renderMenu();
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
      title: 'Cắt & xoay', canvas, zoom: false, noWM: true,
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
  function liquifyTool({ title, hint, mode: startMode, size = 60, power = 50 }) {
    return () => {
      const src = S.preview, w = src.width, h = src.height;
      const dx = new Float32Array(w * h), dy = new Float32Array(w * h);
      const canvas = mk(w, h), cctx = ctxOf(canvas);
      const out = IMG.copy(src);
      cctx.putImageData(out, 0, 0);
      let mode = startMode, radius = size, strength = power, last = null, cursor = null, holdTimer = 0, cursorTimer = 0, changed = false;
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
          slider(body, { label: 'Cỡ cọ', min: 12, max: 160, value: radius, def: size, onInput: (v) => {
            radius = v;
            cursor = { sx: vw / 2, sy: vh / 2 };
            clearTimeout(cursorTimer);
            cursorTimer = setTimeout(() => { if (!last) { cursor = null; draw(); } }, 900);
            draw();
          } });
          slider(body, { label: 'Độ mạnh', min: 10, max: 100, value: strength, def: power, onInput: (v) => (strength = v) });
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

  /* ================= TRANG TRÍ: chữ, logo, sticker ================= */
  const FONTS = [
    { id: 'bvp', label: 'Đậm', fam: '"Be Vietnam Pro", sans-serif', w: 800 },
    { id: 'osw', label: 'Gọn', fam: '"Oswald", sans-serif', w: 700 },
    { id: 'pfd', label: 'Sang trọng', fam: '"Playfair Display", serif', w: 700 },
    { id: 'dan', label: 'Viết tay', fam: '"Dancing Script", cursive', w: 700 },
    { id: 'lob', label: 'Lobster', fam: '"Lobster", cursive', w: 400 },
    { id: 'pac', label: 'Bay bổng', fam: '"Pacifico", cursive', w: 400 },
  ];
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const fontOf = (id) => FONTS.find((f) => f.id === id) || FONTS[0];
  const fontCss = (id, px) => { const f = fontOf(id); return `${f.w} ${px.toFixed(1)}px ${f.fam}`; };
  let fontsReady = null;
  const loadFonts = () => fontsReady || (fontsReady = Promise.all(
    FONTS.map((f) => document.fonts.load(fontCss(f.id, 40), 'Aa Ăâđêôơư ẢẠ'))
  ).catch(() => {}));

  const COLORS = ['#ffffff', '#1e2a22', '#000000', '#c8703a', '#e63946', '#ff8fab', '#f7c948', '#2e86de', '#2a9d8f', '#8e44ad'];
  const contrastOf = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 160 ? '#1e2a22' : '#ffffff';
  };
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function swatches(parent, colors, active, onPick) {
    const row = el('div', 'swatches');
    const btns = colors.map((c) => {
      const b = el('button', 'sw' + (c === active ? ' on' : ''));
      b.type = 'button';
      b.style.background = c;
      b.setAttribute('aria-label', 'Màu ' + c);
      b.addEventListener('click', () => { btns.forEach((x) => x.classList.remove('on')); b.classList.add('on'); onPick(c); });
      row.append(b);
      return b;
    });
    parent.append(row);
    return { set(c) { btns.forEach((b, i) => b.classList.toggle('on', colors[i] === c)); } };
  }
  function button(parent, label, onClick, cls = 'btn-small') {
    const b = el('button', cls);
    b.type = 'button';
    b.innerHTML = label;
    b.addEventListener('click', onClick);
    parent.append(b);
    return b;
  }

  /** Bố cục một lớp trang trí (đơn vị: điểm ảnh của ảnh W×H). Trả về kích thước và hàm vẽ quanh tâm (0,0). */
  function layoutItem(ctx, it, W, H) {
    const base = Math.min(W, H);
    if (it.type === 'image') {
      const w = it.s * base, h = (w * it.src.height) / it.src.width;
      return { w, h, draw() { ctx.globalAlpha = it.opacity; ctx.drawImage(it.src, -w / 2, -h / 2, w, h); } };
    }
    if (it.type === 'emoji') {
      const px = it.s * base;
      ctx.font = `${px.toFixed(1)}px ${EMOJI_FONT}`;
      const w = Math.max(px, ctx.measureText(it.text).width);
      return { w, h: px * 1.15, draw() {
        ctx.font = `${px.toFixed(1)}px ${EMOJI_FONT}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(it.text, 0, px * 0.05);
      } };
    }
    if (it.type === 'badge') {
      const px = it.s * base;
      const font = `700 ${px.toFixed(1)}px "Oswald", sans-serif`;
      ctx.font = font;
      const tw = ctx.measureText(it.text).width;
      const fg = contrastOf(it.color);
      if (it.style === 'burst') {
        const R = Math.max(tw * 0.62 + px * 0.35, px * 1.25);
        return { w: R * 2, h: R * 2, draw() {
          ctx.fillStyle = it.color;
          ctx.beginPath();
          const n = 18;
          for (let i = 0; i < n * 2; i++) {
            const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? R * 0.84 : R;
            i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath(); ctx.fill();
          ctx.lineWidth = px * 0.08; ctx.strokeStyle = fg; ctx.globalAlpha = 0.5;
          ctx.beginPath(); ctx.arc(0, 0, R * 0.74, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.font = font; ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(it.text, 0, px * 0.04);
        } };
      }
      const w = tw + px * (it.style === 'tag' ? 1.6 : 1.1), h = px * 1.55;
      return { w, h, draw() {
        ctx.fillStyle = it.color;
        if (it.style === 'tag') {
          ctx.beginPath();
          ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2 - h * 0.35, -h / 2); ctx.lineTo(w / 2, 0);
          ctx.lineTo(w / 2 - h * 0.35, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.closePath(); ctx.fill();
          ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(w / 2 - h * 0.55, 0, px * 0.12, 0, Math.PI * 2); ctx.fill();
        } else {
          rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
        }
        ctx.font = font; ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(it.text, it.style === 'tag' ? -h * 0.18 : 0, px * 0.04);
      } };
    }
    // chữ
    const px = it.s * base;
    const lines = String(it.text || ' ').split('\n');
    ctx.font = fontCss(it.font, px);
    const lw = lines.map((l) => ctx.measureText(l).width);
    const lh = px * 1.28, pad = it.bg ? px * 0.45 : px * 0.12;
    const w = Math.max(px * 0.5, ...lw) + pad * 2, h = lines.length * lh + pad * (it.bg ? 1.2 : 1);
    return { w, h, draw() {
      const fg = it.bg ? contrastOf(it.color) : it.color;
      if (it.bg) {
        ctx.save();
        if (it.shadow) { ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = px * 0.3; ctx.shadowOffsetY = px * 0.08; }
        ctx.fillStyle = it.color; rr(ctx, -w / 2, -h / 2, w, h, px * 0.4); ctx.fill();
        ctx.restore();
      }
      ctx.font = fontCss(it.font, px);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      lines.forEach((l, i) => {
        const y = (i - (lines.length - 1) / 2) * lh;
        ctx.save();
        if (it.shadow && !it.bg) { ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = px * 0.25; ctx.shadowOffsetY = px * 0.06; }
        if (it.stroke) { ctx.lineWidth = px * 0.16; ctx.strokeStyle = contrastOf(fg); ctx.strokeText(l, 0, y); ctx.shadowColor = 'transparent'; }
        ctx.fillStyle = fg; ctx.fillText(l, 0, y);
        ctx.restore();
      });
    } };
  }
  function renderItem(ctx, it, W, H) {
    ctx.save();
    ctx.translate(it.x * W, it.y * H);
    ctx.rotate(it.rot || 0);
    layoutItem(ctx, it, W, H).draw();
    ctx.restore();
  }
  const measureCtx = mk(4, 4).getContext('2d');

  /** Công cụ đặt lớp trang trí. mode: 'text' | 'logo' | 'sticker' */
  function decorTool(mode) {
    return () => {
      const canvas = mk(S.preview.width, S.preview.height);
      ctxOf(canvas).putImageData(S.preview, 0, 0);
      const items = [];
      let sel = null, drag = null, pinch = null, ui = {};
      const W = () => canvas.width, H = () => canvas.height;
      const geom = (it) => {
        const L = layoutItem(measureCtx, it, W(), H());
        return { cx: it.x * W(), cy: it.y * H(), w: L.w, h: L.h, rot: it.rot || 0 };
      };
      const corner = (g, sx, sy) => {
        const c = Math.cos(g.rot), s = Math.sin(g.rot), lx = (sx * g.w) / 2, ly = (sy * g.h) / 2;
        return [g.cx + lx * c - ly * s, g.cy + lx * s + ly * c];
      };
      const hit = (it, p) => {
        const g = geom(it), dx = p.x - g.cx, dy = p.y - g.cy;
        const c = Math.cos(-g.rot), s = Math.sin(-g.rot);
        const lx = dx * c - dy * s, ly = dx * s + dy * c, tol = 10 / S.map.sc;
        return Math.abs(lx) <= g.w / 2 + tol && Math.abs(ly) <= g.h / 2 + tol;
      };
      const select = (it) => { sel = it; if (ui.sync) ui.sync(); draw(); };
      const add = (it) => { items.push(it); select(it); };
      const remove = () => { if (!sel) return; items.splice(items.indexOf(sel), 1); select(null); updateUndo(); };

      const tool = {
        title: { text: 'Chèn chữ', logo: 'Logo / watermark', sticker: 'Sticker & nhãn' }[mode],
        hint: 'Kéo để di chuyển · Kéo nút tròn ở góc để xoay, phóng to',
        canvas, zoom: false,
        build(body) {
          if (mode === 'text') buildText(body);
          else if (mode === 'logo') buildLogo(body);
          else buildSticker(body);
        },
        drawOverlay(ctx, m) {
          ctx.save();
          ctx.translate(m.ox, m.oy); ctx.scale(m.sc, m.sc);
          items.forEach((it) => renderItem(ctx, it, m.w, m.h));
          ctx.restore();
          if (!sel) return;
          const g = geom(sel);
          const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => corner(g, a, b)).map(([x, y]) => [m.ox + x * m.sc, m.oy + y * m.sc]);
          ctx.save();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
          ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
          ctx.setLineDash([]);
          const [hx, hy] = pts[2], [dx, dy] = pts[0];
          ctx.fillStyle = '#c8703a'; ctx.beginPath(); ctx.arc(hx, hy, 13, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(hx, hy, 6, -0.3, Math.PI * 1.3); ctx.stroke();
          ctx.fillStyle = '#1e2a22'; ctx.beginPath(); ctx.arc(dx, dy, 12, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.moveTo(dx - 4, dy - 4); ctx.lineTo(dx + 4, dy + 4); ctx.moveTo(dx + 4, dy - 4); ctx.lineTo(dx - 4, dy + 4); ctx.stroke();
          ctx.restore();
        },
        pointerDown(p) {
          if (sel) {
            const g = geom(sel), m = S.map;
            const [hx, hy] = corner(g, 1, 1), [dx, dy] = corner(g, -1, -1);
            const near = (x, y) => Math.hypot((p.x - x) * m.sc, (p.y - y) * m.sc) < 24;
            if (near(dx, dy)) { remove(); drag = null; return; }
            if (near(hx, hy)) {
              drag = { mode: 'rs', s0: sel.s, rot0: sel.rot || 0, d0: Math.hypot(p.x - g.cx, p.y - g.cy), a0: Math.atan2(p.y - g.cy, p.x - g.cx), g };
              return;
            }
          }
          const it = [...items].reverse().find((x) => hit(x, p));
          select(it || null);
          drag = it ? { mode: 'move', p0: p, x0: it.x, y0: it.y } : null;
        },
        pointerMove(p) {
          if (!drag || !sel) return;
          if (drag.mode === 'move') {
            sel.x = Math.min(1, Math.max(0, drag.x0 + (p.x - drag.p0.x) / W()));
            sel.y = Math.min(1, Math.max(0, drag.y0 + (p.y - drag.p0.y) / H()));
          } else {
            const g = drag.g;
            sel.s = Math.max(0.01, drag.s0 * (Math.hypot(p.x - g.cx, p.y - g.cy) / Math.max(1, drag.d0)));
            sel.rot = drag.rot0 + Math.atan2(p.y - g.cy, p.x - g.cx) - drag.a0;
          }
          draw();
        },
        pointerUp() { drag = null; },
        onPinch(phase, info) {
          if (!sel) return;
          if (phase === 'start') pinch = { s0: sel.s, rot0: sel.rot || 0 };
          else if (phase === 'move' && pinch) { sel.s = Math.max(0.01, pinch.s0 * info.scale); sel.rot = pinch.rot0 + info.rot; draw(); }
          else pinch = null;
        },
        canUndo: () => items.length > 0,
        undo() { items.pop(); select(items[items.length - 1] || null); updateUndo(); },
        async apply() {
          if (!items.length) return null;
          await loadFonts();
          const out = mk(S.base.width, S.base.height), c = ctxOf(out);
          c.drawImage(S.baseCanvas, 0, 0);
          items.forEach((it) => renderItem(c, it, out.width, out.height));
          return c.getImageData(0, 0, out.width, out.height);
        },
      };

      function buildText(body) {
        const row = el('div', 'txtrow');
        const input = el('textarea', 'txt');
        input.rows = 1;
        input.placeholder = 'Nhập chữ…';
        input.maxLength = 200;
        row.append(input);
        body.append(row);
        button(row, 'Thêm chữ', () => {
          const t = input.value.trim() || 'Mộc Nhiên Ads';
          add({ type: 'text', text: t, font: cur.font, color: cur.color, stroke: cur.stroke, bg: cur.bg, shadow: cur.shadow, x: 0.5, y: 0.5, s: 0.085, rot: 0 });
          input.value = '';
          updateUndo();
        }, 'btn-primary btn-add');
        const cur = { font: 'bvp', color: '#ffffff', stroke: false, bg: false, shadow: true };
        input.addEventListener('input', () => { if (sel && sel.type === 'text' && input.value.trim()) { sel.text = input.value; draw(); } });

        const fonts = el('div', 'chips');
        const fbtn = FONTS.map((f) => {
          const b = el('button', 'chip font' + (f.id === cur.font ? ' on' : ''));
          b.type = 'button';
          b.textContent = f.label;
          b.style.fontFamily = f.fam;
          b.style.fontWeight = f.w;
          b.addEventListener('click', () => { cur.font = f.id; fbtn.forEach((x) => x.classList.toggle('on', x === b)); if (sel) { sel.font = f.id; draw(); } });
          fonts.append(b);
          return b;
        });
        body.append(fonts);
        const sw = swatches(body, COLORS, cur.color, (c) => { cur.color = c; if (sel) { sel.color = c; draw(); } });
        const opts = el('div', 'chips');
        const toggles = [['stroke', 'Viền chữ'], ['bg', 'Nền chữ'], ['shadow', 'Bóng đổ']].map(([k, label]) => {
          const b = el('button', 'chip' + (cur[k] ? ' on' : ''));
          b.type = 'button';
          b.textContent = label;
          b.addEventListener('click', () => { cur[k] = !cur[k]; b.classList.toggle('on', cur[k]); if (sel) { sel[k] = cur[k]; draw(); } });
          opts.append(b);
          return [k, b];
        });
        button(opts, 'Xóa chữ', remove, 'chip danger');
        body.append(opts);
        ui.sync = () => {
          if (!sel) return;
          input.value = sel.text;
          Object.assign(cur, { font: sel.font, color: sel.color, stroke: sel.stroke, bg: sel.bg, shadow: sel.shadow });
          fbtn.forEach((b, i) => b.classList.toggle('on', FONTS[i].id === sel.font));
          sw.set(sel.color);
          toggles.forEach(([k, b]) => b.classList.toggle('on', !!sel[k]));
        };
        loadFonts().then(() => draw());
      }

      function buildLogo(body) {
        const LS = 'mocnhien.logo';
        const row = el('div', 'btnrow');
        body.append(row);
        const addLogo = (src, name) => {
          const it = { type: 'image', src, orig: src, removeWhite: false, opacity: 0.9, s: 0.28, x: 0.8, y: 0.88, rot: 0, name };
          add(it);
          place('br');
          updateUndo();
        };
        const picker = el('input');
        picker.type = 'file'; picker.accept = 'image/*'; picker.hidden = true;
        body.append(picker);
        picker.addEventListener('change', async () => {
          const f = picker.files[0];
          if (!f) return;
          try {
            const bmp = await decode(f);
            const iw = bmp.width || bmp.naturalWidth, ih = bmp.height || bmp.naturalHeight;
            const sc = Math.min(1, 600 / Math.max(iw, ih));
            const c = drawScaled(bmp, Math.max(1, Math.round(iw * sc)), Math.max(1, Math.round(ih * sc)));
            try { localStorage.setItem(LS, c.toDataURL('image/png')); savedBtn.hidden = false; } catch (e) { /* bộ nhớ đầy */ }
            addLogo(c, 'logo');
          } catch (e) { toast('Không đọc được ảnh logo'); }
        });
        button(row, 'Chọn logo từ máy', () => { picker.value = ''; picker.click(); }, 'btn-primary btn-add');
        const savedBtn = button(row, 'Logo đã lưu', () => {
          let url = null;
          try { url = localStorage.getItem(LS); } catch (e) { /* không có bộ nhớ */ }
          if (!url) return;
          const im = new Image();
          im.onload = () => { const c = mk(im.naturalWidth, im.naturalHeight); c.getContext('2d').drawImage(im, 0, 0); addLogo(c, 'logo'); };
          im.src = url;
        });
        try { savedBtn.hidden = !localStorage.getItem(LS); } catch (e) { savedBtn.hidden = true; }
        button(row, 'Chữ Mộc Nhiên Ads', async () => {
          await loadFonts();
          const c = mk(1100, 220), x = c.getContext('2d');
          x.fillStyle = '#2E4A3A'; rr(x, 0, 30, 160, 160, 38); x.fill();
          x.strokeStyle = '#F6F1E7'; x.lineWidth = 11; x.beginPath(); x.arc(80, 115, 40, 0, Math.PI * 2); x.stroke();
          x.fillStyle = '#C8703A'; x.beginPath(); x.arc(80, 115, 16, 0, Math.PI * 2); x.fill();
          x.fillStyle = '#F6F1E7'; rr(x, 53, 57, 54, 16, 8); x.fill();
          x.font = '700 96px "Playfair Display", serif'; x.fillStyle = '#ffffff'; x.textBaseline = 'middle';
          x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 10;
          x.fillText('Mộc Nhiên Ads', 190, 112);
          const w = Math.ceil(190 + x.measureText('Mộc Nhiên Ads').width + 28);
          const t = mk(w, 220); t.getContext('2d').drawImage(c, 0, 0);
          addLogo(t, 'brand');
        });
        const opts = el('div', 'chips');
        const rmw = el('button', 'chip');
        rmw.type = 'button'; rmw.textContent = 'Xóa nền trắng';
        rmw.addEventListener('click', () => {
          if (!sel || sel.type !== 'image') return;
          sel.removeWhite = !sel.removeWhite;
          if (sel.removeWhite) {
            const d = ctxOf(sel.orig).getImageData(0, 0, sel.orig.width, sel.orig.height);
            const c = mk(d.width, d.height); ctxOf(c).putImageData(IMG.removeWhite(d), 0, 0);
            sel.src = c;
          } else sel.src = sel.orig;
          rmw.classList.toggle('on', sel.removeWhite);
          draw();
        });
        opts.append(rmw);
        const place = (pos) => {
          if (!sel) return;
          const g = geom(sel), mx = 0.04 * Math.min(W(), H());
          const hw = g.w / 2 + mx, hh = g.h / 2 + mx;
          sel.x = (pos.includes('l') ? hw : pos.includes('r') ? W() - hw : W() / 2) / W();
          sel.y = (pos.includes('t') ? hh : pos.includes('b') ? H() - hh : H() / 2) / H();
          sel.rot = 0;
          draw();
        };
        [['tl', 'Góc trên trái'], ['tr', 'Góc trên phải'], ['bl', 'Góc dưới trái'], ['br', 'Góc dưới phải'], ['c', 'Giữa']].forEach(([k, l]) => button(opts, l, () => place(k), 'chip'));
        button(opts, 'Xóa logo', remove, 'chip danger');
        body.append(opts);
        const op = slider(body, { label: 'Độ đậm', min: 15, max: 100, value: 90, def: 90, fmt: (v) => v + '%', onInput: (v) => { if (sel) { sel.opacity = v / 100; draw(); } } });
        ui.sync = () => { if (sel) { op.set(Math.round(sel.opacity * 100)); rmw.classList.toggle('on', !!sel.removeWhite); } };
      }

      function buildSticker(body) {
        const EMOJIS = ['❤️', '💖', '✨', '⭐', '🔥', '🌸', '🌿', '😍', '🥰', '😘', '👍', '💯', '🎉', '🎁', '🛍️', '📦', '☕', '🍀', '👑', '💎'];
        const BADGES = [
          { text: 'SALE', style: 'burst', color: '#e63946' },
          { text: '-50%', style: 'burst', color: '#f77f00' },
          { text: 'HOT', style: 'burst', color: '#e63946' },
          { text: 'MỚI', style: 'pill', color: '#2e4a3a' },
          { text: 'FREESHIP', style: 'pill', color: '#c8703a' },
          { text: 'CÒN HÀNG', style: 'pill', color: '#2a9d8f' },
          { text: 'BEST SELLER', style: 'tag', color: '#1e2a22' },
          { text: 'ORDER', style: 'tag', color: '#8e44ad' },
          { text: 'QUÀ TẶNG', style: 'tag', color: '#e63946' },
        ];
        const grid = el('div', 'stickers');
        const mkThumb = (it) => {
          const b = el('button', 'stk');
          b.type = 'button';
          const c = mk(112, 112);
          const x = c.getContext('2d');
          const L = layoutItem(x, { ...it, s: 1 }, 100, 100);
          const k = Math.min(96 / L.w, 96 / L.h);
          const draw1 = () => {
            x.clearRect(0, 0, 112, 112);
            x.save(); x.translate(56, 56); const L2 = layoutItem(x, { ...it, s: k }, 100, 100); L2.draw(); x.restore();
          };
          draw1();
          loadFonts().then(draw1);
          b.append(c);
          b.addEventListener('click', () => {
            add({ ...it, x: 0.3 + Math.random() * 0.4, y: 0.25 + Math.random() * 0.4, s: it.type === 'emoji' ? 0.16 : 0.07, rot: it.style === 'burst' ? -0.2 : 0 });
            updateUndo();
          });
          grid.append(b);
        };
        BADGES.forEach((b) => mkThumb({ type: 'badge', ...b }));
        EMOJIS.forEach((e) => mkThumb({ type: 'emoji', text: e }));
        body.append(grid);
        const opts = el('div', 'chips');
        swatches(opts, COLORS.slice(1), null, (c) => { if (sel && sel.type === 'badge') { sel.color = c; draw(); } });
        button(opts, 'Xóa', remove, 'chip danger');
        body.append(opts);
        loadFonts().then(() => draw());
      }
      return tool;
    };
  }

  /* ================= KHUNG ẢNH ================= */
  function frameTool() {
    const st = { style: 'vien', color: '#ffffff', width: 5, radius: 0, aspect: 1 };
    let canvas = mk(1, 1);
    function render(src) {
      const W = src.width, H = src.height, base = Math.min(W, H);
      let out, x, ix, iy, iw = W, ih = H;
      const rad = (base * st.radius) / 100;
      if (st.style === 'nenmo') {
        const A = st.aspect;
        let OW, OH;
        if (W / H > A) { OW = W; OH = W / A; } else { OH = H; OW = H * A; }
        const pad = (Math.min(OW, OH) * st.width) / 100;
        OW = Math.round(OW + pad * 2); OH = Math.round(OH + pad * 2);
        out = mk(OW, OH); x = ctxOf(out);
        const sw = Math.max(16, Math.round(OW / 14)), sh = Math.max(16, Math.round(OH / 14));
        const small = mk(sw, sh), sx = ctxOf(small);
        const cs = Math.max(sw / W, sh / H);
        sx.drawImage(src, (sw - W * cs) / 2, (sh - H * cs) / 2, W * cs, H * cs);
        const d = sx.getImageData(0, 0, sw, sh);
        d.data.set(IMG.blur(d.data, sw, sh, 2, 3));
        sx.putImageData(d, 0, 0);
        x.imageSmoothingQuality = 'high';
        x.drawImage(small, 0, 0, OW, OH);
        x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, 0, OW, OH);
        const fit = Math.min((OW - pad * 2) / W, (OH - pad * 2) / H);
        iw = W * fit; ih = H * fit; ix = (OW - iw) / 2; iy = (OH - ih) / 2;
      } else {
        const p = Math.round((base * st.width) / 100) || 0;
        const pp = st.style === 'polaroid' ? Math.max(p, Math.round(base * 0.04)) : p;
        const bottom = st.style === 'polaroid' ? Math.round(pp * 3.5 + base * 0.04) : pp;
        out = mk(W + pp * 2, H + pp + bottom); x = ctxOf(out);
        x.fillStyle = st.color; x.fillRect(0, 0, out.width, out.height);
        ix = pp; iy = pp;
      }
      x.save();
      if (rad > 0) { rr(x, ix, iy, iw, ih, rad); x.clip(); }
      x.drawImage(src, ix, iy, iw, ih);
      x.restore();
      return out;
    }
    const tool = {
      title: 'Khung ảnh', canvas, zoom: true,
      build(body) {
        chipRow(body, [{ id: 'vien', label: 'Viền trơn' }, { id: 'polaroid', label: 'Polaroid' }, { id: 'nenmo', label: 'Khung nền mờ' }], st.style, (v) => {
          st.style = v;
          asp.classList.toggle('hide', v !== 'nenmo');
          cols.classList.toggle('hide', v === 'nenmo');
          refresh();
        });
        const asp = el('div', 'hide');
        chipRow(asp, [{ id: 1, label: '1:1' }, { id: 0.8, label: '4:5' }, { id: 0.5625, label: '9:16' }, { id: 1.7778, label: '16:9' }], 1, (v) => { st.aspect = +v; refresh(); });
        body.append(asp);
        const cols = el('div');
        swatches(cols, ['#ffffff', '#f6f1e7', '#000000', '#2e4a3a', '#c8703a', '#ff8fab', '#d9c7a7'], st.color, (c) => { st.color = c; refresh(); });
        body.append(cols);
        slider(body, { label: 'Độ dày', min: 0, max: 20, step: 0.5, value: st.width, def: 5, onInput: (v) => { st.width = v; refresh(); } });
        slider(body, { label: 'Bo góc ảnh', min: 0, max: 25, value: 0, onInput: (v) => { st.radius = v; refresh(); } });
      },
      init() { canvas = render(S.previewCanvas); tool.canvas = canvas; },
      apply() { const out = render(S.baseCanvas); return ctxOf(out).getImageData(0, 0, out.width, out.height); },
    };
    let queued = false;
    function refresh() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; canvas = render(S.previewCanvas); tool.canvas = canvas; draw(); });
    }
    return tool;
  }

  /* ================= XÓA PHÔNG (làm mờ nền) ================= */
  function bokehTool() {
    const st = { cx: 0.5, cy: 0.42, r: 0.26, feather: 0.5, strength: 55, shape: 'tron' };
    const canvas = mk(S.preview.width, S.preview.height), cctx = ctxOf(canvas);
    let blurKey = null, blurred = null, drag = null, pinch = null, queued = false;
    const blurFor = (img, strength) => IMG.blur(img.data, img.width, img.height, Math.max(2, (Math.min(img.width, img.height) * strength) / 100 * 0.028), 3);
    function refresh() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (blurKey !== st.strength) { blurred = blurFor(S.preview, st.strength); blurKey = st.strength; }
        cctx.putImageData(IMG.focusBlur(S.preview, blurred, st), 0, 0);
        draw();
      });
    }
    return {
      title: 'Xóa phông', canvas, zoom: false,
      hint: 'Kéo vòng tròn tới người/sản phẩm cần giữ nét · 2 ngón để đổi cỡ',
      build(body) {
        chipRow(body, [{ id: 'tron', label: 'Vùng tròn' }, { id: 'ngang', label: 'Dải ngang' }], st.shape, (v) => { st.shape = v; refresh(); });
        slider(body, { label: 'Vùng nét', min: 5, max: 70, value: Math.round(st.r * 100), def: 26, onInput: (v) => { st.r = v / 100; refresh(); } });
        slider(body, { label: 'Độ mờ nền', min: 10, max: 100, value: st.strength, def: 55, onInput: (v) => { st.strength = v; refresh(); } });
        slider(body, { label: 'Chuyển mềm', min: 0, max: 100, value: st.feather * 100, def: 50, onInput: (v) => { st.feather = v / 100; refresh(); } });
      },
      init() { refresh(); },
      drawOverlay(ctx, m) {
        const base = Math.min(m.w, m.h) * m.sc, R = st.r * base, F = R * (0.15 + st.feather * 1.6);
        const cx = m.ox + st.cx * m.w * m.sc, cy = m.oy + st.cy * m.h * m.sc;
        ctx.save();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
        if (st.shape === 'tron') {
          ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([5, 5]); ctx.globalAlpha = 0.7;
          ctx.beginPath(); ctx.arc(cx, cy, R + F, 0, Math.PI * 2); ctx.stroke();
        } else {
          const x0 = m.ox, x1 = m.ox + m.w * m.sc;
          [cy - R, cy + R].forEach((y) => { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); });
          ctx.setLineDash([5, 5]); ctx.globalAlpha = 0.7;
          [cy - R - F, cy + R + F].forEach((y) => { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); });
        }
        ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.fillStyle = '#c8703a';
        ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      },
      pointerDown(p) { drag = { p0: p, cx: st.cx, cy: st.cy }; },
      pointerMove(p) {
        if (!drag) return;
        st.cx = Math.min(1, Math.max(0, drag.cx + (p.x - drag.p0.x) / canvas.width));
        st.cy = Math.min(1, Math.max(0, drag.cy + (p.y - drag.p0.y) / canvas.height));
        refresh();
      },
      pointerUp() { drag = null; },
      onPinch(phase, info) {
        if (phase === 'start') pinch = st.r;
        else if (phase === 'move' && pinch != null) { st.r = Math.min(0.9, Math.max(0.03, pinch * info.scale)); refresh(); }
        else pinch = null;
      },
      apply() { return IMG.focusBlur(S.base, blurFor(S.base, st.strength), st); },
    };
  }

  /* ================= GHÉP ẢNH ================= */
  const APP_VER = '3.6';
  function collageTemplates(n) {
    const rowsT = (counts) => {
      const cells = [];
      counts.forEach((c, ri) => { for (let i = 0; i < c; i++) cells.push([i / c, ri / counts.length, 1 / c, 1 / counts.length]); });
      return cells;
    };
    const colsT = (counts) => rowsT(counts).map(([x, y, w, h]) => [y, x, h, w]);
    const comps = [];
    const rec = (left, k, acc) => {
      if (k === 1) { if (left >= 1 && left <= 4) comps.push([...acc, left]); return; }
      for (let i = 1; i <= Math.min(4, left - k + 1); i++) rec(left - i, k - 1, [...acc, i]);
    };
    for (let k = 1; k <= 3; k++) rec(n, k, []);
    comps.sort((a, b) => (Math.max(...a) - Math.min(...a)) - (Math.max(...b) - Math.min(...b)) || a.length - b.length);
    const out = [], seen = new Set();
    comps.forEach((c) => [rowsT(c), colsT(c)].forEach((t) => {
      const key = JSON.stringify(t.map((r) => r.map((v) => v.toFixed(3))).sort());
      if (!seen.has(key)) { seen.add(key); out.push(t); }
    }));
    // 1 ảnh dọc bên trái + các ảnh vuông xếp dọc bên phải (độ rộng cột phải tính theo tỉ lệ khung để ô vuông)
    const side = (k, right) => ({ side: k, fn: (A) => {
      const rw = Math.min(0.5, 1 / (k * A)), cells = [];
      cells.push([right ? 0 : rw, 0, 1 - rw, 1]);
      for (let i = 0; i < k; i++) cells.push([right ? 1 - rw : 0, i / k, rw, 1 / k]);
      return cells;
    } });
    if (n >= 3 && n <= 5) out.splice(n === 4 ? 0 : 2, 0, side(n - 1, true), side(n - 1, false));
    return out.slice(0, 12);
  }
  const tplCells = (t, A) => (t.fn ? t.fn(A) : t);

  function collageTool(images, prev) {
    const n = images.length;
    const tpls = collageTemplates(n);
    const st = { tpl: 0, aspect: 1, gap: 1.5, radius: 0, bg: '#ffffff', order: images.map((_, i) => i) };
    let pans = images.map(() => ({ ox: 0, oy: 0, z: 1 }));
    if (prev) { Object.assign(st, prev.st, { tpl: 0 }); pans = prev.pans; }
    const carry = () => ({ st: { ...st, order: [...st.order] }, pans });
    function removeImage(k) {
      const keepIdx = images.map((_, i) => i).filter((i) => i !== k);
      const order = st.order.filter((i) => i !== k).map((i) => keepIdx.indexOf(i));
      openToolObj(collageTool(keepIdx.map((i) => images[i]), { st: { ...st, order }, pans: keepIdx.map((i) => pans[i]) }));
    }
    let canvas = mk(1, 1), drag = null, pinch = null, selCell = null, rects = [], thumbEls = [], selNote = null, delSel = null;
    // Đồng bộ ô đang chọn trên khung với ảnh nhỏ ở hàng dưới
    function syncSel() {
      const ii = selCell == null ? -1 : st.order[selCell];
      thumbEls.forEach((t, i) => t.classList.toggle('sel', i === ii));
      if (thumbEls[0]) thumbEls[0].parentNode.classList.toggle('has-sel', ii >= 0);
      if (ii >= 0 && thumbEls[ii]) thumbEls[ii].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
      if (selNote) selNote.textContent = ii >= 0 ? `Đang chọn ảnh số ${ii + 1} · chạm ô khác để đổi chỗ` : (n < 2 ? 'Bấm ô "+" để chọn thêm ít nhất 1 ảnh nữa' : `Đang ghép ${n} ảnh · chạm 1 ô để chọn ảnh cần xóa (bản ${APP_VER})`);
      if (delSel) delSel.style.display = ii >= 0 && n > 1 ? '' : 'none';
    }
    function cellRects(OW, OH) {
      const g = (Math.min(OW, OH) * st.gap) / 100;
      return tplCells(tpls[st.tpl], st.aspect).map(([x, y, w, h]) => {
        let X = x * OW + g / 2, Y = y * OH + g / 2, CW = w * OW - g, CH = h * OH - g;
        if (x < 0.001) { X += g / 2; CW -= g / 2; }
        if (x + w > 0.999) CW -= g / 2;
        if (y < 0.001) { Y += g / 2; CH -= g / 2; }
        if (y + h > 0.999) CH -= g / 2;
        return [X, Y, Math.max(1, CW), Math.max(1, CH)];
      });
    }
    function placement(img, pan, [X, Y, CW, CH]) {
      const sc = Math.max(CW / img.width, CH / img.height) * pan.z;
      const dw = img.width * sc, dh = img.height * sc;
      return { sc, dw, dh, x: X + (CW - dw) / 2 + (pan.ox * (dw - CW)) / 2, y: Y + (CH - dh) / 2 + (pan.oy * (dh - CH)) / 2 };
    }
    function render(long) {
      const A = st.aspect;
      const OW = Math.round(A >= 1 ? long : long * A), OH = Math.round(A >= 1 ? long / A : long);
      const out = mk(OW, OH), x = ctxOf(out);
      x.fillStyle = st.bg; x.fillRect(0, 0, OW, OH);
      x.imageSmoothingQuality = 'high';
      const rs = cellRects(OW, OH);
      const rad = (Math.min(OW, OH) * st.radius) / 100;
      rs.forEach((r, ci) => {
        const ii = st.order[ci], img = images[ii], P = placement(img, pans[ii], r);
        x.save();
        rr(x, r[0], r[1], r[2], r[3], rad); x.clip();
        x.drawImage(img, P.x, P.y, P.dw, P.dh);
        x.restore();
      });
      return { out, rs };
    }
    let queued = false;
    function refresh() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; const r = render(1080); canvas = r.out; rects = r.rs; tool.canvas = canvas; draw(); });
    }
    const cellAt = (p) => rects.findIndex(([X, Y, W, H]) => p.x >= X && p.x <= X + W && p.y >= Y && p.y <= Y + H);
    const tool = {
      title: `Ghép ${n} ảnh`, canvas, zoom: false, noBase: true, replacesImage: true,
      hint: 'Kéo để căn ảnh · Chạm 2 ô để đổi chỗ · 2 ngón để phóng to ảnh trong ô',
      build(body) {
        const strip = el('div', 'thumbs');
        thumbEls = images.map((img, i) => {
          const w = el('div', 'thumb');
          w.addEventListener('click', (e) => {
            if (e.target.closest('.thumb-del')) return;
            const ci = st.order.indexOf(i);
            selCell = selCell === ci ? null : ci; syncSel(); draw();
          });
          const num = el('span', 'thumb-num'); num.textContent = i + 1;
          const c = mk(112, 112), x = c.getContext('2d'), s = Math.max(112 / img.width, 112 / img.height);
          x.drawImage(img, (112 - img.width * s) / 2, (112 - img.height * s) / 2, img.width * s, img.height * s);
          w.append(c, num);
          if (n > 1) {
            const del = el('button', 'thumb-del');
            del.type = 'button'; del.textContent = '×'; del.setAttribute('aria-label', `Xóa ảnh ${i + 1}`);
            del.addEventListener('click', () => removeImage(i));
            w.append(del);
          }
          strip.append(w);
          return w;
        });
        if (n < 9) {
          const add = el('button', 'thumb thumb-add btn-add');
          add.type = 'button'; add.textContent = '+'; add.setAttribute('aria-label', 'Thêm ảnh');
          add.addEventListener('click', () => { collageKeep = { images, carry: carry() }; collageInput.value = ''; collageInput.click(); });
          strip.append(add);
        }
        body.append(strip);
        const row = el('div', 'btnrow');
        selNote = el('span', 'note');
        row.append(selNote);
        delSel = button(row, 'Xóa ảnh này', () => { if (selCell != null) removeImage(st.order[selCell]); }, 'btn-small btn-danger');
        body.append(row);
        syncSel();
        const lay = el('div', 'layouts');
        const lbtns = tpls.map((t, i) => {
          const b = el('button', 'lay' + (i === st.tpl ? ' on' : ''));
          b.type = 'button';
          const c = mk(88, 88), x = c.getContext('2d');
          x.fillStyle = '#c8703a';
          tplCells(t, 1).forEach(([cx, cy, w, h]) => x.fillRect(cx * 88 + 3, cy * 88 + 3, w * 88 - 6, h * 88 - 6));
          b.append(c);
          b.addEventListener('click', () => { st.tpl = i; lbtns.forEach((z) => z.classList.toggle('on', z === b)); refresh(); });
          lay.append(b);
          return b;
        });
        body.append(lay);
        chipRow(body, [{ id: 1, label: '1:1' }, { id: 0.8, label: '4:5' }, { id: 0.75, label: '3:4' }, { id: 0.5625, label: '9:16' }, { id: 1.3333, label: '4:3' }, { id: 1.7778, label: '16:9' }], st.aspect, (v) => { st.aspect = +v; refresh(); });
        slider(body, { label: 'Khoảng cách', min: 0, max: 6, step: 0.5, value: st.gap, def: 1.5, onInput: (v) => { st.gap = v; refresh(); } });
        slider(body, { label: 'Bo góc', min: 0, max: 15, value: st.radius, onInput: (v) => { st.radius = v; refresh(); } });
        swatches(body, ['#ffffff', '#f6f1e7', '#000000', '#2e4a3a', '#c8703a', '#ff8fab', '#d9c7a7'], st.bg, (c) => { st.bg = c; refresh(); });
      },
      init() { const r = render(1080); canvas = r.out; rects = r.rs; tool.canvas = canvas; },
      drawOverlay(ctx, m) {
        ctx.save();
        if (selCell != null) rects.forEach(([X, Y, W, H], ci) => {
          if (ci === selCell) return;
          ctx.fillStyle = 'rgba(0,0,0,.6)';
          ctx.fillRect(m.ox + X * m.sc, m.oy + Y * m.sc, W * m.sc, H * m.sc);
        });
        rects.forEach(([X, Y], ci) => {
          const on = ci === selCell, r = on ? 15 : 12, cx = m.ox + X * m.sc + r + 6, cy = m.oy + Y * m.sc + r + 6;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fillStyle = on ? '#c8703a' : 'rgba(0,0,0,.55)'; ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = `700 ${on ? 17 : 14}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(st.order[ci] + 1), cx, cy + 1);
        });
        if (selCell != null && rects[selCell]) {
          const [X, Y, W, H] = rects[selCell];
          ctx.strokeStyle = '#c8703a'; ctx.lineWidth = 5;
          ctx.strokeRect(m.ox + X * m.sc, m.oy + Y * m.sc, W * m.sc, H * m.sc);
        }
        ctx.restore();
      },
      pointerDown(p) {
        const ci = cellAt(p);
        if (ci < 0) { drag = null; return; }
        const ii = st.order[ci];
        drag = { ci, ii, p0: p, ox: pans[ii].ox, oy: pans[ii].oy, moved: false };
      },
      pointerMove(p) {
        if (!drag) return;
        const dx = p.x - drag.p0.x, dy = p.y - drag.p0.y;
        if (Math.hypot(dx, dy) * S.map.sc > 6) drag.moved = true;
        const P = placement(images[drag.ii], pans[drag.ii], rects[drag.ci]);
        const [, , CW, CH] = rects[drag.ci];
        const pan = pans[drag.ii];
        if (P.dw - CW > 1) pan.ox = Math.min(1, Math.max(-1, drag.ox + (dx * 2) / (P.dw - CW)));
        if (P.dh - CH > 1) pan.oy = Math.min(1, Math.max(-1, drag.oy + (dy * 2) / (P.dh - CH)));
        refresh();
      },
      pointerUp() {
        if (drag && !drag.moved) {
          if (selCell == null) selCell = drag.ci;
          else if (selCell !== drag.ci) {
            const o = st.order;
            [o[selCell], o[drag.ci]] = [o[drag.ci], o[selCell]];
            selCell = null;
            refresh();
          } else selCell = null;
          syncSel();
          draw();
        }
        drag = null;
      },
      onPinch(phase, info) {
        if (phase === 'start') {
          const ci = cellAt(info);
          pinch = ci < 0 ? null : { ii: st.order[ci], z0: pans[st.order[ci]].z };
        } else if (phase === 'move' && pinch) {
          pans[pinch.ii].z = Math.min(4, Math.max(1, pinch.z0 * info.scale));
          refresh();
        } else pinch = null;
      },
      apply() {
        if (n < 2) { toast('Hãy bấm ô "+" để chọn thêm ảnh'); return null; }
        const { out } = render(MAX_WORK); return ctxOf(out).getImageData(0, 0, out.width, out.height); },
    };
    return tool;
  }

  const collageInput = el('input');
  collageInput.type = 'file'; collageInput.accept = 'image/*'; collageInput.multiple = true; collageInput.hidden = true;
  document.body.append(collageInput);
  let collageKeep = null;
  function startCollage() {
    collageKeep = null;
    flushDraft(); // ảnh đang chỉnh đã có trong Bản nháp
    collageInput.value = '';
    collageInput.click();
  }
  collageInput.addEventListener('change', async () => {
    const keepObj = collageKeep;
    collageKeep = null;
    const keep = keepObj ? keepObj.images : [];
    const files = [...collageInput.files].filter((f) => !f.type || f.type.startsWith('image/')).slice(0, 9 - keep.length);
    if (!files.length) return;
    if (collageInput.files.length + keep.length > 9) toast('Chỉ ghép tối đa 9 ảnh');
    const imgs = await work('Đang mở ảnh…', async () => {
      const out = [];
      for (const f of files) {
        try {
          const bmp = await decode(f);
          const iw = bmp.width || bmp.naturalWidth, ih = bmp.height || bmp.naturalHeight;
          const sc = Math.min(1, 1400 / Math.max(iw, ih));
          out.push(drawScaled(bmp, Math.max(1, Math.round(iw * sc)), Math.max(1, Math.round(ih * sc))));
          if (bmp.close) bmp.close();
        } catch (e) { /* bỏ qua ảnh lỗi */ }
      }
      return out;
    });
    const all = keep.concat(imgs);
    if (!all.length) { toast('Không đọc được ảnh'); return; }
    let prev = null;
    if (keepObj) {
      const c = keepObj.carry;
      prev = { st: { ...c.st, order: c.st.order.concat(imgs.map((_, i) => keep.length + i)) }, pans: c.pans.concat(imgs.map(() => ({ ox: 0, oy: 0, z: 1 }))) };
    }
    openToolObj(collageTool(all, prev));
    if (all.length < 2) toast('Bấm ô "+" để chọn thêm ảnh ghép', 3500);
  });

  /* ================= CHỈNH DÁNG / MẶT TỰ ĐỘNG (nhận diện cơ thể) ================= */
  function autoTool(kind) {
    return () => {
      const src = S.preview, w = src.width, h = src.height;
      const F = { w, h, dx: new Float32Array(w * h), dy: new Float32Array(w * h) };
      const canvas = mk(w, h), cctx = ctxOf(canvas);
      cctx.putImageData(src, 0, 0);
      const FEAT = kind === 'face' ? BODY.FACE_FEATURES : BODY.BODY_FEATURES;
      const vals = {};
      FEAT.forEach((f) => (vals[f.key] = 0));
      let det = null, queued = false, bodyEl = null;
      const changed = () => FEAT.some((f) => vals[f.key]);
      function refresh() {
        if (queued || !det) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          BODY.buildField(F, kind, det, vals);
          let out = IMG.warpFull(src, F.dx, F.dy, w, h);
          const band = BODY.legBand(kind, det, vals, h);
          if (band) out = IMG.stretchBand(out, band.y1, band.y2, band.amt);
          if (canvas.width !== out.width || canvas.height !== out.height) { canvas.width = out.width; canvas.height = out.height; }
          cctx.putImageData(out, 0, 0);
          draw();
        });
      }
      function buildUI(avail) {
        bodyEl.innerHTML = '';
        const feats = FEAT.filter((f) => avail[f.key]);
        const missing = FEAT.filter((f) => !avail[f.key]);
        let cur = feats[0];
        const btns = chipRow(bodyEl, feats.map((f) => ({ id: f.key, label: f.label })), cur.key, (k) => {
          cur = feats.find((f) => f.key === k);
          s.setRange(cur.min, cur.max);
          s.set(vals[k], cur.label);
        });
        const s = slider(bodyEl, {
          label: cur.label, min: cur.min, max: cur.max, value: 0,
          onInput: (v) => { vals[cur.key] = v; btns[cur.key].classList.toggle('changed', v !== 0); refresh(); },
        });
        if (missing.length) {
          const note = el('p', 'note');
          note.textContent = 'Không thấy rõ trong ảnh: ' + missing.map((f) => f.label).join(', ') + '.';
          bodyEl.append(note);
        }
      }
      const tool = {
        title: kind === 'face' ? 'Mặt tự động' : 'Dáng tự động',
        canvas, zoom: true,
        build(body) {
          bodyEl = body;
          const p = el('p', 'note');
          p.textContent = kind === 'face' ? 'Đang tìm khuôn mặt…' : 'Đang nhận diện dáng người…';
          body.append(p);
        },
        async init() {
          const key = kind;
          let res = S.detCache && S.detCache.base === S.base ? S.detCache[key] : null;
          if (!res) {
            const t0 = Date.now();
            let label = 'Đang chuẩn bị…';
            const tick = setInterval(() => { $('#busyText').textContent = `${label} ${Math.round((Date.now() - t0) / 1000)} giây`; }, 500);
            let timer = 0;
            tool.dispose = () => { clearInterval(tick); clearTimeout(timer); BODY.cancel('Đã hủy'); };
            try {
              res = await work(label, () => Promise.race([
                BODY.detect(kind, S.previewCanvas, (l) => { label = l; $('#busyText').textContent = l; }),
                new Promise((_, rej) => { timer = setTimeout(() => { const e = new Error('Quá 60 giây ở bước: ' + label); BODY.cancel(e.message); rej(e); }, 60000); }),
              ]));
            } catch (e) {
              clearInterval(tick); clearTimeout(timer); tool.dispose = null;
              if (S.tool !== tool) return; // người dùng đã bấm thoát
              closeTool();
              let diag = '';
              try { diag = await BODY.diagnose(); } catch (x) { /* bỏ qua */ }
              const logs = e && e.logs && e.logs.length ? '\n\nLog: ' + e.logs.join('\n') : '';
              showError('Chưa nhận diện được', (e && e.message ? e.message : String(e)) + logs + '\n\n' + diag + '\n\nBản ' + APP_VER + ' · Có thể bấm thử lại.');
              return;
            }
            clearInterval(tick); clearTimeout(timer); tool.dispose = null;
            if (!S.detCache || S.detCache.base !== S.base) S.detCache = { base: S.base };
            S.detCache[key] = res;
          }
          if (S.tool !== tool) return;
          const avail = BODY.available(kind, res);
          if (!Object.values(avail).some(Boolean)) {
            closeTool();
            toast(kind === 'face' ? 'Không tìm thấy khuôn mặt trong ảnh' : 'Không nhận ra dáng người. Hãy chọn ảnh thấy rõ người, hoặc dùng công cụ chỉnh tay.', 4500);
            return;
          }
          det = res;
          buildUI(avail);
          const n = kind === 'face' ? res.faces.length : res.poses.length;
          toast(kind === 'face' ? `Đã nhận ra ${n} khuôn mặt · kéo thanh trượt để chỉnh` : `Đã nhận ra ${n} người · chọn bộ phận rồi kéo thanh trượt`, 3200);
        },
        apply() {
          if (!det || !changed()) return null;
          BODY.buildField(F, kind, det, vals);
          let out = IMG.warpFull(S.base, F.dx, F.dy, w, h);
          const band = BODY.legBand(kind, det, vals, h);
          if (band) out = IMG.stretchBand(out, band.y1, band.y2, band.amt);
          return out;
        },
      };
      return tool;
    };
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
    tall: { label: 'Làm cao', icon: 'height', create: heightTool },
    autobody: { label: 'Dáng tự động', icon: 'body', create: autoTool('body') },
    autoface: { label: 'Mặt tự động', icon: 'vface', create: autoTool('face') },
    text: { label: 'Chữ', icon: 'type', create: decorTool('text') },
    logo: { label: 'Logo', icon: 'badge', create: decorTool('logo') },
    sticker: { label: 'Sticker', icon: 'sticker', create: decorTool('sticker') },
    frame: { label: 'Khung', icon: 'frame', create: frameTool },
    bokeh: { label: 'Xóa phông', icon: 'aperture', create: bokehTool },
    collage: { label: 'Ghép ảnh', icon: 'grid', action: () => startCollage() },
  };
  const TABS = {
    loc: { label: 'Bộ lọc', icon: 'filter', items: ['filter'] },
    chinh: { label: 'Màu', icon: 'sliders', items: ['adjust'] },
    cat: { label: 'Cắt xoay', icon: 'crop', items: ['crop'] },
    dep: { label: 'Làm đẹp', icon: 'face', items: ['whiten', 'smooth', 'acne', 'dark', 'tone', 'enhance'] },
    dang: { label: 'Dáng', icon: 'body', items: ['autobody', 'autoface', 'tall'] },
    trangtri: { label: 'Trang trí', icon: 'sticker', items: ['text', 'logo', 'sticker', 'frame', 'bokeh', 'collage'] },
  };

  const tabsEl = $('#tabs'), menuEl = $('#menuItems');
  function renderTabs() {
    tabsEl.innerHTML = '';
    Object.entries(TABS).forEach(([id, t]) => {
      const b = el('button', 'tab' + (id === S.tab ? ' on' : ''), svg(t.icon) + `<span>${t.label}</span>`);
      b.type = 'button';
      b.addEventListener('click', () => {
        S.tab = id;
        if (id === 'dang' && self.BODY) BODY.preload('body');
        renderTabs();
        renderMenu();
        if (t.items.length === 1) openTool(t.items[0]);
        else menuEl.scrollLeft = 0;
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
      b.addEventListener('click', () => (t.action ? t.action() : openTool(k)));
      menuEl.append(b);
    });
  }

  function showError(title, detail) {
    $('#errTitle').textContent = title;
    $('#errDetail').textContent = detail;
    $('#errDialog').showModal();
  }
  function openTool(key) {
    if (!S.base) { pickFile(); return; }
    openToolObj(TOOLS[key].create());
  }
  function openToolObj(t) {
    if (S.tool) closeTool();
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
    if (res && t.replacesImage) setNewImage(res);
    else if (res) commit(res);
  }

  /* ---------------- Cử chỉ chạm ---------------- */
  const ptrs = new Map();
  let gesture = null, stroke = false, pan = null, tpinch = null;
  const canZoom = () => !S.tool || S.tool.zoom;
  function gestureInfo() {
    const [a, b] = [...ptrs.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, a: Math.atan2(b.y - a.y, b.x - a.x) };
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
    if (!S.base && !S.tool) { pickFile(); return; }
    view.setPointerCapture(e.pointerId);
    const r = view.getBoundingClientRect();
    ptrs.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    if (ptrs.size === 2) {
      if (stroke && S.tool && S.tool.pointerUp) S.tool.pointerUp();
      stroke = false; pan = null;
      if (S.tool && S.tool.onPinch) {
        const g = gestureInfo(), m = layout();
        S.map = m;
        tpinch = g;
        S.tool.onPinch('start', { x: (g.mx - m.ox) / m.sc, y: (g.my - m.oy) / m.sc });
        return;
      }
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
    if (tpinch && ptrs.size === 2) {
      const g = gestureInfo();
      S.tool.onPinch('move', { scale: g.d / tpinch.d, rot: g.a - tpinch.a });
      return;
    }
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
    if (ptrs.size < 2) { gesture = null; if (tpinch) { tpinch = null; if (S.tool && S.tool.onPinch) S.tool.onPinch('end'); } }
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
  $('#btnPick').addEventListener('click', pickFile);

  /* ---------------- Bản nháp: tự lưu ảnh đang chỉnh vào máy (IndexedDB) ---------------- */
  const DRAFT_MAX = 30;
  let draftDB = null, draftTimer = 0, draftChain = Promise.resolve(), draftWarned = false, draftSaving = 0;
  function openDraftDB() {
    if (draftDB) return draftDB;
    draftDB = new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('Không có IndexedDB')); return; }
      const rq = indexedDB.open('mocnhien-drafts', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('drafts', { keyPath: 'id' });
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
    draftDB.catch(() => { draftDB = null; });
    return draftDB;
  }
  async function dtx(mode, fn) {
    const db = await openDraftDB();
    return new Promise((res, rej) => {
      const tx = db.transaction('drafts', mode), st = tx.objectStore('drafts');
      let out; const r = fn(st); if (r) r.onsuccess = () => { out = r.result; };
      tx.oncomplete = () => res(out); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
    });
  }
  const toBlob = (c, q = 0.95) => new Promise((r) => c.toBlob(r, 'image/jpeg', q));
  function scheduleDraft() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => { draftTimer = 0; queueDraftSave(); }, 600);
  }
  function queueDraftSave() {
    draftSaving++;
    draftChain = draftChain.then(saveDraftNow).finally(() => { draftSaving--; }).catch((e) => {
      if (!draftWarned) { draftWarned = true; toast('Không lưu được bản nháp (bộ nhớ đầy?). Hãy xóa bớt bản nháp cũ.', 5000); }
      console.warn('draft', e);
    });
    return draftChain;
  }
  function flushDraft() {
    if (draftTimer) { clearTimeout(draftTimer); draftTimer = 0; queueDraftSave(); }
    return draftChain;
  }
  async function saveDraftNow() {
    if (!S.base || !S.draftId) return;
    const id = S.draftId, w = S.base.width, h = S.base.height;
    const img = await toBlob(S.baseCanvas);
    const ts = Math.min(1, 240 / Math.max(w, h));
    const thumb = drawScaled(S.baseCanvas, Math.max(1, Math.round(w * ts)), Math.max(1, Math.round(h * ts))).toDataURL('image/jpeg', 0.8);
    const old = await dtx('readonly', (st) => st.get(id));
    let orig = old && old.orig;
    if (!orig) orig = await toBlob(S.originalCanvas);
    S.draftHasOrig = true;
    await dtx('readwrite', (st) => st.put({ id, created: (old && old.created) || Date.now(), updated: Date.now(), w, h, img, orig, thumb }));
    const all = (await dtx('readonly', (st) => st.getAll())) || [];
    if (all.length > DRAFT_MAX) {
      all.sort((a, b) => b.updated - a.updated);
      await dtx('readwrite', (st) => { all.slice(DRAFT_MAX).forEach((d) => st.delete(d.id)); });
    }
    renderDrafts();
  }
  async function blobToData(blob) {
    const bmp = await decode(blob);
    const w = bmp.width || bmp.naturalWidth, h = bmp.height || bmp.naturalHeight;
    const c = mk(w, h); ctxOf(c).drawImage(bmp, 0, 0);
    if (bmp.close) bmp.close();
    return ctxOf(c).getImageData(0, 0, w, h);
  }
  async function openDraft(id) {
    if (id === S.draftId && S.base) { openDlg.close(); return; }
    await flushDraft();
    openDlg.close();
    await work('Đang mở bản nháp…', async () => {
      const d = await dtx('readonly', (st) => st.get(id));
      if (!d) { toast('Không tìm thấy bản nháp này.'); return; }
      const orig = await blobToData(d.orig), cur = await blobToData(d.img);
      if (S.tool) closeTool();
      setNewImage(orig, false, id);
      S.history = [orig]; // Hoàn tác về ảnh gốc
      setBase(cur);
      updateUndo();
      toast('Đã mở bản nháp · chỉnh tiếp thoải mái');
    });
  }
  async function deleteDraft(id) {
    if (!confirm('Xóa bản nháp này? Không khôi phục được.')) return;
    await dtx('readwrite', (st) => st.delete(id));
    if (id === S.draftId) S.draftHasOrig = false, S.draftId = 'd' + Date.now().toString(36); // ảnh đang mở vẫn chỉnh tiếp như ảnh mới
    renderDrafts();
  }
  const fmtTime = (t) => {
    const d = new Date(t), now = new Date(), p = (n) => String(n).padStart(2, '0');
    const hm = `${p(d.getHours())}:${p(d.getMinutes())}`;
    if (d.toDateString() === now.toDateString()) return 'Hôm nay ' + hm;
    const y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return 'Hôm qua ' + hm;
    return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${hm}`;
  };
  async function renderDrafts() {
    let list = [];
    try { list = (await dtx('readonly', (st) => st.getAll())) || []; } catch (e) { list = []; }
    list.sort((a, b) => b.updated - a.updated);
    for (const box of document.querySelectorAll('.draft-box')) {
      const grid = box.querySelector('.draft-grid');
      grid.innerHTML = '';
      box.hidden = !list.length;
      const cnt = box.querySelector('.draft-count'); if (cnt) cnt.textContent = list.length ? `(${list.length})` : '';
      for (const d of list) {
        const url = typeof d.thumb === 'string' ? d.thumb : ''; // ảnh nhỏ dạng data: (CSP chỉ cho data:)
        const it = el('div', 'draft' + (d.id === S.draftId && S.base ? ' cur' : ''));
        const b = el('button', 'draft-open'); b.type = 'button'; b.setAttribute('aria-label', 'Mở bản nháp ' + fmtTime(d.updated));
        const im = new Image(); im.src = url; im.alt = '';
        b.append(im, el('span', 'draft-time', d.id === S.draftId && S.base ? 'Đang chỉnh' : fmtTime(d.updated)));
        b.addEventListener('click', () => openDraft(d.id));
        const x = el('button', 'draft-del', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Xóa bản nháp');
        x.addEventListener('click', (e) => { e.stopPropagation(); deleteDraft(d.id); });
        it.append(b, x); grid.append(it);
      }
    }
  }
  const openDlg = $('#openDialog');
  $('#btnOpen').addEventListener('click', async () => { await flushDraft(); await renderDrafts(); openDlg.showModal(); });
  $('#btnOpenFile').addEventListener('click', () => { openDlg.close(); pickFile(); });
  $('#btnOpenCollage').addEventListener('click', () => { openDlg.close(); startCollage(); });
  $('#btnCloseOpen').addEventListener('click', () => openDlg.close());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushDraft(); });
  window.addEventListener('pagehide', () => flushDraft());
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  renderDrafts();
  $('#btnCollage').addEventListener('click', () => startCollage());
  $('#appVer').textContent = 'Phiên bản ' + APP_VER;
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    const f = [...(e.dataTransfer.files || [])].find((x) => x.type.startsWith('image/'));
    if (f) loadFile(f);
  });

  const dlg = $('#saveDialog');
  let saved = null;
  const wmBox = $('#wmOn');
  wmBox.checked = wmEnabled;
  function withWatermark(src) {
    const c = mk(src.width, src.height), x = ctxOf(c);
    x.drawImage(src, 0, 0);
    paintWM(x, 0, 0, c.width, c.height);
    return c;
  }
  async function buildBlob() {
    if (wmBox.checked) { try { await document.fonts.load(`800 20px "Be Vietnam Pro"`); } catch (e) { /* dùng phông dự phòng */ } }
    const src = wmBox.checked ? withWatermark(S.baseCanvas) : S.baseCanvas;
    return new Promise((r) => src.toBlob(r, 'image/jpeg', 0.92));
  }
  wmBox.addEventListener('change', async () => {
    if (wmBox.checked) setWM(true);
    else { wmBox.checked = true; askTurnOff(); }
  });
  // Dấu chìm đổi trạng thái khi bảng Lưu ảnh đang mở: làm lại ảnh lưu cho khớp
  async function refreshSaved() {
    if (!saved || !S.base || !dlg.open) return;
    const blob = await buildBlob();
    if (blob) { saved = { ...saved, blob, file: new File([blob], saved.name, { type: 'image/jpeg' }) }; showInfo(); }
  }
  const showInfo = () => {
    const kb = saved.blob.size / 1024, size = kb < 1024 ? `${Math.max(1, Math.round(kb))} KB` : `${(kb / 1024).toFixed(1)} MB`;
    $('#saveInfo').textContent = `${S.base.width} × ${S.base.height} px · ${size} · JPG`;
  };
  async function save() {
    if (!S.base) { pickFile(); return; }
    if (S.tool) {
      await applyTool();
    }
    const blob = await work('Đang chuẩn bị ảnh…', buildBlob);
    if (!blob) { toast('Không tạo được ảnh, hãy thử lại.'); return; }
    const d = new Date(), p = (n) => String(n).padStart(2, '0');
    const name = `mocnhienads-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.jpg`;
    saved = { blob, name, file: new File([blob], name, { type: 'image/jpeg' }) };
    showInfo();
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
      if (r === 'ok') { S.dirty = false; toast('Đã lưu vào thư viện ảnh (album MocNhienAds)'); } else toast('Chưa lưu được ảnh: ' + r);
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
  $('#btnErrClose').addEventListener('click', () => $('#errDialog').close());

  /* ---------------- Thanh trên & bảng công cụ ---------------- */
  $('#btnUndo').addEventListener('click', undo);
  $('#btnRedo').addEventListener('click', redo);
  $('#btnApply').addEventListener('click', applyTool);
  $('#btnCancel').addEventListener('click', closeTool);
  document.addEventListener('keydown', (e) => {
    if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.target.type !== 'range') return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    if (e.key === 'Escape' && S.tool && !dlg.open) closeTool();
  });
  // Chỉ hỏi khi bản nháp chưa kịp lưu xong (ảnh đã lưu vào Bản nháp thì đóng thoải mái)
  window.addEventListener('beforeunload', (e) => { if (S.base && (draftTimer || draftSaving)) { flushDraft(); e.preventDefault(); e.returnValue = ''; } });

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

  // Nút về trang chủ website (chỉ bản web; bản APK không dùng Internet)
  if (window.AndroidBridge || location.protocol === 'file:') {
    $('#btnHome').remove(); $('#linkHome').remove();
  } else {
    $('#btnHome').addEventListener('click', async (e) => {
      // Ảnh đang chỉnh được giữ trong Bản nháp: lưu xong rồi mới chuyển trang
      e.preventDefault();
      const href = e.currentTarget.href;
      await Promise.race([flushDraft(), new Promise((r) => setTimeout(r, 3000))]);
      location.href = href;
    });
  }

  if ('serviceWorker' in navigator && location.protocol !== 'file:' && !window.AndroidBridge) {
    // Có bản mới: chưa mở ảnh thì tự tải lại; đang chỉnh thì nhắc lưu trước.
    let hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) { hadController = true; return; }
      if (!S.base) location.reload();
      else toast('Đã có bản mới của app · lưu ảnh rồi tải lại trang để cập nhật', 6000);
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      reg.update().catch(() => {});
      if (!navigator.serviceWorker.controller) {
        const sw = reg.installing || reg.waiting;
        if (sw) sw.addEventListener('statechange', () => { if (sw.state === 'activated') toast('App đã sẵn sàng dùng offline'); });
      }
    }).catch(() => {});
  }

  // Nút Back của Android (bản APK): đóng hộp thoại / công cụ trước khi thoát app
  window.__back = () => {
    if (dlg.open) { dlg.close(); return true; }
    if (openDlg.open) { openDlg.close(); return true; }
    if (S.tool) { closeTool(); return true; }
    return false;
  };
  if (window.AndroidBridge) $('#btnDownload').textContent = 'Lưu vào thư viện ảnh';

  renderTabs();
  renderMenu();
  updateUndo();
})();
