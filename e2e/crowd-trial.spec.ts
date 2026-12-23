import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "@playwright/test";
import { freeze, sampleNow, startNewGame, step, teleport, waitForPlay } from "./helpers";

/**
 * Counts and shots of the crowd trial (T0, `?tlum=`): draw calls, meshes, triangles of every pass and a picture, for the
 * scenes of `CROWD_SCENES` (a .json file) into the directory `CROWD_OUT`. Skipped without them, so the full suite in CI
 * passes over it. Scenes with one query and viewport share a game. Frame times mean nothing under SwiftShader and are
 * not kept.
 */
interface Scene {
  readonly name: string;
  readonly query: string;
  readonly viewport?: readonly [number, number];
  /** Where the player is put, and the steps walked on from there; without it the trial's own place. */
  readonly at?: { readonly x: number; readonly z: number; readonly yaw: number; readonly walk?: number };
  /** Hour of the day the game waits for. */
  readonly hour?: number;
  /** A fixed camera: from, at. */
  readonly view?: readonly [readonly [number, number, number], readonly [number, number, number]];
  /** The camera on one of the trial's people, so many metres off (`side` radians round it), its pose held. */
  readonly person?: { readonly index: number; readonly distance: number; readonly side: number; readonly height?: number };
  /** The control picture: the ink's geometry buffer keeps the pose of half a second ago (`MatrixSkeleton.stopPose`). */
  readonly stopInk?: boolean;
}

/** What the page's trial hands to the pictures (`crowd-trial.ts` of the app). */
interface Trial {
  still: boolean;
  update(dt: number): void;
  readonly people: readonly { readonly x: number; readonly y: number; readonly z: number; readonly level: number }[];
  readonly skeletons: readonly { stopPose(pass: { enter: (run: () => void) => void; leave: (run: () => void) => void } | null): void }[];
  readonly deps: { readonly scene: { readonly geometryBufferRenderer: { getGBuffer(): Record<"onBeforeRenderObservable" | "onAfterRenderObservable", { add(run: () => void): void }> } } };
}

const out = process.env.CROWD_OUT;
const scenes = process.env.CROWD_SCENES ? (JSON.parse(readFileSync(process.env.CROWD_SCENES, "utf8")) as Scene[]) : [];

test("the crowd trial's counts and shots", async ({ browser }, info) => {
  test.skip(!out || scenes.length === 0, "CROWD_OUT and CROWD_SCENES not set");
  test.setTimeout(120_000 + scenes.length * 90_000);
  mkdirSync(out!, { recursive: true });
  let page: Awaited<ReturnType<typeof browser.newPage>> | null = null;
  let open = "";
  for (const s of scenes) {
    const [width, height] = s.viewport ?? [1280, 720];
    const key = `${s.query}@${width}x${height}`;
    if (!page || key !== open) {
      await page?.close();
      page = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: { width, height } });
      page.on("pageerror", (e) => console.log(`${s.name}: ${e.message}`));
      await page.goto(s.query);
      if (s.query.includes("tlum=")) {
        // The trial starts its own game and puts the player on its spot at 20:00.
        await waitForPlay(page);
        await page.waitForFunction(() => "__crowdTrial" in window, null, { timeout: 90_000 });
        await freeze(page);
      } else {
        await startNewGame(page);
        await waitForPlay(page);
        await freeze(page);
        await step(page, 1, { toggleCamera: true });
      }
      open = key;
    }
    if (s.hour !== undefined) {
      await page.evaluate((hour) => {
        const [h, m] = window.__seki!.state().clock.split(":").map(Number);
        const left = (hour * 60 - (h! * 60 + m!) + 1440) % 1440;
        if (left > 0) window.__seki!.wait(left);
      }, s.hour);
      await step(page, 1);
    }
    if (s.at) {
      await teleport(page, s.at.x, s.at.z, s.at.yaw);
      await step(page, s.at.walk ?? 5, s.at.walk ? { moveZ: 1 } : {});
    }
    const near = await page.evaluate(({ person, stopInk }) => {
      const trial = (window as unknown as { __crowdTrial?: Trial | null }).__crowdTrial;
      if (!trial) return null;
      trial.still = true;
      const buffer = trial.deps.scene.geometryBufferRenderer?.getGBuffer();
      for (const k of trial.skeletons) k.stopPose(stopInk ? { enter: (run) => buffer.onBeforeRenderObservable.add(run), leave: (run) => buffer.onAfterRenderObservable.add(run) } : null);
      if (stopInk) {
        trial.still = false;
        trial.update(0.35);
        trial.still = true;
      }
      const at = person && trial.people[person.index];
      if (!at) return null;
      const h = person.height ?? 1.1;
      const from = [at.x + Math.sin(person.side) * person.distance, at.y + h, at.z + Math.cos(person.side) * person.distance] as const;
      return [from, [at.x, at.y + h * 0.85, at.z]] as const;
    }, { person: s.person, stopInk: s.stopInk });
    await page.evaluate((v) => (v ? window.__seki!.view({ x: v[0][0], y: v[0][1], z: v[0][2] }, { x: v[1][0], y: v[1][1], z: v[1][2] }) : window.__seki!.view(null)), s.view ?? near);
    const sample = await sampleNow(page);
    const shot = await page.evaluate(() => {
      const g = window.__seki!;
      const eye = g.camera!();
      const crowd = [...g.session.sim.world].filter((e) => e.view?.kind === "crowd").map((e) => Math.round(Math.hypot(e.position.x - eye.x, e.position.z - eye.z)));
      return { png: g.capture!(), camera: eye, clock: g.state().clock, player: g.state().player, residents: crowd.sort((a, b) => a - b), people: (window as unknown as { __crowdTrial?: Trial | null }).__crowdTrial?.people.map((p) => p.level).join("") ?? null, panel: document.querySelector<HTMLElement>('[data-testid="crowd-trial"]')?.dataset.line ?? null };
    });
    const { png, ...rest } = shot;
    const { drawCalls, activeMeshes, activeTriangles, textures, skeletons, byName } = sample;
    writeFileSync(join(out!, `${s.name}.png`), Buffer.from(png.slice(png.indexOf(",") + 1), "base64"));
    writeFileSync(join(out!, `${s.name}.json`), `${JSON.stringify({ ...s, drawCalls, activeMeshes, activeTriangles, textures, skeletons, byName, ...rest }, null, 2)}\n`);
    console.log(`${s.name}: ${drawCalls} wywołań, ${activeMeshes} siatek, ${activeTriangles} trójkątów, mieszkańców ${rest.residents.length}`);
  }
  await page?.close();
});
