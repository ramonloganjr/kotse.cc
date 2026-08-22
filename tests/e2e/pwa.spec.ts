import { devices, expect, test } from "@playwright/test";

const iPhone = devices["iPhone 15"];

async function dispatchInstallPrompt(
  page: import("@playwright/test").Page,
  outcome: "accepted" | "dismissed" = "accepted",
) {
  await expect(page.locator("html")).toHaveAttribute("data-pwa-install", "ready");
  await page.evaluate((selectedOutcome) => {
    const trackedWindow = window as Window & { __kotseInstallPromptCalls?: number };
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.defineProperties(event, {
      prompt: {
        value: async () => {
          trackedWindow.__kotseInstallPromptCalls = (trackedWindow.__kotseInstallPromptCalls ?? 0) + 1;
        },
      },
      userChoice: {
        value: Promise.resolve({ outcome: selectedOutcome, platform: "web" }),
      },
    });
    window.dispatchEvent(event);
  }, outcome);
}

test("offers native installation only after meaningful calculator interaction", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".app-frame")).toHaveAttribute("data-hydrated", "true");
  await dispatchInstallPrompt(page);

  const manualInstall = page.getByRole("button", { name: "Install Kotse app" });
  await expect(manualInstall).toBeVisible();
  await expect(page.locator(".pwa-install-card")).toHaveCount(0);
  const manualButtonBox = await manualInstall.boundingBox();
  expect(manualButtonBox).not.toBeNull();
  expect(manualButtonBox!.height).toBeGreaterThanOrEqual(44);
  expect(manualButtonBox!.width).toBeGreaterThanOrEqual(44);

  await page.getByLabel("Vehicle price").fill("60000");
  await expect(page.locator(".pwa-install-card")).toBeVisible({ timeout: 5_000 });
  await expect(page.locator(".pwa-install-card")).toContainText("Install Kotse");
  expect(await page.locator(".pwa-install-card").innerText()).not.toContain("—");

  await page.locator(".pwa-install-card").getByRole("button", { name: "Not now" }).click();
  await expect(page.locator(".pwa-install-card")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("kotse:pwa-install-dismissal:v1")))
    .toContain("dismissedAt");

  await page.reload();
  await dispatchInstallPrompt(page);
  await page.getByLabel("Vehicle price").fill("61000");
  await page.waitForTimeout(3_000);
  await expect(page.locator(".pwa-install-card")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Install Kotse app" })).toBeVisible();
});

test("uses the deferred browser prompt once and hides install UI after acceptance", async ({ page }) => {
  await page.goto("/");
  await dispatchInstallPrompt(page, "accepted");
  const manualInstall = page.getByRole("button", { name: "Install Kotse app" });
  await expect(manualInstall).toBeVisible();
  await manualInstall.click();
  await expect(manualInstall).toHaveCount(0);
  expect(await page.evaluate(() => (
    window as Window & { __kotseInstallPromptCalls?: number }
  ).__kotseInstallPromptCalls)).toBe(1);
});

test("does not offer installation when launched in standalone display mode", async ({ page }) => {
  await page.addInitScript(() => {
    const originalMatchMedia = window.matchMedia.bind(window);
    window.matchMedia = (query: string) => {
      if (query !== "(display-mode: standalone)") return originalMatchMedia(query);
      return {
        matches: true,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => true,
      } as MediaQueryList;
    };
  });
  await page.goto("/");
  await dispatchInstallPrompt(page);
  await page.getByLabel("Vehicle price").fill("62000");
  await page.waitForTimeout(3_000);
  await expect(page.getByRole("button", { name: "Install Kotse app" })).toHaveCount(0);
  await expect(page.locator(".pwa-install-card")).toHaveCount(0);
});

test("keeps the public application shell available offline", async ({ page, context }, testInfo) => {
  // Playwright's WebKit build fails with an internal error when a navigation is served from a
  // service worker while offline emulation is on. The behaviour is covered on Chromium and
  // Firefox; real Safari offline support is a manual release check.
  test.skip(testInfo.project.name.includes("safari"), "Playwright WebKit cannot emulate offline service-worker navigation.");
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));

  await context.setOffline(true);
  try {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toContainText("Core calculations work offline");
  } finally {
    await context.setOffline(false);
  }
});

test.describe("Apple mobile installation guidance", () => {
  test.use({
    userAgent: iPhone.userAgent,
    viewport: iPhone.viewport,
    deviceScaleFactor: iPhone.deviceScaleFactor,
    isMobile: iPhone.isMobile,
    hasTouch: iPhone.hasTouch,
  });

  test("provides accessible Safari Add to Home Screen instructions", async ({ page }) => {
    await page.goto("/");
    const installButton = page.getByRole("button", { name: "Install Kotse app" });
    await expect(installButton).toBeVisible();
    await installButton.click();

    const dialog = page.getByRole("dialog", { name: "Add Kotse to your iPhone" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Tap the Share button in Safari.");
    await expect(dialog).toContainText("Choose Add to Home Screen.");
    await expect(dialog).toContainText("Turn on Open as Web App, then tap Add.");
    await expect(dialog.getByRole("button", { name: "Close install app instructions" })).toBeFocused();
    expect(await dialog.innerText()).not.toContain("—");

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(installButton).toBeFocused();
  });
});
