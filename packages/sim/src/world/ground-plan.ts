import type { TerrainGrid } from "@seki/core";
import type { Rect } from "../content/builders";
import { type GroundDeck, flightsIn } from "./deck";

/** What the ground needs of a chunk: where it is and, optionally, its terrain (ADR-0043). */
export interface GroundChunk {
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
    maxHeight: grids.reduce((m, g) => g.heights.reduce((a, h) => Math.max(a, h), m), 0),
    rayStep: grids.reduce((s, g) => Math.min(s, g.cell / 2), 1),
    decks,
  };
};

/**
 * The chunks of a ground, each read once when first asked for: bounds at once, terrain and decks then (as plain
 * records of one shape, so a height reads no getter). The first `cuts` are the shafts, made whole. A read that fails
 * (a ghost's chunk) keeps nothing, so it fails again until the tile is in (k1498), never answers without it.
 */
export class GroundChunks {
  readonly bounds: readonly Rect[];
  private readonly plain: (GroundChunk | undefined)[];
  /** The decks each chunk's ground looks in, its own and its neighbours' that reach its edge (G-278); `null` not yet made. */
  private readonly reach: (readonly GroundDeck[] | undefined | null)[];
  /** The flights among each chunk's decks, found once: a height then costs what it did without them. */
  private readonly flights: (readonly GroundDeck[] | null)[];

  constructor(
    private readonly world: readonly GroundChunk[],
    cuts: readonly GroundChunk[],
    private readonly plan: GroundPlan,
  ) {
    this.bounds = [...cuts.map((c) => c.bounds), ...world.map((c) => c.bounds)];
    this.plain = [...cuts, ...world.map(() => undefined)];
    this.reach = this.bounds.map(() => null);
    this.flights = this.bounds.map(() => null);
  }

  /** How many shafts come first. */
  get cuts(): number {
    return this.bounds.length - this.world.length;
  }

  /** The chunk at `i` (shafts first), read now if it was not; undefined past the ends. */
  at(i: number): GroundChunk | undefined {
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

  /** The flights of steps hung off a bridge (G-255) among chunk `i`'s decks. */
  flightsOf(i: number): readonly GroundDeck[] {
    return (this.flights[i] ??= flightsIn(this.decksOf(i) ?? []));
  }

  /** The decks the plan lists (bridges or flights), read from their chunks in its order. */
  planned(flight: boolean): GroundDeck[] {
    const owners = [...new Set(this.plan.decks.filter((d) => d.flight === flight).map((d) => d.chunk))];
    const out: GroundDeck[] = [];
    const seen = new Set<GroundDeck>();
    for (const k of owners) {
      for (const d of this.at(k + this.cuts)?.decks ?? []) {
        if (seen.has(d) || (d.flight === true) !== flight) continue;
        seen.add(d);
        out.push(d);
      }
    }
    return out;
  }
}
