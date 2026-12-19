import { describe, expect, it } from "vitest";
import {
  buildPdfFromPages,
  countPdfPages,
  makeBlankPdf,
  mergePdfBytes,
  nextRotation,
  splitPdfToZip,
} from "@/lib/pdf-organize";

function toBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

describe("pdf organize", () => {
  it("rotates angles in 90° steps", () => {
    expect(nextRotation(0)).toBe(90);
    expect(nextRotation(270)).toBe(0);
  });

  it("merges two PDFs", async () => {
    const a = await makeBlankPdf(1);
    const b = await makeBlankPdf(2);
    const merged = await mergePdfBytes([toBuffer(a), toBuffer(b)]);
    expect(await countPdfPages(toBuffer(merged))).toBe(3);
  });

  it("reorders and drops pages on export", async () => {
    const src = await makeBlankPdf(3);
    const out = await buildPdfFromPages(toBuffer(src), [
      { id: "2", sourceIndex: 2, rotation: 0 },
      { id: "0", sourceIndex: 0, rotation: 90 },
    ]);
    expect(await countPdfPages(toBuffer(out))).toBe(2);
  });

  it("splits pages into a zip", async () => {
    const src = await makeBlankPdf(2);
    const zip = await splitPdfToZip(
      toBuffer(src),
      [
        { id: "a", sourceIndex: 0, rotation: 0 },
        { id: "b", sourceIndex: 1, rotation: 0 },
      ],
      "doc",
    );
    expect(zip.type).toContain("zip");
    expect(zip.size).toBeGreaterThan(20);
  });
});
