import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  buildWindowsPortableZip
} from '../src/lib/installerBuilder.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// 1. Sync Android APK project assets first (index.html + 10 Owl mipmaps)
execSync('node scripts/sync-android-assets.mjs', { cwd: rootDir, stdio: 'inherit' });

// 2. Prepare clean 100% offline HTML snapshot (zero manifest loader, zero relative links)
const rawHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
const offlineHtml = rawHtml
  .replace(/<script[^>]*id="pwa-manifest-loader"[^>]*>[\s\S]*?<\/script>\s*/gi, '')
  .replace(/<link[^>]*id="pwa-manifest-link"[^>]*>\s*/gi, '')
  .replace(/<link[^>]*id="shortcut-ico-link"[^>]*>\s*/gi, '')
  .replace(/<link[^>]*rel="(?:shortcut )?icon"[^>]*href="\/[^"]*"[^>]*>\s*/gi, '')
  .replace(/<link[^>]*href="https?:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>\s*/gi, '');

const distOfflineDir = path.join(rootDir, 'dist-installers', 'offline');
fs.mkdirSync(distOfflineDir, { recursive: true });
fs.writeFileSync(path.join(distOfflineDir, 'umnaya-shkola.html'), offlineHtml, 'utf8');

const publicInstallersDir = path.join(rootDir, 'public', 'installers');
fs.mkdirSync(publicInstallersDir, { recursive: true });

// Remove obsolete installers if present
for (const obsolete of [
  'UmnayaShkola-Windows-Setup.zip',
  'UmnayaShkola-Android-APK-Project.zip',
  'UmnayaShkola-macOS-Installer.zip'
]) {
  const obsoletePath = path.join(publicInstallersDir, obsolete);
  if (fs.existsSync(obsoletePath)) {
    fs.unlinkSync(obsoletePath);
  }
}

// 3. Build Windows Portable ZIP (Умная школа.exe with embedded Owl icon FIRST + app/umnaya-shkola.html + .ico)
const launcherExePath = path.join(rootDir, 'installers', 'windows', 'umnaya-shkola-launcher.exe');
if (!fs.existsSync(launcherExePath)) {
  throw new Error(
    `Missing compiled Windows launcher at ${launcherExePath}. Compile installers/windows/launcher.c with mingw-w64 first.`
  );
}
const launcherExeBytes = new Uint8Array(fs.readFileSync(launcherExePath));
const icoBytes = new Uint8Array(fs.readFileSync(path.join(rootDir, 'public', 'umnaya-shkola.ico')));
const winZip = buildWindowsPortableZip(offlineHtml, launcherExeBytes, icoBytes);
const winZipPath = path.join(publicInstallersDir, 'UmnayaShkola-Windows.zip');
fs.writeFileSync(winZipPath, winZip);

const kb = (n) => `${Math.round(n / 1024)} KB`;
console.log(`Built Windows & Android packages in public/installers/:`);
console.log(`  - UmnayaShkola-Windows.zip (${kb(winZip.length)}) — entry #1: «Умная школа.exe»`);
const apkPath = path.join(publicInstallersDir, 'UmnayaShkola.apk');
if (fs.existsSync(apkPath)) {
  console.log(`  - UmnayaShkola.apk (${kb(fs.statSync(apkPath).size)}) — signed Android APK`);
} else {
  console.log(`  ! UmnayaShkola.apk not yet compiled — run bash scripts/build-android-apk.sh next.`);
}
