import { type Locator, type Page, expect } from "@playwright/test";

export const waitForGame = async (page: Page) => {
  await page.waitForFunction(() => window.__seki?.ready === true, null, { timeout: 60_000 });
};

/** For a spec that looks and fires with the mouse: its game takes it for real. Call before the new game. */
export const takesMouse = (page: Page) =>
  page.evaluate(() => {
    document.documentElement.dataset.takesMouse = "";
  });

/**
 * The game never gets the mouse, as where a browser wants a click first (G-2215): asked for it, headless Chromium sends the page mouse
 * moves of its own in an endless loop (90 000 in ten seconds), which holds more than one of CI's four cores, and the frames
 * SwiftShader draws on them take up to twice as long.
 */
const leaveMouse = (page: Page) =>
  page.evaluate(() => {
    if (document.documentElement.dataset.takesMouse !== undefined) return;
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException("no mouse in this test", "NotAllowedError"));
  });

/**
 * New Game from the title screen, through its setup (ADR-0066): the difficulty stays on Normal,
 * so the run is the one the specs always had. A tap on a touch page, a click elsewhere.
 */
export const newGame = async (page: Page, how: "click" | "tap" = "click", timeout?: number) => {
  await leaveMouse(page);
  for (const name of ["New Game", "Start"]) {
    const button = page.getByRole("button", { name, exact: true });
    await (how === "tap" ? button.tap(timeout === undefined ? {} : { timeout }) : button.click(timeout === undefined ? {} : { timeout }));
  }
};

/**
 * New Game and its setup's Start pressed in the page as soon as the title shows them, one round
 * trip for both (G-1166): the same buttons and handlers as `newGame`, without Playwright's checks
 * before a click and without `waitForGame`, as a player may start before the title's backdrop has
 * compiled. Behind the title the backdrop draws Lublin, about 2 s a frame under SwiftShader: every
 * step of a click (the locator, visible and stable, the scroll, the press) waited for a frame, some
 * 30 s a button, and the backdrop's shaders took another 25-40 s, which the loading screen compiles
 * for the start anyway. For specs about the game; the title's clicks and taps stay with `newGame`.
 */
export const startNewGame = async (page: Page) => {
  await leaveMouse(page);
  await page.evaluate(async () => {
    // As long as `waitForGame` waits for the title, then a clear failure.
    const end = performance.now() + 60_000;
    const press = async (name: string) => {
      while (performance.now() < end) {
        const buttons = document.querySelectorAll<HTMLButtonElement>('[data-testid="title-screen"] button');
        const button = [...buttons].find((b) => b.textContent?.trim() === name && !b.disabled);
        if (button) return button.click();
        await new Promise((r) => setTimeout(r, 50));
      }
      throw new Error(`no "${name}" button on the title screen`);
    };
    await press("New Game");
    await press("Start");
  });
};

/**
 * Waits for the game on screen after New Game or a load: the loading screen (ADR-0057) ends once
 * the renderer has prepared the start. Waits for the game's state, not a clock; returns how long
 * the start took in ms, for the report.
 */
export const waitForPlay = async (page: Page) => {
  const from = Date.now();
  await page.waitForFunction(() => window.__seki?.state().screen === "playing", null, { timeout: 90_000 });
  return Date.now() - from;
};

/**
 * The box, the test id and the aria-label of every element the locator finds, read in one round
 * trip (G-1166): a `boundingBox()` each waited for frames of seconds under SwiftShader, and the
 * touch pad's buttons one by one took half a test's 90 s. Null for an element not rendered, as
 * `boundingBox()`.
 */
export const boxes = (locator: Locator) =>
  locator.evaluateAll((elements) =>
    elements.map((e) => {
      const r = e.getBoundingClientRect();
      const box = e.getClientRects().length === 0 ? null : { x: r.x, y: r.y, width: r.width, height: r.height };
      return { testId: e.getAttribute("data-testid"), label: e.getAttribute("aria-label"), box };
    }),
  );

/** The boxes of the elements with these test ids, in one round trip (`boxes`); null for one missing or not rendered. */
export const boxesById = async (page: Page, ids: readonly string[]) => {
  const found = await boxes(page.locator(ids.map((id) => `[data-testid="${id}"]`).join(", ")));
  return ids.map((id) => found.find((f) => f.testId === id)?.box ?? null);
};

export const gameState = (page: Page) => page.evaluate(() => window.__seki!.state());

export const perf = (page: Page) => page.evaluate(() => window.__seki!.perf());

/** The draw calls and meshes of the frame just drawn, after the test stepped the game and the city settled. */
export const sampleNow = async (page: Page) => {
  // `citySettled()` is the renderer's last frame, which may still be before the step (G-013): its
  // new district and chunk dressing set the wet probe off only in the next one (G-114). The frame
  // count and the probe's renders as of the frame the city settled in, read together.
  const stepped = await page.evaluate(() => window.__seki!.frames!());
  const settled = await page.waitForFunction(
    (n) => window.__seki!.frames!() > n && window.__seki!.citySettled() && [window.__seki!.frames!(), window.__seki!.probeRenders!()],
    stepped,
    { timeout: 60_000 },
  );
  const [drawn, probed] = (await settled.jsonValue()) as [number, number | null];
  // Two frames drawn after it: an animation frame may skip the draw while the GPU catches up (G-029).
  await page.waitForFunction((n) => window.__seki!.frames!() >= n + 2, drawn, { timeout: 30_000 });
  const sample = await perf(page);
  // A wet-probe render after the city settled puts its six faces, some hundred draw calls, into
  // the sampled frame (G-114): settled includes the probe, so none may come after it.
  expect(await page.evaluate(() => window.__seki!.probeRenders!())).toBe(probed);
  return sample;
};

/** Freezes the real-time loop and advances the simulation deterministically from the test. */
export const step = (page: Page, n: number, input: Record<string, unknown> = {}) =>
  page.evaluate(([count, frame]) => window.__seki!.step(count as number, frame as Record<string, unknown>), [n, input] as const);

/** Moves the player to (x, z), on Lublin's ground there unless `y` gives the floor (a deck, a roof). */
export const teleport = (page: Page, x: number, z: number, yaw = 0, pitch = 0, y?: number) =>
  // The map's tiles round the point first (ADR-0115 B3c6d3): the game holds only those round its start at boot.
  page.evaluate(async ([a, b, c, d, e]) => {
    await window.__seki!.tilesAt(a, b);
    window.__seki!.teleport(a, b, c, d, e ?? undefined);
  }, [x, z, yaw, pitch, y ?? null] as const);

/** A set piece's frame (ADR-0045): W-3 over its floor (ADR-0082), the clinic and Neon Koi turned. */
export type Frame = "w3" | "clinic" | "koi";

/** A point of a set piece in its own coordinates, in the world. */
export const place = (page: Page, frame: Frame, x: number, z: number, y = 0) =>
  page.evaluate(([f, a, b, c]) => window.__seki!.place(f as Frame, a as number, b as number, c as number), [frame, x, y, z] as const);

/** Moves the player to a world point, standing on its height. */
export const teleportTo = (page: Page, p: { x: number; y: number; z: number }, yaw = 0, pitch = 0) => teleport(page, p.x, p.z, yaw, pitch, p.y);

/** Sprints along (x, z) waypoints in the page; returns how many it reached. */
export const walk = (page: Page, route: readonly (readonly [number, number])[]) => page.evaluate((r) => window.__seki!.walk(r), route);

export const freeze = (page: Page) => page.evaluate(() => window.__seki!.setPaused(true));

/**
 * Skips the lines of the conversation's step through its way-on button till the options are up
 * (ADR-0124): a frozen game says no line on its own. Clicks in the page within one task: React
 * commits each skipped line in a microtask, so the button is gone once the step is done and no click
 * turns into a pick. Not a frame apart: a frame of Lublin under SwiftShader takes 1-2 s, and the 19
 * lines of Kaito's first talk took the smoke test from 31 s to 60 s (#1736).
 */
export const sayAll = async (page: Page) => {
  await expect(page.getByTestId("dialogue")).toBeVisible();
  await page.evaluate(async () => {
    for (let i = 0; i < 60; i++) {
      const next = document.querySelector<HTMLElement>('[data-testid="dialogue-next"]');
      if (!next) return;
      next.click();
      await new Promise<void>((r) => queueMicrotask(r));
    }
  });
};

/**
 * Kaito's Unity-9 in her hand, drawn, with 12 in the magazine and 48 rounds: a new game has no
 * weapon until the first job (decision of 5.12), so a spec that aims or fires from the start
 * jumps into a game that has the pistol, as the first meeting hands it over.
 */
export const giveKaitoPistol = (page: Page) =>
  page.evaluate(() => {
    const s = window.__seki!;
    const { inventory: inv, equipment, ammo } = s.session.saves.snapshot().domain;
    const pistol = { uid: `i${inv.nextUid}`, def: "unity9", rarity: "common", level: 1, loaded: 12, mods: {} };
    s.jump({
      inventory: { ...inv, items: [...inv.items, pistol] as unknown as typeof inv.items, nextUid: inv.nextUid + 1 },
      equipment: { ...equipment, secondary: pistol.uid, active: "secondary" },
      ammo: { ...ammo, "9mm": 48 },
    });
  });
