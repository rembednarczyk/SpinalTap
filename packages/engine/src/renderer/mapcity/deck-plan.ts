import { segmentDistance, segmentParam } from "@seki/core";
import type { EntityId, Vec3 } from "@seki/core";
import { DECK_DEPTH, DECK_HEADROOM, deckDepth } from "@seki/sim";
import { DRESS_FLAG, type MeshSink, hexColor } from "../mesh-sink";
import { DRAPE_GRID, type HeightAt, SURFACE_CODE, drapeTriangles } from "./ground-plan";
import { type Box2, type P2, boundsOf, pointInRing } from "./polygon";
import { face, quadUv, vertex } from "./sink-ops";

/**
 * Bridges' decks (ADR-0053): the pieces of road and path the map has on a bridge are laid level
 * from abutment to abutment instead of on the valley under them; their open edges get a
 * concrete fascia down to the deck's underside, and the underside closes the deck from below.
 */
export interface DeckAxis {
  readonly a: Vec3;
  readonly b: Vec3;
}

/**
 * Where an edge from `a` to `b` crosses the lines the drape's grid is cut on (`drapeTriangles`):
 * its columns, rows and the cells' diagonals, as parameters along it from 0 to 1. The underside's
 * outline has its corners there, so a fascia broken there too meets it all along (G-743).
 */
const drapeBreaks = (a: P2, b: P2): number[] => {
  const ts = [0, 1];
  for (const f of [(p: P2) => p.x, (p: P2) => p.z, (p: P2) => p.x - p.z]) {
    const [fa, fb] = [f(a) / DRAPE_GRID, f(b) / DRAPE_GRID];
    if (Math.abs(fb - fa) < 1e-9) continue;
    for (let c = Math.floor(Math.min(fa, fb)) + 1; c < Math.max(fa, fb); c++) ts.push((c - fa) / (fb - fa));
  }
  ts.sort((p, q) => p - q);
  return ts.filter((t, i) => i === 0 || t - (ts[i - 1] as number) > 1e-6);
};
const FASCIA = hexColor("#6f6b66", DRESS_FLAG.solid);

/** The deck's height over (x, z): straight from `a` to `b` along the axis, level across it. */
export const deckHeight = (d: DeckAxis, x: number, z: number): number => {
  const t = segmentParam(x, z, d.a.x, d.a.z, d.b.x, d.b.z);
  return d.a.y + (d.b.y - d.a.y) * t;
};

/** The decks of the spawned ground, for the height the pieces on them (and their markings) are laid at. */
export class Decks {
  private readonly pieces = new Map<EntityId, { readonly ring: readonly P2[]; readonly deck: DeckAxis; readonly bounds: Box2; readonly surface: (x: number, z: number) => number }>();

  add(id: EntityId, ring: readonly P2[], deck: DeckAxis): void {
    this.pieces.set(id, { ring, deck, bounds: boundsOf(ring), surface: (x, z) => deckHeight(deck, x, z) });
  }

  remove(id: EntityId): void {
    this.pieces.delete(id);
  }

  /** The piece of the highest deck over (x, z) (within DECK_HEADROOM of `under`, see `heightAt`), null off every bridge. */
  private highest(x: number, z: number, under?: number): { readonly y: number; readonly surface: (x: number, z: number) => number } | null {
    let best: { y: number; surface: (x: number, z: number) => number } | null = null;
    for (const p of this.pieces.values()) {
      const b = p.bounds;
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ || !pointInRing({ x, z }, p.ring)) continue;
      const y = deckHeight(p.deck, x, z);
      if (under !== undefined && y - under > DECK_HEADROOM) continue;
      if (best === null || y > best.y) best = { y, surface: p.surface };
    }
    return best;
  }

  /** Whether (x, z) lies in the box of a piece: away from them there is no deck, whatever lies under it. */
  readonly near = (x: number, z: number): boolean => {
    for (const p of this.pieces.values()) {
      const b = p.bounds;
      if (!(x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ)) return true;
    }
    return false;
  };

  /**
   * The highest deck over (x, z), or null off every bridge. For a way on the terrain at `under`,
   * only the decks within DECK_HEADROOM of it: under a higher one it stays on the terrain (G-062).
   */
  readonly heightAt = (x: number, z: number, under?: number): number | null => this.highest(x, z, under)?.y ?? null;

  /** That deck's height carried on past its outline (its axis), for `HeightAt.surfaceAt`; null off every bridge. */
  readonly surfaceAt = (x: number, z: number, under?: number): ((x: number, z: number) => number) | null => this.highest(x, z, under)?.surface ?? null;

  /**
   * Off every deck, within `margin` of a piece's outline: the highest such deck (within DECK_HEADROOM of `under`) carried
   * on to (x, z) along its axis, and how far off its outline (x, z) is; null away from every bridge.
   */
  besideAt(x: number, z: number, under: number, margin: number): { readonly y: number; readonly off: number } | null {
    let best: { y: number; off: number } | null = null;
    for (const p of this.pieces.values()) {
      const b = p.bounds;
      if (x < b.minX - margin || x > b.maxX + margin || z < b.minZ - margin || z > b.maxZ + margin) continue;
      const y = deckHeight(p.deck, x, z);
      if (y - under > DECK_HEADROOM || (best !== null && y <= best.y)) continue;
      const off = ringDistance(x, z, p.ring);
      if (off <= margin) best = { y, off };
    }
    return best;
  }
}

/** Distance from (x, z) to the edges of `ring`. */
const ringDistance = (x: number, z: number, ring: readonly P2[]): number => {
  let d = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i] as P2;
    const b = ring[(i + 1) % ring.length] as P2;
    d = Math.min(d, segmentDistance(x, z, a.x, a.z, b.x, b.z));
  }
  return d;
};

/**
 * How far beside a deck its lights' road is the deck carried on (m), and over how much more it eases to the terrain: the
 * pool and the beams of a car on a lane of a bridge (8-13 m wide in the data) spill over its edge, where a valley under
 * the samples pulled them under the deck (G-1684).
 */
const DECK_BESIDE = 4;
const DECK_BESIDE_EASE = 4;

/**
 * The road a thing at height `near` drives on at (x, z): the deck there within DECK_HEADROOM over `near` (a car on a
 * bridge, not one under it) or the terrain, whichever is nearer `near`; null where neither is known. The cars' headlights
 * read the grade of the road ahead by it (ADR-0134): off the terrain alone the abutment's valley pulled their pools
 * under the deck (G-1684). The simulation drives its cars on the decks alike (`roadHeightAt` in `world/drive-surface.ts`).
 * Beside a deck (DECK_BESIDE, easing to the terrain over DECK_BESIDE_EASE) the deck carried on stands for a valley lower
 * than it: the lights of a car on a lane of a narrow bridge reach past its edge, and the valley pulled them under the deck.
 */
export const roadHeight =
  (decks: Decks, terrain: (x: number, z: number) => number | null) =>
  (x: number, z: number, near: number): number | null => {
    const ground = terrain(x, z);
    let deck = decks.heightAt(x, z, near);
    if (deck === null) {
      const beside = decks.besideAt(x, z, near, DECK_BESIDE + DECK_BESIDE_EASE);
      // Over a valley only: a ground over the deck carried on (a hill past its end, a cutting) is the road's itself.
      if (beside) deck = ground === null ? beside.y : Math.max(ground, beside.y + (ground - beside.y) * Math.max(0, Math.min(1, (beside.off - DECK_BESIDE) / DECK_BESIDE_EASE)));
    }
    if (deck === null || ground === null) return deck ?? ground;
    return Math.abs(deck - near) <= Math.abs(ground - near) ? deck : ground;
  };

/**
 * The fascia along the edges of a deck piece that look out over the valley (no other deck beyond
 * them). With the `terrain`, it is thinner over a way under the bridge.
 */
export const planDeckEdges = (sink: MeshSink, ring: readonly P2[], h: HeightAt, lift: number, onDeck: (x: number, z: number) => boolean, terrain?: HeightAt): void => {
  const meta = [SURFACE_CODE.kerb, 0] as const;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i] as P2;
    const b = ring[(i + 1) % ring.length] as P2;
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 0.3) continue;
    // Outward normal of a counter-clockwise ring.
    const nx = (b.z - a.z) / len;
    const nz = -(b.x - a.x) / len;
    if (onDeck((a.x + b.x) / 2 + nx * 0.3, (a.z + b.z) / 2 + nz * 0.3)) continue;
    // Over a way under the bridge the depth follows the terrain: broken where the underside is.
    const ts = terrain ? drapeBreaks(a, b) : [0, 1];
    const at = (t: number) => {
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const y = h(x, z);
      return { x, z, y: y + lift, depth: terrain ? deckDepth(y, terrain(x, z)) : DECK_DEPTH, u: len * t };
    };
    for (let k = 0; k + 1 < ts.length; k++) {
      const [p, q] = [at(ts[k] as number), at(ts[k + 1] as number)];
      quadUv(
        sink,
        [
          { x: p.x, y: p.y - p.depth, z: p.z },
          { x: q.x, y: q.y - q.depth, z: q.z },
          { x: q.x, y: q.y, z: q.z },
          { x: p.x, y: p.y, z: p.z },
        ],
        { x: nx, y: 0, z: nz },
        FASCIA,
        [
          [p.u, 0],
          [q.u, 0],
          [q.u, 1],
          [p.u, 1],
        ],
        meta,
      );
    }
  }
};

/**
 * The deck's underside under a piece: its outline `DECK_DEPTH` below the deck, facing down, for
 * the view from the river bank. With the `terrain`, it is higher over a way under the bridge.
 */
export const planDeckUnderside = (sink: MeshSink, ring: readonly P2[], h: HeightAt, lift: number, terrain?: HeightAt): void => {
  const down = { x: 0, y: -1, z: 0 };
  const meta = [SURFACE_CODE.kerb, 0] as const;
  const under = (p: P2) => {
    const y = h(p.x, p.z);
    return y + lift - (terrain ? deckDepth(y, terrain(p.x, p.z)) : DECK_DEPTH);
  };
  for (const tri of drapeTriangles(ring)) {
    const [a, b, c] = tri.map((p) => vertex(sink, { x: p.x, y: under(p), z: p.z }, down, FASCIA, [p.x, p.z], meta)) as [number, number, number];
    face(sink, a, b, c, down);
  }
};
