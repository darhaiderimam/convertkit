export type ImageFormat = "image/png" | "image/jpeg" | "image/webp";

export const FORMAT_META: Record<
  ImageFormat,
  { label: string; ext: string }
> = {
  "image/png": { label: "PNG", ext: "png" },
  "image/jpeg": { label: "JPG", ext: "jpg" },
  "image/webp": { label: "WebP", ext: "webp" },
};

export async function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read that image."));
      el.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function drawToCanvas(
  img: CanvasImageSource,
  width: number,
  height: number,
  opts?: { fill?: string },
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not available.");
  // JPEG/WebP have no alpha — fill white so PNG transparency does not go black.
  if (opts?.fill) {
    ctx.fillStyle = opts.fill;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: ImageFormat,
  quality = 0.92,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("Export failed."));
        else resolve(blob);
      },
      type,
      type === "image/png" ? undefined : quality,
    );
  });
}

function canvasOptsFor(type: ImageFormat): { fill?: string } | undefined {
  return type === "image/png" ? undefined : { fill: "#ffffff" };
}

/** Allowed resize target bounds (px). */
export const RESIZE_MIN = 16;
export const RESIZE_MAX = 8000;

export function clampResizeDim(n: number): number {
  if (!Number.isFinite(n)) return RESIZE_MIN;
  return Math.min(RESIZE_MAX, Math.max(RESIZE_MIN, Math.round(n)));
}

export type ResizeMode = "fit" | "width" | "height";

export function fitSize(
  srcW: number,
  srcH: number,
  maxW: number,
  maxH: number,
): { width: number; height: number } {
  const capW = clampResizeDim(maxW);
  const capH = clampResizeDim(maxH);
  if (srcW <= capW && srcH <= capH) return { width: srcW, height: srcH };
  const ratio = Math.min(capW / srcW, capH / srcH);
  return { width: srcW * ratio, height: srcH * ratio };
}

/** Compute output size for the selected resize mode (aspect locked). */
export function targetSize(
  srcW: number,
  srcH: number,
  mode: ResizeMode,
  targetW: number,
  targetH: number,
): { width: number; height: number } {
  if (mode === "width") {
    const width = clampResizeDim(targetW);
    const height = (srcH / srcW) * width;
    return {
      width,
      height: Math.min(RESIZE_MAX, Math.max(1, Math.round(height))),
    };
  }
  if (mode === "height") {
    const height = clampResizeDim(targetH);
    const width = (srcW / srcH) * height;
    return {
      width: Math.min(RESIZE_MAX, Math.max(1, Math.round(width))),
      height,
    };
  }
  const fitted = fitSize(srcW, srcH, targetW, targetH);
  return {
    width: Math.round(fitted.width),
    height: Math.round(fitted.height),
  };
}

export async function convertImage(
  file: File,
  format: ImageFormat,
  quality = 0.92,
): Promise<Blob> {
  const img = await loadImageFromFile(file);
  const canvas = drawToCanvas(
    img,
    img.naturalWidth,
    img.naturalHeight,
    canvasOptsFor(format),
  );
  return canvasToBlob(canvas, format, quality);
}

export async function resizeImage(
  file: File,
  maxWidth: number,
  maxHeight: number,
  format: ImageFormat,
  quality = 0.92,
  mode: ResizeMode = "fit",
): Promise<{ blob: Blob; width: number; height: number; srcW: number; srcH: number }> {
  const img = await loadImageFromFile(file);
  const size = targetSize(
    img.naturalWidth,
    img.naturalHeight,
    mode,
    maxWidth,
    maxHeight,
  );
  const canvas = drawToCanvas(img, size.width, size.height, canvasOptsFor(format));
  const blob = await canvasToBlob(canvas, format, quality);
  return {
    blob,
    width: canvas.width,
    height: canvas.height,
    srcW: img.naturalWidth,
    srcH: img.naturalHeight,
  };
}

export async function compressImage(
  file: File,
  quality: number,
  format: ImageFormat = "image/jpeg",
): Promise<Blob> {
  const img = await loadImageFromFile(file);
  const canvas = drawToCanvas(
    img,
    img.naturalWidth,
    img.naturalHeight,
    canvasOptsFor(format),
  );
  return canvasToBlob(canvas, format, quality);
}

/** Lower quality until output beats the original size (or floor). */
export async function smartCompressImage(
  file: File,
  format: ImageFormat,
  startQuality = 0.8,
): Promise<{ blob: Blob; quality: number; shrunk: boolean }> {
  let quality = Math.min(0.85, Math.max(0.2, startQuality));
  let blob = await compressImage(file, quality, format);
  while (blob.size >= file.size && quality > 0.2) {
    quality = Math.round((quality - 0.05) * 100) / 100;
    blob = await compressImage(file, quality, format);
  }
  return { blob, quality, shrunk: blob.size < file.size };
}
