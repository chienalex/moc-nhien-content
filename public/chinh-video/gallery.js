/* Mộc Nhiên Video — thư viện trong app (bản APK): tự nhận diện video dọc, video ngang, ảnh để lọc và chọn nhanh.
   Danh sách và ảnh nhỏ do vỏ Android trả về qua các địa chỉ nội bộ /media/… */
const Media = (() => {
  /** Hướng khung hình: 'doc' (dọc), 'ngang', 'vuong'. */
  const shape = (w, h) => (!w || !h ? '' : w / h > 1.05 ? 'ngang' : w / h < .95 ? 'doc' : 'vuong');
  const NAMES = { doc: 'dọc', ngang: 'ngang', vuong: 'vuông' };

  /** Đếm theo loại: "2 video dọc, 1 video ngang, 3 ảnh". Mỗi mục là {kind: 'video' | 'image', w, h}. */
  function summary(list) {
    const vid = list.filter((x) => x.kind === 'video');
    const out = ['doc', 'ngang', 'vuong'].map((s) => [vid.filter((x) => shape(x.w, x.h) === s).length, `video ${NAMES[s]}`]);
    out.push([vid.filter((x) => !shape(x.w, x.h)).length, 'video'], [list.filter((x) => x.kind === 'image').length, 'ảnh']);
    return out.filter(([n]) => n).map(([n, t]) => `${n} ${t}`).join(', ');
  }

  /** Khung hợp nhất với số đông. Có video thì tính theo video, không thì theo ảnh; bằng nhau thì theo mục đầu tiên. */
  function bestRatio(list) {
    const vids = list.filter((x) => x.kind === 'video' && x.w && x.h);
    const use = vids.length ? vids : list.filter((x) => x.w && x.h);
    if (!use.length) return '9:16';
    const n = {};
    for (const x of use) { const s = shape(x.w, x.h); n[s] = (n[s] || 0) + 1; }
    const top = Math.max(...Object.values(n));
    const m = use.find((x) => n[shape(x.w, x.h)] === top);
    const r = m.w / m.h;
    return r > 1.05 ? '16:9' : r >= .95 ? '1:1' : r > .77 ? '4:5' : r > .7 ? '3:4' : '9:16';
  }
  return { shape, summary, bestRatio };
})();

const Gallery = (() => {
  const $ = (id) => document.getElementById(id);
  const APK = window.AndroidBridge;
  const available = !!(APK && APK.setPicks);
  if (!available) return { available };

  const TABS = [['all', 'Tất cả'], ['doc', 'Video dọc'], ['ngang', 'Video ngang'], ['vuong', 'Video vuông'], ['anh', 'Ảnh']];
  const PAGE = 120;
  let items = [];
  let tab = 'all';
  let picked = [];
  let shown = 0;
  let access = 'none';
  let done = { pick() {}, browse() {} };
  let run = 0;

  const key = (o) => `${o.k}:${o.id}`;
  const type = (o) => (o.k === 'i' ? 'anh' : Media.shape(o.w, o.h));
  const asMedia = (o) => ({ kind: o.k === 'v' ? 'video' : 'image', w: o.w, h: o.h });
  const inAlbum = () => { const a = $('gAlbum').value; return a ? items.filter((o) => o.album === a.slice(1)) : items; };
  const list = () => inAlbum().filter((o) => tab === 'all' || type(o) === tab);
  const len = (s) => { const x = Math.max(1, Math.round(s)); return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };

  const btn = (cls, text, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.onclick = fn; return b; };
  const image = (o) => {
    const im = new Image();
    im.alt = '';
    im.loading = 'lazy';
    im.onerror = () => im.remove();
    // Ảnh nhỏ đã được xoay đúng chiều: dùng để sửa lại nếu thông tin trong máy ghi sai.
    im.onload = () => {
      const s = Media.shape(im.naturalWidth, im.naturalHeight);
      if (s !== Media.shape(o.w, o.h)) { o.w = im.naturalWidth; o.h = im.naturalHeight; o.sure = true; remember(o); mark(o); later(); }
    };
    im.src = `/media/thumb/${o.k}/${o.id}`;
    return im;
  };

  let timer;
  const later = () => { clearTimeout(timer); timer = setTimeout(() => { drawTabs(); drawFoot(); }, 150); };

  function mark(o) {
    const b = $('gGrid').querySelector(`[data-k="${key(o)}"]`);
    if (!b) return;
    const i = picked.indexOf(o);
    const kind = type(o);
    b.classList.toggle('on', i >= 0);
    b.setAttribute('aria-pressed', i >= 0);
    const word = o.k === 'i' ? 'Ảnh' : { doc: 'Video dọc', ngang: 'Video ngang', vuong: 'Video vuông' }[kind] || 'Video';
    b.setAttribute('aria-label', o.k === 'i' ? word : `${word}, dài ${len(o.dur)}`);
    const sh = b.querySelector('.shape');
    if (sh) sh.className = `shape ${kind}`;
    b.querySelector('b')?.remove();
    if (i >= 0) { const n = document.createElement('b'); n.textContent = i + 1; b.append(n); }
  }

  function cell(o) {
    const b = btn('g-it', '', () => {
      const i = picked.indexOf(o);
      if (i >= 0) picked.splice(i, 1); else picked.push(o);
      mark(o);
      picked.forEach(mark);
      drawFoot();
    });
    b.dataset.k = key(o);
    b.append(image(o));
    if (o.k === 'v') {
      const bar = document.createElement('span');
      bar.className = 'g-bar';
      const t = document.createElement('span');
      t.textContent = len(o.dur);
      const s = document.createElement('i');
      s.className = 'shape';
      bar.append(t, s);
      b.append(bar);
    }
    return b;
  }

  function more() {
    const next = list().slice(shown, shown + PAGE);
    $('gGrid').append(...next.map(cell));
    next.forEach(mark);
    shown += next.length;
  }
  function drawGrid() {
    shown = 0;
    $('gGrid').replaceChildren();
    $('gBody').scrollTop = 0;
    more();
    const note = $('gNote');
    note.replaceChildren();
    const say = (t) => { const p = document.createElement('p'); p.textContent = t; note.append(p); };
    if (access === 'none') {
      say('Cho phép app xem video và ảnh trong máy để tự chia thành video dọc, video ngang và ảnh. Không có gì được gửi ra ngoài.');
      note.append(btn('btn-primary', 'Cho phép', () => APK.askAccess()));
      say('Nếu bấm mà không thấy gì hiện ra: vào Cài đặt, Ứng dụng, Mộc Nhiên Video, Quyền để bật.');
    } else {
      if (!shown) say(tab === 'all' ? 'Chưa có video hay ảnh nào.' : `Không có ${TABS.find((x) => x[0] === tab)[1].toLowerCase()} nào ở đây.`);
      if (access === 'some') { say('App chỉ thấy những file bạn đã cho phép.'); note.append(btn('btn-ghost', 'Cho xem thêm', () => APK.askAccess())); }
    }
  }
  function drawTabs() {
    const all = inAlbum();
    const n = { all: all.length };
    for (const o of all) { const t = type(o); n[t] = (n[t] || 0) + 1; }
    const x = $('gTabs').scrollLeft;
    $('gTabs').replaceChildren(...TABS.filter(([id]) => id !== 'vuong' || n.vuong || tab === 'vuong').map(([id, name]) => {
      const b = btn(`chip${id === tab ? ' on' : ''}`, name, () => { tab = id; drawTabs(); drawGrid(); });
      const c = document.createElement('small');
      c.textContent = n[id] || 0;
      b.append(c);
      b.setAttribute('aria-pressed', id === tab);
      return b;
    }));
    $('gTabs').scrollLeft = x;
  }
  function drawFoot() {
    const m = picked.map(asMedia);
    $('gSum').textContent = picked.length ? `Đã chọn ${Media.summary(m)}${done.first ? `. Khung tự chọn: ${Media.bestRatio(m)}` : ''}` : 'Chạm để chọn, theo thứ tự muốn ghép';
    $('gOk').disabled = !picked.length;
    $('gPicked').replaceChildren(...picked.map((o) => {
      const b = btn('g-it', '', () => { picked.splice(picked.indexOf(o), 1); mark(o); picked.forEach(mark); drawFoot(); });
      b.setAttribute('aria-label', 'Bỏ chọn');
      b.append(image(o));
      return b;
    }));
  }

  /* Máy Android cũ không ghi sẵn góc xoay của video: đọc từng file ở nền rồi nhớ lại cho lần sau. */
  const memo = (() => { try { return JSON.parse(localStorage.getItem('huong-video')) || {}; } catch (e) { return {}; } })();
  function remember(o) { if (o.k !== 'v') return; memo[`${o.id}-${o.t}`] = [o.w, o.h]; try { localStorage.setItem('huong-video', JSON.stringify(memo)); } catch (e) { /* đầy bộ nhớ: lần sau đọc lại */ } }
  async function resolveShapes(id) {
    for (const o of items) { const m = !o.sure && memo[`${o.id}-${o.t}`]; if (m) { [o.w, o.h] = m; o.sure = true; } }
    const todo = items.filter((o) => o.k === 'v' && !o.sure);
    let changedTab = false;
    await Promise.all([0, 1, 2].map(async () => {
      while (todo.length && id === run) {
        const o = todo.shift();
        try { const r = await (await fetch(`/media/info/v/${o.id}`)).json(); if (r.w && r.h) { o.w = r.w; o.h = r.h; o.sure = true; remember(o); mark(o); changedTab = true; later(); } } catch (e) { /* file hỏng */ }
      }
    }));
    if (id === run && changedTab && tab !== 'all' && $('dlgGallery').open) { const y = $('gBody').scrollTop; drawGrid(); $('gBody').scrollTop = y; }
  }

  async function load() {
    const id = ++run;
    access = APK.access();
    items = [];
    if (access !== 'none') {
      $('gNote').textContent = 'Đang mở thư viện…';
      try { items = await (await fetch('/media/list')).json(); } catch (e) { console.warn(e); }
      if (id !== run) return;
      items.sort((a, b) => b.t - a.t);
    }
    const old = $('gAlbum').value;
    const count = new Map();
    for (const o of items) if (o.album) count.set(o.album, (count.get(o.album) || 0) + 1);
    $('gAlbum').replaceChildren(new Option('Gần đây', ''), ...[...count].sort((a, b) => b[1] - a[1]).map(([a, n]) => new Option(`${a} (${n})`, `=${a}`)));
    $('gAlbum').value = old;
    if ($('gAlbum').selectedIndex < 0) $('gAlbum').value = '';
    const keep = picked.map(key);
    picked = keep.map((k) => items.find((o) => key(o) === k)).filter(Boolean);
    drawTabs(); drawGrid(); drawFoot();
    resolveShapes(id);
  }

  window.__mediaAccess = () => { if ($('dlgGallery').open) load(); };
  $('gBody').addEventListener('scroll', () => { const b = $('gBody'); if (b.scrollTop + b.clientHeight > b.scrollHeight - 800) more(); }, { passive: true });
  $('gAlbum').onchange = () => { drawTabs(); drawGrid(); };
  $('gBack').onclick = () => $('dlgGallery').close();
  $('gBrowse').onclick = () => { $('dlgGallery').close(); done.browse(); };
  $('gOk').onclick = () => { APK.setPicks(picked.map(key).join(',')); $('dlgGallery').close(); done.pick(); };
  $('dlgGallery').addEventListener('close', () => { run++; });

  /** opts: {first, pick(), browse()}; pick và browse đều bấm ô chọn file, pick nhận ngay các file đã chọn. */
  function open(opts) {
    done = opts;
    picked = [];
    tab = 'all';
    $('dlgGallery').showModal();
    load();
    if (access === 'none') APK.askAccess();
  }
  return { available, open };
})();
