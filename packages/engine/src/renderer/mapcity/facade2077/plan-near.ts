import { MeshSink, type Rgba, hexColor } from "../../mesh-sink";
import { type FacadeFrame, type Wall, hiddenWall } from "../facade-frame";
import type { PropPlacer, PropSlot } from "../facade-props";
import { designOf, isFront } from "./assigned";
import { type BalconyLook, GUARD, balcony, balconyBounds, balconyFits, guard, guardBounds } from "./balcony";
import { CAPSULE, type CapsuleSpot, capsule, capsuleBounds, capsuleFits } from "./capsule";
import { crown } from "./crown";
import { crownOutline } from "./crown-outline";
import { type FacadeDesign, type FrontColors, frontColors } from "./family";
import { type Block, Front } from "./front";
import { crestOver } from "./cartouche";
import { portico } from "./portal";
import { belts, inserts } from "./inserts";
import { mural } from "./mural";
import { doorGlass } from "./door-glass";
import { doorOver, groundFloor, openingsOn } from "./openings";
import { keystone } from "./ornament";
import { type FrameSize, type Hood, conduit, cornerPilaster, frameBounds, hood, hoodFace, hoodTop, junction, pilaster, ribs, windowFrame } from "./parts";
import { STORY } from "./story";
import { flue, lampPanes, openPane } from "./story-parts";
import { NO_FRONT, type Overhead, Taken } from "./taken";
import { type CorniceLook, LEDGE, TUBE_CLEAR, cornice, ledge, posts } from "./trim";
import { type UpperGlass, wallGrid } from "./window-grid";
import { wornWalls } from "./worn";

/**
 * The fronts of 2077 (ADR-0143, P3a) built onto a tenement near the camera, in its cell's own mesh: no new meshes or
 * draw calls. Its walls, roof, doors and signs stay; what comes after on the walls (the air conditioners, dishes and
 * awnings) keeps off what is built here (`PropPlacer` below): the walls and the ground floor, the crowns over the eave
 * (`crown.ts`) and the story buildings' own pieces (`story.ts`). The painted wear comes next; the holograms of P4 have
 * their room kept (`FacadeDesign.clear`).
 */

/** One front in the making: what the families' plans share. */
interface Work {
  readonly fr: Front;
  readonly d: FacadeDesign;
  readonly colors: FrontColors;
  readonly bay: number;
  readonly bays: number;
  readonly rows: number;
  readonly storey: number;
  readonly lite: boolean;
  /** The floor of a storey (from 1) over the ground floor. */
  readonly floor: (row: number) => number;
}

/** The window's frame, its storey's hood and where they are left out: behind a bay, or cut by what hangs there. */
const frames = (k: Work, size: FrameSize, hoods: (g: UpperGlass) => Hood | null, metal = false): void => {
  const { fr, colors } = k;
  if (k.lite) {
    // A phone's hoods are their faces alone, on the two fronts the story goes to.
    if (STORY[k.d.id]?.hoods) for (const g of fr.upper) {
      const b = frameBounds(g, size);
      const kind = hoods(g);
      if (kind && fr.taken.free(b.u0, b.u1, b.y1, b.y1 + hoodTop(kind), 0.24)) hoodFace(fr, kind, Math.max(b.u0 - 0.1, 0.02), Math.min(b.u1 + 0.1, fr.w.length - 0.02), b.y1 + 0.04, colors.stucco);
    }
    return;
  }
  const color = metal ? colors.light : colors.stucco;
  for (const g of fr.upper) {
    const b = frameBounds(g, size);
    if (!fr.taken.free(b.u0, b.u1, b.y0, b.y1, size.out) || b.u0 < 0 || b.u1 > fr.w.length) continue;
    windowFrame(fr, g, size, color);
    const kind = hoods(g);
    if (!kind) {
      // Its stone where no hood goes, on a frame of stucco.
      const saint = k.d.clear;
      if (!metal && g.row > 1 && !(saint && g.bay === saint.bay && g.row >= saint.rows[0] && g.row <= saint.rows[1])) keystone(fr, (g.u0 + g.u1) / 2, g.y1 + 0.01, b.y1, size.out, colors.stucco, k.d.family === "comb" ? 0.03 : undefined);
      continue;
    }
    const y = b.y1 + 0.04;
    const [u0, u1] = [b.u0 - 0.1, b.u1 + 0.1];
    const fit = [kind, "flat" as const].find((h) => u0 > 0.02 && u1 < fr.w.length - 0.02 && y + hoodTop(h) < fr.f.eave - fr.f.b.base - TUBE_CLEAR && fr.taken.free(u0, u1, y, y + hoodTop(h), 0.24));
    if (fit) hood(fr, fit, u0, u1, y, colors.stucco);
  }
};

/** Hangs a balcony over `bays` bays from `bay`, on storey `row`, where it fits; holds its stretch of the wall. */
const hang = (k: Work, bay: number, bays: number, row: number, look: BalconyLook): boolean => {
  const { fr, d } = k;
  if (bay < 0 || bay + bays > k.bays || row > k.rows) return false;
  const inset = bays > 1 ? 0.13 * k.bay : 0.12 * k.bay;
  const [u0, u1] = [Math.max(bay * k.bay + inset, 0.42), Math.min((bay + bays) * k.bay - inset, fr.w.length - 0.42)];
  // Over the ledge on the first storey, a hand under the sill on the others.
  const y = row === 1 ? Math.max(k.floor(1) + LEDGE.top + 0.14, k.floor(1) + 0.12 * k.storey) : k.floor(row) + 0.12 * k.storey;
  const b = balconyBounds(y);
  const low = row === 1 ? { ...b, y0: Math.max(b.y0, k.floor(1) + LEDGE.top - 0.35) } : b;
  if (!balconyFits(fr, u0, u1, y, look.out)) return false;
  balcony(fr, u0, u1, y, look, k.colors, d.layout * 977 + bay * 31 + row * 7 + fr.f.b.look, k.lite);
  fr.taken.hold({ what: "balcony", u0, u1, y0: low.y0, y1: k.floor(row) + 0.24 * k.storey - 0.16, from: 0, to: look.out });
  return true;
};

/** Hangs a balcony of `bays` bays on storey `row` as near the front's middle as one has room. */
const hangNear = (k: Work, bays: number, row: number, look: BalconyLook): boolean => {
  const at = middle(k.bays, bays);
  return Array.from({ length: k.bays - bays + 1 }, (_, c) => c)
    .sort((a, b) => Math.abs(a - at) - Math.abs(b - at) || a - b)
    .some((c) => hang(k, c, bays, row, look));
};

const middle = (bays: number, wide: number): number => Math.floor((bays - wide) / 2);

const HOODS: readonly (readonly [Hood, Hood])[] = [["triangle", "arch"], ["arch", "triangle"], ["triangle", "triangle"], ["arch", "arch"]];
/** The first storey's hoods, two by turns, by the layout's ornament. */
const firstFloor = (d: FacadeDesign) => (g: UpperGlass): Hood | null => (g.row === 1 ? (STORY[d.id]?.hoods ?? HOODS[d.layout % 4]!)[g.bay % 2]! : null);

/** The comb: fins under the eave, posts with spikes on the ledge, a balcony over the middle. */
const comb = (k: Work): void => {
  const { fr, d, colors } = k;
  const iron: BalconyLook = { out: 0.85, bars: 0.24 };
  const comp = d.layout % 3;
  const own = STORY[d.id]?.balcony;
  if (own) hangOrGuard(k, own.bay, own.row, { ...iron, bars: 0.2, band: true }, own.bays);
  else if (comp === 0) hang(k, middle(k.bays, 1), 1, 1, iron);
  else if (comp === 1) hang(k, middle(k.bays, 2), 2, 1, iron);
  else {
    hang(k, middle(k.bays, 2), 2, 2, iron);
    for (const bay of [0, k.bays - 1]) hang(k, bay, 1, 1, { ...iron, out: 0.7 });
  }
  frames(k, { side: 0.15, head: 0.17, out: 0.08, sill: 0.17 }, firstFloor(d));
  if (k.lite) return;
  // Where the clinic's channel goes up the wall's end, none.
  posts(fr, k.bay, colors, STORY[d.id]?.goat ? k.bay : 0);
  // The radiator under the cornice: between the windows' heads and the frieze.
  const eave = fr.f.eave - fr.f.b.base;
  const foot = Math.max(k.floor(k.rows) + 0.8 * k.storey + 0.2, eave - 1.25);
  // The clinic has the teeth and its consoles there alone: two rows of pegs were in each other's way.
  if (!own && eave - TUBE_CLEAR - foot > 0.12) ribs(fr, "fin", 0.45, fr.w.length - 0.45, foot, eave - TUBE_CLEAR, 0.13, 0.6, colors.metal);
  // And between the first storey's windows, a radiator on a pier with a line of its heat at the foot: none beside a balcony's bay, where it read as the end of its rail.
  const balconies = fr.taken.all.filter((h) => h.what === "balcony");
  if (own) return;
  for (let c = 1; c < k.bays; c++) {
    const [u0, u1] = [c * k.bay - 0.3, c * k.bay + 0.3];
    const [y0, y1] = [k.floor(1) + 0.3 * k.storey, k.floor(1) + 0.74 * k.storey];
    if (balconies.some((h) => h.u0 < (c + 1) * k.bay && h.u1 > (c - 1) * k.bay && h.y0 < y1 && h.y1 > y0 - 0.6)) continue;
    if (!fr.open(u0 - 0.05, u1 + 0.05, y0 - 0.1, y1 + 0.05, 0.16)) continue;
    fr.box("fin", u0, u1, y1 - 0.06, y1, 0.14, colors.light);
    ribs(fr, "fin", u0, u1, y0, y1 - 0.06, 0.16, 0.2, colors.light);
    fr.box("glow", u0 + 0.04, u1 - 0.04, y0 - 0.05, y0 - 0.01, 0.06, colors.glow, { faces: "tb" });
  }
};
/** The grand order: pilasters from the ledge to the eave between the bays, their feet on the ground floor. */
const order = (k: Work): void => {
  const { fr, d, colors } = k;
  frames(k, { side: 0.12, head: 0.15, out: 0.07, sill: 0.15 }, firstFloor(d));
  if (k.lite) return;
  const pipes = fr.taken.all.filter((h) => h.what === "pipe").map((h) => (h.u0 + h.u1) / 2);
  const [y0, y1] = [STORY[d.id]?.pilasters ?? fr.f.ground + LEDGE.top, fr.f.eave - fr.f.b.base - TUBE_CLEAR];
  const size = Math.min(0.27, 0.105 * k.bay);
  for (let c = 0; c <= k.bays; c++) {
    const [a, b] = c > 0 && c < k.bays ? [c * k.bay - size, c * k.bay + size] : cornerPilaster(c === 0 ? "a" : "b", fr.w.length, size, pipes);
    // From over whatever sign or neon hangs in its way.
    const foot = fr.taken.hits(a, b, y0, y1, 0.21).reduce((y, h) => (h.y1 < (y0 + y1) / 2 ? Math.max(y, h.y1 + 0.06) : y), y0);
    if (fr.open(a - 0.04, b + 0.04, foot, y1, 0.21)) pilaster(fr, a, b, foot, y1, colors.stucco);
    // Its pedestal on the street, as wide as the panes leave it.
    const foundation = fr.f.b.foot - fr.f.b.base - 0.2;
    for (const half of [size, size * 0.6, size * 0.4]) {
      const [p, q] = c === 0 ? [a, a + 2 * half] : c === k.bays ? [b - 2 * half, b] : [c * k.bay - half, c * k.bay + half];
      if (!fr.open(p, q, 0, fr.f.ground - 0.12, 0.12)) continue;
      fr.box("pedestal", p, q, foundation, fr.f.ground - 0.04, 0.1, colors.stucco, { faces: "lr" });
      fr.box("pedestal", p - 0.02, q + 0.02, foundation, 0.62, 0.12, colors.stucco, { faces: "lrt" });
      fr.taken.hold({ what: "pedestal", u0: p - 0.02, u1: q + 0.02, y0: foundation, y1: fr.f.ground - 0.04, from: 0, to: 0.12 });
      break;
    }
  }
};

const VINES: Readonly<Record<string, readonly string[]>> = { green: ["#2f6b3a", "#3f8a45", "#245433", "#5a9a4a"], herbs: ["#8d7a35", "#a8673a", "#66773a", "#7a4b34"] };
const CLOTHS: readonly string[] = ["#8e2f3c", "#2f5d62", "#5a3f7a", "#7a5a2a"];

/** Hangs a lace's balcony on a bay, as deep as it has room for; where a cable leaves none, a guard over the window's foot, so the rhythm goes on. */
const hangOrGuard = (k: Work, bay: number, row: number, look: BalconyLook, bays = 1): void => {
  if ([look.out, SHALLOW].some((out) => hang(k, bay, bays, row, { ...look, out }))) return;
  const { fr } = k;
  const [first, last] = [bay, bay + bays - 1].map((c) => fr.upper.find((x) => x.bay === c && x.row === row));
  if (!first || !last) return;
  // The clinic's a hand's breadth higher: under it a pier has a whole field, its tracks and their panel.
  const g = { u0: first.u0, u1: last.u1, y0: first.y0 + (look.band ? 0.04 : 0) };
  const b = guardBounds(g);
  if (b.u0 < 0.1 || b.u1 > fr.w.length - 0.1 || !fr.taken.free(b.u0, b.u1, b.y0, b.y1, GUARD.out)) return;
  guard(fr, g, look, k.colors, k.d.layout * 977 + bay * 31 + row * 7 + fr.f.b.look, k.lite);
  // Its bars alone are held, off the wall: the window behind them keeps its frame.
  fr.taken.hold({ what: "guard", ...b, from: GUARD.from, to: GUARD.out });
};
/** The depth of a lace's second try for a balcony (m): people stand in it sideways, but a cable's end a little farther out goes past. */
const SHALLOW = 0.45;

/** The lace: iron balconies in a rhythm of their own, overgrown, with a light behind the leaves. */
const lace = (k: Work): void => {
  const { d } = k;
  const iron: BalconyLook = { out: 0.8, bars: 0.24, leaves: VINES[d.herbs ? "herbs" : "green"]!, lamp: true };
  const comp = d.layout % 3;
  const every = (row: number, from: number, step: number, out: number) => {
    for (let c = from; c < k.bays; c += step) hangOrGuard(k, c, row, { ...iron, out });
  };
  if (comp === 0) {
    // The longest gallery that has room on the second storey, as near the middle as it goes.
    for (let long = Math.min(5, k.bays - 1); long > 1 && !hangNear(k, long, 2, iron); long--);
    every(1, 0, 2, 0.7);
  } else if (comp === 1) {
    // One long gallery over the shops, or a balcony to each window where something hangs in its way.
    if (!hang(k, 0, k.bays, 1, iron)) every(1, 0, 1, 0.8);
  } else for (let row = 1; row <= k.rows; row++) every(row, (row + 1) % 2, 2, row === 1 ? 0.85 : 0.7);
  frames(k, { side: 0.11, head: 0.24, out: 0.07, sill: 0.14 }, (g) => (g.row === 1 ? null : g.bay % 2 ? "flat" : null));
};

/** Where a capsule goes: the bays by turns off the axis, on the storeys its layout asks for, else the next that has room. */
const capsuleSpot = (k: Work): CapsuleSpot | null => {
  const { d, fr } = k;
  const comp = d.layout % 3;
  const asks: readonly (readonly [number, number, number])[] = comp === 0 ? [[2, 1, 1], [2, 2, 1], [1, 1, 2]] : comp === 1 ? [[1, 1, 2], [1, 1, 1], [1, 2, 1]] : [[1, 2, 1], [1, 2, 2], [1, 1, 1]];
  for (const [bays, row, rows] of asks) {
    if (row + rows - 1 > k.rows) continue;
    const order = Array.from({ length: k.bays - bays + 1 }, (_, c) => c).sort((a, b) => Math.abs(b + bays / 2 - k.bays / 2) - Math.abs(a + bays / 2 - k.bays / 2) || (d.layout % 2 ? b - a : a - b));
    for (const bay of order) {
      const inset = 0.13 * k.bay;
      const y0 = k.floor(row) + (row === 1 ? LEDGE.top + 0.24 : 0.1 * k.storey);
      const spot: CapsuleSpot = { u0: Math.max(bay * k.bay + inset, 0.45), u1: Math.min((bay + bays) * k.bay - inset, fr.w.length - 0.45), y0, y1: k.floor(row + rows) - 0.06 * k.storey, rows, floor: fr.f.ground + LEDGE.top + 0.01 };
      if (capsuleFits(fr, spot)) return spot;
    }
  }
  return null;
};

/** The capsule: a metal bay off the axis, conduits up to it; the rest of the wall plain. */
const capsuleFront = (k: Work): void => {
  const { fr, colors } = k;
  const spot = capsuleSpot(k);
  if (spot) {
    capsule(fr, spot, colors, k.lite);
    fr.taken.hold({ what: "capsule", ...capsuleBounds(spot), from: 0, to: CAPSULE.rim });
  }
  frames(k, { side: 0.09, head: 0.12, out: 0.07, sill: 0.15 }, (g) => (g.row === 1 ? "flat" : null), true);
  if (k.lite) return;
  if (spot) {
    const top = capsuleBounds(spot).y0;
    for (const [n, u] of [spot.u0 + 0.35, spot.u0 + 0.5, spot.u1 - 0.3].entries()) {
      const y0 = fr.f.ground + LEDGE.top + 0.02;
      if (top - y0 > 0.3 && fr.open(u - 0.04, u + 0.04, y0, top - 0.02, 0.1)) conduit(fr, u, y0, top + (n ? 0 : 0.02), colors);
    }
  }
  const piers = Array.from({ length: k.bays - 1 }, (_, c) => (c + 1) * k.bay);
  // A box of cables on the street, where the panes leave it a pier.
  for (const u of [0.5, ...piers, fr.w.length - 0.5]) {
    if (!fr.open(u - 0.17, u + 0.17, 0.9, 1.75, 0.12)) continue;
    junction(fr, u - 0.15, u + 0.15, 0.95, 1.65, colors);
    if (fr.open(u - 0.05, u + 0.05, 1.65, fr.f.ground - 0.05, 0.1)) conduit(fr, u, 1.65, fr.f.ground - 0.04, colors);
  }
};

/** The wave: round arches over the shop windows (`openings.ts`), a plain hood over each window of the first storey, a balcony by each end; its crest comes with the roof (P3a-2). */
const waveFront = (k: Work): void => {
  const own = STORY[k.d.id]?.hoods;
  const iron: BalconyLook = { out: 0.8, bars: 0.24 };
  for (const bay of [0, k.bays - 1]) hang(k, bay, 1, 1, iron);
  if (k.bays > 5) hang(k, middle(k.bays, 2), 2, 2, { ...iron, out: 0.7 });
  frames(k, { side: 0.15, head: 0.16, out: 0.08, sill: 0.17 }, (g) => (g.row === 1 ? (own && g.bay > 0 && g.bay < k.bays - 1 ? own[g.bay % 2]! : "flat") : null));
};

const CORNICES: Readonly<Record<FacadeDesign["family"], CorniceLook>> = {
  comb: { out: 0.6, under: "fins", step: 0.62 },
  order: { out: 0.75, under: "teeth", step: 0.42 },
  lace: { out: 0.55, under: "consoles", step: 1.1 },
  capsule: { out: 0.5, under: null, step: 1 },
  wave: { out: 0.62, under: "consoles", step: 0.75 },
};

const BUILD: Readonly<Record<FacadeDesign["family"], (k: Work) => void>> = { comb, order, lace, capsule: capsuleFront, wave: waveFront };

/** A line of light on the wall under the cornice, where the building has no neon tube of its own. */
const eaveLine = (fr: Front, colors: FrontColors): void => {
  if (fr.f.style.neonTrim) return;
  const y = fr.f.eave - fr.f.b.base - 0.3 - 0.02;
  for (const [a, b] of fr.taken.stretches(0.1, fr.w.length - 0.1, y - 0.08, y, 0.6, 1)) fr.box("glow", a, b, y - 0.07, y - 0.02, 0.26, colors.glow, { from: 0.24, faces: "b" });
};

/** The body of the clinic's sign, from the wall under the ledge to its plate: a plate so far out hung in the air. */
const lightbox = (fr: Front, colors: FrontColors, lite: boolean): void => {
  for (const h of fr.taken.all) if (h.what === "neon") {
    fr.box("backing", h.u0 + 0.05, h.u1 - 0.05, h.y0 + 0.05, fr.f.ground - 0.04, h.from - 0.005, colors.dark, { faces: lite ? "b" : "lrb" });
    fr.taken.hold({ what: "sign-box", u0: h.u0, u1: h.u1, y0: h.y0, y1: fr.f.ground - 0.04, from: 0, to: h.from });
    return;
  }
};

const planFront = (sink: MeshSink, f: FacadeFrame, w: Wall, d: FacadeDesign, index: number, lite: boolean, taken: Taken): Block[] => {
  const g = wallGrid(f, w);
  if (!g) return [];
  const doors = d.doors.filter((x) => x.front === index);
  const colors = frontColors(f, d);
  const fr = new Front(sink, f, w, taken);
  const k: Work = { fr, d, colors, bay: g.bay, bays: g.bays, rows: g.rows, storey: g.storey, lite, floor: (row) => g.ground + (row - 1) * g.storey };
  const story = index === 0 ? STORY[d.id] : undefined;
  // The balconies and the bay first, then the windows' frames round them: the big pieces choose their place.
  // The cartouche over the door before them all: they and the ledge keep off it.
  const openings = openingsOn(fr, doors);
  for (const o of openings) {
    if (story?.goat) portico(fr, o, colors, lite);
    else crestOver(fr, { u0: o.u0, u1: o.u1, over: doorOver(d.family, o.top), cut: o.cut }, colors, lite);
  }
  if (story?.goat) lightbox(fr, colors, lite);
  BUILD[d.family](k);
  // The arches over a wave's shop windows go on under a neon that breaks the ledge: no console through them.
  ledge(fr, colors, lite, d.family !== "wave");
  cornice(fr, story?.goat ? { ...CORNICES.comb, under: "consoles", step: 0.7 } : CORNICES[d.family], colors, lite);
  if (d.family === "order" && !lite) eaveLine(fr, colors);
  const cloth: Rgba = hexColor(CLOTHS[d.layout % CLOTHS.length]!);
  if (!lite) groundFloor(fr, d, g.bay, colors, cloth, doors);
  if (story?.flue) flue(fr, story.flue, colors, lite);
  if (story?.open) openPane(fr, story.open.u);
  if (story?.lamps) lampPanes(fr, story.lamps);
  doorGlass(fr, doors, lite);
  if (d.mural) mural(fr, colors, lite);
  belts(fr, d);
  if (!lite) inserts(fr, g, d, colors);
  (lite ? crownOutline : crown)(fr, f, d, colors, g.bay);
  return fr.blocks;
};

/** What was built on each wall of a building. */
export type Built = ReadonlyMap<Wall, readonly Block[]>;

/** Builds a tenement's front of 2077, and its cornice round the open sides; null off the table. */
export const planFacade2077 = (sink: MeshSink, f: FacadeFrame, lite: boolean, over: Overhead): Built | null => {
  const d = designOf(f);
  if (!d) return null;
  const built = new Map<Wall, readonly Block[]>();
  const held = Taken.of(f, d, over);
  let index = 0;
  for (const w of f.walls) {
    if (isFront(f, w)) {
      built.set(w, planFront(sink, f, w, d, index, lite, held(w, index)));
      index++;
      continue;
    }
    if (w.blind || hiddenWall(f, w)) continue;
    const side = new Front(sink, f, w, held(w, NO_FRONT));
    cornice(side, { ...CORNICES[d.family], under: null }, frontColors(f, d), lite);
    built.set(w, side.blocks);
  }
  return built;
};

/**
 * The fronts of a cell's buildings, planned once, when the cell is framed. Its near mesh is built in the frame the cell
 * comes near, and again when the props load: it starts as a copy of `sink` and plans the rest round what is `built`.
 */
export interface Fronts2077 {
  readonly sink: MeshSink;
  readonly built: ReadonlyMap<FacadeFrame, Built>;
}

export const planFronts2077 = (frames: readonly FacadeFrame[], lite: boolean, over: Overhead): Fronts2077 => {
  const sink = new MeshSink();
  return { sink, built: new Map(frames.flatMap((f) => {
    const from = sink.vertexCount;
    const built = planFacade2077(sink, f, lite, over);
    wornWalls(sink, from, f);
    return built ? [[f, built] as const] : [];
  })) };
};

/** The room a prop on the wall takes beside its foot's middle, over its foot and out (m): the largest of its kind (ADR-0058). */
const PROP_ROOM: Partial<Readonly<Record<PropSlot["kind"], { readonly half: number; readonly high: number; readonly out: number }>>> = {
  "ac-wall": { half: 0.45, high: 0.56, out: 0.5 },
  dish: { half: 0.4, high: 0.8, out: 0.7 },
  awning: { half: 1.8, high: 0.4, out: 1 },
  "awning-flat": { half: 1.8, high: 0.28, out: 1.3 },
};

/** Does a prop's slot run into what was built on its wall? */
export const slotBlocked = (f: FacadeFrame, built: Built, slot: PropSlot): boolean => {
  const room = PROP_ROOM[slot.kind];
  if (!room) return false;
  for (const [w, blocks] of built) {
    if (Math.abs(w.nx - slot.out.x) > 1e-6 || Math.abs(w.nz - slot.out.z) > 1e-6) continue;
    const [px, pz] = [slot.at.x - w.a.x, slot.at.z - w.a.z];
    if (Math.abs(px * w.nx + pz * w.nz) > 0.05) continue;
    const u = (px * (w.b.x - w.a.x) + pz * (w.b.z - w.a.z)) / w.length;
    const half = slot.width ? slot.width / 2 : room.half;
    const y = slot.at.y - f.b.base;
    if (blocks.some((b) => b.u0 < u + half && b.u1 > u - half && b.y0 < y + room.high && b.y1 > y && b.from < room.out)) return true;
  }
  return false;
};

/**
 * The placer of a wall's clutter behind the front: a slot that runs into it is said to be placed, so nothing is drawn
 * there and every other draw of the clutter's stream stays as it was.
 */
export const behind = (f: FacadeFrame, built: Built, place: PropPlacer | undefined): PropPlacer => (slot) => slotBlocked(f, built, slot) || (place?.(slot) ?? false);
