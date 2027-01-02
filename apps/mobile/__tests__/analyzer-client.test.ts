import {
  matchSelfieWithAnalyzer,
  uploadPhotoToR2AndIndex,
} from '../src/lib/analyzer';

describe('Mobile Analyzer Integration Client', () => {
  const ORIGINAL_ENV = process.env.EXPO_PUBLIC_ANALYZER_URL;

  afterEach(() => {
    process.env.EXPO_PUBLIC_ANALYZER_URL = ORIGINAL_ENV;
  });

  it('uploads photo to R2 via /test/upload-photo and indexes via /index/r2-object', async () => {
    process.env.EXPO_PUBLIC_ANALYZER_URL = 'https://analyzer.example.com';

    const calls: string[] = [];
    const mockFetch = jest.fn(async (url: RequestInfo | URL) => {
      calls.push(String(url));
      if (String(url).endsWith('/test/upload-photo')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            message: 'ok',
            key: 'events/vidhi-raj/shot.jpg',
            etag: 'etag-1',
            size_bytes: 12345,
          }),
        } as unknown as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          object_key: 'events/vidhi-raj/shot.jpg',
          status: 'indexed',
          faces_detected: 2,
          message: 'Indexed 2 faces',
        }),
      } as unknown as Response;
    });

    const result = await uploadPhotoToR2AndIndex({
      uri: 'file:///cache/shot.jpg',
      name: 'shot.jpg',
      eventId: 'vidhi-raj',
      fetcher: mockFetch as unknown as typeof fetch,
    });

    expect(calls).toEqual([
      'https://analyzer.example.com/test/upload-photo',
      'https://analyzer.example.com/index/r2-object',
    ]);
    expect(result.upload.key).toBe('events/vidhi-raj/shot.jpg');
    expect(result.index.faces_detected).toBe(2);
  });

  it('propagates R2 upload failure so Mobile upload queue can retry', async () => {
    process.env.EXPO_PUBLIC_ANALYZER_URL = 'https://analyzer.example.com';

    const failFetch = jest.fn(async () => ({
      ok: false,
      status: 503,
      json: async () => ({ detail: 'Cloudflare R2 is not configured.' }),
    }));

    await expect(
      uploadPhotoToR2AndIndex({
        uri: 'file:///cache/shot.jpg',
        name: 'shot.jpg',
        eventId: 'vidhi-raj',
        fetcher: failFetch as unknown as typeof fetch,
      })
    ).rejects.toThrow('Cloudflare R2 is not configured.');
  });

  it('matches selfie via /selfie/match and maps top_matches to renderable photos', async () => {
    process.env.EXPO_PUBLIC_ANALYZER_URL = 'https://analyzer.example.com';

    const mockFetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        total_faces_in_query: 1,
        matched_photos_count: 1,
        threshold_applied: 0.45,
        top_matches: [
          {
            image_key: 'events/vidhi-raj/mandap.jpg',
            best_similarity: 0.87,
            min_distance: 0.13,
            match_count: 1,
          },
        ],
      }),
    }));

    const res = await matchSelfieWithAnalyzer({
      uri: 'file:///cache/selfie.jpg',
      collectionScope: 'vidhi-raj',
      fetcher: mockFetch as unknown as typeof fetch,
    });

    expect(res.response.matched_photos_count).toBe(1);
    expect(res.photos).toHaveLength(1);
    expect(res.photos[0].caption).toBe('mandap.jpg (87% match)');
    expect(res.photos[0].url).toBe(
      'https://purusharth-studio.rahulpranami.in/events/vidhi-raj/mandap.jpg'
    );
  });
});
