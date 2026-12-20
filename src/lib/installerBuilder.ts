/**
 * Pure, zero-dependency ZIP archive & portable Windows package builder
 * for "Умная Школа" (Windows portable launcher & Android APK).
 *
 * Uses ZIP Store (method 0) with IEEE 802.3 CRC-32, UTF-8 EFS flag (0x0800),
 * and POSIX external file attributes.
 */

export interface ZipEntryInput {
  name: string;
  data: Uint8Array | string;
  unixMode?: number; // e.g., 0o100755 for executable scripts, 0o100644 for normal files
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function utf8Encode(text: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text);
  }
  return Uint8Array.from(Buffer.from(text, 'utf8'));
}

export function buildZipArchive(entries: ZipEntryInput[], now = new Date()): Uint8Array {
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  interface PreparedEntry {
    nameBytes: Uint8Array;
    dataBytes: Uint8Array;
    crc: number;
    unixMode: number;
    offset: number;
  }

  const prepared: PreparedEntry[] = [];
  let offset = 0;

  for (const entry of entries) {
    const normalizedName = entry.name.replace(/^\/+/, '').replace(/\\/g, '/');
    const nameBytes = utf8Encode(normalizedName);
    const dataBytes = typeof entry.data === 'string' ? utf8Encode(entry.data) : entry.data;
    const crc = crc32(dataBytes);
    const unixMode = entry.unixMode ?? 0o100644;

    prepared.push({ nameBytes, dataBytes, crc, unixMode, offset });
    offset += 30 + nameBytes.length + dataBytes.length;
  }

  let centralDirSize = 0;
  for (const item of prepared) {
    centralDirSize += 46 + item.nameBytes.length;
  }

  const totalSize = offset + centralDirSize + 22;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);
  let pos = 0;

  // Local file headers + data
  for (const item of prepared) {
    view.setUint32(pos, 0x04034b50, true); // Local file header signature
    view.setUint16(pos + 4, 20, true); // Version needed: 2.0
    view.setUint16(pos + 6, 0x0800, true); // General purpose flag: UTF-8 filename
    view.setUint16(pos + 8, 0, true); // Compression: Store (0)
    view.setUint16(pos + 10, dosTime, true);
    view.setUint16(pos + 12, dosDate, true);
    view.setUint32(pos + 14, item.crc, true);
    view.setUint32(pos + 18, item.dataBytes.length, true);
    view.setUint32(pos + 22, item.dataBytes.length, true);
    view.setUint16(pos + 26, item.nameBytes.length, true);
    view.setUint16(pos + 28, 0, true); // Extra field length
    out.set(item.nameBytes, pos + 30);
    out.set(item.dataBytes, pos + 30 + item.nameBytes.length);
    pos += 30 + item.nameBytes.length + item.dataBytes.length;
  }

  const centralDirOffset = pos;

  // Central directory file headers
  for (const item of prepared) {
    view.setUint32(pos, 0x02014b50, true); // Central directory header signature
    view.setUint16(pos + 4, (3 << 8) | 20, true); // Version made by: Unix (3), spec 2.0
    view.setUint16(pos + 6, 20, true); // Version needed: 2.0
    view.setUint16(pos + 8, 0x0800, true); // UTF-8 filename flag
    view.setUint16(pos + 10, 0, true); // Compression: Store
    view.setUint16(pos + 12, dosTime, true);
    view.setUint16(pos + 14, dosDate, true);
    view.setUint32(pos + 16, item.crc, true);
    view.setUint32(pos + 20, item.dataBytes.length, true);
    view.setUint32(pos + 24, item.dataBytes.length, true);
    view.setUint16(pos + 28, item.nameBytes.length, true);
    view.setUint16(pos + 30, 0, true); // Extra length
    view.setUint16(pos + 32, 0, true); // Comment length
    view.setUint16(pos + 34, 0, true); // Disk number start
    view.setUint16(pos + 36, 0, true); // Internal attrs
    view.setUint32(pos + 38, (item.unixMode & 0xffff) << 16, true); // External Unix attrs
    view.setUint32(pos + 42, item.offset, true); // Relative offset of local header
    out.set(item.nameBytes, pos + 46);
    pos += 46 + item.nameBytes.length;
  }

  // End of central directory record
  view.setUint32(pos, 0x06054b50, true);
  view.setUint16(pos + 4, 0, true);
  view.setUint16(pos + 6, 0, true);
  view.setUint16(pos + 8, prepared.length, true);
  view.setUint16(pos + 10, prepared.length, true);
  view.setUint32(pos + 12, centralDirSize, true);
  view.setUint32(pos + 16, centralDirOffset, true);
  view.setUint16(pos + 20, 0, true);

  return out;
}

export function generateWindowsLaunchVbs(): string {
  return [
    'Set fso = CreateObject("Scripting.FileSystemObject")',
    'Set shell = CreateObject("WScript.Shell")',
    'dir = fso.GetParentFolderName(WScript.ScriptFullName)',
    'htmlFile = dir & "\\app\\umnaya-shkola.html"',
    'If Not fso.FileExists(htmlFile) Then htmlFile = dir & "\\umnaya-shkola.html"',
    'encodedPath = Replace(htmlFile, "\\", "/")',
    'encodedPath = Replace(encodedPath, "%", "%25")',
    'encodedPath = Replace(encodedPath, "#", "%23")',
    'encodedPath = Replace(encodedPath, " ", "%20")',
    'fileUrl = "file:///" & encodedPath',
    '',
    'candidates = Array( _',
    '  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"), _',
    '  shell.ExpandEnvironmentStrings("%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"), _',
    '  shell.ExpandEnvironmentStrings("%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"), _',
    '  shell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe"), _',
    '  shell.ExpandEnvironmentStrings("%LocalAppData%\\Google\\Chrome\\Application\\chrome.exe"), _',
    '  shell.ExpandEnvironmentStrings("%LocalAppData%\\Yandex\\YandexBrowser\\Application\\browser.exe") _',
    ')',
    '',
    'launched = False',
    'For Each exe In candidates',
    '  If fso.FileExists(exe) Then',
    '    shell.Run """" & exe & """ --app=""" & fileUrl & """", 1, False',
    '    launched = True',
    '    Exit For',
    '  End If',
    'Next',
    '',
    'If Not launched Then',
    '  shell.Run """" & htmlFile & """", 1, False',
    'End If',
    ''
  ].join('\r\n');
}

/**
 * Builds a clean portable Windows archive with the native GUI launcher
 * "Умная школа.exe" (with the embedded Owl .ico icon) placed FIRST at the root.
 * No Setup.bat or PowerShell installation wizard is required.
 */
export function buildWindowsPortableZip(
  htmlContent: string,
  launcherExeBytes: Uint8Array,
  icoBytes: Uint8Array,
  extraAppFiles: ZipEntryInput[] = []
): Uint8Array {
  return buildZipArchive([
    { name: 'Умная школа.exe', data: launcherExeBytes, unixMode: 0o100755 },
    { name: 'app/umnaya-shkola.html', data: htmlContent, unixMode: 0o100644 },
    { name: 'app/umnaya-shkola.ico', data: icoBytes, unixMode: 0o100644 },
    ...extraAppFiles
  ]);
}
