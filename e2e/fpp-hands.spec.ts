import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Page, expect, test } from "@playwright/test";
import { freeze, newGame, step, teleport, waitForGame, waitForPlay } from "./helpers";

/**
 * Seki's own forearms and hands in first person (user's wish of 13.11), with the models on: the
 * pistol and the rifle from the hip and aimed, the DMR aimed, the baton and the sword, bare fists up and in the guard, on a desktop and on a
 * phone, for a look (`SHOTS` keeps them; without it they go to the test's output). The logic of the arms (shown in FPP, hidden
 * in TPP, the stand-in without models, the grip in the hand) is the engine's `fpp-hands.test.ts`.
 */

/** Shots of `poses`, each a settled frame of its own (up to ~35 s under load), and the start before them. */
const SHOTS = 9;
const TIMEOUT = 120_000 + SHOTS * 35_000;

/** The deptak west of the clinic at midday, looking east along it. */
const SPOT = { x: 270, z: -81, yaw: Math.PI / 2 } as const;

/**
 * A shot of the frame drawn after the steps, with the viewmodel as far aimed as `aim` (0 from the
 * hip, 1 aimed in): `capture()` reads the last drawn canvas, which before a new frame is still
 * the one before the step (a helper spec's "aimed" shots were the hip pose so). It waits for the
 * state, not a count of frames (ADR-0046): every model in and the city settled, then one frame
 * drawn after that, which the shot, its aim and its draw calls are read from together. (A frame
 * under SwiftShader takes seconds: `sampleNow`'s two frames more were most of this spec's time.)
 * Returns the PNG.
 */
const shoot = async (page: Page, name: string, aim: 0 | 1 | null = null): Promise<string> => {
  const ready = await page.waitForFunction(() => window.__seki!.citySettled() && window.__seki!.modelsLoading() === 0 && [window.__seki!.frames!()], null, { timeout: 60_000 });
  await page.waitForFunction(([n]) => window.__seki!.frames!() > n!, (await ready.jsonValue()) as [number], { timeout: 30_000 });
  const { png, viewAim, perf } = await page.evaluate(() => ({ png: window.__seki!.capture!(), viewAim: window.__seki!.viewAim!(), perf: window.__seki!.perf() }));
  if (aim !== null) expect(viewAim, `${name}: the viewmodel's aim`).toBe(aim);
  const dir = process.env.SHOTS ?? test.info().outputPath();
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${name}.png`), Buffer.from(png.slice(png.indexOf(",") + 1), "base64"));
  writeFileSync(join(dir, `${name}.json`), `${JSON.stringify({ name, drawCalls: perf.drawCalls, activeMeshes: perf.activeMeshes }, null, 2)}\n`);
  test.info().annotations.push({ type: name, description: `${perf.drawCalls} draw calls, ${perf.activeMeshes} active meshes` });
  return png;
};

const play = async (page: Page, query: string, how: "click" | "tap"): Promise<string[]> => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(query);
  await waitForGame(page);
  await newGame(page, how, 60_000);
  await waitForPlay(page);
  await freeze(page);
  const clock = await page.evaluate(() => window.__seki!.state().clock);
  const [h, m] = clock.split(":").map(Number);
  await page.evaluate((minutes) => window.__seki!.wait(minutes), (12 * 60 - (h! * 60 + m!) + 1440) % 1440 || 1440);
  await teleport(page, SPOT.x, SPOT.z, SPOT.yaw, 0);
  await step(page, 5);
  await page.waitForFunction(() => window.__seki!.dressed() > 0 && window.__seki!.modelsLoading() === 0, null, { timeout: 90_000 });
  expect(await page.evaluate(() => window.__seki!.state().cameraMode)).toBe("FPP");
  return errors;
};

/**
 * Steps with the aim held until the aim is all the way in as drawn (ADR-0046: the state, not a
 * count): a weapon still coming up aims only once it is drawn (the DMR, 0.85 + 0.34 s, was at
 * 0.93 after its 70 steps), and the frozen loop draws the step before the last (`prevAim`, alpha
 * 0). Fails if it is not in within 3 s.
 */
const aimIn = async (page: Page): Promise<void> => {
  const aim = await page.evaluate(() => {
    const s = window.__seki!;
    for (let i = 0; i < 180 && s.session.sim.player()!.posture!.prevAim < 1; i++) s.step(1, { aim: true });
    return s.session.sim.player()!.posture!.prevAim;
  });
  expect(aim).toBe(1);
};

/**
 * Kaito's Unity-9 in the secondary slot (a new game has no weapon until the first job, decision
 * of 5.12), a rifle in the primary slot and a baton in the melee one; a DMR and a sword in the bag.
 */
const arm = (page: Page) =>
  page.evaluate(() => {
    const s = window.__seki!;
    const { inventory: inv, equipment, ammo } = s.session.saves.snapshot().domain;
    const weapon = (uid: string, def: string, loaded: number) => ({ uid, def, rarity: "common", level: 1, loaded, mods: {} });
    const items = [...inv.items, weapon("i89", "unity9", 12), weapon("i90", "tessen_ar5", 30), weapon("i91", "baton", 0), weapon("i92", "shirasaya", 0), weapon("i93", "kagero_dmr", 6)];
    s.jump({
      inventory: { ...inv, items: items as unknown as typeof inv.items, nextUid: 94 },
      equipment: { ...equipment, secondary: "i89", primary: "i90", melee: "i91" },
      ammo: { ...ammo, "9mm": 48 },
    });
  });

/** Another weapon of the bag in a slot, as the inventory does it (the DMR as the primary, the sword as the melee one). */
const equip = async (page: Page, slot: "primary" | "melee", uid: string): Promise<void> => {
  await page.evaluate(([k, id]) => window.__seki!.session.sim.enqueue({ type: "equip-item", uid: id, slot: k }), [slot, uid] as const);
  await step(page, 1);
};

/**
 * What a leak of model instances would leave in the scene, and the page's JS heap after a
 * collection (`performance.memory` is coarse without a flag, so the DevTools protocol's).
 */
const census = async (page: Page) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("HeapProfiler.collectGarbage");
  const { usedSize } = (await cdp.send("Runtime.getHeapUsage")) as { usedSize: number };
  await cdp.detach();
  const p = await page.evaluate(() => window.__seki!.perf());
  return { meshes: p.totalMeshes, materials: p.materials, textures: p.textures, skeletons: p.skeletons, nodes: p.nodes, heapMB: Math.round(usedSize / 2 ** 20) };
};

/** Every weapon of the slots in hand once, from the hip: the primary, the pistol, the melee one. */
const cycle = async (page: Page): Promise<void> => {
  for (const slot of [1, 2, 3]) await step(page, 20, { weaponSlot: slot });
};

/** The rifle and the sword, then the DMR and the baton, in their slots and in hand. */
const swap = async (page: Page): Promise<void> => {
  await equip(page, "primary", "i90");
  await equip(page, "melee", "i92");
  await cycle(page);
  await equip(page, "primary", "i93");
  await equip(page, "melee", "i91");
  await cycle(page);
};

/**
 * The pistol from the hip and aimed, the rifle from the hip and aimed, the DMR aimed (its zoom
 * 0.38), the baton and the sword; then the weapons changed over and over, which leaves nothing behind.
 */
const poses = async (page: Page, prefix: string): Promise<void> => {
  await arm(page);
  await step(page, 5);
  await step(page, 30, { weaponSlot: 2 });
  const pistolHip = await shoot(page, `${prefix}-pistol-hip`, 0);
  await aimIn(page);
  // The shot drawn aimed in is not the one from the hip.
  expect(await shoot(page, `${prefix}-pistol-aim`, 1) === pistolHip, `${prefix}: pistol aimed = from the hip`).toBe(false);
  // The rifle comes up in 0.7 s.
  await step(page, 50, { weaponSlot: 1 });
  const rifleHip = await shoot(page, `${prefix}-rifle-hip`, 0);
  await aimIn(page);
  expect(await shoot(page, `${prefix}-rifle-aim`, 1) === rifleHip, `${prefix}: rifle aimed = from the hip`).toBe(false);
  // The DMR comes up slower (0.85 s) and zooms the view to 0.38.
  await equip(page, "primary", "i93");
  await aimIn(page);
  await shoot(page, `${prefix}-dmr-aim`, 1);
  await step(page, 30, { weaponSlot: 3 });
  await shoot(page, `${prefix}-baton`);
  await equip(page, "melee", "i92");
  await step(page, 30, { weaponSlot: 3 });
  await shoot(page, `${prefix}-blade`);
  // Bare fists (ADR-0125 etap 3): the melee slot emptied, up in the fight after a jab, then in the guard.
  await page.evaluate(() => {
    const s = window.__seki!;
    s.jump({ equipment: { ...s.session.saves.snapshot().domain.equipment, melee: null } });
  });
  await step(page, 30, { weaponSlot: 3 });
  await step(page, 1, { fire: true });
  await step(page, 40);
  await shoot(page, `${prefix}-fists`);
  await step(page, 30, { aim: true });
  await shoot(page, `${prefix}-fists-guard`);
  // Every weapon has been in hand once: its model is in.
  await swap(page);
  const first = await census(page);
  for (let i = 0; i < 3; i++) await swap(page);
  const after = await census(page);
  const dir = process.env.SHOTS ?? test.info().outputPath();
  writeFileSync(join(dir, `${prefix}-census.json`), `${JSON.stringify({ first, after }, null, 2)}\n`);
  // Changing weapons makes nothing new: the arms, the weapon models and their materials are there
  // once (13.11 the run grew to some 6 GB: the scene and the heap stay; the rest is the browser's).
  expect({ ...after, heapMB: 0 }).toEqual({ ...first, heapMB: 0 });
  expect(after.heapMB - first.heapMB).toBeLessThan(30);
};

test("desktop: Seki's own hands hold the weapon in FPP", async ({ page }) => {
  test.setTimeout(TIMEOUT);
  const errors = await play(page, "/?seed=7&audio=off", "click");
  await poses(page, "desktop");
  expect(errors).toEqual([]);
});

test.describe("phone", () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

  test("phone: Seki's own hands hold the weapon in FPP", async ({ page }) => {
    test.setTimeout(TIMEOUT);
    const errors = await play(page, "/?seed=7&audio=off&touch", "tap");
    await poses(page, "phone");
    expect(errors).toEqual([]);
  });
});
