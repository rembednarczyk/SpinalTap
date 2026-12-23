import { type Page, expect, test } from "@playwright/test";
import { freeze, newGame, waitForGame, waitForPlay } from "./helpers";

/**
 * The wait window on screen: opened from the pause menu, on a computer by the keys and on a phone
 * held sideways or upright by taps. Its card, with the forecast (ADR-0137), stays on screen at
 * every hour in both languages, and its touch targets are 44 px or more. The logic (the end time,
 * the refusals, what the forecast says) is tested headless; this checks the drawing and the touch.
 */

const minutes = (clock: string) => {
  const [h, m] = clock.split(":").map(Number);
  return h! * 60 + m!;
};

const openFromPause = async (page: Page, how: "click" | "tap") => {
  await page.evaluate(() => window.__seki!.session.pause());
  const item = page.getByTestId("pause-menu").getByRole("button", { name: "Wait", exact: true });
  await expect(item).toBeEnabled();
  await (how === "tap" ? item.tap() : item.click());
  await expect(page.getByTestId("wait-window")).toBeVisible();
};

/** Where the forecast is drawn at the hour chosen: what sticks out of the card or the screen, and spells whose icon does not go with their width. */
const misdrawn = (page: Page) =>
  page.evaluate(() => {
    const card = document.querySelector(".wait")!.getBoundingClientRect();
    const out = (r: DOMRect, by: { left: number; right: number; top: number; bottom: number }) => r.left < by.left - 0.5 || r.right > by.right + 0.5 || r.top < by.top - 0.5 || r.bottom > by.bottom + 0.5;
    const wrong: string[] = [];
    if (out(card, { left: 0, top: 0, right: innerWidth, bottom: innerHeight })) wrong.push(`card ${card.width}x${card.height}`);
    for (const e of document.querySelectorAll(".forecast, .forecast__strip > *, .forecast__row > *")) if (out(e.getBoundingClientRect(), card)) wrong.push(e.className || e.textContent!);
    for (const e of document.querySelectorAll(".forecast__spell")) {
      // The container's own width, inside its border, is what the icon goes by.
      const shown = getComputedStyle(e.querySelector("svg")!).display !== "none";
      if (shown !== e.clientWidth >= 28) wrong.push(`${e.className} ${e.clientWidth} px, icon ${shown}`);
    }
    return { wrong, height: card.height, icons: document.querySelectorAll(".forecast__spell").length };
  });

/** Every hour of the window by the keys, from the one it stands on to 24, then back to it. */
const forecastFits = async (page: Page) => {
  const heights = new Set<number>();
  for (let n = 0; n < 24; n++) {
    const { wrong, height, icons } = await misdrawn(page);
    expect(wrong, `${await page.getByTestId("wait-hours").textContent()}`).toEqual([]);
    expect(icons).toBeGreaterThan(3);
    heights.add(Math.round(height));
    await page.keyboard.press("ArrowRight");
  }
  // The words change, the card stands: nothing jumps under the finger.
  expect([...heights]).toHaveLength(1);
  await page.getByRole("slider").fill("8");
};

test("desktop: the wait window from the pause menu, three hours by the keys", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/?seed=7&models=off&audio=off");
  await waitForGame(page);
  await newGame(page);
  await waitForPlay(page);
  await freeze(page);
  const before = (await page.evaluate(() => window.__seki!.state())).clock;
  await openFromPause(page, "click");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("wait-hours")).toHaveText("3 hours");
  await expect(page.getByTestId("wait-weather")).toContainText(/^\d\d:\d\d: .+guards' sight \d+% · hearing \d+%$/);
  expect((await misdrawn(page)).wrong).toEqual([]);
  await page.screenshot({ path: test.info().outputPath("wait-desktop.png") });
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("wait-window")).toBeHidden();
  const after = (await page.evaluate(() => window.__seki!.state())).clock;
  expect((minutes(after) - minutes(before) + 1440) % 1440).toBe(180);
  // The key binding opens it again, Esc closes it without time passing.
  await page.keyboard.press("KeyL");
  await expect(page.getByTestId("wait-window")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("wait-window")).toBeHidden();
  expect((await page.evaluate(() => window.__seki!.state())).clock).toBe(after);
});

for (const [w, h] of [
  [800, 370],
  [667, 375],
  [400, 800],
] as const) {
  test.describe(`phone ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test(`phone: the wait window fits and takes taps at ${w}x${h}`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.goto("/?seed=7&models=off&audio=off&touch");
      await waitForGame(page);
      await newGame(page, "tap");
      await waitForPlay(page);
      await freeze(page);
      const before = (await page.evaluate(() => window.__seki!.state())).clock;
      await openFromPause(page, "tap");
      for (const locale of ["pl", "en"] as const) {
        await page.evaluate((l) => window.__seki!.session.intents.changeSettings({ locale: l }), locale);
        await expect(page.locator(".forecast__heading")).toHaveText(locale === "pl" ? "Prognoza" : "Forecast");
        await forecastFits(page);
        // Seed 7, eight hours on from 21:00: fog (ADR-0137).
        await expect(page.getByTestId("wait-weather")).toContainText(locale === "pl" ? "mgła do" : "fog until");
        await page.screenshot({ path: test.info().outputPath(`wait-phone-${w}x${h}-${locale}.png`) });
      }
      await page.getByRole("slider").fill("1");
      const buttons = page.getByTestId("wait-window").getByRole("button");
      for (let i = 0; i < (await buttons.count()); i++) {
        const b = (await buttons.nth(i).boundingBox())!;
        expect(Math.min(b.width, b.height), `button ${i} at least 44 px`).toBeGreaterThanOrEqual(43.5);
      }
      await page.getByRole("button", { name: "One hour more" }).tap();
      await expect(page.getByTestId("wait-hours")).toHaveText("2 hours");
      await page.getByTestId("wait-window").getByRole("button", { name: "Wait", exact: true }).tap();
      await expect(page.getByTestId("wait-window")).toBeHidden();
      const after = (await page.evaluate(() => window.__seki!.state())).clock;
      expect((minutes(after) - minutes(before) + 1440) % 1440).toBe(120);
    });
  });
}
