import { join } from "node:path";
import { type Page, expect, test } from "@playwright/test";
import { freeze, newGame, sampleNow, step, teleport, waitForGame, waitForPlay } from "./helpers";

/**
 * The High effects' switches in the options (graphics toggles 14.11): each one off takes its
 * passes out of the post-process chain at once, which the frame's draw calls show, and on brings
 * them back. `SHOTS` keeps the options on a desktop and on a phone for review.
 */
const shot = (page: Page, name: string) => (process.env.SHOTS ? page.screenshot({ path: join(process.env.SHOTS, name) }) : Promise.resolve());

const openSettings = async (page: Page, how: "click" | "tap") => {
  await page.evaluate(() => window.__seki!.session.pause());
  await expect(page.getByTestId("pause-menu")).toBeVisible();
  const settings = page.getByTestId("pause-menu").getByRole("button", { name: "Settings" });
  await (how === "tap" ? settings.tap() : settings.click());
  await expect(page.getByTestId("graphics-effects-note")).toBeVisible();
};

const effect = (page: Page, name: "Contact shade" | "Bloom", value: "On" | "Off") => page.getByRole("radiogroup", { name }).getByRole("radio", { name: value });

/** A frame after the game resumed with the switches as they are: its draw calls and its active meshes by name. */
const resumedSample = async (page: Page) => {
  await page.evaluate(() => window.__seki!.session.resume());
  await step(page, 2);
  return sampleNow(page);
};

test("desktop: contact shade and bloom switch off and on at once, without a reload", async ({ page }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/?seed=3&models=off");
  await waitForGame(page);
  await newGame(page);
  await waitForPlay(page);
  await freeze(page);
  await step(page, 1, { toggleCamera: true });
  // A light spot of Podzamcze (about 1.2 million triangles drawn): the switches' passes are the same anywhere, and on
  // Krakowskie Przedmieście (270, -81; 6.9 million, the debt in `docs/backlog.md`) a frame took 4-7 s under SwiftShader,
  // which put the five samples past the test's time on a slow runner (22.11).
  await teleport(page, 520, -330, Math.PI / 2);
  await step(page, 30, { moveZ: 1 });
  // Stand still first: the moon shadow keeps its statics after a few frames without moving (#553),
  // so a frame taken while walking draws them again and counts 13 calls more than any later one.
  await step(page, 6);
  const first = await sampleNow(page);
  const on = first.drawCalls;

  await openSettings(page, "click");
  await expect(effect(page, "Contact shade", "On")).toHaveAttribute("aria-checked", "true");
  await expect(effect(page, "Bloom", "On")).toHaveAttribute("aria-checked", "true");
  await shot(page, "desktop-settings-on.png");
  await effect(page, "Contact shade", "Off").click();
  await expect(effect(page, "Contact shade", "Off")).toHaveAttribute("aria-checked", "true");
  await expect(page.getByTestId("settings-reload")).toHaveCount(0);
  const noShade = (await resumedSample(page)).drawCalls;

  await openSettings(page, "click");
  await effect(page, "Bloom", "Off").click();
  await expect(effect(page, "Bloom", "Off")).toHaveAttribute("aria-checked", "true");
  await shot(page, "desktop-settings-off.png");
  const neither = (await resumedSample(page)).drawCalls;

  await openSettings(page, "click");
  await effect(page, "Contact shade", "On").click();
  await effect(page, "Bloom", "On").click();
  const last = await resumedSample(page);
  const back = last.drawCalls;
  const calls = `on ${on}, no contact shade ${noShade}, neither ${neither}, back on ${back}`;
  test.info().annotations.push({ type: "draw calls", description: calls });
  console.log(`graphics toggles, draw calls: ${calls}`);
  // The contact shade's two passes and the bloom's own leave the chain; both come back.
  expect(noShade).toBeLessThanOrEqual(on - 2);
  expect(neither).toBeLessThan(noShade);
  // The same meshes in the first frame and the last: the switches change the passes, not what is in view. The drones
  // hold their time in a game stepped by hand; on the frames' clock one flew into the last frame on a runner (CI of
  // #1382: "drones" 0 -> 1, 60 -> 62 calls), which the calls alone did not name.
  expect(last.byName).toEqual(first.byName);
  expect(back).toBe(on);

  // The render resolution: half the share, half the canvas's drawing buffer, at once.
  const width = () => page.evaluate(() => document.querySelector("canvas")!.width);
  const full = await width();
  await openSettings(page, "click");
  const slider = page.getByRole("slider", { name: /^Render resolution/ });
  await expect(slider).toHaveValue("1");
  await slider.fill("0.5");
  await expect(slider).toHaveValue("0.5");
  await expect.poll(width).toBe(Math.round(full / 2));
  // The paused game keeps drawing: two frames at the new size before the picture is kept.
  const drawn = await page.evaluate(() => window.__seki!.frames!());
  await page.waitForFunction((n) => window.__seki!.frames!() >= n + 2, drawn, { timeout: 30_000 });
  await shot(page, "desktop-settings-resolution-50.png");
  await page.evaluate(() => window.__seki!.session.resume());
  await step(page, 2);
  await sampleNow(page);
  const widths = `100% ${full}, 50% ${await width()}`;
  test.info().annotations.push({ type: "canvas width", description: widths });
  console.log(`graphics toggles, canvas width: ${widths}`);
  expect(errors).toEqual([]);
});

test.describe("phone 844x390 graphics switches", () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

  test("phone: the switches sit under the quality, inside the screen, and take a tap", async ({ page }) => {
    test.setTimeout(180_000);
    // The options' layout needs no city kit (`city=off`): without its materials the start's shaders took half the time
    // (G-1864). The start behind the loading screen (ADR-0057) took 14-25 s on CI after Start (smoke's annotation, 21.12),
    // so it is waited for as in every spec that starts a game, not within the 20 s of an expect on the HUD.
    await page.goto("/?seed=7&models=off&city=off");
    await waitForGame(page);
    await newGame(page, "tap");
    await waitForPlay(page);
    await expect(page.getByTestId("hud")).toBeVisible();
    await openSettings(page, "tap");
    const off = effect(page, "Bloom", "Off");
    await off.scrollIntoViewIfNeeded();
    await shot(page, "phone-settings-on.png");
    for (const name of ["Contact shade", "Bloom"] as const) {
      const box = await page.getByRole("radiogroup", { name }).boundingBox();
      expect(box && box.x >= 0 && box.x + box.width <= 844 + 1).toBe(true);
    }
    const slider = await page.getByRole("slider", { name: /^Render resolution/ }).boundingBox();
    expect(slider && slider.x >= 0 && slider.x + slider.width <= 844 + 1).toBe(true);
    await off.tap();
    await expect(off).toHaveAttribute("aria-checked", "true");
    await shot(page, "phone-settings-off.png");
    // The characters' textures (ADR-0076) on the smallest phone: the row and the note of the reload inside the screen.
    await page.setViewportSize({ width: 667, height: 375 });
    const textures = page.getByRole("radiogroup", { name: "Character textures" });
    const lighter = textures.getByRole("radio", { name: "Lighter" });
    await lighter.tap();
    await expect(lighter).toHaveAttribute("aria-checked", "true");
    const reload = page.getByTestId("settings-reload");
    await reload.scrollIntoViewIfNeeded();
    await expect(reload).toContainText("character textures");
    for (const part of [reload, textures]) {
      await part.scrollIntoViewIfNeeded();
      const box = (await part.boundingBox())!;
      expect(box.x >= -1 && box.x + box.width <= 667 + 1 && box.y >= -1 && box.y + box.height <= 375 + 1).toBe(true);
    }
    await shot(page, "phone-settings-textures.png");
  });
});
