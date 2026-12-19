import { describe, expect, it } from "vitest";
import { grayscalePixels } from "@/lib/pdf-optimize";

describe("grayscalePixels", () => {
  it("sets RGB channels equal", () => {
    const data = new Uint8ClampedArray([255, 0, 0, 255, 0, 128, 0, 255]);
    grayscalePixels(data);
    expect(data[0]).toBe(data[1]);
    expect(data[1]).toBe(data[2]);
    expect(data[3]).toBe(255);
    expect(data[4]).toBe(data[5]);
    expect(data[5]).toBe(data[6]);
  });
});
