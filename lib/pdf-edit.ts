import {
  PDFDocument,
  StandardFonts,
  degrees,
  rgb,
  type PDFPage,
} from "pdf-lib";

export type PdfMetaInput = {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string;
  creator?: string;
};

export type PdfMeta = {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  pageCount: number;
};

export type PageNumberPosition = "bottom-center" | "bottom-right" | "top-right";

export type SignaturePosition = "bottom-right" | "bottom-left" | "center";

export async function readPdfMeta(bytes: ArrayBuffer): Promise<PdfMeta> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return {
    title: doc.getTitle() ?? "",
    author: doc.getAuthor() ?? "",
    subject: doc.getSubject() ?? "",
    keywords: doc.getKeywords() ?? "",
    creator: doc.getCreator() ?? "",
    pageCount: doc.getPageCount(),
  };
}

export async function writePdfMeta(
  bytes: ArrayBuffer,
  meta: PdfMetaInput,
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  if (meta.title !== undefined) doc.setTitle(meta.title);
  if (meta.author !== undefined) doc.setAuthor(meta.author);
  if (meta.subject !== undefined) doc.setSubject(meta.subject);
  if (meta.keywords !== undefined) {
    const list = meta.keywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
    doc.setKeywords(list);
  }
  if (meta.creator !== undefined) doc.setCreator(meta.creator);
  doc.setModificationDate(new Date());
  return doc.save();
}

export async function applyWatermark(
  bytes: ArrayBuffer,
  text: string,
  opts?: { opacity?: number; angle?: number },
): Promise<Uint8Array> {
  const label = text.trim();
  if (!label) throw new Error("Enter watermark text.");
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const opacity = opts?.opacity ?? 0.22;
  const angle = opts?.angle ?? -32;

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.max(18, Math.min(width, height) * 0.09);
    const textWidth = font.widthOfTextAtSize(label, size);
    page.drawText(label, {
      x: (width - textWidth) / 2,
      y: height * 0.45,
      size,
      font,
      color: rgb(0.45, 0.45, 0.45),
      opacity,
      rotate: degrees(angle),
    });
  }
  return doc.save();
}

export async function applyPageNumbers(
  bytes: ArrayBuffer,
  position: PageNumberPosition = "bottom-center",
  prefix = "",
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length;

  pages.forEach((page, i) => {
    const label = `${prefix}${i + 1} / ${total}`;
    const size = 10;
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(label, size);
    const coords = pageNumberCoords(position, width, height, textWidth);
    page.drawText(label, {
      x: coords.x,
      y: coords.y,
      size,
      font,
      color: rgb(0.2, 0.2, 0.2),
    });
  });

  return doc.save();
}

export async function applySignatureImage(
  bytes: ArrayBuffer,
  imageBytes: ArrayBuffer,
  mime: string,
  opts?: {
    position?: SignaturePosition;
    lastPageOnly?: boolean;
    maxWidth?: number;
  },
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const image = mime.includes("png")
    ? await doc.embedPng(imageBytes)
    : await doc.embedJpg(imageBytes);

  const maxWidth = opts?.maxWidth ?? 160;
  const scale = Math.min(1, maxWidth / image.width);
  const drawW = image.width * scale;
  const drawH = image.height * scale;
  const position = opts?.position ?? "bottom-right";
  const pages = opts?.lastPageOnly
    ? [doc.getPages()[doc.getPageCount() - 1]!].filter(Boolean)
    : doc.getPages();

  for (const page of pages) {
    const { width, height } = page.getSize();
    const { x, y } = signatureCoords(position, width, height, drawW, drawH);
    page.drawImage(image, { x, y, width: drawW, height: drawH });
  }

  return doc.save();
}

/** Crop equal margins from each edge (0–40%). */
export async function cropMarginsPercent(
  bytes: ArrayBuffer,
  percent: number,
): Promise<Uint8Array> {
  const pct = Math.min(40, Math.max(0, percent));
  if (pct === 0) throw new Error("Set a crop margin above 0%.");
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const mx = (width * pct) / 100;
    const my = (height * pct) / 100;
    const cropW = width - mx * 2;
    const cropH = height - my * 2;
    if (cropW < 40 || cropH < 40) {
      throw new Error("Crop too aggressive for this page size.");
    }
    setPageBoxes(page, mx, my, cropW, cropH);
  }

  return doc.save();
}

function pageNumberCoords(
  position: PageNumberPosition,
  width: number,
  height: number,
  textWidth: number,
): { x: number; y: number } {
  const margin = 28;
  if (position === "bottom-right") {
    return { x: width - textWidth - margin, y: margin };
  }
  if (position === "top-right") {
    return { x: width - textWidth - margin, y: height - margin - 8 };
  }
  return { x: (width - textWidth) / 2, y: margin };
}

function signatureCoords(
  position: SignaturePosition,
  pageW: number,
  pageH: number,
  drawW: number,
  drawH: number,
): { x: number; y: number } {
  const margin = 36;
  if (position === "bottom-left") return { x: margin, y: margin };
  if (position === "center") {
    return { x: (pageW - drawW) / 2, y: (pageH - drawH) / 2 };
  }
  return { x: pageW - drawW - margin, y: margin };
}

function setPageBoxes(
  page: PDFPage,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  page.setCropBox(x, y, w, h);
  page.setMediaBox(x, y, w, h);
}
