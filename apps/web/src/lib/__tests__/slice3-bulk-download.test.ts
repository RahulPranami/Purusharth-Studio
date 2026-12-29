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
});
