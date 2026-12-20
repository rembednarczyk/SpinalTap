import { describe, expect, it } from "vitest";
import { World } from "miniplex";
import { hm } from "@seki/core";
import type { VehicleModel } from "@seki/core";
import { Simulation, ground, type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { projectOn } from "../src/content/traffic-lane";
import { lookAhead } from "../src/systems/traffic-system";
import { halfSize, lanePose } from "../src/world/traffic";
import type { SimContext } from "../src/world/context";
import { teleportPlayer } from "./helpers";

/**
 * Turns at a crossing, each rule on its own (G-1657). In the morning traffic by the market the crossing rule
 * (`yieldAtCrossing`) and the rule of the bodies (`giveWayToBody`) back each other up: with either one off no two
 * vehicles meet there, so that run guards neither. Here Aleja Solidarności's lane crosses Bolesława Prusa's at
 * right angles, both straight for 30 m before the crossing, and the two rules are asked as `lookAhead` asks them,
 * the two vehicles alone on the road: where each rule alone decides who gives way. A car on Prusa's lane is `self`.
 */

type V = Parameters<typeof lookAhead>[1];

const laneOf = (head: string): number => TRAFFIC_ROUTES.findIndex((r) => r.use === "cars" && r.id.startsWith(head));
const avenue = laneOf("Aleja Solidarności#podzamcze-0-0.1:0");
const prusa = laneOf("Bolesława Prusa#czechowka-0-2.0:b>");

/**
 * Where the two lanes' lines meet, as arc lengths along each (both lines run on straight past it). The rule reads each
 * vehicle's line from where it is, along its heading, and each lane bends by a few degrees within 6 m of the crossing
 * near (84; 513.5): the lines are those of the two straight stretches before it, `STRAIGHT` metres short of it, so a
 * vehicle on its stretch lies on its line exactly as far from the crossing as it is put.
 */
const STRAIGHT = { avenue: [3, 21], prusa: [7, 31] } as const;
const crossing = ((): { avenue: number; prusa: number } => {
  if (avenue < 0 || prusa < 0) return { avenue: Number.NaN, prusa: Number.NaN };
  const [a, b] = [TRAFFIC_ROUTES[avenue]!, TRAFFIC_ROUTES[prusa]!];
  // 10 m short of where they cross, on both stretches.
  const [sa, sb] = [projectOn(a.points, 84, 513.5).s - 10, projectOn(b.points, 84, 513.5).s - 10];
  const [p, q] = [lanePose(a, sa), lanePose(b, sb)];
  const det = q.tx * p.tz - p.tx * q.tz;
  const [dx, dz] = [q.x - p.x, q.z - p.z];
  return { avenue: sa + (q.tx * dz - dx * q.tz) / det, prusa: sb + (p.tx * dz - p.tz * dx) / det };
})();

/** A vehicle `before` metres short of the crossing along `route`, at `v`. */
const at = (id: number, route: number, before: number, v: number, model: VehicleModel = "sedan"): V => {
  const s = (route === avenue ? crossing.avenue : crossing.prusa) - before;
  const p = lanePose(TRAFFIC_ROUTES[route]!, s);
  return {
    id,
    position: { x: p.x, y: 0, z: p.z },
    yaw: p.yaw,
    velocity: { x: 0, y: 0, z: 0 },
    vehicle: { route, index: 0, guest: false, half: halfSize(model), s, v, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null },
  } as V;
};

const ctx = { world: new World<Entity>() } as unknown as SimContext;

/** How fast each of the two may drive, the other the only one on the road. */
const allowed = (a: V, b: V): [number, number] => {
  const live = new Map([
    [a.id, a],
    [b.id, b],
  ]);
  const look = (v: V) => lookAhead(ctx, v, live, lanePose(TRAFFIC_ROUTES[v.vehicle.route]!, v.vehicle.s)).allowed;
  return [look(a), look(b)];
};

/** The traffic's braking (m/s², `BRAKE` in the traffic system): the speed it is allowed is one it stops from in time. */
const BRAKE = 6;
/** How far `self` brakes from `speed` (m). */
const stopping = (speed: number) => (speed * speed) / (2 * BRAKE);
/** How far `self`'s front is from the side of `o`'s body on its line (m). */
const room = (self: V, before: number, o: V) => before - self.vehicle.half.l - o.vehicle.half.w;

describe("the two lanes crossing by Aleja Solidarności and Prusa (G-1657)", () => {
  it("finds them crossing at right angles, each straight along its stretch before it", () => {
    expect([avenue, prusa].every((r) => r >= 0)).toBe(true);
    for (const [route, [near, far]] of [
      [avenue, STRAIGHT.avenue],
      [prusa, STRAIGHT.prusa],
    ] as const) {
      expect(Math.cos(at(1, route, near, 0).yaw - at(1, route, far, 0).yaw)).toBeGreaterThan(0.99999);
    }
    expect(Math.abs(Math.cos(at(1, avenue, 10, 0).yaw - at(1, prusa, 10, 0).yaw))).toBeLessThan(0.2);
  });
});

describe("the crossing rule: the one nearer the crossing goes first (yieldAtCrossing, G-1657)", () => {
  // Both too far off for their bodies to meet within their reach: only the crossing rule holds either.
  it.each([
    // 24 m off, just within the 25 m both look ahead for a crossing (`CROSS_LOOK`).
    [24, 8, 20, 8],
    [15, 5, 12, 8],
    // Nearer by 0.6 m, just over the 0.5 m within which the two are read as level (`CROSS_MARGIN`): the nearer goes first,
    // though `self` has the lower id.
    [15, 5, 14.4, 5],
  ])("a car %f m short of the crossing at %f m/s gives way to one %f m short at %f m/s, stopping short of its way", (before, v, oBefore, oV) => {
    const [self, other] = [at(1, prusa, before, v), at(2, avenue, oBefore, oV)];
    const [mine, theirs] = allowed(self, other);
    expect(mine).toBeGreaterThan(0);
    expect(stopping(mine)).toBeLessThanOrEqual(room(self, before, other));
    expect(theirs).toBe(Infinity);
  });

  it.each([
    // 26 m off, just past where it looks for a crossing: nobody gives way yet.
    [26, 8, 20, 8, false],
    // Nearer by 0.4 m, within 0.5 m: level, the lower id (`self`) goes first and the other gives way.
    [15, 5, 14.6, 5, true],
  ])("a car %f m short at %f m/s does not give way to one %f m short at %f m/s (it gives way: %s)", (before, v, oBefore, oV, gives) => {
    const [self, other] = [at(1, prusa, before, v), at(2, avenue, oBefore, oV)];
    const [mine, theirs] = allowed(self, other);
    expect(mine).toBe(Infinity);
    if (gives) expect(stopping(theirs)).toBeLessThanOrEqual(room(other, oBefore, self));
    else expect(theirs).toBe(Infinity);
  });
});

describe("the rule of the bodies: one that can no longer stop goes first (giveWayToBody, G-1657)", () => {
  // A car on Prusa crawls up 8 m short of the crossing, a car on the avenue comes 10 m short of it: nearer by 2 m, the
  // crossing rule lets the car on Prusa go first. At 13.5 m/s (the avenue's own speed) the other can no longer stop
  // short of where their bodies meet, and the car on Prusa gives way to its body; at 8 m/s it can, and gives way itself.
  it("a car crawling up gives way to the body of one that can no longer stop, stopping short of its way", () => {
    const [self, other] = [at(1, prusa, 8, 3), at(2, avenue, 10, 13.5)];
    const [mine] = allowed(self, other);
    expect(mine).toBeGreaterThan(0);
    expect(stopping(mine)).toBeLessThanOrEqual(room(self, 8, other));
  });

  it("nor to one that can still stop: the nearer goes first", () => {
    const [mine, theirs] = allowed(at(1, prusa, 8, 3), at(2, avenue, 10, 8));
    expect(mine).toBe(Infinity);
    expect(theirs).toBeLessThan(8);
  });
});

/** How far apart two footprints are (m; negative: they overlap), along the axis that parts them most. */
const apart = (a: V, b: V): number => {
  const boxes = [a, b].map((v) => ({ x: v.position.x, z: v.position.z, yaw: v.yaw, ...v.vehicle.half }));
  return Math.max(
    ...boxes.flatMap((o) => [o.yaw, o.yaw + Math.PI / 2]).map((axis) => {
      const [ax, az] = [Math.sin(axis), Math.cos(axis)];
      const [p, q] = boxes.map((o) => {
        const c = o.x * ax + o.z * az;
        const r = o.l * Math.abs(Math.sin(o.yaw) * ax + Math.cos(o.yaw) * az) + o.w * Math.abs(Math.cos(o.yaw) * ax - Math.sin(o.yaw) * az);
        return [c - r, c + r] as const;
      });
      return Math.max(q![0] - p![1], p![0] - q![1]);
    }),
  );
};

/**
 * The two driving there: a car of each lane, at its lane's speed, 2.5 s short of the crossing and so reaching it
 * together, alone on the road (guests keep no timetable), the player watching. Either rule alone keeps them apart;
 * with both off the two met, 2.7 m into each other.
 */
describe("two cars reaching the crossing together (G-1657)", () => {
  it("never drive into each other, and both are over it within 8 s", () => {
    const sim = Simulation.create({ seed: 3, crowd: "off", traffic: "high" });
    const now = Math.floor((sim.clock.seconds % 86400) / 60);
    sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
    sim.step();
    teleportPlayer(sim, ground(60, 490), 0);
    for (let i = 0; i < 12; i++) sim.step();
    const cars = () => [...sim.world].filter((e): e is V => e.vehicle !== undefined);
    const [a, b] = cars().filter((c) => !c.vehicle.patrol);
    expect(b, "two of the traffic's cars to put there").toBeDefined();
    const place = (c: V, route: number) => {
      const lane = TRAFFIC_ROUTES[route]!;
      const p = at(c.id, route, 2.5 * lane.speed, lane.speed);
      Object.assign(c.vehicle, { route, s: p.vehicle.s, v: lane.speed, aside: 0, guest: true, panic: null });
      [c.position, c.yaw] = [{ ...c.position, x: p.position.x, z: p.position.z }, p.yaw];
    };
    place(a!, avenue);
    place(b!, prusa);
    let least = Infinity;
    for (let t = 0; t < 60 * 8; t++) {
      for (const c of cars()) if (c !== a && c !== b) sim.world.remove(c);
      sim.step();
      least = Math.min(least, apart(a!, b!));
    }
    expect(least, "closest the two came (m)").toBeGreaterThan(0.5);
    expect(a!.vehicle.s - crossing.avenue).toBeGreaterThan(a!.vehicle.half.l + b!.vehicle.half.w);
    expect(b!.vehicle.s - crossing.prusa).toBeGreaterThan(b!.vehicle.half.l + a!.vehicle.half.w);
  });
});
