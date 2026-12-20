import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  crc32,
  buildZipArchive,
  buildWindowsPortableZip,
  utf8Encode
} from './installerBuilder.ts';

function readFirstZipEntryName(zip: Uint8Array): string {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  assert.equal(view.getUint32(0, true), 0x04034b50, 'ZIP must start with local file header');
  const nameLen = view.getUint16(26, true);
  return new TextDecoder().decode(zip.subarray(30, 30 + nameLen));
}

test('crc32 matches IEEE 802.3 standard test vector "123456789"', () => {
  assert.equal(crc32(utf8Encode('123456789')), 0xcbf43926);
});

test('buildZipArchive writes valid local headers, central directory, UTF-8 flag, and Unix mode', () => {
  const zip = buildZipArchive([
    { name: 'Установить.command', data: '#!/bin/bash\necho ok\n', unixMode: 0o100755 },
    { name: 'data/test.txt', data: 'hello' }
  ]);
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);

  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint16(6, true), 0x0800);

  const eocdOffset = zip.length - 22;
  assert.equal(view.getUint32(eocdOffset, true), 0x06054b50);
  assert.equal(view.getUint16(eocdOffset + 8, true), 2);
  assert.equal(view.getUint16(eocdOffset + 10, true), 2);

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  assert.equal(view.getUint32(cdOffset, true), 0x02014b50);
  const extAttrs = view.getUint32(cdOffset + 38, true);
  assert.equal((extAttrs >>> 16) & 0xffff, 0o100755);
});

test('buildWindowsPortableZip puts Умная школа.exe FIRST with zero Setup.bat or PowerShell scripts', () => {
  const fakeHtml = '<!doctype html><html><body>Умная Школа</body></html>';
  const fakeExe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]); // MZ header
  const fakeIco = new Uint8Array([0, 0, 1, 0, 1, 0]);
  const zip = buildWindowsPortableZip(fakeHtml, fakeExe, fakeIco);

  assert.equal(readFirstZipEntryName(zip), 'Умная школа.exe');

  const text = new TextDecoder().decode(zip);
  assert.ok(text.includes('app/umnaya-shkola.html'));
  assert.ok(text.includes('app/umnaya-shkola.ico'));
  assert.equal(text.includes('Setup.bat'), false, 'Must not include broken Setup.bat');
  assert.equal(text.includes('Uninstall.bat'), false, 'Must not include Uninstall.bat');
  assert.equal(text.includes('install.ps1'), false, 'Must not include install.ps1');
});

test('public/installers contains only Windows and Android packages (no iOS or macOS installers)', () => {
  const installersDir = path.resolve(process.cwd(), 'public/installers');
  const files = fs.readdirSync(installersDir).sort();
  assert.deepEqual(files, ['UmnayaShkola-Windows.zip', 'UmnayaShkola.apk']);
});

function readZipEntryNames(zip: Uint8Array): string[] {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  let eocdPos = -1;
  const minPos = Math.max(0, zip.length - 65557);
  for (let i = zip.length - 22; i >= minPos; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  assert.ok(eocdPos >= 0, 'ZIP must have End of Central Directory record');
  const totalEntries = view.getUint16(eocdPos + 10, true);
  let pos = view.getUint32(eocdPos + 16, true);
  const decoder = new TextDecoder('utf-8');
  const names: string[] = [];
  for (let i = 0; i < totalEntries; i++) {
    assert.equal(view.getUint32(pos, true), 0x02014b50, 'Central directory entry signature');
    const nameLen = view.getUint16(pos + 28, true);
    const extraLen = view.getUint16(pos + 30, true);
    const commentLen = view.getUint16(pos + 32, true);
    names.push(decoder.decode(zip.subarray(pos + 46, pos + 46 + nameLen)));
    pos += 46 + nameLen + extraLen + commentLen;
  }
  return names;
}

test('built Windows launcher binary is a valid PE32+ Windows GUI executable and entry #1 of UmnayaShkola-Windows.zip', () => {
  const exePath = path.resolve(process.cwd(), 'installers/windows/umnaya-shkola-launcher.exe');
  assert.ok(fs.existsSync(exePath), 'Compiled Windows launcher must exist');
  const exeBytes = new Uint8Array(fs.readFileSync(exePath));
  const view = new DataView(exeBytes.buffer, exeBytes.byteOffset, exeBytes.byteLength);

  // DOS MZ signature
  assert.equal(view.getUint16(0, true), 0x5a4d, 'Must start with MZ');
  const peOffset = view.getUint32(0x3c, true);
  // PE\0\0 signature
  assert.equal(view.getUint32(peOffset, true), 0x00004550, 'Must have PE header');
  // Optional header magic (0x020b = PE32+ 64-bit)
  const optHeaderOffset = peOffset + 24;
  assert.equal(view.getUint16(optHeaderOffset, true), 0x020b, 'Must be 64-bit PE32+');
  // Subsystem (2 = Windows GUI, no console window)
  assert.equal(view.getUint16(optHeaderOffset + 68, true), 2, 'Must use Windows GUI subsystem');

  const winZipPath = path.resolve(process.cwd(), 'public/installers/UmnayaShkola-Windows.zip');
  assert.ok(fs.existsSync(winZipPath), 'UmnayaShkola-Windows.zip must exist');
  const winZip = new Uint8Array(fs.readFileSync(winZipPath));
  assert.equal(readFirstZipEntryName(winZip), 'Умная школа.exe');
  const winEntries = readZipEntryNames(winZip);
  assert.equal(
    winEntries.some((name) => name.includes('tts/')),
    false,
    'Windows ZIP must not bundle neural TTS files'
  );
});

test('built Android APK exists, is a valid compact APK archive, and contains manifest, DEX, icons, and offline app', () => {
  const apkPath = path.resolve(process.cwd(), 'public/installers/UmnayaShkola.apk');
  assert.ok(fs.existsSync(apkPath), 'Compiled UmnayaShkola.apk must exist');
  const apkBytes = new Uint8Array(fs.readFileSync(apkPath));
  const view = new DataView(apkBytes.buffer, apkBytes.byteOffset, apkBytes.byteLength);

  assert.equal(view.getUint32(0, true), 0x04034b50, 'APK must be a valid ZIP container');
  assert.ok(apkBytes.length > 200_000 && apkBytes.length < 5_000_000, 'APK should be compact without neural TTS model');

  const apkEntries = readZipEntryNames(apkBytes);
  assert.ok(apkEntries.includes('AndroidManifest.xml'), 'APK must include AndroidManifest.xml');
  assert.ok(apkEntries.includes('resources.arsc'), 'APK must include resources.arsc');
  assert.ok(apkEntries.includes('classes.dex'), 'APK must include compiled classes.dex');
  assert.ok(apkEntries.includes('assets/www/index.html'), 'APK must include offline web app');
  assert.equal(
    apkEntries.some((name) => name.includes('tts/')),
    false,
    'APK must not bundle neural TTS files'
  );
  assert.ok(
    apkEntries.some((name) => name.endsWith('/ic_launcher.png')),
    'APK must include Owl launcher icons'
  );
});
