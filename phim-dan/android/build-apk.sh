#!/usr/bin/env bash
# Build an installable APK of Phím Đàn without Gradle.
# Usage: ANDROID_SDK=/path/to/sdk KEYSTORE=/path/to/key.jks ./build-apk.sh
set -euo pipefail
cd "$(dirname "$0")"
SDK=${ANDROID_SDK:?set ANDROID_SDK}; BT=$SDK/build-tools/35.0.0; JAR=$SDK/platforms/android-35/android.jar
KS=${KEYSTORE:-$PWD/phimdan.jks}; OUT=build; rm -rf $OUT; mkdir -p $OUT/assets/www $OUT/classes $OUT/dex
cp ../index.html ../manifest.json ../icon.svg ../icon-192.png ../icon-512.png $OUT/assets/www/
"$BT/aapt2" compile --dir res -o $OUT/res.zip
"$BT/aapt2" link -o $OUT/base.apk -I "$JAR" --manifest AndroidManifest.xml -A $OUT/assets $OUT/res.zip --min-sdk-version 24 --target-sdk-version 35
javac -nowarn --release 11 -classpath "$JAR" -d $OUT/classes $(find src -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$JAR" --output $OUT/dex $(find $OUT/classes -name '*.class')
(cd $OUT/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f -p 4 $OUT/base.apk $OUT/aligned.apk
[ -f "$KS" ] || keytool -genkeypair -keystore "$KS" -alias phimdan -keyalg RSA -keysize 2048 -validity 10000 -storepass phimdan -keypass phimdan -dname "CN=Phim Dan" >/dev/null
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:${KS_PASS:-phimdan} --out ../PhimDan.apk $OUT/aligned.apk
"$BT/apksigner" verify ../PhimDan.apk && echo "Built ../PhimDan.apk"
