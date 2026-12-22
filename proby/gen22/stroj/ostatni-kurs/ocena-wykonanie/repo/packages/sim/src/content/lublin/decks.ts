import type { GroundPoint } from "@seki/core";
import { minusConvex } from "../../world/convex-clip";
import { DECK_DEPTH, type GroundDeck, deckAt, deckOf, groundOver } from "../../world/deck";
import { lazyMap } from "../lazy";
import { type Box, boxOfPairs } from "./chunk-reach";
import { MAP_CHUNKS, MAP_REACH, rawHeight } from "./map-chunks";
import { LISTED_OVERHANG, deckHeights, decksNear, ownFlightsNear } from "./terrain-items";
import { TileMemo } from "./tile-memo";
import type { FlatPoints, LublinChunkData, LublinFlightData, LublinGroundData } from "./types";

/**
 * How far past its chunk a flight's band and margin reach (m): the flight, listed in the chunks it
 * reaches, then the band's half and the import's rounding, with a margin. Past its line, more than enough.
 */
const FLIGHT_REACH = LISTED_OVERHANG + 3;
const touches = (a: GroundDeck["box"], b: GroundDeck["box"]): boolean => a.minX <= b.maxX && b.minX <= a.maxX && a.minZ <= b.maxZ && b.minZ <= a.maxZ;

/** Half the band of a flight of steps the import lays (m). */
const BAND_HALF = 1.5;
/**
 * Half a flight's deck: the band, a walker's body (0.38 m) and the import's rounding, so the
 * drawn treads all lie on it and a walker stands on them while its body is over them.
 */
const FLIGHT_HALF = BAND_HALF + 0.4;
/** The import rounds the steps' bands to 0.1 m: a niche takes them whole. */
const ROUNDING = 0.1;

const cross = (p: GroundPoint, q: GroundPoint): number => p.x * q.z - p.z * q.x;

/** The bisector at `p` of the bend from `u` (along the run, out of `p`) to `next`, or null at an end of the flight. */
const bisector = (p: GroundPoint, u: GroundPoint, next?: GroundPoint): GroundPoint | null => {
  const d = next ? Math.hypot(next.x - p.x, next.z - p.z) : 0;
  return next && d > 0 ? { x: u.x + (next.x - p.x) / d, z: u.z + (next.z - p.z) / d } : null;
};

/** One end of a run at a bend: the run's landing there, and the corners of the band on the bend's inner side. */
interface BendEnd {
  /** How far along the run the landing reaches: as far as the bisector across the band. */
  readonly land: number;
  /** On the bisector, the band's edge, and the margin's corner there. */
  readonly onBand: GroundPoint;
  readonly onMargin: GroundPoint;
  /** The margin's edge level with the landing's end. */
  readonly cut: GroundPoint;
}

/** The band of a flight's run from `a` up to `b` (its ring), and its ends at the bends. */
interface RunBand {
  readonly ring: readonly GroundPoint[];
  readonly endA: BendEnd | null;
  readonly endB: BendEnd | null;
}

/**
 * The band of a flight's run from `a` up to `b`. At a bend, to `before` below `a` or `after`
 * past `b`, the band ends on the bisector, so each run keeps its own band where two overlap; on
 * the bend's inner side the margin past the band stops level with the landing's end, the rest
 * of the corner being the bend's landing (`bendLanding`). At the deck the band goes on square
 * `past` m beyond `b`, level there, over both corners of the turn onto the deck's run (else a
 * hole to the terrain 3.5 m down between the two bands). `half` m either side of the axis, the
 * landings measured on the band `band` m either side (a niche takes both at its own width).
 */
const runBand = (a: GroundPoint, b: GroundPoint, before?: GroundPoint, after?: GroundPoint, past = 0, half = FLIGHT_HALF, band = BAND_HALF): RunBand => {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const u = { x: (b.x - a.x) / len, z: (b.z - a.z) / len };
  const n = { x: -u.z, z: u.x };
  // Along the run, where the band's edge `s` m off the axis meets the bisector `m`.
  const along = (s: number, m: GroundPoint) => (Math.abs(cross(u, m)) > 1e-6 ? (-s * cross(n, m)) / cross(u, m) : 0);
  const at = (p: GroundPoint, s: number, t: number) => ({ x: p.x + n.x * s + u.x * t, z: p.z + n.z * s + u.z * t });
  // `into` is +1 at `a` (the run goes on along u) and -1 at `b`.
  const bend = (p: GroundPoint, m: GroundPoint | null, into: number): { readonly end: BendEnd | null; readonly corners: (side: number) => GroundPoint[] } => {
    if (!m) return { end: null, corners: (s) => [at(p, s * half, into < 0 ? past : 0)] };
    const inner = along(band, m) * into > 0 ? 1 : -1;
    const land = Math.abs(along(band, m));
    const end = { land, onBand: at(p, inner * band, along(inner * band, m)), onMargin: at(p, inner * half, along(inner * half, m)), cut: at(p, inner * half, into * land) };
    return { end, corners: (s) => (s === inner ? [end.onBand, end.cut] : [at(p, s * half, along(s * half, m))]) };
  };
  const ea = bend(a, bisector(a, u, before), 1);
  const eb = bend(b, past > 0 ? null : bisector(b, { x: -u.x, z: -u.z }, after), -1);
  // Around the band: up its left edge from `a` to `b`, back down its right edge.
  const ring = [...ea.corners(-1), ...eb.corners(-1).reverse(), ...eb.corners(1), ...ea.corners(1).reverse()];
  // At the deck the landing reaches as far as the bisector of the turn onto it, past the band.
  const top = past > 0 && after ? bend(b, bisector(b, { x: -u.x, z: -u.z }, after), -1).end : null;
  return { ring, endA: ea.end, endB: eb.end ?? top };
};

const boxOf = (ring: readonly GroundPoint[]): GroundDeck["box"] => {
  const xs = ring.map((p) => p.x);
  const zs = ring.map((p) => p.z);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
};

/**
 * A flight's run as a deck on its band, from `ya` at `a` to `yb` at `b`, level on its landings:
 * a deck is level across its axis, so two runs meet on the bisector of a bend at one height only
 * on a landing there, as stairs have (else a 0.4 m wall across the bend).
 */
const runDeck = (a: GroundPoint, b: GroundPoint, ya: number, yb: number, band: RunBand): GroundDeck => {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const u = { x: (b.x - a.x) / len, z: (b.z - a.z) / len };
  const [la, lb] = [band.endA?.land ?? 0, band.endB?.land ?? 0];
  return { ring: band.ring, a: { x: a.x + u.x * la, z: a.z + u.z * la }, b: { x: b.x - u.x * lb, z: b.z - u.z * lb }, ya, yb, box: boxOf(band.ring), flight: true };
};

/**
 * The landing of a bend at `p` (height `y`) on its inner side past the band: the corner between
 * the two runs' margins, level with both runs' landings, which their own bands leave out (the
 * margin of each run reaches there beyond its landing, 0.6 m higher or lower than the other's).
 */
const bendLanding = (p: GroundPoint, y: number, below: BendEnd, above: BendEnd): GroundDeck => {
  const ring = [below.cut, below.onMargin, above.cut, below.onBand];
  return { ring, a: p, b: p, ya: y, yb: y, box: boxOf(ring), flight: true };
};

/**
 * The flights of steps hung off a bridge's deck (G-255): a flight of the map whose top lies on a
 * deck more than `DECK_DEPTH` over the terrain where the flight leaves it, so the flight's treads
 * on the terrain would drop off the deck's edge. The steps from the viaduct of Zamkowa run down
 * beside it over the NMT interpolated under the deck: 3.2 m under the deck where they leave it,
 * 1.4 m lower than at the bend below. The flight from its foot up to where it leaves the deck is
 * a deck of its own, run by run with landings at the bends, at an even grade from the terrain at
 * the foot (where the ground across the band is within a step of it) up to the deck's height; its
 * runs on the deck stay on it. Not a ramp of the terrain: on its 2.5 m grid a band 3 m wide
 * standing 3 m over the ground beside it comes out up to 1.6 m low (bilinear, G-236 round 2).
 */
interface FlightParts {
  readonly decks: readonly GroundDeck[];
  readonly niches: readonly GroundPoint[][];
  readonly tops: readonly GroundDeck[];
}
const NO_PARTS: FlightParts = { decks: [], niches: [], tops: [] };

/** A flight's parts over the bridges' decks round it (`bridges`, those whose outline may hold its points). */
const partsOver = (f: LublinFlightData, bridges: readonly GroundDeck[]): FlightParts => {
  const out: GroundDeck[] = [];
  const niches: GroundPoint[][] = [];
  const tops: GroundDeck[] = [];
  const pts: GroundPoint[] = [];
  for (let i = 0; i + 1 < f.line.length; i += 2) pts.push({ x: f.line[i]!, z: f.line[i + 1]! });
  let k = pts.length;
  while (k > 0 && deckAt(bridges, pts[k - 1]!.x, pts[k - 1]!.z) !== null) k--;
  if (k === 0 || k === pts.length) return NO_PARTS;
  const top = pts[k]!;
  const y = deckAt(bridges, top.x, top.z)!;
  const yFoot = rawHeight(pts[0]!.x, pts[0]!.z);
  if (y - rawHeight(top.x, top.z) <= DECK_DEPTH || y <= yFoot) return NO_PARTS;
  const bands = pts.slice(0, k).map((p, i) => runBand(p, pts[i + 1]!, pts[i - 1], pts[i + 2], i + 1 < k ? 0 : FLIGHT_HALF));
  // Its niche in the bridges' decks: the steps' band, to the run's top, no further (G-274).
  for (let i = 0; i < k; i++) niches.push([...runBand(pts[i]!, pts[i + 1]!, pts[i - 1], i + 1 < k ? pts[i + 2] : undefined, 0, BAND_HALF + ROUNDING, BAND_HALF + ROUNDING).ring]);
  for (let i = k; i + 1 < pts.length; i++) {
    const ring = runBand(pts[i]!, pts[i + 1]!, pts[i - 1], pts[i + 2], 0, BAND_HALF + ROUNDING, BAND_HALF + ROUNDING).ring;
    tops.push({ ring, a: pts[i]!, b: pts[i + 1]!, ya: y, yb: y, box: boxOf(ring) });
  }
  // The grade is even over the runs between the landings.
  const climb = bands.map((band, i) => Math.max(0, Math.hypot(pts[i + 1]!.x - pts[i]!.x, pts[i + 1]!.z - pts[i]!.z) - (band.endA?.land ?? 0) - (band.endB?.land ?? 0)));
  const total = climb.reduce((a, c) => a + c, 0) || 1;
  let yA = yFoot;
  bands.forEach((band, i) => {
    const yB = yA + ((y - yFoot) * climb[i]!) / total;
    out.push(runDeck(pts[i]!, pts[i + 1]!, yA, yB, band));
    const next = bands[i + 1];
    if (band.endB && next?.endA) out.push(bendLanding(pts[i + 1]!, yB, band.endB, next.endA));
    yA = yB;
  });
  return { decks: out, niches, tops };
};

/** The decks round a cell of the map (ADR-0115 B3b): those whose boxes reach it, in the order of the whole map's lists. */
interface Around {
  /** The bridges' pieces (the whole map's in table order, `BRIDGE_DECKS`). */
  readonly bridges: readonly GroundDeck[];
  /** The flights hung off them, over the whole map in the table's order. */
  readonly flights: readonly GroundDeck[];
  /** The bridges', then the flights': the ground's. */
  readonly ground: readonly GroundDeck[];
  readonly tops: readonly GroundDeck[];
}
/** Side of a cell of the decks' lookup (m). */
const CELL = 32;
/** How far past a cell a deck's box still counts (m): a flight's box a metre off a point leaves no room under a deck (`deck.ts`, `BY_FLIGHT`). */
const CELL_MARGIN = 2;
/** Is (x, z) in the deck's box? A deck is ground only over its outline, which the box holds: the cheap test first. */
const inBox = (d: GroundDeck, x: number, z: number): boolean => x >= d.box.minX && x <= d.box.maxX && z >= d.box.minZ && z <= d.box.maxZ;

/**
 * Where the bridges' decks come from (ADR-0115 B3c6d1e): in the game the table baked with their chunks
 * (`decksNear`, `deckHeights`); in the bake's pass over the whole map the map's data alone (`makeDeck` with
 * `rawHeight`), so `pnpm map:bake` never reads the table it writes.
 */
export interface DeckSource {
  /** The bridges' decks whose outlines may hold a point of the box (a flight's line). */
  readonly bridges: (box: Box) => readonly GroundDeck[];
  /** A bridge's piece's heights at its axis's ends, by its outline. */
  readonly heights: (outline: readonly number[]) => readonly [number, number];
}

/**
 * The ground over the bridges' decks and the flights hung off them (ADR-0053, G-255, G-274), from a source of the
 * bridges' decks. Everything per flight, per piece and per cell of the lookup is computed once, nothing kept when it
 * fails (k1498). Pattern: Strategy (GoF) for the source; the game's one instance is below. What it keeps of a tile goes
 * with it (ADR-0115 B3c8b): per flight by the tile's own objects (a tile back in brings new ones; a flight's parts read
 * the baked decks and the raw terrain alone); per piece and per cell once a chunk it read is no longer held, as a
 * bridge's piece reads the flights of the chunks round it, of other tiles too (v1667).
 */
export class DeckGround {
  private readonly parts = new WeakMap<LublinFlightData, FlightParts>();
  private readonly pieces = new TileMemo<LublinGroundData, readonly GroundDeck[]>();
  private readonly around = new TileMemo<number, Around>();
  constructor(private readonly source: DeckSource) {}

  /** Per flight a chunk lists first (ADR-0115 B3b; B3c6d1e: per flight, so the flights near a place read the map round them alone). */
  private flightParts(f: LublinFlightData): FlightParts {
    let found = this.parts.get(f);
    if (!found) {
      found = partsOver(f, this.source.bridges(boxOfPairs(f.line)));
      this.parts.set(f, found);
    }
    return found;
  }

  /** The parts of the flights listed in the chunks near a box whose lines come within `FLIGHT_REACH` of it, in the table's order. */
  flightsNear(box: Box): readonly FlightParts[] {
    return MAP_REACH.near(box, FLIGHT_REACH).flatMap((c) => ownFlightsNear(c, box, FLIGHT_REACH).map((f) => this.flightParts(f)));
  }

  /**
   * A bridge's piece (its outline) without the niches of the flights of steps hung off it (G-274):
   * the steps from the viaduct of Zamkowa run down in a niche of its sidewalk, by the north-west
   * balustrade, and the map's outline of the viaduct reaches 1–1.5 m over the steps' band. Where
   * the band is, the steps are drawn and walked, not the sidewalk's slab over them; elsewhere the
   * deck as the map has it. Convex pieces, the outline as it is where no niche reaches it.
   */
  bridgePieces(outline: FlatPoints): GroundPoint[][] {
    const ring: GroundPoint[] = [];
    for (let i = 0; i + 1 < outline.length; i += 2) ring.push({ x: outline[i]!, z: outline[i + 1]! });
    const box = boxOf(ring);
    let pieces = [ring];
    for (const n of this.flightsNear(box).flatMap((f) => f.niches)) if (touches(boxOf(n), box)) pieces = pieces.flatMap((p) => minusConvex(p, n));
    return pieces;
  }

  /**
   * A bridge's piece's decks (ADR-0053): level from abutment to abutment at the terrain's height there (the source's
   * `heights`), over the valley, without the niches of the flights down beside it (`bridgePieces`, G-274): drawn and
   * walked alike. Per piece (B3c6d1e), so a cell reads the pieces reaching it alone.
   */
  private piecesOf(c: LublinChunkData, g: LublinGroundData, deck: FlatPoints): readonly GroundDeck[] {
    let found = this.pieces.get(g);
    if (!found) {
      const d = deckOf(g.outline, deck, ...this.source.heights(g.outline));
      const pieces = this.bridgePieces(g.outline);
      found = pieces.length === 1 && pieces[0]!.length === d.ring.length ? [d] : pieces.map((ring) => ({ ...d, ring, box: boxOf(ring) }));
      // Made of its chunk and of the chunks whose flights `bridgePieces` cut it by (v1667): gone once one is no longer held.
      this.pieces.set(g, found, [c, ...MAP_REACH.near(boxOfPairs(g.outline), FLIGHT_REACH)]);
    }
    return found;
  }

  /** A chunk's bridges' pieces whose outlines reach the box (all of them without one), in the order of its ground. */
  bridgeDecksOf(c: LublinChunkData, box?: Box): readonly GroundDeck[] {
    return c.ground.flatMap((g) => (g.deck && (!box || touches(boxOfPairs(g.outline), box)) ? this.piecesOf(c, g, g.deck) : []));
  }

  private aroundAt(x: number, z: number): Around {
    const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    const key = (cx + 32768) * 65536 + (cz + 32768);
    let found = this.around.get(key);
    if (!found) {
      const box = { minX: cx * CELL - CELL_MARGIN, maxX: (cx + 1) * CELL + CELL_MARGIN, minZ: cz * CELL - CELL_MARGIN, maxZ: (cz + 1) * CELL + CELL_MARGIN };
      const meets = (d: GroundDeck) => touches(d.box, box);
      const bridges = MAP_REACH.near(box, 0).flatMap((c) => this.bridgeDecksOf(c, box).filter(meets));
      const near = this.flightsNear(box);
      const flights = near.flatMap((f) => f.decks.filter(meets));
      found = { bridges, flights, ground: [...bridges, ...flights], tops: near.flatMap((f) => f.tops.filter(meets)) };
      // Made of the chunks near the cell it read, the flights' farther reach holding the bridges' (B3c8b).
      this.around.set(key, found, MAP_REACH.near(box, FLIGHT_REACH));
    }
    return found;
  }

  /** The highest bridge deck over (x, z), or null off the bridges. */
  bridgeDeckAt(x: number, z: number): number | null {
    return deckAt(this.aroundAt(x, z).bridges, x, z);
  }

  /** The ground at (x, z) over the terrain at `terrain` there: a bridge's deck, or a flight hung off one (G-255), or the terrain. */
  deckGroundAt(x: number, z: number, terrain: number): number {
    return groundOver(this.aroundAt(x, z).ground, x, z, terrain);
  }

  /**
   * The bridge's deck under (x, z) where a run of a flight hung off it (G-255) stays on the deck,
   * or null: the top run of the steps from the viaduct of Zamkowa is its upper landing on the
   * sidewalk, while the terrain 2-3 m under the deck there would leave it room for a way under the
   * bridge (G-062), and its steps were laid down there (G-330).
   */
  flightTopAt(x: number, z: number): GroundDeck | null {
    const around = this.aroundAt(x, z);
    return around.tops.some((t) => deckAt([t], x, z) !== null) ? (around.bridges.find((d) => deckAt([d], x, z) !== null) ?? null) : null;
  }

  /** The flight hung off a bridge (G-255) whose band holds (x, z) off the bridges' decks (G-274), or null. */
  flightDeckAt(x: number, z: number): GroundDeck | null {
    const around = this.aroundAt(x, z);
    return deckAt(around.bridges, x, z) === null ? (around.flights.find((f) => inBox(f, x, z) && deckAt([f], x, z) !== null) ?? null) : null;
  }
}

/** The game's: the bridges' decks baked with their chunks (`decksNear`, `deckHeights`, ADR-0115 B3c6d1e). */
const GAME = new DeckGround({ bridges: (box) => decksNear(box, 0), heights: deckHeights });
export const bridgePieces = (outline: FlatPoints): GroundPoint[][] => GAME.bridgePieces(outline);
const IDS = MAP_CHUNKS.map((c) => c.id);
const chunkOf = (id: string): LublinChunkData => MAP_CHUNKS.find((c) => c.id === id)!;
/** A chunk's bridges' pieces, each kept with the chunks it was made of (`DeckGround.pieces`, v1667), not by its chunk alone. */
export const bridgeDecksOf = (c: LublinChunkData): readonly GroundDeck[] => GAME.bridgeDecksOf(c);
export const BRIDGE_DECKS: ReadonlyMap<string, readonly GroundDeck[]> = lazyMap(IDS, (id) => bridgeDecksOf(chunkOf(id)), true);

/** The ground's decks of the map by chunk: its bridges' pieces and the flights hung off them that reach into it (G-255). */
export const GROUND_DECKS: ReadonlyMap<string, readonly GroundDeck[]> = lazyMap(IDS, (id) => {
  const c = chunkOf(id);
  return [...BRIDGE_DECKS.get(id)!, ...GAME.flightsNear(c.bounds).flatMap((f) => f.decks.filter((d) => touches(d.box, c.bounds)))];
}, true);
export const bridgeDeckAt = (x: number, z: number): number | null => GAME.bridgeDeckAt(x, z);
export const deckGroundAt = (x: number, z: number, terrain: number): number => GAME.deckGroundAt(x, z, terrain);
export const flightTopAt = (x: number, z: number): GroundDeck | null => GAME.flightTopAt(x, z);
export const flightDeckAt = (x: number, z: number): GroundDeck | null => GAME.flightDeckAt(x, z);
