import { describe, expect, it } from "vitest";
import { basenameWithoutExt, formatBytes } from "@/lib/download";
import { pageSizeForImage, placedImageSize } from "@/lib/pdf";

describe("formatBytes", () => {
  it("formats B / KB / MB", () => {
    expect(formatBytes(500)).toBe("500 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(2.87 * 1024 * 1024)).toBe("2.87 MB");
  });
});

describe("basenameWithoutExt", () => {
  it("strips extension", () => {
    expect(basenameWithoutExt("photo.JPG")).toBe("photo");
    expect(basenameWithoutExt("a.b.c.webp")).toBe("a.b.c");
    expect(basenameWithoutExt("noext")).toBe("noext");
  });
});

describe("pageSizeForImage", () => {
  it("uses landscape for wide images", () => {
    const page = pageSizeForImage(1600, 892);
    expect(page.orientation).toBe("landscape");
    expect(page.pageW).toBeGreaterThan(page.pageH);
  });

  it("uses portrait for tall images", () => {
    const page = pageSizeForImage(800, 1200);
    expect(page.orientation).toBe("portrait");
    expect(page.pageH).toBeGreaterThan(page.pageW);
  });
});

describe("placedImageSize", () => {
  it("fits inside margins", () => {
    const pageW = 841.89;
    const pageH = 595.28;
    const place = placedImageSize(1600, 892, pageW, pageH, "fit", 24);
    expect(place.drawW).toBeLessThanOrEqual(pageW - 48 + 0.01);
    expect(place.drawH).toBeLessThanOrEqual(pageH - 48 + 0.01);
    expect(place.x).toBeGreaterThanOrEqual(0);
    expect(place.y).toBeGreaterThanOrEqual(0);
  });
});
