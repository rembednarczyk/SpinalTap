import { type Page, expect, test } from "@playwright/test";
import { freeze, newGame, waitForGame, waitForPlay } from "./helpers";

/**
 * The wait window on screen: opened from the pause menu, on a computer by the keys and on a phone
 * held sideways by taps, the forecast's strip among them (ADR-0137). Its card stays on screen at
 * every hour in both languages, also under a browser's address bar (806 x 271), and its touch
 * targets are 44 px or more. The logic (the end time,
 * the refusals, what the forecast says) is tested headless; this checks the drawing and the touch.
 */

/** The window is what is checked, so the city behind it is at its lightest: frames cost most of the spec's time. */
const LIGHT = "/?seed=7&models=off&audio=off&quality=low&crowd=off&traffic=off";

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

/**
 * The card and the forecast in it at each of the 24 hours, walked by the arrow keys: what sticks
 * out of the screen or the card, a card to be scrolled, a target under 44 px, a spell whose icon does not go with its width, and the card's
 * heights, one if nothing jumps under the finger. All in one task of the page, as `sayAll`: React
 * commits each key in a microtask, while a frame of Lublin under SwiftShader takes 1-2 s.
 */
const walkHours = (page: Page, locale: "en" | "pl") =>
  page.evaluate(async (l) => {
    const wrong: string[] = [];
    const heights = new Set<number>();
    const hours = new Set<string>();
    const leaves = (e: Element, l: number, t: number, r: number, b: number) => {
      const q = e.getBoundingClientRect();
      return q.left < l - 0.5 || q.top < t - 0.5 || q.right > r + 0.5 || q.bottom > b + 0.5;
    };
    const committed = async () => {
      for (let i = 0; i < 5; i++) await Promise.resolve();
    };
    const press = async (code: string) => {
      window.dispatchEvent(new KeyboardEvent("keydown", { code, cancelable: true }));
      await committed();
    };
    window.__seki!.session.intents.changeSettings({ locale: l });
    await committed();
    for (let n = 0; n < 24; n++) await press("ArrowLeft");
    for (let n = 0; n < 24; n++) {
      const card = document.querySelector(".wait")!;
      const c = card.getBoundingClientRect();
      const hour = document.querySelector("[data-testid=wait-hours]")!.textContent!;
      hours.add(hour);
      heights.add(Math.round(c.height));
      if (leaves(card, 0, 0, innerWidth, innerHeight)) wrong.push(`${hour}: card ${c.width}x${c.height}`);
      const { scrollHeight, clientHeight } = document.querySelector(".screen--wait")!;
      if (scrollHeight > clientHeight) wrong.push(`${hour}: scrolls ${scrollHeight - clientHeight} px`);
      for (const e of document.querySelectorAll(".forecast, .wait button, .forecast__strip > *, .forecast__time, .forecast__row > *")) if (leaves(e, c.left, c.top, c.right, c.bottom)) wrong.push(`${hour}: ${e.className || e.textContent}`);
      for (const e of document.querySelectorAll(".wait button, .forecast__pick")) {
        const q = e.getBoundingClientRect();
        if (Math.min(q.width, q.height) < 43.5) wrong.push(`${e.className} takes ${q.width}x${q.height} of a finger`);
      }
      for (const e of document.querySelectorAll(".forecast__spell")) {
        // The icon goes by the width inside the spell's border.
        const shown = getComputedStyle(e.firstElementChild!).display !== "none";
        if (shown !== e.clientWidth >= 20) wrong.push(`${e.className} ${e.clientWidth} px, icon ${shown}`);
      }
      await press("ArrowRight");
    }
    // Back to eight hours, the fog of seed 7 (ADR-0137).
    for (let n = 0; n < 16; n++) await press("ArrowLeft");
    return { wrong, heights: heights.size, hours: hours.size, text: document.querySelector("[data-testid=wait-weather]")!.textContent };
  }, locale);

/** The forecast in both languages, English last, with a shot of each at eight hours. */
const forecastFits = async (page: Page, name: string) => {
  for (const [locale, text] of [
    ["pl", /^05:00: mgła do 09:/],
    ["en", /^05:00: fog until 09:/],
  ] as const) {
    expect(await walkHours(page, locale)).toEqual({ wrong: [], heights: 1, hours: 24, text: expect.stringMatching(text) });
    await page.screenshot({ path: test.info().outputPath(`wait-${name}-${locale}.png`) });
  }
};

test("desktop: the wait window from the pause menu, three hours by the keys", async ({ page }) => {
  test.setTimeout(180_000);
  // The desktop's layout starts above 500 px of height; the city behind it costs by the pixel.
  await page.setViewportSize({ width: 800, height: 600 });
  await page.goto(LIGHT);
  await waitForGame(page);
  await newGame(page);
  await waitForPlay(page);
  await freeze(page);
  const before = (await page.evaluate(() => window.__seki!.state())).clock;
  await openFromPause(page, "click");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByTestId("wait-hours")).toHaveText("3 hours");
  await page.screenshot({ path: test.info().outputPath("wait-desktop.png") });
  // A window 400 px across (a phone held upright is asked to turn instead).
  await page.setViewportSize({ width: 400, height: 800 });
  await forecastFits(page, "400x800");
  await page.getByRole("slider").fill("3");
  await expect(page.getByTestId("wait-hours")).toHaveText("3 hours");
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

/** A tap on the strip, a third of an hour past the tenth: that hour, with the handle on it. */
const tapStrip = async (page: Page) => {
  const pick = (await page.getByTestId("wait-strip").boundingBox())!;
  await page.touchscreen.tap(pick.x + (pick.width * 10.33) / 24, pick.y + 4);
  await expect(page.getByTestId("wait-hours")).toHaveText("10 hours");
  const mark = (await page.getByTestId("wait-mark").boundingBox())!;
  expect(Math.abs(mark.x + mark.width / 2 - (pick.x + (pick.width * 10) / 24))).toBeLessThanOrEqual(1);
};

for (const [[w, h], low] of [
  [[800, 370], [806, 271]],
  [[667, 375], null],
] as const) {
  test.describe(`phone ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true });

    test(`phone: the wait window fits and takes taps at ${w}x${h}`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.goto(`${LIGHT}&touch`);
      await waitForGame(page);
      await newGame(page, "tap");
      await waitForPlay(page);
      await freeze(page);
      const before = (await page.evaluate(() => window.__seki!.state())).clock;
      await openFromPause(page, "tap");
      await forecastFits(page, `${w}x${h}`);
      if (low) {
        // The browser's address bar comes up while the window is open.
        await page.setViewportSize({ width: low[0], height: low[1] });
        await forecastFits(page, low.join("x"));
      }
      await tapStrip(page);
      await page.getByRole("slider").fill("1");
      await page.getByRole("button", { name: "One hour more" }).tap();
      await expect(page.getByTestId("wait-hours")).toHaveText("2 hours");
      await page.getByTestId("wait-window").getByRole("button", { name: "Wait", exact: true }).tap();
      await expect(page.getByTestId("wait-window")).toBeHidden();
      const after = (await page.evaluate(() => window.__seki!.state())).clock;
      expect((minutes(after) - minutes(before) + 1440) % 1440).toBe(120);
    });
  });
}
