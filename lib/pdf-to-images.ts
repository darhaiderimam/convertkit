import JSZip from "jszip";
import { loadPdfDocument } from "@/lib/pdf-thumbs";
import type { ImageFormat } from "@/lib/image";

export type PdfImageExport = {
  blob: Blob;
  filename: string;
  page: number;
};

export async function pdfPagesToImages(
  bytes: ArrayBuffer,
  opts: {
    format: ImageFormat;
    quality?: number;
    scale?: number;
  },
): Promise<PdfImageExport[]> {
  const scale = Math.min(2.5, Math.max(0.75, opts.scale ?? 1.5));
  const quality = opts.quality ?? 0.92;
  const doc = await loadPdfDocument(bytes.slice(0));
  const out: PdfImageExport[] = [];

  try {
    for (let i = 1; i <= doc.numPages; i += 1) {
      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable.");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      const blob = await canvasToBlob(canvas, opts.format, quality);
      const ext = opts.format === "image/png" ? "png" : opts.format === "image/webp" ? "webp" : "jpg";
      out.push({
        blob,
        filename: `page-${String(i).padStart(2, "0")}.${ext}`,
        page: i,
      });
    }
  } finally {
    await doc.destroy();
  }

  return out;
}

export async function pdfPagesToZip(
  bytes: ArrayBuffer,
  opts: {
    format: ImageFormat;
    quality?: number;
    scale?: number;
    baseName?: string;
  },
): Promise<Blob> {
  const pages = await pdfPagesToImages(bytes, opts);
  const zip = new JSZip();
  const folder = opts.baseName || "pages";
  for (const page of pages) {
    zip.file(`${folder}/${page.filename}`, page.blob);
  }
  return zip.generateAsync({ type: "blob" });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: ImageFormat,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("Image export failed."));
        else resolve(blob);
      },
      type,
      type === "image/png" ? undefined : quality,
    );
  });
}
