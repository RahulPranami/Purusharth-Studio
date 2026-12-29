import { describe, expect, it } from "vitest";
import { rejectPhotoSchema, shouldAutoApproveUpload } from "@purusharth/shared";
import { loadPhotoBlobUrl, savePhotoBlob } from "../photo-blob-store";
import { summarizeUploadQueue, type QueuedUploadItem } from "../upload-queue";

describe("Slice 5 upload queue & moderation quarantine", () => {
  it("computes photo count, total size, progress, and failed count", () => {
    const items: QueuedUploadItem[] = [
      { id: "1", name: "a.jpg", sizeBytes: 1_048_576, previewUrl: "blob:1", status: "done", progress: 100 },
      { id: "2", name: "b.jpg", sizeBytes: 2_097_152, previewUrl: "blob:2", status: "error", progress: 0, error: "Network" },
      { id: "3", name: "c.jpg", sizeBytes: 1_048_576, previewUrl: "blob:3", status: "uploading", progress: 50 },
    ];

    const summary = summarizeUploadQueue(items);
    expect(summary.count).toBe(3);
    expect(summary.totalBytes).toBe(4_194_304);
    expect(summary.totalMbLabel).toBe("4.00 MB");
    expect(summary.overallProgress).toBe(50);
    expect(summary.failedCount).toBe(1);
  });

  it("validates rejection reasons and enforces quarantine for Guest and Admin uploads", () => {
    expect(() => rejectPhotoSchema.parse({ photoId: "p1", reason: "no" })).toThrow();
    expect(rejectPhotoSchema.parse({ photoId: "p1", reason: "Blurry / out of focus" }).reason).toBe(
      "Blurry / out of focus"
    );

    expect(shouldAutoApproveUpload("Guest", true)).toBe(false);
    expect(shouldAutoApproveUpload("Admin", true)).toBe(false);
    expect(shouldAutoApproveUpload("Studio Staff", true)).toBe(true);
    expect(shouldAutoApproveUpload("Studio Staff", false)).toBe(false);
  });

  it("reports a clear error when browser IndexedDB storage is unavailable", async () => {
    await expect(savePhotoBlob("p1", new Blob(["img"]))).rejects.toThrow(
      "Browser IndexedDB storage is unavailable"
    );
    await expect(loadPhotoBlobUrl("p1")).rejects.toThrow(
      "Browser IndexedDB storage is unavailable"
    );
  });
});
