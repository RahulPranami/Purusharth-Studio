import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import {
  buildPhotosZip,
  getExtensionFromContentType,
  resolvePhotoDownloadUrl,
} from "../bulk-download";

describe("Slice 3 Web bulk ZIP download & quality selection", () => {
  const samplePhotos = [
    {
      id: "p1",
      url: "https://cdn.example.com/events/vidhi-raj/1.jpg",
      originalUrl: "https://nas.example.com/originals/1.jpg",
      previewUrl: "https://cdn.example.com/thumbs/1.webp",
      caption: "Sacred Mandap",
    },
    {
      id: "p2",
      url: "https://cdn.example.com/events/vidhi-raj/2.jpg",
      originalUrl: "https://nas.example.com/originals/2.png",
      previewUrl: "https://cdn.example.com/thumbs/2.webp",
      caption: "Golden Veil",
    },
  ];

  it("selects distinct image resources for Original HD vs Preview", () => {
    expect(resolvePhotoDownloadUrl(samplePhotos[0], "original")).toBe(
      "https://nas.example.com/originals/1.jpg"
    );
    expect(resolvePhotoDownloadUrl(samplePhotos[0], "web")).toBe(
      "https://cdn.example.com/thumbs/1.webp"
    );

    const fallbackPhoto = { url: "https://cdn.example.com/photo.jpg" };
    expect(resolvePhotoDownloadUrl(fallbackPhoto, "original")).toBe(
      "https://cdn.example.com/photo.jpg"
    );
    expect(resolvePhotoDownloadUrl(fallbackPhoto, "web")).toBe(
      "https://cdn.example.com/photo.jpg?format=webp&w=1200"
    );
  });

  it("preserves JPEG, PNG, and HEIC extensions from Content-Type for Original HD", async () => {
    const heicPhoto = {
      id: "p3",
      url: "https://nas.example.com/originals/3.heic",
      caption: "iPhone Shot",
    };
    const requestedUrls: string[] = [];
    const mockFetch = (async (input: RequestInfo | URL) => {
      const url = String(input);
      requestedUrls.push(url);
      const contentType = url.endsWith(".png")
        ? "image/png"
        : url.endsWith(".heic")
          ? "image/heic"
          : "image/jpeg";
      return new Response(new Uint8Array([1, 2, 3, 4]), {
        status: 200,
        headers: { "content-type": contentType },
      });
    }) as unknown as typeof fetch;

    const result = await buildPhotosZip([...samplePhotos, heicPhoto], {
      archiveName: "Vidhi & Raj",
      quality: "original",
      fetcher: mockFetch,
    });

    expect(requestedUrls).toEqual([
      "https://nas.example.com/originals/1.jpg",
      "https://nas.example.com/originals/2.png",
      "https://nas.example.com/originals/3.heic",
    ]);
    expect(result.includedCount).toBe(3);
    expect(result.archiveFilename).toBe("vidhi-raj-original-hd.zip");

    const zip = await JSZip.loadAsync(await result.blob.arrayBuffer());
    expect(Object.keys(zip.files).sort()).toEqual([
      "001-sacred-mandap.jpg",
      "002-golden-veil.png",
      "003-iphone-shot.heic",
    ]);
  });

  it("uses -webp-preview.zip when WebP is returned, and -preview.zip when source returns JPEG/PNG", async () => {
    const webpFetch = (async () =>
      new Response(new Uint8Array([5, 6, 7]), {
        status: 200,
        headers: { "content-type": "image/webp" },
      })) as unknown as typeof fetch;

    const webpResult = await buildPhotosZip([samplePhotos[0]], {
      archiveName: "Purusharth Favourites",
      quality: "web",
      fetcher: webpFetch,
    });
    expect(webpResult.archiveFilename).toBe("purusharth-favourites-webp-preview.zip");

    const jpegFallbackFetch = (async () =>
      new Response(new Uint8Array([8, 9, 10]), {
        status: 200,
        headers: { "content-type": "image/jpeg" },
      })) as unknown as typeof fetch;

    const jpegResult = await buildPhotosZip([samplePhotos[0]], {
      archiveName: "Purusharth Favourites",
      quality: "web",
      fetcher: jpegFallbackFetch,
    });
    expect(jpegResult.archiveFilename).toBe("purusharth-favourites-preview.zip");
    const zip = await JSZip.loadAsync(await jpegResult.blob.arrayBuffer());
    expect(Object.keys(zip.files)).toEqual(["001-sacred-mandap.jpg"]);
    expect(getExtensionFromContentType("image/jpeg; charset=utf-8", "https://x/a.webp")).toBe("jpg");
  });

  it("skips failed fetches and throws when 0 photos succeed or selection is empty", async () => {
    await expect(
      buildPhotosZip([], { archiveName: "Empty", quality: "original" })
    ).rejects.toThrow("Select at least one photo");

    let calls = 0;
    const partialFetch = (async () => {
      calls += 1;
      return new Response(new Uint8Array([1]), {
        status: calls === 1 ? 200 : 404,
        headers: { "content-type": "image/jpeg" },
      });
    }) as unknown as typeof fetch;

    const partial = await buildPhotosZip(samplePhotos, {
      archiveName: "Partial",
      quality: "original",
      fetcher: partialFetch,
    });
    expect(partial.includedCount).toBe(1);
    expect(partial.failedCount).toBe(1);

    const allFailFetch = (async () => new Response(null, { status: 500 })) as unknown as typeof fetch;
    await expect(
      buildPhotosZip(samplePhotos, { archiveName: "Fail", quality: "original", fetcher: allFailFetch })
    ).rejects.toThrow("Unable to fetch selected photos");
  });

  it("enforces 50-photo and 500,000,000-byte limits and rejects invalid sizes before fetching", async () => {
    let fetchCalls = 0;
    const countingFetch = (async () => {
      fetchCalls += 1;
      return new Response(new Uint8Array([1, 2]), {
        status: 200,
        headers: { "content-type": "image/jpeg" },
      });
    }) as unknown as typeof fetch;

    // Allowed: 50 photos within 500,000,000 bytes
    const allowed50 = Array.from({ length: 50 }, (_, idx) => ({
      id: `p-${idx}`,
      url: `https://cdn.example.com/${idx}.jpg`,
      caption: `Photo ${idx}`,
      sizeBytes: 1_000_000,
    }));
    const allowedResult = await buildPhotosZip(allowed50, {
      archiveName: "Allowed 50",
      quality: "original",
      fetcher: countingFetch,
    });
    expect(allowedResult.includedCount).toBe(50);
    expect(fetchCalls).toBe(50);

    // Oversized by count: 51 photos rejected before any fetch
    fetchCalls = 0;
    const tooMany = [...allowed50, { id: "p-51", url: "https://cdn.example.com/51.jpg", caption: "51", sizeBytes: 100 }];
    await expect(
      buildPhotosZip(tooMany, { archiveName: "Too Many", quality: "original", fetcher: countingFetch })
    ).rejects.toThrow("up to 50 photos");
    expect(fetchCalls).toBe(0);

    // Oversized by bytes: > 500,000,000 bytes via sizeBytes or sizeMb rejected before any fetch
    await expect(
      buildPhotosZip(
        [{ id: "big-bytes", url: "https://cdn.example.com/big.jpg", caption: "Big", sizeBytes: 500_000_001 }],
        { archiveName: "Too Big", quality: "original", fetcher: countingFetch }
      )
    ).rejects.toThrow("500 MB (500,000,000 bytes)");
    await expect(
      buildPhotosZip(
        [{ id: "big-mb", url: "https://cdn.example.com/big-mb.jpg", caption: "Big MB", sizeMb: 500.1 }],
        { archiveName: "Too Big MB", quality: "original", fetcher: countingFetch }
      )
    ).rejects.toThrow("500 MB (500,000,000 bytes)");
    expect(fetchCalls).toBe(0);

    // Invalid size rejected before any fetch
    await expect(
      buildPhotosZip(
        [{ id: "bad", url: "https://cdn.example.com/bad.jpg", caption: "Bad", sizeBytes: -5 }],
        { archiveName: "Invalid", quality: "original", fetcher: countingFetch }
      )
    ).rejects.toThrow("invalid byte size");
    expect(fetchCalls).toBe(0);
  });

  it("verifies actual downloaded bytes for missing or underestimated sizes and aborts oversized streams", async () => {
    // Missing size metadata: 2 photos with 250,000,000 Content-Length each -> exact 500,000,000 allowed?
    // Test missing sizes with actual streamed chunks totaling <= 500,000,000 (allowed)
    const missingSizePhotos = [
      { id: "m1", url: "https://cdn.example.com/m1.jpg", caption: "Missing 1" },
      { id: "m2", url: "https://cdn.example.com/m2.jpg", caption: "Missing 2" },
    ];
    const okMissingFetch = (async () =>
      new Response(new Uint8Array([1, 2, 3, 4]), {
        status: 200,
        headers: { "content-type": "image/jpeg" },
      })) as unknown as typeof fetch;
    const okMissingResult = await buildPhotosZip(missingSizePhotos, {
      archiveName: "Missing Sizes OK",
      quality: "original",
      fetcher: okMissingFetch,
    });
    expect(okMissingResult.includedCount).toBe(2);

    // Oversized Content-Length header on missing-size photo stops without reading body
    let bodyReadAttempted = false;
    let headerStreamCancelled = false;
    const oversizedHeaderFetch = (async () => {
      const stream = new ReadableStream(
        {
          pull() {
            bodyReadAttempted = true;
          },
          cancel() {
            headerStreamCancelled = true;
          },
        },
        { highWaterMark: 0 }
      );
      return new Response(stream, {
        status: 200,
        headers: {
          "content-type": "image/jpeg",
          "content-length": "500000001",
        },
      });
    }) as unknown as typeof fetch;
    await expect(
      buildPhotosZip([missingSizePhotos[0]], {
        archiveName: "Oversized Header",
        quality: "original",
        fetcher: oversizedHeaderFetch,
      })
    ).rejects.toThrow("500 MB (500,000,000 bytes)");
    expect(bodyReadAttempted).toBe(false);
    expect(headerStreamCancelled).toBe(true);

    // Underestimated metadata (claims 100 bytes) + streamed chunks exceeding 500,000,000 bytes
    // stops reading mid-stream once cap is crossed without pulling remaining chunks.
    let pulledChunks = 0;
    let streamCancelled = false;
    const chunk200MB = new Uint8Array(200_000_000);
    const underestimatedStreamFetch = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      let count = 0;
      const stream = new ReadableStream<Uint8Array>(
        {
          pull(controller) {
            if (init?.signal?.aborted) {
              controller.close();
              return;
            }
            count += 1;
            pulledChunks += 1;
            if (count <= 4) {
              controller.enqueue(chunk200MB);
            } else {
              controller.close();
            }
          },
          cancel() {
            streamCancelled = true;
          },
        },
        { highWaterMark: 0 }
      );
      return new Response(stream, {
        status: 200,
        headers: { "content-type": "image/jpeg" },
      });
    }) as unknown as typeof fetch;

    await expect(
      buildPhotosZip(
        [
          {
            id: "under",
            url: "https://cdn.example.com/under.jpg",
            caption: "Underestimated",
            sizeBytes: 100,
          },
        ],
        {
          archiveName: "Underestimated Stream",
          quality: "original",
          fetcher: underestimatedStreamFetch,
        }
      )
    ).rejects.toThrow("500 MB (500,000,000 bytes)");
    expect(pulledChunks).toBe(3); // 3 * 200MB = 600MB > 500MB; 4th chunk never pulled
    expect(streamCancelled).toBe(true);
  });

  it("skips a photo whose stream fails midway and includes remaining successful photos", async () => {
    let callCount = 0;
    const midStreamFailFetch = (async () => {
      callCount += 1;
      if (callCount === 1) {
        let step = 0;
        const failingStream = new ReadableStream<Uint8Array>({
          pull(controller) {
            step += 1;
            if (step === 1) {
              controller.enqueue(new Uint8Array([1, 2, 3]));
            } else {
              controller.error(new Error("Network stream reset"));
            }
          },
        });
        return new Response(failingStream, {
          status: 200,
          headers: { "content-type": "image/jpeg" },
        });
      }
      return new Response(new Uint8Array([4, 5, 6]), {
        status: 200,
        headers: { "content-type": "image/png" },
      });
    }) as unknown as typeof fetch;

    const result = await buildPhotosZip(samplePhotos, {
      archiveName: "Midstream Recovery",
      quality: "original",
      fetcher: midStreamFailFetch,
    });

    expect(result.includedCount).toBe(1);
    expect(result.failedCount).toBe(1);
    const zip = await JSZip.loadAsync(await result.blob.arrayBuffer());
    expect(Object.keys(zip.files)).toEqual(["002-golden-veil.png"]);
  });
});
