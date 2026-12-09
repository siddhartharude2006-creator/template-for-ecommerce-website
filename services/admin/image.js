/**
 * Client-side image validation and WebP compression via Canvas
 */

const MAX_RAW_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImage(file) {
  if (!file) {
    throw new Error('No image file selected.');
  }
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('Image is larger than 5 MB. Please pick a smaller photo.');
  }
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read image file.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function dataUrlSizeBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.ceil((base64.length * 3) / 4);
}

/**
 * Compress an image File or data URL to WebP within maxKB
 */
export async function compressToWebP(fileOrDataUrl, maxKB = 150, maxWidth = 800, onProgress) {
  let src = fileOrDataUrl;
  if (typeof fileOrDataUrl !== 'string') {
    validateImage(fileOrDataUrl);
    src = await readFileAsDataUrl(fileOrDataUrl);
  }

  onProgress?.(25);
  const img = await loadImageElement(src);

  let width = img.naturalWidth || img.width || maxWidth;
  let height = img.naturalHeight || img.height || Math.round((maxWidth * 3) / 4);
  if (width > maxWidth) {
    height = Math.round((height * maxWidth) / width);
    width = maxWidth;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  onProgress?.(60);

  let quality = 0.85;
  let dataUrl = canvas.toDataURL('image/webp', quality);
  const maxBytes = maxKB * 1024;

  while (dataUrlSizeBytes(dataUrl) > maxBytes && quality > 0.25) {
    quality = Number((quality - 0.1).toFixed(2));
    dataUrl = canvas.toDataURL('image/webp', quality);
  }

  onProgress?.(100);
  return {
    dataUrl,
    sizeKB: Math.round(dataUrlSizeBytes(dataUrl) / 1024),
    width,
    height,
  };
}

export async function createThumbnail(fileOrDataUrl, maxKB = 40) {
  return await compressToWebP(fileOrDataUrl, maxKB, 300);
}
