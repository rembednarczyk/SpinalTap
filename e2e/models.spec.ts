import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Page, expect, test } from "@playwright/test";
import { freeze, gameState, sampleNow, startNewGame, step, newGame, waitForGame, waitForPlay } from "./helpers";

/** The whole cast dressed (ADR-0046): its budget sits with the scenes' in `tools/perf-budgets.json`. */
const budgets = (JSON.parse(readFileSync("tools/perf-budgets.json", "utf8")) as { scenes: Record<string, { drawCalls: number; activeMeshes: number }> }).scenes;
const budget = budgets["models"]!;

test("placeholder VRoid cast dresses the characters", async ({ page }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?seed=11");
  await waitForGame(page);
  await newGame(page, "click", 60_000);
  await waitForPlay(page);
  await freeze(page);
  await step(page, 1, { toggleCamera: true });
  // Measured once every character in the scene is dressed, not after the first (ADR-0046).
  await page.waitForFunction(() => window.__seki!.dressed() > 0 && window.__seki!.modelsLoading() === 0, null, { timeout: 90_000 });
  await step(page, 10, { moveZ: 1 });
  await page.waitForFunction(() => window.__seki!.modelsLoading() === 0, null, { timeout: 30_000 });
  await step(page, 1);
  // A frame drawn after the steps (G-495): the last one drawn before them may be the start's,
  // with no active meshes, and read at once it passed any draw-call budget.
  const perf = await sampleNow(page);
  const dressed = await page.evaluate(() => window.__seki!.dressed());
  test.info().annotations.push({ type: "models", description: `${dressed} dressed, ${perf.drawCalls} draw calls, ${perf.activeMeshes} active meshes` });
  // A new game wakes in the clinic in Lublin (ADR-0045) with Kaito, Mori, the Neon Koi cast and
  // the passers-by of the deptak in range, every one of them dressed.
  expect(perf.activeMeshes).toBeGreaterThan(0);
  expect(perf.drawCalls).toBeLessThanOrEqual(budget.drawCalls);
  expect(perf.activeMeshes).toBeLessThanOrEqual(budget.activeMeshes);
  expect(errors).toEqual([]);
});

/**
 * ADR-0079 E3b, stage 2 (docs/plany/odchudzanie-miasta.md): the Rynek with its people in their models, on the user's phone
 * and address (`?koszt=` measures the same place): 20:00, rain, seen from behind. A new game starts in the clinic, so the
 * test puts her there itself. The loop is frozen before the game starts and the figures run on the simulation's clock:
 * every step is the test's, and two runs draw the same figures and shadows.
 */
const RYNEK = { x: 531, z: -53, yaw: Math.PI / 2 };
/** The user's phone on its side with the address bar on the screen, as `city-cost.spec.ts`. */
const PHONE = { width: 806, height: 271 };
/** Where the game's light comes from, flat (`NIGHT_RIG.sunDir`), and the light's `right` axis, which is flat. */
const TO_LIGHT = { x: -0.35 / Math.hypot(0.35, 0.45), z: -0.45 / Math.hypot(0.35, 0.45) };
const RIGHT = { x: -TO_LIGHT.z, z: TO_LIGHT.x };
/**
 * How far (m, on the ground) from the player to the light someone stands whose feet are 0.4 m out of the shadow's square with
 * a far view: 28 m along the light's `up` axis, which lies 0.8 / 0.98 along the ground. The upper body is in the square.
 */
const OVER_EDGE = (28.4 * Math.hypot(0.35, 0.8, 0.45)) / 0.8;

/** The part of each frame with the figure (px): the rest is rain and far off signs. */
const CROP = { x: 253, y: 0, w: 300, h: 271 };
/**
 * Two runs differ by the streaks of the rain, under 0.02% of the crop at this threshold. At the usual 0.2 a night shadow
 * gone from the ground would pass (0.05% of the pixels); at 0.1 it changes 1.4%.
 */
const SHADOWS = { maxDiffPixelRatio: 0.005, threshold: 0.1 };

/** Where the measurements before and after a change keep the whole frames and counts; the suite in CI runs without it. */
const out = process.env.RYNEK_OUT;

/** The signs' flicker, the skyline's lights and the water stand at one moment: their shaders' `time` runs on the frames' clock. */
const holdSigns = (page: Page) =>
  page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const clocks = new WeakSet<WebGLUniformLocation>();
    const { getUniformLocation, uniform1f } = gl;
    gl.getUniformLocation = function (program, name) {
      const at = getUniformLocation.call(this, program, name);
      if (at && name === "time") clocks.add(at);
      return at;
    };
    gl.uniform1f = function (at, x) {
      uniform1f.call(this, at, at && clocks.has(at) ? 10 : x);
    };
  });

/** Counts the draws of each frame by the target they go to, from the browser's own calls: the shadow's maps, the buffer for the ink. */
const countDraws = (page: Page) =>
  page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const counts = new Map<string, number>();
    const targets = new WeakMap<WebGLFramebuffer, { buffers: number }>();
    let bound: WebGLFramebuffer | null = null;
    const { bindFramebuffer, drawBuffers } = gl;
    gl.bindFramebuffer = function (target, fbo) {
      if (target !== this.READ_FRAMEBUFFER) bound = fbo;
      return bindFramebuffer.call(this, target, fbo);
    };
    gl.drawBuffers = function (list) {
      if (bound) targets.set(bound, { buffers: [...list].filter((b) => b !== this.NONE).length });
      return drawBuffers.call(this, list);
    };
    for (const name of ["drawElements", "drawElementsInstanced", "drawArrays", "drawArraysInstanced"] as const) {
      const draw = gl[name] as (...args: unknown[]) => void;
      (gl as unknown as Record<string, unknown>)[name] = function (this: WebGL2RenderingContext, ...args: unknown[]) {
        const [, , w, h] = this.getParameter(this.VIEWPORT) as Int32Array;
        const key = `${bound ? (targets.get(bound)?.buffers ?? 1) : 0} ${w}x${h}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
        return draw.apply(this, args);
      };
    }
    Object.assign(window, { __draws: counts });
  });

/** The draws of the next whole frame by target ("buffers width x height"); empty without `countDraws`. */
const drawsNow = (page: Page) =>
  page.evaluate(async () => {
    const s = window.__seki!;
    const counts = (window as unknown as { __draws?: Map<string, number> }).__draws;
    const next = async () => {
      for (const n = s.frames!(); s.frames!() === n; ) await new Promise<void>((r) => requestAnimationFrame(() => r()));
    };
    await next();
    counts?.clear();
    await next();
    return Object.fromEntries(counts ?? []);
  });

test("the Rynek with its people in their models stays within the perf budget, their shadows as approved", async ({ page }) => {
  // 110-130 s here at a load of 4 to 7: the start with the models some 60 s, a frame 1 to 2 s.
  test.setTimeout(300_000);
  await page.setViewportSize(PHONE);
  await holdSigns(page);
  if (out) await countDraws(page);
  const laps: Record<string, number> = {};
  const from = Date.now();
  const lap = (name: string) => (laps[name] = Math.round((Date.now() - from) / 1000));
  await page.goto("/?seed=3&quality=high&crowd=off&weather=rain&audio=off");
  await page.waitForFunction(() => window.__seki !== undefined, null, { timeout: 60_000 });
  await freeze(page);
  await startNewGame(page);
  await waitForPlay(page);
  lap("gra");
  await page.evaluate(async (at) => {
    const s = window.__seki!;
    s.setPaused(true);
    s.simClock!(true);
    // The world built anew: the figures of the start breathed on the browser's clock till here.
    s.jump({});
    const [h, m] = s.state().clock.split(":").map(Number) as [number, number];
    s.wait((20 * 60 - (h * 60 + m) + 1440) % 1440);
    await s.tilesAt(at.x, at.z);
    s.teleport(at.x, at.z, at.yaw);
    s.step(1, { toggleCamera: true });
    s.step(30);
  }, RYNEK);
  await page.waitForFunction(() => window.__seki!.modelsLoading() === 0, null, { timeout: 90_000 });
  lap("modele");
  const perf = await sampleNow(page);
  const { tick, clock } = await gameState(page);
  const people = await page.evaluate(() => window.__seki!.dressed());
  const draws = await drawsNow(page);
  test.info().annotations.push({ type: "rynek-modele", description: `${people} dressed at ${clock} (tick ${tick}), ${perf.drawCalls} draw calls, ${perf.activeMeshes} active meshes, by target ${JSON.stringify(draws)}` });
  if (out) mkdirSync(out, { recursive: true });
  if (out) writeFileSync(join(out, "rynek-modele.json"), `${JSON.stringify({ people, tick, clock, drawCalls: perf.drawCalls, activeMeshes: perf.activeMeshes, draws }, null, 2)}\n`);
  expect(people).toBeGreaterThan(0);
  expect(perf.drawCalls).toBeLessThanOrEqual(budgets["rynek-modele"]!.drawCalls);
  expect(perf.activeMeshes).toBeLessThanOrEqual(budgets["rynek-modele"]!.activeMeshes);

  /** A frame with whoever the last steps brought in dressed and the city built, and the one after it. */
  const settle = () =>
    page.evaluate(async () => {
      const s = window.__seki!;
      const next = async (n: number) => {
        while (s.frames!() < n) await new Promise<void>((r) => requestAnimationFrame(() => r()));
      };
      for (await next(s.frames!() + 1); !(s.citySettled() && s.modelsLoading() === 0); ) await next(s.frames!() + 1);
      await next(s.frames!() + 1);
    });
  const shot = async (name: string) => {
    const png = await page.evaluate(async (box) => {
      const whole = window.__seki!.capture!();
      const img = new Image();
      img.src = whole;
      await img.decode();
      const c = new OffscreenCanvas(box.w, box.h);
      c.getContext("2d")!.drawImage(img, box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
      const crop = new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer());
      return { whole: whole.slice(whole.indexOf(",") + 1), crop: btoa(Array.from(crop, (b) => String.fromCharCode(b)).join("")) };
    }, CROP);
    lap(name);
    if (out) writeFileSync(join(out, `${name}.png`), Buffer.from(png.whole, "base64"));
    expect.soft(Buffer.from(png.crop, "base64")).toMatchSnapshot(`${name}.png`, SHADOWS);
  };

  // Her face from close by, turned to the light: her hair's and nose's shadows on it, the square at its smallest.
  await page.evaluate(([at, light]) => {
    const s = window.__seki!;
    s.teleport(at.x, at.z, Math.atan2(light.x, light.z));
    s.step(2);
    const p = s.state().player!;
    s.view({ x: p.x + light.x * 0.5, y: p.y + 1.95, z: p.z + light.z * 0.5 }, { x: p.x, y: p.y + 1.45, z: p.z });
  }, [RYNEK, TO_LIGHT] as const);
  await settle();
  await shot("rynek-twarz");

  // Someone in a model just out of the square, the head and shoulders casting into it.
  const moved = await page.evaluate(([at, right, light, far]) => {
    const s = window.__seki!;
    const sim = s.session.sim;
    const her = sim.player()!;
    const dist = (e: { position: { x: number; z: number } }) => Math.hypot(e.position.x - at.x, e.position.z - at.z);
    const who = [...sim.world].filter((e) => e.view?.kind === "npc" && e.id !== her.id).sort((a, b) => dist(a) - dist(b));
    const e = who[0];
    if (!e) return null;
    // On the spot itself; the player, and the square with her, off it.
    const y = sim.streamer.ground.heightAt(at.x, at.z);
    Object.assign(e, { position: { x: at.x, y, z: at.z }, prevPosition: { x: at.x, y, z: at.z }, yaw: 0, prevYaw: 0 });
    s.teleport(at.x - light.x * far, at.z - light.z * far, 0);
    s.step(0);
    // Across the light: the shadow lies on the ground beside her, its legs cut off by the square's side.
    s.view({ x: at.x + right.x * 3, y: y + 2.6, z: at.z + right.z * 3 }, { x: at.x - light.x * 0.8, y: y + 0.5, z: at.z - light.z * 0.8 });
    return { id: e.id, near: who.length };
  }, [RYNEK, RIGHT, TO_LIGHT, OVER_EDGE] as const);
  expect(moved).not.toBeNull();
  await settle();
  await shot("rynek-brzeg-cienia");

  // Walking: the first frame after the steps, before her hair settles. The square moved, so every caster is in one map.
  // The canvas read first leaves the graphics card nothing to do, so the very next frame is drawn, not only posed.
  const march = async () => {
    await page.evaluate((at) => {
      const s = window.__seki!;
      s.view(null);
      s.teleport(at.x, at.z, at.yaw);
      s.step(1);
    }, RYNEK);
    await settle();
    return page.evaluate(async () => {
      const s = window.__seki!;
      const next = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
      for (const n = s.frames!(); s.frames!() === n; ) await next();
      s.capture!();
      const n = s.frames!();
      s.step(40, { moveZ: 1 });
      await next();
      return { drawn: s.frames!() - n, kept: s.citySettled() };
    });
  };
  await expect.poll(march, { timeout: 60_000 }).toEqual({ drawn: 1, kept: false });
  await shot("rynek-marsz");
  if (out) writeFileSync(join(out, "czasy.json"), JSON.stringify(laps));
});
