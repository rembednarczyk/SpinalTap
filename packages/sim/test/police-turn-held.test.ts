import { describe, expect, it } from "vitest";
import type { Vec3 } from "@seki/core";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { nearBuilds, walkLength } from "../src/systems/ai/steering";
import { stepStage } from "../src/systems/police-stages";
import { embody } from "../src/systems/police-unit-body";
import { lanePath } from "../src/world/police-lanes";
import { crewWalk, crewWays } from "../src/world/police-crew";
import { heldAtTurn, turnsBack } from "../src/world/police-turn";
import type { PoliceUnit } from "../src/world/police-unit";
import { lanePose } from "../src/world/traffic";
import { doorSpot } from "../src/world/vehicle/door-approach";
import { hitsOf } from "./crash-pace-scene";
import { teleportPlayer } from "./helpers";
import { carOn } from "./police-corner-scene";
import { called, carOf, crewOf, ctxOf, hunted, stage, tenOClock, unitOf, until } from "./police-crew-scene";
import { unitOf as sent } from "./police-way-scene";

/*
 * A unit on a call held up for good where its way turns back, somebody standing there or one of the traffic come up behind it as it
 * turned (G-2290): it stood there for as long as they did. Near its call its crew gets out there and walks the rest.
 */

/** North 40 m to `x`, `z` and back down a lane 3 m to the right. */
const turnAt = (x: number, z: number) => {
  const points = [...Array.from({ length: 41 }, (_, k): [number, number] => [x, z - 40 + k]), ...Array.from({ length: 35 }, (_, k): [number, number] => [x + 3, z - 6 - k])];
  return lanePath(points, points.map(() => 10));
};
/** Off the map. */
const PATH = turnAt(4000, 4040);
/** The ground beside lane `route`, `s` m along it. */
const beside = (route: number, s: number, side: number) => {
  const p = lanePose(TRAFFIC_ROUTES[route]!, s, side);
  return ground(p.x, p.z, 0.05);
};

describe("a unit held up where its way turns back (G-2290)", () => {
  it("after every 16 s of standing, and only there", () => {
    const held = ({ s = 40, stuck = 16 }): boolean => heldAtTurn(PATH, s, stuck + 0.005, 0.01);
    expect([15.9, 16, 16.1, 31.9, 32, 0].map((stuck) => held({ stuck }))).toEqual([false, true, false, false, true, false]);
    expect(heldAtTurn(PATH, 40, 0, 0.01)).toBe(false);
    // From half a metre short of the point to 2 m past it.
    expect([39.4, 39.6, 41.9, 42.1].map((s) => held({ s }))).toEqual([false, true, true, false]);
  });

  it("turning there faster than 0.1 rad/s it gets on", () => {
    const turns = (turning: number, s = 40): boolean => {
      const car = carOn(PATH, s, 0);
      car.ang.y = turning;
      return turnsBack(car, PATH, s);
    };
    expect([-0.11, -0.09, 0.09, 0.11].map((turning) => turns(turning))).toEqual([true, false, false, true]);
    expect([39.4, 39.6, 41.9, 42.1].map((s) => turns(1, s))).toEqual([false, true, true, false]);
  });

  interface Step { stage?: PoliceUnit["stage"]; stuck?: number; hunt?: boolean; far?: number; turning?: number; unseen?: number; from?: readonly [number, number]; to?: Vec3 }
  /** A step of a unit `stuck` s at the point, its call `far` m to the east, or standing at `from` on the map called to `to`: it after it, null with its car off the board (back on its beat, nobody looking). */
  const step = ({ stage = "respond", stuck = 15.99, hunt = false, far = 40, turning = 0, unseen = 0, from, to }: Step): PoliceUnit | null => {
    const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
    teleportPlayer(sim, from ? ground(from[0] + 30, from[1], 0.05) : ground(4060, 4000, 0.05), 0);
    // The walls of the map there.
    for (let i = 0; from && i < 60; i++) sim.step();
    const path = from ? turnAt(...from) : PATH;
    if (hunt) hunted(sim, { x: 4060, y: 0, z: 4000 });
    const ctx = ctxOf(sim);
    const { pos, q, vel } = carOn(path, 40, 0);
    const u = sent(0, { at: to ?? ground(pos.x + far, pos.z), kind: "secure", seconds: 60 }, stage, 40, path);
    const body = embody(ctx, u, 0);
    [u.stuck, u.unseen] = [stuck, unseen];
    Object.assign(body.car, { pos: { ...pos, y: ground(pos.x, pos.z, 0).y }, q, vel });
    body.car.ang.y = turning;
    // Off the map the car's own level is not the ground's.
    body.position = { ...body.position, y: ground(pos.x, pos.z).y };
    stepStage(ctx, { player: null, u, dt: 1 / 60, here: pos, body });
    return ctx.world.with("car").entities.some((e) => e.id === u.id) ? u : null;
  };
  const after = (o: Step): string => step(o)?.stage ?? "gone";

  it("it stops there as at its call's place, on its way to a call alone, not on its way back nor on Tessen's hunt", () => {
    expect([after({ stuck: 15.97 }), after({}), after({ stage: "return" }), after({ hunt: true })]).toEqual(["respond", "arrive", "return", "respond"]);
  });

  it("only where both of its crew walk there and back in time: 60 m", () => {
    // The farther of their doors is 1.2 m off its middle, his post 0.8 m to the side.
    expect([after({ far: 58 }), after({ far: 62 })]).toEqual(["arrive", "respond"]);
  });

  it("nor where one of them has no way there, or none back", () => {
    const [byLane27, byLane9] = [[-177, 226.4], [162.6, -210.1]] as const;
    expect(after({ from: byLane27, to: beside(27, 201, 6) }), "43 m and 45 m, both ways").toBe("arrive");
    expect(after({ from: byLane27, to: beside(27, 114, -6) }), "44 m and 46 m back, none there").toBe("respond");
    expect(after({ from: byLane27, to: beside(27, 129, 6) }), "none back for the driver").toBe("respond");
    expect(after({ from: byLane9, to: beside(9, 189, 6) }), "none there for the other").toBe("respond");
  });

  it("a way on foot is as long as it is round what stands between, and none where the guards' walk finds none", () => {
    const sim = Simulation.fromSnapshot(tenOClock(), undefined, "off", "off");
    const here = ground(-302.8, -226, 0.05);
    teleportPlayer(sim, here, 0);
    for (let i = 0; i < 60; i++) sim.step();
    const clear = beside(118, 72, 6);
    const ways = [clear, beside(118, 48, 6), beside(118, 30, 6), { ...clear, y: clear.y + 1.5 }].map((p) => walkLength(sim.world, here, p));
    // 28 m and 42.7 m as the crow flies; the third 57.9 m off, out of the window they find their way round in; the last on another floor.
    expect(ways[0]).toBeCloseTo(28, 0);
    expect(ways[1]).toBeGreaterThan(50);
    expect(ways[1]).toBeLessThan(60);
    expect(ways.slice(2)).toEqual([Infinity, Infinity]);
  });

  it("back to its door the level of a call's place more than 1 m off the ground there is none to walk by", () => {
    const sim = called(1);
    expect(until(sim, () => stage(sim) === "engage")).toBe(true);
    const [u, body, ctx] = [unitOf(sim)!, carOf(sim)!, ctxOf(sim)];
    const guard = crewOf(sim)[0]!;
    const door = doorSpot(body.car);
    const level = (up: number, on: PoliceUnit["stage"], car: typeof body | null = body): number => {
      [u.acts, u.stage, u.call] = [[], on, { ...u.call, at: { ...u.call.at, y: ground(door.x, door.z).y + up } }];
      Object.assign(guard, { position: ground(door.x, door.z), ai: { ...guard.ai!, home: { x: 0, y: 0, z: 0 } } });
      crewWalk(ctx, u, car, { ...body.position, yaw: body.yaw });
      return guard.ai!.home.y - ground(door.x, door.z).y;
    };
    for (const up of [-0.95, 0.95]) expect(level(up, "remount")).toBeCloseTo(up, 5);
    for (const up of [-1.05, 1.05, 6]) expect(Math.abs(level(up, "remount"))).toBeLessThan(0.3);
    // His place by the call's is on the ground too: 6 m up it was another floor's, and he walked straight at it, into the first wall (G-2318).
    for (const up of [0.95, 6]) expect(Math.abs(level(up, "engage"))).toBeLessThan(0.3);
    // Back to a car off the board there is no level of its own to go by.
    expect(level(6, "remount", null)).toBeCloseTo(6, 5);
  });

  it("each of the crew is asked for the way he goes: from beside his own door to his own post", () => {
    const sim = called(1);
    expect(until(sim, () => stage(sim) === "arrive")).toBe(true);
    const [u, body] = [unitOf(sim)!, carOf(sim)!];
    const ways = crewWays(ctxOf(sim), u, body);
    const doors = [false, true].map((right) => doorSpot(body.car, right));
    expect(ways.map(([out]) => doors.map((d) => Math.hypot(out.x - d.x, out.z - d.z) < 1))).toEqual([[true, false], [false, true]]);
    expect(until(sim, () => crewOf(sim).length === 2)).toBe(true);
    crewOf(sim).forEach((g, i) => expect(Math.hypot(g.ai!.home.x - ways[i]![1].x, g.ai!.home.z - ways[i]![1].z)).toBeLessThan(0.1));
  });

  it("turning in her sight it does not stand; out of it that counts, as on Tessen's hunt, and its body is given up as soon as ever", () => {
    const stuck = (o: Step): number | undefined => step({ stuck: 5, turning: 0.5, ...o })?.stuck;
    expect([stuck({ turning: 0.05 }), stuck({}), stuck({ hunt: true }), stuck({ unseen: 0.01 })]).toEqual([5 + 1 / 60, 0, 5 + 1 / 60, 5 + 1 / 60]);
    expect(after({ stuck: 6, turning: 0.5, unseen: 1.5 }), "off the board").toBe("gone");
  });

  /**
   * On lane 118, called to `to` m along it, she 3.2 m off the point (-304, -226) at `deg` once it gets there, and stands till `leaves` its stage: when (s after
   * that) its crew is out, both of them are within 2 m of the call's place, and how near it stopped; the longest it stood; its crew's seats as it drove off, and where.
   * `go` runs it on to `seconds` from its start, or till it is `done`.
   */
  const lane118 = (deg: number, to: number, leaves?: PoliceUnit["stage"]) => {
    const sim = Simulation.fromSnapshot({ ...tenOClock(), seed: 2101 }, undefined, "off", "off");
    const home = beside(118, TRAFFIC_ROUTES[118]!.length - 15, 8);
    // Where she looks on from once she has left it: a car nobody sees is back on its beat at once.
    const aside = beside(118, 78, 6);
    teleportPlayer(sim, home, 0);
    for (let i = 0; i < 180; i++) sim.step();
    const call = beside(118, to, 6);
    sim.session.police.calls.push({ at: call, kind: "secure", seconds: 30 });
    const hits = hitsOf(sim);
    const her = sim.player()!;
    const spot = ground(-304 + 3.2 * Math.sin((deg * Math.PI) / 180), -226 + 3.2 * Math.cos((deg * Math.PI) / 180), 0.05);
    const at = { stood: -1, out: -1, there: -1, near: -1, pushed: 0, seats: "", drove: 0, searched: 0, looked: -1 };
    let [left, from, i] = [false, { x: 0, z: 0 }, 0];
    const go = (seconds: number, done = () => at.drove >= 15) => {
      for (; i < seconds * 60 && !done(); i++) tick();
      return { ...at, hits };
    };
    const tick = (): void => {
      const c = carOf(sim)?.position;
      if (at.stood < 0 && c && Math.hypot(c.x + 304, c.z + 226) <= 1.5) {
        teleportPlayer(sim, spot, Math.atan2(c.x - spot.x, c.z - spot.z));
        at.stood = i / 60;
      } else if (at.stood < 0 || left) {
        const p = left ? aside : home;
        teleportPlayer(sim, p, c ? Math.atan2(c.x - p.x, c.z - p.z) : 0);
      }
      const before = nearBuilds(sim.world).units;
      sim.step();
      at.searched = Math.max(at.searched, nearBuilds(sim.world).units - before);
      if (at.stood >= 0 && at.looked < 0 && nearBuilds(sim.world).units > before) at.looked = i / 60 - at.stood;
      const [u, car] = [unitOf(sim), carOf(sim)?.position];
      if (!u || !car) return;
      if (at.stood >= 0 && !left) at.pushed = Math.max(at.pushed, Math.hypot(her.position.x - spot.x, her.position.z - spot.z));
      left ||= at.stood >= 0 && u.stage === leaves;
      const crew = crewOf(sim);
      if (at.out < 0 && u.stage === "dismount") [at.out, at.near] = [i / 60 - at.stood, Math.hypot(car.x - call.x, car.z - call.z)];
      if (at.there < 0 && crew.length === 2 && crew.every((g) => Math.hypot(g.position.x - call.x, g.position.z - call.z) < 2)) at.there = i / 60 - at.stood;
      if (u.stage !== "return") from = { x: car.x, z: car.z };
      else [at.seats, at.drove] = [u.seats.join(), Math.hypot(car.x - from.x, car.z - from.z)];
    };
    return { at, go };
  };
  const onLane118 = (deg: number, to: number, seconds: number) => lane118(deg, to).go(seconds);

  // One run of 90 s, its two halves apart: together they are over half a test's time on a slow machine.
  let walk: ReturnType<typeof lane118> | undefined;
  const theWalk = () => (walk ??= lane118(240, 48, "remount"));

  it("by her standing by it at (-304, -226) its crew gets out and walks 56 m to its call", () => {
    const { at, go } = theWalk();
    const run = go(120, () => at.there >= 0);
    expect(run.out).toBeGreaterThan(16);
    expect(run.out).toBeLessThan(20);
    expect(run.near).toBeGreaterThan(40);
    expect(run.there).toBeGreaterThan(run.out);
    expect(run.there).toBeLessThan(run.out + 32);
    // Their ways there and back searched a slice a step, a field of 25 600 cells at most at once (G-2322).
    expect(run.searched).toBeLessThan(30_000);
    // From 5 s before they may get out.
    expect(run.out - run.looked).toBeGreaterThan(4.5);
    expect(run.out - run.looked).toBeLessThan(7);
  });

  it("and back, and it drives off with both", () => {
    const run = theWalk().go(120);
    expect([run.seats, run.hits]).toEqual(["in,in", []]);
    expect(run.pushed).toBeLessThan(0.05);
    expect(run.drove).toBeGreaterThanOrEqual(15);
  });

  it("by her standing there too, but its call a walk of 64 m, or its crew's posts up against a wall, nobody gets out", () => {
    expect([39, 57].map((to) => onLane118(240, to, 30).out)).toEqual([-1, -1]);
  });

  it("held up there for 13 s, no longer, it still drives all the way to its call, its crew at the place", () => {
    const run = onLane118(0, 20, 60);
    expect(run.near).toBeLessThan(8);
    expect(run.there).toBeGreaterThan(run.out);
  });
});
