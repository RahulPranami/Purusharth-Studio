import {
  MAX_ZIP_BYTES,
  MAX_ZIP_PHOTOS,
  validateZipSelection,
} from "@purusharth/shared";
import JSZip from "jszip";

export interface DownloadablePhoto {
  id: string;
  url: string;
  previewUrl?: string;
  originalUrl?: string;
  caption: string;
  sizeBytes?: number;
  sizeMb?: number;
}

export interface BulkDownloadResult {
  includedCount: number;
  failedCount: number;
  archiveFilename: string;
  formats: string[];
  blob: Blob;
}

const ZIP_SIZE_EXCEEDED_MESSAGE =
  "ZIP download supports up to 500 MB (500,000,000 bytes) at a time.";

class ZipSizeLimitError extends Error {
  constructor(message: string = ZIP_SIZE_EXCEEDED_MESSAGE) {
    super(message);
    this.name = "ZipSizeLimitError";
  }
}

/**
 * Resolves a known declared byte size from exact `sizeBytes` or legacy `sizeMb`.
 * Returns `null` when size metadata is absent — never coerces unknown size to `0`.
 */
function resolveDeclaredByteSize(
  photo: Pick<DownloadablePhoto, "id" | "sizeBytes" | "sizeMb">
): number | null {
  if (photo.sizeBytes !== undefined) {
    return photo.sizeBytes;
  }
  if (photo.sizeMb !== undefined) {
    if (!Number.isFinite(photo.sizeMb) || photo.sizeMb < 0) {
      return photo.sizeMb;
    }
    return Math.round(photo.sizeMb * 1_000_000);
  }
  return null;
}

function sanitizeFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "photo"
  );
}

/**
 * Selects the exact image resource for the requested quality.
 * Original HD prefers `originalUrl ?? url`; WebP Preview prefers `previewUrl` or derives a 1200px WebP variant.
 */
export function resolvePhotoDownloadUrl(
  photo: Pick<DownloadablePhoto, "url" | "previewUrl" | "originalUrl">,
  quality: "original" | "web"
): string {
  if (quality === "original") {
    return photo.originalUrl ?? photo.url;
  }
  if (photo.previewUrl) {
    return photo.previewUrl;
  }
  if (photo.url.includes("lh3.googleusercontent.com") && !photo.url.includes("=")) {
    return `${photo.url}=w1200-rw`;
  }
  const separator = photo.url.includes("?") ? "&" : "?";
  return `${photo.url}${separator}format=webp&w=1200`;
}

/**
 * Derives the file extension from the HTTP Content-Type header, falling back to URL pathname.
 */
export function getExtensionFromContentType(
  contentType: string | null | undefined,
  url: string
): string {
  const mime = (contentType ?? "").split(";")[0].trim().toLowerCase();
  if (mime === "image/webp") return "webp";
  if (mime === "image/png") return "png";
  if (mime === "image/heic") return "heic";
  if (mime === "image/heif") return "heif";
  if (mime === "image/jpeg" || mime === "image/jpg") return "jpg";

  try {
    const pathname = new URL(url).pathname.toLowerCase();
    const match = pathname.match(/\.(webp|png|jpe?g|heic|heif)$/);
    if (match) return match[1] === "jpeg" ? "jpg" : match[1];
  } catch {
    // ignore relative or malformed URLs
  }
  return "jpg";
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

/**
 * Reads a fetch Response body incrementally, aborting and releasing chunks
 * immediately if actual downloaded bytes exceed `remainingBytes`.
 */
async function readResponseBytesWithLimit(
  res: Response,
  remainingBytes: number,
  controller: AbortController
): Promise<Uint8Array> {
  const contentLengthRaw = res.headers.get("content-length");
  if (contentLengthRaw !== null) {
    const declaredLength = Number(contentLengthRaw);
    if (
      Number.isSafeInteger(declaredLength) &&
      declaredLength >= 0 &&
      declaredLength > remainingBytes
    ) {
      controller.abort();
      await res.body?.cancel().catch(() => undefined);
      throw new ZipSizeLimitError();
    }
  }

  if (res.body && typeof res.body.getReader === "function") {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.byteLength === 0) continue;

        total += value.byteLength;
        if (total > remainingBytes) {
          chunks.length = 0;
          await reader.cancel().catch(() => undefined);
          controller.abort();
          throw new ZipSizeLimitError();
        }
        chunks.push(value);
      }
    } catch (err) {
      chunks.length = 0;
      throw err;
    }

    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    chunks.length = 0;
    return merged;
  }

  const buffer = await res.arrayBuffer();
  if (buffer.byteLength > remainingBytes) {
    controller.abort();
    throw new ZipSizeLimitError();
  }
  return new Uint8Array(buffer);
}

/**
 * Builds a ZIP archive of the selected photos and triggers browser download.
 * Validates count, known sizes, and actual streamed response bytes against 50 photos / 500,000,000 bytes.
 */
export async function buildPhotosZip(
  photos: readonly DownloadablePhoto[],
  options: { archiveName: string; quality: "original" | "web"; fetcher?: typeof fetch }
): Promise<BulkDownloadResult> {
  if (photos.length === 0) {
    throw new Error("Select at least one photo to download as a ZIP.");
  }
  if (photos.length > MAX_ZIP_PHOTOS) {
    throw new Error(
      `ZIP download supports up to ${MAX_ZIP_PHOTOS} photos at a time (${photos.length} selected).`
    );
  }

  const knownSizedPhotos: { id: string; sizeBytes: number }[] = [];
  for (const photo of photos) {
    const declaredBytes = resolveDeclaredByteSize(photo);
    if (declaredBytes !== null) {
      knownSizedPhotos.push({ id: photo.id, sizeBytes: declaredBytes });
    }
  }
  if (knownSizedPhotos.length > 0) {
    const preflight = validateZipSelection(knownSizedPhotos);
    if (!preflight.ok) {
      throw new Error(preflight.reason);
    }
  }

  const fetcher = options.fetcher ?? fetch;
  const zip = new JSZip();
  let includedCount = 0;
  let failedCount = 0;
  let actualDownloadedBytes = 0;
  const formats: string[] = [];

  for (let index = 0; index < photos.length; index += 1) {
    const photo = photos[index];
    const controller = new AbortController();
    const targetUrl = resolvePhotoDownloadUrl(photo, options.quality);

    try {
      const res = await fetcher(targetUrl, { signal: controller.signal });
      if (!res.ok) {
        failedCount += 1;
        continue;
      }

      const remainingBytes = MAX_ZIP_BYTES - actualDownloadedBytes;
      const bytes = await readResponseBytesWithLimit(res, remainingBytes, controller);
      actualDownloadedBytes += bytes.byteLength;

      const prefix = String(index + 1).padStart(3, "0");
      const ext = getExtensionFromContentType(res.headers.get("content-type"), targetUrl);
      formats.push(ext);
      zip.file(`${prefix}-${sanitizeFilename(photo.caption)}.${ext}`, bytes);
      includedCount += 1;
    } catch (err) {
      if (err instanceof ZipSizeLimitError) {
        throw err;
      }
      failedCount += 1;
    }
  }

  if (includedCount === 0) {
    throw new Error("Unable to fetch selected photos for ZIP download.");
  }

  const blob = await zip.generateAsync({ type: "blob" });
  const isAllWebp = formats.length > 0 && formats.every((f) => f === "webp");
  const suffix =
    options.quality === "original" ? "original-hd" : isAllWebp ? "webp-preview" : "preview";
  const archiveFilename = `${sanitizeFilename(options.archiveName)}-${suffix}.zip`;
  return { includedCount, failedCount, archiveFilename, formats, blob };
}

export async function downloadPhotosAsZip(
  photos: readonly DownloadablePhoto[],
  options: { archiveName: string; quality: "original" | "web" }
): Promise<BulkDownloadResult> {
  const result = await buildPhotosZip(photos, options);
  triggerBrowserDownload(result.blob, result.archiveFilename);
  return result;
}

export async function downloadSinglePhoto(
  photo: DownloadablePhoto,
  quality: "original" | "web",
  fetcher: typeof fetch = fetch
): Promise<string> {
  const targetUrl = resolvePhotoDownloadUrl(photo, quality);
  const res = await fetcher(targetUrl);
  if (!res.ok) {
    throw new Error("Unable to download photo.");
  }
  const blob = await res.blob();
  const ext = getExtensionFromContentType(res.headers.get("content-type"), targetUrl);
  const filename = `${sanitizeFilename(photo.caption)}.${ext}`;
  triggerBrowserDownload(blob, filename);
  return filename;
}
