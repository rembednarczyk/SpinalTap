import type { TerrainGrid } from "@seki/core";
import type { Rect } from "../content/builders";
import { type ChunkHeld, tilesLeftCheck } from "../content/lublin/tile-slot";
import { type GroundDeck, flightsIn } from "./deck";

/** What the ground needs of a chunk: where it is and, optionally, its terrain (ADR-0043). */
export interface GroundChunk {
  /** The chunk's id (a city's chunk): what the ground lets go of when its content goes (ADR-0115 B3c8b3a). */
  readonly id?: string;
  readonly bounds: Rect;
  readonly terrain?: TerrainGrid;
  /** Bridge decks over its terrain (ADR-0053). */
  readonly decks?: readonly GroundDeck[];
}

/** A deck as the plan knows it: its chunk (index among the chunks given), its box, and whether it is a flight hung off a bridge. */
export interface PlannedDeck {
  readonly chunk: number;
  readonly box: GroundDeck["box"];
  readonly flight: boolean;
}

/**
 * What the ground knows of all its chunks without reading each one's terrain and decks (ADR-0115 B3c6d1): whether any
 * has terrain, the highest point and the finest cell of all of it, and every deck's chunk and box in the chunks' order
 * (so which chunks' decks reach a chunk's bounds). A small world's ground reads its chunks for it (`planOf`); the
 * city's takes it baked (`ground-plan.generated.ts`), so a chunk's terrain and decks are read when a lookup first comes
 * to it, and a chunk whose tile is not loaded is an error naming it then, never a ground without it.
 */
export interface GroundPlan {
  readonly hasTerrain: boolean;
  readonly maxHeight: number;
  readonly rayStep: number;
  /** Each deck once, at the first chunk holding it, in the chunks' order and each chunk's own order. */
  readonly decks: readonly PlannedDeck[];
}

/** Do the box and the rectangle share a point (edges included)? */
export const boxTouches = (d: GroundDeck["box"], b: Rect): boolean => !(d.minX > b.maxX || d.maxX < b.minX || d.minZ > b.maxZ || d.maxZ < b.minZ);

/** The plan of chunks read whole: what the ground made of them before it read them lazily. */
export const planOf = (chunks: readonly GroundChunk[]): GroundPlan => {
  const grids = chunks.flatMap((c) => (c.terrain ? [c.terrain] : []));
  const seen = new Set<GroundDeck>();
  const decks: PlannedDeck[] = [];
  chunks.forEach((c, i) => {
    for (const d of c.decks ?? []) {
      if (seen.has(d)) continue;
      seen.add(d);
      decks.push({ chunk: i, box: d.box, flight: d.flight === true });
    }
  });
  return {
    hasTerrain: grids.length > 0,
    maxHeight: grids.reduce((m, g) => [g.heights, ...(g.fine?.cells.values() ?? [])].reduce((n, hs) => hs.reduce((a, h) => Math.max(a, h), n), m), 0),
    rayStep: grids.reduce((s, g) => Math.min(s, g.cell / (g.fine?.parts ?? 1) / 2), 1),
    decks,
  };
};

/**
 * The chunks of a ground, each read once when first asked for: bounds at once, terrain and decks then (as plain
 * records of one shape, so a height reads no getter). The first `cuts` are the shafts, made whole. A read that fails
 * (a ghost's chunk) keeps nothing, so it fails again until the tile is in (k1498), never answers without it. The city's
 * (`tiled`) lets go of a chunk read once its content went (`tilesLeftCheck`: its tile, or a tile of its `CONTENT_REACH`
 * row, left), of the decks reaching over the chunks and of the bridges read from it, and reads it again when next asked
 * for (ADR-0115 B3c8b3a); `onDrop` is told each chunk let go of.
 */
export class GroundChunks {
  readonly bounds: readonly Rect[];
  private readonly plain: (GroundChunk | undefined)[];
  /** The decks each chunk's ground looks in, its own and its neighbours' that reach its edge (G-278); `null` not yet made. */
  private readonly reach: (readonly GroundDeck[] | undefined | null)[];
  /** The flights among each chunk's decks, found once: a height then costs what it did without them. */
  private readonly flights: (readonly GroundDeck[] | null)[];
  /** The plan's bridges (not the flights), and each one's deck once read (`bridges`). */
  private readonly planned: readonly PlannedDeck[];
  private readonly kept: (GroundDeck | undefined)[];
  /** The check before each use over the city's tiles (none for a world of its own). */
  private readonly check: (() => void) | null;
  /** Told each chunk let go of (its index, the shafts first): the ground's own caches by chunk. */
  onDrop: ((i: number) => void) | null = null;

  constructor(
    private readonly world: readonly GroundChunk[],
    cuts: readonly GroundChunk[],
    private readonly plan: GroundPlan,
    tiled = false,
  ) {
    this.bounds = [...cuts.map((c) => c.bounds), ...world.map((c) => c.bounds)];
    this.plain = [...cuts, ...world.map(() => undefined)];
    this.reach = this.bounds.map(() => null);
    this.flights = this.bounds.map(() => null);
    this.planned = plan.decks.filter((d) => !d.flight);
    this.kept = this.planned.map(() => undefined);
    this.check = tiled ? tilesLeftCheck((held) => this.drop(held)) : null;
  }

  /** Lets go of each chunk read that is no longer `held` (every one under other tables), and of what was made of it. */
  private drop(held: ChunkHeld | null): void {
    const cuts = this.cuts;
    let gone = false;
    for (let i = cuts; i < this.bounds.length; i++) {
      const id = this.world[i - cuts]!.id;
      if (this.plain[i] === undefined || (held && id !== undefined && held(id))) continue;
      this.plain[i] = undefined;
      this.onDrop?.(i);
      gone = true;
    }
    if (!gone) return;
    // The decks over a chunk are its own and its neighbours': made again from the chunks read.
    this.reach.fill(null);
    this.flights.fill(null);
    this.planned.forEach((d, k) => {
      if (this.plain[d.chunk + cuts] === undefined) this.kept[k] = undefined;
    });
  }

  /** How many shafts come first. */
  get cuts(): number {
    return this.bounds.length - this.world.length;
  }

  /** The chunk at `i` (shafts first), read now if it was not; undefined past the ends. */
  at(i: number): GroundChunk | undefined {
    this.check?.();
    return this.plain[i] ?? (i >= this.cuts && i < this.bounds.length ? this.read(i) : undefined);
  }

  private read(i: number): GroundChunk {
    const c = this.world[i - this.cuts] as GroundChunk;
    const made: GroundChunk = { bounds: c.bounds, terrain: c.terrain, decks: c.decks };
    this.plain[i] = made;
    return made;
  }

  /**
   * The decks over chunk `i`'s bounds, edges included: its own, then those of the other chunks whose box reaches them
   * (each once, in the chunks' order: the plan's boxes say which chunks to read), or undefined with none. A deck cut at
   * a seam reaches no further. A shaft has no decks of its own; those of the chunks over it reach it. A point on a seam
   * belongs to the first chunk in the table, and a deck cut at the seam to the chunk on its side: without the
   * neighbours' that point was the terrain under the bridge. Undefined for `i` < 0 (no chunk).
   */
  decksOf(i: number): readonly GroundDeck[] | undefined {
    if (i < 0) return undefined;
    this.check?.();
    const had = this.reach[i];
    if (had !== null) return had;
    const chunk = this.at(i) as GroundChunk;
    const own = chunk.decks ?? [];
    const seen = new Set(own);
    const out = [...own];
    const self = i - this.cuts;
    const from = [...new Set(this.plan.decks.filter((d) => d.chunk !== self && boxTouches(d.box, chunk.bounds)).map((d) => d.chunk))];
    for (const j of from) {
      for (const d of this.at(j + this.cuts)?.decks ?? []) {
        if (seen.has(d) || !boxTouches(d.box, chunk.bounds)) continue;
        seen.add(d);
        out.push(d);
      }
    }
    const got = out.length === 0 ? undefined : out.length === own.length ? chunk.decks : out;
    this.reach[i] = got;
    return got;
  }

  /** The flights of steps hung off a bridge (G-255) among chunk `i`'s decks; asked right after `decksOf(i)`, whose check covers it. */
  flightsOf(i: number): readonly GroundDeck[] {
    return (this.flights[i] ??= flightsIn(this.decksOf(i) ?? []));
  }

  /**
   * The bridges' own decks (not the flights'), in the plan's order (ADR-0115 B3c6d1c): each a stand-in (Virtual Proxy,
   * GoF) with its box from the plan, its outline, axis and heights read from its chunk the first time one of them is (a
   * ray or a walk whose box meets its box), kept only once read (k1498): over a ghost's chunk the read fails naming the
   * chunk, every time, and a bridge far off is never read. The deck read is the plan's n-th bridge of that box in its
   * chunk, the one the pass over every chunk's decks met. Read again once its chunk was let go of (B3c8b3a).
   */
  bridges(): GroundDeck[] {
    const sameBox = (a: GroundDeck["box"], b: GroundDeck["box"]): boolean => a.minX === b.minX && a.maxX === b.maxX && a.minZ === b.minZ && a.maxZ === b.maxZ;
    const planned = this.planned;
    return planned.map((d, i) => {
      const nth = planned.slice(0, i).filter((e) => e.chunk === d.chunk && sameBox(e.box, d.box)).length;
      const read = (): GroundDeck => {
        const found = (this.at(d.chunk + this.cuts)?.decks ?? []).filter((e) => e.flight !== true && sameBox(e.box, d.box))[nth];
        if (!found) throw new Error(`the ground's plan lists a bridge's deck in chunk ${d.chunk} its decks do not hold: \`pnpm map:bake\` makes the plan again`);
        return found;
      };
      return standIn(d.box, () => {
        this.check?.();
        return (this.kept[i] ??= read());
      });
    });
  }
}

/** A deck whose box is known, the rest read from `real` (which keeps it once read, `bridges`). */
const standIn = (box: GroundDeck["box"], real: () => GroundDeck): GroundDeck => {
  const field = (k: "ring" | "a" | "b" | "ya" | "yb"): PropertyDescriptor => ({ enumerable: true, get: () => real()[k] });
  return Object.defineProperties({ box }, { ring: field("ring"), a: field("a"), b: field("b"), ya: field("ya"), yb: field("yb") }) as GroundDeck;
};
