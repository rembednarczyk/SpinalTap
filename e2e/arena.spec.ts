import { type Page, expect, test } from "@playwright/test";
import type { ArenaApi } from "../packages/app/src/arena/arena-main";

/**
 * The arena's page (`?arena`, ADR-0144) starts and draws: what it plays and hands to the renderer has its tests in Node
 * (`arena-situations.test.ts`, `arena-calls-session.test.ts`), the strips are for the eye (`pnpm podglad --arena`).
 */
test.describe("the arena's page", () => {
  let page: Page;
  const errors: string[] = [];

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage({ viewport: { width: 320, height: 320 } });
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
});
