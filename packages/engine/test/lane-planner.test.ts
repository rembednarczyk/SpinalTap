import type { RenderPort } from "@seki/core";
import { type SceneryItem, ScenerySync, WORLD_SCENERY, WORLD_SCENERY_CATALOG, groundY, surfaceY, tierOf } from "@seki/sim";
import { LUBLIN_CHUNKS } from "@seki/sim/lublin";
import { afterEach, describe, expect, it } from "vitest";
import { planDroneLanes } from "../src/renderer/drones/drone-lanes";
import { droneWorldOf, streetAxes } from "../src/renderer/drones/drone-world";
import { type HeldChunks, type LanePlan, LanePlanner } from "../src/renderer/drones/lane-planner";
import { PATROL_ALTITUDE, PATROL_BOB } from "../src/renderer/drones/patrol-flight";
import { MARGIN, planPatrolLanes } from "../src/renderer/drones/patrol-lanes";
import { drawnPavingOf } from "../src/renderer/drones/patrol-paving";
import { PATROL_STREETS, patrolWorldOf, quietAt } from "../src/renderer/drones/patrol-world";
import { cablePoint } from "../src/renderer/mapcity/canyon-plan";
import { STREET_CABLES } from "../src/renderer/mapcity/lantern-lines";
import { CURTAIN_ROWS } from "../src/renderer/mapcity/neon-curtain";
import { HeldScenery } from "../src/renderer/scenery-held";
import { type LublinTables, lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";

/**
 * The drones' and the low patrols' lanes per chunk (ADR-0115 C1): planned from the chunks the renderer holds, the same
 * lanes as the whole city's scenery cut to those chunks, whatever way the chunks came in, in slices of the frames.
 */

const START = { x: 319.6, z: -64.9 };
const CITY = lublinTables();
afterEach(() => setLublinTables(CITY));
const NABRZEZE = { x: 2690, z: 100 };

/** A port that holds the scenery's chunks as the map city does. */
const heldPort = (held: HeldScenery): RenderPort =>
  ({
    spawn: (id) => held.spawn(id),
    despawn: (id) => held.despawn(id),
  }) as Partial<RenderPort> as RenderPort;

/** The whole city's scenery cut to the chunks of each ring, in its order, and the lanes planned from it at once. */
const cutPlan = (far: readonly string[], near: readonly string[]) => {
  const rings = { far: new Set(far), near: new Set(near) };
  const items = WORLD_SCENERY.map((s, i) => ({ s, i })).filter(({ s }) => rings[tierOf(s)].has(s.chunk));
  const ids = new Map<SceneryItem, number>();
  for (const c of WORLD_SCENERY_CATALOG.chunks()) for (const t of ["far", "near"] as const) WORLD_SCENERY_CATALOG.itemsOf(c.id, t).forEach((s, i) => ids.set(s, WORLD_SCENERY_CATALOG.viewId(c.id, t, i)));
  const views = items.map(({ s }) => s);
  const of = (set: ReadonlySet<string>) => LUBLIN_CHUNKS.filter((c) => set.has(c.id));
  const droneLanes = planDroneLanes(droneWorldOf(views, streetAxes(of(rings.far)), groundY));
  const patrol = patrolWorldOf(views, streetAxes(of(rings.near), PATROL_STREETS), groundY, quietAt, drawnPavingOf(views, groundY, surfaceY), (i) => ids.get(views[i]!) ?? null);
  return { droneLanes, patrolLanes: planPatrolLanes(patrol, droneLanes) };
};

const lanesOf = (p: LanePlan | null) => ({ droneLanes: p?.droneLanes ?? [], patrolLanes: p?.patrolLanes ?? [] });

/** The chunks held, set by hand. */
const handHeld = (far: readonly string[], near: readonly string[]): HeldChunks & { set(far: readonly string[], near: readonly string[]): void } => {
  let rings = { far, near };
  let version = 0;
  return {
    catalog: WORLD_SCENERY_CATALOG,
    get version() {
      return version;
    },
    chunks: (tier) => rings[tier],
    set(f, n) {
      rings = { far: f, near: n };
      version++;
    },
  };
};

describe("the drones' and the patrols' lanes per chunk (ADR-0115 C1)", () => {
  let atStart: LanePlan | null = null;

  it("plans at the start the lanes of the whole city cut to her rings, the whole city's lanes today", () => {
    const held = new HeldScenery();
    new ScenerySync(heldPort(held), WORLD_SCENERY_CATALOG).sync(START, []);
    // All but the Nabrzeże's four chunks in the far ring, and but three of Podzamcze's in the near one (ADR-0115 commit 4);
    // Podwale's four in both since 17.12 (ADR-0114), Niecała's six in the far ring and five in the near one since 18.12,
    // Chopina's four in both since 18.12.
    expect(held.chunks("far")).toHaveLength(39);
    expect(held.chunks("near")).toHaveLength(35);
    const planner = new LanePlanner({ held });
    planner.run(Infinity);
    atStart = planner.plan;
    expect(atStart!.droneLanes.length).toBeGreaterThanOrEqual(20);
    expect(atStart!.patrolLanes.length).toBeGreaterThanOrEqual(5);
    expect(lanesOf(atStart)).toEqual(cutPlan(held.chunks("far"), held.chunks("near")));
    // The Nabrzeże's chunks have no lanes: the whole city plans the same ones (as before ADR-0115 C1).
    const all = WORLD_SCENERY_CATALOG.chunks().map((c) => c.id);
    expect(lanesOf(atStart)).toEqual(cutPlan(all, all));
  });

  it("cuts no patrol's lane with the full look's curtains (ADR-0143 P3b-2): as many as without them, the eastern deptak's rising over its three rows and on over the fans of lanterns (P3b-3)", () => {
    const held = new HeldScenery();
    new ScenerySync(heldPort(held), WORLD_SCENERY_CATALOG).sync(START, []);
    const planner = new LanePlanner({ held, facades: true });
    planner.run(Infinity);
    const [today, full] = [atStart!.patrolLanes, planner.plan!.patrolLanes];
    expect(full).toHaveLength(today.length);
    // Every lane where it was; the one that chance's cables cut short at the crossing flies on over the fixed fans.
    full.forEach((l, i) => expect(l.points.slice(0, today[i]!.points.length)).toEqual(today[i]!.points));
    expect(full.filter((l, i) => l.points.length > today[i]!.points.length)).toHaveLength(1);
    const ends = (l: (typeof full)[number]) => [l.points[0]!, l.points.at(-1)!].map((p) => Math.round(p.x));
    const lifted = full.filter((l) => l.lifts);
    expect(lifted.map(ends)).toEqual([[435, 336]]);
    expect(today.some((l) => l.lifts)).toBe(false);
    // Over every one of the three its foot at its lowest is over the line they hang from, and no more than a hand over the margin.
    const lane = lifted[0]!;
    const east = CURTAIN_ROWS.filter(({ at }) => at.x > 371);
    expect(east).toHaveLength(3);
    for (const { at, high } of east) {
      const i = lane.points.findIndex((p) => p.x <= at.x);
      const [p, q] = [lane.points[i - 1]!, lane.points[i]!];
      const t = (p.x - at.x) / (p.x - q.x);
      const foot = (k: number) => lane.grounds[k]! + lane.lifts![k]! + PATROL_ALTITUDE - PATROL_BOB;
      const line = surfaceY(at.x, at.z) + high;
      expect(foot(i - 1) + (foot(i) - foot(i - 1)) * t - line, `${at.x}`).toBeGreaterThan(MARGIN - 0.1);
      expect(foot(i - 1) + (foot(i) - foot(i - 1)) * t - line, `${at.x}`).toBeLessThan(MARGIN + 0.45);
    }
    // And over every fixed cable it crosses, its foot at its lowest stays the margin clear.
    let crossed = 0;
    for (const c of STREET_CABLES) for (let k = 0; k + 1 < lane.points.length; k++) {
      const [p, q] = [lane.points[k]!, lane.points[k + 1]!];
      const side = (r: { x: number; z: number }) => (c.b.x - c.a.x) * (r.z - c.a.z) - (c.b.z - c.a.z) * (r.x - c.a.x);
      if (side(p) * side(q) > 0) continue;
      const t = side(p) / (side(p) - side(q));
      const at = { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t };
      const u = ((at.x - c.a.x) * (c.b.x - c.a.x) + (at.z - c.a.z) * (c.b.z - c.a.z)) / ((c.b.x - c.a.x) ** 2 + (c.b.z - c.a.z) ** 2);
      if (u < 0 || u > 1) continue;
      crossed++;
      const foot = (i: number) => lane.grounds[i]! + (lane.lifts![i] ?? 0) + PATROL_ALTITUDE - PATROL_BOB;
      expect(foot(k) + (foot(k + 1) - foot(k)) * t - cablePoint(c, u).y, `${at.x}`).toBeGreaterThan(MARGIN - 0.1);
    }
    expect(crossed).toBeGreaterThan(10);
  });

  it("plans the same lanes after the metro to Nabrzeże and back, the chunks coming in by two a sync, as at the start", () => {
    const held = new HeldScenery();
    const sync = new ScenerySync(heldPort(held), WORLD_SCENERY_CATALOG);
    const planner = new LanePlanner({ held });
    const leg = (at: { x: number; z: number }) => {
      // A slice of a millisecond a sync: the plans start over as the chunks come in, and are done after. The chunks come in
      // by two a sync till a sync brings none: for the start's 39 far and 35 near chunks since
      // Niecała and Chopina (ADR-0114). A fixed count fell short with each district added (30 syncs, 28 needed since Podwale; G-1547).
      for (let f = 0, seen = -1; seen !== held.version && f < 100; f++) {
        seen = held.version;
        sync.sync(at, []);
        planner.run(1);
      }
      planner.run(Infinity);
      return planner.plan;
    };
    leg(START);
    const there = leg(NABRZEZE);
    expect(lanesOf(there)).toEqual(cutPlan(held.chunks("far"), held.chunks("near")));
    expect(held.chunks("far")).not.toContain("krakowskie-0-0");
    const back = leg(START);
    expect(lanesOf(back)).toEqual(lanesOf(atStart));
  });

  it("keeps the patrols clear of the full look's curtains with it alone (ADR-0143 P3b-2): of the rows down the deptak as they hang", () => {
    const chunks = [...new Set(WORLD_SCENERY.filter((s) => CURTAIN_ROWS.some(({ at }) => Math.hypot(s.at.x - at.x, s.at.z - at.z) < 25)).map((s) => s.chunk))];
    const boxes = (facades?: boolean) => {
      const planner = new LanePlanner({ held: handHeld(chunks, chunks), ...(facades === undefined ? {} : { facades }) });
      planner.run(Infinity);
      return planner.plan!.patrols.air.prisms.map((p) => ({ x: p.ring.reduce((s, q) => s + q.x / p.ring.length, 0), z: p.ring.reduce((s, q) => s + q.z / p.ring.length, 0), high: p.top - p.bottom, top: p.top }));
    };
    const rows = (ps: ReturnType<typeof boxes>) => CURTAIN_ROWS.filter(({ at }) => ps.some((p) => Math.hypot(p.x - at.x, p.z - at.z) < 3 && p.high < 7)).length;
    const [today, off, full] = [boxes(), boxes(false), boxes(true)];
    expect(today).toEqual(off);
    expect(rows(full)).toBeGreaterThan(rows(off) + 1);
  });

  it("plans in slices: the last plan flies on till the next is done, at least a step a frame", () => {
    const held = handHeld(["stare-miasto-0-0", "stare-miasto-1-0"], ["stare-miasto-0-0"]);
    let t = 0;
    const planner = new LanePlanner({ held, now: () => t++ });
    planner.run(Infinity);
    const first = planner.plan;
    expect(first!.patrolLanes.length).toBeGreaterThan(0);
    held.set(["stare-miasto-0-0", "stare-miasto-1-0"], ["stare-miasto-0-0", "stare-miasto-1-0"]);
    let frames = 0;
    do {
      planner.run(0);
      frames++;
      if (planner.planning) expect(planner.plan).toBe(first);
    } while (planner.planning);
    expect(frames).toBeGreaterThan(10);
    // The near ring alone changed: the canyon drones keep their world and lanes, the patrols plan again.
    expect(planner.plan!.drones).toBe(first!.drones);
    expect(planner.plan!.patrols).not.toBe(first!.patrols);
    const atOnce = new LanePlanner({ held });
    atOnce.run(Infinity);
    expect(lanesOf(planner.plan)).toEqual(lanesOf(atOnce.plan));
  });

  it("plans nothing with no chunk held, and no patrols' lanes with no street of the near ring", () => {
    const held = handHeld([], []);
    const planner = new LanePlanner({ held });
    planner.run(Infinity);
    expect(planner.plan).toBeNull();
    held.set(["stare-miasto-0-0"], []);
    planner.run(Infinity);
    expect(planner.plan!.patrolLanes).toEqual([]);
    expect(planner.plan!.patrols.axes).toEqual([]);
  });

  it("takes the last plan again when the renderer holds its chunks again (a new game clears it and syncs the same rings)", () => {
    const held = handHeld(["stare-miasto-0-0"], ["stare-miasto-0-0"]);
    const planner = new LanePlanner({ held });
    planner.run(Infinity);
    const plan = planner.plan;
    held.set([], []);
    planner.run(0);
    expect(planner.plan).toBeNull();
    held.set(["stare-miasto-0-0"], ["stare-miasto-0-0"]);
    planner.run(0);
    expect(planner.planning).toBe(false);
    expect(planner.plan).toBe(plan);
  });

  /** The tables with the content round `out` not in (a tile it reads not yet), and the tile coming in. */
  const outTill = (out: string) => {
    let entered = 0;
    let missed = 0;
    const tables: LublinTables = { ...CITY, holdsChunk: (id) => entered > 0 || id !== out || (missed++, false), entered: () => entered };
    setLublinTables(tables);
    return { missed: () => missed, enter: () => void entered++ };
  };
  const SM = "stare-miasto-0-0";
  const fromScratch = (held: HeldChunks) => {
    const p = new LanePlanner({ held });
    p.run(Infinity);
    return lanesOf(p.plan);
  };

  it("plans again once a tile comes in under ground it planned without, the rings the same, as a planner from scratch (G-1278)", () => {
    // The chunk's tile is in, a tile its content reads not yet (`holdsChunk`): its ground gives no lane's sample (`pointHeld`).
    const tile = outTill(SM);
    const held = handHeld([SM], [SM]);
    const planner = new LanePlanner({ held });
    planner.run(Infinity);
    const short = lanesOf(planner.plan);
    // The near ring alone changes: the canyon of the plan before, over the same ground.
    held.set([SM], []);
    planner.run(Infinity);
    tile.enter();
    planner.run(Infinity);
    expect(lanesOf(planner.plan).droneLanes).not.toEqual(short.droneLanes);
    expect(lanesOf(planner.plan)).toEqual(fromScratch(held));
  });

  it("plans again a plan kept over ground without its content and one on its way once the tile comes in (G-1278)", () => {
    // A new game clears the renderer and holds the same rings again, the plan kept taken; then the tile comes in.
    let tile = outTill(SM);
    const held = handHeld([SM], [SM]);
    const kept = new LanePlanner({ held });
    kept.run(Infinity);
    const short = kept.plan;
    const misses = tile.missed();
    held.set([], []);
    kept.run(Infinity);
    held.set([SM], [SM]);
    kept.run(0);
    expect(kept.plan).toBe(short);
    tile.enter();
    kept.run(Infinity);
    const whole = fromScratch(held);
    expect(lanesOf(kept.plan)).toEqual(whole);
    // The tile comes in while the renderer is cleared: the plan kept is not taken again.
    tile = outTill(SM);
    const cleared = new LanePlanner({ held });
    cleared.run(Infinity);
    held.set([], []);
    cleared.run(Infinity);
    tile.enter();
    cleared.run(Infinity);
    held.set([SM], [SM]);
    cleared.run(Infinity);
    expect(lanesOf(cleared.plan)).toEqual(whole);
    // The tile comes in halfway through the samples without it, the job on its way in slices (the canyon's lanes).
    tile = outTill(SM);
    const sliced = new LanePlanner({ held, now: () => 0 });
    do sliced.run(0);
    while (tile.missed() < misses / 2);
    expect(sliced.planning).toBe(true);
    tile.enter();
    sliced.run(Infinity);
    expect(lanesOf(sliced.plan)).toEqual(whole);
  });
});
