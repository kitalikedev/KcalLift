export const MAX_IMAGE_EDGE_PX = 1280;
export const MAX_COMPRESSED_WEBP_BYTES = 500 * 1024;
export const MAX_INPUT_IMAGE_BYTES = 15 * 1024 * 1024;

const SUPPORTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const QUALITY_STEPS = [0.84, 0.72, 0.6, 0.48, 0.36] as const;

export type CompressedImageResult = {
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
};

export type ImageEncoderDeps = {
  decodeDimensions: (file: File) => Promise<{
    width: number;
    height: number;
    drawToCanvas: (targetWidth: number, targetHeight: number) => Promise<HTMLCanvasElement>;
  }>;
  encodeCanvasToWebP: (canvas: HTMLCanvasElement, quality: number) => Promise<Blob>;
  createPreviewUrl: (blob: Blob) => string;
};

export function isSupportedImageMime(mimeType: string): boolean {
  return SUPPORTED_MIME_TYPES.has(mimeType.toLowerCase());
}

export function calculateScaledDimensions(
  width: number,
  height: number,
  maxEdge: number = MAX_IMAGE_EDGE_PX,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    throw new Error("Image dimensions must be positive.");
  }
  const longest = Math.max(width, height);
  if (longest <= maxEdge) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function createBrowserEncoderDeps(): ImageEncoderDeps {
  return {
    decodeDimensions: async (file) => {
      const bitmap = await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        drawToCanvas: async (targetWidth, targetHeight) => {
          const canvas = document.createElement("canvas");
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            bitmap.close();
            throw new Error("Unable to acquire 2D canvas context.");
          }
          ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
          bitmap.close();
          return canvas;
        },
      };
    },
    encodeCanvasToWebP: (canvas, quality) =>
      new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("WebP encoding returned an empty blob."));
              return;
            }
            resolve(blob);
          },
          "image/webp",
          quality,
        );
      }),
    createPreviewUrl: (blob) => URL.createObjectURL(blob),
  };
}

export async function compressImageToWebP(
  file: File,
  options?: {
    maxEdge?: number;
    maxBytes?: number;
    deps?: ImageEncoderDeps;
  },
): Promise<CompressedImageResult> {
  const maxEdge = options?.maxEdge ?? MAX_IMAGE_EDGE_PX;
  const maxBytes = options?.maxBytes ?? MAX_COMPRESSED_WEBP_BYTES;
  const deps = options?.deps ?? createBrowserEncoderDeps();

  if (!isSupportedImageMime(file.type)) {
    throw new Error("Unsupported image format. Upload JPEG, PNG, or WebP.");
  }
  if (file.size > MAX_INPUT_IMAGE_BYTES) {
    throw new Error("Image file exceeds the 15 MB input limit.");
  }

  const decoded = await deps.decodeDimensions(file);
  const target = calculateScaledDimensions(decoded.width, decoded.height, maxEdge);
  const canvas = await decoded.drawToCanvas(target.width, target.height);

  let selectedBlob: Blob | null = null;
  for (const quality of QUALITY_STEPS) {
    const candidate = await deps.encodeCanvasToWebP(canvas, quality);
    selectedBlob = candidate;
    if (candidate.size <= maxBytes) {
      break;
    }
  }

  if (!selectedBlob || selectedBlob.size > maxBytes) {
    throw new Error("Could not compress meal photo below 500 KB.");
  }

  const baseName = file.name.replace(/\.[^.]+$/, "") || "meal";
  const webpFile = new File([selectedBlob], `${baseName}.webp`, {
    type: "image/webp",
    lastModified: Date.now(),
  });

  return {
    file: webpFile,
    previewUrl: deps.createPreviewUrl(webpFile),
    width: target.width,
    height: target.height,
    originalBytes: file.size,
    compressedBytes: webpFile.size,
  };
}
