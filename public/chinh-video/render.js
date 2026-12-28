/* Mộc Nhiên Video — lõi dựng hình: tính thời gian các đoạn, lọc màu (WebGL), chuyển cảnh, chữ và nhãn dán.
   Màn hình xem trước và lúc xuất video dùng chung hàm drawFrame nên kết quả giống nhau. */
const Render = (() => {
  const FONTS = [
    { id: 'Be Vietnam Pro', w: 800, name: 'Đậm' },
    { id: 'Oswald', w: 700, name: 'Cao' },
    { id: 'Playfair Display', w: 700, name: 'Sang' },
    { id: 'Dancing Script', w: 700, name: 'Viết tay' },
    { id: 'Pacifico', w: 400, name: 'Mềm' },
    { id: 'Lobster', w: 400, name: 'Lobster' },
  ];

  // b sáng, c tương phản, s bão hòa, w ấm, t hồng/xanh lá, f phai, v tối góc
  const FILTERS = [
    { id: 'goc', name: 'Gốc', p: {} },
    { id: 'trong', name: 'Trong trẻo', p: { b: .1, c: .06, s: .1, w: -.05 } },
    { id: 'nang', name: 'Nắng ấm', p: { b: .06, c: .05, s: .14, w: .28 } },
    { id: 'kem', name: 'Kem sữa', p: { b: .12, c: -.1, s: -.12, w: .14, f: .12 } },
    { id: 'hong', name: 'Hồng đào', p: { b: .08, s: .05, w: .08, t: .16, f: .05 } },
    { id: 'ngon', name: 'Món ngon', p: { b: .05, c: .14, s: .34, w: .15 } },
    { id: 'tuoi', name: 'Rực rỡ', p: { c: .16, s: .42 } },
    { id: 'xanh', name: 'Xanh mát', p: { b: .05, c: .05, s: .06, w: -.25 } },
    { id: 'film', name: 'Film Mộc', p: { c: -.05, s: -.18, w: .12, t: -.05, f: .2, v: .25 } },
    { id: 'dien', name: 'Điện ảnh', p: { b: -.04, c: .22, s: -.08, w: -.1, t: -.05, v: .4 } },
    { id: 'co', name: 'Hoài cổ', p: { s: -.5, w: .34, f: .16, v: .3 } },
    { id: 'den', name: 'Đen trắng', p: { s: -1, c: .16 } },
  ];

  const RATIOS = [
    { id: '9:16', w: 9, h: 16, use: 'TikTok, Reels' }, { id: '4:5', w: 4, h: 5, use: 'Bài Facebook' },
    { id: '1:1', w: 1, h: 1, use: 'Vuông' }, { id: '3:4', w: 3, h: 4, use: 'Dọc' }, { id: '16:9', w: 16, h: 9, use: 'YouTube' },
  ];

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const even = (v) => Math.round(v / 2) * 2;

  function frameSize(ratio, short) {
    const r = RATIOS.find((x) => x.id === ratio) || RATIOS[0];
    return r.w <= r.h ? { w: even(short), h: even(short * r.h / r.w) } : { w: even(short * r.w / r.h), h: even(short) };
  }

  /* ---------- Thời gian ---------- */
  const clipDur = (c) => (c.out - c.in) / c.speed;

  /** Vị trí từng đoạn trên dòng thời gian. Chuyển cảnh làm hai đoạn chồng lên nhau (over giây). */
  function layout(proj) {
    let t = 0;
    const items = proj.clips.map((c, i) => {
      const dur = clipDur(c);
      const next = proj.clips[i + 1];
      const over = next && c.trans && c.trans.type !== 'none' ? Math.min(c.trans.dur, dur * .45, clipDur(next) * .45) : 0;
      const it = { i, clip: c, start: t, dur, end: t + dur, over };
      t += dur - over;
      return it;
    });
    return { items, total: items.length ? items[items.length - 1].end : 0 };
  }

  /** Các đoạn cần vẽ tại thời điểm t: 1 đoạn, hoặc 2 đoạn khi đang chuyển cảnh. */
  function visibleAt(lay, t) {
    const { items } = lay;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (t < it.end - 1e-6 || i === items.length - 1) {
        const next = items[i + 1];
        return next && it.over && t >= next.start ? [it, next] : [it];
      }
    }
    return [];
  }

  const srcTime = (it, t) => clamp(it.clip.in + (t - it.start) * it.clip.speed, it.clip.in, Math.max(it.clip.in, it.clip.out - .001));

  /* ---------- Mốc chuyển động ----------
     Mỗi mốc: {t, ease, ...vị trí}. Đoạn video tính t theo thời gian của file gốc nên cắt, tách, đổi tốc độ
     mốc vẫn đúng chỗ; chữ và logo tính t theo dòng thời gian. ease là nhịp từ mốc đó tới mốc sau. */
  const POSE = { clip: ['x', 'y', 'scale'], layer: ['x', 'y', 'size', 'rot', 'opacity'] };
  const EASES = [
    { id: 'linear', name: 'Đều', f: (p) => p }, { id: 'smooth', name: 'Êm hai đầu', f: (p) => p * p * (3 - 2 * p) },
    { id: 'in', name: 'Nhanh dần', f: (p) => p * p }, { id: 'out', name: 'Chậm dần', f: (p) => 1 - (1 - p) ** 2 },
    { id: 'hold', name: 'Nhảy thẳng', f: () => 0 },
  ];
  /** Vị trí, độ phóng của o tại thời điểm t (null nếu o không có mốc). */
  function pose(o, kind, t) {
    const k = o.keys;
    if (!k || !k.length) return null;
    let i = 0;
    while (i < k.length && k[i].t <= t) i++;
    const a = k[Math.max(0, i - 1)];
    const b = k[Math.min(k.length - 1, i)];
    const p = b.t > a.t ? (EASES.find((e) => e.id === a.ease) || EASES[0]).f(clamp((t - a.t) / (b.t - a.t), 0, 1)) : 0;
    const out = {};
    for (const n of POSE[kind]) {
      let d = b[n] - a[n];
      if (n === 'rot') d = Math.atan2(Math.sin(d), Math.cos(d)); // xoay theo đường ngắn
      out[n] = a[n] + d * p;
    }
    return out;
  }
  const posed = (o, kind, t) => (o.keys && o.keys.length ? { ...o, ...pose(o, kind, t) } : o);

  /* ---------- Lọc màu bằng WebGL ---------- */
  function colorParams(c) {
    const f = (FILTERS.find((x) => x.id === c.filter) || FILTERS[0]).p;
    const a = c.adj || {};
    const k = c.amount == null ? 1 : c.amount;
    const p = {};
    let any = false;
    for (const key of ['b', 'c', 's', 'w', 't', 'f', 'v']) {
      p[key] = (f[key] || 0) * k + (a[key] || 0);
      if (Math.abs(p[key]) > .001) any = true;
    }
    return any ? p : null;
  }

  function createColor() {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 u;uniform sampler2D x;uniform vec4 a;uniform vec3 d;
      void main(){vec4 q=texture2D(x,u);vec3 c=q.a>0.?q.rgb/q.a:q.rgb;
      c+=vec3(a.w*.18,a.w*.04,-a.w*.18)+vec3(d.x*.14,-d.x*.12,d.x*.08);
      c=mix(c,1.-(1.-c)*(1.-c),clamp(a.x,0.,1.));c*=1.+min(a.x,0.);
      c=(c-.5)*(1.+a.y)+.5;
      float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.+a.z);
      c=c*(1.-d.y*.5)+d.y*.28;
      float r=distance(u,vec2(.5));c*=1.-d.z*smoothstep(.3,.8,r)*1.2;
      gl_FragColor=vec4(clamp(c,0.,1.)*q.a,q.a);}`));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const ua = gl.getUniformLocation(pr, 'a');
    const ud = gl.getUniformLocation(pr, 'd');
    return (img, w, h, p) => {
      if (gl.isContextLost()) return null;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.uniform4f(ua, p.b, p.c, p.s, p.w);
      gl.uniform3f(ud, p.t, p.f, p.v);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return cv;
    };
  }

  /* ---------- Chữ & nhãn dán ---------- */
  const fontOf = (id) => FONTS.find((f) => f.id === id) || FONTS[0];
  const fontCss = (id, px) => `${fontOf(id).w} ${px}px "${fontOf(id).id}", system-ui, sans-serif`;
  const loadFonts = (proj) => Promise.all((proj ? [...proj.layers.filter((l) => l.type === 'text'), ...(proj.mark ? [{ font: 'Playfair Display', text: 'Mộc Nhiên' }, { font: 'Be Vietnam Pro', text: 'mocnhienads.com' }] : [])] : FONTS.map((f) => ({ font: f.id, text: 'Aắđ' })))
    .map((l) => document.fonts.load(fontCss(l.font, 40), l.text || 'A').catch(() => {})));

  function wrap(ctx, text, max) {
    const out = [];
    for (const para of String(text).split('\n')) {
      let line = '';
      for (const word of para.split(' ')) {
        const test = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(test).width > max) { out.push(line); line = word; } else line = test;
      }
      out.push(line);
    }
    return out;
  }

  const luma = (hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) / 255; };
  const contrast = (hex) => (luma(hex) > .55 ? '#141a16' : '#ffffff');

  /** Khung bao của lớp chữ/ảnh (tọa độ khung hình), dùng cho vẽ và chạm chọn. */
  /* Màu chữ: '#rrggbb', hoặc chuyển sắc 'g:#a,#b…' (trên xuống dưới). */
  const stops = (c) => c.slice(2).split(',');
  const base = (c) => (c.startsWith('g:') ? stops(c)[0] : c);
  function paint(ctx, c, y0, y1) {
    if (!c.startsWith('g:')) return c;
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    stops(c).forEach((x, i, a) => g.addColorStop(i / (a.length - 1), x));
    return g;
  }
  /** Các lớp màu của chữ. Chữ chưa chỉnh từng lớp (l.fx) thì suy ra từ kiểu có sẵn. */
  function lookOf(l) {
    if (l.fx) return { fill: l.color, stroke: null, shadow: null, glow: null, box: null, ...l.fx };
    const c = l.color;
    const k = { fill: c, stroke: null, shadow: null, glow: null, box: null };
    if (l.style === 'outline') k.stroke = { c: contrast(base(c)), v: .34 };
    if (l.style === 'box') { k.box = { c, v: 1 }; k.fill = contrast(base(c)); }
    if (l.style === 'shadow') k.shadow = { c: '#000000', v: .4 };
    if (l.style === 'neon') { k.glow = { c: base(c), v: .5 }; k.fill = '#ffffff'; }
    return k;
  }

  function layerBox(ctx, W, H, l, media) {
    const cx = l.x * W;
    const cy = l.y * H;
    const base = Math.min(W, H);
    if (l.type === 'image') {
      const m = media.get(l.media);
      const w = l.size * base;
      return { cx, cy, w, h: m ? w * m.h / m.w : w, rot: l.rot };
    }
    const px = Math.max(4, l.size * base);
    ctx.font = fontCss(l.font, px);
    const lines = l.nw ? l.text.split('\n') : wrap(ctx, l.text, W * .9); // nw: chỉ xuống dòng khi người dùng xuống dòng
    const boxed = lookOf(l).box;
    const lh = px * 1.28;
    const pad = boxed ? px * .36 : px * .12;
    const w = Math.max(px * .5, ...lines.map((s) => ctx.measureText(s).width)) + pad * 2;
    return { cx, cy, w, h: lines.length * lh + pad * (boxed ? .8 : 0), rot: l.rot, px, lines, lh };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawLayer(ctx, W, H, l, t, media) {
    const b = layerBox(ctx, W, H, l, media);
    const dur = l.end - l.start;
    const ad = Math.min(.45, dur / 3);
    const pin = clamp((t - l.start) / ad, 0, 1);
    const pout = clamp((l.end - t) / ad, 0, 1);
    const e = 1 - (1 - pin) ** 3;
    let alpha = l.opacity == null ? 1 : l.opacity;
    let dy = 0;
    let sc = 1;
    let chars = Infinity;
    if (l.anim === 'fade') alpha *= pin * pout;
    if (l.anim === 'up') { alpha *= pin * pout; dy = (1 - e) * H * .06; }
    if (l.anim === 'zoom') { alpha *= Math.min(1, pin * 2) * pout; sc = .5 + .5 * e; }
    if (l.anim === 'pulse') sc = 1 + .05 * Math.sin((t - l.start) * Math.PI * 2 * 1.2);
    if (l.anim === 'type' && b.lines) {
      const n = b.lines.reduce((s, x) => s + [...x].length, 0);
      chars = Math.ceil(n * clamp((t - l.start) / Math.min(dur * .6, n * .06), 0, 1));
    }
    // Chữ mờ một phần: vẽ đủ các lớp màu lên tấm riêng rồi mới làm mờ cả tấm, để viền không lộ qua ruột chữ.
    if (l.type !== 'image' && alpha > 0 && alpha < 1 && ctx.canvas) {
      const cv = drawLayer.cv ||= document.createElement('canvas');
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const c = cv.getContext('2d');
      c.clearRect(0, 0, W, H);
      paintLayer(c, l, b, 1, dy, sc, chars, media);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(cv, 0, 0);
      ctx.restore();
    } else if (alpha > 0) paintLayer(ctx, l, b, alpha, dy, sc, chars, media);
  }
  function paintLayer(ctx, l, b, alpha, dy, sc, chars, media) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(b.cx, b.cy + dy);
    ctx.rotate(l.rot);
    ctx.scale(sc, sc);
    if (l.type === 'image') {
      const m = media.get(l.media);
      if (m && m.img) ctx.drawImage(m.img, -b.w / 2, -b.h / 2, b.w, b.h);
    } else {
      const k = lookOf(l);
      const { px } = b;
      if (k.box) {
        ctx.save();
        ctx.globalAlpha *= k.box.v;
        ctx.fillStyle = paint(ctx, k.box.c, -b.h / 2, b.h / 2);
        roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, Math.min(px * .28, b.h / 2));
        ctx.fill();
        ctx.restore();
      }
      ctx.font = fontCss(l.font, px);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      const rows = b.lines.map((line, i) => {
        const full = [...line];
        const s = chars >= full.length ? line : full.slice(0, Math.max(0, chars)).join('');
        chars -= full.length;
        return { s, x: -ctx.measureText(line).width / 2, y: (i - (b.lines.length - 1) / 2) * b.lh + px * .04 };
      });
      const stroke = k.stroke && k.stroke.v > 0;
      if (stroke) { ctx.strokeStyle = base(k.stroke.c); ctx.lineWidth = px * k.stroke.v * .5; }
      const fill = () => { for (const r of rows) { ctx.fillStyle = paint(ctx, k.fill, r.y - px * .5, r.y + px * .5); ctx.fillText(r.s, r.x, r.y); } };
      const body = () => { if (stroke) for (const r of rows) ctx.strokeText(r.s, r.x, r.y); else fill(); };
      if (k.shadow && k.shadow.v > 0) {
        ctx.save();
        ctx.shadowColor = `${base(k.shadow.c)}bf`; ctx.shadowBlur = px * .16; ctx.shadowOffsetY = px * .125 * k.shadow.v;
        body();
        ctx.restore();
      }
      if (k.glow && k.glow.v > 0) {
        ctx.save();
        ctx.shadowColor = base(k.glow.c); ctx.shadowBlur = px * k.glow.v;
        body(); body();
        ctx.restore();
      }
      if (stroke) body();
      fill();
    }
    ctx.restore();
  }

  /* ---------- Dấu chìm Mộc Nhiên: logo và tên, trắng mờ ở một góc, có trong cả bản xem trước lẫn video xuất ---------- */
  const LEAF = [new Path2D('M20 8c5.5 3.4 8 7.6 8 12.2C28 25.6 24.4 30 20 32c-4.400-2-8-6.400-8-11.800C12 15.600 14.500 11.400 20 8Z'), new Path2D('M20 13v19M20 19l-3.600-2.600M20 24l4-2.800')];
  function markBox(ctx, W, H, where) {
    const u = Math.min(W, H) * .062; // chiều cao dấu chìm
    const name = `700 ${u * .56}px "Playfair Display", Georgia, serif`;
    const site = `800 ${u * .27}px "Be Vietnam Pro", system-ui, sans-serif`;
    ctx.save();
    ctx.font = name; const a = ctx.measureText('Mộc Nhiên').width;
    ctx.font = site; const b = ctx.measureText('mocnhienads.com').width;
    ctx.restore();
    const w = u * 1.12 + Math.max(a, b);
    const m = Math.min(W, H) * .035;
    return { x: where[1] === 'l' ? m : W - m - w, y: where[0] === 't' ? m : H - m - u, w, h: u, name, site };
  }
  function drawMark(ctx, W, H, where) {
    const b = markBox(ctx, W, H, where);
    const cv = drawMark.cv ||= document.createElement('canvas');
    const pad = Math.ceil(b.h * .3);
    // Vẽ sẵn một lần rồi dùng lại cho mọi khung hình.
    const key = `${W}x${H} ${document.fonts.check(b.name, 'Mộc')} ${document.fonts.check(b.site, 'moc')}`;
    if (drawMark.key !== key) {
      drawMark.key = key;
      cv.width = Math.ceil(b.w) + pad * 2; cv.height = Math.ceil(b.h) + pad * 2;
      const c = cv.getContext('2d');
      const u = b.h;
      c.translate(pad, pad);
      c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = u * .14;
      c.fillStyle = c.strokeStyle = '#fff';
      c.textBaseline = 'alphabetic';
      c.font = b.name; c.fillText('Mộc Nhiên', u * 1.12, u * .53);
      c.font = b.site; c.fillText('mocnhienads.com', u * 1.12, u * .92);
      c.scale(u / 40, u / 40);
      c.lineWidth = 2.2; c.lineCap = 'round';
      c.beginPath(); c.arc(20, 20, 18.500, 0, 7); c.stroke();
      for (const p of LEAF) c.stroke(p);
    }
    ctx.save();
    ctx.globalAlpha = .72;
    ctx.drawImage(cv, b.x - pad, b.y - pad);
    ctx.restore();
  }

  /* ---------- Ghép khung hình ---------- */
  function createCompositor(media) {
    const color = createColor();
    const mix = Trans.createMixer();
    const mk = () => { const c = document.createElement('canvas'); return { c, x: c.getContext('2d') }; };
    const small = mk();
    const mid = mk();
    const la = mk();
    const lb = mk();
    const size = (o, w, h) => { if (o.c.width !== w || o.c.height !== h) { o.c.width = w; o.c.height = h; } };

    // Vẽ ảnh vào khung W×H: zoom theo kiểu vừa khung (cover=false) hoặc lấp đầy, có xoay 90° và lật.
    function place(ctx, img, iw, ih, W, H, c, cover, extra) {
      const turned = c.rot % 180 !== 0;
      const w = turned ? ih : iw;
      const h = turned ? iw : ih;
      const k = (cover ? Math.max(W / w, H / h) : Math.min(W / w, H / h)) * extra;
      ctx.save();
      ctx.translate(W / 2 + (cover ? 0 : c.x * W), H / 2 + (cover ? 0 : c.y * H));
      ctx.rotate(c.rot * Math.PI / 180);
      const fx = c.flipX ? -1 : 1;
      const fy = c.flipY ? -1 : 1;
      ctx.scale(k * fx, k * fy);
      ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
      ctx.restore();
    }

    function drawClip(ctx, W, H, proj, c, src) {
      ctx.fillStyle = proj.bg.type === 'color' ? proj.bg.color : '#000';
      ctx.fillRect(0, 0, W, H);
      if (!src || !src.w || !src.h) return;
      let img = src.img;
      let iw = src.w;
      let ih = src.h;
      const p = color && colorParams(c);
      if (p) {
        const k = Math.min(1, Math.max(W, H) * 1.25 / Math.max(iw, ih));
        const out = color(img, Math.max(2, Math.round(iw * k)), Math.max(2, Math.round(ih * k)), p);
        if (out) { img = out; iw = out.width; ih = out.height; }
      }
      const turned = c.rot % 180 !== 0;
      const same = Math.abs((turned ? ih / iw : iw / ih) - W / H) < .01;
      if (proj.bg.type === 'blur' && !(same && c.scale >= 1 && !c.x && !c.y)) {
        // Làm mờ bằng cách thu nhỏ rồi phóng to: chạy được trên mọi trình duyệt, kể cả Safari.
        const sw = Math.max(8, Math.round(24 * Math.min(1, W / H)));
        const sh = Math.max(8, Math.round(sw * H / W));
        size(mid, sw * 4, sh * 4);
        place(mid.x, img, iw, ih, sw * 4, sh * 4, c, true, 1.1);
        size(small, sw, sh);
        small.x.drawImage(mid.c, 0, 0, sw, sh);
        mid.x.imageSmoothingQuality = 'high';
        mid.x.drawImage(small.c, 0, 0, sw * 4, sh * 4);
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(mid.c, 0, 0, W, H);
        ctx.fillStyle = 'rgba(0,0,0,.22)';
        ctx.fillRect(0, 0, W, H);
      }
      place(ctx, img, iw, ih, W, H, c, false, c.scale);
    }

    /** getSrc(it) trả về {img, w, h} là hình của đoạn đó tại thời điểm t. */
    function drawFrame(ctx, W, H, proj, lay, t, getSrc) {
      const vis = visibleAt(lay, t);
      ctx.globalAlpha = 1;
      if (!vis.length) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
      if (vis.length === 1) drawClip(ctx, W, H, proj, posed(vis[0].clip, 'clip', srcTime(vis[0], t)), getSrc(vis[0]));
      if (vis.length === 2) {
        const [a, b] = vis;
        const p = clamp((t - b.start) / a.over, 0, 1);
        size(la, W, H); size(lb, W, H);
        drawClip(la.x, W, H, proj, posed(a.clip, 'clip', srcTime(a, t)), getSrc(a));
        drawClip(lb.x, W, H, proj, posed(b.clip, 'clip', srcTime(b, t)), getSrc(b));
        mix(ctx, W, H, la.c, lb.c, a.clip.trans.type, p);
        ctx.globalAlpha = 1;
      }
      for (const l of proj.layers) if (t >= l.start && t < l.end) drawLayer(ctx, W, H, posed(l, 'layer', t), t, media);
      if (proj.mark) drawMark(ctx, W, H, proj.mark);
    }
    return { drawFrame };
  }

  return { FONTS, FILTERS, RATIOS, POSE, EASES, pose, posed, lookOf, drawLayer, markBox, clamp, frameSize, clipDur, layout, visibleAt, srcTime, createCompositor, layerBox, loadFonts, fontCss, colorParams, createColor };
})();
