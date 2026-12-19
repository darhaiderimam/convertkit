import { PDFDocument, degrees, rgb } from "pdf-lib";
import JSZip from "jszip";

export type PageRotation = 0 | 90 | 180 | 270;

export type OrganizePage = {
  /** Stable UI id */
  id: string;
  /** 0-based index in the source PDF */
  sourceIndex: number;
  /** Extra clockwise rotation applied on export */
  rotation: PageRotation;
};

export async function mergePdfBytes(files: ArrayBuffer[]): Promise<Uint8Array> {
  if (files.length < 2) throw new Error("Add at least two PDFs to merge.");
  const out = await PDFDocument.create();
  for (const bytes of files) {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const pages = await out.copyPages(doc, doc.getPageIndices());
    pages.forEach((page) => out.addPage(page));
  }
  return out.save();
}

export async function buildPdfFromPages(
  sourceBytes: ArrayBuffer,
  pages: OrganizePage[],
): Promise<Uint8Array> {
  if (!pages.length) throw new Error("No pages left to export.");
  const src = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const copied = await out.copyPages(
    src,
    pages.map((p) => p.sourceIndex),
  );
  copied.forEach((page, i) => {
    const extra = pages[i]!.rotation;
    if (extra) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + extra) % 360));
    }
    out.addPage(page);
  });
  return out.save();
}

export async function splitPdfToZip(
  sourceBytes: ArrayBuffer,
  pages: OrganizePage[],
  baseName = "page",
): Promise<Blob> {
  if (!pages.length) throw new Error("No pages to split.");
  const src = await PDFDocument.load(sourceBytes, { ignoreEncryption: true });
  const zip = new JSZip();

  for (let i = 0; i < pages.length; i += 1) {
    const item = pages[i]!;
    const out = await PDFDocument.create();
    const [page] = await out.copyPages(src, [item.sourceIndex]);
    if (!page) continue;
    if (item.rotation) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + item.rotation) % 360));
    }
    out.addPage(page);
    const bytes = await out.save();
    zip.file(
      `${baseName}-${String(i + 1).padStart(2, "0")}.pdf`,
      bytes,
    );
  }

  return zip.generateAsync({ type: "blob" });
}

export function nextRotation(current: PageRotation): PageRotation {
  return ((current + 90) % 360) as PageRotation;
}

/** Tiny blank PDF used in unit tests. */
export async function makeBlankPdf(pageCount = 1): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i += 1) {
    const page = doc.addPage([400, 500]);
    page.drawText(`Page ${i + 1}`, {
      x: 40,
      y: 430,
      size: 24,
      color: rgb(0.1, 0.1, 0.1),
    });
  }
  return doc.save();
}

export async function countPdfPages(bytes: ArrayBuffer): Promise<number> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}
