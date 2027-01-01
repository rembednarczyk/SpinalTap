import { WORLD_SCENERY, groundY } from "@seki/sim";
import { LUBLIN_CHUNKS } from "@seki/sim/lublin";
import { describe, expect, it } from "vitest";
import { DRONE_SIZE, droneFleet, dronePose } from "../src/renderer/drones/drone-flight";
import { planDroneLanes } from "../src/renderer/drones/drone-lanes";
import { droneWorldOf, streetAxes } from "../src/renderer/drones/drone-world";
import { PATROL_REACH, PATROL_SIZE, patrolCycle, patrolFleet, patrolPose } from "../src/renderer/drones/patrol-flight";
import { planPatrolLanes } from "../src/renderer/drones/patrol-lanes";
import { cityPatrolWorld } from "../src/renderer/drones/patrol-world";
import { FLIGHT, type Flight, NODES, NODE_STEP, SWIM, coversAt, flightAt, neonAt, spineAt, startAt, waveAt } from "../src/renderer/koi-carp/carp-flight";
import { planHologram } from "../src/renderer/koi-carp/carp-hologram";
import { FACES, LONG, type P3, REST, dot } from "../src/renderer/koi-carp/carp-shape";
import { planFarSolids } from "../src/renderer/mapcity/cell-plan";
import type { Tri } from "../src/renderer/mapcity/superstructure/load";
import { MeshSink } from "../src/renderer/mesh-sink";
import { clinicCell } from "./facade2077-fixture";
import { toTriangle } from "./superstructure-load";

/** When the hologram swims out of the carp over Neon Koi, and where it goes (ADR-0143 P4). */

/** The seconds of the world at which each of the first `n` minutes' fish leaves the sculpture. */
const departures = (n: number): number[] =>
  Array.from({ length: n }, (_, m) => {
    const s = Array.from({ length: 1200 }, (_, i) => m * 60 + i / 20).find((x) => (flightAt(x, false)?.t ?? -1) >= 0)!;
    return s - flightAt(s, false)!.t;
  });
/** The flight `t` seconds after it left, in the minute the pictures were taken in. */
const LEFT = 1334 - flightAt(1334, false)!.t;
const at = (t: number): Flight => flightAt(LEFT + t, false)!;
const near = (v: number, digits = 2) => expect.closeTo(v, digits) as number;

describe("when it swims", () => {
  it("leaves once in every minute of the world, 45 to 75 s from one to the next, never twice alike", () => {
    const left = departures(120);
    left.forEach((s, m) => {
      expect(s - 60 * m).toBeGreaterThanOrEqual(2.4 - 1e-6);
      expect(s - 60 * m).toBeLessThan(17.4);
    });
    const gaps = left.slice(1).map((s, i) => s - left[i]!);
    expect(Math.min(...gaps)).toBeGreaterThan(45);
    expect(Math.min(...gaps)).toBeLessThan(48);
    expect(Math.max(...gaps)).toBeLessThan(75);
    expect(Math.max(...gaps)).toBeGreaterThan(72);
    expect(new Set(gaps.map((g) => g.toFixed(2))).size).toBeGreaterThan(100);
    // One and not two: over an hour there are as many waves begun as there are minutes.
    const there = Array.from({ length: 60 * 60 * 5 }, (_, i) => flightAt(i / 5, false) !== null);
    expect(there.filter((on, i) => on && !there[i - 1])).toHaveLength(60);
  });

  it("is the same for everybody at the same hour, and not there by day", () => {
    expect(departures(3)).toEqual(departures(3));
    expect(departures(23)[22]! - 22 * 60).toBeCloseTo(LEFT - 1320, 2);
    for (let s = 1320; s < 1380; s += 0.5) expect(flightAt(s, true)).toBeNull();
  });

  it("begins with the wave in the neon 2.4 s before it leaves, swims 14 s and gives the neon 3 s more to come back", () => {
    for (const [t, there] of [[-2.45, false], [-2.35, true], [16.95, true], [17.05, false]] as const) expect(flightAt(LEFT + t, false) !== null, String(t)).toBe(there);
    expect(FLIGHT.swim).toBe(14);
  });

  it("comes out of the neon from 1.3 s before it leaves to 0.2 s after, and goes apart over its last 4.4 s", () => {
    expect([-1.35, -1, -0.55, 0, 0.25].map((t) => at(t).shown)).toEqual([0, near(0.104), near(0.5), near(0.951), 1]);
    expect([9.5, 9.7, 11.8, 13.9, 14.1].map((t) => at(t).apart)).toEqual([0, near(0.023), near(0.5), near(0.977), 1]);
  });

  it("gathers way over 2.6 s and then swims 3.3 m a second", () => {
    expect(at(-1).nose).toBeCloseTo(LONG, 6);
    expect(at(1.3).nose - LONG).toBeCloseTo(1.609, 3);
    expect(at(2.6).nose - LONG).toBeCloseTo(4.29, 2);
    for (const t of [2.7, 6, 12]) expect(at(t + 1).nose - at(t).nose).toBeCloseTo(3.3, 6);
  });
});

describe("the sculpture's neon round a flight", () => {
  it("has a wave run from its tail to its nose, over before the fish swims", () => {
    const crest = (t: number): number => {
      const l = Array.from({ length: 151 }, (_, i) => i / 100 - 0.1);
      return l.reduce((a, b) => (waveAt(at(t), b) > waveAt(at(t), a) ? b : a));
    };
    expect([-1.9, -1.2, -0.6].map(crest)).toEqual([near(0.97, 1), near(0.5, 1), near(0.1, 1)]);
    expect(waveAt(at(-1.2), 0.5)).toBeCloseTo(1, 2);
    // A quarter of its length wide: a third is left there.
    expect(waveAt(at(-1.2), 0.75)).toBeCloseTo(Math.exp(-1), 2);
    // It swells in half a second and is gone from 0.2 s before the fish leaves to 0.3 s after.
    expect(waveAt(at(-2.15), 1.13)).toBeCloseTo(0.5, 1);
    expect(waveAt(at(-0.25), -0.133)).toBeCloseTo(1, 2);
    expect(waveAt(at(0.05), -0.333)).toBeCloseTo(0.5, 2);
    expect([waveAt(at(0.35), -0.5), waveAt(null, 0.5)]).toEqual([0, 0]);
  });

  it("dims to 0.38 while the fish is out and is whole again 3.8 s after it left; the wave shines two and a half times as bright", () => {
    const far = 5;
    expect(neonAt(null, 0.5)).toBe(1);
    expect([-2.39, -1.95, -1.5, 0.7, 2.3, 3.8].map((t) => neonAt(at(t), far))).toEqual([near(1), near(0.69), near(0.38), near(0.38), near(0.69), near(1)]);
    expect(neonAt(at(-1.2), 0.5)).toBeCloseTo(0.38 + 1.5, 2);
  });

  it("has nothing that flashes: no part of it turns brighter and darker again more than twice a second", () => {
    for (const along of [0, 0.5, 1]) {
      const v = Array.from({ length: 1900 }, (_, i) => neonAt(flightAt(LEFT - 2.4 + i / 100, false), along));
      const turns = v.flatMap((x, i) => (i > 0 && i < v.length - 1 && (x - v[i - 1]!) * (v[i + 1]! - x) < -1e-9 ? [i / 100] : []));
      turns.slice(1).forEach((t, i) => expect(t - turns[i]!).toBeGreaterThan(0.25));
      expect(turns.length).toBeLessThan(5);
    }
  });
});

describe("its light as it leaves", () => {
  it("is half as strong again over the lit wall, and its own over the street, from 3 to 4.5 s", () => {
    expect([0, 2.9, 3.75, 4.6].map((t) => startAt(at(t)))).toEqual([1.5, 1.5, near(1.25), 1]);
  });
  it("covers the sculpture under it by 0.55, till 1.5 to 3 s", () => {
    expect([0, 1.4, 2.25, 3.1].map((t) => coversAt(at(t)))).toEqual([0.55, 0.55, near(0.275), 0]);
  });
});

/** The hologram's vertices where the spine of the moment lays them: as its shader does. */
const HOLO = planHologram();
const laid = (t: number): P3[] => {
  const n = spineAt(at(t).nose, t);
  const out: P3[] = [];
  for (let i = 0; i < HOLO.position.length; i += 12) {
    const [s, y, z] = HOLO.position.slice(i, i + 3) as [number, number, number];
    const a = Math.max(0, Math.min(NODES - 2, Math.floor(s / NODE_STEP)));
    const k = s / NODE_STEP - a;
    const g = (key: "p" | "up" | "out", c: 0 | 1 | 2): number => n[a]![key][c] * (1 - k) + n[a + 1]![key][c] * k;
    const p = (c: 0 | 1 | 2): number => g("p", c) + g("up", c) * y + g("out", c) * z;
    out.push([p(0), p(1), p(2)]);
  }
  return out;
};
const SWUM = Array.from({ length: 56 }, (_, i) => i / 4).map((t) => ({ t, at: laid(t) }));

describe("its way", () => {
  it("begins in the sculpture itself, leaning as it does, and is off it after 2.8 s", () => {
    spineAt(LONG, 0).forEach((n, i) => {
      const rest = REST.point(i * NODE_STEP);
      for (const c of [0, 1, 2] as const) expect(n.p[c]).toBeCloseTo(rest[c], 6);
      expect(dot(n.out, FACES)).toBeGreaterThan(0.85);
    });
    const off = (t: number): number => Math.hypot(...([0, 1, 2] as const).map((c) => spineAt(at(t).nose, t)[0]!.p[c] - SWIM.point(at(t).nose)[c]));
    expect(off(2.5)).toBeGreaterThan(0.1);
    expect(off(2.8)).toBeLessThan(0.08);
  });

  it("is the one the user saw: over the gable, across the street in a bow, round before the clinic and back over the middle", () => {
    const way = [0, 2, 4, 6, 8, 10, 12, 14].map((t) => SWIM.point(at(t).nose).map((v) => Number(v.toFixed(1))));
    expect(way).toMatchInlineSnapshot(`
      [
        [
          319.1,
          17.8,
          -91.2,
        ],
        [
          320.2,
          17.9,
          -88.4,
        ],
        [
          320,
          17.3,
          -82.7,
        ],
        [
          315.4,
          16.5,
          -78.4,
        ],
        [
          309.2,
          15.7,
          -80,
        ],
        [
          304.8,
          15.2,
          -84.8,
        ],
        [
          299.4,
          15.3,
          -88.2,
        ],
        [
          292.8,
          15.7,
          -88.1,
        ],
      ]
    `);
  });

  it("swings its tail from side to side every 2.9 s, more than its head, once it swims", () => {
    const swing = (node: number, t: number): number => {
      const nose = at(t).nose;
      const p = spineAt(nose, t)[node]!.p;
      const s = SWIM.point(nose - node * NODE_STEP);
      return Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]);
    };
    const most = (node: number, from: number): number => Math.max(...Array.from({ length: 30 }, (_, i) => swing(node, from + i / 10)));
    expect(most(0, 5)).toBeCloseTo(0.05, 2);
    expect(most(NODES - 1, 5)).toBeCloseTo(0.05 + 0.5 * 1.28 ** 2, 1);
    // Still at its first moment, whole 3 s after.
    expect(Math.max(...[0, 0.05].map((t) => Math.hypot(...([0, 1, 2] as const).map((c) => spineAt(LONG, t)[16]!.p[c] - spineAt(LONG, 0)[16]!.p[c]))))).toBeLessThan(0.02);
    const side = (t: number): number => {
      const n = spineAt(at(t).nose, t)[NODES - 1]!;
      const s = SWIM.point(at(t).nose - (NODES - 1) * NODE_STEP);
      return dot([n.p[0] - s[0], n.p[1] - s[1], n.p[2] - s[2]], n.out);
    };
    expect(side(6)).toBeCloseTo(side(8.9), 2);
    expect(Math.sign(side(6))).toBe(-Math.sign(side(7.45)));
  });

  it("swims back up, and leans into its turn", () => {
    for (const t of [5, 7, 10, 13]) for (const n of spineAt(at(t).nose, t)) {
      expect(n.up[1]).toBeGreaterThan(0.75);
      expect(Math.abs(dot(n.up, n.t))).toBeLessThan(1e-6);
      expect(Math.abs(dot(n.out, n.up))).toBeLessThan(1e-6);
    }
    const lean = (t: number): number => 1 - spineAt(at(t).nose, t)[2]!.up[1];
    expect(lean(7)).toBeGreaterThan(0.05);
    expect(lean(7)).toBeGreaterThan(2 * lean(13.5));
  });
});

interface Face {
  readonly tri: Tri;
  readonly lo: P3;
  readonly hi: P3;
}
/** What is built round its way in the look it swims in, with the crowns and the superstructures over the eaves: every triangle near it. */
const housesRound = (): Face[] => {
  const sink = new MeshSink();
  planFarSolids(sink, clinicCell().frames.filter((f) => f.b.ring.some((p) => p.x > 275 && p.x < 340 && p.z > -115 && p.z < -55)), true, true, true);
  const corner = (i: number): P3 => [sink.positions[3 * i]!, sink.positions[3 * i + 1]!, sink.positions[3 * i + 2]!];
  const end = (tri: Tri, of: (...v: number[]) => number): P3 => [0, 1, 2].map((c) => of(...tri.map((p) => p[c]!))) as unknown as P3;
  return Array.from({ length: sink.indices.length / 3 }, (_, i): Tri => [corner(sink.indices[3 * i]!), corner(sink.indices[3 * i + 1]!), corner(sink.indices[3 * i + 2]!)])
    .map((tri) => ({ tri, lo: end(tri, Math.min), hi: end(tri, Math.max) }))
    .filter(({ lo, hi }) => hi[0] > 285 && lo[0] < 330 && hi[1] > 9 && lo[1] < 24 && hi[2] > -104 && lo[2] < -66);
};
/** How near the fish comes to the nearest of them (m). */
const roomOf = (fish: readonly P3[], built: readonly Face[]): number => {
  let best = Infinity;
  for (const p of fish) for (const { tri, lo, hi } of built) {
    if (p[0] < lo[0] - best || p[0] > hi[0] + best || p[1] < lo[1] - best || p[1] > hi[1] + best || p[2] < lo[2] - best || p[2] > hi[2] + best) continue;
    best = Math.min(best, toTriangle(p, tri));
  }
  return best;
};

describe("the room round its way", () => {
  it("is over the heads and the street's lamps, inside the box the camera is told of", () => {
    const all = SWUM.flatMap((s) => s.at);
    const span = (c: 0 | 1 | 2): number[] => [Math.min(...all.map((p) => p[c])), Math.max(...all.map((p) => p[c]))];
    const [x, y, z] = [span(0), span(1), span(2)];
    // The highest lamp's head over the deptak ends 6 m over it, the strings of lanterns 10.3 m.
    expect(y[0]! - groundY(312, -84)).toBeGreaterThan(11);
    expect([x[0]! > 281, x[1]! < 329, y[0]! > 9, y[1]! < 21, z[0]! > -99, z[1]! < -73]).toEqual([true, true, true, true, true, true]);
  });

  it("goes through no house: a metre from everything built as it leaves its own roof, 1.5 m once it is off it", () => {
    const built = housesRound();
    const kept = SWUM.map(({ t, at: fish }) => ({ t, room: roomOf(fish, built) }));
    for (const { t, room } of kept) expect(room, String(t)).toBeGreaterThan(t > 3 ? 1.5 : 1);
    // The nearest of all: its fin over the ledge of its own house.
    expect(Math.min(...kept.map((k) => k.room))).toBeCloseTo(1.06, 1);
    // The measure knows a house: the same way 3 m lower, and 6 m nearer to the clinic's side, goes into one.
    const moved = (y: number, z: number): number => Math.min(...SWUM.filter((s) => s.t > 3).map((s) => roomOf(s.at.map((p): P3 => [p[0], p[1] + y, p[2] + z]), built)));
    expect([moved(-3, 0) < 0.5, moved(0, 6) < 0.5]).toEqual([true, true]);
  });

  it("keeps 2.5 m from each low patrol, in its columns up to the sky too, and 20 m from the drones over the roofs", () => {
    const [xs, zs] = [0, 2].map((c) => SWUM.flatMap((s) => s.at.map((p) => p[c as 0 | 2])));
    const box = { x: [Math.min(...xs!), Math.max(...xs!)], z: [Math.min(...zs!), Math.max(...zs!)] } as const;
    const beside = (x: number, z: number): number => Math.hypot(Math.max(0, box.x[0]! - x, x - box.x[1]!), Math.max(0, box.z[0]! - z, z - box.z[1]!));
    const low = Math.min(...SWUM.flatMap((s) => s.at.map((p) => p[1])));
    const canyon = planDroneLanes(droneWorldOf(WORLD_SCENERY, streetAxes(LUBLIN_CHUNKS), groundY));
    let near = Infinity;
    for (const p of patrolFleet(planPatrolLanes(cityPatrolWorld(), canyon), "high")) for (let t = 0; t < patrolCycle(p); t += 0.25) {
      const o = patrolPose(p, t);
      if (!o || beside(o.x, o.z) > 6) continue;
      near = Math.min(near, Math.hypot(beside(o.x, o.z) && Math.max(0, beside(o.x, o.z) - PATROL_REACH), Math.max(0, low - o.y - PATROL_SIZE.height)));
    }
    expect(near).toBeGreaterThan(2.5);
    const high = Math.max(...SWUM.flatMap((s) => s.at.map((p) => p[1])));
    let over = Infinity;
    for (const d of droneFleet(canyon, "high")) for (let t = 0; t < 200; t += 0.5) {
      const o = dronePose(d, t);
      if (beside(o.x, o.z) < DRONE_SIZE.ad.width) over = Math.min(over, o.y - high);
    }
    expect(over).toBeGreaterThan(20);
  });
});
