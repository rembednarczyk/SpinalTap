import { beforeAll, describe, expect, it } from "vitest";
import { EMPTY_INPUT, type InputFrame } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { METRO_STATIONS, SIM_HZ, clinicPoint, gangerEntity } from "@seki/sim";
import { createUiStore } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { PlainWorld, WorldCalls } from "./fixtures/world-calls";
import { CITY_BUILD_MS, buildCity, frame, teleport } from "./story-helpers";

/*
 * The game hands the renderer its world whole (ADR-0144): at every frame the same calls, in the same order, as the
 * plain drawing of the same simulation (`PlainWorld`), with the light and every argument of `RenderSync.sync`. Each
 * scene has the one thing an argument carries, and checks that it was there to be lost.
 */

const setup = () => {
  const game = new WorldCalls();
  const plain = new PlainWorld();
  const session = new GameSession({
    render: game,
    audio: { play() {}, stopAll() {} },
    persistence: new SavePersistence(new MemorySaveStore()),
    ui: createUiStore(),
    story: STORY_SOURCE,
    seed: () => 77,
    now: () => new Date(2026, 9, 27),
  });
  /** The calls of the frame drawn last, held equal to the plain drawing's. */
  const same = (alpha: number): string[] => {
    const calls = game.take();
    const want = plain.draw(session.sim, alpha);
    // The first difference alone: a start has thousands of calls.
    const at = calls.findIndex((c, i) => c !== want[i]);
    expect({ at, call: calls[at], length: calls.length }).toEqual({ at: -1, call: undefined, length: want.length });
    return calls;
  };
  /**
   * A step and a frame between the last two, `n` times; every call of them. A quarter of the way and three quarters by
   * turns: no fixed alpha gives both, and one counted from the wrong end gives neither, as it would half way.
   */
  const play = (n: number, input: InputFrame = EMPTY_INPUT): string[] => {
    const all: string[] = [];
    for (let i = 0; i < n; i++) {
      session.step(input);
      game.take();
      const alpha = i % 2 === 0 ? 0.25 : 0.75;
      session.render(alpha);
      all.push(...same(alpha));
    }
    return all;
  };
  session.newGame();
  // A start draws its first frame itself, right after the renderer was cleared.
  const start = same(0);
  return { session, play, same, start };
};
const lights = (calls: readonly string[]) => calls.filter((c) => c.includes('"time-of-day"'));

describe("the world as the game hands it to the renderer (ADR-0144)", () => {
  beforeAll(buildCity, CITY_BUILD_MS);

  it("at the start and over 5 s of walking", () => {
    const { session, play, start } = setup();
    expect(start[0]).toBe("clear");
    expect(lights(start)).toHaveLength(1);
    expect(start.some((c) => c.startsWith(`look ${session.sim.player()!.id} `))).toBe(true);
    teleport(session, 400, -97, Math.PI / 2);
    play(1);
    const from = session.sim.player()!.position;
    const walk = play(5 * SIM_HZ, frame({ moveZ: 1 }));
    const to = session.sim.player()!.position;
    expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(10);
    expect(walk.filter((c) => c.startsWith(`move ${session.sim.player()!.id} `))).toHaveLength(5 * SIM_HZ);
  });

  it("through a dawn and the dusk after it, minute by minute", () => {
    const { session, play } = setup();
    const wait = (minutes: number): string[] => {
      session.sim.enqueue({ type: "wait", minutes });
      return play(1);
    };
    const waitTill = (hour: number): void => {
      while (Math.floor((session.sim.clock.seconds % 86_400) / 3600) !== hour) wait(60);
    };
    const minutes = (n: number): string[] => Array.from({ length: n }, () => wait(1)).flat();
    waitTill(4);
    // Every step of the light: 1/64 to 64/64, and 63/64 down to 0.
    expect(lights(minutes(300))).toHaveLength(64);
    waitTill(17);
    expect(lights(minutes(300))).toHaveLength(64);
  });

  // At night the light is 0 and at noon 1, so neither can stand for „nothing sent yet”.
  it.each([["at night", 0], ["at noon", 15 * 60]])("after a load %s, the light anew", async (_when, minutes) => {
    const { session, play, same } = setup();
    if (minutes > 0) session.sim.enqueue({ type: "wait", minutes });
    play(3);
    expect(await session.saves.saveAsync("slot-1")).toBe(true);
    play(3, frame({ moveZ: 1 }));
    expect(await session.saves.loadAsync("slot-1")).toBe(true);
    const load = same(0);
    expect(load[0]).toBe("clear");
    expect(lights(load)).toEqual([expect.stringContaining(`"daylight":${minutes > 0 ? 1 : 0},`)]);
    expect(lights(play(3))).toHaveLength(0);
  });

  it("with the chunks left behind and a crash into a parked car", () => {
    const { session, play } = setup();
    play(2);
    teleport(session, 742, 230);
    expect(play(2).some((c) => /^despawn \d+ unloaded$/.test(c))).toBe(true);
    // The session's count of a car park's place on Plac Zamkowy (`crashIntoParked`).
    session.sim.session.street.parkedDamage.set("733.0,217.0", 0.9);
    expect(play(1).filter((c) => c.includes('"damage":0.9'))).toHaveLength(1);
  });

  it("in a takedown's grab", () => {
    const { session, play } = setup();
    play(2);
    const { world } = session.sim;
    for (const g of [...world.with("ai")]) world.remove(g);
    const street = clinicPoint(-4, 0, 4.4);
    teleport(session, street.x, street.z, 0, 0, street.y);
    play(30, frame({ crouch: true }));
    const p = session.sim.player()!;
    const at = { x: p.position.x, y: p.position.y, z: p.position.z + 1.2 };
    world.add(gangerEntity(9000, { key: "test-guard", position: at, yaw: 0 }, null, 80, p.chunk ?? "", undefined, "tessen_guard"));
    play(1, frame({ crouch: true }));
    const grab = play(1, frame({ crouch: true, interact: true }));
    expect(session.sim.session.takedown).not.toBeNull();
    expect(grab.filter((c) => c.includes('"grab"'))).toHaveLength(2);
  });

  it("on a metro ride, the scenery of the platform she rides to", () => {
    const { session, play } = setup();
    const machine = METRO_STATIONS.find((s) => s.id === "shinsekai")!.entrances[0]!;
    teleport(session, machine.ticket.x, machine.ticket.z, machine.ticketYaw, 0, machine.ticket.y);
    play(1);
    session.debug.openMetro("shinsekai");
    session.intents.selectMetroStop("doki");
    session.intents.buyMetroTicket();
    const ride = play(3);
    expect(session.sim.player()).toBeUndefined();
    expect(session.sim.session.passenger).not.toBeNull();
    expect(ride.some((c) => c.startsWith("spawn "))).toBe(true);
  });
});
