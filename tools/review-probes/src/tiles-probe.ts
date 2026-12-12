/**
 * The probe of `pnpm tiles:measure` (`tiles-measure.ts`): what a start at each point holds of the map's tiles and what
 * it costs, read from the sources of one checkout (`root`) and written as JSON. Run by Vitest inside the checkout (its
 * own `node_modules`, tiles and modules). At each point:
 *
 * - the boot: `openMapTiles(port, at)` from the disk through a counting port (the content's and the traffic's tiles,
 *   their bytes from the index, the time). A checkout without `MapTileStream` (before ADR-0115 B3c6d3) booted the whole
 *   city, so there `openMapTiles(port)` (mode `miasto`);
 * - the session: the modules in a fresh graph over those tables, `new GameSession` with the tiles' stream and a new
 *   game (START) or the load of a save made there in the whole city's game, timed until the screen plays;
 * - `steps` steps with their frames: the reads of a chunk whose tile is not in (ghosts) through setup and the steps,
 *   the tiles fetched after the boot, and the tiles in after the steps.
 *
 * Replaces the hand-written probes of the B3c6d3 step (p-boot, p-session, p-trace, p-stream; decision of 12.12).
 */
import { readFile } from "node:fs/promises";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import type * as Core from "../../../packages/core/src/index.ts";
import type * as TileSlot from "../../../packages/sim/src/content/lublin/tile-slot.ts";
import type * as Tiles from "../../../packages/sim/src/content/lublin/tiles.ts";
import type * as TrafficSlot from "../../../packages/sim/src/content/lublin/traffic-slot.ts";
import type { ProbePoint } from "./reach-probe.ts";

type Index = Core.MapTileIndex;
type Registry = Tiles.MapTileRegistry;

/** The layers' bytes of the tiles `ids`, from the index. */
export const layerBytes = (index: Index, ids: readonly string[], layers: readonly Core.MapTileLayer[]): number =>
  ids.reduce((s, id) => {
    const t = index.tiles.find((x) => x.id === id);
    if (!t) throw new Error(`tile ${id} not in the index`);
    return s + layers.reduce((a, l) => a + ((t.layers as Partial<Record<string, { bytes: number }>>)[l]?.bytes ?? 0), 0);
  }, 0);

const INDEX_KEYS = new Set(["id", "district", "bounds"]);

/**
 * The tables over the registry's tiles from now on, as the game reads them after `openMapTiles`: each read of a chunk
 * whose tile is not in, past its id, district and bounds, is kept in the list returned before it is made, so a reader
 * that catches the ghost's error is seen too. A tile that comes in later is read freely. As `noteGhostReads` of the
 * app's tests (`ring-ghosts.ts`), kept here so a ref without it is measured the same.
 */
export const noteOutside = (registry: Pick<Registry, "index" | "has" | "tilesIn" | "tables">, set: (t: Registry["tables"]) => void): string[] => {
  const tileOf = new Map(registry.index.tiles.flatMap((t) => t.chunks.map((c) => [c.id, t.id] as const)));
  const out = (id: string): boolean => !registry.has(tileOf.get(id)!);
  const reads: string[] = [];
  const noting = <T extends object>(target: T, name: string, owns: (k: string | symbol) => boolean, listed: () => boolean): T =>
    new Proxy(target, {
      get: (t, k) => (owns(k) && reads.push(`${name}.${String(k)}`), Reflect.get(t, k)),
      has: (t, k) => (owns(k) && reads.push(`${name} in ${String(k)}`), Reflect.has(t, k)),
      ownKeys: (t) => (listed() && reads.push(`${name} keys`), Reflect.ownKeys(t)),
      getOwnPropertyDescriptor: (t, k) => (owns(k) && reads.push(`${name} own ${String(k)}`), Reflect.getOwnPropertyDescriptor(t, k)),
    });
  const tables = registry.tables;
  const chunks = tables.chunks.map((c) => noting(c, c.id, (k) => typeof k === "string" && !INDEX_KEYS.has(k) && out(c.id), () => out(c.id)));
  const props = noting(tables.props, "props", (k) => typeof k === "string" && tileOf.has(k) && out(k), () => registry.tilesIn().length < registry.index.tiles.length);
  set({ ...tables, chunks, props });
  return reads;
};

/** What a start at one point held and cost. */
export interface PointRun {
  readonly name: string;
  readonly x: number;
  readonly z: number;
  /** `kafle`: the tiles round the point (`MapTileStream`); `miasto`: the whole city (a checkout before B3c6d3). */
  readonly mode: "kafle" | "miasto";
  readonly start: "nowa gra" | "wczytanie";
  readonly boot: { readonly content: string[]; readonly traffic: string[]; readonly contentBytes: number; readonly trafficBytes: number; readonly ms: number };
  readonly session: Played;
  /** Reads of a chunk whose tile was not in, through setup and the steps: how many and the first ones. */
  readonly ghosts: { readonly count: number; readonly first: string[] };
  /** The tiles fetched after the boot (content, traffic layer), in the order asked. */
  readonly fetched: { readonly content: string[]; readonly traffic: string[] };
  /** The tiles in after the steps. */
  readonly after: { readonly content: string[]; readonly traffic: string[] };
}

export interface TilesRun {
  readonly meta: { readonly steps: number; readonly tiles: number; readonly mapBytes: number };
  readonly points: readonly PointRun[];
}

export interface TilesProbeOptions {
  readonly root: string;
  readonly out: string;
  readonly points: readonly ProbePoint[];
  readonly steps: number;
}

/** The part of `GameSession` the probe drives. */
interface Session {
  readonly screen: string;
  readonly sim: { readonly tick: number; player(): { position: Core.Vec3; prevPosition: Core.Vec3 } | null; readonly streamer: { readonly ground: { heightAt(x: number, z: number): number } } };
  readonly saves: { snapshot(): unknown };
  newGame(): void;
  restore(s: unknown): void;
  step(input: unknown): void;
  render(alpha: number): void;
}
type SessionClass = new (deps: object) => Session;

const ms = (t0: number): number => Math.round(performance.now() - t0);

/** Waits until the session plays (a load behind the loading screen brings its tiles in first), at most a minute. */
const playing = async (s: Session): Promise<void> => {
  const until = performance.now() + 60_000;
  while (s.screen !== "playing") {
    if (performance.now() > until) throw new Error(`tiles:measure: the session is on "${s.screen}" after a minute`);
    await new Promise((r) => setTimeout(r, 1));
  }
};

/** The session's times (ms) and the steps it made; the first line of its error, when it failed. */
export interface Played {
  readonly ms: number;
  readonly stepsMs: number;
  readonly ticks: number;
  readonly error: string | null;
}

/** A session made with `deps`, a new game or the load of `snapshot` until it plays, then `steps` steps with their frames. */
const play = async (Over: SessionClass, deps: object, snapshot: unknown, steps: number, input: unknown): Promise<Played> => {
  const t0 = performance.now();
  let sessionMs = 0;
  let stepsT0: number | null = null;
  let s: Session | null = null;
  let tick = 0;
  try {
    s = new Over(deps);
    if (snapshot) s.restore(snapshot);
    else s.newGame();
    await playing(s);
    sessionMs = ms(t0);
    tick = s.sim.tick;
    stepsT0 = performance.now();
    for (let k = 0; k < steps; k++) {
      s.step(input);
      s.render(0);
    }
    return { ms: sessionMs, stepsMs: ms(stepsT0), ticks: s.sim.tick - tick, error: null };
  } catch (e) {
    // A ghost read throws: the session stops there, its reads kept.
    const error = String((e as Error).message).split("\n")[0]!;
    return stepsT0 === null || !s ? { ms: ms(t0), stepsMs: 0, ticks: 0, error } : { ms: sessionMs, stepsMs: ms(stepsT0), ticks: s.sim.tick - tick, error };
  }
};

/** Runs the probe over the checkout at `root` and writes its `TilesRun` to `out`; `reset` gives a fresh module graph. */
export const runTilesProbe = async (o: TilesProbeOptions, reset: () => void): Promise<TilesRun> => {
  const imp = async <T>(path: string): Promise<T> => (await import(join(o.root, path))) as T;
  const MAP = join(o.root, "packages/app/public/map");
  const slot = await imp<typeof TileSlot>("packages/sim/src/content/lublin/tile-slot.ts");
  const tslot = await imp<typeof TrafficSlot>("packages/sim/src/content/lublin/traffic-slot.ts");
  const CITY = slot.lublinTables();
  const TRAFFIC = tslot.trafficSource();
  const index = JSON.parse(await readFile(join(MAP, "index.json"), "utf8")) as Index;
  const all = index.tiles.map((t) => t.id);
  const story = (await imp<{ STORY_SOURCE: unknown }>("packages/narrative/src/index.ts")).STORY_SOURCE;
  const deps = async () => {
    const { MemorySaveStore, SavePersistence } = await imp<{ MemorySaveStore: new () => object; SavePersistence: new (s: object) => object }>("packages/persistence/src/index.ts");
    const { createUiStore } = await imp<{ createUiStore: () => object }>("packages/ui/src/index.ts");
    const { FakeRender } = await imp<{ FakeRender: new () => object }>("packages/app/test/story-helpers.ts");
    return { render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story, seed: () => 41, now: () => new Date(2026, 9, 27, 21, 0), crowd: "high", traffic: "high" };
  };
  const sessionClass = async (): Promise<SessionClass> => (await imp<{ GameSession: SessionClass }>("packages/app/src/game-session.ts")).GameSession;
  // The modules transformed and a session run once over the whole city, so the first point pays no warm-up.
  new (await sessionClass())(await deps()).newGame();
  const points: PointRun[] = [];
  for (const p of o.points) {
    slot.setLublinTables(CITY);
    tslot.setTrafficSource(TRAFFIC);
    reset();
    const { EMPTY_INPUT } = await imp<typeof Core>("packages/core/src/index.ts");
    // A save at the point in the whole city's game (the player moved there, one step); the start is a new game's.
    let snapshot: unknown = null;
    if (p.name !== "START") {
      const maker = new (await sessionClass())(await deps());
      maker.newGame();
      const pl = maker.sim.player()!;
      pl.position = pl.prevPosition = { x: p.x, y: maker.sim.streamer.ground.heightAt(p.x, p.z), z: p.z };
      maker.step(EMPTY_INPUT);
      snapshot = maker.saves.snapshot();
    }
    reset();
    const tiles = await imp<typeof Tiles>("packages/sim/src/content/lublin/tiles.ts");
    const mode = "MapTileStream" in tiles ? "kafle" : "miasto";
    const loads: [string, string][] = [];
    const port: Core.MapTilePort = {
      index: async () => index,
      load: async (id, layer) => (loads.push([id, layer]), JSON.parse(await readFile(join(MAP, `${id}.${layer}.json`), "utf8")) as unknown),
      routes: async () => JSON.parse(await readFile(join(MAP, "traffic-routes.json"), "utf8")) as unknown,
    };
    const t0 = performance.now();
    const held = await tiles.openMapTiles(port, mode === "kafle" ? p : undefined);
    const openMs = ms(t0);
    const bootLoads = loads.length;
    const content = held.registry.tilesIn();
    const traffic = all.filter((id) => held.traffic.has(id));
    const ghosts = noteOutside(held.registry, slot.setLublinTables);
    reset();
    const session = await play(await sessionClass(), { ...(await deps()), ...(mode === "kafle" ? { tiles: new tiles.MapTileStream(held, port) } : {}) }, snapshot, o.steps, EMPTY_INPUT);
    const later = loads.slice(bootLoads);
    points.push({
      name: p.name,
      x: p.x,
      z: p.z,
      mode,
      start: snapshot ? "wczytanie" : "nowa gra",
      boot: { content, traffic, contentBytes: layerBytes(index, content, ["chunks", "props"]), trafficBytes: layerBytes(index, traffic, ["traffic"]), ms: openMs },
      session,
      ghosts: { count: ghosts.length, first: [...new Set(ghosts)].slice(0, 20) },
      fetched: { content: later.filter(([, l]) => l === "chunks").map(([id]) => id), traffic: later.filter(([, l]) => l === "traffic").map(([id]) => id) },
      after: { content: held.registry.tilesIn(), traffic: all.filter((id) => held.traffic.has(id)) },
    });
  }
  slot.setLublinTables(CITY);
  tslot.setTrafficSource(TRAFFIC);
  const run: TilesRun = { meta: { steps: o.steps, tiles: all.length, mapBytes: layerBytes(index, all, ["map"]) }, points };
  writeFileSync(o.out, JSON.stringify(run, null, 1));
  return run;
};
