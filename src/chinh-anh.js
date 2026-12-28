// Nội dung trang giới thiệu app chỉnh sửa ảnh trên điện thoại (Mộc Photo).
const fs = require('fs');
const path = require('path');

const slug = '/app-chinh-sua-anh-tren-dien-thoai';
const webApp = '/chinh-anh/';
const apkUrl = '/tai-app/MocNhienAds.apk';

const compare = (a, b) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0);
  return 0;
};

/** Tìm file APK mới nhất trong thư mục dist (dạng MocNhienAds-2.9.apk; app chỉnh video là MocNhienVideo-2.5.apk). */
function latestApk(app = 'MocNhienAds') {
  const dir = path.join(__dirname, '..', 'dist');
  let best = null;
  try {
    for (const f of fs.readdirSync(dir)) {
      const m = /^(\w+)-(\d+(?:\.\d+)*)\.apk$/.exec(f);
      if (!m || m[1] !== app) continue;
      const ver = m[2].split('.').map(Number);
      if (!best || compare(ver, best.ver) > 0) best = { file: path.join(dir, f), name: f, ver, version: m[2] };
    }
  } catch (e) { /* chưa có thư mục dist */ }
  if (best) best.sizeMb = Math.round(fs.statSync(best.file).size / 1048576);
  return best;
}

const shots = [
  { src: '/img/app/bo-loc.jpg', alt: 'Màn hình bộ lọc màu của app, đang chọn bộ lọc Nắng ấm', caption: 'Bộ lọc màu có sẵn' },
  { src: '/img/app/chen-chu.jpg', alt: 'Màn hình chèn chữ Mộc Nhiên Ads kiểu viết tay lên ảnh', caption: 'Chèn chữ, logo' },
  { src: '/img/app/ghep-anh.jpg', alt: 'Màn hình ghép 4 ảnh: 1 ảnh dọc bên trái, 3 ảnh vuông bên phải', caption: 'Ghép nhiều ảnh' },
];

const featureGroups = [
  {
    icon: 'sparkle', name: 'Làm đẹp da',
    short: 'Da sáng, mịn mà vẫn giữ nét tự nhiên, không bị bệt như lớp phấn dày.',
    points: ['Làm trắng da mặt', 'Làm mịn da', 'Xóa mụn, xóa thâm bằng cách chạm lên ảnh', 'Đều màu da, làm nét ảnh'],
  },
  {
    icon: 'target', name: 'Chỉnh dáng tự động',
    short: 'App tự nhận ra dáng người và khuôn mặt trong ảnh, bạn chỉ cần kéo thanh trượt.',
    points: ['Eo thon, chân dài, chân thon, tay thon', 'Vai gọn, vòng 1, vòng 3, đầu nhỏ', 'Mặt thon, cằm, mắt to, mũi gọn', 'Làm cao cả người'],
  },
  {
    icon: 'pen', name: 'Chữ, logo, sticker',
    short: 'Đóng dấu thương hiệu lên ảnh sản phẩm trước khi đăng bài bán hàng.',
    points: ['Chèn chữ với 6 kiểu chữ tiếng Việt', 'Lưu logo shop, chèn lại bằng 1 chạm', 'Sticker, khung viền, nền mờ', 'Kéo để di chuyển, xoay, phóng to'],
  },
  {
    icon: 'leaf', name: 'Màu sắc & ghép ảnh',
    short: 'Từ chỉnh màu cơ bản đến ghép nhiều ảnh thành một bức để đăng Facebook.',
    points: ['14 bộ lọc màu có sẵn', 'Chỉnh sáng, tương phản, độ bão hòa, độ nét', 'Cắt, xoay, lật ảnh theo tỉ lệ 1:1, 4:5, 9:16…', 'Ghép tối đa 9 ảnh, nhiều kiểu khung'],
  },
];

const promises = [
  { icon: 'shield', title: 'Ảnh không rời khỏi máy', text: 'Mọi xử lý diễn ra trên điện thoại, không tải ảnh lên máy chủ nào.' },
  { icon: 'clock', title: 'Dùng được khi mất mạng', text: 'Cài một lần, sau đó chỉnh ảnh offline ở bất cứ đâu.' },
  { icon: 'wallet', title: 'Miễn phí', text: 'Không quảng cáo, không đăng ký tài khoản, không giới hạn số ảnh.' },
  { icon: 'check', title: 'Dấu chìm tùy chọn', text: 'Ảnh lưu có chữ mocnhienads mờ ở góc. Muốn ảnh sạch, ghé mocnhienads.com một lần là tắt được.' },
];

const installSteps = [
  { title: 'Tải file APK', text: 'Bấm nút "Tải app cho Android" bằng trình duyệt Chrome trên điện thoại.' },
  { title: 'Mở file vừa tải', text: 'Kéo thanh thông báo xuống hoặc vào mục Tệp đã tải, chạm vào file MocNhienAds.' },
  { title: 'Cho phép cài đặt', text: 'Nếu máy hỏi, chọn Cài đặt → cho phép Chrome cài ứng dụng không rõ nguồn gốc.' },
  { title: 'Mở app và chỉnh ảnh', text: 'Biểu tượng Mộc Photo hiện trên màn hình chính. Ảnh lưu vào album MocNhienAds.' },
];

const faqs = [
  { q: 'App có mất phí không?', a: 'Không. App miễn phí hoàn toàn, không có quảng cáo, không cần đăng ký tài khoản và không giới hạn số ảnh chỉnh.' },
  { q: 'Dùng trên iPhone được không?', a: 'App cài đặt (file APK) chỉ dành cho Android. Trên iPhone, bạn mở bản web bằng Safari, bấm nút Chia sẻ → Thêm vào MH chính để dùng như một app, kể cả khi không có mạng.' },
  { q: 'Vì sao máy báo "ứng dụng không rõ nguồn gốc"?', a: 'Vì app được tải trực tiếp từ website Mộc Nhiên thay vì CH Play. Đây là cảnh báo chung của Android cho mọi app cài ngoài cửa hàng. App không xin quyền Internet, danh bạ hay vị trí, chỉ dùng quyền lưu ảnh vào thư viện.' },
  { q: 'Ảnh của tôi có bị gửi đi đâu không?', a: 'Không. Toàn bộ việc chỉnh sửa, kể cả nhận diện dáng người, chạy ngay trên điện thoại của bạn. Bản APK còn không có quyền truy cập Internet.' },
  { q: 'Chỉnh dáng tự động hoạt động thế nào?', a: 'App nhận diện vị trí vai, eo, hông, chân, tay và các điểm trên khuôn mặt, rồi co giãn đúng vùng đó khi bạn kéo thanh trượt. Ảnh thấy rõ toàn thân hoặc khuôn mặt sẽ cho kết quả tốt nhất. Lần đầu dùng cần chờ vài giây để tải bộ nhận diện.' },
  { q: 'Bỏ dấu chìm mocnhienads được không?', a: 'Được. Bấm nút "Dấu chìm" ở góc trên ảnh, app mở trang mocnhienads.com. Xem xong quay lại app là dấu chìm được tắt, ảnh đang chỉnh vẫn giữ nguyên. Lần sau mở app hoặc thêm ảnh mới, dấu chìm sẽ tự bật lại.' },
  { q: 'Đang chỉnh dở thoát app có mất ảnh không?', a: 'Không. App tự lưu ảnh đang chỉnh vào mục Bản nháp ngay trên máy sau mỗi thao tác. Mở lại app, chọn ảnh trong Bản nháp để chỉnh tiếp. Bản nháp chỉ nằm trên máy của bạn, không tải lên mạng.' },
  { q: 'Cập nhật app bản mới thế nào?', a: 'Vào lại trang này, tải file APK mới và cài đè lên bản cũ. Ảnh và logo đã lưu vẫn còn nguyên. Số phiên bản hiện ở màn hình đầu của app.' },
];

module.exports = { slug, webApp, apkUrl, latestApk, shots, featureGroups, promises, installSteps, faqs };
