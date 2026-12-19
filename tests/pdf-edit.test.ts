import { describe, expect, it } from "vitest";
import {
  applyPageNumbers,
  applyWatermark,
  cropMarginsPercent,
  readPdfMeta,
  writePdfMeta,
} from "@/lib/pdf-edit";
import { makeBlankPdf } from "@/lib/pdf-organize";

function toBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

describe("pdf edit", () => {
  it("writes and reads metadata", async () => {
    const src = await makeBlankPdf(1);
    const updated = await writePdfMeta(toBuffer(src), {
      title: "ConvertKit Spec",
      author: "HYDAR",
      keywords: "pdf, edit",
    });
    const meta = await readPdfMeta(toBuffer(updated));
    expect(meta.title).toBe("ConvertKit Spec");
    expect(meta.author).toBe("HYDAR");
    expect(meta.keywords).toContain("pdf");
    expect(meta.pageCount).toBe(1);
  });

  it("applies watermark without dropping pages", async () => {
    const src = await makeBlankPdf(2);
    const out = await applyWatermark(toBuffer(src), "DRAFT", { opacity: 0.2 });
    const meta = await readPdfMeta(toBuffer(out));
    expect(meta.pageCount).toBe(2);
    expect(out.byteLength).toBeGreaterThan(100);
  });

  it("adds page numbers", async () => {
    const src = await makeBlankPdf(3);
    const out = await applyPageNumbers(toBuffer(src), "bottom-center", "p ");
    expect((await readPdfMeta(toBuffer(out))).pageCount).toBe(3);
  });

  it("crops margins", async () => {
    const src = await makeBlankPdf(1);
    const out = await cropMarginsPercent(toBuffer(src), 5);
    expect((await readPdfMeta(toBuffer(out))).pageCount).toBe(1);
  });
});
