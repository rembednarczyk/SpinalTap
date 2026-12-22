import type { GroundPoint, StreetPropItem, StreetPropKind, ViewDescriptor } from "@seki/core";
import type { PrismDef } from "../../world/prism";
import type { StaticProp } from "../builders";

/**
 * Street furniture as solids of the simulation (ADR-0050). The renderer draws every piece of
 * `LUBLIN_STREET_PROPS` as scenery (ADR-0047); here the pieces a body really stumbles on get
 * cheap convex prisms in the piece's own frame (front +z, foot at the origin, turned by its
 * yaw like the renderer's models): benches, bollards, bins, lamp posts, tree trunks, kiosks,
 * bus shelters, machines, columns and monuments, bike racks with their bikes, hydrants, food
 * carts and containers, the market's stock and the food booths. Small things (manholes, plates, signs, planters, shrubs, wall lanterns
 * on facades) have none.
 */

/** A box in the piece's frame: centre (x, z), half extents, height; its bottom `SINK` under the foot, or `bottom` (a lamp's pier, from the ground). */
interface Box {
  readonly x: number;
  readonly z: number;
  readonly hx: number;
  readonly hz: number;
  readonly top: number;
  readonly bottom?: number;
}

/** A round post in the piece's frame: centre, radius, height (an octagon). */
interface Post {
  readonly x: number;
  readonly z: number;
  readonly r: number;
  readonly top: number;
}

type Part = Box | Post;

const box = (x: number, z: number, hx: number, hz: number, top: number): Box => ({ x, z, hx, hz, top });
const post = (r: number, top: number, x = 0, z = 0): Post => ({ x, z, r, top });

/** Shape counts per kind, as the renderer's `PROP_SHAPES` (the low bits of `variant`); a tree's solid is by `treeGirth`. */
const SHAPES: Partial<Record<StreetPropKind, number>> = { bench: 2, monument: 6, artwork: 6, flagpole: 2, "bike-rack": 4, container: 2, "market-goods": 4, clutter: 16 };
const shapeOf = (kind: StreetPropKind, variant: number): number => variant % (SHAPES[kind] ?? 1);
/**
 * A tree's size, as `treeScale` of `@seki/core` (G-422, G-423): an oak's or a poplar's from its step
 * over 0xf400 (two variants, one per species, a step), a measured tree's from its step over 0xf000
 * (three variants a step), one narrowed by walls from its step of two over 0xf580 (25 variants a
 * step, G-814), else 0.8 to 1.25 from bits 4 to 7. Its own copy, as the importer loads
 * this module in plain Node, where only types come from the core's index.
 */
export const treeScale = (variant: number): number => {
  const step = (k: number) => Math.round((0.7 + k * 0.01) * 100) / 100;
  if (variant >= 0xf580) return step(2 * Math.floor((variant - 0xf580) / 25));
  if (variant >= 0xf400) return step(Math.floor((variant - 0xf400) / 2));
  return variant >= 0xf000 ? step(Math.floor((variant - 0xf000) / 3)) : 0.8 + 0.45 * (((variant >> 4) % 16) / 15);
};

/**
 * A tree's trunk radius at size 1 by its species (`treeSpecies` of `@seki/core`), a little over the
 * renderer's (`TRUNK` in `prop-green.ts`): lime, maple and horse chestnut 0.26, oak 0.42, poplar 0.45.
 */
const TREE_GIRTH: readonly number[] = [0.28, 0.28, 0.28, 0.44, 0.47];
/** The share of its width a tree narrowed by walls is drawn at, over 0xf580 (`TREE_SPREADS` of `@seki/core`, G-814): its trunk with it. */
const TREE_SPREADS: readonly number[] = [0.85, 0.7, 0.55, 0.45, 0.35];
export const treeGirth = (variant: number): number => {
  if (variant >= 0xf580) return TREE_GIRTH[(variant - 0xf580) % 5]! * treeScale(variant) * TREE_SPREADS[Math.floor((variant - 0xf580) / 5) % 5]!;
  return TREE_GIRTH[variant >= 0xf400 ? 3 + ((variant - 0xf400) % 2) : variant % 3]! * treeScale(variant);
};

/**
 * A black cast-iron bollard of Lublin's centre (G-032, G-819; Plac Łokietka, Plac Wolności), as
 * the renderer draws it: a round shaft `shaft` in radius on a foot `foot` in radius and
 * `footHeight` tall, a ball `ball` in radius under a small finial up to `height`. Its chain hangs
 * from the shaft at `chainY`, a band of links `chain` half wide, sagging by `sag` of its span.
 * Its solid is a post of `radius` (the shaft with the foot). Its `variant` holds its chains
 * (`bollardChains`).
 */
export const BOLLARD = { shaft: 0.05, foot: 0.075, footHeight: 0.15, ball: 0.06, height: 0.95, chainY: 0.75, chain: 0.0225, sag: 0.09, radius: 0.08 } as const;

/** Monument and artwork solids by shape: obelisk, figure on a plinth, Koziołek, abstract, stele, wayside shrine. */
const MONUMENT_PARTS: readonly Box[] = [box(0, 0, 1.4, 1.4, 11), box(0, 0, 0.9, 0.9, 3.5), box(0, 0, 0.45, 0.3, 1.2), box(0, 0, 0.5, 0.5, 2.6), box(0, 0, 0.65, 0.35, 1.65), box(0, 0, 0.45, 0.45, 3.1)];

/**
 * The market's stock beside a stall (ADR-0058 stage 3), by shape: cartons on a pallet, barrels,
 * crates of produce, goods under a canvas on posts.
 */
const MARKET_GOODS: readonly Box[] = [box(0, 0, 0.6, 0.4, 1.0), box(0, 0, 0.62, 0.32, 0.95), box(0, 0, 0.55, 0.4, 0.9), box(0, 0, 0.7, 0.5, 1.4)];

/**
 * A food booth (yatai, ADR-0058 stage 3) in its frame, front +z where the customers sit: the counter
 * 2.1 x 0.6 m, the roof on four posts 2.4 m tall over it and the cook behind it, three stools.
 */
export const FOOD_STALL = {
  counter: { x: 0, z: 0.1, hx: 1.05, hz: 0.3, top: 1.05 },
  posts: [
    [-1.05, -0.7],
    [1.05, -0.7],
    [-1.05, 0.4],
    [1.05, 0.4],
  ] as const,
  roof: 2.4,
  stools: [-0.65, 0, 0.65] as const,
  stoolZ: 0.85,
} as const;

/**
 * The layouts of the building sites' pieces (`sites.ts` of `@seki/core`, ADR-0087), its own copy
 * as for `treeScale`: the fence's length and rise, the gate's opening and the side its leaf is
 * parked on (local x, drawn only), in the variant's bits.
 */
export const SITE = {
  fenceLength: (v: number): number => (v & 511) / 100,
  fenceRise: (v: number): number => (((v >> 9) & 255) - 128) / 100,
  gate: (v: number): { readonly width: number; readonly leaf: 1 | -1 } => ({ width: (v & 1) === 1 ? 1.2 : 6, leaf: (v & 8) !== 0 ? 1 : -1 }),
  // Stage 2: the crane's height (its mast's half side 0.8 m), the scaffold's length, height and rise (1.3 m deep from the wall's side).
  craneHeight: (v: number): number => (v & 1023) / 10,
  scaffold: (v: number): { readonly length: number; readonly height: number; readonly rise: number } => ({ length: (v & 1023) / 10, height: ((v >> 10) & 511) / 10, rise: (((v >> 21) & 255) - 128) / 100 }),
} as const;

/**
 * The odds and ends' solids by shape (ADR-0096), its own copy of `CLUTTER_SHAPES` of `@seki/core` as
 * for `SITE` (the importer runs this file without the core's index); a test holds the two equal.
 */
export const CLUTTER_SOLIDS: readonly ({ readonly hx: number; readonly hz: number; readonly top: number } | null)[] = [
  null,
  null,
  null,
  null,
  { hx: 0.31, hz: 0.29, top: 1.0 },
  null,
  null,
  { hx: 0.42, hz: 0.42, top: 1.05 },
  null,
  { hx: 0.2, hz: 0.2, top: 0.75 },
  { hx: 0.78, hz: 0.35, top: 0.81 },
  { hx: 0.53, hz: 0.3, top: 0.8 },
  { hx: 1.0, hz: 0.25, top: 1.1 },
  { hx: 1.0, hz: 0.25, top: 1.1 },
  { hx: 1.42, hz: 0.3, top: 1.1 },
  { hx: 1.38, hz: 0.3, top: 1.1 },
];

/**
 * How high a lamp's foot stands on a low wall's crown, as `lampMount` of `@seki/core` (G-1122):
 * bits 16-19 of its variant in decimetres. Its own copy, as `treeScale`'s.
 */
export const lampMount = (variant: number): number => (Math.floor(variant / 65536) % 16) / 10;

/**
 * The pier of a lamp on a crown, as core's `LAMP_PIER`, `lampPierHalf` and `lampPier` (the drawing's): its top over the
 * crown, `step`s higher by bits 24-26 of the lamp's variant, and its cap's half side on a wall and on a retaining wall, by
 * bit 20. Its own copy too.
 */
export const LAMP_PIER_SOLID = { top: 0.2, step: 0.05, half: [0.2, 0.25] } as const;

/** A lamp's pier's top over its foot (m), as core's `lampPier(variant).top`. */
export const lampPierTop = (variant: number): number => Math.round((LAMP_PIER_SOLID.top + LAMP_PIER_SOLID.step * (Math.floor(variant / 16777216) % 8)) * 100) / 100;

/**
 * A lamp's parts: the lamp's own (`whole`) on the ground; on a crown the wall's pier from the ground up and the lamp's
 * shaft (`shaft` in radius) out of it, as much shorter as the wall is high (G-1122), its pedestal left off as drawn.
 */
const lampParts = (variant: number, whole: Part, shaft: number): readonly Part[] => {
  const mount = lampMount(variant);
  if (mount <= 0) return [whole];
  const h = LAMP_PIER_SOLID.half[Math.floor(variant / 1048576) % 2]!;
  return [{ ...box(0, 0, h, h, lampPierTop(variant)), bottom: -mount - SINK }, post(shaft, whole.top - mount)];
};

/** The parts of each solid kind, by shape. Heights are above the foot. */
const PARTS: Partial<Record<StreetPropKind, (shape: number, variant: number) => readonly Part[]>> = {
  // Shape 0 the long ława of the squares (no back), 1 the bench with a back.
  bench: (s) => (s === 0 ? [box(0, 0, 1.1, 0.27, 0.55)] : [box(0, -0.03, 0.9, 0.3, 1.0)]),
  bollard: () => [post(BOLLARD.radius, BOLLARD.height)],
  "waste-bin": () => [post(0.28, 0.95)],
  "lamp-pastoral": (_s, v) => lampParts(v, post(0.2, 4), 0.1),
  "lamp-candelabra": (_s, v) => lampParts(v, box(0, 0, 0.32, 0.32, 3.4), 0.14),
  "lamp-modern-pole": (_s, v) => lampParts(v, box(0, 0, 0.17, 0.17, 7.5), 0.1),
  "lamp-road": (_s, v) => lampParts(v, box(0, 0, 0.19, 0.19, 8), 0.12),
  "lamp-park": (_s, v) => lampParts(v, post(0.12, 3.5), 0.06),
  tree: (_s, variant) => [post(treeGirth(variant), 3)],
  kiosk: () => [box(0, 0, 1.3, 1.0, 2.7)],
  // The glass back and side, the ad screen and the bench; open at the front.
  "bus-shelter": () => [box(0, -0.66, 1.74, 0.05, 2.5), box(-1.7, -0.05, 0.05, 0.6, 2.5), box(1.72, -0.05, 0.05, 0.55, 2.2), box(0, -0.4, 1.1, 0.19, 0.5)],
  "advertising-column": () => [post(0.68, 3)],
  "vending-machine": () => [box(0, 0, 0.5, 0.38, 1.9)],
  "street-cabinet": () => [box(0, 0, 0.4, 0.18, 1.15)],
  // The counter at the front and the four posts of the canvas roof; open at the back.
  "market-stall": () => [box(0, 0.55, 1.05, 0.25, 1.05), ...[-1, 1].flatMap((x) => [post(0.06, 2.3, x, -0.7), post(0.06, 2.3, x, 0.7)])],
  "ticket-machine": () => [box(0, 0, 0.28, 0.2, 1.75)],
  "bike-station": () => [box(-1.6, 0, 0.21, 0.15, 2.2)],
  "traffic-signal": () => [post(0.09, 3.3)],
  "trolley-pole": () => [post(0.15, 8)],
  flagpole: (s) => [post(s === 1 ? 0.36 : 0.11, s === 1 ? 35 : 8.5)],
  monument: (s) => [MONUMENT_PARTS[s] ?? MONUMENT_PARTS[3]!],
  artwork: (s) => [MONUMENT_PARTS[s] ?? MONUMENT_PARTS[3]!],
  // ADR-0058 stage 2. The rack's three hoops with the bikes and scooters parked across them
  // (1.66 m long), a free-standing cash machine, a fire hydrant, a food cart 3.9 x 1.5 m under
  // its roof and a 20 ft shipping container.
  "bike-rack": () => [box(0, 0, 0.85, 0.83, 1.1)],
  atm: () => [box(0, 0, 0.35, 0.3, 1.75)],
  hydrant: () => [post(0.17, 0.9)],
  "food-cart": () => [box(0, 0, 1.95, 0.75, 2.65)],
  container: () => [box(0, 0, 3.03, 1.22, 2.6)],
  // ADR-0058 stage 3. The market's stock by shape (`MARKET_GOODS`), and a food booth: its counter,
  // the four posts of its roof and three stools in front.
  "market-goods": (s) => [MARKET_GOODS[s] ?? MARKET_GOODS[0]!],
  "food-stall": () => [
    box(FOOD_STALL.counter.x, FOOD_STALL.counter.z, FOOD_STALL.counter.hx, FOOD_STALL.counter.hz, FOOD_STALL.counter.top),
    ...FOOD_STALL.posts.map(([x, z]) => post(0.06, FOOD_STALL.roof, x, z)),
    ...FOOD_STALL.stools.map((x) => post(0.18, 0.75, x, FOOD_STALL.stoolZ)),
  ],
  // ADR-0087 stage 1: the building sites' fence, the gate's posts (its open leaf is parked behind the solid fence), the office containers.
  "site-fence": (_s, v) => [box(0, 0, SITE.fenceLength(v) / 2, 0.04, 2.2 + Math.abs(SITE.fenceRise(v)) / 2)],
  "site-gate": (_s, v) => {
    const g = SITE.gate(v);
    return [box(-(g.width / 2 + 0.12), 0, 0.12, 0.12, 2.5), box(g.width / 2 + 0.12, 0, 0.12, 0.12, 2.5)];
  },
  "site-cabin": () => [box(0, 0, 3.03, 1.22, 2.6)],
  // Stage 2: the crane's mast, the scaffold (its top over its higher end).
  "site-crane": (_s, v) => [box(0, 0, 0.8, 0.8, SITE.craneHeight(v))],
  // ADR-0096: the odds and ends by shape (`CLUTTER_SHAPES`), none for what is stepped over or hangs on a wall.
  clutter: (s) => {
    const solid = CLUTTER_SOLIDS[s];
    return solid ? [box(0, 0, solid.hx, solid.hz, solid.top)] : [];
  },
  "site-scaffold": (_s, v) => {
    const s = SITE.scaffold(v);
    return [box(0, 0.65, s.length / 2, 0.65, s.height + Math.abs(s.rise) / 2)];
  },
};

/** Kinds that are solids. */
export const SOLID_FURNITURE: ReadonlySet<StreetPropKind> = new Set(Object.keys(PARTS) as StreetPropKind[]);

/** Below the foot, so a piece on a slope still meets the ground on its low side (m). */
const SINK = 0.3;

/** A point of the piece's frame turned by its yaw (the renderer's convention: +z towards +x). */
export const turnLocal = (yaw: number, x: number, z: number): GroundPoint => {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { x: x * c + z * s, z: -x * s + z * c };
};

const prismOf = (yaw: number, part: Part): PrismDef => {
  const corners: GroundPoint[] = [];
  if ("r" in part) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      corners.push(turnLocal(yaw, part.x + Math.cos(a) * part.r, part.z + Math.sin(a) * part.r));
    }
  } else {
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const) {
      corners.push(turnLocal(yaw, part.x + sx * part.hx, part.z + sz * part.hz));
    }
  }
  return { points: corners, bottom: "r" in part ? -SINK : (part.bottom ?? -SINK), top: part.top };
};

/** The prisms of one piece, relative to its foot; none for a kind without a solid. */
export const furniturePrisms = (item: StreetPropItem): PrismDef[] => {
  const parts = PARTS[item.prop]?.(shapeOf(item.prop, item.variant), item.variant) ?? [];
  return parts.map((p) => prismOf(item.yaw, p));
};

/** The footprint radius of a piece's solid (the farthest corner from its foot), 0 without one. */
export const furnitureRadius = (item: StreetPropItem): number => {
  let r = 0;
  for (const p of furniturePrisms(item)) for (const q of p.points) r = Math.max(r, Math.hypot(q.x, q.z));
  return r;
};

/** Distance from (x, z) to the footprint of a piece's solid (0 inside; Infinity without one). */
export const distanceToPiece = (item: StreetPropItem, x: number, z: number, prisms: readonly PrismDef[] = furniturePrisms(item)): number => {
  let best = Infinity;
  for (const p of prisms) {
    const pts = p.points;
    let inside = true;
    let edge = Infinity;
    let sign = 0;
    for (let k = 0; k < pts.length; k++) {
      const a = pts[k] as GroundPoint;
      const b = pts[(k + 1) % pts.length] as GroundPoint;
      const ax = item.x + a.x;
      const az = item.z + a.z;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const cross = dx * (z - az) - dz * (x - ax);
      if (sign === 0 && cross !== 0) sign = Math.sign(cross);
      else if (cross * sign < 0) inside = false;
      // Not `segmentDistance` of core: `dx` comes from the local corners, not from the moved ends `b - a` it would take (another rounding).
      const len2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
      edge = Math.min(edge, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
    }
    best = Math.min(best, inside ? 0 : edge);
  }
  return best;
};

/**
 * The chains of the bollards (G-032). A bollard holds up to two chains, read from its
 * `variant`: bits 0-8 where its chain along its +x ends (cm from its centre, at the next post's
 * shaft or a lamp's), bits 9-17 where a second chain ends, behind it, towards a lamp of the
 * row, and bits 18-24 that chain's turn off its -x (degrees + 64); 0 for none.
 */

/** Radius of a pole's shaft at the chain's height, as the renderer draws it: the poles a row of bollards may run its chain through (G-032). */
export const POLE_SHAFT: Readonly<Partial<Record<StreetPropKind, number>>> = {
  "lamp-pastoral": 0.09,
  "lamp-road": 0.11,
  "lamp-modern-pole": 0.07,
  "lamp-candelabra": 0.13,
  "lamp-park": 0.055,
  "traffic-signal": 0.07,
  "trolley-pole": 0.135,
};

/** A chain a bollard holds: the yaw that turns the post's +x along it (the renderer's frame) and where it ends (m from the centre). */
export interface BollardChain {
  readonly yaw: number;
  readonly end: number;
  /** The chain behind the post, back to a lamp. */
  readonly back: boolean;
}

const cm = (m: number): number => Math.max(0, Math.min(0x1ff, Math.round(m * 100)));

/** The variant of a bollard with a chain ending `fwd` metres along its +x, and one `back` metres behind it, turned `turn` radians off its -x (towards +z). */
export const chainVariant = (fwd: number, back = 0, turn = 0): number => {
  const deg = Math.max(-64, Math.min(63, Math.round((turn * 180) / Math.PI)));
  return cm(fwd) + (back > 0 ? cm(back) * 0x200 + (deg + 64) * 0x40000 : 0);
};

/** A bollard's chains; none for other kinds. */
export const bollardChains = (item: StreetPropItem): BollardChain[] => {
  if (item.prop !== "bollard") return [];
  const v = item.variant;
  const out: BollardChain[] = [];
  const fwd = (v & 0x1ff) / 100;
  const back = ((v >> 9) & 0x1ff) / 100;
  if (fwd > BOLLARD.shaft) out.push({ yaw: item.yaw, end: fwd, back: false });
  if (back > BOLLARD.shaft) {
    const turn = ((((v >> 18) & 0x7f) - 64) * Math.PI) / 180;
    const d = turnLocal(item.yaw, -Math.cos(turn), Math.sin(turn));
    out.push({ yaw: Math.atan2(-d.z, d.x), end: back, back: true });
  }
  return out;
};

/** A bollard without some of its chains (whose far end the game left out). */
export const dropChains = (item: StreetPropItem, drop: readonly BollardChain[]): StreetPropItem => {
  const fwd = drop.some((c) => !c.back) ? 0 : item.variant & 0x1ff;
  const back = drop.some((c) => c.back) ? 0 : item.variant & ~0x1ff;
  return { ...item, variant: fwd + back };
};

/** The world direction a chain's yaw turns a post's +x to. */
export const chainDir = (yaw: number): GroundPoint => ({ x: Math.cos(yaw), z: -Math.sin(yaw) });

/** A bollard's chains in the world, from its shaft to their ends. */
export const chainSegments = (item: StreetPropItem): { from: GroundPoint; to: GroundPoint }[] =>
  bollardChains(item).map((c) => {
    const d = chainDir(c.yaw);
    return { from: { x: item.x + d.x * BOLLARD.shaft, z: item.z + d.z * BOLLARD.shaft }, to: { x: item.x + d.x * c.end, z: item.z + d.z * c.end } };
  });

/** Points along a segment every `step` metres or less, both ends included. */
export const alongSegment = (a: GroundPoint, b: GroundPoint, step: number): GroundPoint[] => {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / step));
  return Array.from({ length: n + 1 }, (_, k) => ({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }));
};

/** Is `piece` what a chain ending at `end` hangs on: a pole whose shaft it reaches? */
export const anchors = (piece: StreetPropItem, end: GroundPoint): boolean => {
  const r = POLE_SHAFT[piece.prop];
  return r !== undefined && Math.hypot(piece.x - end.x, piece.z - end.z) <= r + 0.2;
};

/**
 * Does a chain from `a` to `b` (its two ends) run through the solid of `piece`? Sampled every
 * 5 cm within the chain's radius, a few centimetres short of either end.
 */
export const chainThrough = (a: GroundPoint, b: GroundPoint, piece: StreetPropItem): boolean => {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  if (len <= 0.1) return false;
  const u = { x: (b.x - a.x) / len, z: (b.z - a.z) / len };
  return alongSegment({ x: a.x + u.x * 0.05, z: a.z + u.z * 0.05 }, { x: b.x - u.x * 0.05, z: b.z - u.z * 0.05 }, 0.05).some((p) => distanceToPiece(piece, p.x, p.z) <= BOLLARD.chain);
};

/** Seen nowhere: the renderer draws the piece from the scenery's `street-props` view. */
const NO_VIEW: ViewDescriptor = { kind: "street-props", items: [] };

/** Half the width of a chain's solid (m): a few centimetres, like the links. */
const CHAIN_HALF = 0.04;

/** How high a chain's solid stands (m): over the chain at its posts, so a body does not step over it. */
const CHAIN_TOP = BOLLARD.chainY + 0.1;

/**
 * A bollard's chains as thin solids along them, relative to its foot (G-1034): a body walking
 * across a row stops at the chain as at its posts. Not part of `furniturePrisms`, so the room the
 * furniture keeps from the game's pieces and from itself, which places the map's pieces, is as before.
 */
export const chainPrisms = (item: StreetPropItem): PrismDef[] =>
  chainSegments(item).flatMap(({ from, to }) => {
    const len = Math.hypot(to.x - from.x, to.z - from.z);
    if (len <= 1e-6) return [];
    const nx = (-(to.z - from.z) / len) * CHAIN_HALF;
    const nz = ((to.x - from.x) / len) * CHAIN_HALF;
    const a = { x: from.x - item.x, z: from.z - item.z };
    const b = { x: to.x - item.x, z: to.z - item.z };
    const points = [
      { x: a.x + nx, z: a.z + nz },
      { x: b.x + nx, z: b.z + nz },
      { x: b.x - nx, z: b.z - nz },
      { x: a.x - nx, z: a.z - nz },
    ];
    return [{ points, bottom: -SINK, top: CHAIN_TOP }];
  });

/**
 * Solids of pieces that stop a body but keep no room on the map (G-1036, the audit of G-1028):
 * a bus stop's post (the drawn one, `busStop`), an A-frame sign and a planter's concrete trough.
 * Not in `PARTS`, so `furnitureRadius` (the room the map's pieces keep from the game and from each
 * other, the import's rows too) is as before and nothing of the city moves; only `furnitureProps`,
 * the simulation's solids, has them.
 */
const BODY_PARTS: Partial<Record<StreetPropKind, (item: StreetPropItem) => readonly Part[]>> = {
  "bus-stop": () => [post(0.08, 2.9)],
  "a-frame-sign": () => [box(0, 0, 0.28, 0.15, 0.9)],
  planter: () => [box(0, 0, 0.6, 0.6, 0.6)],
  // G-1035: a granite seat 0.55 m square, its top at 0.45 (STEP_HEIGHT): its solid half a hand higher, so
  // a body stops at it instead of stepping onto it; a shrub's dense middle (its three blobs, 0.7 to 1.2
  // of their size by the variant's bits 4 to 7, as `prop-shapes.ts` draws it), the leaves round it soft.
  "granite-block": () => [box(0, 0, 0.275, 0.275, 0.5)],
  shrubs: (item) => {
    const s = 0.7 + 0.5 * (((item.variant >> 4) % 16) / 15);
    return [post(0.6 * s, 1.1 * s)];
  },
  // G-1035: one of the still crowd standing is a body as tall as one, as it is seen from above: as wide
  // as its feet's circle across the shoulders (the elbows out with the hands on the hips), a chest
  // deep. Thinner than a foothold (G-372), so no pull-up ends on its head; a sitter sits on its
  // seat's solid and has none of its own.
  figure: (item) => {
    const half = FIGURE_STANDING_R[item.variant & 7] ?? 0;
    return half > 0 ? [box(0, 0, half, FIGURE_DEPTH / 2, FIGURE_HEIGHT)] : [];
  },
};

/** The top of a standing still figure's solid over its foot (m): the models of `crowd-props.glb` stand 1.66 to 1.76 m. */
const FIGURE_HEIGHT = 1.7;
/** A standing figure's chest, front to back (m): under `FOOTHOLD_WIDTH` (0.45), a top no foot holds on. */
const FIGURE_DEPTH = 0.26;
/**
 * A still figure's feet's circle by its pose (bits 0-2 of its variant: sit, perch, stand, hips, smoke),
 * 0 for a sitter: core's `figureLayout` and `figureFootprint` (`world/figures.ts`), which this file
 * cannot import at run time (the import tools load it under plain node, as `treeScale`); a test pins
 * the two together.
 */
const FIGURE_STANDING_R: readonly number[] = [0, 0, 0.24, 0.3, 0.24];

/** The body-only solids of a piece (`BODY_PARTS`), relative to its foot; none for other kinds. */
export const bodyPrisms = (item: StreetPropItem): PrismDef[] => (BODY_PARTS[item.prop]?.(item) ?? []).map((p) => prismOf(item.yaw, p));

/**
 * Every solid a body meets at a piece: the map's (`furniturePrisms`) and the body-only ones (G-1036).
 * A bollard's chains (G-1034) stay out: the crowd bends round these as circles about the piece, and a
 * row's chains as circles of 2.7 m round each post looped the squares' routes; no crowd route crosses
 * a chain (0 of 1608), so only the simulation's solids (`furnitureProps`) take them.
 */
export const solidPrisms = (item: StreetPropItem): PrismDef[] => [...furniturePrisms(item), ...bodyPrisms(item)];

/** The footprint radius of every solid a body meets at a piece (`solidPrisms`), 0 without one. */
export const solidRadius = (item: StreetPropItem): number => {
  let r = 0;
  for (const p of solidPrisms(item)) for (const q of p.points) r = Math.max(r, Math.hypot(q.x, q.z));
  return r;
};

/** The solid pieces of a chunk's furniture as scenery props of the game, in table order; a bollard with its chains. */
export const furnitureProps = (items: readonly StreetPropItem[]): StaticProp[] =>
  items.flatMap((item) => {
    const prisms = [...solidPrisms(item), ...chainPrisms(item)];
    if (prisms.length === 0) return [];
    // A shrub's leaves stop a body but hold no foot (G-1060); a figure stops a body, not a shot nor the eye (G-1035).
    const soft = item.prop === "shrubs" ? ({ noFoothold: true } as const) : item.prop === "figure" ? ({ bodyOnly: true } as const) : {};
    return [{ center: { x: item.x, y: item.y, z: item.z }, view: NO_VIEW, solid: true, prisms, scenery: true, seeThrough: true, ...soft } satisfies StaticProp];
  });
