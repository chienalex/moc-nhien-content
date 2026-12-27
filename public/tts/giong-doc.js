(function () {
  'use strict';
  var form = document.querySelector('[data-tts]');
  if (!form) return;
  function $(ten) { return form.querySelector('[data-' + ten + ']'); }

  var text = $('text'), count = $('count'), go = $('go'), goLabel = $('go-label'), hint = $('hint');
  var progress = $('progress'), bar = $('bar'), status = $('status');
  var result = $('result'), resultTitle = $('result-title'), audio = $('audio'), download = $('download');
  var speed = $('speed'), speedOut = $('speed-out');
  var max = +form.dataset.max;

  var worker = null, dangChay = false, link = null, batDau = 0, daBaoDoc = false;

  var LOI = {
    trong: 'Chưa có chữ để đọc. Bạn nhập nội dung rồi thử lại nhé.',
    mang: 'Tải bộ giọng chưa xong do mạng yếu. Bạn kiểm tra mạng rồi bấm lại.',
    'chua-cai': 'Bộ giọng đang được cập nhật. Bạn quay lại sau ít phút nhé.',
    mo: 'Chưa mở được bộ tạo giọng. Bạn tải lại trang rồi thử lại, hoặc dùng Chrome bản mới nhất.',
    may: 'Máy không đủ bộ nhớ để tạo giọng. Bạn đóng bớt ứng dụng khác hoặc dùng máy tính.',
  };

  function demChu() { count.textContent = text.value.length.toLocaleString('vi-VN') + ' / ' + max.toLocaleString('vi-VN'); }
  function so(n) { return n.toFixed(2).replace(/0$/, '').replace('.', ','); }
  text.addEventListener('input', demChu);
  speed.addEventListener('input', function () { speedOut.textContent = so(+speed.value) + '×'; });
  demChu();
  speedOut.textContent = so(+speed.value) + '×';

  /* ---------- Nghe thử ---------- */
  var mau = new Audio(), nutMau = null;
  function dungMau() {
    mau.pause();
    if (nutMau) nutMau.classList.remove('is-playing');
    nutMau = null;
  }
  mau.addEventListener('ended', dungMau);
  form.querySelectorAll('[data-sample]').forEach(function (nut) {
    nut.addEventListener('click', function () {
      var dangPhat = nut === nutMau;
      dungMau();
      if (dangPhat) return;
      audio.pause();
      nutMau = nut;
      nut.classList.add('is-playing');
      nut.parentElement.querySelector('input').checked = true;
      mau.src = nut.getAttribute('data-sample');
      mau.play().catch(function () { if (nutMau === nut) dungMau(); });
    });
  });
  audio.addEventListener('play', dungMau);

  /* ---------- Tạo giọng ---------- */
  function trangThai(chu, loi) {
    status.textContent = chu;
    status.classList.toggle('is-error', !!loi);
  }
  function chay(co) {
    dangChay = co;
    goLabel.textContent = co ? 'Dừng lại' : 'Tạo giọng đọc';
    progress.hidden = !co;
    if (co) bar.style.transform = 'scaleX(0)';
  }

  function taoWorker() {
    worker = new Worker('/giong-doc/may/worker.js?v=3');
    worker.onmessage = function (e) {
      var d = e.data;
      if (!dangChay) return;
      if (d.loai === 'tai') {
        bar.style.transform = 'scaleX(' + Math.min(1, d.phan) + ')';
        var chu = 'Đang chuẩn bị bộ giọng… ' + Math.floor(Math.min(1, d.phan) * 100) + '%';
        if (status.textContent !== chu) trangThai(chu);
      } else if (d.loai === 'doc') {
        if (!daBaoDoc) { daBaoDoc = true; batDau = Date.now(); hint.hidden = true; }
        bar.style.transform = 'scaleX(' + d.phan + ')';
        var con = d.phan > 0 ? Math.ceil((Date.now() - batDau) / 1000 * (1 - d.phan) / d.phan) : 0;
        trangThai('Đang tạo giọng đọc…' + (con > 90 ? ' còn khoảng ' + Math.round(con / 60) + ' phút, bạn giữ trang này mở nhé' : con > 1 ? ' còn khoảng ' + con + ' giây' : ''));
      } else if (d.loai === 'xong') {
        chay(false);
        trangThai('');
        if (link) URL.revokeObjectURL(link);
        link = URL.createObjectURL(new Blob([d.wav], { type: 'audio/wav' }));
        audio.src = link;
        download.href = link;
        download.download = 'giong-doc-moc-nhien-' + new Date().toISOString().slice(0, 19).replace(/\D/g, '') + '.wav';
        resultTitle.textContent = 'Đã xong, dài ' + Math.floor(d.giay / 60) + ':' + String(Math.round(d.giay % 60)).padStart(2, '0');
        result.hidden = false;
        result.focus({ preventScroll: true });
        result.scrollIntoView({ block: 'nearest' });
      } else if (d.loai === 'loi') {
        chay(false);
        trangThai(LOI[d.ma] || LOI.mo, true);
        if (d.ma === 'may' || d.ma === 'mo') boWorker();
      }
    };
    worker.onerror = function (e) {
      if (e.preventDefault) e.preventDefault();
      boWorker();
      if (!dangChay) return;
      chay(false);
      trangThai(LOI.mo, true);
    };
  }
  function boWorker() { if (worker) worker.terminate(); worker = null; }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (dangChay) {
      // Đang tải bộ giọng thì ngắt hẳn để không tốn mạng; tệp đã tải xong vẫn được giữ lại.
      if (daBaoDoc) worker.postMessage({ loai: 'huy' });
      else boWorker();
      chay(false);
      trangThai('Đã dừng.');
      return;
    }
    if (!text.value.trim()) { trangThai(LOI.trong, true); text.focus(); return; }
    dungMau();
    audio.pause();
    result.hidden = true;
    if (!worker) taoWorker();
    daBaoDoc = false;
    chay(true);
    trangThai('Đang chuẩn bị…');
    worker.postMessage({
      loai: 'doc', text: text.value.slice(0, max), tocDo: +speed.value,
      giong: +form.querySelector('[name="voice"]:checked').value,
      soBuoc: +form.querySelector('[name="quality"]:checked').value,
    });
  });

  if (typeof Worker === 'function' && typeof WebAssembly === 'object' && 'caches' in window) go.disabled = false;
  else trangThai('Trình duyệt này quá cũ để tạo giọng đọc. Bạn dùng bản Chrome, Edge hoặc Safari mới nhé.', true);
})();
