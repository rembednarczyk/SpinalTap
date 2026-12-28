import { DECAL_KINDS, type EntityId, type StreetPropItem, type StreetPropKind, type Vec3, type ViewDescriptor } from "@seki/core";
import { SCENERY_ID_BASE, WORLD_SCENERY, chunkAt, furniturePrisms, groundY, surfaceY, worldSceneryId } from "@seki/sim";
import { LUBLIN_CHUNKS } from "@seki/sim/lublin";
import { LANTERN_DROP, type Span, cablePoint, findSpans, spanBillboard, spanCables, spanFootbridge } from "../mapcity/canyon-plan";
import { spanCurtain } from "../mapcity/canyon-signs";
import { LANTERN, STREET_CABLES, quietSpans } from "../mapcity/lantern-lines";
import { curtainSpans } from "../mapcity/neon-curtain";
import { facadeFrame } from "../mapcity/facade-frame";
import { isLandmarkFrame, landmarkAt, withLandmark } from "../mapcity/landmarks";
import { cableRuns } from "../mapcity/landmarks/cables";
import { MapEntries } from "../mapcity/map-entries";
import { BinIndex, cellKey } from "../mapcity/map-index";
import { type P2, boundsOf, cleanRing, pointInRing } from "../mapcity/polygon";
import { type WorldProp, toWorld } from "../mapcity/prop-batch";
import { propModel } from "../mapcity/prop-models";
import { PROP_BLOCK } from "../mapcity/prop-shapes";
import { POLE_REACH, isPoleLamp, poleCables, polePairs } from "../mapcity/utility-poles";
import { DRONE_SURFACES, streetAxes, worldRing } from "./drone-world";
import { type AirPost, type AirPrism, boxRing, patrolAirSteps, runPosts } from "./patrol-air";
import { drawnPavingOf } from "./patrol-paving";
import { type Steps, drain } from "./plan-steps";
import type { PatrolWorld } from "./patrol-lanes";

/**
 * What the low patrols' lanes are planned from (ADR-0058 stage 7b), out of the map's views: the
 * pedestrian streets' axes, their surfaces, the ground and the air over them (`PatrolAir`). The
 * buildings are framed as the map city frames them, under the ids the simulation hands the scenery
 * over with (the map's tiles' since ADR-0115 commit 6, `viewId` of the catalog's chunk): a span over a
 * street is drawn from the building with the lower id, so the spans and their cables, curtains, billboards
 * and footbridges are the ones drawn. Pure but for the memo of the whole city, which only the glitch scan
 * reads: the game plans from the chunks it holds (`LanePlanner`, ADR-0115 C1).
 */

/** The streets the low patrols follow, by OSM `highway`: the pedestrian streets of the Old Town, the deptak and the squares. */
export const PATROL_STREETS: ReadonlySet<string> = new Set(["pedestrian", "living_street"]);

/**
 * The room a facade takes beyond its outline round the patrols' band (m), on top of the planner's
 * margin. What sticks out further (brackets 0.95 + 0.42 m, banners 1.0 + 0.53 m, flat awnings 1.3 m)
 * hangs under or over the band where the lanes run: the glitch scan, flying the patrols through the
 * drawn facades (`drone-low-clearance`), meets one at 0.4 m and none at 1.0 m.
 */
export const FACADE_ROOM = 1.0;
/** A building's masts with their warning lights on its superstructure's last tier (ADR-0051: 3 + 6 m). */
const MAST = 9;
/** A utility pole's top (its model is 7.5 to 10 m, ADR-0063). */
const POLE_TOP = 10;
/** Buildings and furniture this near a pedestrian street count (m): the widest span (34 m) reaches over its axis from walls 17 m off it at most. */
const FRAME_NEAR = 32;
/** A cable's radius as a post (m): the thickest is 0.07 m. */
const CABLE_R = 0.05;
/** Half a lantern's reach across its cable, turned any way, and how far its foot hangs under it (m). */
const LINE_HALF = 0.17;
const LINE_DROP = LANTERN.hang + LANTERN.high / 2 + 0.01;
/** The glazed box of a footbridge over its floor (m, `canyon-plan.ts`). */
const FOOTBRIDGE_H = 2.8;

type Item = { readonly view: ViewDescriptor; readonly at: Vec3 };
/** The id the renderer holds the `i`-th view under; null for one it never gets. */
type IdOf = (i: number) => EntityId | null;
/** A list's own ids, its place over `SCENERY_ID_BASE` (a test's list, a scene of its own). */
const LISTED: IdOf = (i) => SCENERY_ID_BASE + i;
/** Views read a step while the buildings are put in. */
const STEP_VIEWS = 128;
/** Pieces of furniture of one view read a step (each with its model's envelope and its solid's). */
const ITEMS_A_STEP = 64;

/** A piece's reach round its foot and its top over it (m): its model's and its solid's. */
const envelopes = new Map<string, { r: number; top: number }>();
const modelEnvelope = (kind: StreetPropKind, shape: number): { r: number; top: number } => {
  const key = `${kind}:${shape}`;
  let e = envelopes.get(key);
  if (!e) {
    const pos = propModel(kind, shape).sink.positions;
    let r = 0;
    let top = 0;
    for (let i = 0; i < pos.length; i += 3) {
      r = Math.max(r, Math.hypot(pos[i] as number, pos[i + 2] as number));
      top = Math.max(top, pos[i + 1] as number);
    }
    e = { r, top };
    envelopes.set(key, e);
  }
  return e;
};

/** Whether a point lies within `FRAME_NEAR` of an axis, by 16 m cells (up to 16 m further at their edges). */
const nearAxes = (axes: readonly (readonly P2[])[]): ((x: number, z: number) => boolean) => {
  const cells = new Set<string>();
  const reach = Math.ceil(FRAME_NEAR / 16);
  for (const line of axes) {
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i] as P2;
      const b = line[i + 1] as P2;
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 8));
      for (let k = 0; k <= n; k++) {
        const cx = Math.floor((a.x + ((b.x - a.x) * k) / n) / 16);
        const cz = Math.floor((a.z + ((b.z - a.z) * k) / n) / 16);
        for (let dx = -reach; dx <= reach; dx++) for (let dz = -reach; dz <= reach; dz++) cells.add(`${cx + dx}:${cz + dz}`);
      }
    }
  }
  return (x, z) => cells.has(`${Math.floor(x / 16)}:${Math.floor(z / 16)}`);
};

/**
 * The street furniture near the axes as posts, and every pole with the cables between them (as the
 * city strings each block's poles, so a pair is the one drawn even where one pole stands far off).
 */
function* furniturePosts(items: readonly Item[], near: (x: number, z: number) => boolean): Steps<AirPost[]> {
  const posts: AirPost[] = [];
  const poles = new Map<string, WorldProp[]>();
  for (const { view, at } of items) {
    if (view.kind !== "street-props") continue;
    yield;
    for (let k = 0; k < view.items.length; k++) {
      // A view of a big room's detail is hundreds of pieces: `ITEMS_A_STEP` of them a step.
      if (k > 0 && k % ITEMS_A_STEP === 0) yield;
      const item = view.items[k] as StreetPropItem;
      // The still crowd stands under the patrols and the decals are flat on the walls and the paving.
      // The map's walls and fences (ADR-0077) stand lower still than the furniture the patrols clear.
      if (item.prop === "figure" || item.prop === "barrier" || DECAL_KINDS.has(item.prop)) continue;
      if (item.prop !== "lamp-road" && !near(item.x + at.x, item.z + at.z)) continue;
      const w = toWorld([item], at)[0] as WorldProp;
      if (isPoleLamp(w)) {
        posts.push({ x: w.x, z: w.z, r: POLE_REACH, bottom: w.y, top: w.y + POLE_TOP });
        const k = cellKey(w.x, w.z, PROP_BLOCK);
        poles.set(k, [...(poles.get(k) ?? []), w]);
        continue;
      }
      const m = modelEnvelope(w.prop, w.shape);
      const solid = solidEnvelope(item);
      posts.push({ x: w.x, z: w.z, r: Math.max(m.r * w.scale, solid.r), bottom: w.y, top: w.y + Math.max(m.top * w.scale, solid.top) });
    }
  }
  for (const list of poles.values()) {
    for (const [a, b] of polePairs(list)) {
      const span = Math.hypot(b.x - a.x, b.z - a.z);
      for (const [p, q] of poleCables(a, b)) posts.push(...runPosts((t) => cablePoint({ a: p, b: q, sag: 0.25 + 0.03 * span }, t), span, CABLE_R, 0));
    }
  }
  return posts;
}

/** A piece's solid of the simulation round its foot (its CC-BY model is fitted into it). */
const solidEnvelope = (item: StreetPropItem): { r: number; top: number } => {
  let r = 0;
  let top = 0;
  for (const p of furniturePrisms(item)) {
    top = Math.max(top, p.top);
    for (const q of p.points) r = Math.max(r, Math.hypot(q.x, q.z));
  }
  return { r, top };
};

/** The box of the curtain a span hangs, or null: from its first rod to its last, down to the lowest one's end. */
const curtainBox = (s: Span, facades: boolean): AirPrism | null => {
  const cu = spanCurtain(s, false, facades);
  if (!cu) return null;
  const across = { x: (s.b.x - s.a.x) / s.width, z: (s.b.z - s.a.z) / s.width };
  const c = { x: s.a.x + across.x * ((cu.from + cu.to) / 2) + s.along.x * cu.off, z: s.a.z + across.z * ((cu.from + cu.to) / 2) + s.along.z * cu.off };
  return { ring: boxRing(c, across, (cu.to - cu.from) / 2 + 0.1, 0.1), bottom: cu.y - cu.drop, top: cu.y, pad: 0, ...(s.row === undefined ? {} : { leap: true as const }) };
};

/** How a fixed cable of the deptak's lanterns is cut for the air (m): each piece's box is as low as its own lanterns, so a patrol flies over it. */
const LINE_PIECE = 3;
/** The boxes of the full look's fixed lantern cables near the axes: the patrols fly over them, as over the curtains' rows. */
export const lineBoxes = (near: (x: number, z: number) => boolean): AirPrism[] => STREET_CABLES.flatMap((c) => {
  const long = Math.hypot(c.b.x - c.a.x, c.b.z - c.a.z);
  const across = { x: (c.b.x - c.a.x) / long, z: (c.b.z - c.a.z) / long };
  const n = Math.ceil(long / LINE_PIECE);
  return Array.from({ length: n }, (_, i): AirPrism => {
    const [p, q] = [cablePoint(c, i / n), cablePoint(c, (i + 1) / n)];
    const mid = cablePoint(c, (i + 0.5) / n);
    return { ring: boxRing(mid, across, long / n / 2, LINE_HALF), bottom: Math.min(p.y, q.y, mid.y) - (c.lanterns ? LINE_DROP : CABLE_R), top: Math.max(p.y, q.y) + CABLE_R, pad: 0, leap: true };
  }).filter((b) => b.ring.some((r) => near(r.x, r.z)));
});

/** The buildings' solids and what hangs over the streets between them near the given axes. */
function* buildingAir(items: readonly Item[], near: (x: number, z: number) => boolean, surfaceAt: (x: number, z: number) => number, idOf: IdOf, facades: boolean): Steps<{ prisms: AirPrism[]; posts: AirPost[] }> {
  const entries = new MapEntries();
  const prisms: AirPrism[] = [];
  const posts: AirPost[] = [];
  if (facades) prisms.push(...lineBoxes(near));
  for (let i = 0; i < items.length; i++) {
    if (i % STEP_VIEWS === STEP_VIEWS - 1) yield;
    const { view, at } = items[i] as Item;
    const id = idOf(i);
    if (view.kind !== "building" || id === null) continue;
    const ring = cleanRing(view.outline.map((p) => ({ x: p.x + at.x, z: p.z + at.z })));
    if (ring.length < 3) continue;
    entries.addBuilding(id, { ring, view, at, base: at.y, bounds: boundsOf(ring), cell: "", landmark: landmarkAt(at.x, at.z, view.outline.length) });
    const top = at.y + view.height + Math.max(0, view.vertical?.rise ?? 0) + Math.max(0, view.roof ?? 0) + (view.vertical ? MAST : 0);
    prisms.push({ ring, bottom: at.y + (view.soffit ?? 0), top, pad: FACADE_ROOM });
  }
  // In the list's order: a building's spans hang on the ids (the lower one draws), not on the order it is framed in.
  for (const [id, e] of entries.buildings) {
    const b = e.bounds;
    if (![b.minX, b.maxX].some((x) => [b.minZ, b.maxZ].some((z) => near(x, z)))) continue;
    // A building framed a step: its facade and the spans from it.
    yield;
    const f = withLandmark(facadeFrame(entries.building(id, e), entries.neighbourAt, entries.neighboursNear, entries.mapEdgeAt), e.landmark);
    if (isLandmarkFrame(f)) {
      for (const r of cableRuns(f)) posts.push(...runPosts((t) => cablePoint(r, t), Math.hypot(r.b.x - r.a.x, r.b.z - r.a.z), CABLE_R, 0));
      continue;
    }
    const own = findSpans(f, entries.acrossAt, facades ? surfaceAt : undefined);
    const spans = facades ? quietSpans(own) : own;
    for (const s of spans) {
      // A span a step, its cables' points and what hangs from it (ADR-0115 C2: a building's spans at once took up to 13 ms).
      yield;
      for (const c of spanCables(s, false, surfaceAt)) posts.push(...runPosts((t) => cablePoint(c, t), Math.hypot(c.b.x - c.a.x, c.b.z - c.a.z), CABLE_R, c.lanterns ? LANTERN_DROP : 0));
      const across = { x: (s.b.x - s.a.x) / s.width, z: (s.b.z - s.a.z) / s.width };
      const mid = { x: (s.a.x + s.b.x) / 2, z: (s.a.z + s.b.z) / 2 };
      const bb = spanBillboard(s);
      // The board, its frame 0.3 m over it, and the cables it hangs from up to the walls.
      if (bb) prisms.push({ ring: boxRing(mid, across, s.width / 2, 0.15), bottom: bb.c.y - bb.h / 2 - 0.15, top: bb.c.y + bb.h / 2 + 2.6, pad: 0 });
      const fb = spanFootbridge(s);
      if (fb) prisms.push({ ring: fb.ring, bottom: fb.y, top: fb.y + FOOTBRIDGE_H, pad: 0 });
    }
    for (const s of facades ? curtainSpans(f, spans, entries.acrossAt, surfaceAt) : spans) {
      const box = curtainBox(s, facades);
      if (box) prisms.push(box);
    }
  }
  return { prisms, posts };
}

/** The low patrols' world from views and where they stand, and the pedestrian streets' axes. */
export const patrolWorldOf = (
  items: readonly Item[],
  axes: readonly (readonly P2[])[],
  groundAt: (x: number, z: number) => number | null,
  quietAt: (x: number, z: number) => boolean,
  surfaceAt: (x: number, z: number) => number,
  idOf: IdOf = LISTED,
  facades = false,
): PatrolWorld => drain(patrolWorldSteps(items, axes, groundAt, quietAt, surfaceAt, idOf, facades));

/** The low patrols' world in steps (ADR-0115 C1): a building framed or a view of furniture a step. `facades`: with the full look's curtains over the streets (ADR-0143 P3b-2). */
export function* patrolWorldSteps(
  items: readonly Item[],
  axes: readonly (readonly P2[])[],
  groundAt: (x: number, z: number) => number | null,
  quietAt: (x: number, z: number) => boolean,
  surfaceAt: (x: number, z: number) => number,
  idOf: IdOf = LISTED,
  facades = false,
): Steps<PatrolWorld> {
  const roads: P2[][] = [];
  const squares = new BinIndex();
  const squareRings: P2[][] = [];
  for (let i = 0; i < items.length; i++) {
    // The grounds of every view held: `STEP_VIEWS` views a step (ADR-0115 C2: 13-27 ms at once).
    if (i % STEP_VIEWS === STEP_VIEWS - 1) yield;
    const { view, at } = items[i] as Item;
    if (view.kind !== "ground" || !DRONE_SURFACES.has(view.surface)) continue;
    const ring = worldRing(view.outline, at);
    if (ring.length < 3) continue;
    roads.push(ring);
    if (view.surface === "square") squares.add(squareRings.push(ring) - 1, boundsOf(ring));
  }
  const squareAt = (x: number, z: number) => [...squares.at(x, z)].some((i) => pointInRing({ x, z }, squareRings[i] as P2[]));
  yield;
  const near = nearAxes(axes);
  const built = yield* buildingAir(items, near, surfaceAt, idOf, facades);
  const posts = yield* furniturePosts(items, near);
  const air = yield* patrolAirSteps(built.prisms, [...built.posts, ...posts]);
  return { axes, roads, air, groundAt, quietAt, surfaceAt, squareAt };
}

/** The Old Town keeps its calm (ADR-0058): the patrols come down over it now and then. */
export const quietAt = (x: number, z: number): boolean => chunkAt(x, z)?.district === "kanal";

let city: PatrolWorld | null = null;

/**
 * The whole of Lublin as the low patrols see it, once: the whole scenery, the pedestrian streets' axes,
 * the terrain and the paving as the map city drapes it (G-293), the searchlight's pool laid on that.
 * For the glitch scan, which flies the patrols over the whole city on purpose; the game plans from the
 * chunks in its rings (`LanePlanner`, ADR-0115 C1) and never reads this.
 */
export const cityPatrolWorld = (): PatrolWorld =>
  (city ??= patrolWorldOf(WORLD_SCENERY, streetAxes(LUBLIN_CHUNKS, PATROL_STREETS), groundY, quietAt, drawnPavingOf(WORLD_SCENERY, groundY, surfaceY), worldSceneryId));
