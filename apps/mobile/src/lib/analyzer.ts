import { File as ExpoFile } from 'expo-file-system';
import { Platform } from 'react-native';

export const R2_PUBLIC_BASE_URL = (
  process.env.EXPO_PUBLIC_R2_PUBLIC_URL ||
  'https://purusharth-studio.rahulpranami.in'
).replace(/\/+$/, '');

export function getAnalyzerBaseUrl(): string {
  return (process.env.EXPO_PUBLIC_ANALYZER_URL || '').replace(/\/+$/, '');
}

export function isAnalyzerConfigured(): boolean {
  return getAnalyzerBaseUrl().length > 0;
}

export interface AnalyzerUploadResponse {
  message: string;
  key: string;
  etag: string;
  size_bytes: number;
}

export interface AnalyzerIndexResponse {
  object_key: string;
  status: string;
  faces_detected: number;
  message: string;
}

export interface AnalyzerAggregatedMatch {
  image_key: string;
  best_similarity: number;
  min_distance: number;
  match_count: number;
}

export interface AnalyzerMatchResponse {
  total_faces_in_query: number;
  matched_photos_count: number;
  threshold_applied: number;
  top_matches: AnalyzerAggregatedMatch[];
}

export interface MobileMatchedPhoto {
  id: string;
  eventId: string;
  url: string;
  caption: string;
  category: string;
  similarity: number;
  matchCount: number;
}

function buildUploadFormData(
  uri: string,
  name: string,
  mimeType: string,
  useNativeExpoFile: boolean
): FormData {
  const form = new FormData();
  if (useNativeExpoFile && Platform.OS !== 'web') {
    form.append('file', new ExpoFile(uri) as unknown as Blob);
  } else {
    form.append('file', {
      uri,
      name,
      type: mimeType,
    } as unknown as Blob);
  }
  return form;
}

export function resolveR2MediaUrl(imageKey: string): string {
  const trimmed = imageKey.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  const cleanKey = trimmed.replace(/^\/+/, '');
  const encodedPath = cleanKey.split('/').map(encodeURIComponent).join('/');
  return `${R2_PUBLIC_BASE_URL}/${encodedPath}`;
}

async function readErrorDetail(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: string; error?: string };
    return data.detail || data.error || fallback;
  } catch {
    return fallback;
  }
}

/**
 * Uploads a photo to Cloudflare R2 via Purusharth-Studio-Analyzer (`POST /test/upload-photo`)
 * and triggers face indexing (`POST /index/r2-object`) for the event's `collection_scope`.
 */
export async function uploadPhotoToR2AndIndex(params: {
  uri: string;
  name: string;
  mimeType?: string;
  eventId: string;
  collectionScope?: string;
  fetcher?: typeof fetch;
}): Promise<{ upload: AnalyzerUploadResponse; index: AnalyzerIndexResponse }> {
  const baseUrl = getAnalyzerBaseUrl();
  if (!baseUrl) {
    throw new Error('Analyzer URL is not configured (EXPO_PUBLIC_ANALYZER_URL).');
  }
  const fetcher = params.fetcher ?? fetch;
  const mimeType = params.mimeType || 'image/jpeg';
  const uploadForm = buildUploadFormData(params.uri, params.name, mimeType, !params.fetcher);
  uploadForm.append('key_prefix', `events/${params.eventId}/`);

  const uploadRes = await fetcher(`${baseUrl}/test/upload-photo`, {
    method: 'POST',
    body: uploadForm,
  });
  if (!uploadRes.ok) {
    throw new Error(await readErrorDetail(uploadRes, `R2 upload failed (${uploadRes.status}).`));
  }
  const upload = (await uploadRes.json()) as AnalyzerUploadResponse;

  const indexRes = await fetcher(`${baseUrl}/index/r2-object`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      object_key: upload.key,
      collection_scope: params.collectionScope ?? params.eventId,
      force_reindex: false,
    }),
  });
  if (!indexRes.ok) {
    throw new Error(await readErrorDetail(indexRes, `Face indexing failed (${indexRes.status}).`));
  }
  const index = (await indexRes.json()) as AnalyzerIndexResponse;

  return { upload, index };
}

/**
 * Sends a selfie to Purusharth-Studio-Analyzer (`POST /selfie/match`)
 * and maps `top_matches` to renderable photo items.
 */
export async function matchSelfieWithAnalyzer(params: {
  uri: string;
  name?: string;
  mimeType?: string;
  collectionScope: string;
  threshold?: number;
  topK?: number;
  fetcher?: typeof fetch;
}): Promise<{ response: AnalyzerMatchResponse; photos: MobileMatchedPhoto[] }> {
  const baseUrl = getAnalyzerBaseUrl();
  if (!baseUrl) {
    throw new Error('Analyzer URL is not configured (EXPO_PUBLIC_ANALYZER_URL).');
  }
  const fetcher = params.fetcher ?? fetch;
  const form = buildUploadFormData(
    params.uri,
    params.name || 'selfie.jpg',
    params.mimeType || 'image/jpeg',
    !params.fetcher
  );
  form.append('collection_scope', params.collectionScope);
  if (params.threshold !== undefined) {
    form.append('threshold', String(params.threshold));
  }
  form.append('top_k', String(params.topK ?? 50));

  const res = await fetcher(`${baseUrl}/selfie/match`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    throw new Error(await readErrorDetail(res, `Selfie matching failed (${res.status}).`));
  }
  const response = (await res.json()) as AnalyzerMatchResponse;
  const photos: MobileMatchedPhoto[] = response.top_matches.map((match) => {
    const filename = match.image_key.split('/').pop() || match.image_key;
    return {
      id: `az-${match.image_key}`,
      eventId: params.collectionScope,
      url: resolveR2MediaUrl(match.image_key),
      caption: `${filename} (${Math.round(match.best_similarity * 100)}% match)`,
      category: 'Matched',
      similarity: match.best_similarity,
      matchCount: match.match_count,
    };
  });

  return { response, photos };
}
