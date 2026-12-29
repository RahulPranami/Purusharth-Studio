import JSZip from "jszip";

export interface DownloadablePhoto {
  id: string;
  url: string;
  previewUrl?: string;
  originalUrl?: string;
  caption: string;
}

export interface BulkDownloadResult {
  includedCount: number;
  failedCount: number;
  archiveFilename: string;
  formats: string[];
  blob: Blob;
}

function sanitizeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "photo";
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
 * Builds a ZIP archive of the selected photos and triggers browser download.
 * Fetches the quality-specific resource and sets file extensions from Content-Type.
 */
export async function buildPhotosZip(
  photos: readonly DownloadablePhoto[],
  options: { archiveName: string; quality: "original" | "web"; fetcher?: typeof fetch }
): Promise<BulkDownloadResult> {
  if (photos.length === 0) {
    throw new Error("Select at least one photo to download.");
  }

  const fetcher = options.fetcher ?? fetch;
  const zip = new JSZip();
  let includedCount = 0;
  let failedCount = 0;
  const formats: string[] = [];

  await Promise.all(
    photos.map(async (photo, index) => {
      try {
        const targetUrl = resolvePhotoDownloadUrl(photo, options.quality);
        const res = await fetcher(targetUrl);
        if (!res.ok) {
          failedCount += 1;
          return;
        }
        const buffer = await res.arrayBuffer();
        const prefix = String(index + 1).padStart(3, "0");
        const ext = getExtensionFromContentType(res.headers.get("content-type"), targetUrl);
        formats.push(ext);
        zip.file(`${prefix}-${sanitizeFilename(photo.caption)}.${ext}`, buffer);
        includedCount += 1;
      } catch {
        failedCount += 1;
      }
    })
  );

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
