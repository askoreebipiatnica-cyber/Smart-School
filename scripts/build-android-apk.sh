#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SDK_DIR="${ANDROID_SDK_ROOT:-/opt/android-sdk}"
BUILD_TOOLS="${SDK_DIR}/build-tools/34.0.0"
ANDROID_JAR="${SDK_DIR}/platforms/android-34/android.jar"
KEYSTORE_DIR="/opt/android-keys"
KEYSTORE_PATH="${KEYSTORE_DIR}/umnaya-shkola.jks"
KEYPASS_FILE="${KEYSTORE_DIR}/keystore.pass"
KEY_ALIAS="umnayashkola"

WORK_DIR="/tmp/umnaya-shkola-apk-build"
OUT_APK="${ROOT_DIR}/public/installers/UmnayaShkola.apk"

# 1. Sync latest index.html + 10 Owl mipmaps
node "${ROOT_DIR}/scripts/sync-android-assets.mjs"

# 2. Prepare clean build workspace
rm -rf "${WORK_DIR}"
mkdir -p "${WORK_DIR}/res" "${WORK_DIR}/compiled-res" "${WORK_DIR}/gen" "${WORK_DIR}/obj" "${WORK_DIR}/dex" "${WORK_DIR}/apk-stage"

# Copy mipmaps + colors from android project and native Material style
cp -r "${ROOT_DIR}/android/app/src/main/res/mipmap-"* "${WORK_DIR}/res/"
mkdir -p "${WORK_DIR}/res/values"
cp "${ROOT_DIR}/android/app/src/main/res/values/colors.xml" "${WORK_DIR}/res/values/colors.xml"
cp "${ROOT_DIR}/installers/android/res/values/styles.xml" "${WORK_DIR}/res/values/styles.xml"

# 3. Compile Android resources with aapt2
"${BUILD_TOOLS}/aapt2" compile --dir "${WORK_DIR}/res" -o "${WORK_DIR}/compiled-res/res.zip"

# 4. Link resources, AndroidManifest.xml, and offline HTML assets into base APK
"${BUILD_TOOLS}/aapt2" link \
  -I "${ANDROID_JAR}" \
  --manifest "${ROOT_DIR}/installers/android/AndroidManifest.xml" \
  -A "${ROOT_DIR}/android/app/src/main/assets" \
  --java "${WORK_DIR}/gen" \
  -o "${WORK_DIR}/base.apk" \
  "${WORK_DIR}/compiled-res/res.zip"

# 5. Compile MainActivity.java + generated R.java targeting Java 8 bytecode (compatible with Android 7.0+ / API 24+)
javac -source 1.8 -target 1.8 \
  -bootclasspath "${ANDROID_JAR}" \
  -classpath "${ANDROID_JAR}" \
  -d "${WORK_DIR}/obj" \
  "${ROOT_DIR}/installers/android/java/ru/umnayashkola/app/MainActivity.java" \
  "${WORK_DIR}/gen/ru/umnayashkola/app/R.java"

# 6. Convert compiled .class files to Android Dalvik bytecode (classes.dex) using d8
"${BUILD_TOOLS}/d8" \
  --release \
  --min-api 24 \
  --lib "${ANDROID_JAR}" \
  --output "${WORK_DIR}/dex" \
  $(find "${WORK_DIR}/obj" -name '*.class')

# 7. Inject classes.dex into APK
cp "${WORK_DIR}/base.apk" "${WORK_DIR}/unaligned.apk"
(cd "${WORK_DIR}/dex" && zip -q -u "${WORK_DIR}/unaligned.apk" classes.dex)

# 8. Zipalign for Android 11+ (4-byte page alignment)
"${BUILD_TOOLS}/zipalign" -p -f 4 "${WORK_DIR}/unaligned.apk" "${WORK_DIR}/aligned.apk"

# 9. Generate signing keystore + random passphrase outside repository if not yet present
mkdir -p "${KEYSTORE_DIR}"
chmod 700 "${KEYSTORE_DIR}"
if [ -n "${ANDROID_KEYSTORE_PASS:-}" ]; then
  KEY_PASS="${ANDROID_KEYSTORE_PASS}"
else
  if [ ! -f "${KEYPASS_FILE}" ]; then
    head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24 > "${KEYPASS_FILE}"
    chmod 600 "${KEYPASS_FILE}"
  fi
  KEY_PASS="$(cat "${KEYPASS_FILE}")"
fi

if [ ! -f "${KEYSTORE_PATH}" ]; then
  keytool -genkeypair -noprompt -storetype PKCS12 \
    -keystore "${KEYSTORE_PATH}" \
    -alias "${KEY_ALIAS}" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "${KEY_PASS}" \
    -keypass "${KEY_PASS}" \
    -dname "CN=Umnaya Shkola, OU=Education, O=Umnaya Shkola, L=Moscow, S=Moscow, C=RU"
fi

# 10. Sign with APK Signature Scheme v1 + v2 + v3
mkdir -p "$(dirname "${OUT_APK}")"
"${BUILD_TOOLS}/apksigner" sign \
  --ks "${KEYSTORE_PATH}" \
  --ks-key-alias "${KEY_ALIAS}" \
  --ks-pass "pass:${KEY_PASS}" \
  --key-pass "pass:${KEY_PASS}" \
  --v1-signing-enabled true \
  --v2-signing-enabled true \
  --v3-signing-enabled true \
  --out "${OUT_APK}" \
  "${WORK_DIR}/aligned.apk"

rm -f "${OUT_APK}.idsig"
rm -rf "${WORK_DIR}"

# 11. Verify signature and manifest metadata
"${BUILD_TOOLS}/apksigner" verify --verbose --print-certs "${OUT_APK}"
"${BUILD_TOOLS}/aapt" dump badging "${OUT_APK}" | head -n 20
ls -lh "${OUT_APK}"
