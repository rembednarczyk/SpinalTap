import type { GroundVault } from "../../world/vault";
import { type NavGraph, type Rect, lazyNav } from "../builders";
import { groundY } from "../lublin/terrain";
import { ALCHEMIA_DOOR_HEAD, METRO_ENTRANCES } from "../metro";
import { lazy, lazyArray, lazyFields } from "../lazy";
import { P1, P1_PIECES } from "./parking";
import { P2_STAIR_PIECES } from "./p2";
import { type Piece, box, piece } from "./plan";

/*
 * The door from metro B's hall down to P-1 (ADR-0074 stage 10, decision of 7.11). Entrance B by
 * Alchemia (Brama Krakowska station) has its hall 2.1 m over P-1's floor and its end wall 2.4 m off
 * P-1's east wall, the hall's middle facing the apron. The end wall opens over the hall's floor
 * (`EndDoorway.through`, the pavilion keeps its number of blocks); behind it eleven steps of 0.28 m
 * go west down under the terrain, the last three inside P-1 through an opening in its east wall.
 * Like a metro platform's passage it is a room in the ground (a `GroundVault`): the terrain over it
 * stays whole and nothing of it shows from the car park.
 *
 * Made on first use (ADR-0115 B3b3b2d): entrance B's hall stands on the terrain, and so does every platform the metro's
 * entrances make. `METRO_DOOR` for the readers that look once; the plain values from the functions (`metroDoor`,
 * `metroDoorRoom`, `metroDoorVault`) for whoever keeps them (an interior's room, a vault of the ground).
 */

const entranceB = lazy(() => {
  const e = METRO_ENTRANCES.find((m) => m.station === "kanal" && m.label === "B");
  if (!e || e.spot.along !== "x" || e.spot.opens !== 1 || !e.endDoor) throw new Error("metro B by Alchemia: no doorway facing P-1");
  return e;
});

const W = P1.wall;
const RISERS = 12;
const TREAD = 0.28;

/** The passage: its west end at P-1's east wall, the end wall's outer and inner faces, its sides, the hall's and P-1's floors. */
export interface MetroDoor {
  readonly wall: number;
  readonly outer: number;
  readonly inner: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly hall: number;
  readonly floor: number;
  readonly risers: number;
  readonly tread: number;
  /** The underside of its ceiling: the doorway's head over the hall's floor. */
  readonly ceiling: number;
}

/** The passage, made on the first call. */
export const metroDoor = lazy((): MetroDoor => {
  const B = entranceB();
  return {
    wall: P1.maxX,
    outer: B.outline.minX,
    inner: B.cut.bounds.minX,
    minZ: B.cut.bounds.minZ,
    maxZ: B.cut.bounds.maxZ,
    hall: B.floor,
    floor: P1.floor,
    risers: RISERS,
    tread: TREAD,
    ceiling: B.floor + ALCHEMIA_DOOR_HEAD,
  };
});

/** The passage (`metroDoor`) for the readers that look once: its numbers made on the first read of any. */
export const METRO_DOOR: MetroDoor = lazyFields(["wall", "outer", "inner", "minZ", "maxZ", "hall", "floor", "risers", "tread", "ceiling"], metroDoor);

const rise = (): number => (metroDoor().hall - metroDoor().floor) / RISERS;
/** The foot of the steps, inside P-1. */
export const metroDoorFoot = (): number => metroDoor().outer - (RISERS - 1) * TREAD;

/** The top of the slab over the passage: under the terrain everywhere over it, as a platform's. */
export const metroDoorTop = lazy((): number => {
  const d = metroDoor();
  let low = Infinity;
  for (let x = d.wall; x <= d.inner + 1e-6; x += 0.25) for (let z = d.minZ - W; z <= d.maxZ + W + 1e-6; z += 0.25) low = Math.min(low, groundY(x, z));
  return Math.round((low - 0.05) * 100) / 100;
});

/** The steps' top at x (the hall's floor east of them, P-1's west of their foot). */
export const metroDoorStepY = (x: number): number => {
  const d = metroDoor();
  if (x >= d.outer) return d.hall;
  const k = Math.min(RISERS, Math.floor((d.outer - x) / TREAD) + 1);
  return d.hall - k * rise();
};

/** The passage's boxes: its steps, its side walls and ceiling over the gap, the wall over P-1's opening, the threshold drawn in the doorway. */
export const metroDoorPieces = (): Piece[] => {
  const d = metroDoor();
  const top = metroDoorTop();
  const base = d.floor - W;
  const out: Piece[] = [];
  for (let k = 1; k < RISERS; k++) out.push(piece(box(d.outer - k * TREAD, d.outer - (k - 1) * TREAD, d.minZ, d.maxZ, base, d.hall - k * rise()), "step", true));
  for (const [z0, z1] of [
    [d.minZ - W, d.minZ],
    [d.maxZ, d.maxZ + W],
  ] as const)
    out.push(piece(box(d.wall, d.outer, z0, z1, base, top), "wall", true));
  out.push(piece(box(d.wall, d.outer, d.minZ - W, d.maxZ + W, d.ceiling, top), "roof", true));
  // Over P-1's opening, from its ceiling's slab up to the passage's.
  out.push(piece(box(d.wall - W, d.wall, d.minZ, d.maxZ, P1.ceiling + P1.slab, top), "wall", true));
  // The hall's floor runs on through the doorway (the pavilion's block); its face drawn here.
  out.push(piece(box(d.outer, d.inner, d.minZ, d.maxZ, d.hall - 0.05, d.hall), "floor", true, false));
  return out;
};

export const METRO_DOOR_PIECES: readonly Piece[] = lazyArray(metroDoorPieces);

/** The passage in the ground: from P-1's east wall to the hall's end wall, its walls inside. */
export const metroDoorVault = lazy((): GroundVault => {
  const d = metroDoor();
  return { bounds: { minX: d.wall, maxX: d.inner, minZ: d.minZ - W, maxZ: d.maxZ + W }, floor: d.floor - 2 };
});

/** P-1's room over the steps: up to the passage's ceiling. */
export const metroDoorRoom = lazy(() => {
  const d = metroDoor();
  return { minX: metroDoorFoot(), maxX: d.inner, minZ: d.minZ, maxZ: d.maxZ, bottom: d.floor, top: d.ceiling } as const;
});

/** The node in B's doorway (`metro-nav.ts`), on the passage's north side clear of the ticket machine. */
const B_END = "metro-kanal-B-end";

/** In P-1's level graph: a node at the steps' foot, on to the apron. */
export const METRO_DOOR_NAV: NavGraph = lazyNav(() => ({
  nodes: [{ id: "alchemia-p1-metro-foot", at: { x: metroDoorFoot() - 0.8, y: metroDoor().floor, z: metroDoor().maxZ - 0.7 } }],
  edges: [{ a: "alchemia-p1-metro-foot", b: "alchemia-p1-apron" }],
}));

/** The steps between the metro's graph and P-1's: merged into the world's graph with both. */
export const METRO_DOOR_LINK: NavGraph = lazyNav(() => {
  const d = metroDoor();
  return { nodes: [], edges: [{ a: B_END, b: "alchemia-p1-metro-foot", via: { minX: metroDoorFoot() - 0.6, maxX: d.inner, minZ: d.minZ, maxZ: d.maxZ } satisfies Rect }] };
});

/** P-1's pieces with the passage's and the flight down to P-2 (stage 5a): what the car park's views draw. */
export const P1_ALL_PIECES: readonly Piece[] = lazyArray(() => [...P1_PIECES, ...METRO_DOOR_PIECES, ...P2_STAIR_PIECES]);
