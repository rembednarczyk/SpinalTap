import { planCanyonSigns } from "../../../packages/engine/src/renderer/mapcity/canyon-signs";
import { type FacadeFrame, type TrimBand, facadeFrame, trimBands } from "../../../packages/engine/src/renderer/mapcity/facade-frame";
import { isLandmarkFrame, landmarkAt, withLandmark } from "../../../packages/engine/src/renderer/mapcity/landmarks";
import { type BuildingSource, mapBuilding } from "../../../packages/engine/src/renderer/mapcity/map-building";
import { BinIndex } from "../../../packages/engine/src/renderer/mapcity/map-index";
import { type Box2, type P2, boundsOf, cleanRing, offsetRing, pointInRing } from "../../../packages/engine/src/renderer/mapcity/polygon";
import { MAP_SIGN_KIND, planBuildingSigns } from "../../../packages/engine/src/renderer/mapcity/sign-plan";
import { planVenueSigns } from "../../../packages/engine/src/renderer/mapcity/venue-plan";
import { MeshSink } from "../../../packages/engine/src/renderer/mesh-sink";
import type { StaticProp } from "../../../packages/sim/src/content/builders";
import { MAP_CHUNKS } from "../../../packages/sim/src/content/lublin/sites";
import { groundY } from "../../../packages/sim/src/content/lublin/terrain";
import { GAME_PROPS } from "../../../packages/sim/src/content/street-props";
import { WORLD_SCENERY } from "../../../packages/sim/src/content/world-map";
import type { Finding } from "../src/map-coverage";

/**
 * A flat sign's plate in the solid of a trim band (G-191): the string course, the cornice and the
 * cap of a block's roof stick out of the walls (`trimBands`, up to 0.42 m), past the outline the
 * checks by the walls read, so a plate hung 0.16 m off a wall at their height has its corner cut
 * off where nothing else sees it (SAKE before round 2 of G-160). The plate's face, as the renderer
 * draws it, sampled every `STEP`; a sample counts in a band's solid, between the outline and the
 * band's face and between its bottom and top, and in no building's outline (there the plate is in
 * a wall, which the checks by the walls find).
 */

/** A sign's face as drawn: `a` + s·(`b` − `a`) + t·(`d` − `a`) for s, t in [0, 1]. */
export interface Plate {
  readonly what: string;
  readonly a: readonly [number, number, number];
  readonly b: readonly [number, number, number];
  readonly d: readonly [number, number, number];
}

/** A building's outline with its trim bands. */
export interface TrimShell {
  readonly building: string;
  readonly ring: readonly P2[];
  readonly bands: readonly TrimBand[];
}

export interface PlateInTrim {
  readonly what: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly building: string;
  readonly points: number;
  /** The lowest and the highest sample cut (world y). */
  readonly low: number;
  readonly high: number;
}

export const STEP = 0.05;
/**
 * Under this far into a band's solid a sample is a touch, not a cut: off the wall a hair, as the
 * band's face before the plate hides it however near; up or down 3 cm, as a plate's edge that far
 * behind a band reads as the plate's own (a venue's board under a ground floor of 3 m ends 2 cm into
 * the string course over it).
 */
export const TOUCH = { out: 0.01, y: 0.03 } as const;

/** The samples of a plate's face, every `STEP` along both its sides. */
export const samples = (p: Plate): [number, number, number][] => {
  const side = (q: readonly [number, number, number]) => [q[0] - p.a[0], q[1] - p.a[1], q[2] - p.a[2]] as const;
  const u = side(p.b);
  const v = side(p.d);
  const nu = Math.max(1, Math.ceil(Math.hypot(...u) / STEP));
  const nv = Math.max(1, Math.ceil(Math.hypot(...v) / STEP));
  const out: [number, number, number][] = [];
  for (let i = 0; i <= nu; i++) {
    for (let j = 0; j <= nv; j++) out.push([0, 1, 2].map((k) => p.a[k]! + (u[k]! * i) / nu + (v[k]! * j) / nv) as [number, number, number]);
  }
  return out;
};

/**
 * Whether (x, z) is in a stretch a band leaves out (`TrimBand.gaps`, G-1668): over its outline's
 * edge between the band's face (`face`, the outline `band.out` off) and the wall, within the stretch.
 */
export const inBandGap = (band: TrimBand, face: readonly P2[] | null, x: number, z: number): boolean =>
  face !== null &&
  (band.gaps ?? []).some((g) => {
    const a = face[g.edge]!;
    const b = face[(g.edge + 1) % face.length]!;
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const tx = (b.x - a.x) / len;
    const tz = (b.z - a.z) / len;
    const u = (x - a.x) * tx + (z - a.z) * tz;
    const d = (x - a.x) * tz - (z - a.z) * tx;
    return u >= g.from && u <= g.to && d <= 0 && d >= -band.out;
  });

/** Each plate with a sample in a band's solid, out of every outline. */
export const platesInTrim = (plates: readonly Plate[], shells: readonly TrimShell[]): PlateInTrim[] => {
  const index = new BinIndex();
  const outer = shells.map((s) => s.bands.map((band) => ({ band, ring: offsetRing(s.ring, band.out - TOUCH.out), face: band.gaps ? offsetRing(s.ring, band.out) : null })));
  shells.forEach((s, i) => index.add(i, boundsOf(outer[i]!.flatMap((o) => o.ring ?? s.ring).concat(s.ring))));
  const out: PlateInTrim[] = [];
  for (const p of plates) {
    // A plate no band near it reaches in height has no sample in one: most of the city's signs, not sampled.
    const corners = [p.a, p.b, p.d, [p.b[0] + p.d[0] - p.a[0], p.b[1] + p.d[1] - p.a[1], p.b[2] + p.d[2] - p.a[2]]] as const;
    const ys = corners.map((c) => c[1]);
    const [bottom, top] = [Math.min(...ys), Math.max(...ys)];
    const reached = [...index.within(boundsOf(corners.map(([x, , z]) => ({ x, z }))))].some((i) => outer[i]!.some(({ band, ring }) => ring !== null && top > band.bottom && bottom < band.top));
    if (!reached) continue;
    let building: string | null = null;
    let points = 0;
    let low = Infinity;
    let high = -Infinity;
    for (const [x, y, z] of samples(p)) {
      const near = [...index.at(x, z)];
      if (near.some((i) => pointInRing({ x, z }, shells[i]!.ring))) continue;
      const cut = near.find((i) => outer[i]!.some(({ band, ring, face }) => ring !== null && y > band.bottom + TOUCH.y && y < band.top - TOUCH.y && pointInRing({ x, z }, ring) && !inBandGap(band, face, x, z)));
      if (cut === undefined) continue;
      building ??= shells[cut]!.building;
      points++;
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
    if (building === null) continue;
    const mid = [0, 1, 2].map((k) => p.a[k]! + (p.b[k]! - p.a[k]!) / 2 + (p.d[k]! - p.a[k]!) / 2);
    out.push({ what: p.what, x: mid[0]!, y: mid[1]!, z: mid[2]!, building, points, low, high });
  }
  return out;
};

/** Yaw of each facing a neon looks to (the renderer's `FACING_YAW`): its plane runs across it. */
const ACROSS: Readonly<Record<string, readonly [number, number]>> = { "z-": [1, 0], "z+": [1, 0], "x-": [0, 1], "x+": [0, 1] };

/**
 * A game neon's face as `buildNeon` draws it: a plane through its centre, as wide as the longer of
 * its sizes across, as tall as its height, across the way it faces.
 */
export const neonPlate = (p: StaticProp): Plate | null => {
  if (p.view.kind !== "neon") return null;
  const v = p.view;
  const thinX = v.size.x <= v.size.z && v.size.x <= v.size.y;
  const width = thinX ? v.size.z : v.size.x;
  const facing = v.facing ?? (thinX ? (p.center.x > 0 ? "x-" : "x+") : "z-");
  const [ux, uz] = ACROSS[facing]!;
  const c = p.center;
  const h = v.size.y / 2;
  const w = width / 2;
  return { what: v.label ?? "neon", a: [c.x - ux * w, c.y - h, c.z - uz * w], b: [c.x + ux * w, c.y - h, c.z + uz * w], d: [c.x - ux * w, c.y + h, c.z - uz * w] };
};

/** The map's flat signs: boards, holograms, name plaques, blades, banners and venues' boards. */
const FLAT: ReadonlySet<number> = new Set([MAP_SIGN_KIND.board, MAP_SIGN_KIND.holo, MAP_SIGN_KIND.name, MAP_SIGN_KIND.blade, MAP_SIGN_KIND.ad, MAP_SIGN_KIND.venue]);

/** A building of the game's scenery: its view and place. */
export interface SceneryBuilding {
  readonly view: BuildingSource["view"];
  readonly at: { readonly x: number; readonly y: number; readonly z: number };
}

/** The frames of the buildings as the map city measures them, landmarks with theirs. */
export const cityFrames = (buildings: readonly SceneryBuilding[]): FacadeFrame[] => {
  const sources = buildings.map((s): BuildingSource => ({ ring: cleanRing(s.view.outline.map((p) => ({ x: p.x + s.at.x, z: p.z + s.at.z }))), view: s.view, at: s.at }));
  const index = new BinIndex();
  sources.forEach((s, i) => index.add(i, boundsOf(s.ring)));
  const built = sources.map((s, i) => mapBuilding(i, s, groundY, [...index.within(boundsOf(s.ring))].map((o) => sources[o]!)));
  const neighbour = (x: number, z: number, self: number): number | null => {
    const tops = [...index.at(x, z)].filter((o) => o !== self && pointInRing({ x, z }, sources[o]!.ring)).map((o) => sources[o]!.at.y + sources[o]!.view.height);
    return tops.length ? Math.max(...tops) : null;
  };
  const near = (box: Box2, self: number): Box2[] => [...index.within(box)].filter((o) => o !== self).map((o) => boundsOf(sources[o]!.ring));
  return sources.map((s, i) => withLandmark(facadeFrame(built[i]!, neighbour, near), landmarkAt(s.at.x, s.at.z, s.view.outline.length)));
};

/** Every building's outline with the trim bands `planNearBuilding` draws round it (none round a landmark or a canopy). */
export const trimShells = (frames: readonly FacadeFrame[], name: (i: number) => string): TrimShell[] =>
  frames.map((f, i) => ({ building: name(i), ring: f.b.ring, bands: isLandmarkFrame(f) || f.b.canopy ? [] : trimBands(f) }));

/** The flat signs the map city hangs on the buildings, each face once. */
export const mapSignPlates = (frames: readonly FacadeFrame[], name: (i: number) => string, nameSlot: (name: string) => number | null = () => null): Plate[] =>
  frames.flatMap((f, i) => {
    if (isLandmarkFrame(f)) return [];
    const sink = new MeshSink();
    planBuildingSigns(sink, f, nameSlot);
    planVenueSigns(sink, f);
    planCanyonSigns(sink, [f], [], false);
    return flatPlates(sink, name(i));
  });

/** A sink's flat signs, each face once (the map's kinds `FLAT`). */
export const flatPlates = (sink: MeshSink, building: string): Plate[] => {
  const mine: (Plate & { kind: number; mid: readonly number[] })[] = [];
  for (let v = 0; v + 3 < sink.vertexCount; v += 4) {
    const kind = sink.uvs2[v * 2 + 1]!;
    if (!FLAT.has(kind)) continue;
    const c = [0, 1, 2, 3].map((k) => [sink.positions[(v + k) * 3]!, sink.positions[(v + k) * 3 + 1]!, sink.positions[(v + k) * 3 + 2]!] as const);
    const mid = [0, 1, 2].map((k) => c.reduce((a, p) => a + p[k]!, 0) / 4);
    if (mine.some((m) => m.kind === kind && Math.hypot(m.mid[0]! - mid[0]!, m.mid[1]! - mid[1]!, m.mid[2]! - mid[2]!) < 0.15)) continue;
    mine.push({ what: `${building} kind ${kind}`, a: c[0]!, b: c[1]!, d: c[3]!, kind, mid });
  }
  return mine.map(({ what, a, b, d }) => ({ what, a, b, d }));
};

/** The city's buildings as the game's scenery draws them (a room's front straightened, `drawn-walls.ts`), framed once. */
export interface CityTrim {
  readonly frames: readonly FacadeFrame[];
  readonly shells: readonly TrimShell[];
  /** A building's OSM id, or its place where the map has none. */
  readonly name: (i: number) => string;
}

let city: CityTrim | undefined;
export const cityTrim = (): CityTrim => {
  if (city) return city;
  const buildings = WORLD_SCENERY.flatMap((s) => (s.view.kind === "building" ? [{ view: s.view as SceneryBuilding["view"], at: s.at }] : []));
  const ids = new Map(MAP_CHUNKS.flatMap((c) => c.buildings.map((b) => [`${b.x},${b.z}`, b.id] as const)));
  const name = (i: number) => {
    const at = buildings[i]!.at;
    return ids.get(`${at.x},${at.z}`) ?? `${at.x.toFixed(1)},${at.z.toFixed(1)}`;
  };
  const frames = cityFrames(buildings);
  city = { frames, shells: trimShells(frames, name), name };
  return city;
};

const near = (x: number, z: number) => `${x.toFixed(0)},${z.toFixed(0)}`;

/** The game's neons and the map's flat signs cut by a trim band (`sign-in-cornice`). */
export const signsInCornice = (): Finding[] => {
  const c = cityTrim();
  const plates = [...GAME_PROPS.flatMap((p) => neonPlate(p) ?? []), ...mapSignPlates(c.frames, c.name)];
  return platesInTrim(plates, c.shells).map((h) => ({ at: near(h.x, h.z), what: `${h.what} at y ${h.y.toFixed(1)}: in the trim of ${h.building} at y ${h.low.toFixed(2)}..${h.high.toFixed(2)} (${h.points} points)` }));
};
