import { type FacadeFrame, type Wall, hiddenWall } from "../facade-frame";
import type { P2 } from "../polygon";
import type { FacadeDesign } from "./family";

/**
 * Which tenement gets which front of 2077 (ADR-0143, P3a): a table made by hand for the fourteen round the clinic on
 * Krakowskie, so that no two that touch have the same family and no three families run twice over along a row. A
 * building off the table looks as before. P3b makes the table for the whole city.
 */

const DESIGNS: readonly FacadeDesign[] = [
  // The north side, from the west.
  { id: "w67499295", family: "capsule", layout: 1, accent: "#ff8a3c", doors: [{ front: 0, u: 5.88, width: 1.2, height: 2.72, foot: -0.42 }] },
  { id: "w67499280", family: "lace", layout: 3, accent: "#ffd9a0", doors: [{ front: 0, u: 9.52, width: 1.15, height: 3.6, foot: -0.38 }] },
  { id: "w67499283", family: "comb", layout: 1, accent: "#ff7a2f", doors: [], fixtures: [{ front: 0, u0: 5.99, u1: 6.39, y0: 1.88, y1: 2.18 }] },
  { id: "w67499274", family: "order", layout: 2, accent: "#39ff8a", overlit: true, doors: [] },
  { id: "w67499276", family: "capsule", layout: 5, accent: "#ffb000", bare: true, doors: [{ front: 0, u: 3.81, width: 2.35, height: 2.58, foot: -0.29 }] },
  // The clinic: its third bay on the second and third floors has the patron saint's picture (P4, `mural.ts`).
  { id: "w67499277", family: "comb", layout: 6, accent: "#57f0c0", bare: true, metal: "#3f5b58", doors: [], clear: { bay: 2, rows: [2, 3] }, mural: true },
  // Ume's bucket by its foot, and her broom leant on the pier beside the first shop window.
  { id: "w67499278", family: "wave", layout: 0, accent: "#7fe9ff", bare: true, metal: "#3a4654", doors: [{ front: 0, u: 6.7, width: 2.5, height: 3.66, foot: -0.12 }], fixtures: [{ front: 0, u0: 1.53, u1: 2.13, y0: -0.3, y1: 0.2 }, { front: 0, u0: 2.53, u1: 2.62, y0: 0.2, y1: 1.35 }] },
  { id: "w67498732", family: "lace", layout: 7, accent: "#ffd9a0", metal: "#33262e", doors: [] },
  // The south side, from the west.
  { id: "w67504364", family: "order", layout: 0, accent: "#7fe9ff", doors: [{ front: 0, u: 9.41, width: 2.5, height: 2.68, foot: -0.14, far: true }] },
  { id: "w66330642", family: "lace", layout: 8, accent: "#c79bff", metal: "#2a2434", herbs: true, doors: [] },
  // Neon Koi: the shelf of its bar on the street runs back to the wall.
  { id: "w66330644", family: "wave", layout: 5, accent: "#ff3d8b", doors: [], fixtures: [{ front: 0, u0: 7.5, u1: 9.31, y0: -1, y1: 0.35 }] },
  { id: "w66330638", family: "order", layout: 7, accent: "#ffd9a0", backed: true, doors: [] },
  { id: "w67498760", family: "comb", layout: 8, accent: "#ff7a2f", metal: "#4d4a4c", doors: [{ front: 1, u: 4.5, width: 2.75, height: 3.48, foot: -0.19 }, { front: 1, u: 13.5, width: 2.75, height: 3.52, foot: -0.23 }] },
  { id: "r1156579", family: "capsule", layout: 10, accent: "#ff8a3c", doors: [] },
];

/** The table, for the tests and the reports. */
export const facadeDesigns = (): readonly FacadeDesign[] => DESIGNS;

/** FNV-1a of an OSM id, as the import seeds a building's `look` with it (`lookOf`, `tools/osm-import`). */
export const lookOfId = (id: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
  return h;
};

/** By the look: a frame carries no OSM id, but its look is the id's hash, and no two buildings of the city share one (tested). */
const BY_LOOK: ReadonlyMap<number, FacadeDesign> = new Map(DESIGNS.map((d) => [lookOfId(d.id), d]));

/** The front of 2077 of a building, or null: the building as before. */
export const designOf = (f: FacadeFrame): FacadeDesign | null => BY_LOOK.get(f.b.look >>> 0) ?? null;

/** The middle of Krakowskie Przedmieście past these buildings (world metres), from the map's street. */
const STREET: readonly P2[] = [
  { x: 240, z: -66.5 },
  { x: 303.5, z: -83.8 },
  { x: 329, z: -85.8 },
  { x: 341.9, z: -88.7 },
  { x: 365.7, z: -94.2 },
  { x: 405, z: -97.7 },
];

/** How near the street's middle a wall's middle is to be its front (m), and how far it may turn off it (the cosine). */
export const FRONT = { reach: 16, facing: 0.5 } as const;

/** Is this wall a front on Krakowskie: open, near the street and facing it? */
export const isFront = (f: FacadeFrame, w: Wall): boolean => {
  if (w.blind || w.bay <= 0 || hiddenWall(f, w)) return false;
  const mx = (w.a.x + w.b.x) / 2;
  const mz = (w.a.z + w.b.z) / 2;
  let best = Infinity;
  let toward = 0;
  for (let i = 0; i + 1 < STREET.length; i++) {
    const p = STREET[i]!;
    const q = STREET[i + 1]!;
    const [dx, dz] = [q.x - p.x, q.z - p.z];
    const t = Math.max(0, Math.min(1, ((mx - p.x) * dx + (mz - p.z) * dz) / (dx * dx + dz * dz)));
    const [ox, oz] = [p.x + dx * t - mx, p.z + dz * t - mz];
    const d = Math.hypot(ox, oz);
    if (d < best) [best, toward] = [d, (ox * w.nx + oz * w.nz) / Math.max(d, 1e-6)];
  }
  return best < FRONT.reach && toward > FRONT.facing;
};
