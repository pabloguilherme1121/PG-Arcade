import { expect, test, type Locator } from "@playwright/test";

type Point = { clientX: number; clientY: number };
async function gesture(board: Locator, type: string, touches: Point[], changedTouches: Point[] = []) {
  await board.evaluate((element, data) => {
    const event = new Event(data.type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, "touches", { value: data.touches });
    Object.defineProperty(event, "changedTouches", { value: data.changedTouches });
    element.dispatchEvent(event);
  }, { type, touches, changedTouches });
}
const point = (clientX: number, clientY = 100) => ({ clientX, clientY });

for (const game of ["rally", "coleta", "orbital"]) {
  test(`${game}: swipe steers before release and cancellation cannot queue a turn`, async ({ page }) => {
    await page.goto(`./#/jogar/${game}`);
    const board = page.locator(".run-board");
    await expect(board).toBeVisible();
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + 1000));
    await page.getByRole("button", { name: "Começar", exact: true }).click();
    await gesture(board, "touchstart", [point(100)]);
    await gesture(board, "touchmove", [point(140)]);
    await expect(board).toHaveAttribute("data-run-lane", "2");
    await page.clock.runFor(300);
    await gesture(board, "touchmove", [point(180)]);
    await gesture(board, "touchend", [], [point(180)]);
    await expect(board).toHaveAttribute("data-run-lane", "2");

    await gesture(board, "touchstart", [point(150)]);
    await gesture(board, "touchcancel", []);
    await gesture(board, "touchend", [], [point(100)]);
    await expect(board).toHaveAttribute("data-run-lane", "2");
    await gesture(board, "touchstart", [point(150)]);
    await gesture(board, "touchmove", [point(120), point(140)]);
    await gesture(board, "touchend", [], [point(100)]);
    await expect(board).toHaveAttribute("data-run-lane", "2");

    await gesture(board, "touchstart", [point(150)]);
    await page.getByRole("button", { name: "Pausar", exact: true }).click();
    await page.getByRole("button", { name: "Continuar", exact: true }).click();
    await gesture(board, "touchend", [], [point(100)]);
    await expect(board).toHaveAttribute("data-run-lane", "2");
    // A legacy endpoint-only swipe still works.
    await gesture(board, "touchstart", [point(150)]);
    await gesture(board, "touchend", [], [point(100)]);
    await expect(board).toHaveAttribute("data-run-lane", "1");
  });
}

test.describe("real touch input", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test("rally responds while a finger is still on the board", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "CDP touch input is Chromium-specific");
    await page.goto("./#/jogar/rally");
    const board = page.locator(".run-board");
    await expect(board).toBeVisible();
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + 1000));
    await page.getByRole("button", { name: "Começar", exact: true }).click();
    await board.scrollIntoViewIfNeeded();
    const bounds = (await board.boundingBox())!;
    const x = bounds.x + bounds.width * .35, y = bounds.y + bounds.height * .45;
    const client = await page.context().newCDPSession(page);
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + 50, y }] });
    await expect(board).toHaveAttribute("data-run-lane", "2");
    await page.clock.runFor(300);
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(board).toHaveAttribute("data-run-lane", "2");
  });
});
