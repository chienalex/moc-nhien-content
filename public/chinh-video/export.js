/* Mộc Nhiên Video — xuất video ngay trên máy: đọc từng khung hình, ghép, nén MP4 (H.264 + AAC) bằng chip của điện thoại. */
const Exporter = (() => {
  const SR = 48000;
  const canceled = () => Object.assign(new Error('Đã hủy'), { canceled: true });

  const supported = () => typeof VideoEncoder !== 'undefined' && typeof AudioData !== 'undefined';

  const loadScript = (src) => new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => { s.remove(); fail(new Error('Không tải được bộ nén tiếng')); };
    document.head.append(s);
  });

  let aacReady = false;
  async function ensureAac() {
    if (aacReady || await Mediabunny.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: SR, bitrate: 160000 })) return true;
    try {
      globalThis[Symbol.for('@mediabunny/aac-encoder:workerUrl')] = new URL('vendor/aac-encoder.worker.js', location.href).href;
      if (!globalThis.MediabunnyAacEncoder) await loadScript('vendor/aac-encoder.js');
      MediabunnyAacEncoder.registerAacEncoder();
      aacReady = true;
      return true;
    } catch (e) { console.warn(e); return false; }
  }

  /* ---------- Hình: đọc khung hình theo thứ tự ---------- */
  const once = (el, ev, ms) => new Promise((ok, fail) => {
    const timer = setTimeout(() => done(fail, new Error('Đọc video quá lâu')), ms);
    const good = () => done(ok);
    const bad = () => done(fail, new Error('Không đọc được video'));
    function done(fn, v) { clearTimeout(timer); el.removeEventListener(ev, good); el.removeEventListener('error', bad); fn(v); }
    el.addEventListener(ev, good);
    el.addEventListener('error', bad);
  });

  async function openClip(m, times, maxSide) {
    if (m.kind === 'image') {
      let one = { img: m.img, w: m.w, h: m.h };
      // Ảnh trong app được thu còn 2400 điểm cho nhẹ. Xuất 2K, 4K thì lấy lại ảnh gốc để nét hơn.
      if (maxSide > 2500 && Math.max(m.w, m.h) >= 2399) {
        try {
          const img = new Image();
          img.src = m.url;
          await img.decode();
          const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
          const big = document.createElement('canvas');
          big.width = Math.round(img.naturalWidth * k);
          big.height = Math.round(img.naturalHeight * k);
          big.getContext('2d').drawImage(img, 0, 0, big.width, big.height);
          one = { img: big, w: big.width, h: big.height };
        } catch (e) { console.warn(e); }
      }
      return { next: async () => one, close() { if (one.img !== m.img) one.img.width = one.img.height = 1; } };
    }
    const cv = document.createElement('canvas');
    const cx = cv.getContext('2d');
    const fit = (w, h) => {
      const k = Math.min(1, maxSide / Math.max(w, h));
      cv.width = Math.max(2, Math.round(w * k));
      cv.height = Math.max(2, Math.round(h * k));
    };
    const out = { img: cv, w: 0, h: 0 };

    let input;
    try {
      input = new Mediabunny.Input({ source: new Mediabunny.BlobSource(m.blob), formats: Mediabunny.ALL_FORMATS });
      const track = await input.getPrimaryVideoTrack();
      if (track && await track.canDecode()) {
        const it = new Mediabunny.VideoSampleSink(track).samplesAtTimestamps(times);
        return {
          async next() {
            const { value: s } = await it.next();
            if (s) {
              if (!out.w) { fit(s.displayWidth, s.displayHeight); out.w = cv.width; out.h = cv.height; }
              s.draw(cx, 0, 0, cv.width, cv.height);
              s.close();
            }
            return out;
          },
          close() { it.return?.().catch?.(() => {}); input.dispose?.(); },
        };
      }
    } catch (e) { console.warn('Chuyển sang cách đọc dự phòng:', e); }
    input?.dispose?.();

    // Dự phòng cho định dạng bộ giải mã không nhận: tua thẻ <video> tới từng khung hình.
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = m.url;
    v.load();
    if (v.readyState < 2) await once(v, 'loadeddata', 20000);
    fit(v.videoWidth, v.videoHeight);
    out.w = cv.width; out.h = cv.height;
    let k = 0;
    return {
      async next() {
        const t = times[k++];
        if (Math.abs(v.currentTime - t) > .001) { const p = once(v, 'seeked', 10000); v.currentTime = t; await p; }
        cx.drawImage(v, 0, 0, cv.width, cv.height);
        return out;
      },
      close() { v.removeAttribute('src'); v.load(); },
    };
  }

  /* ---------- Tiếng ---------- */
  /** Đọc tiếng từ giây a đến b. Trả về {sr, ch:[trái, phải]} hoặc null nếu không có tiếng. */
  async function readPcm(m, a, b) {
    let input;
    try {
      input = new Mediabunny.Input({ source: new Mediabunny.BlobSource(m.blob), formats: Mediabunny.ALL_FORMATS });
      const track = await input.getPrimaryAudioTrack();
      if (!track) return null;
      if (await track.canDecode()) {
        let sr = 0;
        let ch = null;
        for await (const { buffer, timestamp } of new Mediabunny.AudioBufferSink(track).buffers(a, b)) {
          if (!ch) { sr = buffer.sampleRate; const n = Math.ceil((b - a) * sr) + 1; ch = [new Float32Array(n), new Float32Array(n)]; }
          const at = Math.round((timestamp - a) * sr);
          for (let c = 0; c < 2; c++) {
            const d = buffer.getChannelData(Math.min(c, buffer.numberOfChannels - 1));
            const from = Math.max(0, -at);
            const to = Math.min(d.length, ch[c].length - at);
            if (to > from) ch[c].set(d.subarray(from, to), at + from);
          }
        }
        return ch && { sr, ch };
      }
    } catch (e) { console.warn('Đọc tiếng dự phòng:', e); } finally { input?.dispose?.(); }
    try {
      const buf = await new OfflineAudioContext(2, 1, SR).decodeAudioData(await m.blob.arrayBuffer());
      const s = Math.floor(a * buf.sampleRate);
      const e = Math.min(buf.length, Math.ceil(b * buf.sampleRate));
      return { sr: buf.sampleRate, ch: [0, 1].map((c) => buf.getChannelData(Math.min(c, buf.numberOfChannels - 1)).slice(s, e)) };
    } catch (e) { console.warn(e); return { failed: true }; }
  }

  /** Đổi tốc độ nhưng giữ nguyên cao độ giọng (WSOLA). */
  function stretch(ch, sr, speed) {
    if (Math.abs(speed - 1) < .001) return ch;
    const N = Math.round(sr * .04) * 2;
    const hop = N / 2;
    const seek = Math.round(sr * .012);
    const len = ch[0].length;
    const outLen = Math.floor(len / speed);
    const out = ch.map(() => new Float32Array(outLen + N));
    const win = new Float32Array(N);
    for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / N);
    const mono = new Float32Array(len);
    for (let i = 0; i < len; i++) mono[i] = ch[0][i] + ch[1][i];
    let prev = 0;
    for (let o = 0; o < outLen; o += hop) {
      const ideal = Math.round(o * speed);
      let best = ideal;
      if (o > 0) {
        // Tìm vị trí khớp nhất với phần nối tiếp tự nhiên của đoạn trước.
        const ref = prev + hop;
        let bs = -Infinity;
        const score = (p) => {
          let s = 0;
          let en = 1e-6;
          for (let i = 0; i < hop; i += 8) { const x = mono[p + i] || 0; s += x * (mono[ref + i] || 0); en += x * x; }
          return s / Math.sqrt(en);
        };
        for (let d = -seek; d <= seek; d += 6) { const p = ideal + d; if (p < 0) continue; const s = score(p); if (s > bs) { bs = s; best = p; } }
        const c = best;
        for (let d = -5; d <= 5; d++) { const p = c + d; if (p < 0) continue; const s = score(p); if (s > bs) { bs = s; best = p; } }
      }
      for (let c = 0; c < 2; c++) {
        const src = ch[c];
        const dst = out[c];
        for (let i = 0; i < N; i++) dst[o + i] += (src[best + i] || 0) * (o === 0 && i < hop ? 1 : win[i]);
      }
      prev = best;
    }
    return out.map((x) => x.subarray(0, outLen));
  }

  /** Trộn vào bản tổng, nội suy bậc 3 khi khác tần số lấy mẫu. gain(giây tính từ đầu đoạn) → âm lượng. */
  function mixInto(mix, pcm, start, dur, gain) {
    const r = pcm.sr / SR;
    const o0 = Math.round(start * SR);
    const n = Math.min(Math.round(dur * SR), Math.floor(pcm.ch[0].length / r), mix[0].length - o0);
    for (let i = 0; i < n; i++) {
      const g = gain(i / SR);
      if (!g) continue;
      const p = i * r;
      const k = Math.floor(p);
      const f = p - k;
      for (let c = 0; c < 2; c++) {
        const s = pcm.ch[c];
        const y1 = s[k];
        let y = y1;
        if (f) {
          const y0 = k ? s[k - 1] : y1;
          const y2 = s[k + 1] ?? y1;
          const y3 = s[k + 2] ?? y2;
          y = y1 + .5 * f * (y2 - y0 + f * (2 * y0 - 5 * y1 + 4 * y2 - y3 + f * (3 * (y1 - y2) + y3 - y0)));
        }
        mix[c][o0 + i] += y * g;
      }
    }
  }

  /** Âm lượng của đoạn video tại giây x (tính từ đầu đoạn), có mờ dần khi chuyển cảnh. */
  function clipGain(lay, i) {
    const it = lay.items[i];
    const before = i ? lay.items[i - 1].over : 0;
    return (x) => it.clip.vol
      * (before && x < before ? x / before : 1)
      * (it.over && x > it.dur - it.over ? Math.max(0, (it.dur - x) / it.over) : 1);
  }
  function musicGain(a) {
    const d = a.out - a.in;
    return (x) => a.vol
      * (a.fadeIn && x < a.fadeIn ? x / a.fadeIn : 1)
      * (a.fadeOut && x > d - a.fadeOut ? Math.max(0, (d - x) / a.fadeOut) : 1);
  }

  async function mixAudio(proj, lay, media, check) {
    const jobs = [];
    lay.items.forEach((it, i) => {
      const m = media.get(it.clip.media);
      if (m.kind === 'video' && it.clip.vol > 0) jobs.push({ m, a: it.clip.in, b: it.clip.out, speed: it.clip.speed, start: it.start, dur: it.dur, gain: clipGain(lay, i) });
    });
    for (const a of proj.audio) if (a.vol > 0 && a.start < lay.total) jobs.push({ m: media.get(a.media), a: a.in, b: Math.min(a.out, a.in + lay.total - a.start), speed: 1, start: a.start, dur: a.out - a.in, gain: musicGain(a) });
    if (!jobs.length) return { mix: null, failed: 0 };
    let mix = null;
    let failed = 0;
    for (const j of jobs) {
      check();
      const pcm = await readPcm(j.m, j.a, j.b);
      if (!pcm) continue;
      if (pcm.failed) { failed++; continue; }
      mix ||= [0, 1].map(() => new Float32Array(Math.ceil(lay.total * SR)));
      pcm.ch = stretch(pcm.ch, pcm.sr, j.speed);
      mixInto(mix, pcm, j.start, j.dur, j.gain);
      await new Promise((r) => setTimeout(r));
    }
    return { mix, failed };
  }

  /* ---------- Xuất ---------- */
  const rate = (w, h, fps) => Math.round(Math.min(80e6, w * h * fps * (Math.min(w, h) >= 1080 ? .13 : .16)));
  /** Chọn cách nén máy làm được. Nhiều máy chỉ nén 4K khung ngang: khi đó video dọc được nén nằm ngang kèm nhãn xoay. */
  async function plan(w, h, fps) {
    const bitrate = rate(w, h, fps);
    const can = (list, width, height) => Mediabunny.getFirstEncodableVideoCodec(list, { width, height, bitrate });
    for (const list of [['avc'], ['hevc'], ['vp9', 'vp8']]) {
      const mp4 = list[0] !== 'vp9';
      let codec = await can(list, w, h);
      if (codec) return { codec, bitrate, mp4, turn: false };
      if (mp4 && h > w) { codec = await can(list, h, w); if (codec) return { codec, bitrate, mp4, turn: true }; }
    }
    return null;
  }
  /** Gom file xuất thành từng phần Blob (trình duyệt tự cất ra bộ nhớ máy) để video 4K dài không làm tràn RAM. */
  function collector() {
    let parts = []; // nối tiếp nhau từ vị trí 0
    let end = 0;
    const put = ({ data, position }) => {
      if (position > end) { parts.push(new Blob([new Uint8Array(position - end)])); end = position; }
      if (position === end) { parts.push(new Blob([data])); end += data.byteLength; return; }
      // Ghi đè phần đã có (mục lục ở đầu file được điền sau cùng).
      const stop = position + data.byteLength;
      const out = [];
      let at = 0;
      let done = false;
      for (const b of parts) {
        const a = at;
        const z = at += b.size;
        if (z <= position || a >= stop) { if (a >= stop && !done) { out.push(new Blob([data])); done = true; } out.push(b); continue; }
        if (a < position) out.push(b.slice(0, position - a));
        if (!done) { out.push(new Blob([data])); done = true; }
        if (z > stop) out.push(b.slice(stop - a));
      }
      if (!done) out.push(new Blob([data]));
      parts = out;
      end = Math.max(end, stop);
    };
    return { stream: new WritableStream({ write: put }), blob: (type) => new Blob(parts, { type }) };
  }

  async function run({ proj, media, short, fps, onProgress, signal }) {
    if (!supported()) throw new Error('Trình duyệt này chưa hỗ trợ xuất video. Nếu dùng app Android, hãy cập nhật "Android System WebView" và Chrome trong CH Play. Trên trình duyệt, vui lòng dùng Chrome mới nhất hoặc Safari trên iOS 16.4 trở lên.');
    const check = () => { if (signal.aborted) throw canceled(); };
    const lay = Render.layout(proj);
    const { w, h } = Render.frameSize(proj.ratio, short);
    onProgress(0, 'Đang chuẩn bị…');
    await Render.loadFonts(proj);

    const { mix, failed } = await mixAudio(proj, lay, media, check);
    check();

    const how = await plan(w, h, fps);
    if (!how) throw new Error('Máy này không nén được video ở cỡ đang chọn. Hãy thử độ phân giải thấp hơn.');
    const { codec, bitrate, mp4, turn } = how;
    let acodec = null;
    if (mix) acodec = mp4 && await ensureAac() ? 'aac' : await Mediabunny.getFirstEncodableAudioCodec(['opus'], { numberOfChannels: 2, sampleRate: SR, bitrate: 160000 });
    if (mix && !acodec) throw new Error('Máy này không nén được tiếng. Hãy cập nhật trình duyệt rồi thử lại.');

    const total = Math.max(1, Math.round(lay.total * fps));
    const store = collector();
    const output = new Mediabunny.Output({
      format: mp4 ? new Mediabunny.Mp4OutputFormat({ fastStart: 'reserve' }) : new Mediabunny.WebMOutputFormat(),
      target: new Mediabunny.StreamTarget(store.stream, { chunked: true, chunkSize: 4 * 1024 * 1024 }),
    });
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d', { alpha: false });
    // Khung nằm ngang thật sự đưa vào bộ nén khi máy không nén được khung dọc cỡ này.
    let flat = null;
    if (turn) {
      flat = document.createElement('canvas');
      flat.width = h; flat.height = w;
      flat.x = flat.getContext('2d', { alpha: false });
      flat.x.setTransform(0, -1, 1, 0, 0, w);
    }
    const vsrc = new Mediabunny.CanvasSource(flat || cv, { codec, bitrate, keyFrameInterval: 2 });
    output.addVideoTrack(vsrc, { frameRate: fps, rotation: turn ? 90 : 0, maximumPacketCount: total + 8 });
    let asrc = null;
    if (acodec) { asrc = new Mediabunny.AudioBufferSource({ codec: acodec, bitrate: 160000 }); output.addAudioTrack(asrc, { maximumPacketCount: Math.ceil(lay.total * SR / 900) + 100 }); }

    const comp = Render.createCompositor(media);
    // Danh sách thời điểm cần đọc của từng đoạn, tính trước để giải mã một lượt từ đầu đến cuối.
    const times = lay.items.map(() => []);
    for (let k = 0; k < total; k++) for (const it of Render.visibleAt(lay, k / fps)) times[it.i].push(Render.srcTime(it, k / fps));
    const readers = new Map();
    let sent = 0;
    const sendAudio = async (until) => {
      while (asrc && sent < mix[0].length && sent < until * SR) {
        const n = Math.min(SR, mix[0].length - sent);
        const buf = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR });
        for (let c = 0; c < 2; c++) {
          const part = mix[c].slice(sent, sent + n);
          for (let i = 0; i < n; i++) part[i] = Render.clamp(part[i], -1, 1);
          buf.copyToChannel(part, c);
        }
        await asrc.add(buf);
        sent += n;
      }
    };

    let lock = null;
    try { lock = await navigator.wakeLock?.request('screen'); } catch (e) { /* không bắt buộc */ }
    try {
      await output.start();
      const t0 = performance.now();
      for (let k = 0; k < total; k++) {
        check();
        const t = k / fps;
        if (k % fps === 0) await sendAudio(t + 1);
        const vis = Render.visibleAt(lay, t);
        const src = new Map();
        for (const it of vis) {
          if (!readers.has(it.i)) readers.set(it.i, await openClip(media.get(it.clip.media), times[it.i], Math.min(4096, Math.max(w, h) * 1.25)));
          src.set(it.i, await readers.get(it.i).next());
        }
        for (const [i, r] of readers) if (i < vis[0].i) { r.close(); readers.delete(i); }
        comp.drawFrame(ctx, w, h, proj, lay, t, (it) => src.get(it.i));
        flat?.x.drawImage(cv, 0, 0);
        await vsrc.add(t, 1 / fps);
        if (k % 5 === 0) {
          const p = (k + 1) / total;
          const left = (performance.now() - t0) / 1000 / p * (1 - p);
          onProgress(p * .98, k > fps ? `Còn khoảng ${left < 60 ? `${Math.max(1, Math.round(left))} giây` : `${Math.ceil(left / 60)} phút`}` : 'Đang ghép video…');
          await new Promise((r) => setTimeout(r));
        }
      }
      await sendAudio(Infinity);
      onProgress(.99, 'Đang đóng gói…');
      await output.finalize();
    } catch (e) {
      if (output.state !== 'finalized') await output.cancel().catch(() => {});
      if (signal.aborted) throw canceled();
      if (short > 1080) { console.error(e); throw new Error(`Máy này không theo nổi cỡ ${short >= 2160 ? '4K' : '2K'} (bộ nén hoặc bộ nhớ quá tải). Hãy chọn ${short >= 2160 ? '2K hoặc 1080p' : '1080p'} rồi xuất lại.`); }
      throw e;
    } finally {
      for (const r of readers.values()) r.close();
      lock?.release?.().catch(() => {});
    }
    const type = mp4 ? 'video/mp4' : 'video/webm';
    return { blob: store.blob(type), ext: mp4 ? 'mp4' : 'webm', w, h, dur: lay.total, failed };
  }

  return { run, supported, plan, rate, stretch, clipGain, musicGain };
})();
