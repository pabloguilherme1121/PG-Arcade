import { expect, test } from "@playwright/test";
import { games } from "../src/lib/catalog";

for (const width of [320, 390]) {
  test(`card 40 keeps its cover size off-screen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./");
    await page.waitForFunction(
      (count) => document.querySelectorAll(".game-grid [data-catalog-game]").length === count,
      games.length,
    );
    const metrics = await page.evaluate(() => {
      const cards = [...document.querySelectorAll<HTMLElement>(".game-grid .game-card")];
      const card = cards[40];
      const cover = card.querySelector<HTMLElement>(".game-cover")!;
      const link = card.querySelector<HTMLAnchorElement>("a.game-link")!;
      const box = cover.getBoundingClientRect();
      return {
        count: cards.length,
        top: box.top,
        height: box.height,
        href: link.getAttribute("href"),
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        cardVisibility: getComputedStyle(card).contentVisibility,
        coverIntrinsic: getComputedStyle(cover).containIntrinsicSize,
        viewport: innerHeight,
      };
    });
    expect(metrics.count).toBe(games.length);
    expect(metrics.top).toBeGreaterThan(metrics.viewport);
    expect(metrics.height).toBeGreaterThan(20);
    expect(metrics.href).toBeTruthy();
    expect(metrics.overflow).toBe(false);
    expect(metrics.cardVisibility).not.toBe("auto");
    expect(metrics.coverIntrinsic).not.toContain("none");
  });
}
