import { prng } from "../city-kit-data";
import { DRESS_FLAG, type MeshSink, type Rgba, hexColor } from "../mesh-sink";
import { type FacadeFrame, PLINTH_BAND, type Palette, type Wall, type WorldDoorway, frameWallMeta, hiddenWall, plinthBand, frameRoofMeta, plainMeta, trimBands, trimMeta } from "./facade-frame";
import { planBrackets } from "./bracket-plan";
import { planCanopy } from "./canopy-plan";
import { DOWN, band, slab, wallQuad } from "./facade-parts";
import { planPassages } from "./passage-plan";
import { type P2, offsetRing, triangulate } from "./polygon";
import { polygon } from "./sink-ops";
import { addDome, addHipRoof, addTowers } from "./roof-plan";
import { type PlanesKind, addOnion, addPlanesRoof } from "./roof-shapes";
import { stackTiers } from "./vertical-plan";


/**
 * Geometry of a map building (ADR-0044), baked in world space into the cell's sinks:
 * - near: walls (windows, shop fronts and plaster painted by the facade shader from the UVs),
 *   plinth, string course, main cornice, attic or crenellated parapet, roof (hipped, flat or a
 *   dome) and church towers;
 * - far: one block per building with the same wall encoding and a flat top, towers as boxes.
 *
 * Wall encoding (facade shader): uv = (metres along the wall, metres above the ground floor),
 * uv2 = `wallMeta`; colour rgb = plaster, a = dressing flag (1 painted, 0 self-lit).
 */


/** Parapet walls inside the outline from `from` to `top`, a cap on them and the roof slab inside. */
const parapet = (sink: MeshSink, f: FacadeFrame, from: number, colors: { wall: Rgba; trim: Rgba; roof: Rgba }): readonly P2[] => {
  const ring = f.b.ring;
  const inner = offsetRing(ring, -0.3);
  if (!inner) {
    slab(sink, ring, f.top, colors.roof, frameRoofMeta(f));
    return ring;
  }
  const meta = trimMeta(f.style.seed);
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i] as P2;
    const b = inner[(i + 1) % inner.length] as P2;
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    // Facing into the roof: the inward normal.
    wallQuad(sink, a, b, { x: -(b.z - a.z) / len, z: (b.x - a.x) / len }, from, f.top, f.b.base, colors.wall, plainMeta(f.style.seed));
  }
  band(sink, inner, 0.3, f.top - 0.02, f.top + 0.12, colors.trim, meta, f.b.base);
  slab(sink, inner, from, colors.roof, frameRoofMeta(f));
  return inner;
};

/** Merlons along the parapet of the Old Town attics (Renaissance crenellation). */
const merlons = (sink: MeshSink, f: FacadeFrame, color: Rgba): void => {
  const rand = prng((f.b.look ^ 0xc4e7) >>> 0);
  const w = 0.6 + rand() * 0.3;
  const h = 0.55 + rand() * 0.4;
  const step = w * 2.1;
  for (const wall of f.walls) {
    if (hiddenWall(f, wall) || wall.length < step) continue;
    const dx = (wall.b.x - wall.a.x) / wall.length;
    const dz = (wall.b.z - wall.a.z) / wall.length;
    const count = Math.floor(wall.length / step);
    const start = (wall.length - (count - 1) * step) / 2;
    for (let k = 0; k < count; k++) {
      const u = start + k * step;
      const c = { x: wall.a.x + dx * u - wall.nx * 0.15, y: f.top + 0.12 + h / 2, z: wall.a.z + dz * u - wall.nz * 0.15 };
      sink.box(c, w, h, 0.34, color, { rotY: Math.atan2(-dz, dx), bottom: false });
    }
  }
};

const paletteOf = (f: FacadeFrame): Palette => ({
  wall: hexColor(f.style.plaster, DRESS_FLAG.solid),
  trim: hexColor(f.style.trim, DRESS_FLAG.solid),
  plinth: hexColor(f.style.plinth, DRESS_FLAG.solid),
  roof: hexColor(f.style.roofColor, DRESS_FLAG.solid),
});

/** The doorways lying on a wall, as ranges along it (metres from `a`), in order. */
export const doorwaysOn = (w: Wall, doorways: readonly WorldDoorway[]): { u0: number; u1: number; bottom: number; top: number }[] => {
  const dx = (w.b.x - w.a.x) / w.length;
  const dz = (w.b.z - w.a.z) / w.length;
  return doorways
    .flatMap((d) => {
      const u = (d.x - w.a.x) * dx + (d.z - w.a.z) * dz;
      const off = Math.abs((d.x - w.a.x) * w.nx + (d.z - w.a.z) * w.nz);
      if (off > 0.4 || u < 0 || u > w.length) return [];
      return [{ u0: Math.max(0, u - d.width / 2), u1: Math.min(w.length, u + d.width / 2), bottom: d.bottom, top: d.top }];
    })
    .sort((p, q) => p.u0 - q.u0);
};

/** Whether the windows run on past a doorway (`walls`). */
export type RunOn = boolean | "upper";

/**
 * Walls from the foot of the slope to `to`, skipping those a neighbour hides completely; doorways stay open. `runOn`
 * lays the windows of the pieces round a doorway out from the wall's start, as on a whole wall (the fronts of 2077 build
 * round them, ADR-0143); "upper" does so over the ground floor alone, whose shop fronts stand beside the doorway; without it
 * each piece starts its own.
 */
export const walls = (sink: MeshSink, f: FacadeFrame, to: number, color: Rgba, runOn: RunOn = false): void => {
  const doorways = f.b.doorways ?? [];
  for (const w of f.walls) {
    if (hiddenWall(f, w)) continue;
    const n = { x: w.nx, z: w.nz };
    const meta = frameWallMeta(f, w);
    // A lifted building (a footbridge) starts at its soffit; the others reach under the terrain.
    const from = f.b.lifted ? f.b.foot : f.b.foot - 0.2;
    const openings = doorways.length > 0 ? doorwaysOn(w, doorways) : [];
    if (openings.length === 0) {
      wallQuad(sink, w.a, w.b, n, from, to, f.b.base, color, meta);
      continue;
    }
    // The wall in pieces: full height between the openings, over and under each opening.
    const at = (u: number): P2 => ({ x: w.a.x + ((w.b.x - w.a.x) * u) / w.length, z: w.a.z + ((w.b.z - w.a.z) * u) / w.length });
    const split = f.b.base + f.ground;
    const piece = (u0: number, a: P2, c: P2, y0: number, y1: number): void => {
      if (runOn === "upper" && u0 > 0 && y0 < split && y1 > split) {
        piece(u0, a, c, y0, split);
        piece(u0, a, c, split, y1);
      } else wallQuad(sink, a, c, n, y0, y1, f.b.base, color, meta, runOn === true || (runOn === "upper" && y0 >= split) ? u0 : 0);
    };
    let u = 0;
    for (const o of openings) {
      if (o.u0 > u) piece(u, at(u), at(o.u0), from, to);
      if (o.top < to) piece(o.u0, at(o.u0), at(o.u1), o.top, to);
      if (o.bottom > from) piece(o.u0, at(o.u0), at(o.u1), from, o.bottom);
      u = Math.max(u, o.u1);
    }
    if (u < w.length) piece(u, at(u), w.b, from, to);
  }
};

/** Attic face above the cornice: plain plaster, no windows. */
const atticFaces = (sink: MeshSink, f: FacadeFrame, color: Rgba): void => {
  for (const w of f.walls) {
    if (hiddenWall(f, w)) continue;
    wallQuad(sink, w.a, w.b, { x: w.nx, z: w.nz }, f.eave, f.top, f.b.base, color, plainMeta(f.style.seed));
  }
};

/** The detailed building for the near cells; `runOn` as in `walls`. */
export const planNearBuilding = (sink: MeshSink, f: FacadeFrame, runOn: RunOn = false): void => {
  if (f.b.canopy) return planCanopy(sink, f);
  const p = paletteOf(f);
  const s = f.style;
  const b = f.b;
  const ring = b.ring;
  const trim = trimMeta(s.seed);
  walls(sink, f, f.eave, p.wall, runOn);
  if (f.top > f.eave + 0.01) atticFaces(sink, f, p.wall);
  // Plinth: dark stone around the foot, up to the window sills of the ground floor (none across a doorway).
  if (b.lifted) soffit(sink, f, p.plinth);
  else {
    const plinth = plinthBand(b);
    if (plinth) band(sink, ring, PLINTH_BAND.out, plinth.bottom, plinth.top, p.plinth, trim, b.base);
  }
  for (const t of trimBands(f)) band(sink, ring, t.out, t.bottom, t.top, p.trim, trim, b.base, t.gaps);
  roofOf(sink, f, p);
  if (s.tower) addTowers(sink, f, p, true);
  planPassages(sink, f);
  planBrackets(sink, f);
};

/** The underside of a lifted building with a band round its edge (a footbridge's floor seen from the street). */
const soffit = (sink: MeshSink, f: FacadeFrame, color: Rgba): void => {
  const ring = f.b.ring;
  const y = f.b.foot;
  const pts = ring.map((q) => ({ x: q.x, y, z: q.z }));
  polygon(sink, pts, triangulate(ring), DOWN, color, (q) => [q.x, q.z], trimMeta(f.style.seed));
  band(sink, ring, 0.08, y - 0.22, y + 0.1, color, trimMeta(f.style.seed), f.b.base);
};

/**
 * The building carries a superstructure of vertical Lublin (ADR-0051): its pitched roof came
 * off for it, so the tiers stand on a flat terrace instead of cutting through the tiles.
 */
const stacked = (f: FacadeFrame): boolean => (f.b.rise ?? 0) > 0 && stackTiers(f).length > 0;

/** The roofs of planes over the outline (ADR-0064): gables, half-hips, mansards, skillions. */
const PLANES: ReadonlySet<string> = new Set<PlanesKind>(["gable", "half-hip", "mansard", "skillion"]);
export const planesKind = (f: FacadeFrame): PlanesKind | null => (PLANES.has(f.style.roof) && (f.b.roof ?? 0) > 0.3 ? (f.style.roof as PlanesKind) : null);
/** A roof sloping from the eaves: hipped, a pyramid or one of planes. */
const pitched = (f: FacadeFrame): boolean => (f.b.roof ?? 0) > 0.3 && (f.style.roof === "hip" || f.style.roof === "pyramid" || planesKind(f) !== null);

const slopes = (sink: MeshSink, f: FacadeFrame, p: Palette, underside: boolean): void => {
  const roof = f.b.roof ?? 0;
  const planes = planesKind(f);
  if (planes) addPlanesRoof(sink, f, planes, roof, p, underside);
  else addHipRoof(sink, f, roof, p.roof, p.trim, underside, f.style.roof === "pyramid");
};

const roofOf = (sink: MeshSink, f: FacadeFrame, p: Palette): void => {
  const s = f.style;
  const roof = f.b.roof ?? 0;
  if (stacked(f)) {
    // A low parapet round the terrace; the first tier starts 0.4 m into it.
    parapet(sink, f, f.top - 0.4, p);
    return;
  }
  if (pitched(f)) {
    if (s.attic !== "none") parapet(sink, f, f.top - 0.4, p);
    slopes(sink, f, p, true);
    return;
  }
  if (s.attic === "none") {
    slab(sink, f.b.ring, f.top, p.roof, frameRoofMeta(f));
  } else {
    parapet(sink, f, f.top - Math.min(s.atticHeight, 1.2), p);
    if (s.attic === "crenel") merlons(sink, f, p.trim);
  }
  if (s.roof === "dome" && roof > 0.3) addDome(sink, f, roof, p.roof, p.wall);
  if (s.roof === "onion" && roof > 0.3) addOnion(sink, f, roof, p.roof);
};

/** One block per building for the far cells: same walls, the pitched roof or a flat top, towers as boxes; `runOn` as in `walls`. */
export const planFarBuilding = (sink: MeshSink, f: FacadeFrame, runOn: RunOn = false): void => {
  if (f.b.canopy) return planCanopy(sink, f);
  const p = paletteOf(f);
  const roof = f.b.roof ?? 0;
  if (stacked(f)) {
    walls(sink, f, f.top, p.wall, runOn);
    slab(sink, f.b.ring, f.top, p.roof, frameRoofMeta(f));
  } else if (pitched(f)) {
    // The same pitched roof as near, so a tenement keeps its red roof across the city.
    walls(sink, f, f.top, p.wall, runOn);
    slopes(sink, f, p, false);
  } else if (f.style.roof === "onion" && roof > 0.3) {
    // A helmet stays a helmet from afar: the landmark's silhouette.
    walls(sink, f, f.top, p.wall, runOn);
    slab(sink, f.b.ring, f.top, p.roof, frameRoofMeta(f));
    addOnion(sink, f, roof, p.roof, true);
  } else {
    const top = f.top + roof * 0.35;
    walls(sink, f, top, p.wall, runOn);
    slab(sink, f.b.ring, top, p.roof, frameRoofMeta(f));
  }
  if (f.b.lifted) soffit(sink, f, p.plinth);
  if (f.style.tower) addTowers(sink, f, p, false);
  planPassages(sink, f);
};
