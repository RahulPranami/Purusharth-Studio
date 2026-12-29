/// <reference types="jest" />
import { File } from "expo-file-system";
import { requestPermissionsAsync, saveToLibraryAsync } from "expo-media-library";
import { resolveImageExtension, resolveMobilePhotoUrl, savePhotosToDevice } from "../src/lib/bulk-save";

jest.mock("expo-file-system", () => {
  class MockDirectory {
    uri: string;
    constructor(base: string) {
      this.uri = base;
    }
  }
  class MockFile {
    uri: string;
    exists = false;
    type: string | null = null;
    extension: string;
    constructor(...parts: unknown[]) {
      const name = String(parts[parts.length - 1] ?? "file.jpg");
      this.uri = `file:///cache/${name}`;
      const match = name.match(/\.[a-z0-9]+$/i);
      this.extension = match ? match[0] : "";
    }
    move(dest: MockFile) {
      this.uri = dest.uri;
      this.extension = dest.extension;
      dest.exists = true;
    }
    delete() {
      this.exists = false;
    }
    static downloadFileAsync = jest.fn(async (url: string) => {
      const f = new MockFile(url.split("/").pop()?.split("?")[0] || "download");
      f.exists = true;
      return f;
    });
  }
  return {
    Directory: MockDirectory,
    File: MockFile,
    Paths: { cache: "file:///cache" },
  };
});

jest.mock("expo-media-library", () => ({
  requestPermissionsAsync: jest.fn(),
  saveToLibraryAsync: jest.fn(),
}));

describe("Mobile Slice 3 bulk save & format fidelity", () => {
  const samplePhotos = [
    {
      id: "p1",
      url: "https://cdn.example.com/1.jpg",
      originalUrl: "https://nas.example.com/orig/1.jpg",
      previewUrl: "https://cdn.example.com/thumbs/1.webp",
      caption: "Mandap",
    },
    {
      id: "p2",
      url: "https://cdn.example.com/2.jpg",
      originalUrl: "https://nas.example.com/orig/2.png",
      previewUrl: "https://cdn.example.com/thumbs/2.webp",
      caption: "Vows",
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("selects Original HD vs Preview URLs and resolves PNG/HEIC/JPEG/WebP without assuming WebP", () => {
    expect(resolveMobilePhotoUrl(samplePhotos[0], true)).toBe("https://nas.example.com/orig/1.jpg");
    expect(resolveMobilePhotoUrl(samplePhotos[0], false)).toBe("https://cdn.example.com/thumbs/1.webp");
    expect(resolveImageExtension("image/png", "https://example.com/a")).toBe("png");
    expect(resolveImageExtension("image/heic", "https://example.com/a")).toBe("heic");
    expect(resolveImageExtension("image/jpeg", "https://example.com/a.webp")).toBe("jpg");
    expect(resolveImageExtension(null, "https://example.com/photo.png?format=webp")).toBe("png");
  });

  it("preserves PNG, HEIC, and JPEG filenames when saving native files", async () => {
    (requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: "granted" });
    (saveToLibraryAsync as jest.Mock).mockResolvedValue(undefined);

    (File.downloadFileAsync as jest.Mock)
      .mockImplementationOnce(async () => {
        const f = new (File as unknown as new (n: string) => { uri: string; exists: boolean; type: string; extension: string })("shot1.png");
        f.exists = true;
        f.type = "image/png";
        return f;
      })
      .mockImplementationOnce(async () => {
        const f = new (File as unknown as new (n: string) => { uri: string; exists: boolean; type: string; extension: string })("shot2.heic");
        f.exists = true;
        f.type = "image/heic";
        return f;
      })
      .mockImplementationOnce(async () => {
        const f = new (File as unknown as new (n: string) => { uri: string; exists: boolean; type: string; extension: string })("shot3");
        f.exists = true;
        f.type = "image/jpeg";
        return f;
      });

    const res = await savePhotosToDevice(
      [
        { id: "1", url: "https://ex.com/1.png", caption: "One" },
        { id: "2", url: "https://ex.com/2.heic", caption: "Two" },
        { id: "3", url: "https://ex.com/3", caption: "Three" },
      ],
      { downloadOriginal: true }
    );

    expect(res.status).toBe("saved");
    expect(res.formats).toEqual(["png", "heic", "jpg"]);
    expect((saveToLibraryAsync as jest.Mock).mock.calls[0][0]).toMatch(/\.png$/);
    expect((saveToLibraryAsync as jest.Mock).mock.calls[1][0]).toMatch(/\.heic$/);
    expect((saveToLibraryAsync as jest.Mock).mock.calls[2][0]).toMatch(/\.jpg$/);
  });

  it("rejects > 50 photos, > 500,000,000 bytes, and invalid sizes before requesting permissions or downloading", async () => {
    const fiftyOne = Array.from({ length: 51 }, (_, idx) => ({
      id: `m-${idx}`,
      url: `https://ex.com/${idx}.jpg`,
      caption: `Photo ${idx}`,
      sizeBytes: 100,
    }));
    const countRes = await savePhotosToDevice(fiftyOne, { downloadOriginal: true });
    expect(countRes.status).toBe("failed");
    expect(countRes.message).toContain("up to 50 photos");
    expect(requestPermissionsAsync).not.toHaveBeenCalled();
    expect(File.downloadFileAsync).not.toHaveBeenCalled();

    const oversized = await savePhotosToDevice(
      [{ id: "big", url: "https://ex.com/big.jpg", caption: "Big", sizeBytes: 500_000_001 }],
      { downloadOriginal: true }
    );
    expect(oversized.status).toBe("failed");
    expect(oversized.message).toContain("500,000,000 bytes");
    expect(requestPermissionsAsync).not.toHaveBeenCalled();

    const invalid = await savePhotosToDevice(
      [{ id: "bad", url: "https://ex.com/bad.jpg", caption: "Bad", sizeBytes: -1 }],
      { downloadOriginal: true }
    );
    expect(invalid.status).toBe("failed");
    expect(invalid.message).toContain("invalid byte size");
    expect(requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it("does not claim WebP Preview when preview mode receives JPEG/PNG", async () => {
    (requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: "granted" });
    (saveToLibraryAsync as jest.Mock).mockResolvedValue(undefined);
    (File.downloadFileAsync as jest.Mock).mockImplementationOnce(async () => {
      const f = new (File as unknown as new (n: string) => { uri: string; exists: boolean; type: string; extension: string })("preview.jpg");
      f.exists = true;
      f.type = "image/jpeg";
      return f;
    });

    const res = await savePhotosToDevice([samplePhotos[0]], { downloadOriginal: false });
    expect(res.status).toBe("saved");
    expect(res.formats).toEqual(["jpg"]);
    expect(res.message).toContain("[Preview]");
    expect(res.message).not.toContain("WebP");
  });

  it("handles permission denial, cancellation, and download failures", async () => {
    (requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: "denied" });
    const denied = await savePhotosToDevice(samplePhotos, { downloadOriginal: true });
    expect(denied.status).toBe("permission-denied");
    expect(saveToLibraryAsync).not.toHaveBeenCalled();

    (requestPermissionsAsync as jest.Mock).mockResolvedValue({ status: "granted" });
    const controller = new AbortController();
    controller.abort();
    const cancelled = await savePhotosToDevice(samplePhotos, {
      downloadOriginal: true,
      signal: controller.signal,
    });
    expect(cancelled.status).toBe("cancelled");

    (File.downloadFileAsync as jest.Mock).mockRejectedValue(new Error("Network error"));
    const failed = await savePhotosToDevice(samplePhotos, { downloadOriginal: true });
    expect(failed.status).toBe("failed");
    expect(failed.failedCount).toBe(2);
  });
});
