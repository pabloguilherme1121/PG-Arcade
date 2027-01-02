import { expect, test } from "@playwright/test";
import { games } from "../src/lib/catalog";

for (const width of [320, 390]) {
  test(`later catalog cards stay focusable and sized at ${width}px`, async ({ page }) => {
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
      const link = card.querySelector<HTMLAnchorElement>("a.game-link")!;
      const cover = card.querySelector<HTMLElement>(".game-cover")!;
      link.focus();
      const box = cover.getBoundingClientRect();
      const cardStyle = getComputedStyle(card);
      const coverStyle = getComputedStyle(cover);
      return {
        count: cards.length,
        focused: document.activeElement === link,
        height: box.height,
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        cardVisibility: cardStyle.contentVisibility,
        coverIntrinsic: coverStyle.containIntrinsicSize,
      };
    });
    expect(metrics.count).toBe(games.length);
    expect(metrics.focused).toBe(true);
    expect(metrics.height).toBeGreaterThan(20);
    expect(metrics.overflow).toBe(false);
    expect(metrics.cardVisibility).not.toBe("auto");
    expect(metrics.coverIntrinsic).not.toContain("none");
    const last = page.locator(".game-grid .game-card").last();
    await last.scrollIntoViewIfNeeded();
    await expect(last.locator("a.game-link")).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
