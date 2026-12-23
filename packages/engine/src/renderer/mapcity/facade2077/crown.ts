import { DRESS_FLAG, hexColor } from "../../mesh-sink";
import type { FacadeFrame } from "../facade-frame";
import { iron } from "./crown-iron";
import { BACK, BOLD_LINE, type Edge, FACE, LIFT, LINE, RIM_LIGHT, dim, edgeLine, fan, gable, ring, spike, tube } from "./crown-parts";
import { plant } from "./crown-plant";
import type { FacadeDesign, Family, FrontColors } from "./family";
import type { Front } from "./front";
import { type Crown, STORY } from "./story";
import { COVER } from "./trim";

/**
 * The crowns of the fronts of 2077 (ADR-0143, P3a-2): what stands on the roof's edge over the cornice, the family's own
 * outline against the sky. A comb of fins with embers in their foot, a grand order's heavy attic, a lace's iron arches
 * (`crown-iron.ts`), a capsule's plant (`crown-plant.ts`), a wave's gable. A thin line of the building's own light runs along
 * the top of each: over the street lamps' reach the night is as dark as the sky behind. No one climbs these roofs, so nothing here is a solid of the simulation's.
 */

/** The crown of a family where the building has none of its own (`STORY`). */
const FAMILY_CROWN: Readonly<Record<Family, (d: FacadeDesign) => Crown>> = {
  comb: () => ({ kind: "comb", high: 2.68 }),
  order: () => ({ kind: "attic", raised: "middle", high: 1.3 }),
  lace: () => ({ kind: "iron", arcade: 0.72, high: 2.1 }),
  capsule: (d) => ({ kind: "plant", side: d.layout % 2 ? 1 : -1, tank: true, turbine: 1.35 }),
  wave: () => ({ kind: "gable", gables: [{ at: 0.5, wide: 6, high: 3.3 }] }),
};
export const crownOf = (d: FacadeDesign): Crown => STORY[d.id]?.crown ?? FAMILY_CROWN[d.family](d);

/** A comb's parts (m): its teeth over the rail, how far its spikes stand over the posts' caps (less under the deck over the clinic), half a post, the way from post to post and from fin to fin, half a fin, the dark foot of the radiator it stands on, and how far out its fins go. */
export const COMB = { tooth: 0.26, spike: 0.78, low: 0.6, post: 0.2, field: 3.1, step: 0.62, fin: 0.075, curb: 0.34, out: 0.34 } as const;
/**
 * The embers between a comb's fins, over its foot (m): from where to where they glow and how far up they burn bright, and
 * how far out the plate is they glow on. The cornice hides what is lower or deeper in from the pavement below.
 */
export const EMBER = { low: 0.07, core: 0.17, high: 0.27, out: 0.24 } as const;

/** How much of the stucco's light a comb's posts keep, under their caps in full: by day they burned white, and the cap was lost on them. */
export const POST_SHADE = 0.76;

/** A fin of a comb with its pointed tooth. Open at the back: the plate and the rail stand there, and no one sees these roofs from behind. */
const fin = (e: Edge, u: number, y0: number, y1: number, tip: number, from: number): void => {
  const { fr, colors } = e;
  const [a, b, out] = [u - COMB.fin, u + COMB.fin, COMB.out];
  fr.face([[a, y0, out], [b, y0, out], [b, y1, out], [a, y1, out]], [0, 0, 1], colors.light);
  fr.face([[a, y1, out], [b, y1, out], [u, tip, out], [u, tip, out]], [0, 0, 1], colors.light);
  for (const [v, n] of [[a, -1], [b, 1]] as const) fr.face([[v, y0, from], [v, y0, out], [v, y1, out], [v, y1, from]], [n, 0, 0], colors.metal);
  fr.keep("crown-rib", a, b, y0, tip, from, out);
};

/** Where a comb's posts stand along a front and how high its fields go, high and low by turns, the two at the ends high: the same near and far. */
export const combLayout = (e: Edge, c: Crown & { kind: "comb" }) => {
  const long = e.fr.w.length;
  const even = Math.max(1, Math.round(long / COMB.field));
  const shares = c.posts ?? Array.from({ length: even + 1 }, (_, k) => k / even);
  const fields = shares.length - 1;
  const tip = e.foot + c.high;
  const cap = tip - (c.cross === undefined ? COMB.spike : COMB.low);
  return {
    posts: shares.map((s) => COMB.post + 0.06 + (long - 2 * COMB.post - 0.12) * s),
    rails: Array.from({ length: fields }, (_, k) => cap - (Math.min(k, fields - 1 - k) % 2 ? 0.42 : 0.1) - COMB.tooth),
    curb: e.foot + COMB.curb,
    cap,
    tip,
  };
};

/** The middle of a comb's field, from its posts. */
export const crossAt = (posts: readonly number[], field: number): number => (posts[field]! + posts[field + 1]!) / 2;

const comb = (e: Edge, c: Crown & { kind: "comb" }): void => {
  const { fr, colors, foot } = e;
  const { posts, rails, curb, cap, tip } = combLayout(e, c);
  const sign = c.cross === undefined ? null : crossAt(posts, c.cross);
  for (const u of posts) {
    fr.box("crown-post", u - COMB.post, u + COMB.post, foot, cap, COMB.out + 0.06, dim(colors.stucco, POST_SHADE), { from: BACK, faces: "lr" });
    fr.box("crown-post", u - COMB.post - 0.06, u + COMB.post + 0.06, cap, cap + 0.12, COMB.out + 0.12, colors.stucco, { from: BACK - 0.06, faces: "lrt" });
    fr.box("rim", u - COMB.post - 0.06, u + COMB.post + 0.06, cap + 0.07, cap + 0.12, COMB.out + 0.12 + LIFT, RIM_LIGHT, { from: COMB.out + 0.12, faces: "" });
    spike(fr, "crown-post", u, COMB.post, cap + 0.12, tip, BACK + 0.12, 0.28, colors.stucco);
  }
  for (const [k, rail] of rails.entries()) {
    const [u0, u1] = [posts[k]! + COMB.post, posts[k + 1]! - COMB.post];
    const high = c.bold ? BOLD_LINE : LINE;
    fr.box("crown-curb", u0, u1, foot, curb, EMBER.out + 0.02, colors.metal, { from: 0, faces: "tk" });
    if (k === c.net) {
      net(e, u0, u1, curb, rail);
      fr.box("crown-rail", u0, u1, rail, rail + 0.1, COMB.out + 0.03, colors.light, { from: EMBER.out - 0.02, faces: "tbk" });
      edgeLine(fr, u0, u1, rail + 0.1, COMB.out + 0.03, colors.glow, high);
      continue;
    }
    // The embers glow on a plate behind the fins; over it, on a low roof, the sky shows between them.
    fr.box("crown-plate", u0, u1, curb, curb + EMBER.high + 0.08, EMBER.out, colors.dark, { from: 0, faces: "tk" });
    const n = Math.max(2, Math.round((u1 - u0) / COMB.step));
    const at = (i: number) => u0 + ((u1 - u0) * i) / n;
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i) + (i ? COMB.fin : 0), at(i + 1) - (i + 1 < n ? COMB.fin : 0)];
      // Not behind the clinic's sign, where no one sees them.
      if (sign !== null && a > sign - CROSS.board && b < sign + CROSS.board) continue;
      fr.box("ember", a, b, curb + EMBER.low, curb + EMBER.core, EMBER.out + LIFT, colors.glow, { from: EMBER.out, faces: "" });
      fr.box("ember", a, b, curb + EMBER.core, curb + EMBER.high, EMBER.out + LIFT, dim(colors.glow, 0.45), { from: EMBER.out, faces: "" });
    }
    for (let i = 1; i < n; i++) if (sign === null || Math.abs(at(i) - sign) > CROSS.board - COMB.fin) fin(e, at(i), curb, rail + 0.1, rail + 0.1 + COMB.tooth, EMBER.out + 0.01);
    fr.box("crown-rail", u0, u1, rail, rail + 0.1, COMB.out + 0.03, colors.light, { from: EMBER.out - 0.02, faces: "tbk" });
    edgeLine(fr, u0, u1, rail + 0.1, COMB.out + 0.03, colors.glow, high);
  }
  if (sign !== null) cross(e, sign, curb, tip);
};

/** The clinic's net in the middle of its comb, the pattern its walls take up in the shader (P3a-3): the way from one crossing to the next, and a thread's width (m). */
export const NET = { step: 0.46, thread: 0.04 } as const;
/** Lit threads crossing on a dark plate under the rail. */
const net = (e: Edge, u0: number, u1: number, y0: number, y1: number): void => {
  const { fr, colors } = e;
  fr.box("crown-plate", u0, u1, y0, y1, EMBER.out, dim(colors.dark, 0.6), { from: 0, faces: "" });
  const n = Math.round((u1 - u0) / NET.step);
  const step = (u1 - u0) / n;
  const w = NET.thread;
  for (let k = 0; k < n; k++) {
    const [a, b] = [u0 + k * step, u0 + (k + 1) * step];
    for (const [p, q, out] of [[a, b - w, EMBER.out + LIFT], [b - w, a, EMBER.out + 2 * LIFT]] as const) fr.face([[p, y0, out], [p + w, y0, out], [q + w, y1, out], [q, y1, out]], [0, 0, 1], colors.glow);
  }
  fr.keep("crown-net", u0, u1, y0, y1, EMBER.out, EMBER.out + 2 * LIFT);
};

/** Half the clinic's cross and half its arm, and half the board it is lit on (m). */
export const CROSS = { half: 0.56, arm: 0.16, board: 0.7 } as const;
/** The clinic's sign: a lit cross on a dark board in a frame, on two legs before the fins, as high as the comb's posts let it; the board keeps it off the lights of the towers behind. */
const cross = (e: Edge, u: number, foot: number, tip: number): void => {
  const { fr, colors } = e;
  const { half, arm, board } = CROSS;
  const [from, y] = [COMB.out + 0.01, tip - board];
  for (const s of [-1, 1]) fr.box("cross", u + s * 0.45 - 0.05, u + s * 0.45 + 0.05, foot, tip - 2 * board, from + 0.05, colors.light, { from, faces: "lr" });
  fr.box("cross", u - board, u + board, tip - 2 * board, tip, from + 0.08, colors.light, { from, faces: "lrtbk" });
  fr.box("cross", u - board + 0.06, u + board - 0.06, tip - 2 * board + 0.06, tip - 0.06, from + 0.08 + LIFT, dim(colors.dark, 0.5), { from: from + 0.08, faces: "" });
  const lit = { from: from + 0.08 + LIFT, faces: "" };
  // A thread of the same light round the board ties it to the comb.
  const rim = board - 0.02;
  for (const s of [-1, 1]) {
    fr.box("rim", u + s * rim - 0.015, u + s * rim + 0.015, y - rim, y + rim, from + 0.08 + LIFT, colors.glow, { from: from + 0.08, faces: "" });
    fr.box("rim", u - rim, u + rim, y + s * rim - 0.015, y + s * rim + 0.015, from + 0.08 + LIFT, colors.glow, { from: from + 0.08, faces: "" });
  }
  fr.box("cross", u - arm, u + arm, y - half, y + half, from + 0.08 + 2 * LIFT, colors.glow, lit);
  for (const s of [-1, 1]) fr.box("cross", Math.min(u + s * arm, u + s * half), Math.max(u + s * arm, u + s * half), y - arm, y + arm, from + 0.08 + 2 * LIFT, colors.glow, lit);
};

/** The foot and the top of the coping on a roof's edge (m). */
export const copingOf = (top: number) => ({ low: top + 0.02, slab: top + 0.26 });
/** The raised blocks of an attic along a front of `long` metres, and how far a ramp runs down from the middle one (m). */
export const RAMP = 1.3;
export const raisedOn = (raised: "middle" | "ends", long: number): readonly (readonly [number, number])[] => {
  const half = Math.max(1.2, 0.16 * long);
  return raised === "middle" ? [[long / 2 - half, long / 2 + half]] : [[0.16, 0.16 + 0.2 * long], [long - 0.16 - 0.2 * long, long - 0.16]];
};

/** The stucco balusters between the hotel's raised ends: their rail's foot over the coping, the rail, and the way from one to the next (m). */
export const BALUSTRADE = { high: 0.55, rail: 0.12, step: 0.52 } as const;
/** The hotel's vases on its raised ends: how high, and their belly's radius (m); old ivory, where the blue stucco was lost on the sky. */
export const VASE = { high: 1.7, radius: 0.56, ivory: hexColor("#efe2c4") } as const;
/** A vase: a foot, a belly dark under and light over a band of warm light, which shows from the pavement under it too, a neck and an open lip. */
const vase = (e: Edge, u: number, y: number): void => {
  const { fr, colors } = e;
  const { high, radius: r, ivory } = VASE;
  const under = dim(ivory, 0.6);
  const o = -0.12;
  const at = (s: number) => y + s * high;
  tube(fr, "vase", u, o, 0.24, y, at(0.14), ivory);
  tube(fr, "vase", u, o, 0.17, at(0.14), at(0.47), under, 6, r);
  tube(fr, "vase", u, o, r + LIFT, at(0.45), at(0.48), colors.glow);
  tube(fr, "vase", u, o, r, at(0.47), at(0.72), ivory, 6, 0.17);
  tube(fr, "vase", u, o, 0.17, at(0.72), at(0.84), under);
  tube(fr, "vase", u, o, 0.17, at(0.84), y + high, ivory, 6, 0.36);
};

/** The grand order's attic: pedestals over its pilasters, a heavy coping, and what is raised on it. */
const attic = (e: Edge, c: Crown & { kind: "attic" }, bay: number): void => {
  const { fr, colors, foot, top } = e;
  const long = fr.w.length;
  const { low, slab } = copingOf(top);
  const n = Math.round(long / bay);
  for (let k = 0; k <= n; k++) {
    const u = Math.min(Math.max(k * bay, 0.34), long - 0.34);
    fr.box("pedestal-top", u - 0.28, u + 0.28, foot, low, 0.2, colors.stucco, { faces: "lr" });
  }
  for (let k = 0; k < n; k++) {
    const [a, b] = [Math.max(k * bay, 0.34) + 0.42, Math.min((k + 1) * bay, long - 0.34) - 0.42];
    if (b - a > 0.6) fr.box("crown-panel", a, b, foot + 0.22, low - 0.2, 0.06, colors.stucco);
  }
  fr.box("coping", 0, long, low, slab, 0.42, colors.stucco, { from: BACK - 0.06, faces: "lrtbk" });
  // The pachinko's light is its balls': a line more on a wall its neon burns green would be lost.
  if (c.raised !== "balls") edgeLine(fr, 0, long, slab, 0.42, colors.glow);
  const block = (u0: number, u1: number, y1: number) => {
    fr.box("crown-block", u0, u1, slab, y1 - 0.16, FACE, colors.stucco, { from: BACK, faces: "lrk" });
    fr.box("crown-block", u0 - 0.12, u1 + 0.12, y1 - 0.16, y1, FACE + 0.1, colors.stucco, { from: BACK - 0.06, faces: "lrtbk" });
    edgeLine(fr, u0 - 0.12, u1 + 0.12, y1, FACE + 0.1, colors.glow);
    if (y1 - slab > 0.7) fr.box("crown-panel", u0 + 0.3, u1 - 0.3, slab + 0.18, y1 - 0.34, FACE + 0.05, colors.metal, { from: FACE });
  };
  const tip = top + c.high;
  if (c.raised === "middle") {
    const [[u0, u1]] = raisedOn("middle", long) as [readonly [number, number]];
    block(u0, u1, tip);
    // A ramp down from it on either side.
    for (const s of [-1, 1]) {
      const a = s < 0 ? u0 : u1;
      const b = a + s * RAMP;
      const y = tip - 0.4;
      for (const [out, n] of [[FACE - 0.06, 1], [BACK + 0.06, -1]] as const) fr.face([[a, slab, out], [b, slab, out], [a, y, out], [a, y, out]], [0, 0, n], colors.stucco);
      fr.face([[a, y, BACK + 0.06], [a, y, FACE - 0.06], [b, slab, FACE - 0.06], [b, slab, BACK + 0.06]], [s * (y - slab), RAMP, 0], colors.stucco);
      fr.keep("crown-block", Math.min(a, b), Math.max(a, b), slab, y, BACK + 0.06, FACE - 0.06);
    }
  } else if (c.raised === "ends") {
    const [west, east] = raisedOn("ends", long) as [readonly [number, number], readonly [number, number]];
    for (const [a, b] of [west, east]) {
      block(a, b, tip - VASE.high);
      vase(e, (a + b) / 2, tip - VASE.high);
    }
    const [u0, u1] = [west[1] + 0.12, east[0] - 0.12];
    const rail = slab + BALUSTRADE.high;
    fr.box("crown-rail", u0, u1, rail, rail + BALUSTRADE.rail, 0.22, colors.stucco, { from: 0, faces: "tbk" });
    edgeLine(fr, u0, u1, rail + BALUSTRADE.rail, 0.22, RIM_LIGHT, 0.045);
    const n = Math.round((u1 - u0) / BALUSTRADE.step);
    for (let k = 1; k < n; k++) fr.box("crown-rib", u0 + ((u1 - u0) * k) / n - 0.09, u0 + ((u1 - u0) * k) / n + 0.09, slab, rail, 0.17, colors.stucco, { from: 0.03, faces: "lr" });
  } else balls(e, slab, tip);
};

/** Where the pachinko's balls stand along its front. */
export const BALLS: readonly number[] = [0.18, 0.5, 0.82];
/** The balls' steel, light where they bulge to the street, dark at their foot; the light caught in it, and the green tube round each: from its radius out (m). */
export const BALL = { steel: hexColor("#c3ced8"), shade: hexColor("#6d7b88"), glint: hexColor("#dff6ff", DRESS_FLAG.lit), tube: 0.08 } as const;
/** The pachinko's three steel balls on its attic: a face that bulges to the street, its glint, and a tube of light round it. */
const balls = (e: Edge, y: number, tip: number): void => {
  const { fr, colors } = e;
  const r = (tip - y) / 2 - BALL.tube;
  const n = 10;
  const mid = y + r + BALL.tube;
  const [face, back] = [FACE - 0.08, BACK + 0.15];
  for (const s of BALLS) {
    const u = s * fr.w.length;
    const at = (i: number, q: number, out: number) => [u + q * Math.cos((2 * Math.PI * i) / n), mid + q * Math.sin((2 * Math.PI * i) / n), out] as const;
    const inner = 0.62 * r;
    for (let k = 0; k < n; k++) {
      const m = (2 * Math.PI * (k + 0.5)) / n;
      // The lower third in its own shade: the night has no light to draw it.
      fr.face([at(k, inner, face + 0.16), at(k, r, face), at(k + 1, r, face), at(k + 1, inner, face + 0.16)], [Math.cos(m), Math.sin(m), 1.2], Math.sin(m) < -0.4 ? BALL.shade : BALL.steel);
      fr.face([at(k, r, back), at(k, r, face), at(k + 1, r, face), at(k + 1, r, back)], [Math.cos(m), Math.sin(m), 0], BALL.shade);
      if (k > 0 && k + 1 < n) fr.face([at(0, inner, face + 0.16), at(k, inner, face + 0.16), at(k + 1, inner, face + 0.16), at(k + 1, inner, face + 0.16)], [0, 0, 1], BALL.steel);
    }
    fr.keep("ball", u - r, u + r, mid - r, mid + r, back, face + 0.16);
    ring(fr, "ball", u, mid, r, r + BALL.tube, face - 0.02, colors.glow, n);
    fr.box("ball", u - 0.52 * r, u - 0.14 * r, mid + 0.3 * r, mid + 0.44 * r, face + 0.16 + LIFT, BALL.glint, { from: face + 0.16, faces: "" });
  }
};

/** The stretch of the front a gable stands on. */
export const gableSpan = (g: { readonly at: number; readonly wide: number }, long: number): readonly [number, number] => [g.at * long - g.wide / 2, g.at * long + g.wide / 2];
/** A gable's fan, its radius (m). */
export const FAN = 0.45;

/** A wave's gables on the edge, and a low parapet between them that leaves the roof behind it open. */
const wave = (e: Edge, c: Crown & { kind: "gable" }): void => {
  const { fr, colors, foot, top } = e;
  const long = fr.w.length;
  const low = Math.max(top + 0.02, foot + 0.3);
  let from = 0;
  const wall = (a: number, b: number) => {
    if (b - a < 0.2) return;
    if (low - foot > 0.29 && top < foot + 0.1) fr.box("coping", a, b, foot, low, 0.1, colors.stucco, { from: BACK + 0.1, faces: "lrk" });
    fr.box("coping", a, b, low, low + 0.16, 0.24, colors.stucco, { from: BACK - 0.04, faces: "lrtbk" });
    edgeLine(fr, a, b, low + 0.16, 0.24, colors.glow, c.bold ? BOLD_LINE : LINE);
  };
  for (const g of c.gables) {
    const [u0, u1] = gableSpan(g, long);
    wall(from, u0);
    from = u1;
    gable(e, u0, u1, foot, g.high, c.bold);
    fan(e, (u0 + u1) / 2, foot + 0.5 * g.high, FAN);
    // A finial on each of its shoulders.
    for (const u of [u0 + 0.2, u1 - 0.2]) spike(fr, "gable", u, 0.13, foot + 0.215 * g.high, foot + 0.215 * g.high + 0.5, -0.14, 0.12, colors.stucco);
  }
  wall(from, long);
};

/** The edge of a building's roof along a front. */
export const edgeOf = (fr: Front, f: FacadeFrame, colors: FrontColors): Edge => {
  const foot = f.eave - f.b.base + COVER;
  return { fr, colors, wall: hexColor(f.style.plaster), foot, top: Math.max(f.top - f.b.base, foot) };
};

/** Builds the crown of a front on its roof's edge, as it stands near the camera; `crownOutline` is the phone's and the far plan's. */
export const crown = (fr: Front, f: FacadeFrame, d: FacadeDesign, colors: FrontColors, bay: number): void => {
  const e = edgeOf(fr, f, colors);
  const c = crownOf(d);
  if (c.kind === "comb") comb(e, c);
  else if (c.kind === "attic") attic(e, c, bay);
  else if (c.kind === "iron") iron(e, c, bay, f.b.look % 997);
  else if (c.kind === "plant") plant(e, c);
  else wave(e, c);
};
