import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import type { AudioListenerPose, EntityId, InputFrame, Transform } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { gameLoop, hearWorld, moveWorld } from "../src/game-frame";
import { GameSession } from "../src/game-session";
import { PANEL_TRAITS, type PanelId } from "../src/panels";
import type { SessionTiles } from "../src/session-deps";
import { openPanel } from "./open-panel";
import { CITY_BUILD_MS, FakeRender, buildCity, frame, teleport } from "./story-helpers";

/*
 * G-1941: while the simulation stands, whatever stands it, the picture and what is heard of the world stand with it. The
 * page's loop (`main.tsx`) as it calls the session, the renderer and the audio, on a screen of 144 Hz, where a frame
 * falls at another place between two steps each time: she sprints along the street among passers-by and cars.
 */

const HZ = 144;
const SPRINT = frame({ moveZ: 1, sprint: true });

/** The renderer as the page's loop uses it: where each view is drawn, whom the camera follows and the clocks of its frames. */
class Picture extends FakeRender {
  her: EntityId | null = null;
  clocks: { dt: number; figures: number; world: number }[] = [];
  readonly ckStage = { set: () => {} };
  /** The game's clock as the carp over Neon Koi is told it (ADR-0143 P4). */
  carp: number[] = [];
  readonly props = { koi: { setClock: (seconds: number) => void this.carp.push(seconds) } };
  footfalls = { take: () => 0 };
  override attachCamera(id?: EntityId) {
    this.her = id ?? null;
  }
  get cameraTargetTransform(): Transform | null {
    return this.her === null ? null : (this.transforms.get(this.her) ?? null);
  }
  frame(dt: number, figures: number, world: number) {
    this.clocks.push({ dt, figures, world });
  }
  /** Where everything is drawn now. */
  drawn(): Record<string, unknown> {
    return structuredClone(Object.fromEntries([...this.transforms].map(([id, t]) => [id, [t.position, t.yaw, t.pitch]])));
  }
}

/** A sprint under way on the deptak, the page's frames asked for by `run`. */
const sprinting = () => {
  const render = new Picture();
  const tiles = { in: true };
  const stream: SessionTiles = { ready: () => tiles.in, pump: () => {}, stuck: () => [], holds: () => true } as unknown as SessionTiles;
  const session = new GameSession({ render, audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed: () => 77, now: () => new Date(2026, 9, 27), crowd: "high", traffic: "high", tiles: stream });
  session.newGame();
  teleport(session, 160, -52, Math.PI / 2);
  const heard: AudioListenerPose[] = [];
  const held: boolean[] = [];
  const audio = { setListener: (p: AudioListenerPose) => void heard.push(p), hold: (on: boolean) => void held.push(on) };
  let now = 0;
  let input: InputFrame = SPRINT;
  const loop = gameLoop({ now: () => now }, session, {
    update: () => session.step(input),
    render: (alpha) => {
      session.render(alpha);
      moveWorld(render, session, 1 / HZ);
      hearWorld(audio, session, render);
    },
  });
  /** `n` frames, `ms` apart; how far she is drawn from the frame before in each (m). */
  const run = (n: number, ms = 1000 / HZ): number[] => {
    const moves: number[] = [];
    for (let i = 0; i < n; i++) {
      const was = render.cameraTargetTransform?.position;
      now += ms;
      loop.frame();
      const is = render.cameraTargetTransform!.position;
      if (was) moves.push(Math.hypot(is.x - was.x, is.z - was.z));
    }
    return moves;
  };
  run(HZ);
  const feed = (next: InputFrame) => void (input = next);
  return { session, render, tiles, heard, held, run, feed };
};

type Game = ReturnType<typeof sprinting>;

/** Every way the simulation stands in a game under way, and back out of it. */
const STANDS: Record<string, { stand(g: Game): void; go(g: Game): void }> = {
  "the pause": { stand: (g) => g.session.pause(), go: (g) => g.session.resume() },
  "tiles on their way": { stand: (g) => void (g.tiles.in = false), go: (g) => void (g.tiles.in = true) },
  "the panel wait": { stand: (g) => openPanel(g.session, "wait"), go: (g) => g.session.intents.closeWait() },
  "the panel character": { stand: (g) => openPanel(g.session, "character"), go: (g) => g.session.intents.closeCharacterScreen() },
  "the panel endScreen": { stand: (g) => openPanel(g.session, "endScreen"), go: (g) => g.session.intents.closeEndScreen() },
};

beforeAll(buildCity, CITY_BUILD_MS);

describe("the picture while the simulation stands (G-1941)", () => {
  it("has the carp over Neon Koi and its hologram by the game's clock: they go with it and stand in a pause", () => {
    const g = sprinting();
    const { session, render } = g;
    render.carp = [];
    g.run(20);
    expect(render.carp).toHaveLength(20);
    expect(render.carp.at(-1)).toBe(session.sim.clock.seconds);
    expect(render.carp.at(-1)!).toBeGreaterThan(render.carp[0]!);
    session.pause();
    render.carp = [];
    g.run(20);
    expect(new Set(render.carp)).toEqual(new Set([session.sim.clock.seconds]));
  });

  it("is asked in every panel that stands the clock", () => {
    const panels = (Object.keys(PANEL_TRAITS) as PanelId[]).filter((id) => PANEL_TRAITS[id].stopsTime);
    expect(Object.keys(STANDS).slice(2)).toEqual(panels.map((id) => `the panel ${id}`));
  });

  it.each(Object.keys(STANDS))("holds in %s: every view where it was drawn last, the world's clocks at nothing, no step heard", (name) => {
    const g = sprinting();
    const { session, render } = g;
    expect(Math.min(...g.run(10))).toBeGreaterThan(0.02);
    expect(render.transforms.size).toBeGreaterThan(20);
    const tick = session.sim.tick;
    const before = render.drawn();
    STANDS[name]!.stand(g);
    expect(session.running).toBe(false);
    render.clocks = [];
    g.heard.length = g.held.length = 0;
    for (let i = 0; i < 20; i++) {
      g.run(1);
      expect(render.drawn()).toEqual(before);
    }
    expect(session.sim.tick).toBe(tick);
    // The lights and the weather keep their time; nothing else does.
    expect(render.clocks).toEqual(Array(20).fill({ dt: 1 / HZ, figures: 0, world: 0 }));
    expect(g.heard.map((p) => p.speed)).toEqual(Array(20).fill(0));
    expect(g.held).toEqual(Array(20).fill(true));

    // On again after a long frame: from where it stood, at her own pace, with none of the time made up.
    g.run(1, 400);
    STANDS[name]!.go(g);
    expect(session.running).toBe(true);
    const [first, ...rest] = g.run(12);
    expect(first).toBeLessThan(1e-6);
    expect(session.sim.tick - tick).toBeLessThanOrEqual(6);
    expect(Math.max(...rest)).toBeLessThan(0.06);
    expect(render.clocks.at(-1)).toEqual({ dt: 1 / HZ, figures: 1 / HZ, world: 1 / HZ });
    expect(g.held.at(-1)).toBe(false);
  });

  it("does not turn her by the mouse moved in the pause, nor on the way out", () => {
    const g = sprinting();
    g.feed(frame());
    g.run(3);
    const yaw = g.render.cameraTargetTransform!.yaw;
    g.session.pause();
    g.feed(frame({ lookYaw: 0.3 }));
    g.run(20);
    g.feed(frame());
    g.session.resume();
    g.run(20);
    expect(g.render.cameraTargetTransform!.yaw).toBe(yaw);
  });

  it("goes on behind a world that does: the phone", () => {
    const g = sprinting();
    openPanel(g.session, "phone");
    const { tick } = g.session.sim;
    g.run(HZ);
    expect(g.session.still).toBe(false);
    expect(g.session.sim.tick).toBeGreaterThan(tick + 50);
    expect(g.render.clocks.at(-1)!.world).toBe(1 / HZ);
    expect(g.held.at(-1)).toBe(false);
  });

  it("leaves the title's city and her fall in death on the frames' clock, with no footstep heard", () => {
    for (const screen of ["title", "dead"] as const) {
      const g = sprinting();
      if (screen === "title") g.session.quitToTitle();
      else g.session["view"].set("dead");
      expect(g.session.screen).toBe(screen);
      g.run(2);
      expect(g.render.clocks.at(-1), screen).toEqual({ dt: 1 / HZ, figures: 1 / HZ, world: 1 / HZ });
      expect(g.heard.at(-1)!.speed, screen).toBe(0);
      expect(g.held.at(-1), screen).toBe(false);
    }
  });

  it("keeps a snapshot's own clock for the figures", () => {
    const { session, render } = sprinting();
    moveWorld(render, session, 0.02, 0.5);
    expect(render.clocks.at(-1)).toEqual({ dt: 0.02, figures: 0.5, world: 0.02 });
  });
});

describe("the page's loop", () => {
  it("moves and hears the world through the session's one word on it, under the menu too", () => {
    const main = readFileSync(new URL("../src/main.tsx", import.meta.url), "utf8");
    expect(main).toContain("const loop = gameLoop(browserClock, session, {");
    expect(main).toContain("moveWorld(renderer, session, dt,");
    expect(main).not.toMatch(/renderer\.frame\(|setListener\(|new FixedStepLoop/);
    const quiet = main.indexOf("if (!session.running) hearWorld(audio, session, renderer);");
    expect(quiet).toBeGreaterThan(0);
    expect(quiet).toBeLessThan(main.indexOf("if (session.characterScreenOpen) {"));
    expect(main).toContain("if (session.running) hearWorld(audio, session, renderer);");
    expect(main).toMatch(/if \(session\.characterScreenOpen\) \{\s+drawMenu\(stage, preview\);\s+return;/);
  });
});
