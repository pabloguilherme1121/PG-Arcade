import { expect, test } from "@playwright/test";

test("a pending native request does not block fullscreen on a new game", async ({ page }) => {
  await page.addInitScript(() => {
    let attempts = 0;
    Object.defineProperty(document, "fullscreenEnabled", { get: () => true });
    Element.prototype.requestFullscreen = () => {
      attempts++;
      if (attempts === 1) return new Promise<void>(() => {});
      return Promise.reject(new Error("fallback"));
    };
  });
  await page.goto("./#/jogar/2048");
  const expand = async () => {
    const summary = page.locator(".player-utilities:not([open]) summary");
    if (await summary.count()) await summary.click();
    await page.getByRole("button", { name: "Tela cheia", exact: true }).click();
  };
  await expand();
  await page.evaluate(() => { window.location.hash = "#/jogar/snake"; });
  await expect(page.locator(".snake-board")).toBeVisible();
  await expand();
  await expect(page.locator(".player")).toHaveAttribute("data-viewport-fullscreen", "true");
});

test("an old rejection cannot release the lock for the current fullscreen request", async ({ page }) => {
  await page.addInitScript(() => {
    const callbacks: Array<() => void> = [];
    Object.assign(window, { fullscreenAttempts: 0, rejectFullscreen: (index: number) => callbacks[index]() });
    Object.defineProperty(document, "fullscreenEnabled", { get: () => true });
    Element.prototype.requestFullscreen = () => {
      (window as unknown as { fullscreenAttempts: number }).fullscreenAttempts++;
      return new Promise<void>((_, reject) => callbacks.push(() => reject(new Error("denied"))));
    };
  });
  await page.goto("./#/jogar/2048");
  const expand = async () => {
    const summary = page.locator(".player-utilities:not([open]) summary");
    if (await summary.count()) await summary.click();
    await page.getByRole("button", { name: "Tela cheia", exact: true }).click();
  };
  await expand();
  await page.evaluate(() => { window.location.hash = "#/jogar/snake"; });
  await expect(page.locator(".snake-board")).toBeVisible();
  await expand();
  await page.evaluate(() => (window as unknown as { rejectFullscreen: (index: number) => void }).rejectFullscreen(0));
  await expand();
  expect(await page.evaluate(() => (window as unknown as { fullscreenAttempts: number }).fullscreenAttempts)).toBe(2);
  await page.evaluate(() => (window as unknown as { rejectFullscreen: (index: number) => void }).rejectFullscreen(1));
  await expect(page.locator(".player")).toHaveAttribute("data-viewport-fullscreen", "true");
});

test("an older request completing after a newer native session does not exit it", async ({ page }) => {
  await page.addInitScript(() => {
    let fullscreen: Element | null = null;
    const complete: Array<() => void> = [];
    Object.assign(window, { completeFullscreen: (index: number) => complete[index]() });
    Object.defineProperty(document, "fullscreenEnabled", { get: () => true });
    Object.defineProperty(document, "fullscreenElement", { get: () => fullscreen });
    Element.prototype.requestFullscreen = function () {
      const target = this;
      return new Promise<void>(resolve => complete.push(() => {
        fullscreen = target;
        document.dispatchEvent(new Event("fullscreenchange"));
        resolve();
      }));
    };
    document.exitFullscreen = async () => {
      fullscreen = null;
      document.dispatchEvent(new Event("fullscreenchange"));
    };
  });
  await page.goto("./#/jogar/2048");
  const expand = async () => {
    const summary = page.locator(".player-utilities:not([open]) summary");
    if (await summary.count()) await summary.click();
    await page.getByRole("button", { name: "Tela cheia", exact: true }).click();
  };
  await expand();
  await page.evaluate(() => { window.location.hash = "#/jogar/snake"; });
  await expect(page.locator(".snake-board")).toBeVisible();
  await expand();
  await page.evaluate(() => (window as unknown as { completeFullscreen: (index: number) => void }).completeFullscreen(1));
  await expect(page.locator(".player")).toHaveAttribute("data-immersive", "true");
  await page.evaluate(() => (window as unknown as { completeFullscreen: (index: number) => void }).completeFullscreen(0));
  await expect(page.locator(".player")).toHaveAttribute("data-immersive", "true");
  await expect.poll(() => page.evaluate(() => document.fullscreenElement !== null)).toBe(true);
});
