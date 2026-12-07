export const PASSPORT_WIDTH_CM = 3.5;
export const PASSPORT_HEIGHT_CM = 4.5;
export const PASSPORT_TARGET_PX_WIDTH = 350;
export const PASSPORT_TARGET_PX_HEIGHT = 450;

export interface PassportCropRect {
  sx: number;
  sy: number;
  sWidth: number;
  sHeight: number;
  targetWidth: number;
  targetHeight: number;
}

/**
 * Computes a source crop rectangle matching the official 4,50 x 3,50 (height x width)
 * portrait aspect ratio, favoring upper-center framing so the student's head is preserved.
 */
export function computePassportCropRect(
  srcWidth: number,
  srcHeight: number
): PassportCropRect {
  const safeW = Math.max(1, srcWidth);
  const safeH = Math.max(1, srcHeight);
  const targetRatio = PASSPORT_WIDTH_CM / PASSPORT_HEIGHT_CM; // 3.5 / 4.5 = 0.777...
  const srcRatio = safeW / safeH;

  let sx = 0;
  let sy = 0;
  let sWidth = safeW;
  let sHeight = safeH;

  if (srcRatio > targetRatio) {
    // Source is wider than 3.5:4.5 -> crop sides evenly
    sWidth = Math.round(safeH * targetRatio);
    sx = Math.max(0, Math.round((safeW - sWidth) / 2));
  } else if (srcRatio < targetRatio) {
    // Source is taller than 3.5:4.5 -> keep upper 20% headroom bias
    sHeight = Math.round(safeW / targetRatio);
    sy = Math.max(0, Math.round((safeH - sHeight) * 0.2));
  }

  return {
    sx,
    sy,
    sWidth: Math.max(1, sWidth),
    sHeight: Math.max(1, sHeight),
    targetWidth: PASSPORT_TARGET_PX_WIDTH,
    targetHeight: PASSPORT_TARGET_PX_HEIGHT,
  };
}

/**
 * Reads an uploaded image file and normalizes it onto a 350x450 px (3,50 x 4,50 cm ratio)
 * JPEG data URL suitable for both UI cards and embedded PDF generation.
 */
export function processStudentPassportPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Impossible de lire le fichier image sélectionné."));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error("Le fichier sélectionné n'est pas une image valide."));
      img.onload = () => {
        const crop = computePassportCropRect(img.naturalWidth || img.width, img.naturalHeight || img.height);
        const canvas = document.createElement('canvas');
        canvas.width = crop.targetWidth;
        canvas.height = crop.targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(
          img,
          crop.sx,
          crop.sy,
          crop.sWidth,
          crop.sHeight,
          0,
          0,
          crop.targetWidth,
          crop.targetHeight
        );
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
