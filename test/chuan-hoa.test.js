const test = require('node:test');
const assert = require('node:assert');
const { chuanHoa, chiaCau, docSo } = require('../public/tts/chuan-hoa');

test('đọc số', () => {
  const ca = {
    0: 'không', 5: 'năm', 10: 'mười', 15: 'mười lăm', 21: 'hai mươi mốt', 105: 'một trăm linh năm', 1005: 'một nghìn không trăm linh năm',
    2026: 'hai nghìn không trăm hai mươi sáu', 1500000: 'một triệu năm trăm nghìn', 2000000000: 'hai tỷ', 1000000001: 'một tỷ không trăm linh một',
  };
  for (const [so, chu] of Object.entries(ca)) assert.strictEqual(docSo(so), chu);
});

test('chuẩn hoá văn bản quảng cáo', () => {
  const ca = [
    ['Giá chỉ 199k!', 'Giá chỉ một trăm chín mươi chín nghìn!'],
    ['Giá 1.500.000đ.', 'Giá một triệu năm trăm nghìn đồng.'],
    ['Chỉ 1tr5, còn 2tr350.', 'Chỉ một triệu rưỡi, còn hai triệu ba trăm năm mươi.'],
    ['Từ 199k-299k', 'Từ một trăm chín mươi chín nghìn đến hai trăm chín mươi chín nghìn'],
    ['Giảm 50% hôm nay', 'Giảm năm mươi phần trăm hôm nay'],
    ['Tăng 2,5%', 'Tăng hai phẩy năm phần trăm'],
    ['Gọi 0964.646.205 ngay', 'Gọi không chín sáu bốn, sáu bốn sáu, hai không năm ngay'],
    ['Gọi 0964646205.', 'Gọi không chín sáu bốn, sáu bốn sáu, hai không năm.'],
    ['Giao 24–48 giờ', 'Giao hai mươi bốn đến bốn mươi tám giờ'],
    ['Hỗ trợ 24/7', 'Hỗ trợ hai mươi bốn trên bảy'],
    ['Mở cửa 9h30, đóng 21h', 'Mở cửa chín giờ ba mươi, đóng hai mươi mốt giờ'],
    ['Ngày 20/11/2026', 'Ngày hai mươi tháng mười một năm hai nghìn không trăm hai mươi sáu'],
    ['đến ngày 30/4', 'đến ngày ba mươi tháng tư'],
    ['Nặng 1,5kg, dài 20cm', 'Nặng một phẩy năm ki lô gam, dài hai mươi xen ti mét'],
    ['Có size S, M, L', 'Có size ét, em, eo'],
    ['Mua 3 tặng 1', 'Mua ba tặng một'],
    ['🔥 SIÊU SALE 🔥', 'siêu sale'],
    ['Áo & quần', 'Áo và quần'],
    ['Giọng đọc A.I trên web, dùng A.I. nhé, thích AI.', 'Giọng đọc ây ai trên web, dùng ây ai nhé, thích ây ai.'],
    ['Ship TP.HCM', 'Ship thành phố Hồ Chí Minh'],
    ['Kết quả 100 người, 5 màu', 'Kết quả một trăm người, năm màu'],
    ['Xem https://mocnhienads.com nhé', 'Xem nhé'],
    ['Giảm -30% cho +84 964 646 205', 'Giảm ba mươi phần trăm cho không chín sáu bốn, sáu bốn sáu, hai không năm'],
    ['Cao 1m60, điểm 4.8/5 sao', 'Cao một mét sáu mươi, điểm bốn phẩy tám trên năm sao'],
    ['Diện tích 100m2', 'Diện tích một trăm mét vuông'],
    ['🔥🔥\n---\nMộc', 'Mộc'],
  ];
  for (const [vao, ra] of ca) assert.strictEqual(chuanHoa(vao), ra);
});

test('chia câu không làm mất chữ và không vượt độ dài', () => {
  const dai = ('Chất vải mềm mát không nhăn tôn dáng cả ngày dài '.repeat(12) + '. Câu hai, có phẩy. Ừ! ').repeat(2) + '\nĐoạn mới.';
  const chuan = chuanHoa(dai);
  const doan = chiaCau(chuan);
  assert.ok(doan.every((d) => d.text.length <= 160));
  assert.strictEqual(doan.map((d) => d.text).join(' ').replace(/\s+/g, ''), chuan.replace(/\s+/g, ''));
});
