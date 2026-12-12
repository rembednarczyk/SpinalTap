/**
 * The probe of `pnpm reach:equal` (`reach-equal.ts`): what the game reads per chunk and per place, read from the
 * sources of one checkout (`root`) and written as JSON for the comparison. Run by Vitest inside the checkout (its own
 * `node_modules`, tiles and modules), each pass in a fresh module graph (`reset`, `vi.resetModules`):
 *
 * - forward: the chunks at the points (each point's own chunk and the chunks touching it) in the table's order, their
 *   readers (`CHUNK_READERS`), then the cells of a grid over each point's own chunk in order (`CELL_QUERIES`);
 * - backward: the same in reverse order, in a graph of its own;
 * - alone: each own chunk, and one cell of it, each read first in a graph of its own;
 * - the world set up at each point (the player there, seed 7, crowd and traffic high), hashed after setup and after
 *   `steps` steps with two police calls, and its `stateHash`.
 *
 * Pattern: characterisation test, golden master (Feathers, "Working Effectively with Legacy Code"), here a differential
 * one (McKeeman 1998): the master is not a file kept in the repo but the same probe run on the ref.
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type * as ActivitySpots from "../../../packages/sim/src/content/activity-spots.ts";
import type * as BarrierRoom from "../../../packages/sim/src/content/barrier-room.ts";
import type * as DistrictM0 from "../../../packages/sim/src/content/district-m0.ts";
import type * as FurnitureIndex from "../../../packages/sim/src/content/furniture-index.ts";
import type * as LampsOnWalls from "../../../packages/sim/src/content/lamps-on-walls.ts";
import type * as MapChunks from "../../../packages/sim/src/content/lublin/map-chunks.ts";
import type * as ParkedCars from "../../../packages/sim/src/content/parked-cars.ts";
import type * as StreetProps from "../../../packages/sim/src/content/street-props.ts";
import type * as WorldBarriers from "../../../packages/sim/src/content/world-barriers.ts";
import type * as WorldMap from "../../../packages/sim/src/content/world-map.ts";
import type * as Sim from "../../../packages/sim/src/index.ts";
import type * as PoliceUnit from "../../../packages/sim/src/world/police-unit.ts";

/** A place the probe reads round. */
export interface ProbePoint {
  readonly name: string;
  readonly x: number;
  readonly z: number;
}

/**
 * The default points (the reviews of ADR-0115 steps, v1632, v1635, k1635): the clinic's start, the quay's south
 * (2650; 100), Krakowskie, the Old Town, Podzamcze and the quay's middle.
 */
export const DEFAULT_POINTS: readonly ProbePoint[] = [
  { name: "START", x: 319.6, z: -64.9 },
  { name: "QUAY", x: 2650, z: 100 },
  { name: "KRAKOWSKIE", x: -100, z: 70 },
  { name: "STARE_MIASTO", x: 600, z: -100 },
  { name: "PODZAMCZE", x: 950, z: 650 },
  { name: "NABRZEZE", x: 2450, z: 180 },
];

/** `START,QUAY,2300:100` → points: a default's name, or `x:z` named so. */
export const parsePoints = (spec: string): ProbePoint[] =>
  spec.split(",").map((s) => {
    const name = s.trim();
    const known = DEFAULT_POINTS.find((p) => p.name === name.toUpperCase());
    if (known) return known;
    const m = /^(-?\d+(?:\.\d+)?):(-?\d+(?:\.\d+)?)$/.exec(name);
    if (!m) throw new Error(`--points ${name}: neither a name (${DEFAULT_POINTS.map((p) => p.name).join(", ")}) nor x:z`);
    return { name, x: Number(m[1]), z: Number(m[2]) };
  });

/** One element of what a reader gave: its label, a hash of its JSON and the JSON's start. */
export type Item = readonly [label: string, hash: string, text: string];
/** What each reader gave, keyed `<where>|<reader>`. */
export type Records = Record<string, readonly Item[]>;

export interface ProbeRun {
  readonly meta: { readonly points: readonly ProbePoint[]; readonly steps: number; readonly cell: number; readonly chunks: readonly string[]; readonly own: readonly string[]; readonly cells: number };
  readonly forward: Records;
  readonly backward: Records;
  readonly alone: Records;
}

const TEXT = 240;
const json = (v: unknown): string => JSON.stringify(v, (_k, x: unknown) => (Object.is(x, -0) ? "-0" : x)) ?? "undefined";
const item = (label: string, v: unknown): Item => {
  const s = json(v);
  return [label, createHash("sha256").update(s).digest("hex").slice(0, 16), s.length > TEXT ? `${s.slice(0, TEXT)}…` : s];
};
/** A list element by element, anything else as one item. */
export const itemsOf = (v: unknown): Item[] => (Array.isArray(v) ? v.map((e, i) => item(`#${i}`, e)) : [item("wartość", v)]);

type Reader = (id: string) => unknown;
type Query = (x: number, z: number) => unknown;

/** The readers per chunk, as one checkout's modules give them. */
export const CHUNK_READERS = ["meble", "bariery", "latarnie", "gamePropsOf", "parkedCarsOf"] as const;
/** The queries per cell (x, z). */
export const CELL_QUERIES = ["furnitureNear", "bodyNear", "furnitureClearance", "bodyClearance", "facadeDoorsAt", "inFootprint", "barrierBlocked", "benchSeatNear"] as const;

export interface Readers {
  readonly chunk: Readonly<Record<(typeof CHUNK_READERS)[number], Reader>>;
  readonly cell: Readonly<Record<(typeof CELL_QUERIES)[number], Query>>;
  /** A module object of the graph: another one after a reset. */
  readonly graph: object;
}

/** Each chunk's readers, the chunks read in the order given. */
export const chunkRecords = (chunk: Readonly<Record<string, Reader>>, ids: readonly string[]): Records => {
  const out: Records = {};
  for (const id of ids) for (const [name, read] of Object.entries(chunk)) out[`${id}|${name}`] = itemsOf(read(id));
  return out;
};

/** A cell of the grid over a chunk. */
export interface Cell {
  readonly chunk: string;
  readonly x: number;
  readonly z: number;
}

/** Each cell's queries, asked in the order given, each list in the grid's order (by the cells' labels' first ask). */
export const cellRecords = (cell: Readonly<Record<string, Query>>, cells: readonly Cell[], canonical: readonly Cell[] = cells): Records => {
  const got = new Map<Cell, Item[]>();
  for (const c of cells) got.set(c, Object.values(cell).map((q) => item(`${c.x.toFixed(1)},${c.z.toFixed(1)}`, q(c.x, c.z))));
  const out: Record<string, Item[]> = {};
  const names = Object.keys(cell);
  for (const c of canonical) {
    const items = got.get(c);
    if (!items) continue;
    names.forEach((n, i) => (out[`komórki ${c.chunk}|${n}`] ??= []).push(items[i]!));
  }
  return out;
};

/** The grid over a chunk's bounds, `step` apart, off its edges by an odd amount so no cell sits on a line of the data. */
export const gridOver = (chunk: string, b: { minX: number; maxX: number; minZ: number; maxZ: number }, step: number): Cell[] => {
  const cells: Cell[] = [];
  for (let x = b.minX + 1.3; x < b.maxX; x += step) for (let z = b.minZ + 2.1; z < b.maxZ; z += step) cells.push({ chunk, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 });
  return cells;
};

const SIM = "packages/sim/src";
const imp = async <T>(root: string, path: string): Promise<T> => (await import(join(root, SIM, path))) as T;

/** One checkout's readers, from a fresh graph after `reset`. */
export const loadReaders = async (root: string): Promise<Readers> => {
  const sp = await imp<typeof StreetProps>(root, "content/street-props.ts");
  const wb = await imp<typeof WorldBarriers>(root, "content/world-barriers.ts");
  const lw = await imp<typeof LampsOnWalls>(root, "content/lamps-on-walls.ts");
  const wm = await imp<typeof WorldMap>(root, "content/world-map.ts");
  const pc = await imp<typeof ParkedCars>(root, "content/parked-cars.ts");
  const fi = await imp<typeof FurnitureIndex>(root, "content/furniture-index.ts");
  const br = await imp<typeof BarrierRoom>(root, "content/barrier-room.ts");
  const as = await imp<typeof ActivitySpots>(root, "content/activity-spots.ts");
  return {
    graph: sp,
    chunk: {
      meble: (id) => sp.WORLD_STREET_PROPS[id] ?? null,
      bariery: (id) => wb.WORLD_BARRIERS[id] ?? null,
      latarnie: (id) => lw.STREET_PROPS_ON_WALLS[id] ?? null,
      gamePropsOf: (id) => wm.gamePropsOf(id),
      parkedCarsOf: (id) => pc.parkedCarsOf(id),
    },
    cell: {
      furnitureNear: (x, z) => fi.furnitureNear(x, z).map((p) => [p.x, p.z, p.r, p.item.prop]),
      bodyNear: (x, z) => fi.bodyNear(x, z).map((p) => [p.x, p.z, p.r]),
      furnitureClearance: (x, z) => fi.furnitureClearance(x, z),
      bodyClearance: (x, z) => fi.bodyClearance(x, z),
      facadeDoorsAt: (x, z) => br.facadeDoorsAt(x, z),
      inFootprint: (x, z) => br.inFootprint(x, z, 0.3),
      barrierBlocked: (x, z) => br.barrierBlocked(x, z, 0.3),
      benchSeatNear: (x, z) => as.benchSeatNear(sp.GAME_STREET, x, z),
    },
  };
};

type Bounds = { minX: number; maxX: number; minZ: number; maxZ: number };
const gap = (a: Bounds, b: Bounds): number => Math.max(0, a.minX - b.maxX, b.minX - a.maxX, a.minZ - b.maxZ, b.minZ - a.maxZ);
const distance = (b: Bounds, x: number, z: number): number => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));

/** Each point's own chunk (the one it lies in, else the nearest) and the chunks touching it, in the table's order. */
export const chunksAt = (chunks: readonly { id: string; bounds: Bounds }[], points: readonly ProbePoint[]): { own: string[]; all: string[] } => {
  const own = [...new Set(points.map((p) => chunks.reduce((a, c) => (distance(c.bounds, p.x, p.z) < distance(a.bounds, p.x, p.z) ? c : a)).id))];
  const ownBounds = chunks.filter((c) => own.includes(c.id)).map((c) => c.bounds);
  return { own, all: chunks.filter((c) => ownBounds.some((b) => gap(b, c.bounds) === 0)).map((c) => c.id) };
};

/** The world set up with the player at the point: its entities after setup and after `steps` steps, and its state hash. */
const worldRecords = async (root: string, p: ProbePoint, steps: number): Promise<Records> => {
  const m0 = await imp<typeof DistrictM0>(root, "content/district-m0.ts");
  const sim = await imp<typeof Sim>(root, "index.ts");
  const unit = await imp<typeof PoliceUnit>(root, "world/police-unit.ts");
  Object.assign(m0.PLAYER_SPAWN, { position: sim.ground(p.x, p.z, 0.05) });
  const s = sim.Simulation.create({ seed: 7, crowd: "high", traffic: "high" });
  const world = (): Item[] =>
    [...s.world]
      .sort((a, b) => a.id - b.id)
      .map((e) => item(`id ${e.id}`, { keys: Object.keys(e).sort().join(), x: e.position?.x, z: e.position?.z, v: e.vehicle && [e.vehicle.route, e.vehicle.s] }));
  const setup = world();
  for (let k = 1; k <= steps; k++) {
    const player = s.player();
    if ((k === 1 || k === 300) && player) unit.callPolice(s.session.police, player.position, 3);
    s.step();
  }
  return { [`świat ${p.name}|po setup`]: setup, [`świat ${p.name}|po ${steps} krokach`]: world(), [`świat ${p.name}|stateHash`]: [item("wartość", sim.stateHash(s.snapshot(null, "t", "")))] };
};

export interface ProbeOptions {
  readonly root: string;
  readonly out: string;
  readonly points: readonly ProbePoint[];
  readonly steps: number;
  readonly cell: number;
}

/** Runs the probe over the checkout at `root` and writes its `ProbeRun` to `out`; `reset` gives a fresh module graph. */
export const runReachProbe = async (o: ProbeOptions, reset: () => void): Promise<ProbeRun> => {
  let graph: object | null = null;
  const fresh = async (): Promise<Readers> => {
    reset();
    const r = await loadReaders(o.root);
    if (r.graph === graph) throw new Error("reach:equal: the module graph was not fresh after the reset");
    graph = r.graph;
    return r;
  };
  let r = await fresh();
  const mc = await imp<typeof MapChunks>(o.root, "content/lublin/map-chunks.ts");
  const { own, all } = chunksAt(mc.MAP_CHUNKS, o.points);
  const cells = own.flatMap((id) => gridOver(id, mc.MAP_CHUNKS.find((c) => c.id === id)!.bounds, o.cell));
  const forward: Records = { ...chunkRecords(r.chunk, all), ...cellRecords(r.cell, cells) };
  r = await fresh();
  const backward: Records = { ...chunkRecords(r.chunk, [...all].reverse()), ...cellRecords(r.cell, [...cells].reverse(), cells) };
  const alone: Records = {};
  for (const id of own) {
    Object.assign(alone, chunkRecords((await fresh()).chunk, [id]));
    const mine = cells.filter((c) => c.chunk === id);
    Object.assign(alone, cellRecords((await fresh()).cell, [mine[Math.floor(mine.length / 2)]!]));
  }
  for (const p of o.points) {
    reset();
    Object.assign(forward, await worldRecords(o.root, p, o.steps));
  }
  const run: ProbeRun = { meta: { points: o.points, steps: o.steps, cell: o.cell, chunks: all, own, cells: cells.length }, forward, backward, alone };
  writeFileSync(o.out, JSON.stringify(run));
  return run;
};
