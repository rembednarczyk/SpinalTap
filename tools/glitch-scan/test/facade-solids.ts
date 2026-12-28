import { DECAL_KINDS, type StreetPropItem, doorLayout } from "../../../packages/core/src";
import type { CityProps } from "../../../packages/engine/src/renderer/city-props";
import { bakeDecal } from "../../../packages/engine/src/renderer/mapcity/decal-models";
import { doorwayFrameBoxes } from "../../../packages/engine/src/renderer/mapcity/doorway-frame";
import { type FacadeFrame, PLINTH_BAND, plinthBand } from "../../../packages/engine/src/renderer/mapcity/facade-frame";
import { isLandmarkFrame } from "../../../packages/engine/src/renderer/mapcity/landmarks";
import type { LandmarkFrame } from "../../../packages/engine/src/renderer/mapcity/landmarks/landmark-frame";
import { planLandmarkSigns } from "../../../packages/engine/src/renderer/mapcity/landmarks/landmark-signs";
import { porticoBalconies } from "../../../packages/engine/src/renderer/mapcity/landmarks/palace";
import { BinIndex } from "../../../packages/engine/src/renderer/mapcity/map-index";
import { type Box2, type P2, boundsOf, offsetRing, pointInRing } from "../../../packages/engine/src/renderer/mapcity/polygon";
import { bake, placePoint, toWorld } from "../../../packages/engine/src/renderer/mapcity/prop-batch";
import { nearModel } from "../../../packages/engine/src/renderer/mapcity/prop-models";
import { doorSurroundBlocks } from "../../../packages/engine/src/renderer/mapcity/prop-door";
import { bakeStreetModel } from "../../../packages/engine/src/renderer/mapcity/street-models";
import { MeshSink } from "../../../packages/engine/src/renderer/mesh-sink";
import { GAME_PROPS, WORLD_STREET_PROPS } from "../../../packages/sim/src/content/street-props";
import type { Finding } from "../src/map-coverage";
import { scanProps } from "./patrol-mesh";
import { type Plate, STEP, TOUCH, type TrimShell, cityTrim, flatPlates, inBandGap, mapSignPlates, neonPlate } from "./sign-cornice";

/**
 * A facade's prop in a solid sticking out of the facade (G-1672, the user's decision of 19.12): the
 * generalisation of `sign-in-cornice` (G-191) to the other parts a facade puts out in front of its
 * walls, as the renderer draws them (its own functions give the boxes: `doorwayFrameBoxes`,
 * `doorSurroundBlocks`, `porticoBalconies`). A prop's face sampled every 5 cm (`samples`); a
 * sample counts in a solid's box shrunk by `TOUCH` (1 cm across, 3 cm up and down: a touch is no
 * cut) and in no building's outline (there the prop is in a wall, which the checks by the walls
 * find). One kind of key per solid: `prop-in-door-frame`, `prop-in-balcony`; the trim bands stay
 * `sign-in-cornice`'s.
 */

/** A solid of a facade: a box as `MeshSink.box` takes it (centre, width along local x, height, depth along local z, turn about y). */
export interface SolidBox {
  readonly building: string;
  readonly part: string;
  readonly c: { readonly x: number; readonly y: number; readonly z: number };
  readonly w: number;
  readonly h: number;
  readonly d: number;
  readonly rotY: number;
}

export interface PlateInSolid {
  readonly what: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly building: string;
  readonly part: string;
  readonly points: number;
  /** The lowest and the highest sample cut (world y). */
  readonly low: number;
  readonly high: number;
}

/** Is (x, y, z) in the box past a touch: `MeshSink.box`'s axes (x' = x cos + z sin) read back. */
export const inSolid = (b: SolidBox, x: number, y: number, z: number): boolean => {
  const cy = Math.cos(b.rotY);
  const sy = Math.sin(b.rotY);
  const dx = x - b.c.x;
  const dz = z - b.c.z;
  const along = dx * cy - dz * sy;
  const out = dx * sy + dz * cy;
  return Math.abs(along) < b.w / 2 - TOUCH.out && Math.abs(out) < b.d / 2 - TOUCH.out && Math.abs(y - b.c.y) < b.h / 2 - TOUCH.y;
};

/** The box's footprint on the ground (its four corners' bounds). */
const footprint = (b: SolidBox): Box2 => {
  const cy = Math.cos(b.rotY);
  const sy = Math.sin(b.rotY);
  const corners: P2[] = [-1, 1].flatMap((i) => [-1, 1].map((k) => ({ x: b.c.x + (cy * b.w * i) / 2 + (sy * b.d * k) / 2, z: b.c.z - (sy * b.w * i) / 2 + (cy * b.d * k) / 2 })));
  return boundsOf(corners);
};

/** A solid of a facade by what it holds: a box's, a trim band's. */
export interface Solid {
  readonly building: string;
  readonly part: string;
  readonly bounds: Box2;
  /** Its lowest and highest point: a piece all under or over it has no point in it. */
  readonly y: readonly [number, number];
  readonly inside: (x: number, y: number, z: number) => boolean;
}

export const boxSolid = (b: SolidBox): Solid => ({ building: b.building, part: b.part, bounds: footprint(b), y: [b.c.y - b.h / 2, b.c.y + b.h / 2], inside: (x, y, z) => inSolid(b, x, y, z) });

/** The trim bands round the outlines (`trimBands`) as solids: between the outline and the band's face, past a touch (as `platesInTrim`). */
export const trimSolids = (shells: readonly TrimShell[], part = "trim"): Solid[] =>
  shells.flatMap((s) =>
    s.bands.flatMap((band) => {
      const ring = offsetRing(s.ring, band.out - TOUCH.out);
      if (ring === null) return [];
      const face = band.gaps ? offsetRing(s.ring, band.out) : null;
      return [{ building: s.building, part, bounds: boundsOf(ring), y: [band.bottom, band.top], inside: (x: number, y: number, z: number) => y > band.bottom + TOUCH.y && y < band.top - TOUCH.y && pointInRing({ x, z }, ring) && !inBandGap(band, face, x, z) }];
    }),
  );

/** The plinth bands `planNearBuilding` draws round the buildings' feet (`plinthBand`; none round a landmark, a canopy, a lifted building or one with the game's doorways). */
export const plinthShells = (frames: readonly FacadeFrame[], name: (i: number) => string): TrimShell[] =>
  frames.flatMap((f, i) => {
    const band = isLandmarkFrame(f) || f.b.canopy ? null : plinthBand(f.b);
    return band ? [{ building: name(i), ring: f.b.ring, bands: [{ out: PLINTH_BAND.out, ...band }] }] : [];
  });

/**
 * A prop as the scan samples it: its name, its middle and its faces' points every `STEP`, x, y, z one after another
 * (`triples` reads them back as points). Flat, not a point an array: the facade's plates and the wall furniture have
 * 10 million of them, held by three checks, and as arrays their garbage took half of `prop-in-cornice` (G-1831).
 */
export interface Piece {
  readonly what: string;
  readonly mid: readonly [number, number, number];
  readonly points: Float64Array;
}

/** Flat points (`Piece`) as points. */
export const triples = (flat: Float64Array): [number, number, number][] => Array.from({ length: flat.length / 3 }, (_, i) => [flat[3 * i]!, flat[3 * i + 1]!, flat[3 * i + 2]!]);

/** The samples of a plate's face, every `STEP` along both its sides: `samples` of `sign-cornice.ts`, flat. */
export const plateSamples = (p: Plate): Float64Array => {
  const [u0, u1, u2] = [p.b[0] - p.a[0], p.b[1] - p.a[1], p.b[2] - p.a[2]];
  const [v0, v1, v2] = [p.d[0] - p.a[0], p.d[1] - p.a[1], p.d[2] - p.a[2]];
  const nu = Math.max(1, Math.ceil(Math.hypot(u0, u1, u2) / STEP));
  const nv = Math.max(1, Math.ceil(Math.hypot(v0, v1, v2) / STEP));
  const out = new Float64Array(3 * (nu + 1) * (nv + 1));
  let at = 0;
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) {
      out[at++] = p.a[0] + (u0 * i) / nu + (v0 * j) / nv;
      out[at++] = p.a[1] + (u1 * i) / nu + (v1 * j) / nv;
      out[at++] = p.a[2] + (u2 * i) / nu + (v2 * j) / nv;
    }
  }
  return out;
};

export const platePiece = (p: Plate): Piece => ({ what: p.what, mid: [0, 1, 2].map((k) => p.a[k]! + (p.b[k]! - p.a[k]!) / 2 + (p.d[k]! - p.a[k]!) / 2) as [number, number, number], points: plateSamples(p) });

/** The points of a mesh's triangles, every `STEP` along their two sides from the first corner, flat (`Piece`). */
export const meshPoints = (sink: MeshSink): Float64Array => {
  const out: number[] = [];
  const v = (i: number) => [sink.positions[i * 3]!, sink.positions[i * 3 + 1]!, sink.positions[i * 3 + 2]!] as const;
  for (let t = 0; t + 2 < sink.indices.length; t += 3) {
    const [a, b, c] = [v(sink.indices[t]!), v(sink.indices[t + 1]!), v(sink.indices[t + 2]!)];
    const n = Math.max(1, Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2])) / STEP));
    for (let i = 0; i <= n; i++) {
      for (let j = 0; i + j <= n; j++) for (let k = 0; k < 3; k++) out.push(a[k]! + ((b[k]! - a[k]!) * i) / n + ((c[k]! - a[k]!) * j) / n);
    }
  }
  return Float64Array.from(out);
};

/** The first id of a bin's that passes, in their order. */
const first = (ids: Iterable<number>, pass: (id: number) => boolean): number | undefined => {
  for (const i of ids) if (pass(i)) return i;
  return undefined;
};

/** The bounds of flat points (`Piece`). */
const boxOf = (points: Float64Array): Box2 & { readonly minY: number; readonly maxY: number } => {
  const [lo, hi] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (let i = 0; i < points.length; i++) {
    const v = points[i]!;
    const k = i % 3;
    if (v < lo[k]!) lo[k] = v;
    if (v > hi[k]!) hi[k] = v;
  }
  return { minX: lo[0]!, minY: lo[1]!, minZ: lo[2]!, maxX: hi[0]!, maxY: hi[1]!, maxZ: hi[2]! };
};

/** Each piece with a point in a solid, out of every outline in `rings`. */
export const piecesInSolids = (pieces: readonly Piece[], solids: readonly Solid[], rings: readonly (readonly P2[])[]): PlateInSolid[] => {
  const index = new BinIndex();
  solids.forEach((s, i) => index.add(i, s.bounds));
  const walls = new BinIndex();
  rings.forEach((r, i) => walls.add(i, boundsOf(r)));
  const out: PlateInSolid[] = [];
  for (const p of pieces) {
    // Its points looked up one by one only where a solid's bounds meet the piece's: most of the city's pieces have none.
    const b = boxOf(p.points);
    if (![...index.within(b)].some((i) => solids[i]!.y[1] >= b.minY && solids[i]!.y[0] <= b.maxY)) continue;
    let hit: Solid | null = null;
    let points = 0;
    let low = Infinity;
    let high = -Infinity;
    for (let k = 0; k < p.points.length; k += 3) {
      const [x, y, z] = [p.points[k]!, p.points[k + 1]!, p.points[k + 2]!];
      const cut = first(index.at(x, z), (i) => solids[i]!.inside(x, y, z));
      if (cut === undefined) continue;
      if (first(walls.at(x, z), (i) => pointInRing({ x, z }, rings[i]!)) !== undefined) continue;
      hit ??= solids[cut]!;
      points++;
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
    if (hit !== null) out.push({ what: p.what, x: p.mid[0], y: p.mid[1], z: p.mid[2], building: hit.building, part: hit.part, points, low, high });
  }
  return out;
};

/** Each plate with a sample in a box, out of every outline in `rings`. */
export const platesInSolids = (plates: readonly Plate[], boxes: readonly SolidBox[], rings: readonly (readonly P2[])[]): PlateInSolid[] => piecesInSolids(plates.map(platePiece), boxes.map(boxSolid), rings);

/** The furniture of the map hung on walls (ADR-0058): wall lanterns, cameras, street and house plates, hanging baskets. */
export const WALL_FURNITURE: ReadonlySet<string> = new Set(["lamp-wall-lantern", "cctv", "street-plate", "house-plate", "hanging-basket"]);

/**
 * The wall furniture's pieces, each baked at its place as the prop blocks bake it on the high
 * quality: a decal by its own layout (`bakeDecal`: a house plate at its lift, which on a slope
 * clears the plinth band, G-1687), a kind's model of the props files where it has one
 * (`bakeStreetModel`: the cameras on their masts, G-1680), its near procedural model without the
 * files or a model.
 */
export const wallFurniturePieces = (items: readonly StreetPropItem[], props: CityProps | null = null): Piece[] =>
  toWorld(
    items.filter((i) => WALL_FURNITURE.has(i.prop)),
    { x: 0, y: 0, z: 0 },
  ).map((p) => {
    const sink = new MeshSink();
    if (DECAL_KINDS.has(p.prop)) bakeDecal(sink, p);
    else if (!(props && bakeStreetModel(sink, props, p))) bake(sink, nearModel(p.prop, p.shape, "high"), p);
    const points = meshPoints(sink);
    const mid = [0, 1, 2].map((k) => {
      let sum = 0;
      for (let i = k; i < points.length; i += 3) sum += points[i]!;
      return sum / Math.max(1, points.length / 3);
    }) as [number, number, number];
    return { what: `${p.prop} ${p.x.toFixed(1)},${p.z.toFixed(1)}`, mid, points };
  });

/** The surrounds of a door of the map (ADR-0058 stage 9) where the prop blocks bake it: the door's back on the wall, its front out. */
export const doorFrameSolids = (doors: readonly StreetPropItem[]): SolidBox[] =>
  toWorld(
    doors.filter((i) => i.prop === "door"),
    { x: 0, y: 0, z: 0 },
  ).flatMap((p) =>
    doorSurroundBlocks(doorLayout(p.variant ?? 0)).flatMap((b) =>
      b.part === "fanlight" ? [] : [{ building: `door ${p.x.toFixed(1)},${p.z.toFixed(1)}`, part: `door ${b.part}`, c: placePoint(p, { x: b.x, y: b.y + b.h / 2, z: b.z }), w: b.w * p.scale, h: b.h * p.scale, d: b.d * p.scale, rotY: p.yaw }],
    ),
  );

/** The surrounds of the game's doorways (G-270) round the openings of the frames, a canopy's too (`planNearFrames` draws them on every building but a landmark). */
export const doorwayFrameSolids = (frames: readonly FacadeFrame[], name: (i: number) => string): SolidBox[] =>
  frames.flatMap((f, i) => (isLandmarkFrame(f) ? [] : doorwayFrameBoxes(f).map((b) => ({ ...b, building: name(i), part: `doorway ${b.part}` }))));

/** The balconies over the landmarks' porticoes (ADR-0062: Nowy Ratusz, the Archikatedra's terrace). */
export const balconySolids = (frames: readonly FacadeFrame[], name: (i: number) => string): SolidBox[] =>
  frames.flatMap((f, i) => (isLandmarkFrame(f) ? porticoBalconies(f as LandmarkFrame).map((b) => ({ ...b, building: name(i), part: `balcony ${b.part}` })) : []));

/** The flat signs a landmark hangs (its names drawn: any atlas row), each face once. */
export const landmarkSignPlates = (frames: readonly FacadeFrame[], name: (i: number) => string): Plate[] =>
  frames.flatMap((f, i) => {
    if (!isLandmarkFrame(f)) return [];
    const sink = new MeshSink();
    planLandmarkSigns(sink, f as LandmarkFrame, () => 0);
    return flatPlates(sink, name(i));
  });

/** The props a facade hangs flat: the game's neons, the map's flat signs and the landmarks', names drawn. */
let plates: Piece[] | undefined;
export const facadePlates = (): Piece[] => {
  const c = cityTrim();
  plates ??= [...GAME_PROPS.flatMap((p) => neonPlate(p) ?? []), ...mapSignPlates(c.frames, c.name, () => 0), ...landmarkSignPlates(c.frames, c.name)].map(platePiece);
  return plates;
};

let furniture: Piece[] | undefined;
const wallFurniture = (): Piece[] => (furniture ??= wallFurniturePieces(Object.values(WORLD_STREET_PROPS).flat(), scanProps()));

const near = (x: number, z: number) => `${x.toFixed(0)},${z.toFixed(0)}`;

const findings = (pieces: readonly Piece[], solids: readonly Solid[]): Finding[] =>
  piecesInSolids(pieces, solids, cityTrim().shells.map((s) => s.ring)).map((h) => ({
    at: near(h.x, h.z),
    what: `${h.what} at y ${h.y.toFixed(1)}: in the ${h.part} of ${h.building} at y ${h.low.toFixed(2)}..${h.high.toFixed(2)} (${h.points} points)`,
  }));

/** A flat prop or the wall furniture in a door's or a game doorway's surround (`prop-in-door-frame`). */
export const propsInDoorFrames = (): Finding[] => {
  const c = cityTrim();
  return findings([...facadePlates(), ...wallFurniture()], [...doorwayFrameSolids(c.frames, c.name), ...doorFrameSolids(Object.values(WORLD_STREET_PROPS).flat())].map(boxSolid));
};

/** A flat prop or the wall furniture in a portico's balcony (`prop-in-balcony`). */
export const propsInBalconies = (): Finding[] => {
  const c = cityTrim();
  return findings([...facadePlates(), ...wallFurniture()], balconySolids(c.frames, c.name).map(boxSolid));
};

/**
 * The wall furniture in a trim band or a plinth band, a flat sign in a plinth band (`prop-in-cornice`;
 * a sign in a trim band is `sign-in-cornice`'s).
 */
export const propsInCornice = (): Finding[] => {
  const c = cityTrim();
  const plinths = trimSolids(plinthShells(c.frames, c.name), "plinth");
  return [...findings(wallFurniture(), [...trimSolids(c.shells), ...plinths]), ...findings(facadePlates(), plinths)];
};
