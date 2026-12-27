// Danh sách giọng đọc AI (thứ tự theo tệp voice.bin của mô hình Supertonic 3).
const voices = [
  { id: 0, name: 'Nữ 1' }, { id: 1, name: 'Nữ 2' }, { id: 2, name: 'Nữ 3' }, { id: 3, name: 'Nữ 4' }, { id: 4, name: 'Nữ 5' },
  { id: 5, name: 'Nam 1' }, { id: 6, name: 'Nam 2' }, { id: 7, name: 'Nam 3' }, { id: 8, name: 'Nam 4' }, { id: 9, name: 'Nam 5' },
];

const sampleText = [
  'Mộc Nhiên viết bài quảng cáo, chạy Facebook Ads, chăm sóc Fanpage và tư vấn marketing cho chủ shop và Ads thủ — chữ chân thật, số liệu rõ ràng.',
  'Liên hệ qua zalo 0964.646.205.',
  'Chào mừng các bạn đang dùng chuyển đổi giọng đọc A.I trên website Mộc Nhiên. File âm thanh này các bạn có thể dùng để lồng trong video quảng cáo.',
].join('\n');

const maxChars = 5000;

const voiceFaqs = [
  { q: 'Dùng có mất phí không?', a: 'Không. Bạn không cần đăng ký tài khoản, không tính phí theo số chữ. Mỗi lần đọc tối đa 5.000 ký tự, đọc bao nhiêu lần cũng được. Bài dài phải chờ lâu, thường gần bằng thời lượng file âm thanh, nên dùng máy tính và giữ trang mở.' },
  { q: 'Vì sao lần đầu phải chờ lâu?', a: 'Lần đầu máy tải bộ giọng khoảng 150 MB, nên dùng Wi-Fi. Các lần sau trình duyệt dùng lại bộ giọng đã lưu, chỉ cần chờ tạo giọng.' },
  { q: 'Nội dung của tôi có bị gửi đi đâu không?', a: 'Không. Giọng đọc được tạo ngay trên máy của bạn, văn bản không được gửi lên máy chủ.' },
  { q: 'Có dùng cho video quảng cáo được không?', a: 'Được. Bạn nên nghe lại toàn bộ trước khi đăng vì AI có thể đọc sai tên riêng hoặc từ tiếng Anh, và ghi rõ là giọng AI khi nền tảng yêu cầu. Không dùng để giả giọng người khác, lừa đảo hoặc đưa tin sai sự thật.' },
];

module.exports = { voices, sampleText, maxChars, voiceFaqs };
