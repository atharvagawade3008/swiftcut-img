/**
 * Applies an AI-generated foreground mask to the original image in the browser
 * canvas, producing a real transparent PNG (the mask itself comes from the
 * backend AI call — nothing here invents a result).
 */

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("IMAGE_DECODE_FAILED"));
    img.src = src;
  });
}

export interface CutoutResult {
  dataUrl: string;
  width: number;
  height: number;
  byteLength: number;
}

const MAX_EDGE = 2400;

export async function applyMaskToImage(
  originalSrc: string,
  maskSrc: string,
): Promise<CutoutResult> {
  const [original, mask] = await Promise.all([loadImage(originalSrc), loadImage(maskSrc)]);

  const scale = Math.min(1, MAX_EDGE / Math.max(original.naturalWidth, original.naturalHeight));
  const width = Math.max(1, Math.round(original.naturalWidth * scale));
  const height = Math.max(1, Math.round(original.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("CANVAS_UNAVAILABLE");

  ctx.drawImage(original, 0, 0, width, height);
  const base = ctx.getImageData(0, 0, width, height);

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = width;
  maskCanvas.height = height;
  const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });
  if (!maskCtx) throw new Error("CANVAS_UNAVAILABLE");
  maskCtx.drawImage(mask, 0, 0, width, height);
  const maskData = maskCtx.getImageData(0, 0, width, height).data;

  const pixels = base.data;
  for (let i = 0; i < pixels.length; i += 4) {
    // Luminance of the mask drives alpha: white = subject, black = background.
    const luminance =
      0.2126 * maskData[i]! + 0.7152 * maskData[i + 1]! + 0.0722 * maskData[i + 2]!;
    let alpha = luminance;
    if (alpha < 24) alpha = 0;
    else if (alpha > 232) alpha = 255;
    pixels[i + 3] = alpha;
  }

  ctx.putImageData(base, 0, 0);
  const dataUrl = canvas.toDataURL("image/png");
  return {
    dataUrl,
    width,
    height,
    byteLength: Math.round((dataUrl.length - dataUrl.indexOf(",") - 1) * 0.75),
  };
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("FILE_READ_FAILED"));
    reader.readAsDataURL(file);
  });
}

/** Downscales large uploads before sending them to the backend. */
export async function prepareUploadDataUrl(file: File): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  const original = await readFileAsDataUrl(file);
  const img = await loadImage(original);
  const maxEdge = 1600;
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  if (scale === 1 && file.size < 3 * 1024 * 1024) {
    return { dataUrl: original, width: img.naturalWidth, height: img.naturalHeight };
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return { dataUrl: original, width: img.naturalWidth, height: img.naturalHeight };
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.92),
    width: img.naturalWidth,
    height: img.naturalHeight,
  };
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function transparentFilename(originalName: string): string {
  const base = originalName.replace(/\.[^.]+$/, "");
  return `${base || "snapcut"}-transparent.png`;
}
