import type { FacadeFrame, Wall } from "../facade-frame";
import { bladeHousing, housingBottom } from "../blade-housings";
import { SIGN_RADIUS, bracketSpots } from "../bracket-plan";
import { type CanyonGround, type Span, type SpanCable, cablePoint, spanBillboard, spanCables, spanFootbridge } from "../canyon-plan";
import { bannerSpots } from "../canyon-signs";
import { groundGlass, shopBoardsOn } from "../door-slots";
import { doorwaysOn } from "../facade-plan";
import type { P2 } from "../polygon";
import { shopBlades } from "../sign-plan";
import { drainpipes } from "../wall-clutter";
import { venueBoards } from "../venue-plan";
import { CLINIC_SIGN } from "../../clinic-sign";
import type { FacadeDesign, FrontDoor } from "./family";
import { wallGrid } from "./window-grid";

/**
 * What already holds a wall of a front of 2077 (ADR-0143, P3a) before anything is built onto it: the game's doors and
 * neons, the shops' boards and blades, the banners, the plaque, the drainpipes, the cables' ends, the billboards' and footbridges'. A stretch of the
 * wall in its own metres; the first to ask has it, so the order of the asking is the order of the rights.
 */

/** A stretch of a wall: metres along it, metres over the ground floor, and what depth out from it is taken (from `from` to `to`). */
export interface Held {
  readonly what: string;
  readonly u0: number;
  readonly u1: number;
  readonly y0: number;
  readonly y1: number;
  readonly from: number;
  readonly to: number;
}

/** Clearance kept round what is there before (m). */
export const CLEAR = 0.05;
/** How near the wall a cable's stretch counts as at it (m): the farthest anything built here reaches, and a little. */
const CABLE_REACH = 1.1;
/** Flat on the wall up to this deep (m), a piece may lie under a cable's end: the hook goes through it. */
export const UNDER_CABLES = 0.3;
const THREADS: ReadonlySet<string> = new Set(["cable", "billboard"]);
/** Room round a cable's thread (m). Its lanterns hang a metre and a half and more off the walls, past all that is built on them. */
const CABLE_ROOM = 0.12;
/** How far out a sign flat on a wall is read as hanging on it, and what a neon's plate takes before and behind its plane (m). */
const PLATE = { reach: 0.9, thick: 0.06 } as const;

/** A drainpipe down the wall (`streetWall` in `wall-clutter.ts`): its radius and how far out it stands (m). */
const PIPE = { radius: 0.06, out: 0.12 } as const;

/** The hologram of a clear stretch hangs from here out (m): over the frames, under it. */
const CLEAR_FROM = 0.2;

type Thread = Pick<SpanCable, "a" | "b" | "sag"> & { readonly what: string };

/** What hangs over a cell's streets from wall to wall: the cables with the billboards' hangers, and the footbridges. */
export interface Overhead {
  readonly threads: readonly Thread[];
  readonly bridges: readonly { readonly y: number; readonly ring: readonly P2[] }[];
}

/** The cell's `Overhead` from its spans, as `planNearCanyon` draws them. */
export const overheadOf = (spans: readonly Span[], ground: CanyonGround): Overhead => ({
  threads: spans.flatMap((s): Thread[] => {
    const board = spanBillboard(s);
    const top = board ? board.c.y + board.h / 2 : 0;
    const hangers = board ? [s.a, s.b].map((e) => ({ what: "billboard", a: { x: e.x, y: top + 2.5, z: e.z }, b: { x: board.c.x, y: top, z: board.c.z }, sag: 0.05 })) : [];
    return [...spanCables(s, false, ground).map((c) => ({ what: "cable", a: c.a, b: c.b, sag: c.sag })), ...hangers];
  }),
  bridges: spans.flatMap((s) => spanFootbridge(s) ?? []),
});

interface Axis {
  readonly u: (x: number, z: number) => number;
  readonly out: (x: number, z: number) => number;
}

const axisOf = (w: Wall): Axis => {
  const dx = (w.b.x - w.a.x) / w.length;
  const dz = (w.b.z - w.a.z) / w.length;
  return { u: (x, z) => (x - w.a.x) * dx + (z - w.a.z) * dz, out: (x, z) => (x - w.a.x) * w.nx + (z - w.a.z) * w.nz };
};

/** Which front of its building the furniture of the table names (`FacadeDesign.doors`, `fixtures`); a side wall is none. */
export const NO_FRONT = -1;

/** The game's doorways (with their surround), the furniture's doors and the dark gate the shader may paint in the second bay. */
const doorsHeld = (f: FacadeFrame, w: Wall, doors: readonly FrontDoor[]): Held[] => [
  ...doorwaysOn(w, f.b.doorways ?? []).map((d) => ({ what: "doorway", u0: d.u0 - 0.14, u1: d.u1 + 0.14, y0: d.bottom - f.b.base - 1, y1: d.top - f.b.base + 0.14, from: 0, to: 2 })),
  ...doors.map((d) => ({ what: "door", u0: d.u - d.width / 2, u1: d.u + d.width / 2, y0: d.foot - 1, y1: d.foot + d.height, from: 0, to: 2 })),
  ...groundGlass(f, w).flatMap((g) => (g.gate ? [{ what: "gate", u0: g.u0, u1: g.u1, y0: -2, y1: g.y1, from: 0, to: 2 }] : [])),
];

/** The game's neons (`plates`): their stretch of the wall, at the depth they hang at. */
export const platesHeld = (f: FacadeFrame, w: Wall): Held[] => {
  const ax = axisOf(w);
  return (f.b.plates ?? []).flatMap((p) => {
    const [ua, ub] = [ax.u(p.a.x, p.a.z), ax.u(p.b.x, p.b.z)];
    const [oa, ob] = [ax.out(p.a.x, p.a.z), ax.out(p.b.x, p.b.z)];
    if (Math.max(ua, ub) < 0 || Math.min(ua, ub) > w.length || Math.min(oa, ob) > PLATE.reach || Math.max(oa, ob) < -PLATE.thick) return [];
    return [{ what: "neon", u0: Math.min(ua, ub), u1: Math.max(ua, ub), y0: p.bottom - f.b.base, y1: p.top - f.b.base, from: Math.min(oa, ob) - PLATE.thick, to: Math.max(oa, ob) + PLATE.thick }];
  });
};

/** The clinic's sign hangs by its portal, before the ledge (`clinic-sign.ts`). */
const hungOut = (d: FacadeDesign | null, plates: Held[]): Held[] =>
  d?.id === "w67499277" ? plates.map((h) => ({ ...h, u0: h.u0 + CLINIC_SIGN.along, u1: h.u1 + CLINIC_SIGN.along, from: h.from + CLINIC_SIGN.out, to: h.to + CLINIC_SIGN.out })) : plates;

/** The boards, the blades with their housings, the Old Town's bracket signs and the building's lit plaque. */
const signsHeld = (f: FacadeFrame): ((w: Wall) => Held[]) => {
  const base = f.b.base;
  const on = new Map<Wall, Held[]>(f.walls.map((w) => [w, []]));
  for (const b of venueBoards(f)) on.get(b.wall)?.push({ what: "board", u0: b.u - b.width / 2, u1: b.u + b.width / 2, y0: b.y - b.height / 2 - base, y1: b.y + b.height / 2 - base, from: 0, to: 0.15 });
  for (const b of shopBlades(f)) {
    const h = bladeHousing(b.seed);
    on.get(b.wall)?.push({ what: "blade", u0: b.u - 0.12, u1: b.u + 0.12, y0: housingBottom(h, b.y) - base, y1: housingBottom(h, b.y) - base + h.size.y, from: 0, to: h.size.z });
  }
  for (const b of bannerSpots(f)) on.get(b.wall)?.push({ what: "banner", u0: b.u - 0.05, u1: b.u + 0.05, y0: b.y - b.h / 2 - base, y1: b.y + b.h / 2 - base, from: 1 - b.h / 8, to: 1 + b.h / 8 });
  for (const b of bracketSpots(f)) on.get(b.wall)?.push({ what: "bracket", u0: b.u - 0.1, u1: b.u + 0.1, y0: b.y - 2 * SIGN_RADIUS - 0.2 - base, y1: b.y + 0.2 - base, from: 0, to: 1.4 });
  const longest = f.walls.reduce<Wall | null>((best, x) => (!x.blind && x.length >= 4 && x.length > (best?.length ?? 0) ? x : best), null);
  if (f.b.name && longest) {
    const width = Math.min(longest.length * 0.8, 0.55 * f.b.name.length + 1.2);
    on.get(longest)?.push({ what: "plaque", u0: (longest.length - width) / 2, u1: (longest.length + width) / 2, y0: f.eave - 0.9 - width / 8 - base, y1: f.eave - 0.9 - base, from: 0, to: 0.15 });
  }
  return (w) => [
    ...(on.get(w) ?? []),
    ...shopBoardsOn(f, w).map((b) => ({ what: "board", u0: b.u0, u1: b.u1, y0: b.bottom, y1: 2 * (f.ground - 0.45) - b.bottom, from: 0, to: 0.12 })),
  ];
};

/**
 * The bay a design keeps clear (`FacadeDesign.clear`), from past the windows' frames out: no balcony, bay or hood there. From
 * over the hood of the storey under it to its last windows' heads, so the cornice runs on over it.
 */
const clearHeld = (f: FacadeFrame, w: Wall, d: FacadeDesign | null, front: number): Held[] => {
  const g = d?.clear && front === 0 ? wallGrid(f, w) : null;
  if (!g || !d?.clear) return [];
  const { bay, rows } = d.clear;
  return [{ what: "clear", u0: bay * g.bay, u1: (bay + 1) * g.bay, y0: g.ground + (rows[0] - 0.9) * g.storey, y1: g.ground + (rows[1] - 0.2) * g.storey, from: CLEAR_FROM, to: 2 }];
};

/** The stretches of the cables near the wall, from either of their ends, and the footbridges' ends. */
const overheadHeld = (f: FacadeFrame, w: Wall, over: Overhead): Held[] => {
  const ax = axisOf(w);
  const base = f.b.base;
  const near = (p: P2) => ax.out(p.x, p.z) > -0.3 && ax.out(p.x, p.z) < CABLE_REACH && ax.u(p.x, p.z) > -0.2 && ax.u(p.x, p.z) < w.length + 0.2;
  const out: Held[] = [];
  for (const c of over.threads) {
    if (!near(c.a) && !near(c.b)) continue;
    const n = Math.max(24, Math.ceil(Math.hypot(c.b.x - c.a.x, c.b.z - c.a.z) / 0.15));
    for (let i = 0; i <= n; i++) {
      const p = cablePoint(c, i / n);
      if (!near(p)) continue;
      const [u, o] = [ax.u(p.x, p.z), ax.out(p.x, p.z)];
      out.push({ what: c.what, u0: u - CABLE_ROOM, u1: u + CABLE_ROOM, y0: p.y - base - CABLE_ROOM, y1: p.y - base + CABLE_ROOM, from: o - 0.1, to: o + 0.1 });
    }
  }
  for (const b of over.bridges) {
    const ends = b.ring.filter(near).map((p) => ax.u(p.x, p.z));
    if (ends.length > 0) out.push({ what: "footbridge", u0: Math.min(...ends) - 0.2, u1: Math.max(...ends) + 0.2, y0: b.y - base - 0.6, y1: b.y - base + 3.4, from: 0, to: 2 });
  }
  return out;
};

const meets = (h: Held, u0: number, u1: number, y0: number, y1: number, from: number, to: number): boolean => h.u0 < u1 && h.u1 > u0 && h.y0 < y1 && h.y1 > y0 && h.from < to && h.to > from;

/** What is held on one wall, and what is built there after. */
export class Taken {
  constructor(private readonly held: Held[]) {}

  /** All that is held, for the checks. */
  get all(): readonly Held[] {
    return this.held;
  }

  /** Everything held on a building's walls before anything was built, wall by wall: its signs are read once for all of them. */
  static of(f: FacadeFrame, d: FacadeDesign | null, over: Overhead): (w: Wall, front: number) => Taken {
    const signs = signsHeld(f);
    const pipes = drainpipes(f);
    const down = (w: Wall): Held[] => pipes.flatMap((p) => (p.wall === w ? [{ what: "pipe", u0: p.u - PIPE.radius, u1: p.u + PIPE.radius, y0: f.b.foot - f.b.base, y1: f.eave - f.b.base, from: PIPE.out - PIPE.radius, to: PIPE.out + PIPE.radius }] : []));
    return (w, front) => {
      const doors = d?.doors.filter((x) => x.front === front) ?? [];
      const fixtures = (d?.fixtures ?? []).flatMap(({ front: on, ...at }): Held[] => (on === front ? [{ what: "fixture", ...at, from: 0, to: 0.2 }] : []));
      return new Taken([...fixtures, ...doorsHeld(f, w, doors), ...hungOut(d, platesHeld(f, w)), ...signs(w), ...down(w), ...clearHeld(f, w, d, front), ...overheadHeld(f, w, over)]);
    };
  }

  /** One wall's. */
  static on(f: FacadeFrame, w: Wall, d: FacadeDesign | null, front: number, over: Overhead): Taken {
    return Taken.of(f, d, over)(w, front);
  }

  /** What is held there of `u0..u1` by `y0..y1`, as deep as `out` from the wall (and `CLEAR` round it). */
  hits(u0: number, u1: number, y0: number, y1: number, out: number, from = 0): Held[] {
    return this.held.filter((h) => !(out <= UNDER_CABLES && THREADS.has(h.what)) && meets(h, u0 - CLEAR, u1 + CLEAR, y0 - CLEAR, y1 + CLEAR, from, out + CLEAR));
  }

  free(u0: number, u1: number, y0: number, y1: number, out: number, from = 0): boolean {
    return this.hits(u0, u1, y0, y1, out, from).length === 0;
  }

  /** The stretches of `u0..u1` free from `y0` to `y1` as deep as `out`, those as long as `least`. */
  stretches(u0: number, u1: number, y0: number, y1: number, out: number, least: number): [number, number][] {
    const cuts = this.hits(u0, u1, y0, y1, out).sort((a, b) => a.u0 - b.u0);
    const found: [number, number][] = [];
    let u = u0;
    for (const h of cuts) {
      if (h.u0 - CLEAR > u) found.push([u, h.u0 - CLEAR]);
      u = Math.max(u, h.u1 + CLEAR);
    }
    if (u < u1) found.push([u, u1]);
    return found.filter(([a, b]) => b - a >= least);
  }

  hold(h: Held): void {
    this.held.push(h);
  }
}
