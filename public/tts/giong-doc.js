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
  function nghe(nut, url) {
    var dangPhat = nut === nutMau;
    dungMau();
    if (dangPhat || !url) return;
    audio.pause();
    nutMau = nut;
    nut.classList.add('is-playing');
    mau.src = url;
    mau.play().catch(function () { if (nutMau === nut) dungMau(); });
  }
  form.querySelectorAll('[data-sample]').forEach(function (nut) {
    nut.addEventListener('click', function () {
      nut.parentElement.querySelector('input').checked = true;
      nghe(nut, nut.getAttribute('data-sample'));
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
    form.querySelectorAll('[name="source"]').forEach(function (r) { r.disabled = co; });
  }

  function hienKetQua(blob, duoi, giay) {
    chay(false);
    trangThai('');
    if (link) URL.revokeObjectURL(link);
    link = URL.createObjectURL(blob);
    audio.src = link;
    download.href = link;
    download.download = 'giong-doc-moc-nhien-' + new Date().toISOString().slice(0, 19).replace(/\D/g, '') + '.' + duoi;
    $('download-label').textContent = 'Tải file âm thanh (' + duoi.toUpperCase() + ')';
    resultTitle.textContent = giay ? 'Đã xong, dài ' + Math.floor(giay / 60) + ':' + String(Math.floor(giay % 60)).padStart(2, '0') : 'Đã xong';
    result.hidden = false;
    result.focus({ preventScroll: true });
    result.scrollIntoView({ block: 'nearest' });
  }

  function taoWorker() {
    worker = new Worker('/tts/worker.js?v=1');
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
        trangThai('Đang tạo giọng đọc…' + (con > 1 ? ' còn khoảng ' + con + ' giây' : ''));
      } else if (d.loai === 'xong') {
        hienKetQua(new Blob([d.wav], { type: 'audio/wav' }), 'wav', d.giay);
      } else if (d.loai === 'loi') {
        chay(false);
        trangThai(LOI[d.ma] || LOI.may, true);
        if (d.ma === 'may') boWorker();
      }
    };
    worker.onerror = function (e) {
      if (e.preventDefault) e.preventDefault();
      boWorker();
      if (!dangChay) return;
      chay(false);
      trangThai(LOI.may, true);
    };
  }
  function boWorker() { if (worker) worker.terminate(); worker = null; }

  /* ---------- Giọng Vbee (chỉ có khi máy chủ bật và mở bằng /giong-doc?vbee) ---------- */
  var vb = $('vbee'), luotVbee = 0;
  function dungVbee() { return !!vb && form.querySelector('[name="source"]:checked').value === 'vbee'; }

  function goiVbee(duong, body) {
    return fetch('/api/vbee/' + duong, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
      .catch(function () { throw new Error('Mất kết nối mạng. Bạn thử lại nhé.'); })
      .then(function (res) {
        if (res.ok && /audio/.test(res.headers.get('content-type') || '')) return res.blob();
        return res.json().catch(function () { return {}; }).then(function (d) {
          if (res.ok && d.ok) return d;
          if (res.status === 401 && duong !== 'dang-nhap') { $('vbee-login').hidden = false; $('vbee-voices').hidden = true; }
          throw new Error(d.message || 'Đã có lỗi xảy ra. Bạn thử lại nhé.');
        });
      });
  }

  if (vb) {
    var chonGiong = $('vbee-voice'), matKhau = $('vbee-pass'), loiVbee = $('vbee-error'), nutMo = $('vbee-enter');
    var nutDemo = $('vbee-demo'), demo = {};
    var doiDemo = function () { dungMau(); nutDemo.disabled = !demo[chonGiong.value]; };
    nutDemo.addEventListener('click', function () { nghe(nutDemo, demo[chonGiong.value]); });
    var daVao = vb.dataset.loggedIn === 'true', daNapGiong = false;

    var napGiong = function () {
      if (daNapGiong) return;
      daNapGiong = true;
      $('vbee-login').hidden = true;
      $('vbee-voices').hidden = false;
      chonGiong.replaceChildren(new Option('Đang tải danh sách giọng…', ''));
      goiVbee('giong').then(function (d) {
        chonGiong.replaceChildren();
        [['female', 'Giọng nữ'], ['male', 'Giọng nam'], ['', 'Giọng khác']].forEach(function (n) {
          var ds = d.voices.filter(function (v) {
            var g = String(v.gender).toLowerCase();
            return n[0] ? g === n[0] : g !== 'female' && g !== 'male';
          });
          if (!ds.length) return;
          var nhom = document.createElement('optgroup');
          nhom.label = n[1];
          ds.forEach(function (v) {
            demo[v.code] = v.demo;
            nhom.append(new Option(v.name + (v.he_so > 1 ? ' (tốn ' + String(v.he_so).replace('.', ',') + '× điểm)' : ''), v.code));
          });
          chonGiong.append(nhom);
        });
        var cu = null;
        try { cu = localStorage.getItem('vbee-giong'); } catch (e) { /* trình duyệt chặn lưu */ }
        if (d.voices.some(function (v) { return v.code === cu; })) chonGiong.value = cu;
        doiDemo();
        if (!d.voices.length) chonGiong.append(new Option('Tài khoản chưa có giọng nào', ''));
      }).catch(function (err) {
        daNapGiong = false;
        chonGiong.replaceChildren(new Option('Chưa tải được danh sách giọng', ''));
        trangThai(err.message, true);
      });
    };
    var vao = function () {
      loiVbee.textContent = '';
      nutMo.disabled = true;
      goiVbee('dang-nhap', { password: matKhau.value }).then(function () {
        daVao = true;
        matKhau.value = '';
        trangThai('');
        napGiong();
      }).catch(function (err) { loiVbee.textContent = err.message; matKhau.focus(); }).finally(function () { nutMo.disabled = false; });
    };
    nutMo.addEventListener('click', vao);
    matKhau.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); vao(); } });
    chonGiong.addEventListener('change', function () { doiDemo(); try { localStorage.setItem('vbee-giong', chonGiong.value); } catch (e) { /* bỏ qua */ } });

    var doiNguon = function () {
      var co = dungVbee();
      dungMau();
      vb.hidden = !co;
      form.querySelectorAll('[data-free]').forEach(function (el) { el.hidden = co; });
      hint.hidden = co || daBaoDoc;
      speed.value = co ? 1 : 1.15;
      speed.dispatchEvent(new Event('input'));
      if (co && daVao) napGiong();
    };
    form.querySelectorAll('[name="source"]').forEach(function (r) { r.addEventListener('change', doiNguon); });
    doiNguon();
  }

  function docVbee() {
    if (!chonGiong.value) {
      if ($('vbee-voices').hidden) { trangThai('Bạn nhập mật khẩu để mở giọng Vbee trước nhé.', true); matKhau.focus(); }
      else { trangThai('Bạn chọn giọng Vbee trước nhé.', true); napGiong(); }
      return;
    }
    var luot = ++luotVbee, tu = Date.now();
    dungMau();
    audio.pause();
    result.hidden = true;
    chay(true);
    progress.hidden = true; // Vbee không báo phần trăm
    trangThai('Đang gửi sang Vbee…');
    goiVbee('doc', { text: text.value, voice: chonGiong.value, speed: +speed.value }).then(function (d) {
      return new Promise(function (xong, loi) {
        (function hoi() {
          if (luot !== luotVbee) return;
          var giay = Math.round((Date.now() - tu) / 1000);
          if (giay > 180) return loi(new Error('Vbee xử lý quá lâu. Bạn thử lại sau ít phút.'));
          trangThai('Vbee đang tạo giọng đọc… ' + giay + ' giây');
          goiVbee('trang-thai/' + d.id).then(function (t) {
            if (t.xong) xong(goiVbee('tai/' + d.id));
            else setTimeout(hoi, 2000);
          }).catch(loi);
        })();
      });
    }).then(function (blob) {
      if (luot === luotVbee) hienKetQua(blob, 'mp3');
    }).catch(function (err) {
      if (luot !== luotVbee) return;
      chay(false);
      trangThai(err.message, true);
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (dangChay && dungVbee()) {
      luotVbee++;
      chay(false);
      trangThai('Đã dừng. Điểm Vbee của lượt này có thể vẫn bị trừ.');
      return;
    }
    if (dangChay) {
      // Đang tải bộ giọng thì ngắt hẳn để không tốn mạng; tệp đã tải xong vẫn được giữ lại.
      if (daBaoDoc) worker.postMessage({ loai: 'huy' });
      else boWorker();
      chay(false);
      trangThai('Đã dừng.');
      return;
    }
    if (!text.value.trim()) { trangThai(LOI.trong, true); text.focus(); return; }
    if (dungVbee()) return docVbee();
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
