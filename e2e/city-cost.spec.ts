import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "@playwright/test";
import { freeze, sampleNow, waitForPlay } from "./helpers";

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

test("the city's cost, a part out at a time", async ({ browser }, info) => {
  test.skip(!out, "CITY_COST_OUT not set");
  test.setTimeout(600_000);
  mkdirSync(out!, { recursive: true });
  const page = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: { width: 1280, height: 720 } });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => (m.type() === "error" ? errors.push(m.text()) : undefined));
  await page.goto("/?quality=high&models=off&crowd=off&traffic=off&koszt=panel");
  await waitForPlay(page);
  await page.waitForFunction(() => "__cityCost" in window, null, { timeout: 90_000 });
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
