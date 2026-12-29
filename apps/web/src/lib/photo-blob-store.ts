const DB_NAME = "purusharth-studio-media-v1";
const STORE_NAME = "photoBlobs";
const DB_VERSION = 1;

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("Browser IndexedDB storage is unavailable."));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open local media storage."));
  });
}

export async function savePhotoBlob(photoId: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.put(blob, photoId);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error("Could not store photo in browser IndexedDB."));
      tx.onabort = () =>
        reject(tx.error ?? new Error("Browser storage quota exceeded while saving photo."));
    });
  } finally {
    db.close();
  }
}

export async function loadPhotoBlobUrl(photoId: string): Promise<string | null> {
  const db = await openMediaDb();
  try {
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(photoId);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () =>
        reject(req.error ?? new Error("Failed to read photo from local storage."));
    });
    if (!blob) return null;
    return URL.createObjectURL(blob);
  } finally {
    db.close();
  }
}

export async function deletePhotoBlob(photoId: string): Promise<void> {
  const db = await openMediaDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      store.delete(photoId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Failed to delete photo blob."));
    });
  } finally {
    db.close();
  }
}
