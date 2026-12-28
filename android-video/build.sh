#!/usr/bin/env bash
# Đóng gói app chỉnh video (public/chinh-video) thành APK Android, không cần Android Studio.
# Cần (Ubuntu/Debian): sudo apt-get install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk
# Chạy:  KEYSTORE_PASS=<mật khẩu> bash android-video/build.sh   → android-video/build/MocNhienVideo-<phiên bản>.apk
# Phải ký bằng đúng file mocnhien-video.keystore của các bản trước thì bản mới mới cài đè được.
set -euo pipefail
cd "$(dirname "$0")"
SDK=/usr/lib/android-sdk
JAR=$SDK/platforms/android-23/android.jar
OUT=build
KS=${KEYSTORE:-mocnhien-video.keystore}
: "${KEYSTORE_PASS:?Hãy đặt KEYSTORE_PASS là mật khẩu của file ký}"
export KEYSTORE_PASS

rm -rf "$OUT" && mkdir -p "$OUT/assets/www/chinh-video/vendor" "$OUT/assets/www/chinh-anh" "$OUT/classes"
W=../public/chinh-video
cp $W/{index.html,style.css,app.js,transitions.js,render.js,export.js,gallery.js,manifest.webmanifest,icon.svg,icon-192.png,icon-512.png} "$OUT/assets/www/chinh-video/"
cp $W/vendor/* "$OUT/assets/www/chinh-video/vendor/"
cp -r ../public/chinh-anh/fonts "$OUT/assets/www/chinh-anh/"

javac -encoding UTF-8 -source 8 -target 8 -nowarn -bootclasspath "$JAR" -classpath "$JAR" \
  -d "$OUT/classes" $(find src -name '*.java')
java -jar $SDK/build-tools/debian/lib/dx.jar --dex --min-sdk-version=24 --output="$OUT/classes.dex" "$OUT/classes"

aapt package -f -0 arsc -M AndroidManifest.xml -S res -A "$OUT/assets" -I "$JAR" -F "$OUT/unsigned.apk"
(cd "$OUT" && aapt add -f unsigned.apk classes.dex >/dev/null)
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -alias mocnhien -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass:env KEYSTORE_PASS -dname "CN=Moc Nhien, O=Moc Nhien Content, C=VN" >/dev/null 2>&1
fi
VER=$(grep -o 'versionName="[^"]*"' AndroidManifest.xml | cut -d\" -f2)
apksigner sign --ks "$KS" --ks-pass env:KEYSTORE_PASS --ks-key-alias mocnhien \
  --min-sdk-version 24 --out "$OUT/MocNhienVideo-$VER.apk" "$OUT/aligned.apk"
apksigner verify "$OUT/MocNhienVideo-$VER.apk"
echo "Xong: android-video/$OUT/MocNhienVideo-$VER.apk"
