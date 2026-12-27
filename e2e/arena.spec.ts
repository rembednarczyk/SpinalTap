import { type Page, expect, test } from "@playwright/test";
import type { ArenaApi } from "../packages/app/src/arena/arena-main";

/**
 * The arena's page (`?arena`, ADR-0144) starts and draws, and its panel takes a thumb on a phone held sideways: what it
 * plays and hands to the renderer has its tests in Node (`arena-situations.test.ts`, `arena-calls-session.test.ts`,
 * `arena-play.test.ts`), the strips are for the eye (`pnpm podglad --arena`).
 */
test.describe("the arena's page", () => {
  let page: Page;
  const errors: string[] = [];

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage({ viewport: { width: 800, height: 360 }, hasTouch: true });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/?arena=cios&models=off&quality=low");
    await page.waitForFunction(() => window.__arena?.ready === true);
  });
  test.afterAll(() => page.close());

  test("plays a situation and gives its pictures, each camera and each moment its own, and another one after it", async () => {
    const pictures = await page.evaluate(async () => {
      const arena = window.__arena as ArenaApi;
      const of = async (name: string) => {
        const { length } = await arena.open(name);
        return [arena.shoot(0, "bok"), arena.shoot(0, "przod"), arena.shoot(length - 1, "bok")];
      };
      return [...(await of("cios")), ...(await of("stop"))];
    });
    expect(pictures.every((p) => p.startsWith("data:image/png;base64,"))).toBe(true);
    expect(new Set(pictures).size).toBe(6);
    expect(errors).toEqual([]);
  });

  test("the panel by touch: every part on the screen and a thumb wide, a situation chosen, stepped and played", async () => {
    const part = (id: string) => page.locator(`[data-arena="${id}"]`);
    for (const [width, height] of [[360, 800], [800, 360]] as const) {
      await page.setViewportSize({ width, height });
      for (const id of ["situation", "hour", "view", "play", "step", "again", "tempo", "time"]) {
        const b = (await part(id).boundingBox())!;
        expect([id, b.x >= 0, b.y >= 0, b.x + b.width <= width, b.y + b.height <= height, b.width >= 44, b.height >= 44]).toEqual([id, true, true, true, true, true, true]);
      }
    }
    await part("situation").selectOption("oslona");
    await expect(part("time")).toHaveText(/^0[.,]00 \/ 4[.,]40 s$/);
    expect(new URL(page.url()).searchParams.get("arena")).toBe("oslona");
    for (let i = 0; i < 3; i++) await part("step").tap();
    await expect(part("time")).toHaveText(/^0[.,]05 /);
    await part("play").tap();
    await expect(part("time")).toHaveText(/^[1-4][.,]/);
    expect(errors).toEqual([]);
  });
});
