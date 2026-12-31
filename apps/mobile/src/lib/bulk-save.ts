import { MAX_ZIP_PHOTOS, validateZipSelection } from '@purusharth/shared';
import { Directory, File, Paths } from 'expo-file-system';
import { requestPermissionsAsync, saveToLibraryAsync } from 'expo-media-library';
import { Platform } from 'react-native';

export interface SaveablePhoto {
  id: string;
  url: string;
  previewUrl?: string;
  originalUrl?: string;
  caption: string;
  sizeBytes?: number;
  sizeMb?: number;
}

function resolveDeclaredMobileByteSize(
  photo: Pick<SaveablePhoto, 'sizeBytes' | 'sizeMb'>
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

export type BulkSaveStatus = 'saved' | 'permission-denied' | 'cancelled' | 'failed';

export interface BulkSaveResult {
  status: BulkSaveStatus;
  savedCount: number;
  failedCount: number;
  formats: string[];
  message: string;
}

export function resolveMobilePhotoUrl(
  photo: Pick<SaveablePhoto, 'url' | 'previewUrl' | 'originalUrl'>,
  downloadOriginal: boolean
): string {
  const isVideo = /\.(mp4|mov|webm|m4v)(\?|$)/i.test(photo.url);
  if (isVideo) {
    return photo.originalUrl ?? photo.url;
  }
  if (downloadOriginal) {
    return photo.originalUrl ?? photo.url;
  }
  if (photo.previewUrl) {
    return photo.previewUrl;
  }
  if (photo.url.includes('lh3.googleusercontent.com') && !photo.url.includes('=')) {
    return `${photo.url}=w1200-rw`;
  }
  const sep = photo.url.includes('?') ? '&' : '?';
  return `${photo.url}${sep}format=webp&w=1200`;
}

/**
 * Resolves the actual image extension from HTTP Content-Type first, then URL pathname.
 * Never assumes WebP when Content-Type or URL indicates another format (e.g. PNG, HEIC, JPEG).
 */
export function resolveImageExtension(
  contentType: string | null | undefined,
  url: string
): string {
  const mime = (contentType ?? '').split(';')[0].trim().toLowerCase();
  if (mime === 'image/webp') return 'webp';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/heic') return 'heic';
  if (mime === 'image/heif') return 'heif';
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'jpg';
  if (mime === 'video/mp4') return 'mp4';
  if (mime === 'video/quicktime') return 'mov';
  if (mime === 'video/webm') return 'webm';
  if (mime === 'video/x-m4v') return 'm4v';

  try {
    const pathname = new URL(url).pathname.toLowerCase();
    const match = pathname.match(/\.(webp|png|jpe?g|heic|heif|mp4|mov|webm|m4v)$/);
    if (match) return match[1] === 'jpeg' ? 'jpg' : match[1];
  } catch {
    // ignore malformed URLs
  }
  return 'jpg';
}

function sanitizeBase(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'photo';
}

function describeQuality(downloadOriginal: boolean, formats: readonly string[]): string {
  if (downloadOriginal) return 'Original HD';
  return formats.length > 0 && formats.every((f) => f === 'webp') ? 'WebP Preview' : 'Preview';
}

/**
 * Downloads and saves actual photo files to the device Media Library (native)
 * or triggers browser file downloads (web). Preserves the actual image format (PNG, HEIC, JPEG, WebP).
 */
export async function savePhotosToDevice(
  photos: SaveablePhoto[],
  options: { downloadOriginal: boolean; signal?: AbortSignal }
): Promise<BulkSaveResult> {
  if (photos.length === 0) {
    return {
      status: 'failed',
      savedCount: 0,
      failedCount: 0,
      formats: [],
      message: 'Select at least one photo to save.',
    };
  }
  if (photos.length > MAX_ZIP_PHOTOS) {
    return {
      status: 'failed',
      savedCount: 0,
      failedCount: 0,
      formats: [],
      message: `Bulk save supports up to ${MAX_ZIP_PHOTOS} photos at a time (${photos.length} selected).`,
    };
  }
  const knownSizedPhotos: { id: string; sizeBytes: number }[] = [];
  for (const photo of photos) {
    const declaredBytes = resolveDeclaredMobileByteSize(photo);
    if (declaredBytes !== null) {
      knownSizedPhotos.push({ id: photo.id, sizeBytes: declaredBytes });
    }
  }
  if (knownSizedPhotos.length > 0) {
    const preflight = validateZipSelection(knownSizedPhotos);
    if (!preflight.ok) {
      return {
        status: 'failed',
        savedCount: 0,
        failedCount: 0,
        formats: [],
        message: preflight.reason,
      };
    }
  }

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    let savedCount = 0;
    let failedCount = 0;
    const formats: string[] = [];

    for (const photo of photos) {
      if (options.signal?.aborted) {
        return {
          status: 'cancelled',
          savedCount,
          failedCount,
          formats,
          message: `Download cancelled (${savedCount} saved).`,
        };
      }
      try {
        const targetUrl = resolveMobilePhotoUrl(photo, options.downloadOriginal);
        const res = await fetch(targetUrl, { signal: options.signal });
        if (!res.ok) {
          failedCount += 1;
          continue;
        }
        const blob = await res.blob();
        const ext = resolveImageExtension(res.headers.get('content-type'), targetUrl);
        formats.push(ext);
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = `${sanitizeBase(photo.caption)}.${ext}`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        savedCount += 1;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return {
            status: 'cancelled',
            savedCount,
            failedCount,
            formats,
            message: `Download cancelled (${savedCount} saved).`,
          };
        }
        failedCount += 1;
      }
    }

    if (savedCount === 0) {
      return {
        status: 'failed',
        savedCount: 0,
        failedCount,
        formats,
        message: 'Unable to download selected photos.',
      };
    }

    const qualityLabel = describeQuality(options.downloadOriginal, formats);
    return {
      status: 'saved',
      savedCount,
      failedCount,
      formats,
      message: `Saved ${savedCount} photo(s) [${qualityLabel}]${failedCount > 0 ? ` (${failedCount} failed)` : ''}.`,
    };
  }

  const permission = await requestPermissionsAsync(true);
  if (permission.status !== 'granted') {
    return {
      status: 'permission-denied',
      savedCount: 0,
      failedCount: 0,
      formats: [],
      message: 'Photo library permission was denied. Enable Photos access in device Settings to save images.',
    };
  }

  let savedCount = 0;
  let failedCount = 0;
  const formats: string[] = [];
  const cacheDir = new Directory(Paths.cache);

  for (const photo of photos) {
    if (options.signal?.aborted) {
      return {
        status: 'cancelled',
        savedCount,
        failedCount,
        formats,
        message: `Save cancelled (${savedCount} saved).`,
      };
    }

    const targetUrl = resolveMobilePhotoUrl(photo, options.downloadOriginal);
    let downloaded: File | null = null;
    let renamed: File | null = null;

    try {
      // Passing Directory lets expo-file-system derive filename & extension from response headers.
      downloaded = await File.downloadFileAsync(targetUrl, cacheDir, { idempotent: true });
      const detectedExt = resolveImageExtension(downloaded.type, downloaded.uri || targetUrl);
      const currentExt = downloaded.extension.replace(/^\./, '').toLowerCase();
      const normalizedCurrent = currentExt === 'jpeg' ? 'jpg' : currentExt;

      let fileToSave = downloaded;
      if (!normalizedCurrent || (downloaded.type && normalizedCurrent !== detectedExt)) {
        renamed = new File(Paths.cache, `ps-${photo.id}-${Date.now()}.${detectedExt}`);
        downloaded.move(renamed);
        fileToSave = renamed;
      }

      const finalExt = fileToSave.extension.replace(/^\./, '').toLowerCase() || detectedExt;
      formats.push(finalExt === 'jpeg' ? 'jpg' : finalExt);
      await saveToLibraryAsync(fileToSave.uri);
      savedCount += 1;
    } catch {
      failedCount += 1;
    } finally {
      try {
        if (renamed?.exists) renamed.delete();
        else if (downloaded?.exists) downloaded.delete();
      } catch {
        // ignore cleanup failure
      }
    }
  }

  if (savedCount === 0) {
    return {
      status: 'failed',
      savedCount: 0,
      failedCount,
      formats,
      message: 'Unable to download and save selected photos to your device library.',
    };
  }

  const qualityLabel = describeQuality(options.downloadOriginal, formats);
  return {
    status: 'saved',
    savedCount,
    failedCount,
    formats,
    message: `Saved ${savedCount} photo(s) [${qualityLabel}] to your Photos library${failedCount > 0 ? ` (${failedCount} failed)` : ''}.`,
  };
}
