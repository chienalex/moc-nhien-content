#!/usr/bin/env bash
# Đóng gói app chỉnh ảnh (public/chinh-anh) thành APK Android, không cần Android Studio.
# Cần (Ubuntu/Debian): sudo apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk
# Chạy:  bash android/build.sh     → kết quả: android/build/PhuongChien-ChinhSuaAnh.apk
set -euo pipefail
cd "$(dirname "$0")"
SDK=/usr/lib/android-sdk
JAR=$SDK/platforms/android-23/android.jar
BT=$SDK/build-tools/debian
OUT=build
KS=${KEYSTORE:-mocnhien-release.keystore}   # giữ file này để các bản cập nhật cài đè được
PASS=${KEYSTORE_PASS:-mocnhien123}

rm -rf "$OUT" && mkdir -p "$OUT/assets/www" "$OUT/classes"
cp -r ../public/chinh-anh/{index.html,style.css,app.js,imaging.js,body.js,detect-worker.js,icon.svg,fonts,vendor,models} "$OUT/assets/www/"
rm -f "$OUT/assets/www/vendor/"*.md

javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath "$JAR" -classpath "$JAR" \
  -d "$OUT/classes" $(find src -name '*.java') 2>&1 | grep -v 'bootstrap\|obsolete\|^warning\|^[0-9] warning' || true
java -jar $BT/lib/dx.jar --dex --min-sdk-version=21 --output="$OUT/classes.dex" "$OUT/classes"

aapt package -f -0 arsc -M AndroidManifest.xml -S res -A "$OUT/assets" -I "$JAR" -F "$OUT/unsigned.apk"
(cd "$OUT" && aapt add -f unsigned.apk classes.dex >/dev/null)
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -alias mocnhien -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$PASS" -keypass "$PASS" -dname "CN=Moc Nhien, O=Moc Nhien Content, C=VN" >/dev/null 2>&1
fi
apksigner sign --ks "$KS" --ks-pass "pass:$PASS" --ks-key-alias mocnhien \
  --min-sdk-version 21 --out "$OUT/PhuongChien-ChinhSuaAnh.apk" "$OUT/aligned.apk"
apksigner verify "$OUT/PhuongChien-ChinhSuaAnh.apk"
VER=$(grep -o 'versionName="[^"]*"' AndroidManifest.xml | cut -d\" -f2)
cp "$OUT/PhuongChien-ChinhSuaAnh.apk" "$OUT/PhuongChien-ChinhSuaAnh-$VER.apk"
echo "Xong: android/$OUT/PhuongChien-ChinhSuaAnh.apk"
