#!/bin/bash
# Dựng APK không cần Android Studio. Cần Java 17+, SDK=thư mục chứa android-15 (build-tools 35) và android-35 (platform 35)
#   https://dl.google.com/android/repository/build-tools_r35_linux.zip
#   https://dl.google.com/android/repository/platform-35_r02.zip
# KEY=tệp khóa ký (tự tạo nếu chưa có). Phải giữ đúng khóa này thì bản sau mới cài đè được. Không đưa khóa lên git.
set -euo pipefail
cd "$(dirname "$0")"; : "${SDK:?thiếu SDK}" "${KEY:?thiếu KEY}"; export KEYPASS="${KEYPASS:-holdyourfire}"
T=$SDK/android-15; J=$SDK/android-35/android.jar; O=$(mktemp -d); trap 'rm -rf "$O"' EXIT; CODE=${CODE:-1}; OUT=${1:-hold-your-fire.apk}
mkdir -p "$O"/{assets/www,gen,cls,dex,res/values}; cp -r ../public/. "$O/assets/www/"; cp app.html "$O/assets/www/"; cp -r res/. "$O/res/"
V=$(grep -ohE '\?v=[0-9]+' ../public/*.js ../public/*.css ../public/index.html | tr -d '?' | sort -u | paste -sd,)
echo "<resources><string name=\"versions\" translatable=\"false\">$V</string></resources>" > "$O/res/values/gen.xml"
"$T/aapt2" compile --dir "$O/res" -o "$O/res.zip"
"$T/aapt2" link -o "$O/a.apk" -I "$J" --manifest AndroidManifest.xml --java "$O/gen" -A "$O/assets" -0 webp -0 woff2 -0 mp3 --min-sdk-version 24 --target-sdk-version 35 --version-code "$CODE" --version-name "1.$CODE" "$O/res.zip"
javac -nowarn --release 17 -cp "$J" -d "$O/cls" $(find src "$O/gen" -name '*.java')
"$T/d8" --release --min-api 24 --lib "$J" --output "$O/dex" $(find "$O/cls" -name '*.class')
(cd "$O/dex" && zip -q "$O/a.apk" classes.dex)
"$T/zipalign" -f -P 16 4 "$O/a.apk" "$O/b.apk"
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storetype PKCS12 -alias game -keyalg RSA -keysize 3072 -validity 10950 -storepass:env KEYPASS -dname "CN=Hold Your Fire"
"$T/apksigner" sign --ks "$KEY" --ks-pass env:KEYPASS --out "$OUT" "$O/b.apk"
"$T/apksigner" verify --verbose "$OUT" | head -5; ls -la "$OUT"
