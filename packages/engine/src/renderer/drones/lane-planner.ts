import type { EntityId, ViewDescriptor, Vec3 } from "@seki/core";
import { type SceneryCatalog, type SceneryTier, groundY, surfaceY } from "@seki/sim";
import { LUBLIN_CHUNKS, type LublinChunkData, tilesLeftCheck } from "@seki/sim/lublin";
import { pointHeld } from "../mapcity/map-reach";
import { type DroneLane, type DroneWorld, droneLaneSteps } from "./drone-lanes";
import { type DroneParts, droneParts, streetAxes } from "./drone-world";
import { type PatrolWorld, patrolLaneSteps } from "./patrol-lanes";
import type { PatrolLane } from "./patrol-flight";
import { drawnPavingSteps } from "./patrol-paving";
import { PATROL_STREETS, patrolWorldSteps, quietAt } from "./patrol-world";
import type { Steps } from "./plan-steps";

/** The lanes planned from the chunks held: the canyon drones' world and lanes and the low patrols'. */
export interface LanePlan {
  readonly drones: DroneWorld;
  readonly droneLanes: readonly DroneLane[];
  readonly patrols: PatrolWorld;
  readonly patrolLanes: readonly PatrolLane[];
}

/** What the planner reads: the chunks the renderer holds per ring (`HeldScenery`) and their views. */
export interface HeldChunks {
  readonly catalog: SceneryCatalog;
  /** Moves whenever a chunk × ring comes in or goes out. */
  readonly version: number;
  /** The chunks held in a ring, in the table's order. */
  chunks(tier: SceneryTier): readonly string[];
}

export interface LanePlannerDeps {
  readonly held: HeldChunks;
  /** A chunk's map data (its streets' axes); Lublin's by default. */
  readonly chunk?: (id: string) => LublinChunkData | undefined;
  readonly groundAt?: (x: number, z: number) => number | null;
  /** Milliseconds for the slices (tests); `performance.now` by default. */
  readonly now?: () => number;
}

type Item = { readonly view: ViewDescriptor; readonly at: Vec3 };

/** The drones' lanes kept while the far ring stays (the patrols' plan again with the near one). */
interface Canyon {
  readonly key: string;
  readonly world: DroneWorld;
  readonly lanes: readonly DroneLane[];
}

let lublin: ReadonlyMap<string, LublinChunkData> | null = null;
/** Lublin's chunk by id, its streets' axes (the map data, not the scenery). */
const lublinChunk = (id: string): LublinChunkData | undefined => (lublin ??= new Map(LUBLIN_CHUNKS.map((c) => [c.id, c]))).get(id);

/**
 * The drones' and the low patrols' lanes over the chunks the renderer holds (ADR-0115 C1, point 5), not the whole
 * city: the canyon drones over the far ring's chunks (buildings, the street's surfaces, the streets' axes), the low
 * patrols over the near ring's streets, with the far ring's buildings and the near ring's furniture round them. When a
 * chunk × ring comes in or goes out the lanes are planned again as a job of steps, in a slice of each frame (`run`), and
 * the lanes planned before keep flying till it is done; behind the loading screen, in the reference frame and in a game
 * stepped by hand the slice is endless and the plan is there in the first frame. A chunk's views give the same parts
 * whenever it comes in, and the world is put together in the table's order, so the lanes hang on the chunks held, not
 * on the order they came in. The last plan is kept with its chunks: a new game clears the renderer and its first sync
 * holds the same chunks again, planned already.
 * Pattern: Unreal World Partition (cells round the streaming source, a time limit a frame), Spatial Partition and
 * Update Method (Nystrom, "Game Programming Patterns"). Unlike World Partition the lanes are not split per cell: a lane
 * runs along a street through chunks, so the job plans the lanes of all the chunks held again.
 */
export class LanePlanner {
  private planned: LanePlan | null = null;
  private job: Steps<LanePlan | null> | null = null;
  private seen = -1;
  /** The chunks of each ring the plan or the job on its way is for. */
  private wanted = "";
  /** The last plan with chunks held, by them: a new game clears the renderer and holds the same chunks again. */
  private kept: { readonly key: string; readonly plan: LanePlan } | null = null;
  private canyon: Canyon | null = null;
  private readonly parts = new Map<string, DroneParts>();
  private readonly now: () => number;
  /**
   * Lets go of what was made over a chunk whose content is not what it was made of: a tile left since (ADR-0115 B3c8c,
   * its own or one its content reads, also one back by now): the chunk's parts, the canyon and the plan kept over it.
   * A plan of the rings held, or one on its way, over such a chunk is planned again, though the rings did not change
   * (B3c8d, v1694: a tile read left and came back between two runs).
   */
  private readonly tilesLeft = tilesLeftCheck((kept) => {
    const over = (key: string) => key.split(/[ |]/).every((c) => c === "" || kept?.(c));
    for (const c of this.parts.keys()) if (!kept?.(c)) this.parts.delete(c);
    if (this.canyon && !over(this.canyon.key)) this.canyon = null;
    if (this.kept && !over(this.kept.key)) this.kept = null;
    if (!over(this.wanted)) {
      this.wanted = "";
      this.seen = -1;
      this.job = null;
    }
  });

  /**
   * The ground under a lane's point (B3c8d, v1706): Lublin's where the content round it is in (`pointHeld`), else none,
   * as off the map. A street of a far chunk runs on past the rings into a chunk whose tile is in only as one the ring's
   * content reads, without the tiles its own ground reads (from W-3's bridge, a Podzamcze street into ground that reads
   * Grodzka's `2_-1`). The lane's samples there are off it over the whole city too, so the lanes are the city's (test).
   */
  private readonly ground = (x: number, z: number): number | null => (this.deps.groundAt ? this.deps.groundAt(x, z) : pointHeld(x, z) ? groundY(x, z) : null);

  constructor(private readonly deps: LanePlannerDeps) {
    this.now = deps.now ?? (() => performance.now());
  }

  /** The lanes planned last, null before the first plan or with no chunk held. */
  get plan(): LanePlan | null {
    return this.planned;
  }

  /** True while a plan is on its way (the chunks held changed). */
  get planning(): boolean {
    return this.job !== null;
  }

  /** Plans again once the chunks held changed, in `slice` ms of the frame (at least a step; endless: at once). */
  run(slice: number): void {
    this.tilesLeft();
    const { held } = this.deps;
    if (held.version !== this.seen) {
      this.seen = held.version;
      const far = held.chunks("far");
      const near = held.chunks("near");
      const key = `${far.join(" ")}|${near.join(" ")}`;
      if (key !== this.wanted) {
        this.wanted = key;
        const kept = this.kept?.key === key ? this.kept.plan : null;
        if (kept) this.planned = kept;
        this.job = kept ? null : this.steps(far, near);
      }
    }
    if (!this.job) return;
    const end = this.now() + slice;
    do {
      const r = this.job.next();
      if (r.done) {
        this.planned = r.value;
        if (r.value) this.kept = { key: this.wanted, plan: r.value };
        this.job = null;
        return;
      }
    } while (this.now() < end);
  }

  private *steps(far: readonly string[], near: readonly string[]): Steps<LanePlan | null> {
    if (far.length === 0) return null;
    const canyon = yield* this.canyonSteps(far);
    const { catalog } = this.deps.held;
    const groundAt = this.ground;
    // The far ring's buildings and surfaces and the near ring's furniture, by chunk in the table's order, under their ids.
    const items: Item[] = [];
    const ids: EntityId[] = [];
    const add = (chunk: string, tier: SceneryTier) => catalog.itemsOf(chunk, tier).forEach((s, i) => (items.push(s), ids.push(catalog.viewId(chunk, tier, i))));
    for (const c of far) add(c, "far");
    for (const c of near) add(c, "near");
    const paving = yield* drawnPavingSteps(items, groundY, surfaceY);
    const world = yield* patrolWorldSteps(items, streetAxes(this.data(near), PATROL_STREETS), groundAt, quietAt, paving, (i) => ids[i] ?? null);
    const lanes = yield* patrolLaneSteps(world, canyon.lanes);
    return { drones: canyon.world, droneLanes: canyon.lanes, patrols: world, patrolLanes: lanes };
  }

  /** The canyon drones' world and lanes over the far ring; those of the last plan when it holds the same chunks. */
  private *canyonSteps(far: readonly string[]): Steps<Canyon> {
    const key = far.join("|");
    if (this.canyon?.key === key) return this.canyon;
    const buildings: DroneParts["buildings"][number][] = [];
    const roads: DroneParts["roads"][number][] = [];
    for (const c of far) {
      let p = this.parts.get(c);
      if (!p) {
        this.parts.set(c, (p = droneParts(this.deps.held.catalog.itemsOf(c, "far"))));
        yield;
      }
      buildings.push(...p.buildings);
      roads.push(...p.roads);
    }
    const world: DroneWorld = { axes: streetAxes(this.data(far)), roads, buildings, groundAt: this.ground };
    const lanes = yield* droneLaneSteps(world);
    return (this.canyon = { key, world, lanes });
  }

  private data(chunks: readonly string[]): LublinChunkData[] {
    const of = this.deps.chunk ?? lublinChunk;
    return chunks.flatMap((c) => of(c) ?? []);
  }
}
