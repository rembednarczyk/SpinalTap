/**
 * The hot content memories of `pnpm bench:memo` (ADR-0122 P7), from the reviews v1667 and v1669:
 * one call each, on cells and chunks the game reads every frame. A case names the sim exports it
 * uses (`path#symbol`, path under `packages/sim/src`) and makes the call from them; the probe
 * loads them in each tree, so a ref that lacks one gets `brak` for that case, not a failed run.
 */

/** A sim export by `path#symbol`; throws where the tree lacks it. */
export type Get = (use: string) => unknown;

export interface MemoCase {
  readonly name: string;
  readonly uses: readonly string[];
  /** The call for the k-th iteration; returns a number the probe adds up, so nothing is dead code. */
  readonly make: (get: Get) => (k: number) => number;
}

/** Chunks of the centre, the riverside and the old town (v1667, v1669). */
export const MEMO_CHUNKS = ["krakowskie-1-1", "krakowskie-1-0", "nabrzeze-1-1", "stare-miasto-1-1"] as const;

interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}
interface Chunk {
  readonly id: string;
  readonly bounds: Bounds;
  readonly buildings: readonly unknown[];
}
interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const TABLES = "content/lublin/tile-slot#lublinTables";

const chunksOf = (get: Get): Chunk[] => {
  const all = (get(TABLES) as () => { readonly chunks: readonly Chunk[] })().chunks;
  return MEMO_CHUNKS.map((id) => {
    const c = all.find((k) => k.id === id);
    if (!c) throw new Error(`no chunk ${id}`);
    return c;
  });
};

/** 16 points, 4 a chunk, spread inside it (v1669). */
const pointsOf = (get: Get): { readonly x: number; readonly z: number }[] =>
  chunksOf(get).flatMap((c) => [0, 1, 2, 3].map((i) => ({ x: c.bounds.minX + 7 + i * 13, z: c.bounds.minZ + 11 + i * 9 })));

const centre = (c: Chunk): { readonly x: number; readonly z: number } => ({ x: (c.bounds.minX + c.bounds.maxX) / 2, z: (c.bounds.minZ + c.bounds.maxZ) / 2 });

type ById<T> = Readonly<Record<string, T>>;

export const MEMO_CASES: readonly MemoCase[] = [
  {
    name: "perChunk trafienie",
    uses: ["content/lublin/chunk-reach#perChunk", TABLES],
    make: (get) => {
      const c = chunksOf(get)[0]!;
      const pc = (get("content/lublin/chunk-reach#perChunk") as <T>(f: (c: Chunk) => T) => (c: Chunk) => T)((k) => k.buildings.length);
      return () => pc(c);
    },
  },
  {
    name: "surfacesAt z komórki",
    uses: ["content/lublin/surfaces#surfacesAt", TABLES],
    make: (get) => {
      const { x, z } = centre(chunksOf(get)[0]!);
      const at = get("content/lublin/surfaces#surfacesAt") as (x: number, z: number) => readonly unknown[];
      return () => at(x, z).length;
    },
  },
  {
    name: "parkedCarsOf",
    uses: ["content/parked-cars#parkedCarsOf", TABLES],
    make: (get) => {
      const id = chunksOf(get)[0]!.id;
      const of = get("content/parked-cars#parkedCarsOf") as (chunk: string) => readonly unknown[];
      return () => of(id).length;
    },
  },
  {
    name: "SHAPED_TERRAIN.get",
    uses: ["content/lublin/terrain#SHAPED_TERRAIN", TABLES],
    make: (get) => {
      const id = chunksOf(get)[0]!.id;
      const map = get("content/lublin/terrain#SHAPED_TERRAIN") as ReadonlyMap<string, unknown>;
      return () => (map.get(id) ? 1 : 0);
    },
  },
  {
    name: "WORLD_CHUNKS.props",
    uses: ["content/world-map#WORLD_CHUNKS", TABLES],
    make: (get) => {
      const id = chunksOf(get)[0]!.id;
      const wc = (get("content/world-map#WORLD_CHUNKS") as readonly { readonly id: string; readonly props?: readonly unknown[] }[]).find((k) => k.id === id);
      if (!wc) throw new Error(`no world chunk ${id}`);
      return () => wc.props?.length ?? 0;
    },
  },
  {
    name: "CROWD_CHUNKS[id]",
    uses: ["content/crowd#CROWD_CHUNKS"],
    make: (get) => {
      const crowd = get("content/crowd#CROWD_CHUNKS") as ById<unknown>;
      return (k) => (crowd[MEMO_CHUNKS[k & 3]!] ? 1 : 0);
    },
  },
  {
    name: "WORLD_STREET_PROPS[id]",
    uses: ["content/street-props#WORLD_STREET_PROPS"],
    make: (get) => {
      const props = get("content/street-props#WORLD_STREET_PROPS") as ById<readonly unknown[] | undefined>;
      return (k) => props[MEMO_CHUNKS[k & 3]!]?.length ?? 0;
    },
  },
  {
    name: "leniwe punkty x+y+z",
    uses: ["content/crowd-spots#crowdSpotsOf", "content/activity-spots#activitySpotsOf"],
    make: (get) => {
      const crowd = get("content/crowd-spots#crowdSpotsOf") as (chunk: string) => readonly object[];
      const activity = get("content/activity-spots#activitySpotsOf") as (chunk: string) => readonly object[];
      const spots = MEMO_CHUNKS.flatMap((id) => [...crowd(id), ...activity(id)]);
      // The spots themselves and every point field in them (a spot's `at`, a seat, a queue).
      const inner = spots.flatMap((s) => Object.values(s).filter((v): v is object => typeof v === "object" && v !== null && "x" in v));
      const all = [...spots, ...inner].filter((p): p is Point => typeof (p as Partial<Point>).x === "number");
      if (all.length === 0) throw new Error("no lazy points");
      return (k) => {
        const p = all[k % all.length]!;
        return p.x + p.y + p.z;
      };
    },
  },
  {
    name: "footGroundAt",
    uses: ["world/vehicle/foot-zones#footGroundAt", TABLES],
    make: (get) => {
      const pts = pointsOf(get);
      const at = get("world/vehicle/foot-zones#footGroundAt") as (x: number, z: number) => boolean;
      return (k) => (at(pts[k & 15]!.x, pts[k & 15]!.z) ? 1 : 0);
    },
  },
  {
    name: "furnitureNear",
    uses: ["content/furniture-index#furnitureNear", TABLES],
    make: (get) => {
      const pts = pointsOf(get);
      const near = get("content/furniture-index#furnitureNear") as (x: number, z: number) => readonly unknown[];
      return (k) => near(pts[k & 15]!.x, pts[k & 15]!.z).length;
    },
  },
  {
    name: "barriersNear",
    uses: ["content/crowd-barriers#barriersNear", TABLES],
    make: (get) => {
      const pts = pointsOf(get);
      const near = get("content/crowd-barriers#barriersNear") as (x: number, z: number, visit: () => void) => void;
      let seen = 0;
      const visit = () => {
        seen++;
      };
      return (k) => {
        near(pts[k & 15]!.x, pts[k & 15]!.z, visit);
        return seen;
      };
    },
  },
  {
    // The stretches two routes' bodies meet on, with their samples (ADR-0115 B3c8b3b: checked before each use).
    name: "mayMeet trafienie",
    uses: ["systems/traffic-body-stretches#mayMeet", "content/traffic#TRAFFIC_ROWS"],
    make: (get) => {
      const meet = get("systems/traffic-body-stretches#mayMeet") as (a: number, sa: number, ta: number, b: number, sb: number, tb: number) => boolean;
      const rows = get("content/traffic#TRAFFIC_ROWS") as readonly { readonly length: number }[];
      return (k) => {
        const [a, b] = [k & 3, 4 + ((k >> 2) & 3)];
        return meet(a, 0, rows[a]!.length, b, 0, rows[b]!.length) ? 1 : 0;
      };
    },
  },
  {
    // A vehicle's timetable (ADR-0115 B3c8b3b: a trolleybus's let go with its lane).
    name: "vehiclePlan trafienie",
    uses: ["world/traffic#vehiclePlan"],
    make: (get) => {
      const plan = get("world/traffic#vehiclePlan") as (seed: number, route: number, index: number) => { readonly phase: number };
      return (k) => plan(41, k & 15, (k >> 4) & 3).phase;
    },
  },
];

/** Every module the cases load, as `path` under `packages/sim/src`. */
export const memoModules = (cases: readonly MemoCase[] = MEMO_CASES): string[] => [...new Set(cases.flatMap((c) => c.uses.map((u) => u.split("#")[0]!)))].sort();

/** `get` over loaded modules; a missing module or export throws with its name. */
export const getterOf =
  (modules: Readonly<Record<string, Readonly<Record<string, unknown>> | undefined>>): Get =>
  (use) => {
    const [path, symbol] = use.split("#") as [string, string];
    const v = modules[path]?.[symbol];
    if (v === undefined) throw new Error(`brak ${use}`);
    return v;
  };
