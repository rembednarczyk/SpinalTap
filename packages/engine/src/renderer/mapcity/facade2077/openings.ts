import { type Rgba, hexColor } from "../../mesh-sink";
import { doorwaysOn } from "../facade-plan";
import { type FacadeDesign, type Family, type FrontColors, type FrontDoor, scaled } from "./family";
import { type Front, shaded } from "./front";
import { BELTED } from "./inserts";
import { FRAME_GAP, HOOD, REACH, hood, hoodTop, ribs } from "./parts";
import { bracket } from "./ornament";
import { CLEAR } from "./taken";

/** The ground floor of a front of 2077 (ADR-0143, P3a), what a player passes at arm's length: portals round the doors, frames round the shop windows, what fills the strip over them. */

/** The widest jamb of a shop window's frame and of a portal (m); narrower where the panes stand closer. */
const JAMB = { shop: 0.17, portal: 0.22, least: 0.05 } as const;
/**
 * The portal of a doorway of the game: its jambs lie over the edges of the panes the doorway cuts, a head at least this
 * high goes over it where a neon leaves the room, and a plate this deep, behind the neons, fills what the cut left of
 * the pane over the door.
 */
export const DOORWAY = { jamb: 0.14, head: 0.12, plate: 0.03 } as const;
/** The strip between the shop windows' tops and the cornice over them, where the shops' boards hang. */
const FASCIA = { foot: 0.68, top: 0.07 } as const;

/** Where the jambs start: under the paving on the wall's foot. */
const footOf = (fr: Front): number => fr.f.b.foot - fr.f.b.base - 0.2;

/** The widest a jamb at `u`, going `side` (−1 left, 1 right), may be before it meets a pane or what is held there. */
const jambRoom = (fr: Front, u: number, side: -1 | 1, y0: number, y1: number, most: number): number => {
  for (let wide = most; wide >= JAMB.least; wide -= 0.01) {
    const [a, b] = side < 0 ? [u - wide, u] : [u, u + wide];
    if (a >= 0.02 && b <= fr.w.length - 0.02 && fr.offGlass(a, b, Math.max(y0, 0), y1) && fr.taken.hits(a, b, Math.max(y0, 0.2), y1, REACH.low).every((h) => (side < 0 ? h.u0 >= u - 1e-6 : h.u1 <= u + 1e-6))) return wide;
  }
  return 0;
};

/** The highest a jamb over `u0..u1` may reach by `top` under what hangs there (a neon over the door). */
const under = (fr: Front, u0: number, u1: number, top: number): number => Math.min(top, ...fr.taken.hits(u0, u1, 0.2, top, REACH.low).flatMap((h) => (h.y0 > 1 ? [h.y0 - 0.06] : [])));

/** An opening in the wall the portal goes round; `cut` through the panes, as the game's doorways are. */
export interface Opening {
  readonly u0: number;
  readonly u1: number;
  readonly foot: number;
  readonly top: number;
  readonly cut: boolean;
}

/** Keeps what was drawn, for what the ground floor gets after it. */
const hold = (fr: Front, what: string, u0: number, u1: number, y0: number, y1: number, to: number): void => fr.taken.hold({ what, u0, u1, y0, y1, from: 0, to });

/** A door's portal: jambs outside the door's own frame and a head over it, each where it has room. */
const portal = (fr: Front, d: Opening, color: Rgba, plate: Rgba): void => {
  const sides = [-1, 1] as const;
  const room = (s: -1 | 1): number => {
    if (!d.cut) return jambRoom(fr, s < 0 ? d.u0 : d.u1, s, d.foot, Math.min(d.top, 2), JAMB.portal);
    return s < 0 ? Math.min(DOORWAY.jamb, d.u0) : Math.min(DOORWAY.jamb, fr.w.length - d.u1);
  };
  const wide = sides.map(room);
  const [a, b] = [d.u0 - wide[0]!, d.u1 + wide[1]!];
  const jambs = sides.flatMap((s, i) => (wide[i]! > 0 ? [s < 0 ? ([a, d.u0] as const) : ([d.u1, b] as const)] : []));
  for (const [p, q] of jambs) fr.box("portal", p, q, footOf(fr), under(fr, p, q, d.top), REACH.low, color, { faces: "lrt" });
  const y = d.top + FRAME_GAP;
  const over = fr.taken.hits(a, b, y, y + 0.16, REACH.low).filter((h) => h.y1 > d.top + 1e-6 && h.what !== "doorway" && h.what !== "door");
  const head = Math.min(y + 0.16, ...over.map((h) => h.y0 - CLEAR));
  const top = head - y >= DOORWAY.head ? head : y;
  if (top > y) fr.box("portal", a, b, y, top, REACH.low, color, { faces: "lrtb" });
  // The strips the shader paints over the door, of the panes the doorway cut.
  const panes = d.cut ? fr.ground.filter((g) => g.u0 < b && g.u1 > a).map((g) => g.y1 + FRAME_GAP) : [];
  if (Math.max(0, ...panes) > top) fr.box("transom", a, b, top, Math.max(...panes), DOORWAY.plate, plate, { faces: "" });
  if (wide.some((w) => w > 0)) hold(fr, "portal", a, b, footOf(fr), Math.max(top, ...panes), REACH.low);
};

/** A canopy over a door high enough to pass under: a slab on two brackets, a line of light at its edge. */
const canopy = (fr: Front, d: { u0: number; u1: number; top: number }, colors: FrontColors): void => {
  const y = Math.max(d.top + 0.28, REACH.under + 0.14);
  const [a, b] = [d.u0 - 0.15, d.u1 + 0.15];
  if (y + 0.2 > fr.f.ground - 0.05 || a < 0 || b > fr.w.length || !fr.taken.free(a, b, y - 0.08, y + 0.12, 0.7)) return;
  fr.box("canopy", a, b, y, y + 0.1, 0.7, colors.metal);
  for (const u of [a + 0.08, b - 0.08]) fr.box("canopy", u - 0.03, u + 0.03, y - 0.1, y, 0.5, colors.dark, { faces: "lrb" });
  fr.box("glow", a + 0.1, b - 0.1, y + 0.03, y + 0.06, 0.705, colors.glow, { from: 0.7, faces: "" });
  hold(fr, "canopy", a, b, y - 0.1, y + 0.1, 0.7);
};

/** The frames round the shop windows, or round the windows and the gate of a ground floor without shops: jambs where the panes, doors and boards leave room, a head over them, a sill under a window. */
const groundFrames = (fr: Front, color: Rgba): void => {
  for (const g of fr.ground) {
    const window = !fr.f.style.shopfront && !g.gate;
    const mid = (g.u0 + g.u1) / 2;
    // A door that took the window's place has its own frame.
    if (window && fr.taken.hits(mid, mid, 0.5, 1.5, REACH.low).length > 0) continue;
    const [v0, v1] = [g.u0 - FRAME_GAP, g.u1 + FRAME_GAP];
    const y0 = window ? g.y0 : footOf(fr);
    const left = v0 > 0.05 ? jambRoom(fr, v0, -1, 0.5, Math.min(g.y1, 2.2), JAMB.shop) : 0;
    const right = g.cut ? 0 : jambRoom(fr, v1, 1, 0.5, Math.min(g.y1, 2.2), JAMB.shop);
    if (left > 0) fr.box("shop-frame", v0 - left, v0, y0, under(fr, v0 - left, v0, g.y1), REACH.low, color, { faces: "lr" });
    if (right > 0) fr.box("shop-frame", v1, v1 + right, y0, under(fr, v1, v1 + right, g.y1), REACH.low, color, { faces: "lr" });
    const [a, b] = [v0 - left, Math.min(v1 + right, fr.w.length)];
    const y = g.y1 + FRAME_GAP;
    // Without the head's top and underside: a pixel thick from the street, they inked it as a broken seam.
    for (const [p, q] of fr.taken.stretches(a, b, y, y + 0.14, REACH.low, 0.3)) fr.box("shop-frame", p, q, y, y + 0.14, REACH.low, color, { faces: "lr" });
    if (window) for (const [p, q] of fr.taken.stretches(a - 0.04, b + 0.04, g.y0 - 0.1, g.y0 - FRAME_GAP, REACH.low, 0.3)) fr.box("sill", p, q, g.y0 - 0.1, g.y0 - FRAME_GAP, REACH.low, color, { faces: "lrtb" });
  }
};

/** The wall under a shop window, from the paving to its glass: what stands nearest to a player's feet. Blocks of the plinth's stone (the shader's) under a lighter edge. */
const risers = (fr: Front): void => {
  if (!fr.f.style.shopfront) return;
  const y0 = footOf(fr);
  const [stone, edge] = [hexColor(fr.f.style.plinth), hexColor(fr.f.style.trim)];
  for (const g of fr.ground) {
    const top = g.y0 - 0.01;
    for (const [a, b] of fr.taken.stretches(g.u0, g.u1, 0.05, top, REACH.low, 0.35)) {
      fr.box("riser", a, b, y0, top - 0.04, 0.085, stone, { faces: "" });
      fr.box("riser", a, b, top - 0.04, top, 0.1, edge, { faces: "t" });
    }
  }
};

/** The least share of a window an arch over it spans. */
export const ARCH_SHARE = 0.7;

/** How far in from the ends of its stretch an arch has its feet (m): half of what is left between two. */
const ARCH_FOOT = 0.04;

/** An arch over a shop window in the strip under the cornice, a wave's: as deep as a window's hood, all of it over people's heads. Wedges by turns light and dark fill it down to the window's head, a keystone in the middle. */
const arch = (fr: Front, u0: number, u1: number, y0: number, y1: number, foot: number, color: Rgba): void => {
  const n = 9;
  const out = y0 >= REACH.under ? HOOD.out : REACH.low;
  const at = (k: number): [number, number] => [u0 + ((u1 - u0) * k) / n, y0 + (y1 - y0 - 0.14) * Math.sin((Math.PI * k) / n) ** 0.6];
  const mid = (u0 + u1) / 2;
  for (let k = 0; k < n; k++) {
    const [[a, ya], [b, yb]] = [at(k), at(k + 1)];
    const s = (yb - ya) / (b - a);
    fr.face([[a, ya, out], [b, yb, out], [b, yb + 0.14, out], [a, ya + 0.14, out]], [0, 0, 1], color);
    fr.face([[a, ya, 0], [b, yb, 0], [b, yb, out], [a, ya, out]], [s, -1, 0], shaded(color));
    // The wedge under it, narrower at its foot. None sees the arch's back from the street.
    const [p, q] = [a, b].map((u) => mid + (u - mid) * 0.9) as [number, number];
    fr.face([[p, foot, 0.05], [q, foot, 0.05], [b, yb, 0.05], [a, ya, 0.05]], [0, 0, 1], scaled(color, k % 2 ? 0.78 : 0.56));
  }
  fr.face([[mid - 0.09, y1 - 0.33, out + 0.05], [mid + 0.09, y1 - 0.33, out + 0.05], [mid + 0.125, y1 + 0.02, out + 0.05], [mid - 0.125, y1 + 0.02, out + 0.05]], [0, 0, 1], color);
  for (const s of [-1, 1]) fr.face([[mid + s * 0.09, y1 - 0.33, 0.05], [mid + s * 0.09, y1 - 0.33, out + 0.05], [mid + s * 0.125, y1 + 0.02, out + 0.05], [mid + s * 0.125, y1 + 0.02, 0.05]], [s, 0, 0], color);
  fr.keep("arch", u0, u1, y0, y1 + 0.02, 0, out + 0.05);
};

const CLOTH = { depth: 0.9, drop: 0.55, valance: 0.18 } as const;

/** A cloth awning from under the cornice, its edge over people's heads. */
const awning = (fr: Front, u0: number, u1: number, cloth: Rgba, dark: Rgba): void => {
  const y1 = fr.f.ground - 0.1;
  const y0 = y1 - CLOTH.drop;
  const low = y0 - CLOTH.valance;
  if (low < REACH.under || u0 < 0.05 || u1 > fr.w.length - 0.05 || !fr.taken.free(u0, u1, low, y1, CLOTH.depth)) return;
  const n = Math.max(3, Math.round((u1 - u0) / 0.45));
  for (let k = 0; k < n; k++) {
    const [a, b] = [u0 + ((u1 - u0) * k) / n, u0 + ((u1 - u0) * (k + 1)) / n];
    const c = k % 2 ? dark : cloth;
    fr.face([[a, y1, 0.02], [b, y1, 0.02], [b, y0, CLOTH.depth], [a, y0, CLOTH.depth]], [0, CLOTH.depth, CLOTH.drop], c);
    fr.face([[a, low, CLOTH.depth], [b, low, CLOTH.depth], [b, y0, CLOTH.depth], [a, y0, CLOTH.depth]], [0, 0, 1], c);
    fr.face([[a, y1 - 0.02, 0.02], [b, y1 - 0.02, 0.02], [b, y0 - 0.02, CLOTH.depth], [a, y0 - 0.02, CLOTH.depth]], [0, -CLOTH.depth, -CLOTH.drop], dark);
  }
  for (const [u, s] of [[u0, -1], [u1, 1]] as const) fr.face([[u, y1, 0.02], [u, y0, CLOTH.depth], [u, low, CLOTH.depth], [u, low, CLOTH.depth]], [s, 0, 0], dark);
  fr.keep("awning", u0, u1, low, y1, 0.02, CLOTH.depth);
  hold(fr, "awning", u0, u1, low, y1, CLOTH.depth);
};

/** The board of a shop under a neon that burns the wall white, or of glass over a wall of blocks: a dark plate behind it, to read it on. */
const backings = (fr: Front, colors: FrontColors): void => {
  for (const h of fr.taken.all) if (h.what === "board") fr.box("backing", Math.max(h.u0 - 0.06, 0.02), Math.min(h.u1 + 0.06, fr.w.length - 0.02), Math.max(h.y0 - 0.04, ...fr.ground.map((g) => g.y1 + FRAME_GAP), ...fr.taken.all.flatMap((o) => (o.what === "door" && o.u0 < h.u1 && o.u1 > h.u0 ? [o.y1 + CLEAR + 0.001] : []))), h.y1 + 0.04, DOORWAY.plate, colors.dark, { faces: "" });
};

/** The least width of a plate over a shop window (m): a shorter one read as a piece left over. */
export const SHEET = 1.5;

/** What fills the strip over the shop windows where no board hangs. */
const fascia = (fr: Front, family: Family, colors: FrontColors, cloth: Rgba, belted: boolean): void => {
  const top = fr.f.ground - FASCIA.top;
  const strips = fr.ground.flatMap((g) => {
    if (g.gate) return [];
    const foot = Math.max(g.y1 + 0.16, fr.f.ground - FASCIA.foot);
    const [u0, u1] = [g.u0, Math.min(g.u1, fr.w.length - 0.05)];
    const spare = fr.taken.stretches(u0, u1, foot, top, REACH.low, 0.8);
    return [{ foot, u0, u1, spare, whole: spare.length === 1 && spare[0]![1] - spare[0]![0] > (u1 - u0) * 0.95 }];
  });
  // An ornament of the strip comes in twos at least: one alone over one window of a row looks forgotten.
  const row = strips.filter((s) => s.whole).length > 1;
  for (const { foot, u0, u1, spare, whole } of strips) {
    if (family === "lace") for (const [a, b] of fr.f.style.shopfront ? spare : [[u0 - 0.2, u1 + 0.2] as const]) awning(fr, a + 0.02, b - 0.02, cloth, [cloth[0] * 0.55, cloth[1] * 0.55, cloth[2] * 0.55, 1]);
    // A belted front has the net there (`belts`).
    if (family === "comb" && !belted) for (const [a, b] of spare) ribs(fr, "fin", a, b, foot, top, REACH.low, 0.4, colors.metal);
    if (family === "capsule") {
      for (const [a, b] of spare) {
        if (b - a < SHEET) continue;
        fr.box("sheet", a, b, foot, top, 0.07, colors.metal);
        fr.box("sheet", a, b, top - 0.14, top - 0.06, 0.1, colors.dark, { from: 0.07 });
      }
    }
    // Also over what a board leaves of a window, where it is most of it: the row of arches goes on past the board. Each on its own window's axis, as wide as what is free on both sides of it.
    if (family === "wave" && row) for (const [a, b] of spare) {
      const mid = (u0 + u1) / 2;
      const half = Math.min(mid - a, b - mid) - ARCH_FOOT;
      if (2 * half < ARCH_SHARE * (u1 - u0)) continue;
      const [p, q] = [mid - half, mid + half];
      arch(fr, p, q, foot - 0.02, top - 0.12, foot - 0.02, colors.stucco);
      for (const u of [p + 0.08, q - 0.08]) bracket(fr, u, 0.17, foot - 0.02, 0.13, foot - 0.02 >= REACH.under ? HOOD.out : REACH.low, colors.stucco);
    }
    if (family === "order" && whole && row) for (const [a, b] of spare) fr.box("panel", a + 0.1, b - 0.1, foot + 0.06, top - 0.08, 0.05, colors.stucco);
  }
};

/** Iron brackets under a lace's ledge, between the panes, where no awning hangs. */
const ironBrackets = (fr: Front, bay: number, colors: FrontColors): void => {
  const y1 = fr.f.ground - 0.03;
  for (let c = 0; c * bay <= 2 * fr.w.length + 1e-6; c++) {
    const u = Math.min(Math.max((c * bay) / 2, 0.45), fr.w.length - 0.45);
    if (fr.taken.free(u - 0.05, u + 0.05, y1 - 0.29, y1, 0.28)) fr.box("bracket", u - 0.05, u + 0.05, y1 - 0.27, y1, 0.27, colors.metal, { faces: "lrb" });
  }
};

/** The doors of a front. */
export const openingsOn = (fr: Front, doors: readonly FrontDoor[]): Opening[] => {
  const base = fr.f.b.base;
  return [
    // The game's doorway wears its own frame, 14 cm round the opening (`DOORWAY_FRAME`): the portal stands outside it.
    ...doorwaysOn(fr.w, fr.f.b.doorways ?? []).map((o) => ({ u0: o.u0 - 0.14, u1: o.u1 + 0.14, foot: o.bottom - base, top: o.top - base + 0.14, cut: true })),
    ...doors.map((o) => ({ u0: o.u - o.width / 2, u1: o.u + o.width / 2, foot: o.foot, top: o.foot + o.height, cut: false })),
  ];
};

/** How high over a door its own hood or canopy ends (m over its top), as `groundFloor` makes them. */
export const doorOver = (family: Family, top: number): number => (family === "order" || family === "comb" ? top + 0.18 + hoodTop("arch") : Math.max(top + 0.28, REACH.under + 0.14) + 0.1);

/** Everything on the ground floor but the cornice over it. */
export const groundFloor = (fr: Front, d: FacadeDesign, bay: number, colors: FrontColors, cloth: Rgba, doors: readonly FrontDoor[]): void => {
  const { family } = d;
  const color = family === "capsule" ? colors.light : colors.stone;
  const openings = openingsOn(fr, doors);
  // The wave's doors wear metal: in stucco they were lost between its plates of stucco under the windows.
  for (const o of openings) portal(fr, o, family === "wave" ? colors.metal : color, color);
  groundFrames(fr, color);
  risers(fr);
  for (const o of openings) {
    if (family === "order" || family === "comb") {
      // A hood over the door instead of the canopy, where it clears people's heads.
      const y = o.top + 0.18;
      const kind = family === "order" ? "triangle" : "arch";
      if (y >= REACH.under && y + hoodTop(kind) < fr.f.ground - 0.04 && fr.taken.free(o.u0 - 0.2, o.u1 + 0.2, y, y + hoodTop(kind), 0.24)) hood(fr, kind, o.u0 - 0.2, o.u1 + 0.2, y, colors.stucco);
      continue;
    }
    canopy(fr, o, colors);
  }
  if (d.overlit || d.backed) backings(fr, colors);
  fascia(fr, family, colors, cloth, BELTED.has(d.id));
  if (family === "lace") ironBrackets(fr, bay, colors);
};
