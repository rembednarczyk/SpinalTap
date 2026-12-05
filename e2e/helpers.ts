import { type Page, expect } from "@playwright/test";

export const waitForGame = async (page: Page) => {
  await page.waitForFunction(() => window.__seki?.ready === true, null, { timeout: 60_000 });
};

/**
 * New Game from the title screen, through its setup (ADR-0066): the difficulty stays on Normal,
 * so the run is the one the specs always had. A tap on a touch page, a click elsewhere.
 */
export const newGame = async (page: Page, how: "click" | "tap" = "click", timeout?: number) => {
  for (const name of ["New Game", "Start"]) {
    const button = page.getByRole("button", { name, exact: true });
    await (how === "tap" ? button.tap(timeout === undefined ? {} : { timeout }) : button.click(timeout === undefined ? {} : { timeout }));
  }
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
  page.evaluate(([a, b, c, d, e]) => window.__seki!.teleport(a, b, c, d, e ?? undefined), [x, z, yaw, pitch, y ?? null] as const);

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
