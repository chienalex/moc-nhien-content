/* Mộc Nhiên Video — giao diện: nhập file, dòng thời gian, xem trước, công cụ, lưu nháp. */
(() => {
  const $ = (id) => document.getElementById(id);
  const { clamp, clipDur } = Render;
  const uid = () => Math.random().toString(36).slice(2, 10);

  const I = {
    mark: 'M12 4c4 2.500 5.500 5.200 5.500 8.300 0 3.700-2.500 6.500-5.500 7.700-3-1.200-5.500-4-5.500-7.700C6.500 9.200 8 6.500 12 4zM12 8.500V20', reset: 'M4 5v5h5M4 10a8 8 0 1 1 0 5', pick: 'M13 7l4 4M15 9l-8.500 8.500L4 20l2.500-2.500M6.500 17.500L15 9M14 6l2.500-2.500a1.800 1.800 0 0 1 4 4L18 10z', keys: 'M3 6h18v12H3zM7 10h.01M10.5 10h.01M14 10h.01M17 10h.01M8 14h8', close: 'M6 6l12 12M18 6L6 18', more: 'M12 5.5v.01M12 12v.01M12 18.5v.01', ban: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M5.7 5.7l12.6 12.6', keyadd: 'M12 3.5l8.5 8.5-8.5 8.5L3.5 12zM12 9v6M9 12h6', keydel: 'M12 3.5l8.5 8.5-8.5 8.5L3.5 12zM9 12h6', curve: 'M4 4v16h16M7 16.5c7 0 5-10 12-10', shrink: 'M9 4v3a2 2 0 0 1-2 2H4M20 9h-3a2 2 0 0 1-2-2V4M15 20v-3a2 2 0 0 1 2-2h3M4 15h3a2 2 0 0 1 2 2v3', swap: 'M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7', full: 'M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3', mute: 'M4 9v6h4l5 4V5L8 9zM17 9.5l4 5M21 9.5l-4 5', smile: 'M12 12m-9 0a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01',
    plus: 'M12 5v14M5 12h14', undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11', redo: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
    file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M12 12v6M9 15h6', play: 'M8 5.5v13l11-6.5z', pause: 'M8 5v14h2V5zM14 5v14h2V5z',
    check: 'M4 12.5l5 5L20 6.5', minus: 'M5 12h14', back: 'M15 5l-7 7 7 7', ratio: 'M4 8V4h4M20 16v4h-4M8 8h8v8H8z', music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
    text: 'M5 7V5h14v2M12 5v14M9 19h6', tag: 'M4 4h8l8 8-8 8-8-8zM8 8h.01', image: 'M4 4h16v16H4zM9 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2M20 15l-5-5L5 20', film: 'M4 5h16v14H4zM8 5v14M16 5v14M4 12h16',
    split: 'M12 3v18M8 7H4v10h4M16 7h4v10h-4', speed: 'M4 17a8 8 0 1 1 16 0M12 17l4-6', volume: 'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6', filter: 'M12 8m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0M8 15m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0M16 15m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
    adjust: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', zoom: 'M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6', rotate: 'M20 5v5h-5M20 10a8 8 0 1 0 0 5', flip: 'M12 3v18M9 7l-6 10h6zM15 7l6 10h-6z', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
    left: 'M19 12H5M11 6l-6 6 6 6', right: 'M5 12h14M13 6l6 6-6 6', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', trans: 'M4 5l7 7-7 7zM20 5l-7 7 7 7z', clock: 'M12 12m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 8v4l3 2',
    font: 'M4 19L10 5l6 14M6 15h8M18 11v8', color: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z', anim: 'M5 12h8M9 8l4 4-4 4M17 5v14M21 8v8', align: 'M12 3v18M6 7h12v4H6zM8 14h8v4H8z', fade: 'M3 18L9 7h6l6 11', opacity: 'M12 12m-8 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 4v16M12 8h7M12 12h8M12 16h7', layer: 'M12 4l8 4-8 4-8-4zM4 13l8 4 8-4',
  };
  const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n]}"/></svg>`;
  for (const [id, n] of Object.entries({ btnUndo: 'undo', btnRedo: 'redo', btnPlay: 'play', btnZoomIn: 'plus', btnZoomOut: 'minus', btnAdd: 'plus', btnFull: 'full', btnEase: 'curve', fsBack: 'back', fsPlay: 'play', fsExit: 'shrink', orderBack: 'back', btnDone: 'check', tyOk: 'check', tyCancel: 'close', tyClear: 'close', gBack: 'back' })) $(id).innerHTML = svg(n);

  document.querySelector('#btnHome .ic').innerHTML = svg('back');

  const el = (tag, cls, props) => { const e = document.createElement(tag); if (cls) e.className = cls; return Object.assign(e, props); };
  const fmt = (t) => { const x = Math.floor(t * 10 + 1e-6); return `${Math.floor(x / 600)}:${String(Math.floor(x / 10) % 60).padStart(2, '0')},${x % 10}`; };

  const dec = (v, n) => (n == null ? String(v) : v.toFixed(n)).replace('.', ',');

  /* ---------- Trạng thái ---------- */
  const media = new Map();
  const blank = () => ({ v: 1, ratio: '9:16', mark: 'br', bg: { type: 'blur', color: '#000000' }, clips: [], layers: [], audio: [] });
  let P = blank();
  let doc = null; // bản nháp đang mở: {id, name, t, exported, s, dur, files, cover}
  let lay = Render.layout(P);
  let T = 0;
  let playing = false;
  let sel = null; // {type: 'clip' | 'layer' | 'audio', id}
  let pps = 60;
  let hist = [JSON.stringify(P)];
  let hi = 0;
  let panel = null; // {title, build}
  let dirty = true;

  const find = (s) => s && { clip: P.clips, layer: P.layers, audio: P.audio }[s.type].find((x) => x.id === s.id);
  const selClip = () => (sel?.type === 'clip' ? find(sel) : null);

  let toastTimer;
  function toast(msg, ms = 3200) {
    $('toast').textContent = msg;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, ms);
  }
  const busy = (msg) => { $('busy').hidden = !msg; if (msg) $('busyText').textContent = msg; };

  /** Gọi sau khi sửa dữ liệu (chưa ghi vào lịch sử, dùng khi đang kéo). */
  function changed() {
    lay = Render.layout(P);
    T = clamp(T, 0, lay.total);
    dirty = true;
  }
  /* ---------- Mốc chuyển động ----------
     Khi đối tượng đang chọn có mốc, x/y/scale… của nó luôn bằng giá trị tại vạch giữa. Nhờ vậy mọi công cụ
     (chụm, kéo, thanh trượt, căn chỉnh) cứ sửa như thường; chỗ nào bị sửa thì savePose ghi vào mốc tại vạch giữa. */
  let live = null; // {o, kind, t, p}
  const keyTime = (o, kind) => (kind === 'clip' ? Render.srcTime(lay.items[P.clips.indexOf(o)], T) : T);
  const keySlack = (o, kind) => clamp(5 / pps, .04, .15) * (kind === 'clip' ? o.speed : 1);
  function nearKey(o, kind, t) {
    let best = null;
    for (const k of o.keys || []) if (Math.abs(k.t - t) <= keySlack(o, kind) && (!best || Math.abs(k.t - t) < Math.abs(best.t - t))) best = k;
    return best;
  }
  const take = (o, kind) => Object.fromEntries(Render.POSE[kind].map((n) => [n, o[n]]));
  function putKey(o, kind, t) {
    const k = nearKey(o, kind, t);
    if (k) return Object.assign(k, take(o, kind));
    o.keys ||= [];
    const before = o.keys.filter((x) => x.t < t).pop() || o.keys[0];
    o.keys.push({ t, ease: before?.ease || 'linear', ...take(o, kind) });
    return o.keys.sort((a, b) => a.t - b.t);
  }
  function savePose() {
    const o = find(sel);
    if (!live || live.o !== o || !o.keys?.length || Render.POSE[live.kind].every((n) => o[n] === live.p[n])) return;
    putKey(o, live.kind, live.t);
    live.p = take(o, live.kind);
  }
  function syncPose() {
    savePose();
    const o = find(sel);
    live = null;
    if (!o?.keys?.length || (sel.type === 'clip' && !lay.items[P.clips.indexOf(o)])) return;
    const kind = sel.type;
    const t = keyTime(o, kind);
    Object.assign(o, Render.pose(o, kind, t));
    live = { o, kind, t, p: take(o, kind) };
  }
  /** Ghi một bước hoàn tác. */
  function commit() {
    savePose();
    changed();
    for (const [kind, list] of [['clip', P.clips], ['layer', P.layers]]) for (const o of list) if (o.keys?.length) Object.assign(o, Render.pose(o, kind, o.keys[0].t));
    live = null;
    const s = JSON.stringify(P);
    syncPose();
    if (s !== hist[hi]) {
      hist = hist.slice(Math.max(0, hi - 60), hi + 1);
      // Bước đầu tiên là lúc đã có video, để hoàn tác không làm dự án trống trơn.
      if (hist.length === 1 && !JSON.parse(hist[0]).clips.length) hist = [];
      hist.push(s);
      hi = hist.length - 1;
      Draft.save(s);
    }
    refresh();
  }
  function travel(d) {
    if (!hist[hi + d]) return;
    pause();
    hi += d;
    P = JSON.parse(hist[hi]);
    Draft.save(hist[hi]);
    if (sel && !find(sel)) sel = null;
    closePanel();
    changed();
    Render.loadFonts(P).then(() => { dirty = true; });
    refresh();
  }

  /* ---------- Lưu nháp trong máy (IndexedDB) ---------- */
  const Draft = {
    db: null,
    open() {
      this.db ||= new Promise((ok, fail) => {
        const r = indexedDB.open('moc-nhien-video', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('media'); r.result.createObjectStore('kv'); };
        r.onsuccess = () => ok(r.result);
        r.onerror = () => fail(r.error);
      });
      return this.db;
    },
    async tx(store, mode, fn) {
      const db = await this.open();
      return new Promise((ok, fail) => {
        const t = db.transaction(store, mode);
        const q = fn(t.objectStore(store));
        t.oncomplete = () => ok(q?.result);
        t.onerror = t.onabort = () => fail(t.error);
      });
    },
    all() { return this.tx('kv', 'readonly', (o) => o.getAll(IDBKeyRange.bound('p:', 'p:\uffff'))); },
    /** Lưu nội dung dự án đang mở. Mỗi dự án là một bản nháp riêng, giữ tới khi người dùng xóa. */
    save(s) {
      if (!P.clips.length) return;
      doc ||= { id: uid(), name: '', exported: 0 };
      doc.s = s;
      doc.t = Date.now();
      this.put();
    },
    put() {
      if (!doc?.s) return;
      const files = {};
      for (const x of [...P.clips, ...P.layers, ...P.audio]) if (x.media) files[x.media] = media.get(x.media)?.blob.size || 0;
      Object.assign(doc, { files, dur: Render.layout(P).total, cover: media.get(P.clips[0]?.media)?.cover || doc.cover });
      const rec = { ...doc };
      this.track(this.tx('kv', 'readwrite', (o) => { o.put(rec.id, 'cur'); return o.put(rec, `p:${rec.id}`); })
        .catch(() => toast('Không lưu được bản nháp: bộ nhớ máy gần đầy.', 5000)));
    },
    pending: new Set(),
    track(job) { this.pending.add(job); job.finally(() => this.pending.delete(job)); return job; },
    putMedia(m) {
      return this.track(this.tx('media', 'readwrite', (o) => o.put({ blob: m.blob, kind: m.kind, name: m.name }, m.id))
        .catch(() => { toast(`Bộ nhớ máy gần đầy: ${m.name} chưa được lưu vào bản nháp.`, 6000); }));
    },
    /** Đọc một bản nháp. Trả về {rec, p, lost}; lost là số file không còn trong máy. */
    async read(id) {
      const rec = await this.tx('kv', 'readonly', (o) => o.get(`p:${id}`));
      if (!rec) return null;
      const p = JSON.parse(rec.s);
      const lost = new Set();
      const got = [];
      for (const k of new Set([...p.clips, ...p.layers, ...p.audio].map((x) => x.media).filter(Boolean))) {
        const r = await this.tx('media', 'readonly', (o) => o.get(k));
        if (r) got.push(await probe(r.blob, r.kind, r.name, k)); else lost.add(k);
      }
      for (const m of got) media.set(m.id, m);
      for (const key of ['clips', 'layers', 'audio']) p[key] = p[key].filter((x) => !lost.has(x.media));
      return { rec, p, lost: lost.size };
    },
    /** Bỏ các file không còn bản nháp nào dùng, trừ file của dự án đang mở. */
    async sweep() {
      const db = await this.open();
      await new Promise((ok, fail) => {
        const t = db.transaction(['kv', 'media'], 'readwrite');
        t.oncomplete = ok;
        t.onerror = t.onabort = () => fail(t.error);
        const store = t.objectStore('media');
        t.objectStore('kv').getAll(IDBKeyRange.bound('p:', 'p:\uffff')).onsuccess = (e) => {
          const used = new Set(e.target.result.flatMap((r) => { const p = JSON.parse(r.s); return [...p.clips, ...p.layers, ...p.audio].map((x) => x.media); }));
          store.getAllKeys().onsuccess = (k) => { for (const id of k.target.result) if (!used.has(id) && !media.has(id)) store.delete(id); };
        };
      });
    },
    /** Bản 1.5 trở về trước chỉ có một dự án, nằm ở khóa "project". */
    async migrate() {
      const s = await this.tx('kv', 'readonly', (o) => o.get('project'));
      if (!s) return;
      const p = JSON.parse(s);
      const id = uid();
      await this.tx('kv', 'readwrite', (o) => {
        if (p.clips.length) { o.put({ id, name: '', exported: 0, s, t: Date.now(), dur: Render.layout(p).total, files: {} }, `p:${id}`); o.put(id, 'cur'); }
        o.delete('project');
      });
    },
  };

  /* ---------- Nhập file ---------- */
  function mediaMeta(tag, url) {
    return new Promise((ok, fail) => {
      const v = document.createElement(tag);
      const timer = setTimeout(() => fail(new Error('timeout')), 20000);
      const done = () => { clearTimeout(timer); ok({ dur: v.duration, w: v.videoWidth || 0, h: v.videoHeight || 0 }); };
      v.preload = 'metadata'; v.muted = true; v.playsInline = true;
      v.onloadedmetadata = () => {
        if (Number.isFinite(v.duration)) return done();
        // Video quay bằng trình duyệt không ghi thời lượng: tua tới cuối để đo.
        v.ondurationchange = () => { if (Number.isFinite(v.duration)) done(); };
        v.currentTime = 1e7;
      };
      v.onerror = () => { clearTimeout(timer); fail(new Error('unreadable')); };
      v.src = url;
      v.load();
    });
  }

  function kindOf(f) {
    const t = f.type.split('/')[0];
    if (['video', 'image', 'audio'].includes(t)) return t;
    const ext = f.name.split('.').pop().toLowerCase();
    if (['mp4', 'mov', 'm4v', 'webm', 'mkv', '3gp'].includes(ext)) return 'video';
    if (['mp3', 'm4a', 'wav', 'aac', 'ogg', 'flac'].includes(ext)) return 'audio';
    return 'image';
  }

  async function probe(blob, kind, name, id = uid()) {
    const url = URL.createObjectURL(blob);
    const m = { id, kind, name, blob, url, thumbs: [], step: 1 };
    try {
      if (kind === 'image') {
        const img = new Image();
        img.src = url;
        await img.decode();
        const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = el('canvas', '', { width: Math.max(1, Math.round(img.naturalWidth * k)), height: Math.max(1, Math.round(img.naturalHeight * k)) });
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        Object.assign(m, { img: cv, w: cv.width, h: cv.height, dur: Infinity });
        m.thumbs = [thumbOf(cv, cv.width, cv.height)];
        m.cover = coverOf(cv, cv.width, cv.height);
      } else {
        const r = await mediaMeta(kind === 'audio' ? 'audio' : 'video', url);
        if (kind === 'video' && !r.w) throw new Error('no-video');
        Object.assign(m, r);
      }
    } catch (e) { URL.revokeObjectURL(url); throw e; }
    if (kind === 'video') thumbQueue = thumbQueue.then(() => makeThumbs(m)).catch(() => {});
    return m;
  }

  const TH = 54;
  function thumbOf(src, w, h) {
    const cv = el('canvas', '', { height: TH * 2, width: Math.max(8, Math.min(TH * 4, Math.round(TH * 2 * w / h))) });
    cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
    return { url: cv.toDataURL('image/jpeg', .7), w: cv.width / 2 };
  }
  function coverOf(src, w, h) {
    const k = Math.min(1, 400 / Math.min(w, h));
    const cv = el('canvas', '', { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) });
    cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', .75);
  }
  let thumbQueue = Promise.resolve();
  async function makeThumbs(m) {
    const v = el('video', '', { muted: true, playsInline: true, preload: 'auto', src: m.url });
    v.load();
    const wait = (ev) => new Promise((ok, fail) => { const t = setTimeout(fail, 8000); v.addEventListener(ev, () => { clearTimeout(t); ok(); }, { once: true }); });
    if (v.readyState < 2) await wait('loadeddata');
    const n = clamp(Math.ceil(m.dur), 1, 40);
    m.step = m.dur / n;
    for (let i = 0; i < n; i++) {
      const p = wait('seeked');
      v.currentTime = Math.min(m.dur - .05, (i + .5) * m.step);
      await p;
      m.thumbs[i] = thumbOf(v, m.w, m.h);
      if (!i) { m.cover = coverOf(v, m.w, m.h); if (media.get(P.clips[0]?.media) === m) Draft.put(); }
      if (i % 6 === 0 || i === n - 1) drawTimeline();
    }
    v.removeAttribute('src');
    v.load();
  }

  async function addMedia(files) {
    pause();
    const list = [...files];
    if (!list.length) return;
    busy('Đang mở…');
    const bad = [];
    const first = !P.clips.length;
    // Chèn sau đoạn đang đứng để tiện thêm vào giữa.
    let at = P.clips.length;
    if (!first) { const it = Render.visibleAt(lay, T)[0]; at = it.i + (T > it.start + it.dur / 2 ? 1 : 0); }
    const added = [];
    for (const f of list) {
      const kind = kindOf(f);
      if (kind === 'audio') { bad.push(`${f.name} là file nhạc, hãy dùng nút Nhạc`); continue; }
      try {
        const m = await probe(f, kind, f.name);
        media.set(m.id, m);
        Draft.putMedia(m);
        added.push({ id: uid(), media: m.id, in: 0, out: kind === 'image' ? 3 : m.dur, speed: 1, vol: 1, scale: 1, x: 0, y: 0, rot: 0, flipX: false, flipY: false, filter: 'goc', amount: 1, adj: {}, trans: { type: 'none', dur: .5 } });
      } catch (e) { bad.push(`Máy không đọc được ${f.name}`); }
    }
    busy(null);
    if (bad.length) toast(bad.join('. '), 5000);
    else if (added.length) toast(`Đã nhận diện ${Media.summary(added.map((c) => media.get(c.media)))}`, 4000);
    if (!added.length) return;
    if (first) {
      P.ratio = Media.bestRatio(added.map((c) => media.get(c.media)));
    }
    P.clips.splice(at, 0, ...added);
    sel = null;
    lay = Render.layout(P);
    T = first ? 0 : lay.items[at].start + (lay.items[at - 1]?.over || 0) + .001;
    commit();
  }

  async function addAudio(f) {
    if (!f) return;
    pause();
    busy('Đang mở nhạc…');
    try {
      const m = await probe(f, 'audio', f.name);
      if (!(m.dur > 0)) throw new Error('empty');
      media.set(m.id, m);
      Draft.putMedia(m);
      const start = T > lay.total - .3 ? 0 : T;
      const a = { id: uid(), media: m.id, in: 0, out: Math.min(m.dur, Math.max(.5, lay.total - start)), start, vol: .8, fadeIn: 0, fadeOut: Math.min(1, m.dur / 4) };
      P.audio.push(a);
      sel = { type: 'audio', id: a.id };
      commit();
    } catch (e) { toast('Máy không đọc được file nhạc này. Hãy thử file MP3 hoặc M4A.'); }
    busy(null);
  }

  const span = () => { const s = Math.min(T, Math.max(0, lay.total - 1)); return { start: s, end: Math.min(lay.total, s + 3) }; };
  function newLayer(props) {
    const l = { id: uid(), ...span(), x: .5, y: .5, rot: 0, opacity: 1, anim: 'none', ...props };
    if (l.type === 'text') l.nw = true;
    P.layers.push(l);
    return l;
  }
  function addLayer(props) {
    const l = newLayer(props);
    sel = { type: 'layer', id: l.id };
    closePanel();
    commit();
    if (l.type === 'text') Render.loadFonts(P).then(() => { dirty = true; });
  }
  async function addLogo(f) {
    if (!f) return;
    const c = doc;
    try {
      const m = await probe(f, 'image', f.name);
      if (doc !== c) return URL.revokeObjectURL(m.url);
      media.set(m.id, m);
      Draft.putMedia(m);
      addLayer({ type: 'image', media: m.id, size: .3, x: .8, y: .1, start: 0, end: lay.total });
    } catch (e) { toast('Máy không đọc được ảnh này.'); }
  }

  /* ---------- Phát thử ---------- */
  const view = $('view');
  const vctx = view.getContext('2d', { alpha: false });
  const comp = Render.createCompositor(media);
  let ac = null;

  // Hai thẻ <video> thay nhau: một thẻ phát đoạn hiện tại, thẻ kia nạp sẵn đoạn sau.
  const mkSlot = () => {
    const v = el('video', '', { playsInline: true, preload: 'auto' });
    const s = { v, gain: null, clip: null, media: null, src: { img: v, w: 0, h: 0 } };
    v.addEventListener('seeked', () => { dirty = true; });
    v.addEventListener('loadeddata', () => { dirty = true; });
    return s;
  };
  const slots = [mkSlot(), mkSlot()];
  const tunes = new Map(); // id lớp nhạc → {a, gain}

  const wire = (o, node) => { o.gain = ac.createGain(); ac.createMediaElementSource(node).connect(o.gain).connect(ac.destination); };
  const setGain = (o, node, g) => { if (o.gain) o.gain.gain.value = g; else node.volume = clamp(g, 0, 1); };
  function startAudio() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      for (const s of slots) wire(s, s.v);
      for (const t of tunes.values()) wire(t, t.a);
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }

  function slotFor(it, keep) {
    const c = it.clip;
    let s = slots.find((x) => x.clip === c.id);
    if (!s) {
      const free = slots.filter((x) => !keep.includes(x.clip));
      s = free.find((x) => x.media === c.media) || free[0] || slots[0];
      s.v.pause();
      s.clip = c.id;
      const m = media.get(c.media);
      if (s.media !== m.id) { s.media = m.id; s.v.src = m.url; s.v.load(); }
      s.v.currentTime = c.in;
    }
    if (s.v.playbackRate !== c.speed) s.v.playbackRate = c.speed;
    return s;
  }
  const isVideo = (it) => media.get(it.clip.media).kind === 'video';

  function syncTunes() {
    for (const [id, t] of tunes) if (!P.audio.some((a) => a.id === id)) { t.a.pause(); t.a.removeAttribute('src'); tunes.delete(id); }
    for (const a of P.audio) {
      let t = tunes.get(a.id);
      if (!t) {
        t = { a: el('audio', '', { preload: 'auto', src: media.get(a.media).url }), gain: null };
        if (ac) wire(t, t.a);
        tunes.set(a.id, t);
      }
      const x = T - a.start;
      const on = playing && !stalled && x >= 0 && x < a.out - a.in;
      if (on) {
        const want = a.in + x;
        if (t.a.paused) { t.a.currentTime = want; t.a.play().catch(() => {}); } else if (Math.abs(t.a.currentTime - want) > .3 && !t.a.seeking) t.a.currentTime = want;
        setGain(t, t.a, Exporter.musicGain(a)(x));
      } else if (!t.a.paused) t.a.pause();
    }
  }

  let cur = 0; // chỉ số đoạn đang làm mốc thời gian khi phát
  let stalled = false;
  let last = 0;

  function play() {
    if (!P.clips.length || playing) return;
    closeOrder();
    startAudio();
    if (T >= lay.total - .05) T = 0;
    const vis = Render.visibleAt(lay, T);
    cur = vis[0].i;
    // Safari chỉ cho phát tiếng nếu play() được gọi ngay trong lúc chạm.
    const keep = vis.concat(lay.items[cur + 1] || []).filter(isVideo);
    for (const it of keep.slice(0, 2)) {
      const s = slotFor(it, keep.map((x) => x.clip.id));
      if (vis.includes(it)) s.v.currentTime = Render.srcTime(it, T);
      s.v.play().then(() => { if (!playing || !Render.visibleAt(lay, T).includes(lay.items.find((x) => x.clip.id === s.clip))) s.v.pause(); }).catch(() => {});
    }
    playing = true;
    last = performance.now();
    $('btnPlay').innerHTML = $('fsPlay').innerHTML = svg('pause');
    $('fsPlay').setAttribute('aria-label', 'Dừng');
    if (isFull()) fsShow();
    $('btnPlay').setAttribute('aria-label', 'Tạm dừng');
  }
  let stopAt = null; // đang phát thử một chỗ nối: dừng tại đây
  function pause() {
    stopAt = null;
    if (!playing) return;
    playing = false;
    for (const s of slots) s.v.pause();
    for (const t of tunes.values()) t.a.pause();
    $('btnPlay').innerHTML = $('fsPlay').innerHTML = svg('play');
    $('fsPlay').setAttribute('aria-label', 'Phát');
    if (isFull()) fsShow();
    $('btnPlay').setAttribute('aria-label', 'Phát');
    dirty = true;
    drawTools();
  }

  function advance(now) {
    const dt = Math.min(.1, (now - last) / 1000);
    last = now;
    let it = lay.items[cur];
    stalled = false;
    if (isVideo(it)) {
      const keep = [it, lay.items[cur + 1]].filter((x) => x && isVideo(x)).map((x) => x.clip.id);
      const s = slotFor(it, keep);
      if (s.v.ended || s.v.currentTime >= it.clip.out - .015) T = it.end;
      else if (s.v.readyState < 2 || s.v.seeking) stalled = true;
      else {
        if (s.v.paused) s.v.play().catch(() => {});
        // Đi theo đồng hồ của video, làm mượt giữa hai khung hình.
        const vt = it.start + (s.v.currentTime - it.clip.in) / it.clip.speed;
        const guess = T + dt;
        T = Math.abs(vt - guess) > .12 ? Math.max(T, vt) : guess;
      }
    } else T += dt;

    if (stopAt != null && T >= stopAt) { pause(); return; }
    const next = lay.items[cur + 1];
    const crossing = next && it.over && T >= next.start;
    if (T >= it.end - 1e-4) {
      if (!next) { T = lay.total; pause(); return; }
      cur++;
      const old = slots.find((x) => x.clip === it.clip.id);
      if (old) old.v.pause();
      it = next;
    }
    // Âm lượng, và nạp sẵn / chạy đoạn kế tiếp.
    for (const x of [lay.items[cur], lay.items[cur + 1]]) {
      if (!x || !isVideo(x)) continue;
      const s = slotFor(x, [lay.items[cur], lay.items[cur + 1]].filter(Boolean).map((y) => y.clip.id));
      const on = x.i === cur || crossing;
      setGain(s, s.v, on ? Exporter.clipGain(lay, x.i)(Math.max(0, T - x.start)) : 0);
      if (on && s.v.paused && !s.v.ended && !s.v.seeking && s.v.readyState >= 2) s.v.play().catch(() => {});
    }
  }

  /** Khi dừng: đưa video tới đúng khung hình tại T. */
  function settle() {
    const vis = Render.visibleAt(lay, T).filter(isVideo);
    const ids = vis.map((x) => x.clip.id);
    for (const it of vis) {
      const s = slotFor(it, ids);
      const want = Render.srcTime(it, T);
      if (!s.v.seeking && s.v.readyState >= 1 && Math.abs(s.v.currentTime - want) > .012) s.v.currentTime = want;
    }
  }

  function srcOf(it) {
    const m = media.get(it.clip.media);
    if (m.kind === 'image') return m;
    const s = slots.find((x) => x.clip === it.clip.id);
    if (!s || s.v.readyState < 2) return null;
    s.src.w = s.v.videoWidth;
    s.src.h = s.v.videoHeight;
    return s.src;
  }

  function resizeView() {
    const st = $('stage');
    const f = Render.frameSize(P.ratio, 720);
    const pad = isFull() ? 0 : 16;
    const k = Math[isFull() && fill ? 'max' : 'min']((st.clientWidth - pad) / f.w, (st.clientHeight - pad) / f.h);
    if (!(k > 0)) return;
    const q = Math.min(1, k * Math.min(2, devicePixelRatio || 1));
    const w = Math.round(f.w * q);
    const h = Math.round(f.h * q);
    if (view.width !== w || view.height !== h) {
      // Đổi cỡ canvas sẽ xóa hình: chép lại khung cũ để không chớp đen trong lúc video tua.
      const old = el('canvas', '', { width: view.width, height: view.height });
      old.getContext('2d').drawImage(view, 0, 0);
      view.width = w; view.height = h;
      vctx.drawImage(old, 0, 0, w, h);
    }
    view.style.width = `${f.w * k}px`;
    view.style.height = `${f.h * k}px`;
    dirty = true;
  }
  new ResizeObserver(resizeView).observe($('stage'));

  const pxRatio = () => view.width / (view.clientWidth || 1);
  /** Bốn góc và nút xoay của lớp đang chọn, theo điểm ảnh của canvas. */
  function handleOf(b, sx = 1, sy = 1) {
    const min = 18 * pxRatio(); // lớp nhỏ: các nút vẫn tách nhau ra
    const x = sx * Math.max(min, b.w / 2);
    const y = sy * Math.max(min, b.h / 2);
    const c = Math.cos(b.rot);
    const s = Math.sin(b.rot);
    return { x: b.cx + x * c - y * s, y: b.cy + x * s + y * c };
  }
  /** Nút × ở góc trên bên trái của lớp đang chọn, luôn nằm trong khung hình. */
  const inside = (h) => { const m = 15 * pxRatio(); return { x: clamp(h.x, m, view.width - m), y: clamp(h.y, m, view.height - m) }; };
  const closeOf = (b) => inside(handleOf(b, -1, -1));
  /** Nút bút chì (sửa chữ) ở góc trên bên phải. */
  const penOf = (b) => inside(handleOf(b, 1, -1));
  const ARROWS = new Path2D('M-5.5-5.5L5.5 5.5M-5.5-1v-4.500h4.500M5.500 1v4.500H1');
  const PEN = new Path2D('M-5.500 5.500l.8-3.600L3-5.600a1.500 1.500 0 0 1 2.600 2.600L-1.900 4.700z');
  function drawSelection() {
    const l = sel?.type === 'layer' && find(sel);
    if (!l || playing || T < l.start || T >= l.end) return;
    const b = Render.layerBox(vctx, view.width, view.height, l, media);
    const r = pxRatio();
    vctx.save();
    vctx.translate(b.cx, b.cy);
    vctx.rotate(b.rot);
    vctx.lineWidth = 1.5 * r;
    vctx.strokeStyle = '#fff';
    vctx.shadowColor = 'rgba(0,0,0,.6)';
    vctx.shadowBlur = 3 * r;
    vctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
    vctx.restore();
    const h = inside(handleOf(b));
    const knob = (c, turn, path) => {
      vctx.save();
      vctx.translate(c.x, c.y);
      vctx.fillStyle = '#fff';
      vctx.shadowColor = 'rgba(0,0,0,.45)';
      vctx.shadowBlur = 4 * r;
      vctx.beginPath(); vctx.arc(0, 0, 13 * r, 0, 7); vctx.fill();
      vctx.shadowColor = 'transparent';
      vctx.rotate(turn);
      vctx.scale(r, r);
      vctx.strokeStyle = '#1a120c';
      vctx.lineWidth = 2;
      vctx.lineCap = vctx.lineJoin = 'round';
      vctx.stroke(path);
      vctx.restore();
    };
    knob(h, b.rot, ARROWS);
    if (l.type === 'text' && !ty) knob(penOf(b), 0, PEN);
    vctx.lineWidth = 2 * r;
    const x = closeOf(b);
    const d = 4.5 * r;
    vctx.fillStyle = '#d13b2e';
    vctx.beginPath(); vctx.arc(x.x, x.y, 13 * r, 0, 7); vctx.fill();
    vctx.strokeStyle = '#fff';
    vctx.beginPath(); vctx.moveTo(x.x - d, x.y - d); vctx.lineTo(x.x + d, x.y + d); vctx.moveTo(x.x + d, x.y - d); vctx.lineTo(x.x - d, x.y + d); vctx.stroke();
  }

  /* ---------- Thước căn chỉnh: hiện khi kéo, phóng to, xoay ---------- */
  const EDGE = .05; // lề an toàn, tính theo cạnh ngắn của khung
  let ruler = null; // lớp đang được chỉnh
  const extent = (l) => {
    const b = Render.layerBox(vctx, view.width, view.height, l, media);
    const c = Math.abs(Math.cos(b.rot));
    const s = Math.abs(Math.sin(b.rot));
    return { x: b.cx, y: b.cy, hx: (b.w * c + b.h * s) / 2, hy: (b.w * s + b.h * c) / 2 };
  };
  const marginPx = () => EDGE * Math.min(view.width, view.height);
  /** Các vị trí bắt dính trên một trục: tâm, lề, và mép/tâm của những lớp khác đang hiện. */
  function targets(l, ax) {
    const size = ax === 'x' ? view.width : view.height;
    const m = marginPx();
    const out = [size / 2, m, size - m];
    for (const o of P.layers) {
      if (o === l || T < o.start || T >= o.end) continue;
      const e = extent(o);
      const h = ax === 'x' ? e.hx : e.hy;
      out.push(e[ax], e[ax] - h, e[ax] + h);
    }
    return out;
  }
  const near = () => 6 * pxRatio();
  /** Kéo: dời lớp để tâm hoặc mép trùng vị trí bắt dính gần nhất. */
  function snapMove(l) {
    const e = extent(l);
    for (const ax of ['x', 'y']) {
      const h = ax === 'x' ? e.hx : e.hy;
      let best = near();
      let d = 0;
      for (const t of targets(l, ax)) for (const p of [e[ax], e[ax] - h, e[ax] + h]) if (Math.abs(t - p) < best) { best = Math.abs(t - p); d = t - p; }
      if (d) l[ax] = clamp(l[ax] + d / (ax === 'x' ? view.width : view.height), 0, 1);
    }
  }
  /** Phóng to, thu nhỏ: chỉnh cỡ để mép trùng vị trí bắt dính (tâm giữ nguyên). */
  function snapSize(l) {
    const e = extent(l);
    let best = near();
    let k = 1;
    for (const ax of ['x', 'y']) {
      const h = ax === 'x' ? e.hx : e.hy;
      for (const t of targets(l, ax)) { const want = Math.abs(t - e[ax]); if (want > 4 && Math.abs(want - h) < best) { best = Math.abs(want - h); k = want / h; } }
    }
    l.size = clamp(l.size * k, .02, 2);
  }
  /** Xoay: tự về thẳng khi gần các góc 0°, 45°, 90°… */
  const tidy = (r) => { const q = Math.round(r / (Math.PI / 4)) * (Math.PI / 4); return Math.abs(r - q) < (Math.abs(q % (Math.PI / 2)) < .01 ? .1 : .05) ? q : r; };
  const degrees = (r) => { const d = Math.round(r * 180 / Math.PI) % 360; return d > 180 ? d - 360 : d <= -180 ? d + 360 : d; };

  function drawRuler() {
    if (!ruler || playing) return;
    const W = view.width;
    const H = view.height;
    const r = pxRatio();
    const m = marginPx();
    const line = (ax, t, on) => {
      vctx.beginPath();
      if (ax === 'x') { vctx.moveTo(t, 0); vctx.lineTo(t, H); } else { vctx.moveTo(0, t); vctx.lineTo(W, t); }
      vctx.setLineDash(on ? [] : [5 * r, 5 * r]);
      vctx.lineWidth = (on ? 3.5 : 2.5) * r;
      vctx.strokeStyle = 'rgba(0,0,0,.45)';
      vctx.stroke();
      vctx.lineWidth = (on ? 1.75 : 1) * r;
      vctx.strokeStyle = on ? '#3df2ff' : 'rgba(255,255,255,.65)';
      vctx.stroke();
    };
    vctx.save();
    const isLayer = P.layers.includes(ruler);
    const e = isLayer ? extent(ruler) : { x: W / 2 + ruler.x * W, y: H / 2 + ruler.y * H, hx: 0, hy: 0 };
    for (const ax of ['x', 'y']) {
      const size = ax === 'x' ? W : H;
      const h = ax === 'x' ? e.hx : e.hy;
      const fixed = isLayer ? [size / 2, m, size - m] : [size / 2];
      const all = isLayer ? targets(ruler, ax) : fixed;
      const lit = all.filter((t) => [e[ax], e[ax] - h, e[ax] + h].some((p) => Math.abs(p - t) < 1.2));
      for (const t of fixed) if (!lit.includes(t)) line(ax, t, false);
      for (const t of lit) line(ax, t, true);
    }
    vctx.setLineDash([]);
    if (isLayer) {
      const d = degrees(ruler.rot);
      const text = `Cỡ ${Math.round(ruler.size * 100)}%   ${d === 0 ? 'Thẳng 0°' : `Nghiêng ${d}°`}`;
      vctx.font = `600 ${13 * r}px system-ui, sans-serif`;
      vctx.textAlign = 'center';
      vctx.textBaseline = 'middle';
      const w = vctx.measureText(text).width + 20 * r;
      const x = clamp(e.x, w / 2 + 4 * r, W - w / 2 - 4 * r);
      const below = e.y + e.hy + 32 * r;
      const y = below < H - 16 * r ? below : Math.max(16 * r, e.y - e.hy - 32 * r);
      vctx.fillStyle = 'rgba(12,16,13,.85)';
      vctx.fillRect(x - w / 2, y - 13 * r, w, 26 * r);
      vctx.fillStyle = d % 90 === 0 ? '#3df2ff' : '#fff';
      vctx.fillText(text, x, y);
    }
    vctx.restore();
  }

  const tl = $('tl');
  let waitFrom = 0;
  let holdT = 0; // vừa xoay màn hình: bỏ qua sự kiện cuộn do trình duyệt tự sinh ra
  let gripping = false; // đang kéo tay nắm trên dòng thời gian
  function loop(now) {
    requestAnimationFrame(loop);
    if (!P.clips.length || $('dlgExport').open) return;
    if (playing) { advance(now); dirty = true; }
    if (!playing) settle();
    syncTunes();
    if (!dirty) return;
    $('time').textContent = fmt(T);
    $('total').textContent = fmt(lay.total);
    if (isFull()) {
      $('fsTime').textContent = `${fmt(T)} / ${fmt(lay.total)}`;
      $('fsBar').max = lay.total;
      $('fsBar').value = T;
    }
    // Video đang tua: giữ khung hình cũ thay vì chớp đen (tối đa 1,5 giây).
    if (Render.visibleAt(lay, Math.min(T, lay.total - .001)).every(srcOf)) waitFrom = 0;
    else { waitFrom ||= now; if (now - waitFrom < 1500) return; }
    dirty = false;
    syncPose();
    drawKeyUI();
    comp.drawFrame(vctx, view.width, view.height, ty ? { ...P, layers: P.layers.map((l) => (l.id === ty.id ? { ...l, anim: 'none' } : l)) } : P, lay, Math.min(T, lay.total - .001), srcOf);
    if (picking) drawPick(); else { drawSelection(); drawRuler(); }
    if (!gripping && Math.abs(tl.scrollLeft - T * pps) > 1) tl.scrollLeft = T * pps;
  }
  requestAnimationFrame(loop);

  tl.addEventListener('scroll', () => {
    if (playing || gripping || !P.clips.length || isFull() || performance.now() < holdT) return;
    const t = clamp(tl.scrollLeft / pps, 0, lay.total);
    if (Math.abs(t - T) * pps > 1) { T = t; dirty = true; }
  }, { passive: true });
  for (const ev of ['pointerdown', 'wheel']) tl.addEventListener(ev, pause, { passive: true });
  // Chạm vào chỗ trống trên dòng thời gian: bỏ chọn.
  tl.addEventListener('pointerdown', (e) => { if (e.isPrimary && !e.target.closest('.clip')) held = false; }, true);
  tl.addEventListener('click', (e) => { if (!held && sel && (e.target === tl || e.target === $('tlIn'))) select(null); });
  // Chuột: lăn dọc cũng chạy dòng thời gian.
  tl.addEventListener('wheel', (e) => { if (!e.deltaX && tl.scrollHeight <= tl.clientHeight) tl.scrollLeft += e.deltaY; }, { passive: true });

  // Chụm hai ngón trên dòng thời gian để co, giãn. Dòng thời gian được vẽ lại liên tục nên phải nghe
  // ngay trên phần tử đang bị chạm: phần tử đã gỡ khỏi trang vẫn nhận được sự kiện chạm.
  let pinch = null;
  const gap = (e) => Math.max(30, Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY));
  function pinchMove(e) {
    if (!pinch || e.touches.length < 2) return;
    if (e.cancelable) e.preventDefault();
    pps = clamp(pinch.pps * gap(e) / pinch.d, 6, 300);
    if (pinch.wait) return;
    pinch.wait = true;
    requestAnimationFrame(() => { if (!pinch) return; pinch.wait = false; drawTimeline(); tl.scrollLeft = T * pps; });
  }
  function pinchEnd(e) {
    if (!pinch || e.touches.length > 1) return;
    for (const t of pinch.on) { t.removeEventListener('touchmove', pinchMove); t.removeEventListener('touchend', pinchEnd); t.removeEventListener('touchcancel', pinchEnd); }
    pinch = null;
    drawTimeline();
    tl.scrollLeft = T * pps;
    gripping = false;
    dirty = true;
  }
  tl.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 2 || pinch) return;
    if (e.cancelable) e.preventDefault();
    clearTimeout(holdTimer);
    held = true; // nhấc tay sau khi chụm không tính là chạm chọn
    cancelDrag?.();
    gripping = true;
    pinch = { d: gap(e), pps, on: new Set([...e.touches].map((t) => t.target)) };
    for (const t of pinch.on) { t.addEventListener('touchmove', pinchMove, { passive: false }); t.addEventListener('touchend', pinchEnd); t.addEventListener('touchcancel', pinchEnd); }
  }, { passive: false });

  /* ---------- Ấn giữ một đoạn: thu các đoạn thành ô nhỏ để kéo đổi chỗ ---------- */
  let holdTimer = 0;
  let held = false;
  let cancelDrag = null;
  const TILE = 62;
  const ord = { open: false, ids: [], grab: null };

  function hold(e, id) {
    if (!e.isPrimary || e.button) return;
    held = false;
    clearTimeout(holdTimer);
    const { clientX: x, clientY: y, pointerId } = e;
    const stop = () => { clearTimeout(holdTimer); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', stop); window.removeEventListener('pointercancel', stop); };
    const mv = (ev) => { if (ev.pointerId === pointerId && Math.hypot(ev.clientX - x, ev.clientY - y) > 9) stop(); };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', stop); window.addEventListener('pointercancel', stop);
    holdTimer = setTimeout(() => { stop(); held = true; navigator.vibrate?.(15); openOrder(); grabTile(id, x, pointerId, true); }, 380);
  }
  // Đang giữ để đổi chỗ thì không cho trình duyệt cuộn.
  tl.addEventListener('touchmove', (e) => { if (ord.grab && e.cancelable) e.preventDefault(); }, { passive: false });
  $('dock').addEventListener('contextmenu', (e) => e.preventDefault());

  function openOrder() {
    pause();
    ord.open = true;
    $('order').hidden = false;
    drawOrder();
    const i = Math.max(0, P.clips.findIndex((c) => sel?.type === 'clip' && c.id === sel.id));
    $('orderRow').scrollLeft = i * TILE - $('orderRow').clientWidth / 2;
  }
  function closeOrder() { if (!ord.open) return; ord.open = false; ord.grab = null; $('order').hidden = true; }
  function drawOrder() {
    ord.ids = P.clips.map((c) => c.id);
    const box = $('orderIn');
    box.style.width = `${ord.ids.length * TILE}px`;
    box.replaceChildren(...lay.items.map((it) => {
      const m = media.get(it.clip.media);
      const th = m.thumbs[m.kind === 'image' ? 0 : clamp(Math.floor(it.clip.in / m.step), 0, Math.max(0, m.thumbs.length - 1))] || m.thumbs[0];
      const b = el('button', `tile${sel?.type === 'clip' && sel.id === it.clip.id ? ' on' : ''}`, { type: 'button' });
      b.dataset.id = it.clip.id;
      if (th) b.append(el('img', '', { src: th.url, alt: '', draggable: false }));
      b.append(el('b', ''), el('small', '', { textContent: `${dec(it.dur, 1)}s` }));
      b.onpointerdown = (e) => { if (e.isPrimary && !e.button) { e.preventDefault(); grabTile(it.clip.id, e.clientX, e.pointerId); } };
      b.onkeydown = (e) => { if (e.key === 'Enter') { closeOrder(); select('clip', it.clip.id); } };
      return b;
    }));
    placeTiles();
  }
  function placeTiles() {
    for (const b of $('orderIn').children) {
      const i = ord.ids.indexOf(b.dataset.id);
      b.querySelector('b').textContent = i + 1;
      b.setAttribute('aria-label', `Đoạn ${i + 1}`);
      if (ord.grab?.id !== b.dataset.id) b.style.left = `${i * TILE}px`;
    }
  }
  function grabTile(id, x0, pointerId, long) {
    const b = [...$('orderIn').children].find((t) => t.dataset.id === id);
    if (!b) return;
    const row = $('orderRow');
    let x = x0;
    let moved = false;
    ord.grab = { id };
    b.classList.add('drag');
    const local = () => x - $('orderIn').getBoundingClientRect().left;
    const follow = () => {
      const c = clamp(local(), TILE / 2, (ord.ids.length - .5) * TILE);
      b.style.left = `${c - TILE / 2}px`;
      const to = clamp(Math.floor(c / TILE), 0, ord.ids.length - 1);
      const from = ord.ids.indexOf(id);
      if (to !== from) { ord.ids.splice(from, 1); ord.ids.splice(to, 0, id); placeTiles(); }
    };
    // Kéo sát mép thì tự cuộn, để đổi chỗ được cả khi có nhiều đoạn.
    const tick = () => {
      if (ord.grab?.id !== id) return;
      const r = row.getBoundingClientRect();
      const v = x < r.left + 36 ? -7 : x > r.right - 36 ? 7 : 0;
      if (moved && v) { row.scrollLeft += v; follow(); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const mv = (e) => { if (e.pointerId !== pointerId) return; x = e.clientX; if (Math.abs(x - x0) > 6) moved = true; if (moved) follow(); };
    const up = (e) => {
      if (e.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      if (ord.grab?.id !== id) return;
      ord.grab = null;
      b.classList.remove('drag');
      placeTiles();
      if (!moved) { if (!long && e.type === 'pointerup') { closeOrder(); select('clip', id); } return; }
      if (ord.ids.some((k, i) => P.clips[i]?.id !== k)) {
        P.clips.sort((p, q) => ord.ids.indexOf(p.id) - ord.ids.indexOf(q.id));
        sel = { type: 'clip', id };
        lay = Render.layout(P);
        const it = lay.items[P.clips.findIndex((c) => c.id === id)];
        T = it.start + (it.i ? lay.items[it.i - 1].over : 0) + .001;
        commit();
      }
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  $('orderBack').onclick = closeOrder;
  $('order').onclick = (e) => { if (!held && !e.target.closest('button')) closeOrder(); held = false; };

  /* ---------- Vẽ dòng thời gian ---------- */
  let shift = null; // khi kéo mép trái: {i, px} để mép đi theo ngón tay
  function lanes(items) {
    const ends = [];
    return items.map(([a, b]) => { let k = ends.findIndex((e) => e <= a + .01); if (k < 0) k = ends.length; ends[k] = b; return k; });
  }
  function drawTimeline() {
    const box = $('tlIn');
    if (!P.clips.length) { box.replaceChildren(); return; }
    const half = tl.clientWidth / 2;
    const frag = document.createDocumentFragment();
    const X = (t) => half + t * pps;
    const stepT = [.5, 1, 2, 5, 10, 15, 30, 60, 120, 300].find((s) => s * pps >= 60) || 600;
    for (let k = 0; k * stepT <= lay.total + .001; k++) {
      const t = k * stepT;
      const d = el('span', 'tick', { textContent: stepT < 1 ? `${dec(t)}s` : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` });
      d.style.left = `${X(t)}px`;
      frag.append(d);
    }
    lay.items.forEach((it) => {
      const c = it.clip;
      const m = media.get(c.media);
      const w = Math.max(6, (it.dur - it.over) * pps);
      const dx = shift && it.i >= shift.i ? shift.px : 0;
      const on = sel?.type === 'clip' && sel.id === c.id;
      const b = el('div', `clip${on ? ' on' : ''}`);
      b.setAttribute('role', 'button');
      b.tabIndex = 0;
      b.setAttribute('aria-label', `Đoạn ${it.i + 1}, ${dec(it.dur, 1)} giây`);
      b.style.left = `${X(it.start) + dx}px`;
      b.style.width = `${w - 1.5}px`;
      const strip = el('div', 'strip');
      if (m.thumbs[0]) {
        const tw = Math.max(m.thumbs[0].w, w / 100);
        for (let x = 0; x < w; x += tw) {
          const src = c.in + (x + tw / 2) / pps * c.speed;
          const th = m.thumbs[m.kind === 'image' ? 0 : clamp(Math.floor(src / m.step), 0, m.thumbs.length - 1)];
          const im = el('img', '', { src: (th || m.thumbs[0]).url, alt: '', draggable: false });
          im.style.width = `${tw}px`;
          strip.append(im);
        }
      }
      b.append(strip);
      const tags = [`${dec(it.dur, 1)}s`];
      if (c.speed !== 1) tags.push(`${dec(c.speed)}x`);
      if (m.kind === 'video' && !c.vol) tags.push('tắt tiếng');
      if (w > 44) b.append(el('span', 'tag', { textContent: tags.join(' · ') }));
      const pick = () => { if (held) { held = false; return; } select(on ? null : 'clip', c.id); };
      b.onpointerdown = (e) => hold(e, c.id);
      b.onclick = pick;
      b.onkeydown = (e) => { if (e.key === 'Enter') pick(); };
      if (on) b.append(grip('l', c), grip('r', c));
      frag.append(b);
      for (const k of c.keys || []) if (k.t >= c.in - .001 && k.t <= c.out + .001) frag.append(diamond('clip', c, it.start + (k.t - c.in) / c.speed + (shift && it.i >= shift.i ? shift.px / pps : 0), 35));
      const next = lay.items[it.i + 1];
      if (next && !shift && !on && !(sel?.type === 'clip' && sel.id === next.clip.id)) {
        const has = c.trans.type !== 'none';
        const j = el('button', `joint${has ? ' has-tr' : ''}`, { type: 'button', innerHTML: svg(has ? 'trans' : 'plus'), onclick: () => { sel = { type: 'clip', id: c.id }; refresh(); openPanel(Panels.trans); } });
        j.setAttribute('aria-label', `Chuyển cảnh sau đoạn ${it.i + 1}`);
        j.style.left = `${X(next.start)}px`;
        frag.append(j);
      }
    });
    const vids = P.clips.filter((c) => media.get(c.media).kind === 'video');
    if (vids.length) {
      const off = vids.every((c) => !c.vol);
      const b = el('button', `mute${off ? ' on' : ''}`, { type: 'button', innerHTML: svg(off ? 'mute' : 'volume') });
      b.append(off ? 'Bật tiếng' : 'Tắt tiếng');
      b.style.left = `${half - 104 + (shift && shift.i === 0 ? shift.px : 0)}px`;
      // Nhớ mức âm lượng cũ của từng đoạn để bật lại đúng như trước.
      b.onclick = () => { for (const c of vids) if (off) { c.vol = c.volWas || 1; } else { if (c.vol) c.volWas = c.vol; c.vol = 0; } commit(); };
      frag.append(b);
    }
    let y = 88;
    const rows = (list, type, range, label, icon) => {
      const k = lanes(list.map(range));
      list.forEach((o, i) => {
        const [a, b] = range(o);
        const on = sel?.type === type && sel.id === o.id;
        const d = el('button', `bar ${type === 'audio' ? 'audio' : o.type}${on ? ' on' : ''}`, { type: 'button', innerHTML: svg(icon(o)) });
        d.append(el('span', '', { textContent: label(o) }));
        d.style.left = `${X(a)}px`;
        d.style.width = `${Math.max(10, (b - a) * pps)}px`;
        d.style.top = `${y + k[i] * 34}px`;
        d.onclick = () => { if (held) { held = false; return; } if (!on) select(type, o.id); };
        if (on) { d.append(grip('l', o), grip('r', o)); dragBar(d, o); }
        frag.append(d);
        for (const q of o.keys || []) if (q.t >= a - .001 && q.t <= b + .001) frag.append(diamond('layer', o, q.t, y + k[i] * 34 + 15));
      });
      if (list.length) y += (Math.max(...k) + 1) * 34;
    };
    rows(P.layers, 'layer', (l) => [l.start, l.end], (l) => (l.type === 'text' ? l.text.replace(/\n/g, ' ') : media.get(l.media).name), (l) => (l.type === 'text' ? 'text' : 'image'));
    rows(P.audio, 'audio', (a) => [a.start, a.start + a.out - a.in], (a) => media.get(a.media).name, () => 'music');
    box.style.width = `${half * 2 + lay.total * pps}px`;
    box.style.height = `${y + 6}px`;
    box.replaceChildren(frag);
    // Các lớp nằm dưới cùng: tự cuộn để thấy lớp đang chọn.
    const act = box.querySelector('.bar.on');
    if (act && !gripping) { const top = parseFloat(act.style.top); if (top + 34 > tl.scrollTop + tl.clientHeight || top < tl.scrollTop) tl.scrollTop = Math.max(0, top + 40 - tl.clientHeight); }
  }

  /** Hình thoi đánh dấu mốc; chạm vào để nhảy tới đúng mốc. */
  function diamond(kind, o, t, top) {
    const d = el('button', `key${sel?.type === kind && sel.id === o.id ? ' on' : ''}`, { type: 'button' });
    d.dataset.t = t;
    d.style.left = `${tl.clientWidth / 2 + t * pps}px`;
    d.style.top = `${top}px`;
    d.setAttribute('aria-label', `Mốc chuyển động tại ${fmt(t)}`);
    d.onclick = () => { if (held) { held = false; return; } pause(); if (sel?.type !== kind || sel.id !== o.id) select(kind, o.id); T = clamp(t, 0, lay.total); dirty = true; };
    return d;
  }
  let keyIcon = '';
  function drawKeyUI() {
    const o = sel?.type === 'audio' ? null : find(sel);
    const near = o?.keys && nearKey(o, sel.type, keyTime(o, sel.type));
    const icon = near && keyInside(o) ? 'keydel' : 'keyadd';
    if (icon !== keyIcon) {
      keyIcon = icon;
      $('btnKey').innerHTML = svg(icon);
      $('btnKey').setAttribute('aria-label', near ? 'Xóa mốc chuyển động' : 'Đặt mốc chuyển động');
    }
    $('btnKey').disabled = sel?.type === 'audio';
    $('btnEase').disabled = !o?.keys?.length;
    for (const d of $('tlIn').querySelectorAll('.key.on')) d.classList.toggle('now', Math.abs(d.dataset.t - T) <= clamp(5 / pps, .04, .15));
  }
  function keyInside(o) {
    if (sel.type === 'layer') return T >= o.start - .001 && T <= o.end + .001;
    const it = lay.items[P.clips.indexOf(o)];
    return T >= it.start - .001 && T <= it.end + .001;
  }
  function toggleKey() {
    pause();
    if (!sel) { sel = { type: 'clip', id: Render.visibleAt(lay, T)[0].clip.id }; }
    const o = find(sel);
    const kind = sel.type;
    if (!keyInside(o)) { toast(kind === 'clip' ? 'Đưa vạch giữa vào trong đoạn đang chọn để đặt mốc.' : 'Đưa vạch giữa vào trong lớp đang chọn để đặt mốc.'); return; }
    syncPose();
    const near = nearKey(o, kind, keyTime(o, kind));
    if (near) {
      o.keys.splice(o.keys.indexOf(near), 1);
      if (!o.keys.length) delete o.keys;
      live = null;
    } else {
      putKey(o, kind, keyTime(o, kind));
      if (o.keys.length === 1) toast(kind === 'clip' ? 'Đã đặt mốc 1. Kéo dòng thời gian tới chỗ khác rồi chụm hai ngón trên hình để phóng to: app tự đặt mốc 2.' : 'Đã đặt mốc 1. Kéo dòng thời gian tới chỗ khác rồi dời hoặc phóng to lớp này: app tự đặt mốc 2.', 6000);
    }
    commit();
  }

  /** Điểm bắt dính khi kéo: đầu/cuối các đoạn và vạch giữa. */
  function snap(t, playhead) {
    for (const s of [0, playhead, ...lay.items.map((i) => i.end)]) if (Math.abs(s - t) * pps < 8) return s;
    return t;
  }

  /** Kéo trên dòng thời gian. Lắng nghe ở window vì phần tử được vẽ lại trong lúc kéo. */
  function drag(e, move, end) {
    e.stopPropagation();
    e.preventDefault();
    pause();
    gripping = true;
    const x0 = e.clientX;
    const id = e.pointerId;
    const t00 = T;
    let moved = false;
    const mv = (ev) => { if (ev.pointerId !== id) return; if (Math.abs(ev.clientX - x0) > 3) moved = true; if (moved) { move((ev.clientX - x0) / pps); changed(); drawTimeline(); } };
    const off = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); cancelDrag = null; shift = null; };
    // Đặt thêm ngón thứ hai để chụm: bỏ thao tác kéo, trả dữ liệu về như trước.
    cancelDrag = () => { off(); if (moved) { P = JSON.parse(hist[hi]); T = t00; changed(); } };
    const up = (ev) => {
      if (ev.pointerId !== id) return;
      off();
      gripping = false;
      shift = null;
      end?.();
      if (moved) commit(); else drawTimeline();
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }

  function grip(side, o) {
    const h = el('span', `hd ${side}`);
    h.onclick = (e) => e.stopPropagation();
    h.onpointerdown = (e) => {
      const s = { ...o };
      const ks = (o.keys || []).map((k) => k.t);
      const t0 = T;
      const type = sel.type;
      if (type === 'clip') {
        const m = media.get(o.media);
        const i = P.clips.indexOf(o);
        const MIN = .2 * o.speed;
        const at = () => lay.items[i];
        drag(e, (d) => {
          if (m.kind === 'image') { o.out = Math.max(.2, s.out + (side === 'l' ? -d : d)); if (side === 'l') { shift = { i, px: (s.out - o.out) * pps }; ks.forEach((t, n) => { o.keys[n].t = t - (s.out - o.out); }); } } else if (side === 'l') {
            o.in = clamp(s.in + d * o.speed, 0, s.out - MIN);
            shift = { i, px: (o.in - s.in) / o.speed * pps };
          } else o.out = clamp(s.out + d * o.speed, s.in + MIN, m.dur);
          lay = Render.layout(P);
          T = side === 'l' ? at().start + (i ? lay.items[i - 1].over : 0) : at().end - at().over - .02;
        }, () => { T = clamp(T, 0, lay.total); });
      } else if (type === 'layer') {
        drag(e, (d) => {
          if (side === 'l') o.start = clamp(snap(s.start + d, t0), 0, s.end - .2); else o.end = Math.max(s.start + .2, snap(s.end + d, t0));
        });
      } else {
        const m = media.get(o.media);
        drag(e, (d) => {
          if (side === 'l') { const k = clamp(snap(s.start + d, t0) - s.start, Math.max(-s.in, -s.start), s.out - s.in - .2); o.start = s.start + k; o.in = s.in + k; } else o.out = clamp(s.in + snap(s.start + s.out - s.in + d, t0) - s.start, s.in + .2, m.dur);
        });
      }
    };
    return h;
  }
  function dragBar(b, o) {
    b.onpointerdown = (e) => {
      const s0 = o.start;
      const len = sel.type === 'layer' ? o.end - o.start : o.out - o.in;
      const ks = (o.keys || []).map((k) => k.t);
      const t0 = T;
      drag(e, (d) => {
        let t = snap(s0 + d, t0);
        if (t === s0 + d) t = snap(s0 + d + len, t0) - len;
        o.start = clamp(t, 0, Math.max(0, lay.total - .2));
        if (sel.type === 'layer') o.end = o.start + len;
        ks.forEach((k, n) => { o.keys[n].t = k + o.start - s0; });
      });
    };
  }

  /* ---------- Chạm trên khung hình: kéo, phóng to, xoay ---------- */
  const fingers = new Map();
  let g = null;
  const at = (e) => { const r = view.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * view.width, y: (e.clientY - r.top) / r.height * view.height }; };
  function hit(p) {
    for (let i = P.layers.length - 1; i >= 0; i--) {
      const l = P.layers[i];
      if (T < l.start || T >= l.end) continue;
      const b = Render.layerBox(vctx, view.width, view.height, Render.posed(l, 'layer', T), media);
      const dx = p.x - b.cx;
      const dy = p.y - b.cy;
      const pad = 8 * pxRatio();
      if (Math.abs(dx * Math.cos(b.rot) + dy * Math.sin(b.rot)) < b.w / 2 + pad && Math.abs(dy * Math.cos(b.rot) - dx * Math.sin(b.rot)) < b.h / 2 + pad) return l;
    }
    return null;
  }
  const pair = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, r: Math.atan2(b.y - a.y, b.x - a.x) }; };
  const grab = () => { const o = find(sel); if (o && sel.type !== 'audio') g = { ...g, o, s: { ...o }, p: fingers.size > 1 ? pair() : { ...[...fingers.values()][0] }, two: fingers.size > 1 }; };

  /* Tắt dấu chìm (giống app chỉnh ảnh): ghé mocnhienads.com ở tab hoặc trình duyệt khác, quay lại app thì dấu chìm mới tắt. */
  const SITE = 'https://mocnhienads.com/';
  let leaving = null; // {doc, left}: đang chờ người dùng ghé website rồi quay lại
  function visitToRemove() {
    leaving = { doc, left: false };
    const ok = APK?.openUrl ? APK.openUrl(SITE) === 'ok' : !!window.open(SITE, '_blank');
    if (ok) { toast('Đang mở mocnhienads.com. Quay lại đây là dấu chìm được tắt.', 5000); return; }
    leaving = null;
    toast(APK ? 'Máy không mở được mocnhienads.com. Hãy kiểm tra trình duyệt rồi thử lại.' : 'Trình duyệt đã chặn mở mocnhienads.com. Hãy cho phép cửa sổ bật lên rồi bấm lại.', 6000);
  }
  const gone = () => { if (leaving) leaving.left = true; };
  function backFromSite() {
    if (!leaving?.left || document.hidden) return;
    const same = leaving.doc === doc;
    leaving = null;
    if (!same || !P.mark || !P.clips.length) return;
    P.mark = '';
    commit();
    drawPanel();
    toast('Đã tắt dấu chìm cho dự án này.');
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? gone() : backFromSite()));
  window.addEventListener('blur', gone);
  window.addEventListener('focus', backFromSite);
  /** Chạm vào dấu chìm: mở bảng đổi góc hoặc bỏ. */
  function onMark(p) {
    if (!P.mark || !p) return false;
    const b = Render.markBox(vctx, view.width, view.height, P.mark);
    const pad = 12 * pxRatio();
    return p.x > b.x - pad && p.x < b.x + b.w + pad && p.y > b.y - pad && p.y < b.y + b.h + pad;
  }
  const pickAt = (e) => { const q = at(e); picking.x = q.x; picking.y = q.y; dirty = true; };
  view.addEventListener('pointerdown', (e) => {
    if (isFull()) return;
    if (picking) { view.setPointerCapture(e.pointerId); picking.id = e.pointerId; pickAt(e); return; }
    if (playing) { pause(); return; }
    $('toast').hidden = true;
    view.setPointerCapture(e.pointerId);
    const p = at(e);
    fingers.set(e.pointerId, p);
    if (fingers.size > 2) return;
    // Chụm hai ngón khi chưa chọn gì: hiểu là phóng đoạn video đang xem.
    if (fingers.size === 2 && !sel) { sel = { type: 'clip', id: Render.visibleAt(lay, T)[0].clip.id }; refresh(); }
    if (fingers.size === 1) {
      g = { tap: true, spin: null, at: p };
      const l = sel?.type === 'layer' && find(sel);
      if (l && T >= l.start && T < l.end) {
        const b = Render.layerBox(vctx, view.width, view.height, l, media);
        const h = inside(handleOf(b));
        const c = closeOf(b);
        const dc = Math.hypot(p.x - c.x, p.y - c.y);
        const ds = Math.hypot(p.x - h.x, p.y - h.y);
        const e2 = penOf(b);
        const dp = l.type === 'text' && !ty ? Math.hypot(p.x - e2.x, p.y - e2.y) : Infinity;
        if (dc < 22 * pxRatio() && dc < ds && dc < dp) g.kill = true;
        else if (dp < 22 * pxRatio() && dp < ds) g.over = l;
        else if (ds < 26 * pxRatio() && !(ds > dp)) g.spin = { cx: b.cx, cy: b.cy, d: Math.hypot(p.x - b.cx, p.y - b.cy) || 1, r: Math.atan2(p.y - b.cy, p.x - b.cx) };
      }
      if (!g.spin && !g.over) {
        const h = hit(p);
        if (h && h.id !== sel?.id) { g.tap = false; select('layer', h.id); }
        g.over = h;
      }
    }
    grab();
  });
  view.addEventListener('pointermove', (e) => {
    if (picking) { if (picking.id === e.pointerId) pickAt(e); return; }
    if (!fingers.has(e.pointerId) || !g) return;
    fingers.set(e.pointerId, at(e));
    if (!g.o) return;
    const { o, s } = g;
    const layer = sel.type === 'layer';
    const q = fingers.size > 1 ? pair() : [...fingers.values()][0];
    if (!g.moved && !g.two && Math.hypot(q.x - g.p.x, q.y - g.p.y) < 5 * pxRatio()) return;
    // Không có lớp nào dưới ngón tay thì không kéo nhầm lớp đang chọn.
    if (layer && !g.two && !g.spin && !g.over) return;
    g.moved = true;
    g.tap = false;
    ruler = o;
    if (g.spin) {
      const k = Math.hypot(q.x - g.spin.cx, q.y - g.spin.cy) / g.spin.d;
      o.size = clamp(s.size * k, .02, 2);
      o.rot = tidy(s.rot + Math.atan2(q.y - g.spin.cy, q.x - g.spin.cx) - g.spin.r);
      snapSize(o);
    } else {
      let x = s.x + (q.x - g.p.x) / view.width;
      let y = s.y + (q.y - g.p.y) / view.height;
      const mid = layer ? .5 : 0;
      if (!layer && Math.abs(x) < .015) x = 0;
      if (!layer && Math.abs(y) < .012) y = 0;
      o.x = clamp(x, mid - (layer ? .5 : 1.5), mid + (layer ? .5 : 1.5));
      o.y = clamp(y, mid - (layer ? .5 : 1.5), mid + (layer ? .5 : 1.5));
      if (g.two) {
        const k = q.d / g.p.d;
        if (layer) { o.size = clamp(s.size * k, .02, 2); o.rot = tidy(s.rot + q.r - g.p.r); } else o.scale = clamp(s.scale * k, .2, 6);
      }
      if (layer) snapMove(o);
    }
    savePose();
    dirty = true;
  });
  const lift = (e) => {
    if (!fingers.delete(e.pointerId) || !g) return;
    if (fingers.size) { g.spin = null; grab(); return; }
    ruler = null;
    dirty = true;
    if (g.moved) { if (ty) ty.sized = true; commit(); if (panel) drawPanel(); } else if (g.tap && e.type === 'pointerup') {
      if (g.over && g.over.type === 'text') editText(g.over);
      else if (!g.over && !g.spin) { if (!ty && onMark(g.at)) { select(null); openPanel(Panels.mark); } else select(null); }
    }
    g = null;
  };
  const liftOrKill = (e) => {
    if (picking) {
      if (picking.id !== e.pointerId) return;
      // Đọc màu ở khung hình kế tiếp, khi điểm chạm cuối đã được vẽ.
      pickAt(e);
      const q = picking;
      requestAnimationFrame(() => requestAnimationFrame(() => { if (picking !== q) return; stopPick(); if (q.c && find(sel)) { q.set(q.c); commit(); drawPanel(); } }));
      return;
    }
    if (g?.kill && fingers.size === 1 && !g.moved && e.type === 'pointerup') { fingers.clear(); g = null; remove(); return; }
    lift(e);
  };
  view.addEventListener('pointerup', liftOrKill);
  view.addEventListener('pointercancel', lift);

  /* ---------- Chọn & thanh công cụ ---------- */
  function select(type, id) {
    pause();
    endText(true);
    if (type && !find({ type, id })) type = null;
    closePanel();
    sel = type ? { type, id } : null;
    const o = find(sel);
    // Đưa vạch phát vào trong lớp vừa chọn để thấy ngay trên khung hình.
    if (o && type === 'clip') { const it = lay.items[P.clips.indexOf(o)]; if (T < it.start || T >= it.end - it.over) T = it.start + (it.i ? lay.items[it.i - 1].over : 0) + .001; }
    if (o && type === 'layer' && (T < o.start || T >= o.end)) T = clamp(o.start + .5 * Math.min(1, o.end - o.start), 0, lay.total);
    refresh();
  }

  /** Chữ của bản nháp cũ từng tự xuống dòng: chốt các dòng như đang thấy, từ đó không tự đổi nữa. */
  function fixLines() {
    const l = sel?.type === 'layer' && find(sel);
    if (!l || l.type !== 'text' || l.nw || !document.fonts.check(Render.fontCss(l.font, 40), l.text)) return;
    l.text = Render.layerBox(vctx, view.width, view.height, l, media).lines.join('\n');
    l.nw = true;
  }
  function refresh() {
    fixLines();
    document.body.classList.toggle('has', P.clips.length > 0);
    $('btnUndo').disabled = hi === 0;
    $('btnRedo').disabled = hi >= hist.length - 1;
    syncPose();
    resizeView();
    drawTimeline();
    drawTools();
    if (ord.open && !ord.grab) { if (P.clips.length) drawOrder(); else closeOrder(); }
    dirty = true;
  }

  function split() {
    const o = find(sel);
    if (sel?.type === 'layer') {
      if (T < o.start + .1 || T > o.end - .1) return toast('Đưa vạch giữa vào trong lớp cần tách.');
      const b = { ...structuredClone(o), id: uid(), start: T };
      o.end = T;
      P.layers.splice(P.layers.indexOf(o) + 1, 0, b);
      return commit();
    }
    if (sel?.type === 'audio') {
      const x = T - o.start;
      if (x < .1 || x > o.out - o.in - .1) return toast('Đưa vạch giữa vào trong đoạn nhạc cần tách.');
      P.audio.push({ ...o, id: uid(), start: T, in: o.in + x, fadeIn: 0 });
      o.out = o.in + x;
      o.fadeOut = 0;
      return commit();
    }
    const it = Render.visibleAt(lay, T)[0];
    const x = T - it.start;
    if (x < .15 || it.dur - x < .15) return toast('Đưa vạch giữa vào trong đoạn cần tách.');
    const c = it.clip;
    const cut = c.in + x * c.speed;
    const b = { ...structuredClone(c), id: uid(), in: cut };
    c.out = cut;
    c.trans = { type: 'none', dur: .5 };
    if (media.get(c.media).kind === 'image') { for (const k of b.keys || []) k.t -= b.in; b.out -= b.in; b.in = 0; }
    P.clips.splice(it.i + 1, 0, b);
    sel = { type: 'clip', id: b.id };
    T += .001;
    return commit();
  }
  function remove() {
    if (ty) { const { fresh } = ty; endText(false); if (fresh) return undefined; }
    const list = { clip: P.clips, layer: P.layers, audio: P.audio }[sel.type];
    if (sel.type === 'clip' && list.length === 1) return toast('Dự án cần ít nhất một đoạn. Bấm dấu cộng để thêm đoạn khác trước khi xóa.');
    list.splice(list.indexOf(find(sel)), 1);
    toast('Đã xóa. Bấm mũi tên hoàn tác ở trên nếu muốn lấy lại.');
    sel = null;
    closePanel();
    return commit();
  }
  function duplicate() {
    const o = find(sel);
    const b = { ...structuredClone(o), id: uid() };
    if (sel.type === 'clip') { P.clips.splice(P.clips.indexOf(o) + 1, 0, b); } else if (sel.type === 'layer') { b.y = clamp(b.y + .08, 0, 1); P.layers.push(b); } else { b.start = Math.min(o.start + o.out - o.in, Math.max(0, lay.total - .2)); P.audio.push(b); }
    sel = { ...sel, id: b.id };
    commit();
  }
  function moveClip(d) {
    const c = find(sel);
    const i = P.clips.indexOf(c);
    if (!P.clips[i + d]) return toast(d < 0 ? 'Đoạn này đã ở đầu.' : 'Đoạn này đã ở cuối.');
    P.clips.splice(i, 1);
    P.clips.splice(i + d, 0, c);
    lay = Render.layout(P);
    T = lay.items[i + d].start + (lay.items[i + d - 1]?.over || 0) + .001;
    return commit();
  }

  async function ask(dlg) { dlg.returnValue = ''; dlg.showModal(); await new Promise((r) => dlg.addEventListener('close', r, { once: true })); return dlg.returnValue === 'ok'; }

  /* ---------- Gõ chữ ngay trên video ----------
     Chữ hiện trên khung hình theo từng phím. Cả lần gõ (kể cả đổi màu, kiểu, dời chỗ) là một bước hoàn tác. */
  let ty = null; // {id, fresh, hist, hi, tab, touched}
  const TABS = { keys: ['keys', 'Bàn phím'], font: ['font', 'Kiểu chữ'], color: ['color', 'Màu chữ'], look: ['opacity', 'Cỡ, độ mờ'], align: ['align', 'Căn chỉnh'] };
  function editText(l) {
    pause();
    if (ty) { tyTab('keys'); return; }
    closePanel();
    closeOrder();
    $('toast').hidden = true;
    ty = { fresh: !l, hist, hi, tab: 'keys' };
    if (!l) {
      l = newLayer({ type: 'text', text: '', size: .09, font: 'Be Vietnam Pro', color: '#ffffff', style: 'outline', y: .75 });
      changed();
    }
    ty.id = l.id;
    sel = { type: 'layer', id: l.id };
    if (T < l.start || T >= l.end) T = clamp(l.start + .001, 0, lay.total);
    document.body.classList.add('typing');
    $('typer').hidden = false;
    $('dockMain').inert = true;
    $('textInput').value = l.text;
    refresh();
    tyTab('keys');
    fitInput();
    Render.loadFonts(P).then(() => { dirty = true; });
  }
  function fitInput() { const i = $('textInput'); i.style.height = 'auto'; i.style.height = `${Math.min(96, i.scrollHeight + 2)}px`; }
  function tyTab(k) {
    ty.tab = k;
    stopPick();
    mixing = null;
    const i = $('textInput');
    if (k === 'keys') { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } else i.blur();
    drawTyper();
  }
  function drawTyper() {
    const empty = !$('textInput').value.trim();
    $('tyTabs').replaceChildren(...Object.entries(TABS).map(([k, [ic, name]]) => {
      const b = el('button', `icon-btn${k === ty.tab ? ' on' : ''}`, { type: 'button', innerHTML: k === 'color' ? '<i class="wheel"></i>' : svg(ic), disabled: k !== 'keys' && empty, onclick: () => tyTab(k) });
      b.setAttribute('aria-label', name);
      b.setAttribute('aria-pressed', k === ty.tab);
      return b;
    }));
    $('tyClear').hidden = !$('textInput').value;
    $('tyBody').hidden = ty.tab === 'keys';
    $('tyBody').replaceChildren(...(ty.tab === 'keys' ? [] : Panels[ty.tab].build()));
  }
  /** Xong (giữ) hoặc × (trả về như trước khi gõ). */
  function endText(keep) {
    if (!ty) return;
    const t = ty;
    const l = P.layers.find((x) => x.id === t.id);
    const text = l ? l.text.trim() : '';
    stopPick();
    mixing = null;
    const touched = t.touched || hist !== t.hist;
    ty = null;
    document.body.classList.remove('typing');
    document.body.style.height = '';
    $('typer').hidden = true;
    $('dockMain').inert = false;
    $('textInput').blur();
    ({ hist, hi } = t);
    if (keep && text) { l.text = text; commit(); Render.loadFonts(P).then(() => { dirty = true; }); } else {
      P = JSON.parse(hist[hi]);
      live = null;
      changed();
      if (!find(sel)) sel = null;
      if (keep && !t.fresh) { sel = { type: 'layer', id: t.id }; remove(); } else refresh();
    }
    if (touched) Draft.save(hist[hi]);
  }
  $('textInput').addEventListener('input', () => {
    const l = P.layers.find((x) => x.id === ty?.id);
    if (!l) return;
    l.text = $('textInput').value;
    // Chữ mới gõ dài quá khung: thu nhỏ cho vừa một dòng, không tự xuống dòng.
    if (ty.fresh && !ty.sized) {
      l.size = .09;
      const b = Render.layerBox(vctx, view.width, view.height, l, media);
      if (b.w > view.width * .92) l.size = Math.max(.02, .09 * view.width * .92 / b.w);
    }
    fitInput();
    drawTyper();
    dirty = true;
    Render.loadFonts(P).then(() => { dirty = true; });
  });
  $('tyClear').onclick = () => { $('textInput').value = ''; $('textInput').dispatchEvent(new Event('input')); tyTab('keys'); };
  $('tyOk').onclick = () => endText(true);
  $('tyCancel').onclick = () => endText(false);
  // Chạm vào khung hình hay nút xóa chữ trong lúc gõ thì bàn phím vẫn mở.
  for (const n of [view, $('tyClear')]) n.addEventListener('mousedown', (e) => { if (ty) e.preventDefault(); });
  // Bàn phím che app (iPhone): thu app vừa phần còn nhìn thấy.
  window.visualViewport?.addEventListener('resize', () => { if (ty) { document.body.style.height = `${window.visualViewport.height}px`; window.scrollTo(0, 0); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden && ty && $('textInput').value.trim()) { ty.touched = true; Draft.save(JSON.stringify(P)); } });

  function tools() {
    const o = find(sel);
    const back = ['back', 'Xong', () => select(null), 'back'];
    const del = ['trash', 'Xóa', remove, 'danger'];
    const open = (k) => () => openPanel(Panels[k]);
    if (!o) {
      return [
        ['ratio', 'Khung hình', open('ratio')], ['music', 'Âm thanh', () => $('fileAudio').click()], ['smile', 'Nhãn dán', open('labels')], ['text', 'Chữ', () => editText(null)],
        ['image', 'Logo, ảnh', () => $('fileLogo').click()], ['filter', 'Bộ lọc', () => { selAt(); openPanel(Panels.filter); }],
        ['trans', 'Chuyển cảnh', () => { selAt(); const i = P.clips.indexOf(selClip()); if (i && i === P.clips.length - 1) { sel = { type: 'clip', id: P.clips[i - 1].id }; refresh(); } openPanel(Panels.trans); }],
        ['split', 'Tách', split], ['adjust', 'Chỉnh màu', () => { selAt(); openPanel(Panels.adjust); }], ['speed', 'Tốc độ', () => { selAt(); openPanel(speedOrTime()); }], ['volume', 'Âm lượng', () => { selAt(); openPanel(Panels.volume); }],
        ['mark', 'Dấu chìm', open('mark')],
      ];
    }
    if (sel.type === 'clip') {
      const isImg = media.get(o.media).kind === 'image';
      return [back, del, ['split', 'Tách', split], isImg ? ['clock', 'Thời lượng', open('time')] : ['speed', 'Tốc độ', open('speed')], ...(isImg ? [] : [['volume', 'Âm lượng', open('volume')]]),
        ['filter', 'Bộ lọc', open('filter')], ['adjust', 'Chỉnh màu', open('adjust')], ['trans', 'Chuyển cảnh', open('trans')], ['zoom', 'Phóng to', open('zoom')],
        ['rotate', 'Xoay', () => { o.rot = (o.rot + 90) % 360; commit(); }], ['flip', 'Lật', () => { o[o.rot % 180 ? 'flipY' : 'flipX'] = !o[o.rot % 180 ? 'flipY' : 'flipX']; commit(); }],
        ...(P.clips.length > 1 ? [['left', 'Sang trái', () => moveClip(-1)], ['right', 'Sang phải', () => moveClip(1)], ['swap', 'Đổi chỗ', openOrder]] : []), ['copy', 'Nhân đôi', duplicate]];
    }
    if (sel.type === 'layer') {
      return [back, del, ['keyadd', 'Keyframe', toggleKey], ...(o.type === 'text' ? [['text', 'Sửa chữ', () => editText(o)], ['font', 'Kiểu chữ', open('font')], ['color', 'Màu', open('color')]] : []),
        ['align', 'Căn chỉnh', open('align')], ['anim', 'Hiệu ứng', open('anim')], ['opacity', 'Cỡ, độ mờ', open('look')], ['clock', 'Cả video', () => { o.start = 0; o.end = lay.total; commit(); }],
        ['layer', 'Lên trên', () => { P.layers.push(...P.layers.splice(P.layers.indexOf(o), 1)); commit(); }], ['split', 'Tách', split], ['copy', 'Nhân đôi', duplicate]];
    }
    return [back, del, ['volume', 'Âm lượng', open('music')], ['split', 'Tách', split], ['copy', 'Nhân đôi', duplicate]];
  }
  const selAt = () => { const it = Render.visibleAt(lay, T)[0]; pause(); sel = { type: 'clip', id: it.clip.id }; refresh(); };
  const speedOrTime = () => (media.get(selClip().media).kind === 'image' ? Panels.time : Panels.speed);

  let toolsKey = '';
  function drawTools() {
    if (!P.clips.length) return;
    const list = tools();
    const key = `${sel?.type}${sel?.id}`;
    const x = key === toolsKey ? $('tools').scrollLeft : 0;
    toolsKey = key;
    $('tools').replaceChildren(...list.map(([ic, name, fn, cls]) => {
      const b = el('button', `tool ${cls || ''}`, { type: 'button', innerHTML: svg(ic), onclick: fn });
      b.append(name);
      return b;
    }));
    $('tools').scrollLeft = x;
  }

  /* ---------- Bảng công cụ ---------- */
  const row = (...kids) => { const r = el('div', 'scroller'); r.append(...kids); return r; };
  const chips = (list, value, pick) => row(...list.map((o) => {
    const b = el('button', `chip${o.id === value ? ' on' : ''}`, { type: 'button', textContent: o.name || o.id, onclick: () => { pick(o.id); drawPanel(); } });
    if (o.use) b.append(el('small', '', { textContent: o.use }));
    b.setAttribute('aria-pressed', o.id === value);
    return b;
  }));
  function slider(name, value, min, max, step, show, set, reset) {
    const id = `s-${name}`;
    const w = el('div', 'slider');
    const out = el('output', '', { textContent: show(value) });
    const r = el('input', '', { type: 'range', id, min, max, step });
    r.value = value;
    r.oninput = () => { set(+r.value); out.textContent = show(+r.value); changed(); };
    r.onchange = commit;
    if (reset != null) r.ondblclick = () => { r.value = reset; r.oninput(); commit(); };
    w.append(el('label', '', { textContent: name, htmlFor: id }), r, out);
    return w;
  }
  const pct = (v) => `${Math.round(v * 100)}%`;
  const COLORS = ['#ffffff', '#141414', '#ffd23f', '#ff8a3d', '#e5383b', '#ff5fa2', '#8e5bd0', '#2f6fed', '#19a7a0', '#2e8b57'];
  const palette = (value, pick) => {
    const r = row(...COLORS.map((c) => {
      const b = el('button', `swatch${c === value ? ' on' : ''}`, { type: 'button', onclick: () => { pick(c); commit(); drawPanel(); } });
      b.style.background = c;
      b.setAttribute('aria-label', `Màu ${c}`);
      return b;
    }));
    const inp = el('input', '', { type: 'color', value });
    inp.setAttribute('aria-label', 'Chọn màu khác');
    inp.oninput = () => { pick(inp.value); changed(); };
    inp.onchange = () => { commit(); drawPanel(); };
    r.append(inp);
    r.classList.add('swatch-row');
    return r;
  };

  /* ---------- Màu chữ: từng lớp chữ, viền, bóng, sáng, nền ---------- */
  const SOLIDS = `ffffff cccccc 999999 666666 000000 ffcdd2 ff8a80 ff5252 ff1744 b71c1c ffe0b2 ffcc80 ff9f45 ff4500 bf2600 fff9c4 ffff8d ffea00 ffb300 ff6d00
    f8bbd0 ff80ab ff4081 f50057 ad1457 e1bee7 ea80fc e040fb d500f9 6a1b9a d1c4e9 b388ff 7c4dff 651fff 3a1fb0 bbdefb 82b1ff 448aff 0d6efd 0d47a1
    b2ebf2 84ffff 18ffff 00e5ff 00796b b2dfdb a7ffeb 64ffda 1de9b6 00695c c8e6c9 b9f6ca 69f0ae 00e676 1b8a3a f0f4c3 f4ff81 eeff41 c6ff00 689f00 d7ccc8 a1887f 795548 5d4037 3e2723`.trim().split(/\s+/).map((c) => `#${c}`);
  const GRADS = ['#ffd700,#fff6b0,#c8901a', '#ffe29a,#b8622f', '#ffffff,#9aa5a0', '#e6e9f0,#7a8794', '#b7f8a0,#2e8b57', '#d4fc79,#96e6a1', '#ffd1dc,#ff5fa2', '#ff9a9e,#fecfef', '#f6d365,#fda085', '#ff512f,#f09819', '#ff1744,#7a0010', '#fa709a,#fee140', '#a18cd1,#fbc2eb', '#c471f5,#fa71cd', '#667eea,#764ba2', '#4facfe,#00f2fe', '#89f7fe,#66a6ff', '#2f6fed,#0b1f66', '#43e97b,#38f9d7', '#0f2027,#2c7a7b', '#232526,#8a8f94', '#ff0080,#ff8c00,#40e0d0', '#ff1744,#ffea00,#00e676,#2979ff,#d500f9'].map((c) => `g:${c}`);
  const css = (c) => (c.startsWith('g:') ? `linear-gradient(${c.slice(2)})` : c);
  const flat = (c) => (c.startsWith('g:') ? c.slice(2, 9) : c);
  const FX = { // [tên, mặc định, tên thanh trượt]
    fill: ['Chữ'], stroke: ['Viền', { c: '#ffffff', v: .34 }, 'Độ dày'], shadow: ['Bóng', { c: '#000000', v: .5 }, 'Độ lệch'],
    glow: ['Tia sáng', { c: '#ffd23f', v: .5 }, 'Độ sáng'], box: ['Nền', { c: '#e5383b', v: 1 }, 'Độ rõ'], opacity: ['Độ mờ'],
  };
  const LOOKS = [
    { color: '#ffffff' }, { color: '#ff1744', fx: { stroke: { c: '#ffffff', v: .34 } } }, { color: '#ffffff', fx: { stroke: { c: '#000000', v: .34 } } }, { color: '#ffb300', fx: { stroke: { c: '#000000', v: .4 } } },
    { color: 'g:#ffd700,#fff6b0,#c8901a', fx: { stroke: { c: '#3e2723', v: .3 }, shadow: { c: '#000000', v: .5 } } }, { color: '#ffffff', fx: { box: { c: '#ff1744', v: 1 } } }, { color: '#000000', fx: { box: { c: '#ffea00', v: 1 } } },
    { color: '#ffffff', fx: { box: { c: '#000000', v: .6 } } }, { color: '#ffd700', fx: { box: { c: '#1b4332', v: 1 } } }, { color: '#ffffff', fx: { glow: { c: '#ff4081', v: .6 } } }, { color: '#ffffff', fx: { glow: { c: '#00e5ff', v: .6 } } },
    { color: 'g:#ff0080,#ff8c00,#40e0d0', fx: { stroke: { c: '#ffffff', v: .34 } } },
  ];
  let part = 'fill';
  let mixing = null; // đang mở bảng pha màu: {h, s, v}
  let picking = null; // đang hút màu trên video: {set, x, y, c}
  const stripX = {};
  /** Tách chữ đang dùng kiểu có sẵn thành các lớp màu riêng để chỉnh. */
  function layers(l) { if (!l.fx) { const { fill, ...fx } = Render.lookOf(l); l.color = fill; l.fx = fx; } return l; }
  const mine = () => { try { return JSON.parse(localStorage.getItem('mn-video-looks')) || []; } catch { return []; } };
  function lookChip(k, cur) {
    const b = el('button', `look${JSON.stringify(cur) === JSON.stringify(Render.lookOf({ fx: {}, ...k })) ? ' on' : ''}`, { type: 'button' });
    const cv = el('canvas', '', { width: 112, height: 80 });
    const c = cv.getContext('2d');
    c.fillStyle = '#5b665e'; c.fillRect(0, 0, 112, 80);
    Render.drawLayer(c, 112, 80, { type: 'text', nw: true, text: 'Aa', size: .55, x: .5, y: .5, rot: 0, font: 'Be Vietnam Pro', anim: 'none', start: 0, end: 9, fx: {}, ...k }, 4, media);
    b.append(cv);
    return b;
  }
  function colorPanel() {
    const l = find(sel);
    const k = Render.lookOf(l);
    const heads = row(...Object.entries(FX).map(([id, [name]]) => {
      const b = el('button', `fx-tab${id === part ? ' on' : ''}${id === 'opacity' ? (l.opacity < 1 ? ' used' : '') : k[id] ? ' used' : ''}`, { type: 'button', textContent: name, onclick: () => { part = id; mixing = null; stopPick(); drawPanel(); } });
      b.setAttribute('aria-pressed', id === part);
      return b;
    }));
    heads.classList.add('fx-tabs');
    if (part === 'opacity') return [heads, slider('Độ rõ', l.opacity, .05, 1, .01, pct, (v) => { l.opacity = v; }, 1)];
    const now = part === 'fill' ? k.fill : k[part]?.c;
    const set = (c) => { layers(l); if (part === 'fill') l.color = c; else l.fx[part] = { ...(l.fx[part] || FX[part][1]), c }; dirty = true; };
    if (mixing) return [heads, ...mixer(now, set)];
    const id = part;
    const s = el('div', 'colors');
    const btn = (ic, name, fn, cls = '') => { const b = el('button', `sw-btn ${cls}`, { type: 'button', innerHTML: ic ? svg(ic) : '', onclick: fn }); b.setAttribute('aria-label', name); s.append(b); };
    if (part !== 'fill') btn('ban', `Bỏ ${FX[part][0].toLowerCase()}`, () => { layers(l); l.fx[part] = null; commit(); drawPanel(); }, now ? '' : 'on');
    btn('pick', 'Hút màu từ video', () => { picking = { set, x: view.width / 2, y: view.height / 2 }; dirty = true; toast('Chạm hoặc rê ngón tay trên video tới màu cần lấy, rồi nhấc tay.', 5000); });
    btn('', 'Pha màu', () => { mixing = hsv(flat(now || FX[part][1].c)); drawPanel(); }, 'rainbow');
    for (const c of [...SOLIDS, ...(part === 'fill' || part === 'box' ? GRADS : [])]) {
      const b = el('button', `sw${c === now ? ' on' : ''}`, { type: 'button', onclick: () => { stripX[id] = s.scrollLeft; set(c); commit(); drawPanel(); } });
      b.style.background = css(c);
      b.setAttribute('aria-label', `Màu ${c.replace('g:', 'chuyển sắc ')}`);
      s.append(b);
    }
    s.onscroll = () => { stripX[id] = s.scrollLeft; };
    queueMicrotask(() => { s.scrollLeft = stripX[id] || 0; });
    if (part === 'fill') {
      const looks = row(el('button', 'look add', { type: 'button', innerHTML: svg('plus'), onclick: () => {
        const { fill, ...fx } = Render.lookOf(l);
        const one = { color: fill, fx };
        try { localStorage.setItem('mn-video-looks', JSON.stringify([one, ...mine().filter((x) => JSON.stringify(x) !== JSON.stringify(one))].slice(0, 8))); toast('Đã lưu kiểu màu này để dùng lại.'); } catch { toast('Máy không cho lưu kiểu màu.'); }
        drawPanel();
      } }), ...[...mine(), ...LOOKS].map((o) => { const b = lookChip(o, k); b.onclick = () => { l.color = o.color; l.fx = structuredClone(Render.lookOf({ fx: {}, ...o })); delete l.fx.fill; commit(); drawPanel(); }; b.setAttribute('aria-label', 'Kiểu màu có sẵn'); return b; }));
      looks.firstChild.setAttribute('aria-label', 'Lưu kiểu màu đang dùng');
      return [heads, s, looks];
    }
    const v = k[part];
    return [heads, s, v ? slider(FX[part][2], v.v, part === 'box' ? .05 : .02, 1, .01, pct, (x) => { layers(l); l.fx[part].v = x; }) : el('p', 'note', { textContent: `Chạm một màu để thêm ${FX[part][0].toLowerCase()}.` })];
  }
  function hsv(hex) {
    const n = parseInt(hex.slice(1), 16);
    const [r, gr, b] = [n >> 16, (n >> 8) & 255, n & 255].map((x) => x / 255);
    const hi2 = Math.max(r, gr, b);
    const d = hi2 - Math.min(r, gr, b);
    const h = !d ? 0 : hi2 === r ? ((gr - b) / d + 6) % 6 : hi2 === gr ? (b - r) / d + 2 : (r - gr) / d + 4;
    return { h: h * 60, s: hi2 ? d / hi2 : 0, v: hi2 };
  }
  const hexOf = ({ h, s, v }) => `#${[5, 3, 1].map((n) => { const k = (n + h / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, '0'); }).join('')}`;
  function mixer(now, set) {
    const m = mixing;
    const box = el('div', 'mix');
    const dot = el('i');
    const show = () => {
      box.style.background = `linear-gradient(transparent, #000), linear-gradient(90deg, #fff, hsl(${m.h} 100% 50%))`;
      dot.style.left = `${m.s * 100}%`; dot.style.top = `${(1 - m.v) * 100}%`; dot.style.background = hexOf(m);
    };
    const move = (e) => { const r = box.getBoundingClientRect(); m.s = clamp((e.clientX - r.left) / r.width, 0, 1); m.v = 1 - clamp((e.clientY - r.top) / r.height, 0, 1); show(); set(hexOf(m)); };
    box.onpointerdown = (e) => { box.setPointerCapture(e.pointerId); box.onpointermove = move; move(e); };
    box.onpointerup = box.onpointercancel = () => { box.onpointermove = null; commit(); };
    box.append(dot);
    const hue = el('input', 'hue', { type: 'range', min: 0, max: 359, step: 1 });
    hue.value = m.h;
    hue.setAttribute('aria-label', 'Tông màu');
    // Đang là trắng, xám, đen thì đổi tông không thấy gì: tự chuyển sang màu tươi.
    hue.oninput = () => { m.h = +hue.value; if (m.s < .05 || m.v < .05) { m.s = 1; m.v = 1; } show(); set(hexOf(m)); };
    hue.onchange = commit;
    show();
    const line = el('div', 'mix-row');
    line.append(hue, link('Bảng màu', () => { mixing = null; drawPanel(); }));
    return [box, line];
  }
  function stopPick() { if (picking) { picking = null; dirty = true; $('toast').hidden = true; } }
  /** Hút màu: đọc điểm ảnh dưới ngón tay và vẽ kính lúp phía trên. */
  function drawPick() {
    const q = picking;
    const r = pxRatio();
    const x = clamp(Math.round(q.x), 0, view.width - 1);
    const y = clamp(Math.round(q.y), 0, view.height - 1);
    const d = vctx.getImageData(x, y, 1, 1).data;
    q.c = `#${[...d].slice(0, 3).map((n) => n.toString(16).padStart(2, '0')).join('')}`;
    const cy = y - 44 * r < 26 * r ? y + 44 * r : y - 44 * r;
    vctx.save();
    vctx.lineWidth = 2 * r;
    vctx.strokeStyle = '#fff';
    vctx.shadowColor = 'rgba(0,0,0,.7)'; vctx.shadowBlur = 3 * r;
    vctx.beginPath(); vctx.arc(x, y, 6 * r, 0, 7); vctx.stroke();
    vctx.lineWidth = 4 * r;
    vctx.fillStyle = q.c;
    vctx.beginPath(); vctx.arc(clamp(x, 26 * r, view.width - 26 * r), cy, 22 * r, 0, 7); vctx.fill(); vctx.stroke();
    vctx.restore();
  }
  const link = (name, fn) => el('button', 'link', { type: 'button', textContent: name, onclick: fn });
  const LABELS = [['Giảm giá sốc', '#e5383b'], ['Mới về', '#2e8b57'], ['Freeship toàn quốc', '#2f6fed'], ['Bán chạy nhất', '#ff8a3d'], ['Chỉ hôm nay', '#ffd23f'], ['Nhắn tin đặt hàng', '#8e5bd0'], ['Còn ít hàng', '#e5383b'], ['Hàng có sẵn', '#19a7a0']];

  /* ---------- Bảng chuyển cảnh ---------- */
  const thumbs = { key: '', done: new Map(), mix: null };
  let transTab = '';
  /** Ảnh mẫu dựng từ chính hai đoạn video ở chỗ nối. */
  async function transPair(c, next) {
    const pic = (x, end) => {
      const m = media.get(x.media);
      const n = m.kind === 'image' ? 0 : clamp(Math.floor((end ? x.out - .1 : x.in) / m.step), 0, Math.max(0, m.thumbs.length - 1));
      return (m.thumbs[n] || m.thumbs[0])?.url;
    };
    return Promise.all([pic(c, true), pic(next, false)].map(async (url, i) => {
      const cv = el('canvas', '', { width: 128, height: 128 });
      const g2 = cv.getContext('2d');
      g2.fillStyle = i ? '#b8622f' : '#4f7a60';
      g2.fillRect(0, 0, 128, 128);
      if (url) {
        const im = el('img', '', { src: url });
        await im.decode().catch(() => {});
        const s = Math.min(im.naturalWidth, im.naturalHeight);
        if (s) g2.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, 128, 128);
      }
      return cv;
    }));
  }
  /** Phát thử đúng chỗ nối: trước đó nửa giây, sau đó nửa giây. */
  function tryTrans(c) {
    const it = lay.items[P.clips.indexOf(c)];
    pause();
    if (!it?.over) return;
    T = Math.max(it.start, it.end - it.over - .5);
    dirty = true;
    play();
    stopAt = Math.min(lay.total - .06, it.end + .5);
  }
  function transPanel() {
    const c = selClip();
    const i = P.clips.indexOf(c);
    const next = P.clips[i + 1];
    if (!next) return [el('p', 'note', { textContent: P.clips.length > 1 ? 'Đây là đoạn cuối. Hãy chọn đoạn đứng trước để thêm chuyển cảnh.' : 'Cần ít nhất hai đoạn. Bấm dấu cộng để thêm video, hoặc dùng nút Tách.' })];
    const key = `${c.id}/${next.id}/${c.out}/${next.in}/${media.get(c.media).thumbs.length}/${media.get(next.media).thumbs.length}`;
    if (thumbs.key !== key) { thumbs.key = key; thumbs.done.clear(); }
    const pair = transPair(c, next);
    const mine = Trans.GROUPS.find((x) => x.items.some((t) => t.id === c.trans.type));
    transTab = mine?.name || transTab || Trans.GROUPS[0].name;
    const list = el('div', 'scroller fx-row');
    const len = slider('Độ dài', c.trans.dur, .2, 2, .1, (v) => `${dec(v, 1)}s`, (v) => { c.trans.dur = v; }, .5);
    len.querySelector('input').addEventListener('change', () => tryTrans(c));
    const mark = () => {
      for (const b of list.children) { const on = b.dataset.id === c.trans.type; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
      len.classList.toggle('off', c.trans.type === 'none');
      len.inert = c.trans.type === 'none';
    };
    const choose = (id) => {
      if (id !== 'none' && c.trans.type === 'none' && c.trans.dur === .5) {
        c.trans.dur = .8;
        len.querySelector('input').value = .8;
        len.querySelector('output').textContent = '0,8s';
        if (!choose.told) { choose.told = true; toast('Hai đoạn chồng lên nhau ở chỗ nối nên video ngắn lại một chút.', 4000); }
      }
      c.trans.type = id;
      commit();
      mark();
      if (id !== 'none') tryTrans(c); else pause();
    };
    const fillList = async () => {
      const tab = transTab;
      const box = (id, name) => { const b = el('button', 'fx', { type: 'button', onclick: () => choose(id) }); b.dataset.id = id; b.append(name); return b; };
      const none = box('none', 'Không');
      none.prepend(el('span', 'fx-none', { innerHTML: svg('ban') }));
      const items = Trans.GROUPS.find((x) => x.name === tab).items;
      const cells = items.map((t) => {
        const b = box(t.id, t.name);
        const cv = thumbs.done.get(t.id) || el('canvas', '', { width: 128, height: 128 });
        b.prepend(cv);
        return { t, cv };
      });
      list.replaceChildren(none, ...cells.map((x) => x.cv.parentElement));
      list.scrollLeft = 0;
      mark();
      const on = list.querySelector('.on');
      if (on) list.scrollLeft = on.offsetLeft - list.offsetLeft - (list.clientWidth - on.offsetWidth) / 2;
      const [a, b] = await pair;
      thumbs.mix ||= Trans.createMixer();
      // Mỗi khung hình chỉ dựng một ảnh mẫu để thao tác không bị khựng.
      for (const { t, cv } of cells) {
        if (thumbs.done.has(t.id)) continue;
        if (thumbs.key !== key || tab !== transTab || !list.isConnected) return;
        thumbs.mix(cv.getContext('2d'), 128, 128, a, b, t.id, .4);
        thumbs.done.set(t.id, cv);
        await new Promise((ok) => { requestAnimationFrame(ok); });
      }
    };
    const tabs = row(...Trans.GROUPS.map((x) => {
      const b = el('button', `fx-tab${x.name === transTab ? ' on' : ''}`, { type: 'button', textContent: x.name });
      b.onclick = () => { transTab = x.name; for (const y of tabs.children) y.classList.toggle('on', y === b); fillList(); };
      return b;
    }));
    requestAnimationFrame(fillList);
    return [tabs, list, len];
  }

  function filterChips(c) {
    const it = lay.items[P.clips.indexOf(c)];
    const src = srcOf(it);
    const tint = filterChips.color ||= Render.createColor();
    const r = row(...Render.FILTERS.map((f) => {
      const cv = el('canvas', '', { width: 136, height: 136 });
      if (src) {
        const p = Render.colorParams({ filter: f.id });
        const s = Math.min(src.w, src.h);
        const base = el('canvas', '', { width: 136, height: 136 });
        base.getContext('2d').drawImage(src.img, (src.w - s) / 2, (src.h - s) / 2, s, s, 0, 0, 136, 136);
        cv.getContext('2d').drawImage(p && tint ? tint(base, 136, 136, p) || base : base, 0, 0);
      }
      const b = el('button', `filter${c.filter === f.id ? ' on' : ''}`, { type: 'button', onclick: () => { c.filter = f.id; commit(); drawPanel(); } });
      b.append(cv, f.name);
      return b;
    }));
    return r;
  }

  /** Hiện thước trong chốc lát khi chỉnh bằng nút hoặc thanh trượt. */
  let rulerTimer;
  function flash(l) { ruler = l; dirty = true; clearTimeout(rulerTimer); rulerTimer = setTimeout(() => { if (!g) { ruler = null; dirty = true; } }, 1200); }

  const Panels = {
    ratio: { title: 'Khung hình', build: () => [
      chips([{ id: 'auto', name: 'Tự động', use: 'Theo số đông' }, ...Render.RATIOS], P.ratio, (id) => { P.ratio = id === 'auto' ? Media.bestRatio(P.clips.map((c) => media.get(c.media))) : id; commit(); }),
      chips([{ id: 'blur', name: 'Nền mờ' }, { id: 'color', name: 'Nền màu' }], P.bg.type, (id) => { P.bg.type = id; commit(); }),
      ...(P.bg.type === 'color' ? [palette(P.bg.color, (c) => { P.bg.color = c; })] : []),
    ] },
    mark: { title: 'Dấu chìm Mộc Nhiên', build: () => [chips([['br', 'Dưới phải'], ['bl', 'Dưới trái'], ['tr', 'Trên phải'], ['tl', 'Trên trái'], ['', 'Không có']].map(([id, name]) => ({ id, name })), P.mark || '', (id) => { if (!id && P.mark) { visitToRemove(); return; } leaving = null; P.mark = id; commit(); Render.loadFonts(P).then(() => { dirty = true; }); }),
      ...(P.mark ? [el('p', 'note', { textContent: 'Chọn Không có sẽ mở mocnhienads.com. Quay lại đây là dấu chìm được tắt.' })] : [])] },
    labels: { title: 'Nhãn dán', build: () => [row(...LABELS.map(([t, color]) => {
      const b = el('button', 'chip', { type: 'button', textContent: t, onclick: () => addLayer({ type: 'text', text: t, size: .075, font: 'Be Vietnam Pro', color, style: 'box', anim: 'zoom', y: .2 }) });
      return b;
    })), row(...['👍', '❤️', '🔥', '⭐', '🎁', '📞', '✅', '👉', '👇', '🎉', '💯', '😍', '🙏', '🚚'].map((t) => el('button', 'emoji', { type: 'button', textContent: t, onclick: () => addLayer({ type: 'text', text: t, size: .18, font: 'Be Vietnam Pro', color: '#ffffff', style: 'plain', anim: 'zoom', y: .35 }) })))] },
    speed: { title: 'Tốc độ', build: () => { const c = selClip(); return [
      chips([.5, .75, 1, 1.25, 1.5, 2, 3].map((v) => ({ id: v, name: `${dec(v)}x` })), c.speed, (v) => { c.speed = v; commit(); }),
      slider('Tùy chỉnh', c.speed, .25, 4, .05, (v) => `${dec(v)}x`, (v) => { c.speed = v; }, 1),
    ]; } },
    time: { title: 'Thời lượng ảnh', build: () => { const c = selClip(); return [slider('Hiện trong', c.out, .5, 15, .1, (v) => `${dec(v, 1)}s`, (v) => { c.out = v; }, 3)]; } },
    volume: { title: 'Âm lượng video', build: () => { const c = selClip(); return [
      slider('Âm lượng', c.vol, 0, 2, .05, pct, (v) => { c.vol = v; }, 1),
      ...(P.clips.length > 1 ? [link('Dùng mức này cho mọi đoạn', () => { for (const x of P.clips) x.vol = c.vol; commit(); toast('Đã áp dụng cho mọi đoạn.'); })] : []),
    ]; } },
    music: { title: 'Nhạc', build: () => { const a = find(sel); const mx = Math.min(5, (a.out - a.in) / 2); return [
      slider('Âm lượng', a.vol, 0, 2, .05, pct, (v) => { a.vol = v; }, .8),
      slider('Vào từ từ', Math.min(a.fadeIn, mx), 0, mx, .1, (v) => `${dec(v, 1)}s`, (v) => { a.fadeIn = v; }, 0),
      slider('Nhỏ dần cuối', Math.min(a.fadeOut, mx), 0, mx, .1, (v) => `${dec(v, 1)}s`, (v) => { a.fadeOut = v; }, 0),
    ]; } },
    filter: { title: 'Bộ lọc', build: () => { const c = selClip(); return [filterChips(c),
      ...(c.filter !== 'goc' ? [slider('Cường độ', c.amount, 0, 1, .05, pct, (v) => { c.amount = v; }, 1)] : []),
      ...(P.clips.length > 1 ? [link('Dùng cho mọi đoạn', () => { for (const x of P.clips) { x.filter = c.filter; x.amount = c.amount; } commit(); toast('Đã áp dụng cho mọi đoạn.'); })] : []),
    ]; } },
    adjust: { title: 'Chỉnh màu', build: () => { const c = selClip(); return [
      ...[['Độ sáng', 'b', -1], ['Tương phản', 'c', -1], ['Đậm màu', 's', -1], ['Ấm, lạnh', 'w', -1], ['Hồng, xanh', 't', -1], ['Phai màu', 'f', 0], ['Tối góc', 'v', 0]]
        .map(([n, k, lo]) => slider(n, (c.adj[k] || 0) * 2, lo, 1, .02, (v) => Math.round(v * 100), (v) => { c.adj[k] = v / 2; }, 0)),
      link('Đưa về ban đầu', () => { c.adj = {}; commit(); drawPanel(); }),
    ]; } },
    trans: { title: 'Chuyển cảnh', build: transPanel, head: () => {
      const c = selClip();
      if (P.clips.length < 3 || P.clips.indexOf(c) === P.clips.length - 1) return null;
      return link('Áp dụng hết', () => { for (const x of P.clips) x.trans = { ...c.trans }; commit(); toast(c.trans.type === 'none' ? 'Đã bỏ chuyển cảnh ở mọi chỗ nối.' : `Đã dùng ${Trans.name(c.trans.type)} cho mọi chỗ nối.`); });
    } },
    move: { title: 'Nhịp chuyển động', build: () => { const o = find(sel); const keys = o.keys || [];
      const clear = link('Xóa hết mốc', () => { syncPose(); delete o.keys; live = null; commit(); closePanel(); drawTools(); toast('Đã xóa mốc. Hình giữ nguyên như ở vạch giữa.'); });
      if (keys.length < 2) return [el('p', 'note', { textContent: 'Cần ít nhất hai mốc. Đưa vạch giữa tới chỗ khác rồi phóng to hoặc kéo hình, app tự đặt mốc thứ hai.' }), clear];
      const t = keyTime(o, sel.type);
      let i = keys.findIndex((k, n) => n === keys.length - 1 || keys[n + 1].t > t + keySlack(o, sel.type));
      i = Math.min(Math.max(0, i), keys.length - 2);
      return [el('p', 'note', { textContent: `Từ mốc ${i + 1} đến mốc ${i + 2}` }), chips(Render.EASES, keys[i].ease, (id) => { keys[i].ease = id; commit(); }), clear];
    } },
    zoom: { title: 'Phóng to, dời khung', build: () => { const c = selClip(); const m = media.get(c.media); const f = Render.frameSize(P.ratio, 720);
      const w = c.rot % 180 ? m.h : m.w; const h = c.rot % 180 ? m.w : m.h;
      const fill = Math.max(f.w / w, f.h / h) / Math.min(f.w / w, f.h / h);
      return [chips([{ id: 1, name: 'Vừa khung' }, { id: fill, name: 'Lấp đầy khung' }], Math.abs(c.scale - fill) < .001 ? fill : c.scale, (v) => { Object.assign(c, { scale: v, x: 0, y: 0 }); commit(); }),
        slider('Phóng to', c.scale, .2, 6, .01, pct, (v) => { c.scale = v; }, 1)];
    } },
    font: { title: 'Kiểu chữ', build: () => { const l = find(sel); const r = chips(Render.FONTS, l.font, (id) => { l.font = id; commit(); Render.loadFonts(P).then(() => { dirty = true; }); });
      [...r.children].forEach((b, i) => { b.style.font = Render.fontCss(Render.FONTS[i].id, 16); });
      return [r, chips([['outline', 'Viền'], ['box', 'Nền'], ['shadow', 'Đổ bóng'], ['neon', 'Phát sáng'], ['plain', 'Trơn']].map(([id, name]) => ({ id, name })), l.fx ? '' : l.style, (id) => { const k = l.fx; if (k) { l.color = k.box?.c || (l.color === '#ffffff' && k.glow?.c) || l.color; delete l.fx; } l.style = id; commit(); })];
    } },
    color: { title: 'Màu', build: colorPanel },
    anim: { title: 'Hiệu ứng xuất hiện', build: () => { const l = find(sel); return [chips([['none', 'Không'], ['fade', 'Hiện dần'], ['up', 'Trượt lên'], ['zoom', 'Bật ra'], ['pulse', 'Nhịp đập'], ...(l.type === 'text' ? [['type', 'Đánh máy']] : [])].map(([id, name]) => ({ id, name })), l.anim, (id) => { l.anim = id; commit(); })]; } },
    align: { title: 'Căn chỉnh', build: () => { const l = find(sel);
      const put = (ax, side) => () => {
        const e = extent(l);
        const size = ax === 'x' ? view.width : view.height;
        const h = ax === 'x' ? e.hx : e.hy;
        const t = side === 0 ? size / 2 : side < 0 ? marginPx() + h : size - marginPx() - h;
        l[ax] = clamp(t / size, 0, 1);
        flash(l);
      };
      const mk = (name, fn) => el('button', 'chip', { type: 'button', textContent: name, onclick: () => { fn(); commit(); } });
      return [row(mk('Giữa khung', () => { l.x = l.y = .5; flash(l); }), mk('Đặt thẳng', () => { l.rot = 0; flash(l); }), mk('Giữa ngang', put('x', 0)), mk('Giữa dọc', put('y', 0))),
        row(mk('Sát trái', put('x', -1)), mk('Sát phải', put('x', 1)), mk('Sát trên', put('y', -1)), mk('Sát dưới', put('y', 1)))];
    } },
    look: { title: 'Cỡ, độ mờ', build: () => { const l = find(sel); return [
      slider('Cỡ', l.size, .02, l.type === 'text' ? .4 : 1.5, .005, pct, (v) => { l.size = v; flash(l); }),
      slider('Độ rõ', l.opacity, .1, 1, .05, pct, (v) => { l.opacity = v; }, 1),
      slider('Xoay', Math.round(l.rot * 180 / Math.PI), -180, 180, 1, (v) => `${v}°`, (v) => { l.rot = Math.abs(v) <= 3 ? 0 : v * Math.PI / 180; flash(l); }, 0),
    ]; } },
  };
  function openPanel(p) { pause(); closeOrder(); panel = p; $('panel').hidden = false; $('dockMain').inert = true; drawPanel(); }
  function drawPanel() { if (ty) { drawTyper(); return; } if (panel) { $('panelTitle').textContent = panel.title; $('panelHead').replaceChildren(...[panel.head?.()].filter(Boolean)); $('panelBody').replaceChildren(...panel.build()); for (const x of $('panelBody').querySelectorAll('.scroller > .on')) { const p = x.parentElement; p.scrollLeft = x.offsetLeft - p.offsetLeft - (p.clientWidth - x.offsetWidth) / 2; } } }
  function closePanel() { stopPick(); mixing = null; if (!panel) return; panel = null; $('panel').hidden = true; $('dockMain').inert = false; }

  /* ---------- Bản APK Android: lưu và chia sẻ qua cầu nối của vỏ app ---------- */
  const APK = window.AndroidBridge || null;
  // Bản APK chạy không cần mạng, không có website để quay về.
  if (APK) for (const a of document.querySelectorAll('.to-site')) a.hidden = true;
  const toBase64 = (blob) => new Promise((ok, fail) => { const f = new FileReader(); f.onload = () => ok(f.result.slice(f.result.indexOf(',') + 1)); f.onerror = () => fail(f.error); f.readAsDataURL(blob); });
  async function apkSave() {
    if (result.saved) return true;
    if (result.saving) return false;
    result.saving = true;
    const { file } = result;
    const label = $('exSave').textContent;
    const info = result.info ||= $('exResult').textContent;
    const need = (r) => { if (r !== 'ok') throw new Error(r); };
    try {
      need(APK.saveBegin(file.name, file.type));
      const N = 1536 * 1024;
      for (let i = 0; i < file.size; i += N) {
        need(APK.saveChunk(await toBase64(file.slice(i, i + N))));
        $('exSave').textContent = `Đang lưu ${Math.round(Math.min(1, (i + N) / file.size) * 100)}%`;
      }
      need(APK.saveEnd());
      result.saved = true;
      $('exSave').textContent = 'Đã lưu vào máy';
      $('exResult').textContent = `${info} Đã lưu vào thư viện, album MocNhienVideo.`;
    } catch (e) {
      APK.saveAbort();
      $('exSave').textContent = label;
      $('exResult').textContent = e.message;
    }
    result.saving = false;
    return !!result.saved;
  }

  /* ---------- Xuất video ---------- */
  const dlg = $('dlgExport');
  const exView = (id) => { for (const x of ['exSetup', 'exRun', 'exDone', 'exFail']) $(x).hidden = x !== id; };
  const radio = (n) => +dlg.querySelector(`input[name=${n}]:checked`).value;
  let abort = null;
  let result = null;
  function exInfo() {
    const { w, h } = Render.frameSize(P.ratio, radio('short'));
    const mb = lay.total * (Exporter.rate(w, h, radio('fps')) + 160000) / 8e6;
    $('exInfo').textContent = `${w} × ${h}, dài ${fmt(lay.total)}, tối đa khoảng ${mb < 10 ? dec(mb, 1) : Math.round(mb)} MB`;
    // Nói thật khi chọn cỡ lớn hơn video gốc: file nặng hơn chứ không nét hơn.
    const src = Math.max(...P.clips.map((c) => { const m = media.get(c.media); return m.kind === 'image' ? 1e4 : Math.min(m.w, m.h); }));
    const name = radio('short') >= 2160 ? '4K' : '2K';
    const note = radio('short') <= 1080 ? '' : src < radio('short') * .9 ? `Video gốc chỉ ${src}p nên bản ${name} nặng hơn mà hình không nét thêm, riêng chữ và logo sẽ sắc hơn.` : `Bản ${name} xuất lâu hơn 1080p nhiều. Nên cắm sạc và để máy thoáng.`;
    $('exNote').textContent = note;
    $('exNote').hidden = !note;
  }
  function freeResult() { if (result) { $('exVideo').removeAttribute('src'); $('exVideo').load(); URL.revokeObjectURL(result.url); result = null; } }
  /** Khóa cỡ 2K, 4K nếu máy không nén được. */
  async function exSizes() {
    if (!Exporter.supported()) return;
    const { ratio } = P;
    const fps = radio('fps');
    for (const short of [2160, 1440]) {
      const { w, h } = Render.frameSize(ratio, short);
      const how = await Exporter.plan(w, h, fps).catch(() => null);
      if (ratio !== P.ratio || fps !== radio('fps')) return;
      const i = dlg.querySelector(`input[name=short][value="${short}"]`);
      i.disabled = !how?.mp4;
      i.nextElementSibling.lastElementChild.textContent = i.disabled ? 'Máy không hỗ trợ' : short === 2160 ? 'Siêu nét' : 'Rất nét';
      if (i.disabled && i.checked) { dlg.querySelector('input[name=short][value="1080"]').checked = true; exInfo(); }
    }
  }
  $('btnExport').onclick = () => { pause(); closePanel(); exView('exSetup'); exInfo(); dlg.showModal(); exSizes(); };
  dlg.addEventListener('change', (e) => { exInfo(); if (e.target.name === 'fps') exSizes(); });
  dlg.addEventListener('cancel', (e) => { if (abort) e.preventDefault(); });
  dlg.addEventListener('close', () => { freeResult(); dirty = true; });
  $('exClose').onclick = $('exBack').onclick = () => dlg.close();
  $('exRetry').onclick = () => exView('exSetup');
  $('exCancel').onclick = () => abort?.abort();
  $('exStart').onclick = async () => {
    abort = new AbortController();
    exView('exRun');
    APK?.keepAwake(true);
    const progress = (p, msg) => { $('exBar').value = p; $('exPct').textContent = pct(p); $('exMsg').textContent = msg; };
    try {
      for (const s of slots) { s.v.removeAttribute('src'); s.v.load(); s.clip = s.media = null; } // nhường bộ giải mã cho lúc xuất
      const r = await Exporter.run({ proj: structuredClone(P), media, short: radio('short'), fps: radio('fps'), onProgress: progress, signal: abort.signal });
      const d = new Date();
      const z = (n) => String(n).padStart(2, '0');
      const name = `MocNhienVideo-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.${r.ext}`;
      result = { url: URL.createObjectURL(r.blob), file: new File([r.blob], name, { type: r.blob.type }) };
      $('exVideo').src = result.url;
      $('exSave').href = result.url;
      $('exSave').download = name;
      $('exResult').textContent = `${r.w} × ${r.h}, ${fmt(r.dur)}, ${dec(r.blob.size / 1e6, 1)} MB.`
        + (r.ext === 'webm' ? ' Trình duyệt này chỉ xuất được định dạng WebM; muốn có MP4 hãy dùng Chrome.' : '')
        + (r.failed ? ` Có ${r.failed} đoạn không đọc được tiếng nên bị mất tiếng.` : '');
      $('exSave').textContent = APK ? 'Lưu vào thư viện' : 'Tải về máy';
      if (APK) $('exShare').textContent = 'Chia sẻ';
      $('exShare').hidden = !APK && !(navigator.canShare && navigator.canShare({ files: [result.file] }));
      exView('exDone');
      if (doc) { doc.exported = Date.now(); Draft.put(); }
    } catch (e) {
      if (e.canceled) exView('exSetup');
      else { console.error(e); $('exErr').textContent = e.message || 'Có lỗi khi xuất video.'; exView('exFail'); }
    }
    abort = null;
    APK?.keepAwake(false);
  };
  $('exSave').onclick = (e) => { if (APK) { e.preventDefault(); apkSave(); } };
  $('exShare').onclick = () => (APK ? apkSave().then((ok) => { if (ok) APK.share(); }) : navigator.share({ files: [result.file] }).catch((e) => { if (e.name !== 'AbortError') toast('Máy không mở được bảng chia sẻ. Hãy dùng nút Tải về máy.'); }));
  window.addEventListener('beforeunload', (e) => { if (abort) e.preventDefault(); });

  /* ---------- Nút bấm chung ---------- */
  const browse = () => $('fileMedia').click();
  const pickMedia = () => { if (!$('busy').hidden) return; pause(); if (Gallery.available) Gallery.open({ first: !P.clips.length, pick: browse, browse }); else browse(); };
  $('btnPick').onclick = $('btnAdd').onclick = pickMedia;
  for (const [id, fn] of [['fileMedia', (f) => addMedia(f)], ['fileAudio', (f) => addAudio(f[0])], ['fileLogo', (f) => addLogo(f[0])]]) $(id).onchange = (e) => { const f = [...e.target.files]; e.target.value = ''; fn(f); };
  $('btnPlay').onclick = () => (playing ? pause() : play());
  /* ---------- Xem toàn màn hình ---------- */
  const isFull = () => document.body.classList.contains('full');
  const wide = () => { const f = Render.frameSize(P.ratio, 720); return f.w > f.h; };
  let fill = false; // lấp kín màn hình (cắt bớt mép) thay vì thấy trọn khung
  let fsTimer = 0;
  function fsShow(on = true) {
    clearTimeout(fsTimer);
    $('fs').classList.toggle('off', !on);
    if (on) fsTimer = setTimeout(() => { if (playing) fsShow(false); }, 2600);
  }
  /** Máy không tự xoay được (iPhone, trình duyệt chặn): xoay hình bằng CSS để video ngang vẫn đầy màn hình. */
  function turnView() {
    document.body.classList.toggle('turn', isFull() && !APK?.fullscreen && wide() && innerHeight > innerWidth && matchMedia('(pointer: coarse)').matches);
    resizeView();
  }
  function full(on) {
    if (on === isFull()) return;
    holdT = performance.now() + 1000;
    document.body.classList.toggle('full', on);
    $('fs').hidden = !on;
    $('toast').hidden = true;
    for (const q of ['.top', '.transport', '#dock']) document.querySelector(q).inert = on;
    if (APK?.fullscreen) APK.fullscreen(on, on && wide());
    else if (on) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.(wide() ? 'landscape' : 'portrait')).catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    fsShow(on);
    turnView();
  }
  function setFill(on) {
    fill = on;
    try { localStorage.setItem('mn-video-fill', on ? '1' : ''); } catch (e) { /* trình duyệt chặn lưu */ }
    $('fsFill').textContent = on ? 'Trọn khung' : 'Lấp đầy';
    resizeView();
  }
  try { setFill(!!localStorage.getItem('mn-video-fill')); } catch (e) { /* dùng mặc định */ }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) full(false); });
  window.addEventListener('resize', turnView);
  $('btnFull').onclick = () => { closePanel(); closeOrder(); sel = null; refresh(); full(true); };
  $('fsBack').onclick = $('fsExit').onclick = () => full(false);
  $('fsPlay').onclick = () => { if (playing) pause(); else play(); fsShow(); };
  $('fsFill').onclick = () => { setFill(!fill); fsShow(); };
  $('fsBar').oninput = () => { pause(); T = clamp(+$('fsBar').value, 0, lay.total); dirty = true; fsShow(); };
  // Chạm vào hình: hiện hoặc ẩn các nút.
  $('stage').addEventListener('click', (e) => { if (isFull() && !e.target.closest('#fs button, #fs input')) fsShow($('fs').classList.contains('off')); });
  $('btnKey').onclick = toggleKey;
  $('btnEase').onclick = () => openPanel(Panels.move);
  $('btnUndo').onclick = () => travel(-1);
  $('btnRedo').onclick = () => travel(1);
  $('btnDone').onclick = () => { closePanel(); drawTools(); };
  const zoom = (k) => { pps = clamp(pps * k, 6, 300); drawTimeline(); tl.scrollLeft = T * pps; dirty = true; };
  $('btnZoomIn').onclick = () => zoom(1.5);
  $('btnZoomOut').onclick = () => zoom(1 / 1.5);

  /* ---------- Trang đầu: các bản nháp ---------- */
  function reset(p = blank()) {
    for (const s of slots) { s.v.removeAttribute('src'); s.v.load(); s.clip = s.media = null; }
    P = p; T = 0; sel = null; hist = [JSON.stringify(P)]; hi = 0;
    syncTunes();
  }
  async function goHome() {
    if (!$('busy').hidden) return;
    pause(); closePanel(); closeOrder(); full(false);
    busy('Đang lưu bản nháp…');
    await Promise.all([...Draft.pending]);
    reset();
    for (const m of media.values()) URL.revokeObjectURL(m.url);
    media.clear();
    doc = null;
    changed(); refresh();
    await Draft.tx('kv', 'readwrite', (o) => o.delete('cur')).catch(() => {});
    await Home.show();
    busy(null);
    toast('Bản nháp đã được lưu.');
    Draft.sweep().catch(() => {});
  }
  async function openDraft(id, msg) {
    busy('Đang mở bản nháp…');
    try {
      const d = await Draft.read(id);
      if (d?.lost && !d.p.clips.length) { busy(null); toast('Video của bản nháp này không còn trong app nên không mở được.', 5000); return false; }
      if (!d || !d.p.clips.length) throw new Error('empty');
      reset(d.p);
      doc = d.rec;
      changed(); refresh();
      Draft.tx('kv', 'readwrite', (o) => o.put(id, 'cur')).catch(() => {});
      Render.loadFonts(P).then(() => { dirty = true; });
      if (d.lost) toast(`Có ${d.lost} file không còn trong máy nên đã được bỏ ra khỏi dự án.`, 6000); else if (msg) toast(msg);
    } catch (e) { console.warn(e); toast('Chưa mở được bản nháp này. Bản nháp vẫn còn, hãy thử lại.', 5000); }
    busy(null);
    return P.clips.length > 0;
  }
  const mb = (n) => (n >= 1e9 ? `${dec(n / 1e9, 1)} GB` : n >= 1e7 ? `${Math.round(n / 1e6)} MB` : `${dec(n / 1e6, 1)} MB`);
  const two = (n) => String(n).padStart(2, '0');
  const Home = {
    list: [], picking: false, chosen: new Set(),
    async show() {
      try { this.list = (await Draft.all()).sort((a, b) => b.t - a.t); } catch (e) { this.list = []; }
      this.picking = false;
      this.chosen.clear();
      this.draw();
    },
    pick(on) { this.picking = on; this.chosen.clear(); this.draw(); },
    label(r) { const d = new Date(r.t); return r.name || `Ngày ${two(d.getDate())}/${two(d.getMonth() + 1)}, ${two(d.getHours())}:${two(d.getMinutes())}`; },
    draw() {
      const n = this.list.length;
      $('empty').classList.toggle('home', n > 0);
      $('drafts').hidden = !n;
      $('btnPick').textContent = n ? 'Dự án mới' : 'Chọn video hoặc ảnh';
      $('dCount').textContent = `${n} bản nháp`;
      $('dPick').textContent = this.picking ? 'Thôi' : 'Chọn';
      $('dDel').hidden = !this.picking;
      $('dDel').disabled = !this.chosen.size;
      $('dDel').textContent = this.chosen.size ? `Xóa ${this.chosen.size} bản nháp` : 'Chạm vào bản nháp cần xóa';
      const files = Object.assign({}, ...this.list.map((r) => r.files));
      $('dSize').textContent = `Các bản nháp đang chiếm ${mb(Object.values(files).reduce((a, b) => a + b, 0))} trong app. Gỡ app sẽ mất bản nháp.`;
      $('dGrid').replaceChildren(...this.list.map((r) => {
        const d = new Date(r.t);
        const box = el('div', `draft${this.chosen.has(r.id) ? ' on' : ''}`);
        const b = el('button', 'draft-open', { type: 'button' });
        const pic = el('span', 'draft-pic');
        if (r.cover) pic.append(el('img', '', { src: r.cover, alt: '' })); else pic.innerHTML = svg('image');
        pic.append(el('small', '', { textContent: fmt(r.dur).split(',')[0] }));
        if (r.exported) pic.append(el('em', '', { textContent: r.t > r.exported ? 'Đã sửa, chưa xuất lại' : 'Đã xuất' }));
        const size = Object.values(r.files).reduce((x, y) => x + y, 0);
        b.append(pic, el('strong', '', { textContent: this.label(r) }), el('span', 'draft-info', { textContent: `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}${size ? `, ${mb(size)}` : ''}` }));
        if (this.picking) b.setAttribute('aria-pressed', this.chosen.has(r.id));
        b.onclick = () => {
          if (!this.picking) return openDraft(r.id);
          if (!this.chosen.delete(r.id)) this.chosen.add(r.id);
          return this.draw();
        };
        box.append(b);
        if (!this.picking) {
          const more = el('button', 'draft-more', { type: 'button', innerHTML: svg('more') });
          more.setAttribute('aria-label', `Tùy chọn cho ${this.label(r)}`);
          more.onclick = () => this.menu(r);
          box.append(more);
        }
        return box;
      }));
    },
    async menu(r) {
      const dlg = $('dlgDraft');
      $('draftName').value = r.name;
      $('draftName').placeholder = this.label(r);
      await ask(dlg);
      const name = $('draftName').value.trim();
      const put = (x) => Draft.tx('kv', 'readwrite', (o) => o.put(x, `p:${x.id}`));
      try {
        if (dlg.returnValue === 'ok') await put({ ...r, name });
        else if (dlg.returnValue === 'copy') { await put({ ...r, id: uid(), name: `${this.label(r)} (bản sao)`, t: Date.now(), exported: 0 }); toast('Đã nhân bản.'); } else if (dlg.returnValue === 'del') return this.remove([r.id]);
        else return undefined;
      } catch (e) { toast('Không lưu được: bộ nhớ máy gần đầy.', 5000); }
      return this.show();
    },
    async remove(ids) {
      $('delText').textContent = ids.length > 1 ? `Xóa ${ids.length} bản nháp?` : 'Xóa bản nháp này?';
      if (!await ask($('dlgDel'))) return;
      await Draft.tx('kv', 'readwrite', (o) => { for (const id of ids) o.delete(`p:${id}`); }).catch(() => toast('Chưa xóa được, hãy thử lại.'));
      await this.show();
      Draft.sweep().catch(() => {});
    },
  };
  $('btnHome').onclick = goHome;
  $('dPick').onclick = () => Home.pick(!Home.picking);
  $('dDel').onclick = () => Home.remove([...Home.chosen]);

  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('resize', () => { holdT = Math.max(holdT, performance.now() + 300); if (P.clips.length) refresh(); });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => { e.preventDefault(); const f = [...e.dataTransfer.files]; const a = f.filter((x) => kindOf(x) === 'audio'); if (a.length && P.clips.length) addAudio(a[0]); const v = f.filter((x) => kindOf(x) !== 'audio'); if (v.length) addMedia(v); });
  window.addEventListener('keydown', (e) => {
    if (!P.clips.length || document.querySelector('dialog[open]') || ty || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Escape' && ord.open) closeOrder(); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (playing) pause(); else play(); } else if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); travel(e.shiftKey ? 1 : -1); } else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); travel(1); } else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) remove(); else if (e.key.toLowerCase() === 's' && !mod) split(); else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); pause(); T = clamp(T + (e.key === 'ArrowLeft' ? -1 : 1) / 30, 0, lay.total); dirty = true; } else if (e.key === 'Escape') { if (isFull()) full(false); else select(null); }
  });
  /** Nút Quay lại của Android (khi đóng gói APK). */
  window.__back = () => { if (!$('busy').hidden) return true; const d = document.querySelector('dialog[open]'); if (d) { if (!abort) d.close(); return true; } if (isFull()) { full(false); return true; } if (picking) { stopPick(); return true; } if (ty) { endText(true); return true; } if (ord.open) { closeOrder(); return true; } if (panel) { closePanel(); drawTools(); return true; } if (sel) { select(null); return true; } if (P.clips.length) { goHome(); return true; } if (Home.picking) { Home.pick(false); return true; } return false; };

  /* ---------- Cài app, chạy offline, mở lại dự án ---------- */
  // Nút cài luôn hiện, không chờ trình duyệt cho phép: nhiều máy không bao giờ tự mời cài.
  let installEvt = null;
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  $('btnInstall').hidden = !!APK || matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('inHome').hidden = false; });
  window.addEventListener('appinstalled', () => { installEvt = null; $('inHome').hidden = true; if ($('dlgInstall').open) $('dlgInstall').close(); toast('Đã cài app. Mở từ màn hình chính của máy.'); });
  const askInstall = async () => { const e = installEvt; installEvt = null; $('inHome').hidden = true; await e.prompt(); };
  $('btnInstall').onclick = () => {
    if (!android && !ios && installEvt) { askInstall(); return; }
    $('inAndroid').hidden = !android;
    $('inIos').hidden = !ios;
    $('inPc').hidden = android || ios;
    $('inOther').hidden = !/FBAN|FBAV|FB_IAB|Instagram|Zalo|TikTok|musical_ly|Line\/|; wv\)/.test(ua);
    $('dlgInstall').showModal();
  };
  $('inHome').onclick = askInstall;
  if (!APK && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register(`sw.js?v=${document.documentElement.dataset.v}`).catch(() => {});
  navigator.storage?.persist?.().catch(() => {});

  Render.loadFonts(null).then(() => { dirty = true; });
  (async () => {
    busy('Đang mở…');
    try {
      await Draft.migrate();
      const id = await Draft.tx('kv', 'readonly', (o) => o.get('cur'));
      await Home.show();
      // App bị đóng giữa chừng: mở lại đúng dự án đang làm.
      if (id && Home.list.some((r) => r.id === id)) await openDraft(id, 'Đã mở lại dự án đang làm dở.');
      Draft.sweep().catch(() => {});
    } catch (e) { console.warn(e); }
    busy(null);
  })();
})();
