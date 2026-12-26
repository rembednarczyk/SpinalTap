import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Page, expect, test } from "@playwright/test";
import { freeze, sampleNow } from "./helpers";

/**
 * Pictures and counts of the cost trial's switches (ADR-0079 E3b, `?koszt=`) into the directory `CITY_COST_OUT`: the frame
 * whole, without each part, and whole again. Skipped without it, so the full suite in CI passes over it. Frame times mean
 * nothing under SwiftShader and are not kept.
 */
const out = process.env.CITY_COST_OUT;
const PARTS = ["shadow", "ink", "outline", "post", "wet", "furniture", "far", "resolution"] as const;

interface Trial {
  readonly parts: { only(off: readonly string[]): void };
}

/** The user's phone on its side with the address bar on the screen. */
const PHONE = { width: 806, height: 271 };

/** Where the panel's button ends, and the text on it with what does not fit. */
const layoutOf = (page: Page) =>
  page.evaluate(() => {
    const root = document.querySelector<HTMLElement>('[data-testid="city-cost"]')!;
    const text = root.querySelector("pre")!;
    text.scrollTop = 1e6;
    const layout = { button: root.querySelector("button")!.getBoundingClientRect().bottom, height: innerHeight, hidden: text.scrollHeight - text.clientHeight, scrolled: text.scrollTop, touch: getComputedStyle(text).pointerEvents };
    text.scrollTop = 0;
    return layout;
  });

test("the city's cost, a part out at a time", async ({ browser }, info) => {
  test.skip(!out, "CITY_COST_OUT not set");
  test.setTimeout(600_000);
  mkdirSync(out!, { recursive: true });
  const page = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: PHONE });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => (m.type() === "error" ? errors.push(m.text()) : undefined));
  await page.goto("/?quality=high&models=off&crowd=off&traffic=off&koszt=panel");
  await page.waitForFunction(() => "__cityCost" in window, null, { timeout: 300_000 });
  // Every frame is a hitch under SwiftShader: the list on the screen fills up by itself.
  await expect.poll(() => page.locator('[data-testid="city-cost"] pre').innerText(), { timeout: 120_000 }).toMatch(/(\n\d+ s: .*){3}/);
  const layout = await layoutOf(page);
  expect(layout).toMatchObject({ hidden: 0, touch: "none" });
  expect(layout.button).toBeLessThanOrEqual(layout.height);
  await freeze(page);
  const counts: Record<string, unknown> = {};
  for (const [name, off] of [["cala", []], ...PARTS.map((p) => [p, [p]] as const), ["znowu", []]] as const) {
    await page.evaluate((parts) => (window as unknown as { __cityCost: Trial }).__cityCost.parts.only(parts), [...off]);
    const { drawCalls, activeMeshes, activeTriangles } = await sampleNow(page);
    const png = await page.evaluate(() => window.__seki!.capture!());
    writeFileSync(join(out!, `${name}.png`), Buffer.from(png.slice(png.indexOf(",") + 1), "base64"));
    counts[name] = { drawCalls, activeMeshes, activeTriangles };
  }
  const line = await page.evaluate(() => document.querySelector<HTMLElement>('[data-testid="city-cost"]')?.dataset.line);
  writeFileSync(join(out!, "liczby.json"), `${JSON.stringify({ counts, line, errors }, null, 2)}\n`);
  await page.close();
});

test("the run from its address to the line to copy", async ({ browser }, info) => {
  const run = process.env.CITY_COST_RUN;
  test.skip(!out || !run, "CITY_COST_OUT and CITY_COST_RUN (miasto, karta, wyglad) not set");
  test.setTimeout(1_500_000);
  mkdirSync(out!, { recursive: true });
  const page = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: PHONE });
  const errors: string[] = [];
  const pages: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("framenavigated", (f) => pages.push(f.url()));
  await page.goto(`/?quality=high&models=off&crowd=off&traffic=off&koszt=${run}`);
  const panel = page.locator('[data-testid="city-cost"]');
  await panel.waitFor({ timeout: 180_000 });
  writeFileSync(join(out!, `${run}-start.txt`), await panel.innerText());
  const drawnSize = () => page.evaluate(() => [document.querySelector<HTMLCanvasElement>("#game-canvas")!].map((c) => `${c.width}x${c.height}`)[0]);
  const size = await drawnSize();
  await page.waitForFunction(
    (last) => {
      const root = document.querySelector<HTMLElement>('[data-testid="city-cost"]');
      return root !== null && /Gotowe|Done/.test(root.innerText) && (!last || location.search.includes(last));
    },
    run === "wyglad" ? "krok=6" : "",
    { timeout: 1_400_000, polling: 1000 },
  );
  await page.screenshot({ path: join(out!, `${run}-koniec.png`) });
  const layout = await layoutOf(page);
  expect(layout.button).toBeLessThanOrEqual(layout.height);
  expect([layout.scrolled, layout.touch]).toEqual([layout.hidden, "auto"]);
  const line = await panel.getAttribute("data-line");
  // The frame is whole again: a run that ends with half of the pixels would leave the game so.
  expect(await drawnSize()).toBe(size);
  const state = await page.evaluate(() => window.__seki!.state());
  writeFileSync(join(out!, `${run}.json`), `${JSON.stringify({ line, layout, text: await panel.innerText(), clock: state.clock, hp: state.hp, screen: state.screen, errors, pages }, null, 2)}\n`);
  await page.close();
});
