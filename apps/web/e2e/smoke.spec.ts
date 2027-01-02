import { expect, test } from "@playwright/test";

test.describe("Purusharth Studio public landing smoke", () => {
  test("desktop (1440×900): renders brand, British copy, CTAs, zero errors, no overflow", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page).toHaveTitle(/Purusharth Studio/i);
    await expect(
      page.getByRole("heading", { name: /Stories kept for generations/i })
    ).toBeVisible();

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).toContain("Purusharth Studio");
    expect(bodyText.toLowerCase()).not.toContain("favorites");

    // Primary public CTAs are visible and reachable
    await expect(
      page.getByRole("link", { name: /Explore portfolio/i })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Open your private gallery/i })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Create guest account/i })
    ).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test("mobile (390×844): renders cleanly with zero horizontal overflow", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(
      page.getByRole("heading", { name: /Stories kept for generations/i })
    ).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
    expect(pageErrors).toEqual([]);
  });
});
