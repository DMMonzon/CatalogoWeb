/**
 * Resizes and compresses a photo from a File (gallery/camera input) or live HTMLVideoElement
 * into a crisp square-friendly JPEG data URL suitable for localStorage persistence.
 */
export async function compressFileToDataUrl(
  file: File,
  maxDimension = 760,
  quality = 0.82
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      element.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo procesar la imagen.');

    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Compresses a store Hero cover photo (16:9 friendly) into a crisp JPEG data URL
 * capped at 1280px wide so it persists reliably in localStorage and renders sharp.
 */
export async function compressHeroCoverToDataUrl(
  file: File,
  maxWidth = 1280,
  quality = 0.82
): Promise<string> {
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('La imagen supera los 10 MB. Probá con una foto más liviana.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('No se pudo leer la foto de portada.'));
      element.src = objectUrl;
    });

    const scale = Math.min(1, maxWidth / Math.max(img.width, 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo procesar la foto de portada.');

    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function captureVideoFrameToDataUrl(
  video: HTMLVideoElement,
  targetSize = 760,
  quality = 0.84
): string {
  const vw = video.videoWidth || 720;
  const vh = video.videoHeight || 720;
  const cropSide = Math.min(vw, vh);
  const sx = Math.round((vw - cropSide) / 2);
  const sy = Math.round((vh - cropSide) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo capturar la foto.');

  ctx.drawImage(video, sx, sy, cropSide, cropSide, 0, 0, targetSize, targetSize);
  return canvas.toDataURL('image/jpeg', quality);
}

export const LOGO_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
export const LOGO_ALLOWED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
];

export interface ProcessedLogoResult {
  dataUrl: string;
  originalWidth: number;
  originalHeight: number;
  note?: string;
}

/**
 * Validates and normalizes a store logo (PNG, WebP, JPG, SVG up to 2 MB) into a
 * crisp 256x256 square PNG preserving alpha transparency and aspect ratio.
 */
export async function processLogoFile(file: File): Promise<ProcessedLogoResult> {
  if (!LOGO_ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Formato no compatible. Usá PNG, WebP, JPG o SVG.');
  }
  if (file.size > LOGO_MAX_BYTES) {
    throw new Error('El archivo supera los 2 MB. Probá con una imagen más liviana.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error('No pudimos leer el archivo de imagen.'));
      element.src = objectUrl;
    });

    const originalWidth = img.naturalWidth || img.width || 256;
    const originalHeight = img.naturalHeight || img.height || 256;

    const canvasSize = 256;
    const padding = 8;
    const maxDraw = canvasSize - padding * 2;
    const scale = Math.min(maxDraw / originalWidth, maxDraw / originalHeight);
    const drawW = Math.max(1, Math.round(originalWidth * scale));
    const drawH = Math.max(1, Math.round(originalHeight * scale));
    const dx = Math.round((canvasSize - drawW) / 2);
    const dy = Math.round((canvasSize - drawH) / 2);

    const canvas = document.createElement('canvas');
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('No se pudo procesar el logo.');

    ctx.clearRect(0, 0, canvasSize, canvasSize);
    ctx.drawImage(img, dx, dy, drawW, drawH);

    const dataUrl = canvas.toDataURL('image/png');

    let note: string | undefined;
    const aspectRatio = originalWidth / originalHeight;
    if (originalWidth < 180 || originalHeight < 180) {
      note = 'La imagen es pequeña; para mayor nitidez te recomendamos al menos 512×512 px.';
    } else if (aspectRatio > 1.45 || aspectRatio < 0.68) {
      note = 'Ajustamos tu logo al formato cuadrado 1:1 automáticamente para que no se recorte.';
    }

    return {
      dataUrl,
      originalWidth,
      originalHeight,
      note,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
