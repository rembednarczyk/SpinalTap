import { type Page, expect, test } from "@playwright/test";
import { freeze, gameState, place, sayAll, step, teleportTo, newGame, waitForGame, waitForPlay } from "./helpers";

/**
 * The page itself notes the titles of the toasts from now on: one lives 4.5 s of the wall clock (`TOAST_MS`),
 * and on a busy machine a frame can outlast it between two polls.
 */
const noteToasts = (page: Page) =>
  page.evaluate(() => {
    const seen: string[] = ((window as unknown as { __toasts: string[] }).__toasts = []);
    new MutationObserver((records) => {
      for (const node of records.flatMap((r) => [...r.addedNodes])) {
        if (!(node instanceof Element)) continue;
        for (const title of [node, ...node.querySelectorAll("*")]) if (title.matches(".toast__title")) seen.push(title.textContent ?? "");
      }
    }).observe(document.body, { childList: true, subtree: true });
  });

/** Waits for a toast of that title, up now or gone, since `noteToasts`. */
const toast = (page: Page, title: string) =>
  page.waitForFunction((t) => (window as unknown as { __toasts: string[] }).__toasts.some((s) => s.includes(t)), title, { timeout: 20_000 });

/**
 * M0 in three steps on one page (ADR-0046, as the shared game below): the first cold boot and the
 * new game in `beforeAll`, the dialogue and the quicksave in the first test, the reload and the load
 * from IndexedDB in the second. As one test it had 180 s for two cold boots and three world builds,
 * and on a slow runner it ran out 10 s into the last load with the HUD already up (#1103, #1096,
 * 28.11: boot 43 s, Start 31 s, dialogue 16 s, boot again 42.5 s, load 29 s). Each step now pays
 * one cold boot at most in the default 90 s, the same 90 s a boot had before.
 */
test.describe("M0 smoke", () => {
  test.describe.configure({ mode: "serial" });
  let page: Page;
  const errors: string[] = [];
  /** How long the new game took to reach the screen, ms from the click on Start (an annotation). */
  let startMs = 0;
  /** The state the quicksave holds: the reload must bring it back. */
  let saved: Awaited<ReturnType<typeof gameState>>;

  test.beforeAll(async ({ browser }, info) => {
    page = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: info.project.use.viewport ?? null });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/?seed=7&models=off");
    await waitForGame(page);

    // Title screen with the scene rendering behind it.
    await expect(page.getByTestId("title-screen")).toBeVisible();
    await expect(page.getByRole("button", { name: "Load Game" })).toBeDisabled();
    // The new game starts behind the loading screen (ADR-0057): seen by the page itself, so a
    // short loading cannot slip between two polls.
    await page.evaluate(() => {
      const w = window as unknown as { __loadingSeen: boolean };
      w.__loadingSeen = false;
      new MutationObserver(() => {
        if (document.querySelector("[data-testid=loading-screen]")) w.__loadingSeen = true;
      }).observe(document.body, { childList: true, subtree: true });
    });
    await newGame(page);
    startMs = await waitForPlay(page);
  });
  test.afterAll(async () => {
    await page?.close();
  });

  test("title → new game → dialogue → quicksave/quickload", async () => {
    test.info().annotations.push({ type: "start", description: `new game on screen ${startMs} ms after the click` });
    expect(await page.evaluate(() => (window as unknown as { __loadingSeen: boolean }).__loadingSeen)).toBe(true);
    await expect(page.getByTestId("hud")).toBeVisible();
    await freeze(page);
    expect((await gameState(page)).screen).toBe("playing");

    // Movement goes through the whole loop: from the mattress she wakes by (17.12) she faces Mori, 2 m off the
    // surgery's back wall, so she steps right, east along the surgery past the doorway (ADR-0045).
    const start = (await gameState(page)).player!;
    await step(page, 90, { moveX: 1 });
    const moved = (await gameState(page)).player!;
    expect(Math.hypot(moved.x - start.x, moved.z - start.z)).toBeGreaterThan(2.5);

    // Talk to Kaito through the real dialogue UI.
    // Kaito waits at the Neon Koi counter from the start (G-034): stand 1.5 m in front of him.
    await teleportTo(page, await place(page, "koi", 11.25, 3.5), Math.PI);
    await step(page, 1);
    await expect(page.getByTestId("prompt")).toContainText("Kaito");
    await step(page, 1, { interact: true });
    const dialogue = page.getByTestId("dialogue");
    await expect(dialogue).toContainText("walking corpse");
    // Kaito says his lines one at a time (ADR-0124): the options come up once they are skipped.
    await sayAll(page);
    await dialogue.getByRole("button", { name: /Who are you/ }).click();
    await sayAll(page);
    await dialogue.getByRole("button", { name: /Fine\. Seki Senshi/ }).click();
    // Kaito hands over his pistol (decision of 5.12): either answer ends the meeting.
    await sayAll(page);
    await dialogue.getByRole("button", { name: /I'll take it\./ }).click();
    await sayAll(page);
    await noteToasts(page);
    await dialogue.getByRole("button", { name: /End conversation/ }).click();
    await expect(dialogue).toBeHidden();
    await step(page, 2);
    await expect(page.getByTestId("objective")).toContainText("Hebi courier");
    expect((await gameState(page)).alias).toBe("Seki Senshi");

    // The conversation asked for an autosave, written once a frame has drawn what came of it (G-2190): under
    // SwiftShader that one may take longer than all of the below, whose load forgets a save still due.
    await toast(page, "Autosaved");

    // Quicksave, move away, quickload: position and quest state come back.
    await page.keyboard.press("F5");
    await toast(page, "Game saved");
    saved = await gameState(page);
    await step(page, 120, { moveZ: -1 });
    expect((await gameState(page)).player).not.toEqual(saved.player);
    await page.keyboard.press("F9");
    // Wait for the loaded state itself: under load the re-dressing hitch can outlast the toast.
    await expect.poll(async () => (await gameState(page)).player, { timeout: 30_000 }).toEqual(saved.player);
    const loaded = await gameState(page);
    expect(loaded.player).toEqual(saved.player);
    expect(loaded.flags).toEqual(saved.flags);
    expect(loaded.objective).toBe(saved.objective);
    expect(errors).toEqual([]);
  });

  test("the save lives in IndexedDB: reload and load it from the title", async () => {
    await page.reload();
    await waitForGame(page);
    await page.getByRole("button", { name: "Load Game" }).click();
    // The conversation that gave the job autosaved once it closed (P0 of the gap audit).
    await expect(page.getByRole("button", { name: /^Autosave/ })).toBeEnabled();
    await page.getByRole("button", { name: /^Quicksave/ }).click();
    await waitForPlay(page);
    await expect(page.getByTestId("hud")).toBeVisible();
    await freeze(page);
    const restored = await gameState(page);
    expect(restored.alias).toBe("Seki Senshi");
    expect(restored.player).toEqual(saved.player);

    expect(errors).toEqual([]);
  });
});

/**
 * The camera, the clinic and the journal share one game (ADR-0046, as npr-perf's city scenes since
 * 21.11 and W-3's since #1099): on its own each paid the title screen and a new game, some 75 s of a
 * slow runner's 90, and the clinic ran out of time on main (#1051, #1054, #1055) and on #1096 and
 * #1098 (28.11). In this order: the camera toggles back to FPP, the clinic leaves Seki inside with a
 * medkit more and Mori talked to, which neither the journal's objective nor the minimap's marks
 * read; the journal goes last, as it ends in a reload with the settings changed.
 */
test.describe("one game: camera, clinic, journal", () => {
  test.describe.configure({ mode: "serial" });
  let page: Page;
  /** Where the new game put Seki: the journal's checks start from there, as they did in a game of their own. */
  let start: { x: number; y: number; z: number };
  test.beforeAll(async ({ browser }, info) => {
    page = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: info.project.use.viewport ?? null });
    await page.goto("/?seed=7&models=off");
    await waitForGame(page);
    await newGame(page);
    await waitForPlay(page);
    await freeze(page);
    const at = (await gameState(page)).player;
    if (!at) throw new Error("no player after a new game");
    start = at;
  });
  test.afterAll(async () => {
    await page?.close();
  });

  test("camera toggles between FPP and TPP", async () => {
    await step(page, 1, { toggleCamera: true });
    await expect(page.getByText("TPP · [V]")).toBeVisible();
    expect((await gameState(page)).cameraMode).toBe("TPP");
    await step(page, 1, { toggleCamera: true });
    expect((await gameState(page)).cameraMode).toBe("FPP");
  });

  test("ripperdoc clinic sells a medkit through the UI", async () => {
    // Mori at his monitors behind the chair (ADR-0038).
    await teleportTo(page, await place(page, "clinic", -15.2, 5.2), 0);
    await step(page, 1);
    await expect(page.getByTestId("prompt")).toContainText("Mori");
    // The talk comes first, the clinic's shelves are one of its lines (13.12). Before the first talk
    // with Kaito, Mori sends Seki to him at Neon Koi (G-034).
    await step(page, 1, { interact: true });
    const dialogue = page.getByTestId("dialogue");
    const shop = page.getByTestId("shop");
    await sayAll(page);
    await expect(dialogue).toContainText("He's waiting for you at the Neon Koi");
    await expect(shop).toBeHidden();
    await dialogue.getByRole("button", { name: /Show me what's on the shelves/ }).click();
    await expect(dialogue).toBeHidden();
    await expect(shop).toBeVisible();
    await expect(shop.getByRole("button", { name: /Implant · 650/ })).toBeDisabled();
    await shop.getByRole("button", { name: /Buy · 90/ }).click();
    await step(page, 1);
    await expect(page.getByTestId("gear")).toContainText("Medkits × 2");
    expect((await gameState(page)).eddies).toBe(30);
    // The counter leads back to the conversation with Mori (ink knot "mori"), and its goodbye ends it.
    await shop.getByRole("button", { name: "Talk to Mori" }).click();
    await expect(shop).toBeHidden();
    await sayAll(page);
    await expect(dialogue).toContainText("He's waiting for you at the Neon Koi");
    await dialogue.getByRole("button", { name: /I have to go/ }).click();
    await sayAll(page);
    await dialogue.getByRole("button", { name: /End conversation/ }).click();
    await expect(dialogue).toBeHidden();
    await step(page, 1);
    expect((await gameState(page)).dialogue).toBe(false);
  });

  test("journal, minimap and settings", async () => {
    // A cold page load at its end; on a busy CI runner it alone can take a minute.
    test.slow();
    // Back where the game began: the same chunks and characters about, so the same marks on the minimap.
    await teleportTo(page, start, 0);
    await step(page, 2);

    await expect(page.getByTestId("minimap")).toBeVisible();
    await expect(page.getByTestId("minimap-marker-fixer")).toHaveCount(1);
    await expect(page.getByTestId("minimap-marker-target")).toHaveCount(1);

    await page.keyboard.press("KeyJ");
    const journal = page.getByTestId("journal");
    await expect(journal).toBeVisible();
    await expect(journal).toContainText("First job");
    await expect(journal).toContainText("Talk to Kaito");
    await page.keyboard.press("KeyJ");
    await expect(journal).toBeHidden();

    // The character menu's box is where the canvas draws the 3D preview: a real part of the screen.
    await page.keyboard.press("KeyI");
    await expect(page.getByTestId("character-screen")).toBeVisible();
    const box = (await page.getByTestId("character-preview").boundingBox())!;
    expect(box.width).toBeGreaterThan(180);
    expect(box.height).toBeGreaterThan(300);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("character-screen")).toBeHidden();

    // Headless Chromium may hold the pointer lock, which swallows Esc; pause through the session.
    await page.evaluate(() => window.__seki!.session.pause());
    await expect(page.getByTestId("pause-menu")).toBeVisible();
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("radio", { name: "Low" }).click();
    await expect(page.getByTestId("settings-reload")).toBeVisible();
    await page.reload();
    await waitForGame(page);
    expect(await page.evaluate(() => (JSON.parse(localStorage.getItem("seki.settings.v1") ?? "{}") as { quality?: string }).quality)).toBe("low");
  });
});
