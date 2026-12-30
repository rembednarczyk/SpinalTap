import { describe, expect, it } from "vitest";
import { type DomainEvents, type SaveSnapshot, hm } from "@seki/core";
import {
  ACTIVITY_SPOTS,
  CROSSINGS,
  CROWD_BY_HOUR,
  CROWD_CAP,
  CROWD_CHUNKS,
  CROWD_LANES,
  CROWD_SPOTS,
  LANE_HALF_GAP,
  SIDEWALKS,
  SIDEWALK_HEIGHT,
  SIM_HZ,
  Simulation,
  WORLD_CHUNKS,
  aabbFromCenter,
  crowdCount,
  laneGeom,
  lanePoint,
  laneTarget,
  nearestArc,
  onSidewalk,
  residentOf,
  roundCorners,
  stateHash,
  ROOM_SITES,
  WORLD_SCENERY,
  w3,
  ground,
  groundY,
  inBuilding,
  koiPoint,
  nearestWall,
} from "../src";

/** The chunks of Lublin with the market (in Alchemia since ADR-0063) and the docks (ADR-0045). */
const MARKET = "krakowskie-2-1";
const DOCKS = "nabrzeze-1-1";
import type { Entity } from "../src";
import { asideFor } from "../src/systems/ai/crowd-walk";
import { furnitureClearance } from "../src/content/crowd";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { streetSegments } from "../src/content/traffic-ramp";
import { MAP_CHUNKS } from "../src/content/lublin/sites";
import { byKey, input, run, teleportPlayer, armedSim } from "./helpers";

const at = (x: number, z: number) => ({ x, y: 0, z });
/** The deptak between the clinic and Neon Koi (ADR-0045), and the chunk it lies in. */
const DEPTAK = ground(300, -84);
const S7 = "krakowskie-2-0";
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const hash = (sim: Simulation) => stateHash(sim.snapshot(null, "t", ""));
const roundTrip = (s: SaveSnapshot): SaveSnapshot => JSON.parse(JSON.stringify(s)) as SaveSnapshot;
const clockAt = (hour: number) => ({ seconds: hour * 3600 });

const residents = (sim: Simulation, chunk?: string): Entity[] =>
  [...sim.world].filter((e) => e.view?.kind === "crowd" && (chunk === undefined || e.chunk === chunk)).sort((a, b) => a.id - b.id);

/** The ids the crowd gives the residents of every chunk (ADR-0041): its map tile's (ADR-0115 commit 7). */
const residentIds = (sim: Simulation): Set<number> =>
  new Set(sim.streamer.chunks.flatMap((_, order) => Array.from({ length: CROWD_CAP.high }, (_, i) => sim.streamer.entityIds.residentId(order, i) ?? -1)));

const skipTo = (sim: Simulation, minute: number) => {
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  const minutes = (minute - now + 1440) % 1440;
  if (minutes > 0) sim.enqueue({ type: "wait", minutes });
  sim.step();
};

/** Solids at foot level: what a walker would bump into (blocks above their ground, ADR-0045). */
const solids = WORLD_CHUNKS.flatMap((c) =>
  c.props.flatMap((p) => {
    if (!p.solid || p.view.kind !== "block") return [];
    const b = aabbFromCenter(p.center, p.view.size);
    const floor = groundY(p.center.x, p.center.z);
    return b.max.y > floor + 0.3 && b.min.y < floor + 1.8 ? [b] : [];
  }),
);
/** In a room cut into a tenement (ADR-0045): its own shell of blocks are its walls. */
const inRoom = (x: number, z: number) => ROOM_SITES.some((r) => x >= r.rect.minX && x <= r.rect.maxX && z >= r.rect.minZ && z <= r.rect.maxZ);
/** Distance to the nearest solid: a block, a piece of street furniture (ADR-0050), or a wall of the map's buildings (0 inside one). */
const clearance = (x: number, z: number) =>
  Math.min(
    inRoom(x, z) ? Infinity : inBuilding(x, z) ? 0 : nearestWall(x, z).d,
    furnitureClearance(x, z),
    ...solids.map((b) => Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z))),
  );

describe("sidewalks (ADR-0041, ADR-0045)", () => {
  it("come from the map in Lublin: the game keeps no hand-made strips of its own", () => {
    expect(SIDEWALK_HEIGHT).toBeLessThan(0.2);
    expect(SIDEWALKS).toEqual([]);
    expect(CROSSINGS).toEqual([]);
    expect(onSidewalk(DEPTAK.x, DEPTAK.z)).toBe(false);
    // The map's own sidewalks and squares are the scenery's surfaces.
    const surfaces = new Set(WORLD_SCENERY.flatMap((s) => (s.view.kind === "ground" ? [s.view.surface] : [])));
    for (const s of ["sidewalk", "footway", "square", "road"]) expect(surfaces.has(s as never), s).toBe(true);
  });
});

describe("routes and spots of the crowd", () => {
  it("rounded corners keep the route closed and close to its polygon", () => {
    const pts = roundCorners([
      [0, 0],
      [10, 0],
      [10, 10],
    ]);
    expect(pts.length).toBe(15);
    const g = laneGeom({ id: "t-square", chunk: "x", points: [[0, 0], [10, 0], [10, 10], [0, 10]] });
    expect(g.length).toBeGreaterThan(37);
    expect(g.length).toBeLessThan(40);
    const s = nearestArc(g, 5, -2);
    expect(lanePoint(g, s)).toMatchObject({ z: 0, tx: 1, tz: 0 });
    expect(lanePoint(g, s).x).toBeCloseTo(5);
    expect(lanePoint(g, s + g.length).x).toBeCloseTo(5);
    expect(lanePoint(g, s - 3 * g.length).x).toBeCloseTo(5);
  });

  it("both sides of every route stay clear of the walls, the stalls, the parked cars and the street furniture", () => {
    for (const lane of CROWD_LANES) {
      const g = laneGeom(lane);
      for (let s = 0; s < g.length; s += 0.5) {
        for (const dir of [1, -1] as const) {
          const t = laneTarget(lane, { phase: s, speed: 0, dir, shift: 0 }, { seconds: 0 });
          expect(clearance(t.x, t.z), `${lane.id} at ${s.toFixed(1)} (${dir})`).toBeGreaterThan(0.25);
        }
      }
    }
  });

  it("walk the west of Plac Litewski too, along its park's alleys where they are clear", () => {
    // krakowskie-0-1: the square's west half and its park, with no street lane of its own.
    const west = CROWD_LANES.filter((l) => l.chunk === "krakowskie-0-1");
    expect(west.length).toBeGreaterThan(0);
    for (const lane of west) expect(laneGeom(lane).length, lane.id).toBeGreaterThan(40);
  });

  it("walk the squares and the alleys on the pavement, off the kerbs' parking strips (G-177)", () => {
    const strips = [...new Map(MAP_CHUNKS.flatMap((c) => c.carParks ?? []).map((p) => [p.id, p])).values()]
      .filter((p) => p.kind === "lane" || p.kind === "street_side")
      .map((p) => ({ id: p.id, ring: Array.from({ length: p.outline.length / 2 }, (_, i) => ({ x: p.outline[2 * i]!, z: p.outline[2 * i + 1]! })) }));
    const inRing = (x: number, z: number, r: readonly { x: number; z: number }[]) => {
      let on = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i]!.z > z !== r[j]!.z > z && x < ((r[j]!.x - r[i]!.x) * (z - r[i]!.z)) / (r[j]!.z - r[i]!.z) + r[i]!.x) on = !on;
      return on;
    };
    for (const lane of CROWD_LANES.filter((l) => l.id.includes("-square-"))) {
      const g = laneGeom(lane);
      for (let s = 0; s < g.length; s += 0.5) {
        for (const dir of [1, -1] as const) {
          const t = laneTarget(lane, { phase: s, speed: 0, dir, shift: 0 }, { seconds: 0 });
          expect(strips.find((p) => inRing(t.x, t.z, p.ring))?.id, `${lane.id} at ${t.x.toFixed(1)},${t.z.toFixed(1)}`).toBeUndefined();
        }
      }
    }
    // Kowalska's pavement by its parking lane w232362980 is still walked its whole length, some 85 m there and back.
    const kowalska = CROWD_LANES.find((l) => l.id === "stare-miasto-1-1-square-2")!;
    expect(laneGeom(kowalska).length).toBeGreaterThan(170);
  });

  it("keep the deptak's, the squares' and the alleys' walkers off the carriageways the traffic drives", () => {
    // At the street's level: Alchemia's ramp routes run under the car park's square on their way down to P-1 (ADR-0074 §4).
    const segs = TRAFFIC_ROUTES.filter((r) => r.use !== "deliveries").flatMap(streetSegments);
    const fromLanes = (x: number, z: number) =>
      Math.min(...segs.map(([[ax, az], [bx, bz]]) => {
        const dx = bx - ax;
        const dz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        return Math.hypot(ax + dx * t - x, az + dz * t - z);
      }));
    // The market's and the docks' own lanes are their set pieces' (ADR-0041).
    for (const lane of CROWD_LANES.filter((l) => !l.id.startsWith("targ-") && !l.id.startsWith("doki-"))) {
      for (const [x, z] of lane.points) expect(fromLanes(x, z), `${lane.id} at ${x},${z}`).toBeGreaterThanOrEqual(2.5);
    }
  });

  it("spots stand in their chunk, clear of the solids, the passers-by's spots and the named characters", () => {
    const actors = WORLD_CHUNKS.flatMap((c) => c.actors.map((a) => a.spawn.position)).filter((p) => Math.abs(p.y) < 1);
    for (const s of CROWD_SPOTS) {
      const b = WORLD_CHUNKS.find((c) => c.id === s.chunk)!.bounds;
      const name = `${s.chunk} ${s.at.x},${s.at.z}`;
      expect(s.at.x >= b.minX && s.at.x <= b.maxX && s.at.z >= b.minZ && s.at.z <= b.maxZ, name).toBe(true);
      expect(clearance(s.at.x, s.at.z), name).toBeGreaterThanOrEqual(0.38);
      for (const a of ACTIVITY_SPOTS) expect(flat(a.at, s.at), name).toBeGreaterThan(1.2);
      for (const p of actors) expect(flat(p, s.at), name).toBeGreaterThan(1.2);
    }
  });

  it("every chunk with a crowd has a profile for every hour", () => {
    for (const [chunk, c] of Object.entries(CROWD_CHUNKS)) {
      expect(WORLD_CHUNKS.some((k) => k.id === chunk)).toBe(true);
      expect(CROWD_BY_HOUR[c.profile]).toHaveLength(24);
    }
  });
});

describe("how many and who (ADR-0041)", () => {
  it("the market is full in the evening, the docks are empty at night, the deptak lives at night", () => {
    const high = CROWD_CAP.high;
    expect(crowdCount(MARKET, high, clockAt(19))).toBe(high);
    expect(crowdCount(MARKET, high, clockAt(3))).toBeLessThanOrEqual(high * 0.1);
    expect(crowdCount(DOCKS, high, clockAt(23))).toBe(0);
    expect(crowdCount(DOCKS, high, clockAt(10))).toBeGreaterThan(4);
    expect(crowdCount(S7, high, clockAt(22))).toBe(high);
    expect(crowdCount(S7, high, clockAt(5))).toBeLessThan(crowdCount(S7, high, clockAt(22)) / 3);
    // Phones: a few per chunk at most (ADR-0050: six).
    expect(CROWD_CAP.low).toBeLessThanOrEqual(6);
    for (const chunk of Object.keys(CROWD_CHUNKS)) for (let h = 0; h < 24; h++) expect(crowdCount(chunk, CROWD_CAP.low, clockAt(h))).toBeLessThanOrEqual(CROWD_CAP.low);
    expect(crowdCount(S7, CROWD_CAP.off, clockAt(22))).toBe(0);
    expect(crowdCount("nowhere", high, clockAt(22))).toBe(0);
  });

  it("who a resident is depends on the seed, the chunk and its index only; nobody indoors carries an umbrella", () => {
    const a = residentOf(7, S7, 4);
    expect(residentOf(7, S7, 4)).toBe(a);
    expect(residentOf(8, S7, 4)?.look).not.toBe(a?.look);
    const all = Array.from({ length: 200 }, (_, seed) => Array.from({ length: CROWD_CAP.high }, (_, i) => residentOf(seed, S7, i)!)).flat();
    const indoor = all.filter((r) => r.role.kind === "stander" && r.role.spot.indoor);
    expect(indoor.length).toBeGreaterThan(0);
    expect(indoor.every((r) => !r.umbrella)).toBe(true);
    const outdoor = all.filter((r) => !(r.role.kind === "stander" && r.role.spot.indoor));
    const share = outdoor.filter((r) => r.umbrella).length / outdoor.length;
    expect(share).toBeGreaterThan(0.25);
    expect(share).toBeLessThan(0.45);
    // Two of five stand (ADR-0050), the rest walk, both ways round the routes.
    const roles = Array.from({ length: CROWD_CAP.high }, (_, i) => residentOf(3, MARKET, i)!.role);
    expect(roles.filter((r) => r.kind === "stander")).toHaveLength(Math.floor(CROWD_CAP.high / 5) * 2 + (CROWD_CAP.high % 5 > 1 ? 1 : 0) + (CROWD_CAP.high % 5 > 3 ? 1 : 0));
    const walkers = roles.flatMap((r) => (r.kind === "walker" ? [r] : []));
    // The market chunk's routes (its own two and the streets' and squares' round Alchemia), both ways round each.
    expect(new Set(walkers.map((w) => `${w.lane.id}:${w.dir}`)).size).toBe(2 * CROWD_LANES.filter((l) => l.chunk === MARKET).length);
    // A chunk without routes or spots has nobody.
    expect(residentOf(3, "nowhere", 0)).toBeNull();
  });

  it("walkers one way round a lane keep apart and never catch up", () => {
    const groups = new Map<string, { phase: number; speed: number; length: number }[]>();
    for (let i = 0; i < CROWD_CAP.high; i++) {
      const r = residentOf(12, S7, i)!.role;
      if (r.kind !== "walker") continue;
      const key = `${r.lane.id}:${r.dir}`;
      groups.set(key, [...(groups.get(key) ?? []), { phase: r.phase, speed: r.speed, length: laneGeom(r.lane).length }]);
    }
    for (const list of groups.values()) {
      expect(new Set(list.map((w) => w.speed)).size).toBe(1);
      const sorted = list.map((w) => w.phase).sort((a, b) => a - b);
      const length = list[0]!.length;
      for (let i = 0; i < sorted.length; i++) {
        const gap = ((sorted[(i + 1) % sorted.length]! - sorted[i]! + length) % length) || length;
        expect(gap).toBeGreaterThan(8);
      }
    }
  });

  it("a walker steps aside for someone on its line ahead, and back once it is clear", () => {
    const line = { x: 0, z: 0, tx: 0, tz: 1 };
    // Someone 1.5 m ahead, a little to the walker's left (west): it goes right.
    expect(asideFor([{ id: 2, x: -0.2, z: 1.5 }], 1, at(0, 0), line)).toBeCloseTo(-0.42);
    expect(asideFor([{ id: 2, x: 0.3, z: 1.5 }], 1, at(0, 0), line)).toBeCloseTo(0.32);
    expect(asideFor([{ id: 2, x: 0, z: 5 }], 1, at(0, 0), line)).toBe(0);
    expect(asideFor([{ id: 1, x: 0, z: 1 }], 1, at(0, 0), line)).toBe(0);
    expect(asideFor([{ id: 2, x: 1, z: 1 }], 1, at(0, 0), line)).toBe(0);
  });
});

describe("the crowd in the simulation", () => {
  it("is not there without a crowd density, and is there with one: residents of the night on the deptak", () => {
    const none = armedSim({ seed: 4 });
    run(none, 2);
    expect(residents(none)).toHaveLength(0);
    const sim = armedSim({ seed: 4, crowd: "high" });
    run(sim, 2);
    const here = residents(sim, S7);
    expect(here).toHaveLength(crowdCount(S7, CROWD_CAP.high, sim.clock));
    const ids = residentIds(sim);
    for (const r of here) {
      expect(ids.has(r.id)).toBe(true);
      expect(r.key).toBeUndefined();
      expect(r.health).toBeUndefined();
    }
    const low = armedSim({ seed: 4, crowd: "low" });
    run(low, 2);
    expect(residents(low, S7).length).toBeLessThanOrEqual(CROWD_CAP.low);
  });

  it("walkers go round their route on their own side, standers stand at their spot doing something", () => {
    const sim = armedSim({ seed: 6, crowd: "high" });
    teleportPlayer(sim, DEPTAK, 0);
    run(sim, 2);
    const walkers = residents(sim, S7).filter((r) => r.passerby?.lane);
    const standers = residents(sim, S7).filter((r) => !r.passerby?.lane);
    expect(walkers.length).toBeGreaterThan(4);
    expect(standers.length).toBeGreaterThan(0);
    // The way each one walks, summed second by second: routes bend round the furniture and turn at their ends.
    const walked = walkers.map(() => 0);
    let last = walkers.map((w) => ({ ...w.position }));
    for (let s = 0; s < 10; s++) {
      run(sim, SIM_HZ);
      walkers.forEach((w, i) => (walked[i]! += flat(w.position, last[i]!)));
      last = walkers.map((w) => ({ ...w.position }));
    }
    walkers.forEach((w, i) => {
      // About ten metres in ten seconds, still on the route (unless someone was in the way).
      expect(walked[i]).toBeGreaterThan(6);
      const lane = CROWD_LANES.find((l) => l.id === w.passerby!.lane!.lane)!;
      const t = laneTarget(lane, w.passerby!.lane!, sim.clock, w.passerby!.lane!.avoid);
      expect(flat(w.position, t)).toBeLessThan(1.2);
      expect(w.activity).toBeUndefined();
    });
    for (const s of standers) {
      expect(flat(s.position, s.passerby!.goal)).toBeLessThan(0.3);
      expect(s.activity).toBe(s.passerby!.activity);
    }
    expect(LANE_HALF_GAP).toBeGreaterThan(0.2);
    // Left 2.5 m behind its place, short of going back to the route (3 m), each hurries after it at 1.6 of its pace, no faster.
    for (const w of walkers) {
      const walk = w.passerby!.lane!;
      const t = laneTarget(CROWD_LANES.find((l) => l.id === walk.lane)!, walk, sim.clock, walk.avoid);
      w.position = { x: t.x - 2.5 * t.tx, y: w.position.y, z: t.z - 2.5 * t.tz };
    }
    sim.step();
    for (const w of walkers) expect(Math.hypot(w.velocity!.x, w.velocity!.z) / w.passerby!.lane!.speed).toBeCloseTo(1.6, 6);
  });

  describe("a shot", () => {
    // One run over four tests, each playing it on from where the last left it, or from the start on its own or when the
    // run is already past it (the whole in one took 93% of 20 s in CI). Measured: all calm within 8 s, all back on their
    // routes within 16 s.
    const scene = () => {
      const sim = armedSim({ seed: 8, crowd: "high" });
      teleportPlayer(sim, DEPTAK, Math.PI / 2);
      run(sim, 2);
      const reacted: DomainEvents["CrowdReacted"][] = [];
      sim.bus.on("CrowdReacted", (e) => reacted.push(e));
      sim.player()!.pitch = -0.6;
      sim.step(input({ fire: true }));
      run(sim, 2);
      // The shooter walks off, so nobody stays pinned down by a gun pointed at them.
      teleportPlayer(sim, ground(266, -73), -Math.PI / 2);
      return { sim, reacted, played: 0 };
    };
    let shot: ReturnType<typeof scene> | undefined;
    const after = (seconds: number) => {
      if (!shot || shot.played > seconds) shot = scene();
      run(shot.sim, (seconds - shot.played) * SIM_HZ);
      shot.played = seconds;
      return shot;
    };

    it("sends them running", () => {
      const { sim, reacted } = after(0);
      const near = residents(sim, S7).filter((r) => flat(r.position, DEPTAK) < 15);
      expect(near.length).toBeGreaterThan(0);
      const ids = residentIds(sim);
      expect(reacted.some((e) => ids.has(e.entityId))).toBe(true);
      expect(near.some((r) => r.civilian?.crowd?.state !== "calm")).toBe(true);
    });

    it("leaves them calm again 10 s later", () => {
      const { sim } = after(10);
      const all = residents(sim, S7);
      expect(all.length).toBeGreaterThan(0);
      for (const r of all) expect(r.civilian?.crowd?.state ?? "calm").toBe("calm");
    });

    // On them at 20 s, and still at 40 s: a walker a little too slow falls behind its place only by then.
    it.each([
      ["back on their routes", 20],
      ["carrying on along them", 40],
    ] as const)("has them %s %i s later", (_, seconds) => {
      const { sim } = after(seconds);
      let walking = 0;
      for (const r of residents(sim, S7)) {
        expect(r.civilian?.crowd?.state ?? "calm").toBe("calm");
        const w = r.passerby!.lane;
        if (!w) continue;
        walking++;
        const lane = CROWD_LANES.find((l) => l.id === w.lane)!;
        expect(flat(r.position, laneTarget(lane, w, sim.clock, w.avoid))).toBeLessThan(1.2);
      }
      expect(walking).toBeGreaterThan(0);
    });
  });

  it("thins out by the hour, and nobody leaves or comes where the player is looking", () => {
    const sim = armedSim({ seed: 2, crowd: "high" });
    skipTo(sim, hm(15));
    teleportPlayer(sim, w3(2588, 0, 425), Math.PI);
    run(sim, 5);
    const day = residents(sim, DOCKS).length;
    expect(day).toBeGreaterThan(3);
    skipTo(sim, hm(23));
    run(sim, 2 * SIM_HZ);
    expect(residents(sim, DOCKS).length).toBeLessThan(day);
    // Far from anyone's eyes they are all gone after a while.
    teleportPlayer(sim, w3(2530, 0, 394), 0);
    run(sim, 2 * SIM_HZ);
    expect(residents(sim, DOCKS)).toHaveLength(0);
  });

  it("comes with a chunk loaded again by day that was empty at its hour when last in (B3c6d1, v1594)", () => {
    // The docks at 21:00, empty at that hour; she walks off till they stream out, waits for 10:00 and comes back.
    const b = WORLD_CHUNKS.find((c) => c.id === DOCKS)!.bounds;
    const docks = ground((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2, 0.05);
    const sim = armedSim({ seed: 21, crowd: "high" });
    teleportPlayer(sim, docks, 0);
    run(sim, 40);
    expect([sim.streamer.isLoaded(DOCKS), residents(sim, DOCKS).length]).toEqual([true, 0]);
    teleportPlayer(sim, DEPTAK, 0);
    run(sim, 40);
    expect(sim.streamer.isLoaded(DOCKS)).toBe(false);
    skipTo(sim, hm(10));
    teleportPlayer(sim, docks, 0);
    sim.step();
    // Fresh again: its crowd comes with it at once, in view too, not a look at a time out of sight.
    expect(sim.streamer.isLoaded(DOCKS)).toBe(true);
    expect(residents(sim, DOCKS).length).toBeGreaterThan(10);
  });

  it("does not change the saved state: same hash with and without, out of the save, back after a load", () => {
    const frames = (sim: Simulation) => {
      for (let i = 0; i < 20 * SIM_HZ; i++) sim.step(input({ moveZ: 1, lookYaw: i % 200 < 100 ? 0.003 : -0.003, fire: i % 90 === 0 }));
    };
    const plain = armedSim({ seed: 31 });
    const busy = armedSim({ seed: 31, crowd: "high" });
    teleportPlayer(plain, DEPTAK);
    teleportPlayer(busy, DEPTAK);
    frames(plain);
    frames(busy);
    expect(residents(busy).length).toBeGreaterThan(5);
    expect(hash(busy)).toBe(hash(plain));
    const snap = roundTrip(busy.snapshot(null, "t", ""));
    const saved = JSON.stringify(snap);
    for (const r of residents(busy)) expect(saved).not.toContain(`${r.id}`);
    const loaded = Simulation.fromSnapshot(snap, undefined, "high");
    loaded.step();
    busy.step();
    expect(residents(loaded).map((r) => r.id)).toEqual(residents(busy).map((r) => r.id));
  });

  it("residents by the Neon Koi door never open it", () => {
    const sim = armedSim({ seed: 3, crowd: "high" });
    teleportPlayer(sim, DEPTAK, 0);
    run(sim, 2);
    const r = residents(sim, S7).find((e) => e.passerby?.lane)!;
    // Hold one in the doorway's sensor for a while.
    for (let i = 0; i < 60; i++) {
      r.position = koiPoint(6.2, 0, 1.5);
      sim.step();
    }
    const door = [...sim.world].find((e) => e.door?.door === "door:neon-koi");
    expect(door).toBeDefined();
    expect(door?.door?.open ?? 0).toBe(0);
    expect(byKey(sim, "player")).toBeDefined();
  });
});
