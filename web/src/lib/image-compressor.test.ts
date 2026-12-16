import { describe, expect, it } from "vitest";
import {
  MAX_COMPRESSED_WEBP_BYTES,
  MAX_IMAGE_EDGE_PX,
  calculateScaledDimensions,
  compressImageToWebP,
  isSupportedImageMime,
  type ImageEncoderDeps,
} from "./image-compressor";

function makeFakeDeps(sizeByQuality: Record<number, number>): ImageEncoderDeps {
  return {
    decodeDimensions: async () => ({
      width: 2560,
      height: 1920,
      drawToCanvas: async (w, h) => ({ width: w, height: h }) as HTMLCanvasElement,
    }),
    encodeCanvasToWebP: async (_canvas, quality) => {
      const size = sizeByQuality[quality] ?? 200 * 1024;
      return new Blob([new Uint8Array(size)], { type: "image/webp" });
    },
    createPreviewUrl: () => "blob:mock-preview",
  };
}

describe("image-compressor", () => {
  it("validates supported MIME types", () => {
    expect(isSupportedImageMime("image/jpeg")).toBe(true);
    expect(isSupportedImageMime("image/png")).toBe(true);
    expect(isSupportedImageMime("image/webp")).toBe(true);
    expect(isSupportedImageMime("application/pdf")).toBe(false);
  });

  it("scales landscape and portrait dimensions down to max 1280px edge", () => {
    expect(calculateScaledDimensions(2560, 1920)).toEqual({
      width: MAX_IMAGE_EDGE_PX,
      height: 960,
    });
    expect(calculateScaledDimensions(1000, 2000)).toEqual({
      width: 640,
      height: MAX_IMAGE_EDGE_PX,
    });
    expect(calculateScaledDimensions(800, 600)).toEqual({
      width: 800,
      height: 600,
    });
  });

  it("compresses photo to WebP under 500KB using iterative quality steps", async () => {
    const source = new File([new Uint8Array(900 * 1024)], "lunch.jpg", {
      type: "image/jpeg",
    });

    const result = await compressImageToWebP(source, {
      deps: makeFakeDeps({
        0.84: 650 * 1024,
        0.72: 410 * 1024,
      }),
    });

    expect(result.file.type).toBe("image/webp");
    expect(result.file.name).toBe("lunch.webp");
    expect(result.width).toBe(1280);
    expect(result.height).toBe(960);
    expect(result.compressedBytes).toBeLessThanOrEqual(MAX_COMPRESSED_WEBP_BYTES);
    expect(result.previewUrl).toBe("blob:mock-preview");
  });

  it("rejects unsupported MIME types", async () => {
    const invalid = new File([new Uint8Array(100)], "doc.txt", {
      type: "text/plain",
    });

    await expect(compressImageToWebP(invalid)).rejects.toThrow(
      /Unsupported image format/i,
    );
  });

  it("fails if even lowest quality step stays above 500KB", async () => {
    const source = new File([new Uint8Array(1200 * 1024)], "huge.png", {
      type: "image/png",
    });

    await expect(
      compressImageToWebP(source, {
        deps: makeFakeDeps({
          0.84: 800 * 1024,
          0.72: 700 * 1024,
          0.6: 620 * 1024,
          0.48: 550 * 1024,
          0.36: 520 * 1024,
        }),
      }),
    ).rejects.toThrow(/below 500 KB/i);
  });
});
