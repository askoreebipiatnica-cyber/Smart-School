import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const sourceHtmlPath = path.join(rootDir, 'index.html');
const androidAssetsDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'assets', 'www');
const androidHtmlPath = path.join(androidAssetsDir, 'index.html');

if (!fs.existsSync(sourceHtmlPath)) {
  console.error('Source index.html not found:', sourceHtmlPath);
  process.exit(1);
}

let html = fs.readFileSync(sourceHtmlPath, 'utf8');

// Strip PWA manifest & relative root icon links so offline WebViewAssetLoader has zero missing requests
// (Inline data:image/png icons & embedded offline WOFF2 fonts are preserved intact!)
html = html.replace(/<script[^>]*id="pwa-manifest-loader"[^>]*>[\s\S]*?<\/script>\s*/gi, '');
html = html.replace(/<link[^>]*id="pwa-manifest-link"[^>]*>\s*/gi, '');
html = html.replace(/<link[^>]*id="shortcut-ico-link"[^>]*>\s*/gi, '');
html = html.replace(/<link[^>]*rel="(?:shortcut )?icon"[^>]*href="\/[^"]*"[^>]*>\s*/gi, '');
html = html.replace(/<link[^>]*href="https?:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>\s*/gi, '');

fs.mkdirSync(androidAssetsDir, { recursive: true });
fs.writeFileSync(androidHtmlPath, html, 'utf8');
fs.rmSync(path.join(androidAssetsDir, 'tts'), { recursive: true, force: true });

// Copy real Owl PNG icons into Android mipmap buckets
const icon512 = path.join(rootDir, 'public', 'pwa-512x512.png');
const icon192 = path.join(rootDir, 'public', 'pwa-192x192.png');
const resDir = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');

const mipmapTargets = [
  { dir: 'mipmap-xxxhdpi', src: icon512 },
  { dir: 'mipmap-xxhdpi', src: icon512 },
  { dir: 'mipmap-xhdpi', src: icon192 },
  { dir: 'mipmap-hdpi', src: icon192 },
  { dir: 'mipmap-mdpi', src: icon192 }
];

let copiedIcons = 0;
for (const target of mipmapTargets) {
  if (!fs.existsSync(target.src)) continue;
  const outDir = path.join(resDir, target.dir);
  fs.mkdirSync(outDir, { recursive: true });
  fs.copyFileSync(target.src, path.join(outDir, 'ic_launcher.png'));
  fs.copyFileSync(target.src, path.join(outDir, 'ic_launcher_round.png'));
  copiedIcons += 2;
}

const kb = Math.round(Buffer.byteLength(html, 'utf8') / 1024);
console.log(`Synced Android APK assets: index.html (${kb} KB) + ${copiedIcons} mipmap icons.`);
