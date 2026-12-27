// Danh sách giọng đọc AI (thứ tự theo tệp voice.bin của mô hình Supertonic 3).
const voices = [
  { id: 0, name: 'Nữ 1' }, { id: 1, name: 'Nữ 2' }, { id: 2, name: 'Nữ 3' }, { id: 3, name: 'Nữ 4' }, { id: 4, name: 'Nữ 5' },
  { id: 5, name: 'Nam 1' }, { id: 6, name: 'Nam 2' }, { id: 7, name: 'Nam 3' }, { id: 8, name: 'Nam 4' }, { id: 9, name: 'Nam 5' },
];

const sampleText = [
  'Đăng bài đều mà khách vẫn im lặng? Có thể bài viết của bạn chưa chạm đúng điều khách cần!',
  'Mộc Nhiên lo giúp bạn trọn phần quảng cáo: viết bài bán hàng, chạy quảng cáo Facebook, chăm sóc Fanpage và tư vấn marketing.',
  'Bài viết giao trong 24 đến 48 giờ. Số liệu báo cáo rõ ràng. Tiền quảng cáo nạp thẳng vào tài khoản của chính bạn.',
  'Nhắn Zalo cho Mộc Nhiên ngay hôm nay để được tư vấn nhé!',
].join('\n');

const maxChars = 5000;

const voiceFaqs = [
  { q: 'Dùng có mất phí không?', a: 'Không. Bạn không cần đăng ký tài khoản, không tính phí theo số chữ. Mỗi lần đọc tối đa 5.000 ký tự, đọc bao nhiêu lần cũng được. Bài dài phải chờ lâu, thường gần bằng thời lượng file âm thanh, nên dùng máy tính và giữ trang mở.' },
  { q: 'Vì sao lần đầu phải chờ lâu?', a: 'Lần đầu máy tải bộ giọng khoảng 150 MB, nên dùng Wi-Fi. Các lần sau trình duyệt dùng lại bộ giọng đã lưu, chỉ cần chờ tạo giọng.' },
  { q: 'Nội dung của tôi có bị gửi đi đâu không?', a: 'Không. Giọng đọc được tạo ngay trên máy của bạn, văn bản không được gửi lên máy chủ.' },
  { q: 'Có dùng cho video quảng cáo được không?', a: 'Được. Bạn nên nghe lại toàn bộ trước khi đăng vì AI có thể đọc sai tên riêng hoặc từ tiếng Anh, và ghi rõ là giọng AI khi nền tảng yêu cầu. Không dùng để giả giọng người khác, lừa đảo hoặc đưa tin sai sự thật.' },
];

module.exports = { voices, sampleText, maxChars, voiceFaqs };
