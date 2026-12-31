/**
 * The ground the street furniture stands on (ADR-0047): point queries over the generated
 * chunks (surfaces, building outlines, streets, terrain), for the placement rules in
 * `props-place.ts`. Built from `LublinChunkData`, the same tables the game and renderer read.
 */
import { SpatialHash } from "../../../packages/core/src/math/spatial-hash.ts";
import { type GroundSurface, terrainHeightAt } from "../../../packages/core/src/world/city-geo.ts";
import { GATE_PASSAGES } from "../../../packages/sim/src/content/lublin/gate-passages.ts";
import type { LublinChunkData } from "../../../packages/sim/src/content/lublin/types.ts";
import { type Pt, type Rect, inRect, pointInRing, ringBounds } from "./geometry.ts";

/** What lies at a point, buildings first. */
export type SiteSurface = "building" | "road" | "walk" | "green" | "water" | "rail" | null;

const WALK: ReadonlySet<GroundSurface> = new Set(["sidewalk", "square", "cobble", "footway"]);

/** Side of the cells of the shapes' `SpatialHash` (m). */
const BIN = 32;

/** How far past the building's fronts a hand-cut gate's mouth reaches along its axis (m). */
const GATE_MOUTH = 0.5;

/** Which surface wins where several overlap: a road over its sidewalk, a sidewalk over grass. */
const RANK: Readonly<Record<string, number>> = { none: 0, water: 1, green: 2, rail: 3, walk: 4, road: 5, building: 6 };

interface Shape {
  readonly ring: readonly Pt[];
  readonly box: Rect;
  readonly surface: SiteSurface;
  /** A footpath's outline: walk, but a way through, not ground to set things on. */
  readonly path?: boolean;
  /** A flight of steps (with the rails in `surface`). */
  readonly steps?: boolean;
  /** The ground's own surface (a square's paving or a sidewalk's), under the coarser `surface`. */
  readonly ground?: GroundSurface;
  /** A bridge's piece: its deck's axis and the terrain's height at the axis' ends, the sim's deck (`makeDeck`). */
  readonly deck?: { readonly a: Pt; readonly b: Pt; readonly ya: number; readonly yb: number };
}

export interface SiteStreet {
  readonly name: string;
  readonly kind: string;
  readonly line: readonly Pt[];
  readonly chunk: string;
}

const flat = (f: readonly number[], dx = 0, dz = 0): Pt[] => {
  const out: Pt[] = [];
  for (let i = 0; i + 1 < f.length; i += 2) out.push({ x: f[i]! + dx, z: f[i + 1]! + dz });
  return out;
};

// Nothing stands on a flight of steps, so they count with the rails.
const surfaceOf = (s: GroundSurface): SiteSurface => (s === "road" || s === "crossing" ? "road" : WALK.has(s) ? "walk" : s === "grass" ? "green" : s === "water" || s === "basin" ? "water" : "rail");

/** More than half the width of the map's widest flight (m), the castle's stairs' of 10.4 m. */
const STEPS_HALF = 8;

/** Point queries over a set of chunks. */
/** A ring into a grid by its box, the box with it. */
const boxed = (h: SpatialHash<{ readonly ring: readonly Pt[]; readonly box: Rect }>, ring: readonly Pt[]): void => {
  if (ring.length === 0) return;
  const box = ringBounds(ring);
  h.insert({ ring, box }, box.minX, box.minZ, box.maxX, box.maxZ);
};

export class Site {
  readonly chunks: readonly LublinChunkData[];
  readonly streets: readonly SiteStreet[];
  /** The buildings and the ground by their boxes, in the chunks' order: `at` gives a point's in that order. */
  private readonly bins = new SpatialHash<Shape>(BIN);
  /** The bridges' ground, kept apart: a deck is no ground to stand things on, but a street's paving runs over it. */
  private readonly decks = new SpatialHash<Shape>(BIN);
  /** The buildings' outlines of `bins` alone, for the many samples of `inBuilding` and `buildingNear`. */
  private readonly buildings = new SpatialHash<readonly Pt[]>(BIN);
  /** The chunks by their bounds, in their order (the first holding a point is its chunk). */
  private readonly chunkBins = new SpatialHash<LublinChunkData>(BIN);
  /** The passages through the chunks' buildings (ADR-0048), along their axes. */
  private readonly passages: readonly (readonly [Pt, Pt])[];
  /** The gates the game cuts by hand, along their axes under their buildings and the mouths. */
  private readonly gates: readonly (readonly [Pt, Pt])[];
  /** The car parks of the map laid out as lots (`parking=surface`), not lanes along a kerb. */
  private readonly lots = new SpatialHash<{ readonly ring: readonly Pt[]; readonly box: Rect }>(BIN);
  /** The car parks of the map along a kerb (`parking=lane`, `street_side`…): the parked cars' bays. */
  private readonly kerbParks = new SpatialHash<{ readonly ring: readonly Pt[]; readonly box: Rect }>(BIN);

  /** The runs of the chunks' steps ways, each once, read on the first ask. */
  private stepRuns: readonly { readonly ax: number; readonly az: number; readonly len: number; readonly ux: number; readonly uz: number }[] | undefined;

  constructor(chunks: readonly LublinChunkData[]) {
    this.chunks = chunks;
    for (const c of chunks) this.chunkBins.insert(c, c.bounds.minX, c.bounds.minZ, c.bounds.maxX, c.bounds.maxZ);
    const streets: SiteStreet[] = [];
    for (const c of chunks) {
      for (const b of c.buildings) {
        const ring = flat(b.outline, b.x, b.z);
        this.add({ ring, surface: "building", box: { minX: 0, minZ: 0, maxX: 0, maxZ: 0 } });
        if (ring.length < 3) continue;
        const box = ringBounds(ring);
        this.buildings.insert(ring, box.minX, box.minZ, box.maxX, box.maxZ);
      }
      for (const g of c.ground) {
        // The frontages' fills (G-853) are not the street's paving: the lamps keep to its edge, the rest to where it stood.
        if (g.front) continue;
        const [a, b] = g.deck ? flat(g.deck) : [];
        const deck = a && b ? { a, b, ya: this.heightAt(a), yb: this.heightAt(b) } : undefined;
        const shape = { ring: flat(g.outline), surface: surfaceOf(g.surface), path: g.surface === "footway", steps: g.surface === "steps", ground: g.surface, deck, box: { minX: 0, minZ: 0, maxX: 0, maxZ: 0 } };
        this.add(shape, g.bridge ? this.decks : this.bins);
      }
      for (const s of c.streets) streets.push({ name: s.name, kind: s.kind, line: flat(s.line), chunk: c.id });
    }
    this.streets = streets;
    const lots = new Map(chunks.flatMap((c) => (c.carParks ?? []).filter((k) => k.kind === "surface").map((k) => [k.id, flat(k.outline)] as const)));
    for (const ring of lots.values()) boxed(this.lots, ring);
    const kerbParks = new Map(chunks.flatMap((c) => (c.carParks ?? []).filter((k) => k.kind !== "surface").map((k) => [k.id, flat(k.outline)] as const)));
    for (const ring of kerbParks.values()) boxed(this.kerbParks, ring);
    this.passages = chunks.flatMap((c) => (c.passages ?? []).map((p) => [p.from, p.to] as const));
    // The gates are solid in the map, with no passage in their chunk (Brama Krakowska), or one off the arch the game cuts
    // (Brama Grodzka, G-183). Their axes run on along the street 4.6 to 8.7 m past the fronts, where the next houses' walls are.
    this.gates = GATE_PASSAGES.flatMap((g) => {
      const rings = chunks.flatMap((c) => c.buildings.filter((b) => b.id === g.building).map((b) => flat(b.outline, b.x, b.z)));
      const len = Math.hypot(g.to.x - g.from.x, g.to.z - g.from.z);
      const at = (s: number): Pt => ({ x: g.from.x + ((g.to.x - g.from.x) * s) / len, z: g.from.z + ((g.to.z - g.from.z) * s) / len });
      const under: number[] = [];
      for (let s = 0; s <= len; s += 0.25) if (rings.some((r) => pointInRing(at(s), r))) under.push(s);
      return under.length > 0 ? [[at(under[0]! - GATE_MOUTH), at(under[under.length - 1]! + GATE_MOUTH)] as const] : [];
    });
  }

  private add(s: Shape, bins = this.bins): void {
    if (s.ring.length < 3) return;
    const shape = { ...s, box: ringBounds(s.ring) };
    bins.insert(shape, shape.box.minX, shape.box.minZ, shape.box.maxX, shape.box.maxZ);
  }

  /** The chunk whose rectangle holds p (half-open, so a point on a shared edge has one owner). */
  chunkAt(p: Pt): LublinChunkData | null {
    for (const c of this.chunkBins.at(p.x, p.z)) if (inRect(p, c.bounds)) return c;
    return null;
  }

  /** Ground height at p from the terrain of its chunk; 0 outside every chunk. */
  heightAt(p: Pt): number {
    const c = this.chunkAt(p);
    return c ? terrainHeightAt(c.terrain, p.x, p.z) : 0;
  }

  /** What lies at p: a building wins, then a road, then the other surfaces in their draw order. */
  surfaceAt(p: Pt): SiteSurface {
    return this.surfaceIn(this.bins, p);
  }

  /** Whether p lies in a building's outline: `surfaceAt(p) === "building"`, asking the buildings alone. */
  inBuilding(p: Pt): boolean {
    for (const ring of this.buildings.at(p.x, p.z)) if (pointInRing(p, ring)) return true;
    return false;
  }

  /** Whether a building's box comes within `reach` of p (a centimetre to spare): with none, no point that near is in a building. */
  buildingNear(p: Pt, reach: number): boolean {
    const r = reach + 0.01;
    return this.buildings.some(p.x - r, p.z - r, p.x + r, p.z + r, () => true);
  }

  /** Whether a bridge's deck's box comes within `reach` of p (a centimetre to spare). */
  deckNear(p: Pt, reach: number): boolean {
    const r = reach + 0.01;
    return this.decks.some(p.x - r, p.z - r, p.x + r, p.z + r, () => true);
  }

  /** What a bridge's deck carries at p (its road or walk), null off every deck. */
  deckAt(p: Pt): SiteSurface {
    return this.surfaceIn(this.decks, p);
  }

  /** The height of the highest deck at p, straight from abutment to abutment as the sim lays it (`deckHeight`); null off every deck. */
  deckHeightAt(p: Pt): number | null {
    let top: number | null = null;
    for (const s of this.decks.at(p.x, p.z)) {
      if (!s.deck || !inRect(p, s.box) || !pointInRing(p, s.ring)) continue;
      const { a, b, ya, yb } = s.deck;
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      top = Math.max(top ?? -Infinity, ya + (yb - ya) * t);
    }
    return top;
  }

  private surfaceIn(bins: SpatialHash<Shape>, p: Pt): SiteSurface {
    let found: SiteSurface = null;
    for (const s of bins.at(p.x, p.z)) {
      if (!pointInRing(p, s.ring)) continue;
      if (s.surface === "building") return "building";
      if (RANK[s.surface ?? "none"]! > RANK[found ?? "none"]!) found = s.surface;
    }
    return found;
  }

  /** The outlines of the road ground at p (a street's band under its axis). */
  roadsAt(p: Pt): (readonly Pt[])[] {
    return this.bins
      .at(p.x, p.z)
      .filter((s) => s.surface === "road" && inRect(p, s.box) && pointInRing(p, s.ring))
      .map((s) => s.ring);
  }

  /** Whether p lies in a car park laid out as a lot. */
  inLot(p: Pt): boolean {
    return this.lots.at(p.x, p.z).some((l) => inRect(p, l.box) && pointInRing(p, l.ring));
  }

  /** Whether p, or a point `reach` metres off it on the four axes, lies in a kerb car park's bays. */
  inKerbPark(p: Pt, reach = 0): boolean {
    const at = (q: Pt) => this.kerbParks.at(q.x, q.z).some((l) => inRect(q, l.box) && pointInRing(q, l.ring));
    if (reach === 0) return at(p);
    return [{ x: 0, z: 0 }, { x: reach, z: 0 }, { x: -reach, z: 0 }, { x: 0, z: reach }, { x: 0, z: -reach }].some((o) => at({ x: p.x + o.x, z: p.z + o.z }));
  }

  /** Whether p lies out of every lot but within `reach` metres of one (on the four axes): in front of its cars. */
  byLot(p: Pt, reach: number): boolean {
    if (this.inLot(p)) return false;
    return [
      { x: reach, z: 0 },
      { x: -reach, z: 0 },
      { x: 0, z: reach },
      { x: 0, z: -reach },
    ].some((o) => this.inLot({ x: p.x + o.x, z: p.z + o.z }));
  }

  /** Whether p lies on a footpath's outline (a market's aisle in the map data, a path across a square). */
  onPath(p: Pt): boolean {
    return this.bins.some(p.x, p.z, p.x, p.z, (s) => s.path === true && pointInRing(p, s.ring));
  }

  /**
   * Whether the paving at p is only an area's (a square's or a courtyard's `square`/`cobble`, no sidewalk, footway or
   * steps over it): ground a building site's fence may take inside its outline (the user's decision of 24.11), where a
   * street's sidewalk or a path through stays open.
   */
  onAreaPaving(p: Pt): boolean {
    let area = false;
    const other = this.bins.some(p.x, p.z, p.x, p.z, (s) => {
      if (s.surface !== "walk" || !pointInRing(p, s.ring)) return false;
      if (s.ground === "square" || s.ground === "cobble") {
        area = true;
        return false;
      }
      return true;
    });
    return area && !other;
  }

  /** The ways (unit vectors) the straight runs of steps within `r` of p climb or descend along, off their ends too. */
  stepRunsNear(p: Pt, r: number): readonly { readonly ux: number; readonly uz: number }[] {
    this.stepRuns ??= [...new Map(this.chunks.flatMap((c) => c.stepRuns ?? []).map((s) => [s.id, s.run])).values()].flatMap(([ax, az, bx, bz]) => {
      const len = Math.hypot(bx! - ax!, bz! - az!);
      return len > 0 ? [{ ax: ax!, az: az!, len, ux: (bx! - ax!) / len, uz: (bz! - az!) / len }] : [];
    });
    return this.stepRuns.filter((s) => {
      const t = (p.x - s.ax) * s.ux + (p.z - s.az) * s.uz;
      return t > -r && t < s.len + r && Math.abs((p.z - s.az) * s.ux - (p.x - s.ax) * s.uz) < STEPS_HALF;
    });
  }

  /** Whether p lies on a flight of steps. */
  onSteps(p: Pt): boolean {
    return this.bins.some(p.x, p.z, p.x, p.z, (s) => s.steps === true && pointInRing(p, s.ring));
  }

  /**
   * Unit vector from the nearest building wall within `reach` metres out to p (a wall lantern's arm), or null; `d` is
   * how far that wall is. With `surface` "road", from the nearest edge of the road ground (the kerb, ADR-0094 stage 5).
   */
  awayFromWall(p: Pt, reach = 2, surface: "building" | "road" = "building"): (Pt & { readonly d: number }) | null {
    let best: (Pt & { readonly d: number }) | null = null;
    let bestD = reach;
    // Cell by cell, each building once (`some`: the order the nearest of equals is picked in); a
    // building whose box misses the square of `reach` round p has no wall within it.
    this.bins.some(p.x - reach, p.z - reach, p.x + reach, p.z + reach, (s) => {
      if (s.surface !== surface) return false;
      s.ring.forEach((a, k) => {
        const b = s.ring[(k + 1) % s.ring.length]!;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        // Not `segmentDistance` of core: `p - a - d·t` rounds differently from its `p - (a + d·t)`, and the way off the wall takes the same terms.
        const d = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
        if (d < bestD && d > 1e-6) {
          bestD = d;
          best = { x: (p.x - a.x - dx * t) / d, z: (p.z - a.z - dz * t) / d, d };
        }
      });
      return false;
    });
    return best;
  }

  /**
   * Whether p lies within `reach` metres of a passage's axis, beyond the facades as far as the
   * passage runs; of a gate's, only across its vault and mouths (the band ends square there).
   */
  nearPassage(p: Pt, reach: number): boolean {
    const near = (a: Pt, b: Pt, square: boolean) => {
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const k = ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1);
      if (square && (k < 0 || k > 1)) return false;
      const t = Math.max(0, Math.min(1, k));
      return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t) < reach;
    };
    return this.passages.some(([a, b]) => near(a, b, false)) || this.gates.some(([a, b]) => near(a, b, true));
  }

  /** Whether p is open ground a thing can stand on: not a building, water or rails. */
  standable(p: Pt): boolean {
    const s = this.surfaceAt(p);
    return s !== "building" && s !== "water" && s !== "rail";
  }
}

/**
 * The chunk of a piece stored at p, its point rounded as the table keeps it, by the import's own
 * half-open `Site.chunkAt` (the game's `chunkAt` is closed and never derives a piece's chunk from its
 * point). A piece off every chunk is a fault of the import, named by `what`.
 */
export const ownerOf = (site: Site, p: Pt, what: string): LublinChunkData => {
  const c = site.chunkAt(p);
  if (!c) throw new Error(`osm:props: ${what} at ${p.x}, ${p.z} lies off every chunk`);
  return c;
};
