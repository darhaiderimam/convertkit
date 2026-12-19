import { PDFDocument } from "pdf-lib";
import { loadPdfDocument } from "@/lib/pdf-thumbs";

export type OptimizeOptions = {
  /** JPEG quality 0.2–0.9 */
  quality: number;
  /** Convert page pixels to grayscale before encode */
  grayscale: boolean;
  /** Render scale (1 = ~72dpi, 1.5 sharper, larger files) */
  scale: number;
};

export async function optimizePdf(
  bytes: ArrayBuffer,
  opts: OptimizeOptions,
): Promise<{ data: Uint8Array; pageCount: number; note: string }> {
  const quality = Math.min(0.9, Math.max(0.2, opts.quality));
  const scale = Math.min(2.5, Math.max(0.6, opts.scale));

  const src = await loadPdfDocument(bytes.slice(0));
  const out = await PDFDocument.create();

  try {
    for (let i = 1; i <= src.numPages; i += 1) {
      const page = await src.getPage(i);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable for PDF optimize.");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;

      if (opts.grayscale) {
        applyGrayscaleToContext(ctx, canvas.width, canvas.height);
      }

      const jpeg = await canvasToJpeg(canvas, quality);
      const image = await out.embedJpg(jpeg);
      const pdfPage = out.addPage([canvas.width, canvas.height]);
      pdfPage.drawImage(image, {
        x: 0,
        y: 0,
        width: canvas.width,
        height: canvas.height,
      });
    }

    const data = await out.save();
    return {
      data,
      pageCount: src.numPages,
      note: opts.grayscale
        ? "Rasterized pages to grayscale JPEG"
        : "Rasterized pages to JPEG",
    };
  } finally {
    await src.destroy();
  }
}

export function grayscalePixels(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const gray =
      0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!;
    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
  }
}

function applyGrayscaleToContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const image = ctx.getImageData(0, 0, width, height);
  grayscalePixels(image.data);
  ctx.putImageData(image, 0, 0);
}

function canvasToJpeg(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("JPEG encode failed."));
          return;
        }
        void blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)));
      },
      "image/jpeg",
      quality,
    );
  });
}
