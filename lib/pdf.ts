import { jsPDF } from "jspdf";
import { canvasToBlob, drawToCanvas, loadImageFromFile } from "@/lib/image";

export type PdfPlacement = "fit" | "fill-width";

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(blob);
  });
}

export function pageSizeForImage(
  imgW: number,
  imgH: number,
): { orientation: "portrait" | "landscape"; pageW: number; pageH: number } {
  const portrait = { pageW: 595.28, pageH: 841.89 }; // A4 pt
  const landscape = { pageW: portrait.pageH, pageH: portrait.pageW };
  if (imgW >= imgH) {
    return { orientation: "landscape", ...landscape };
  }
  return { orientation: "portrait", ...portrait };
}

export function placedImageSize(
  imgW: number,
  imgH: number,
  pageW: number,
  pageH: number,
  placement: PdfPlacement,
  margin = 24,
): { drawW: number; drawH: number; x: number; y: number } {
  const maxW = pageW - margin * 2;
  const maxH = pageH - margin * 2;
  let drawW = imgW;
  let drawH = imgH;
  if (placement === "fill-width") {
    const scale = maxW / drawW;
    drawW = maxW;
    drawH = drawH * scale;
    if (drawH > maxH) {
      const s2 = maxH / drawH;
      drawW *= s2;
      drawH = maxH;
    }
  } else {
    const scale = Math.min(maxW / drawW, maxH / drawH);
    drawW *= scale;
    drawH *= scale;
  }
  return {
    drawW,
    drawH,
    x: (pageW - drawW) / 2,
    y: (pageH - drawH) / 2,
  };
}

/** Build a multi-page A4 PDF (orientation follows each image). */
export async function imagesToPdf(
  files: File[],
  placement: PdfPlacement = "fit",
): Promise<Blob> {
  if (!files.length) throw new Error("Add at least one image.");

  let pdf: jsPDF | null = null;

  for (let i = 0; i < files.length; i += 1) {
    const file = files[i]!;
    const img = await loadImageFromFile(file);
    const { orientation, pageW, pageH } = pageSizeForImage(
      img.naturalWidth,
      img.naturalHeight,
    );

    if (!pdf) {
      pdf = new jsPDF({ orientation, unit: "pt", format: "a4" });
    } else {
      pdf.addPage("a4", orientation);
    }

    const place = placedImageSize(
      img.naturalWidth,
      img.naturalHeight,
      pageW,
      pageH,
      placement,
    );
    const canvas = drawToCanvas(img, img.naturalWidth, img.naturalHeight, {
      fill: "#ffffff",
    });
    const jpeg = await canvasToBlob(canvas, "image/jpeg", 0.92);
    const dataUrl = await blobToDataUrl(jpeg);
    pdf.addImage(dataUrl, "JPEG", place.x, place.y, place.drawW, place.drawH);
  }

  return pdf!.output("blob");
}
