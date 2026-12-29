export interface QueuedUploadItem {
  id: string;
  name: string;
  sizeBytes: number;
  previewUrl: string;
  file?: File;
  status: "ready" | "uploading" | "done" | "error";
  progress: number;
  retryCount?: number;
  error?: string;
}

export function summarizeUploadQueue(items: readonly QueuedUploadItem[]): {
  count: number;
  totalBytes: number;
  totalMbLabel: string;
  overallProgress: number;
  failedCount: number;
  totalRetries: number;
} {
  const count = items.length;
  const totalBytes = items.reduce((sum, item) => sum + item.sizeBytes, 0);
  const totalMbLabel = `${(totalBytes / (1024 * 1024)).toFixed(2)} MB`;
  const overallProgress =
    count === 0
      ? 0
      : Math.round(items.reduce((sum, item) => sum + item.progress, 0) / count);
  const failedCount = items.filter((item) => item.status === "error").length;
  const totalRetries = items.reduce((sum, item) => sum + (item.retryCount ?? 0), 0);
  return { count, totalBytes, totalMbLabel, overallProgress, failedCount, totalRetries };
}
