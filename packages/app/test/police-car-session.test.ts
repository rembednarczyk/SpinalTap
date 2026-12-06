import { beforeAll, describe, expect, it } from "vitest";
import { type AudioPort, type DomainState, EMPTY_INPUT, type InputFrame, NO_HEAT, POLICE_LOCATOR_SECONDS, reportCrime } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { POLICE_CAR_PLACE, POLICE_CAR_TAKEN_FLAG, TAKE_POLICE_PROMPT, ground } from "@seki/sim";
import { GameSession } from "../src/game-session";
import { engineOf } from "../src/presenters/car-audio";
import { FakeRender, teleport } from "./story-helpers";

/**
 * Tessen's patrol car taken and driven (ADR-0116 stage 3), headless (ADR-0046): beside the empty
 * patrol car on McDonald's car park off Turystyczna the prompt offers it; the key costs her 5 with Tessen at once, she gets
 * in by the clips of a car, and its locator keeps Tessen hunting her in contact with it for 30 s,
 * then the search starts. She drives it off: the dashboard shows its speed and "H" for its gear. A
 * save made on the way loads the same game: the same steps after it drive it the same, to the bit.
 */

const audio: AudioPort = { play() {}, stopAll() {} };
const press = (over: Partial<InputFrame>): InputFrame => ({ ...EMPTY_INPUT, ...over });
/**
 * One step of the game, drawn (the HUD and the prompts come from the frame) unless `drawn` is false:
 * the long drives draw every tenth step, half of their time went to the frames (ADR-0046, CI 6.12).
 */
const step = (session: GameSession, input: InputFrame = EMPTY_INPUT, drawn = true) => {
  session.step(input);
  if (drawn) session.render(1);
};
/** Draws every tenth step of a long drive. */
const DRAW_EVERY = 10;
const start = () => {
  const ui = createUiStore();
  const session = new GameSession({ render: new FakeRender(), audio, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 3, now: () => new Date(2026, 11, 6), traffic: "off" });
  session.newGame();
  return { session, ui };
};
/** Beside its driver's door (its left), on the car park. */
const besideIt = (session: GameSession) => {
  const { x, z, yaw } = POLICE_CAR_PLACE;
  const at = { x: x - Math.cos(yaw) * 2.2, z: z + Math.sin(yaw) * 2.2 };
  teleport(session, at.x, at.z, yaw - Math.PI / 2, 0, ground(at.x, at.z).y);
};
type Holder = { holder: { domain: DomainState } };
const patchDomain = (session: GameSession, patch: (d: DomainState) => DomainState): void => {
  const holder = (session.sim as unknown as Holder).holder;
  holder.domain = patch(holder.domain);
};
const carOf = (session: GameSession) => [...session.sim.world].find((e) => e.id === session.sim.session.driving)!;
/**
 * A point of Turystyczna's westbound lane's line, 42 m west-north-west of the bay (`police-car.test.ts`
 * holds it on the line), and the street west of it, the way to the W-3's bridge.
 */
const TURYSTYCZNA = { x: 2640, z: 349.2 };
const WEST = [TURYSTYCZNA, { x: 2607, z: 332 }, { x: 2588, z: 333 }, { x: 2563, z: 345 }, { x: 2544, z: 358 }, { x: 2524, z: 353 }, { x: 2510, z: 334 }, { x: 2487, z: 296 }];
/** Steps it backs out of its bay (its nose to McDonald's), its nose swung right to the west, before it drives for the street. */
const BACK = 180;
const OUT = press({ moveZ: -1, moveX: 1 });
/**
 * The stick for `to`: a positive steer (the stick left) turns it left, its heading falls; braked into
 * a sharp turn over 6 m/s (it slides wide on repulsors), slower while it turns.
 */
const toward = (session: GameSession, to: { x: number; z: number }): InputFrame => {
  const car = carOf(session);
  let d = Math.atan2(to.x - car.position.x, to.z - car.position.z) - car.yaw;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  const speed = Math.hypot(car.car!.vel.x, car.car!.vel.z);
  const moveZ = Math.abs(d) > 0.6 && speed > 6 ? -0.6 : Math.abs(d) > 0.5 ? 0.35 : Math.abs(d) > 0.2 ? 0.7 : 1;
  return press({ moveZ, moveX: Math.max(-1, Math.min(1, 2 * d)) });
};
/** The drive after the take, step `i` of it: out of the bay backwards, then for the street (by the car's state alone). */
const drive = (session: GameSession, i: number): InputFrame => (i < BACK ? OUT : toward(session, TURYSTYCZNA));
/** Out of the bay, onto Turystyczna and west along it, a waypoint after another. */
const westward = (): ((session: GameSession, i: number) => InputFrame) => {
  let next = 0;
  return (session, i) => {
    if (i < BACK) return OUT;
    const car = carOf(session);
    while (next < WEST.length - 1 && Math.hypot(WEST[next]!.x - car.position.x, WEST[next]!.z - car.position.z) < 8) next++;
    return toward(session, WEST[next]!);
  };
};

describe("Tessen's patrol car taken and driven (ADR-0116 stage 3)", () => {
  // The city's first build (the first new game of a file, ca. 2 s here, up to 4x that on a busy CI shard) is the
  // file's fixture, not the drive's: built once before the tests, each test then starts its own game on it.
  beforeAll(() => {
    start();
  }, 60_000);

  it("offers it, takes it at -5 with Tessen, keeps Tessen in contact by its locator for 30 s, drives with an H on the dash", () => {
    const { session, ui } = start();
    besideIt(session);
    for (let i = 0; i < 120 && session.sim.session.focusPrompt !== TAKE_POLICE_PROMPT; i++) step(session);
    expect(session.sim.session.focusPrompt).toBe(TAKE_POLICE_PROMPT);
    expect(ui.getState().prompt ?? "").toContain("Take the patrol car");
    const tessen = session.sim.domain.reputation.tessen;
    step(session, press({ interact: true }));
    expect(session.sim.domain.reputation.tessen).toBe(tessen - 5);
    expect(session.sim.domain.flags).toContain(POLICE_CAR_TAKEN_FLAG);
    expect(session.sim.session.carAct?.kind).toBe("enter");
    // Someone phoned the theft in: Tessen hunts her (heat 1), nobody of it in sight.
    patchDomain(session, (d) => ({ ...d, heat: reportCrime(NO_HEAT, "theft", "tessen", carOf(session).position) }));
    // Its locator: Tessen knows where the car is while it runs (steps since the take), and it follows the car.
    const RUNS = 60 * POLICE_LOCATOR_SECONDS;
    let since = 1;
    let driven = 0;
    const go = westward();
    // The dashboard's speed on the way: the most it showed (it slows into the street's bends).
    let fastest = 0;
    for (; since < RUNS - 2; since++) {
      const drawn = since % DRAW_EVERY === 0;
      if (session.sim.session.carAct) step(session, EMPTY_INPUT, drawn);
      else step(session, go(session, driven++), drawn);
      expect(session.sim.domain.heat.searching).toBe(false);
      fastest = Math.max(fastest, ui.getState().vehicle?.kmh ?? 0);
    }
    expect(driven).toBeGreaterThan(RUNS - 300);
    session.render(1);
    const car = carOf(session);
    expect(Math.hypot(session.sim.domain.heat.lastKnown!.x - car.position.x, session.sim.domain.heat.lastKnown!.z - car.position.z)).toBeLessThan(1);
    expect(Math.hypot(car.position.x - POLICE_CAR_PLACE.x, car.position.z - POLICE_CAR_PLACE.z)).toBeGreaterThan(40);
    expect(ui.getState().vehicle?.gear).toBe("H");
    expect(fastest).toBeGreaterThan(40);
    expect(Math.abs((ui.getState().vehicle?.kmh ?? 0) - Math.hypot(car.car!.vel.x, car.car!.vel.z) * 3.6)).toBeLessThan(3);
    // No engine to hear: its drive is its repulsors' hum.
    expect(engineOf(session.sim)).toBeNull();
    // Past its 30 s the locator is off: nobody of Tessen sees her, the search begins.
    for (; since < RUNS + 30 && !session.sim.domain.heat.searching; since++) step(session, go(session, driven++), false);
    expect(session.sim.domain.heat.searching).toBe(true);
    expect(since).toBeGreaterThanOrEqual(RUNS - 2);
  }, 20_000);

  it("backs out of its bay on the car park and drives off onto Turystyczna without sticking", () => {
    const { session } = start();
    besideIt(session);
    for (let i = 0; i < 120 && session.sim.session.focusPrompt !== TAKE_POLICE_PROMPT; i++) step(session);
    step(session, press({ interact: true }));
    for (let i = 0; i < 600 && session.sim.session.carAct; i++) step(session);
    expect(session.sim.session.carAct).toBeNull();
    const car = carOf(session);
    // Back out of the bay (its nose to McDonald's), then for Turystyczna's carriageway: the car park has
    // no aisles in the game (in OSM its way out runs through Leclerc's), so over its kerb and the verge.
    let steps = 0;
    for (; steps < BACK; steps++) step(session, drive(session, steps));
    const from = { ...car.position };
    // Every second of the way it gets on by a metre at least: it backs out and turns, no kerb, verge or wall holds it.
    let least = Infinity;
    let mark = { ...car.position };
    for (; steps < 1500 && Math.hypot(car.position.x - TURYSTYCZNA.x, car.position.z - TURYSTYCZNA.z) > 3; steps++) {
      step(session, drive(session, steps));
      if ((steps - BACK) % 60 === 59) {
        least = Math.min(least, Math.hypot(car.position.x - mark.x, car.position.z - mark.z));
        mark = { ...car.position };
      }
    }
    expect(Math.hypot(from.x - POLICE_CAR_PLACE.x, from.z - POLICE_CAR_PLACE.z)).toBeGreaterThan(8);
    expect(Math.hypot(car.position.x - TURYSTYCZNA.x, car.position.z - TURYSTYCZNA.z)).toBeLessThanOrEqual(3);
    expect(least).toBeGreaterThan(1);
    expect(steps).toBeLessThan(1500);
  }, 20_000);

  it("saved on the way, loads the same drive: the same steps after it leave the car where they left it", async () => {
    const { session } = start();
    besideIt(session);
    for (let i = 0; i < 120 && session.sim.session.focusPrompt !== TAKE_POLICE_PROMPT; i++) step(session);
    step(session, press({ interact: true }));
    for (let i = 0; i < 600 && session.sim.session.carAct; i++) step(session);
    for (let i = 0; i < 90; i++) step(session, drive(session, i));
    expect(await session.saves.saveAsync("road")).toBe(true);
    const run = () => {
      for (let i = 90; i < 270; i++) step(session, drive(session, i));
      return JSON.stringify(session.sim.snapshot(null, "t", "").cars);
    };
    const first = run();
    expect(await session.saves.loadAsync("road")).toBe(true);
    const cars = session.sim.snapshot(null, "t", "").cars!;
    expect(cars.map((c) => [c.model, c.driving, c.repulsors?.length, c.locator !== undefined])).toEqual([["tessen-hover", true, 4, true]]);
    expect(run()).toBe(first);
    // The place stays empty: no patrol car stands there again (the patrols driving their beats are the traffic's, G-1147).
    expect([...session.sim.world].filter((e) => e.view?.kind === "vehicle" && e.view.model === "tessen-hover" && !e.vehicle?.patrol)).toHaveLength(1);
  }, 20_000);
});
