/**
 * Storage service — File System Access API with automatic download fallback + ZIP bundling
 */

let directoryHandle = null;

export function supportsFileSystemAccess() {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

export function hasConnectedFolder() {
  return directoryHandle !== null;
}

export async function pickWorkspaceDirectory() {
  if (!supportsFileSystemAccess()) {
    throw new Error('Folder saving is not supported in this browser. Files will download instead.');
  }
  directoryHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
  return directoryHandle;
}

export function disconnectFolder() {
  directoryHandle = null;
}

async function writeToConnectedDirectory(relativePath, content) {
  const parts = relativePath.replace(/^\/+/, '').split('/').filter(Boolean);
  const fileName = parts.pop();
  let dir = directoryHandle;
  for (const folder of parts) {
    dir = await dir.getDirectoryHandle(folder, { create: true });
  }
  const fileHandle = await dir.getFileHandle(fileName, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
}

export function triggerDownload(filename, content, mimeType = 'application/octet-stream') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Save a file to connected folder if available, otherwise download to browser Downloads
 */
export async function saveFile(relativePath, content, mimeType = 'application/json') {
  const fileName = relativePath.split('/').pop();

  if (directoryHandle) {
    try {
      await writeToConnectedDirectory(relativePath, content);
      return { method: 'folder', path: relativePath, fileName };
    } catch (err) {
      console.warn('Folder write failed, falling back to download:', err);
    }
  }

  triggerDownload(fileName, content, mimeType);
  return { method: 'download', path: relativePath, fileName };
}

export async function saveJsonFile(relativePath, data) {
  const formatted = JSON.stringify(data, null, 2) + '\n';
  return await saveFile(relativePath, formatted, 'application/json');
}

/* ============================================================
   Pure-JS STORE ZIP creator (zero dependencies)
   ============================================================ */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Build an uncompressed ZIP Blob from [{ name, content }]
 */
export function createZipBlob(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes =
      file.content instanceof Uint8Array ? file.content : encoder.encode(String(file.content));
    const crc = crc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, dataBytes.length, true);
    lv.setUint32(22, dataBytes.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, dataBytes);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, dataBytes.length, true);
    cv.setUint32(24, dataBytes.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBytes.length;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
}

const DAMAGED_ZIP = 'This ZIP file is damaged or incomplete. Try another copy of it.';

/** Where the list of files at the end of a ZIP starts, and how many it has. */
function findZipIndex(view) {
  const last = view.byteLength - 22;
  for (let pos = last; pos >= 0 && pos >= last - 0xffff; pos--) {
    if (view.getUint32(pos, true) === 0x06054b50) {
      return { count: view.getUint16(pos + 10, true), pos: view.getUint32(pos + 16, true) };
    }
  }
  throw new Error(DAMAGED_ZIP);
}

async function inflate(bytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('This browser cannot open this ZIP file. Please use an up-to-date Chrome, Edge, Firefox or Safari.');
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer().catch(() => Promise.reject(new Error(DAMAGED_ZIP))));
}

/**
 * Parse a STORE/DEFLATE ZIP ArrayBuffer into [{ name, text }]. Throws when the
 * file is cut off or changed, so half a backup is never taken for a whole one.
 * Reads the list at the end: ZIPs made by other programs may leave the sizes
 * out of the header in front of each file.
 */
export async function parseZipArrayBuffer(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder();
  const entries = [];
  const index = findZipIndex(view);
  let pos = index.pos;

  for (let n = 0; n < index.count; n++) {
    if (pos + 46 > bytes.length || view.getUint32(pos, true) !== 0x02014b50) throw new Error(DAMAGED_ZIP);
    const method = view.getUint16(pos + 10, true);
    const crc = view.getUint32(pos + 16, true);
    const compSize = view.getUint32(pos + 20, true);
    const nameLen = view.getUint16(pos + 28, true);
    const start = view.getUint32(pos + 42, true);
    const name = decoder.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));
    pos += 46 + nameLen + view.getUint16(pos + 30, true) + view.getUint16(pos + 32, true);
    if (name.endsWith('/')) continue;

    if (start + 30 > bytes.length || view.getUint32(start, true) !== 0x04034b50) throw new Error(DAMAGED_ZIP);
    const dataStart = start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true);
    const packed = bytes.slice(dataStart, dataStart + compSize);
    if (method !== 0 && method !== 8) throw new Error(`"${name}" in this ZIP file is packed in a way we cannot open.`);
    const data = method === 8 ? await inflate(packed) : packed;
    if (crc32(data) !== crc) throw new Error(DAMAGED_ZIP);

    const text = decoder.decode(data);
    if (text) entries.push({ name, text });
  }

  return entries;
}
