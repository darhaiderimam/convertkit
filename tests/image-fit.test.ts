import { describe, expect, it } from "vitest";
import {
  RESIZE_MAX,
  RESIZE_MIN,
  clampResizeDim,
  fitSize,
  targetSize,
} from "@/lib/image";

describe("fitSize", () => {
  it("keeps smaller images unchanged", () => {
    expect(fitSize(800, 600, 1280, 1280)).toEqual({ width: 800, height: 600 });
  });

  it("scales down to fit max box", () => {
    const size = fitSize(2000, 1000, 1000, 1000);
    expect(size.width).toBe(1000);
    expect(size.height).toBe(500);
  });

  it("clamps absurd caps before fitting", () => {
    const size = fitSize(2000, 1000, 3_000_000, 3_000_000);
    expect(size).toEqual({ width: 2000, height: 1000 });
  });

  it("does not enlarge in fit mode when under both caps", () => {
    // The bug users hit: 1600×892 with huge maxW + maxH 1280 → height fits, no shrink.
    const size = fitSize(1600, 892, 8000, 1280);
    expect(size).toEqual({ width: 1600, height: 892 });
  });
});

describe("targetSize", () => {
  it("scales to exact width (1600×892 → 1280 wide)", () => {
    expect(targetSize(1600, 892, "width", 1280, 1280)).toEqual({
      width: 1280,
      height: 714,
    });
  });

  it("scales to exact height", () => {
    expect(targetSize(1600, 892, "height", 1280, 446)).toEqual({
      width: 800,
      height: 446,
    });
  });

  it("fit mode still only shrinks when over box", () => {
    expect(targetSize(1600, 892, "fit", 1280, 1280)).toEqual({
      width: 1280,
      height: 714,
    });
  });
});

describe("clampResizeDim", () => {
  it("enforces min and max", () => {
    expect(clampResizeDim(0)).toBe(RESIZE_MIN);
    expect(clampResizeDim(3_000_000)).toBe(RESIZE_MAX);
    expect(clampResizeDim(640)).toBe(640);
  });
});
