#!/bin/bash
# Builds native macOS "Умная Школа.app" with Retina AppIcon.icns and packages "UmnayaShkola-macOS.dmg"
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
OUT_DIR="$ROOT_DIR/dist-installers"
STAGE_DIR="$OUT_DIR/macos-stage"
APP_PATH="$STAGE_DIR/Умная Школа.app"
DMG_PATH="$OUT_DIR/UmnayaShkola-macOS.dmg"
SRC_HTML="$OUT_DIR/offline/umnaya-shkola.html"
SRC_ICON="$ROOT_DIR/public/pwa-512x512.png"

if [ ! -f "$SRC_HTML" ]; then
  node "$ROOT_DIR/scripts/build-installers.mjs"
fi

rm -rf "$STAGE_DIR" "$DMG_PATH"
mkdir -p "$APP_PATH/Contents/MacOS" "$APP_PATH/Contents/Resources"

cp "$SRC_HTML" "$APP_PATH/Contents/Resources/umnaya-shkola.html"

# Build Retina AppIcon.icns using built-in macOS sips + iconutil
ICONSET="$OUT_DIR/AppIcon.iconset"
rm -rf "$ICONSET"
mkdir -p "$ICONSET"
for sz in 16 32 128 256 512; do
  sips -z "$sz" "$sz" "$SRC_ICON" --out "$ICONSET/icon_${sz}x${sz}.png" >/dev/null
done
cp "$ICONSET/icon_32x32.png" "$ICONSET/icon_16x16@2x.png"
cp "$ICONSET/icon_256x256.png" "$ICONSET/icon_128x128@2x.png"
cp "$ICONSET/icon_512x512.png" "$ICONSET/icon_256x256@2x.png"
iconutil -c icns "$ICONSET" -o "$APP_PATH/Contents/Resources/AppIcon.icns"
rm -rf "$ICONSET"

cat > "$APP_PATH/Contents/Info.plist" << 'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>Умная Школа</string>
  <key>CFBundleDisplayName</key><string>Умная Школа</string>
  <key>CFBundleIdentifier</key><string>ru.umnayashkola.app</string>
  <key>CFBundleVersion</key><string>1.0.0</string>
  <key>CFBundleShortVersionString</key><string>1.0.0</string>
  <key>CFBundleExecutable</key><string>UmnayaShkola</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>LSMinimumSystemVersion</key><string>11.0</string>
</dict>
</plist>
PLIST

cat > "$APP_PATH/Contents/MacOS/UmnayaShkola" << 'LAUNCH'
#!/bin/bash
RES_DIR="$(cd "$(dirname "$0")/../Resources" && pwd)"
HTML_FILE="$RES_DIR/umnaya-shkola.html"
if [ -d "/Applications/Google Chrome.app" ]; then
  open -na "Google Chrome" --args --app="file://$HTML_FILE"
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  open -na "Microsoft Edge" --args --app="file://$HTML_FILE"
else
  open "$HTML_FILE"
fi
LAUNCH
chmod +x "$APP_PATH/Contents/MacOS/UmnayaShkola"

ln -s /Applications "$STAGE_DIR/Applications"
hdiutil create -volname "Умная Школа" -srcfolder "$STAGE_DIR" -ov -format UDZO "$DMG_PATH"
echo "Created macOS DMG installer: $DMG_PATH"
