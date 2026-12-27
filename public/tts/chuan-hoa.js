/* Chuẩn hoá văn bản tiếng Việt trước khi đọc: số tiền, số điện thoại, ngày giờ, %, đơn vị, chữ viết tắt…
   và chia văn bản thành từng câu. Dùng được cả trong Web Worker lẫn Node (để kiểm thử). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ChuanHoa = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CHU_SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];

  // Đọc nhóm 3 chữ số. day = true khi phía trước đã có hàng lớn hơn (đọc đủ "không trăm linh…").
  function docBaSo(n, day) {
    var tram = Math.floor(n / 100), chuc = Math.floor((n % 100) / 10), dv = n % 10, out = [];
    if (tram || day) out.push(CHU_SO[tram], 'trăm');
    if (chuc === 0) {
      if (dv) { if (tram || day) out.push('linh'); out.push(CHU_SO[dv]); }
    } else {
      if (chuc === 1) out.push('mười'); else out.push(CHU_SO[chuc], 'mươi');
      if (dv === 1 && chuc > 1) out.push('mốt');
      else if (dv === 5) out.push('lăm');
      else if (dv) out.push(CHU_SO[dv]);
    }
    return out.join(' ');
  }

  function docTungSo(s) {
    return s.replace(/\D/g, '').split('').map(function (c) { return CHU_SO[+c]; }).join(' ');
  }

  function docSo(s) {
    s = String(s).replace(/^0+(?=\d)/, '');
    if (s === '0') return 'không';
    if (s.length > 15) return docTungSo(s);
    var ty = s.length > 9 ? s.slice(0, -9) : '';
    var con = s.slice(-9), out = [];
    if (ty) out.push(docSo(ty), 'tỷ');
    var nhom = con.padStart(9, '0').match(/\d{3}/g).map(Number);
    ['triệu', 'nghìn', ''].forEach(function (ten, i) {
      if (!nhom[i]) return;
      out.push(docBaSo(nhom[i], out.length > 0));
      if (ten) out.push(ten);
    });
    return out.join(' ');
  }

  // "1.500.000" → 1500000; "1,5" → một phẩy năm; "2.5" → hai phẩy năm.
  function docSoViet(s) {
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) return docSo(s.replace(/[.,]/g, ''));
    var m = s.match(/^(\d{1,3}(?:\.\d{3})+|\d+)[.,](\d+)$/);
    if (m) {
      var le = m[2].length <= 2 && m[2][0] !== '0' ? docSo(m[2]) : docTungSo(m[2]);
      return docSo(m[1].replace(/\./g, '')) + ' phẩy ' + le;
    }
    return docSo(s.replace(/[.,]/g, ''));
  }

  var SO = '\\d+(?:[.,]\\d+)*';
  var CHU = 'A-Za-zÀ-ỹĐđ';
  var HET = '(?![' + CHU + '0-9])';
  var DAU = '(^|[^' + CHU + '0-9.,/])';

  var DON_VI = {
    'km/h': 'ki lô mét trên giờ', km: 'ki lô mét', cm: 'xen ti mét', mm: 'mi li mét', m2: 'mét vuông', 'm²': 'mét vuông',
    m3: 'mét khối', 'm³': 'mét khối', m: 'mét', kg: 'ki lô gam', mg: 'mi li gam', g: 'gam', gr: 'gam',
    ml: 'mi li lít', l: 'lít', '°c': 'độ xê', '°': 'độ',
  };
  var TIEN = { k: 'nghìn', 'đ': 'đồng', '₫': 'đồng', vnd: 'đồng', 'vnđ': 'đồng', tr: 'triệu', '$': 'đô la', usd: 'đô la' };

  var VIET_TAT = [
    ['TP\\.?\\s?HCM|TPHCM', 'thành phố Hồ Chí Minh'], ['HCM', 'Hồ Chí Minh'], ['HN', 'Hà Nội'],
    ['SĐT|sđt', 'số điện thoại'], ['ĐT', 'điện thoại'], ['ĐC|đ/c', 'địa chỉ'], ['CSKH', 'chăm sóc khách hàng'],
    ['KH', 'khách hàng'], ['SP|sp', 'sản phẩm'], ['CTKM', 'chương trình khuyến mãi'], ['VIP', 'víp'], ['v\\.v\\.?', 'vân vân'],
    ['ib', 'inbox'], ['A\\.I(?:\\.(?=\\s+[a-zà-ỹđ]))?|AI', 'ây ai'], ['TMV', 'thẩm mỹ viện'], ['BĐS', 'bất động sản'],
  ].map(function (p) { return [new RegExp('(^|[^' + CHU + '0-9])(?:' + p[0] + ')' + HET, 'g'), '$1' + p[1]]; });

  var SIZE = { S: 'ét', M: 'em', L: 'eo', XL: 'ích eo', XXL: 'hai ích eo', XS: 'ích ét' };

  function re(s, f) { return new RegExp(s, f || 'gi'); }

  function chuanHoa(text) {
    var t = String(text).normalize('NFC').replace(/\r/g, '');

    // Liên kết, hashtag, emoji.
    t = t.replace(/https?:\/\/\S+/gi, ' ');
    t = t.replace(/#(?=\S)/g, ' ');
    t = t.replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{200B}-\u{200D}\u{2060}\u{20E3}\u{E0000}-\u{E007F}]/gu, ' ');
    t = t.replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...').replace(/[•●▪◦*_~|<>[\]{}]/g, ' ');

    VIET_TAT.forEach(function (p) { t = t.replace(p[0], p[1]); });
    t = t.replace(/(size|sai)((?:\s*[,/\-–và]*\s*(?:XXL|XL|XS|S|M|L)(?![A-Za-zÀ-ỹ]))+)/gi, function (_, a, ds) {
      return a + ds.replace(/XXL|XL|XS|S|M|L/gi, function (x) { return SIZE[x.toUpperCase()]; }).replace(/\s*[/\-–]\s*/g, ', ');
    });

    // Số điện thoại: 0964.646.205, +84 964 646 205, 1900 1234.
    t = t.replace(/(^|[^\d.,])((?:\+84|0)(?:[\s.\-]?\d){8,10})(?!\d)/g, function (_, d, so) {
      var nhom = so.replace(/^\+84[\s.\-]?0?/, '0').split(/[\s.\-]+/).filter(Boolean);
      if (nhom.length === 1) nhom = nhom[0].match(/^(\d{4})(\d{3})(\d+)$/).slice(1);
      return d + nhom.map(docTungSo).join(', ');
    });
    t = t.replace(/(^|[^\d.,])(1[89]00)[\s.]?(\d{4}|\d{2}[\s.]\d{2})(?![\d.])/g, function (_, d, a, b) {
      return d + docTungSo(a) + ', ' + docTungSo(b);
    });

    // Ngày, giờ.
    t = t.replace(/(^|[^\d/])24\/7(?![\d/])/g, '$1hai mươi bốn trên bảy');
    t = t.replace(/(^|[^\d/])(ngày\s+)?(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})(?!\d)/gi, function (all, d, ng, a, b, c) {
      if (+a > 31 || +b > 12) return all;
      return d + (ng || 'ngày ') + docSo(a) + ' tháng ' + docThang(b) + ' năm ' + docSo(c);
    });
    t = t.replace(/(ngày\s+)(\d{1,2})\/(\d{1,2})(?![\d/])/gi, function (all, ng, a, b) {
      return +a > 31 || +b > 12 ? all : ng + docSo(a) + ' tháng ' + docThang(b);
    });
    t = t.replace(/(^|[^\d:])([01]?\d|2[0-4])\s?(?:h|:|g)\s?([0-5]\d)(?![\d:A-Za-z])/g, function (_, d, h, p) {
      return d + docSo(h) + ' giờ' + (+p ? ' ' + docSo(p) : '');
    });
    t = t.replace(/(^|[^\d])(\d{1,2})h(?![A-Za-zÀ-ỹ0-9])/g, function (_, d, h) { return d + docSo(h) + ' giờ'; });

    // Khoảng: 24–48, 199k-299k.
    t = t.replace(/(\d(?:k|tr|đ|%)?)\s?[–—-]\s?(?=\d)/gi, '$1 đến ');

    // 1tr5, 2tr350, 1 triệu 5 đọc như người bán hàng.
    t = t.replace(/(^|[^\d.,])(\d+)\s?tr\s?(\d{1,3})(?![\dA-Za-zÀ-ỹ]|[.,]\d)/gi, function (_, d, a, b) {
      return d + docSo(a) + ' triệu ' + (b.length === 1 ? (b === '5' ? 'rưỡi' : CHU_SO[+b]) : docSo(b));
    });

    // Chiều cao: 1m60, 1m6.
    t = t.replace(/(^|[^\d.,])(\d)m(\d{1,2})(?![\dA-Za-zÀ-ỹ]|[.,]\d)/g, function (_, d, a, b) { return d + docSo(a) + ' mét ' + docSo(b); });

    // Tiền, phần trăm, đơn vị.
    t = t.replace(/\$\s?(\d+(?:[.,]\d+)*)/g, '$1 $$');
    t = t.replace(re(DAU + '(' + SO + ')\\s?(vnđ|vnd|usd|đ|₫|\\$|k|tr)' + HET), function (_, d, so, dv) {
      return d + docSoViet(so) + ' ' + TIEN[dv.toLowerCase()];
    });
    t = t.replace(re('(giảm|sale|off)\\s*[-–]\\s?(?=\\d)'), '$1 ');
    t = t.replace(re(DAU + '-\\s?(' + SO + ')\\s?%'), function (_, d, so) { return d + 'giảm ' + docSoViet(so) + ' phần trăm'; });
    t = t.replace(re('(' + SO + ')\\s?%'), function (_, so) { return docSoViet(so) + ' phần trăm'; });
    t = t.replace(re(DAU + '(' + SO + ')\\s?(km/h|km|cm|mm|m2|m²|m3|m³|kg|mg|gr|ml|°c|°|g|m|l)' + HET), function (_, d, so, dv) {
      return d + docSoViet(so) + ' ' + DON_VI[dv.toLowerCase()];
    });

    // Phân số và số còn lại.
    t = t.replace(re('(' + SO + ')\\/(' + SO + ')'), function (_, a, b) { return docSoViet(a) + ' trên ' + docSoViet(b); });
    t = t.replace(re(SO, 'g'), function (so) { return ' ' + docSoViet(so) + ' '; });

    // Chữ IN HOA kiểu quảng cáo → chữ thường để đọc thành từ, không đánh vần.
    t = t.replace(/[A-ZÀ-ỸĐ]{2,}/g, function (w) { return w === w.toUpperCase() ? w.toLowerCase() : w; });

    t = t.replace(/\/(đêm|ngày|tháng|năm|người|suất|cái|chiếc|bộ|hộp|lọ|khách|buổi|lần|kg)/gi, ' một $1');
    t = t.replace(/&/g, ' và ').replace(/\+/g, ' cộng ').replace(/=/g, ' bằng ').replace(/@/g, ' a còng ');
    t = t.replace(/\s[–—-]+\s/g, ', ').replace(/[–—/\\]/g, ' ');

    return t.split('\n').map(function (d) {
      return d.replace(/^[\s\-–,.;:]+/, '').replace(/[ \t]+/g, ' ').replace(/\s+([,.!?;:])/g, '$1').replace(/([!?])[!?]+/g, '$1').replace(/,\s*,/g, ',').trim();
    }).filter(function (d) { return re('[' + CHU + ']').test(d); }).join('\n');
  }

  function docThang(b) { return +b === 4 ? 'tư' : docSo(b); }

  /* Chia thành đoạn ngắn để đọc: gộp câu quá ngắn, cắt câu quá dài ở dấu phẩy.
     Trả về [{ text, nghi }] — nghi = thời gian nghỉ sau đoạn, tính theo giây. */
  function chiaCau(text, toiDa) {
    toiDa = toiDa || 160;
    var out = [];
    text.split('\n').forEach(function (dong) {
      var manh = [];
      (dong.match(/[^.!?;]+(?:[.!?;]+["')]*|$)/g) || []).forEach(function (cau) {
        cau = cau.trim();
        if (!cau) return;
        if (cau.length <= toiDa) { manh.push(cau); return; }
        var tam = '';
        // Ưu tiên cắt ở dấu phẩy, câu không có phẩy thì cắt theo từ.
        cau.split(/(?<=[,:])\s+/).forEach(function (p) {
          (p.length > toiDa ? p.split(' ') : [p]).forEach(function (x) {
            if (tam && (tam + ' ' + x).length > toiDa) { manh.push(tam); tam = x; }
            else tam = tam ? tam + ' ' + x : x;
          });
        });
        if (tam) manh.push(tam);
      });
      var gop = [];
      manh.forEach(function (c) {
        var cuoi = gop[gop.length - 1];
        if (cuoi && (cuoi.length < 40 || c.length < 25) && (cuoi + ' ' + c).length <= toiDa) gop[gop.length - 1] = cuoi + ' ' + c;
        else gop.push(c);
      });
      gop.forEach(function (c, i) {
        out.push({ text: c, nghi: i === gop.length - 1 ? 0.55 : /[.!?;]["')]*$/.test(c) ? 0.3 : 0.12 });
      });
    });
    return out;
  }

  return { chuanHoa: chuanHoa, chiaCau: chiaCau, docSo: docSo };
});
