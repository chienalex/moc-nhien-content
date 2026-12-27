#!/bin/bash
# Cập nhật website trên hosting iNET sau khi git pull: cài thư viện, tải bộ giọng đọc, khởi động lại.
# Cách dùng: cd ~/moc-nhien-content && git pull && bash cap-nhat.sh
cd "$(dirname "$0")" || exit 1
export PATH=/opt/alt/alt-nodejs22/root/usr/bin:$PATH
loi=0
echo "1/3 Cài thư viện…"
npm ci --omit=dev --no-audit --no-fund || loi=1
echo "2/3 Tải bộ giọng đọc (lần đầu mất vài phút)…"
npm run --silent tai-giong || loi=1
echo "3/3 Khởi động lại website…"
mkdir -p tmp && touch tmp/restart.txt || loi=1
if [ $loi = 0 ]; then echo "HOÀN TẤT. Website đã cập nhật."; else echo "CÓ LỖI Ở TRÊN. Chụp màn hình này gửi Claude."; fi
exit $loi
