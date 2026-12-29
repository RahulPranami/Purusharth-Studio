import { expect, test, type Page } from "@playwright/test";

function attachHydrationErrorWatcher(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => {
    errors.push(`pageerror: ${err.message}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error" && /hydration|did not match|Minified React error/i.test(msg.text())) {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  return errors;
}

test("public landing renders Purusharth Studio portfolio and Sign In", async ({ page }) => {
  const errors = attachHydrationErrorWatcher(page);
  await page.goto("/");
  await expect(page.getByText("Purusharth Studio").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign In" }).first()).toBeVisible();
  await expect(page.getByText("Parth & Prashansha").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("public gallery supports filters, sort, quality toggle, and lightbox", async ({ page }) => {
  const errors = attachHydrationErrorWatcher(page);
  await page.goto("/events/parth-prashansha");
  await expect(page.getByRole("heading", { name: "Parth & Prashansha" })).toBeVisible();
  await expect(page.getByRole("button", { name: "All Photos" })).toBeVisible();
  await expect(page.getByRole("button", { name: "My Photos" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Favourites" })).toBeVisible();

  await page.getByRole("button", { name: /Quality:/ }).click();
  await expect(page.getByRole("button", { name: "Quality: Preview" })).toBeVisible();

  await page.getByRole("button", { name: "Newest" }).click();
  await expect(page.getByRole("button", { name: "Oldest" })).toBeVisible();

  await page.locator("main section img[alt]").first().click();
  await expect(page.getByRole("button", { name: "Close lightbox" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Close lightbox" })).toBeHidden();
  expect(errors).toEqual([]);
});

test("uploaded photo blob persisted in IndexedDB survives browser reload without hydration errors", async ({ page }) => {
  const errors = attachHydrationErrorWatcher(page);
  await page.goto("/events/parth-prashansha");

  await page.evaluate(async () => {
    const pngBytes = Uint8Array.from(
      atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="),
      (c) => c.charCodeAt(0)
    );
    const blob = new Blob([pngBytes], { type: "image/png" });

    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open("purusharth-studio-media-v1", 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains("photoBlobs")) {
          req.result.createObjectStore("photoBlobs");
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction("photoBlobs", "readwrite");
        tx.objectStore("photoBlobs").put(blob, "e2e-idb-photo");
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    });

    window.localStorage.setItem(
      "ps_photos_v1",
      JSON.stringify([
        {
          id: "e2e-idb-photo",
          eventId: "parth-prashansha",
          url: "",
          blobStorageKey: "e2e-idb-photo",
          caption: "IDB Reload Photo",
          category: "Engagement",
          dateGroup: "Today",
          moderationStatus: "approved",
          uploadedBy: "Guest Upload",
          countsTowardUserQuota: true,
          sizeMb: 0.1,
        },
      ])
    );
  });

  await page.reload();

  const reloadedImg = page.locator('img[alt="IDB Reload Photo"]');
  await expect(reloadedImg).toBeVisible();
  await expect(reloadedImg).toHaveAttribute("src", /^blob:/);
  const decoded = await reloadedImg.evaluate(
    (img: HTMLImageElement) => img.complete && img.naturalWidth > 0
  );
  expect(decoded).toBe(true);
  expect(errors).toEqual([]);
});
