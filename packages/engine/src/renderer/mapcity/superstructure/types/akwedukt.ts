import { AMBER, COLD, CREAM, HONEY, type SuperColors, darker, lighter } from "../colors";
import { type Level, type Pt, type Rgb, type SuperFrame, scale, steps } from "../frame";
import { type PaneLook, bloomStrip, darkPane, litPane, neonLine, rim, sideOn, upright } from "../glow";
import { bearBox, mast, patina, railing, ties, washing } from "../parts";
import { councilLantern, lanternAxis } from "./council-lantern";
import { type SuperKind, type SuperSize } from "./kind";

/**
 * The aqueduct (ADR-0143, P3b), 6–8 storeys: a council hall on arches from all four sides, its round lantern out over the
 * street on two great brackets. The heart is the hall behind the outer arches; the middle one stays dark for the carp (P4).
 */

export interface AkweduktSize extends SuperSize {
  readonly span: readonly [number, number];
}

export const COUNCIL_HALL = "council hall";
export const COUNCIL_WINDOW = "council window";
export const ARCH_NEON = "arch neon";

/** How many arches, a pier's width and depth, the piers' front behind the street wall's face, an arch's greatest height (m). */
const ARCHES = 3;
const PIER = 1;
const DEEP = 1.5;
export const FRONT = -3;
const ARCH = 2.95;
/** How far the hall's light stands behind the piers' front. */
const PANE = FRONT - DEEP - 0.06;

export interface Plan {
  readonly u0: number;
  readonly u1: number;
  readonly c: number;
  readonly back: number;
  readonly rise: number;
  /** The springing of the hall over the arches, and its cornice. */
  readonly hall: number;
  readonly eave: number;
  readonly piers: readonly number[];
}

const planOf = (o: AkweduktSize): Plan => {
  const [u0, u1] = o.span;
  const piers = steps(u0, u1, ARCHES).map((u) => Math.min(u1 - PIER / 2, Math.max(u0 + PIER / 2, u)));
  return { u0, u1, c: (u0 + u1) / 2, back: FRONT - Math.min(o.depth, 8), rise: o.rise, hall: o.rise * 0.4, eave: o.rise - 4, piers };
};

/** An arch between a and b: its middle, half width, height, springing. */
const vault = (p: Plan, a: number, b: number) => {
  const r = (b - a) / 2;
  const high = Math.min(r, ARCH);
  return { mid: (a + b) / 2, r, high, foot: p.hall - 0.3 - high };
};
const opening = (p: Plan, i: number): readonly [number, number] => [p.piers[i]! + PIER / 2, p.piers[i + 1]! - PIER / 2];

const piers = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  p.piers.forEach((u, i) => {
    const outer = i === 0 || i === ARCHES;
    for (const back of [false, true]) {
      if (back && !fr.full && (!outer || fr.far)) continue;
      const w = back ? p.back + DEEP / 2 : FRONT - DEEP / 2;
      const faces = fr.full ? "fblr" : back ? (i ? "fr" : "fl") : fr.far && i === 0 ? "fl" : fr.far && outer ? "fr" : "flr";
      bearBox(fr, "pier", u - PIER / 2, u + PIER / 2, 0, p.hall, fr.far && outer ? p.back : w - DEEP / 2, w + DEEP / 2, m.skin, faces);
    }
    if (!fr.full) return;
    fr.part("pier's bands").box(u - PIER / 2 - 0.14, u + PIER / 2 + 0.14, 0, 0.9, FRONT - DEEP - 0.1, FRONT + 0.14, darker(m.skin), "flrt");
    fr.box(u - PIER / 2 - 0.1, u + PIER / 2 + 0.1, p.hall - 3.35, p.hall - 3.05, FRONT - DEEP - 0.05, FRONT + 0.12, m.steel, "flrtd");
  });
};

/** Points along an arch, from its left foot over to the right one. */
const along = (p: Plan, a: number, b: number, n: number): (readonly [number, number])[] => {
  const { mid, r, high, foot } = vault(p, a, b);
  return steps(Math.PI, 0, n).map((t) => [mid + Math.cos(t) * r, foot + Math.sin(t) * high] as const);
};

const CUTS: Readonly<Record<Level, number>> = { full: 8, medium: 3, far: 2 };
/** The arches that carry the hall: over the street, over the yard, and one on each side. */
const arches = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const top = p.hall;
  for (let i = 0; i < ARCHES; i++) fr.bears("arch", () => {
    const pts = along(p, ...opening(p, i), CUTS[fr.level]);
    for (let j = 0; j + 1 < pts.length; j++) {
      const [[u, v], [x, y]] = [pts[j]!, pts[j + 1]!];
      fr.quad([u, v, FRONT], [x, y, FRONT], [x, top, FRONT], [u, top, FRONT], m.skin);
      if (!fr.full) continue;
      fr.quad([u, v, FRONT - DEEP], [x, y, FRONT - DEEP], [x, y, FRONT], [u, v, FRONT], darker(m.skin));
      fr.quad([x, y, p.back], [u, v, p.back], [u, top, p.back], [x, top, p.back], m.skin);
    }
  });
  if (fr.far) return;
  for (const [u, s] of [[p.u1, 1], [p.u0, -1]] as const) fr.bears("side arch", () => {
    const pts = along(p, -FRONT + DEEP, -p.back - DEEP, fr.full ? 8 : 2);
    for (let j = 0; j + 1 < pts.length; j++) {
      const [[d, v], [e, y]] = [pts[j]!, pts[j + 1]!];
      const q: [Pt, Pt, Pt, Pt] = [[u, v, -d], [u, y, -e], [u, top, -e], [u, top, -d]];
      fr.quad(...(s > 0 ? q : ([q[1], q[0], q[3], q[2]] as [Pt, Pt, Pt, Pt])), m.skin);
    }
  });
};

/** The girders under the hall's floor. */
const floorBeams = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { u0, u1, back, hall } = p;
  const paint = darker(m.skin);
  if (fr.full) {
    for (const u of p.piers.slice(1, -1)) bearBox(fr, "beam", u - PIER / 2, u + PIER / 2, hall - 0.6, hall, back + DEEP, FRONT - DEEP, paint, "lrd");
    for (const w of steps(back, FRONT, Math.ceil((FRONT - back) / 2.9)).slice(1, -1)) bearBox(fr, "beam", u0 + 0.05, u1 - 0.05, hall - 0.5, hall, w - 0.2, w + 0.2, paint, "dfb");
    return;
  }
  const under = (a: number, b: number, c: number, d: number, v: number): void => fr.bears("beam", () => fr.quad([a, v, c], [b, v, c], [b, v, d], [a, v, d], paint));
  for (const w of steps(back + 0.15, FRONT, Math.ceil((FRONT - back) / 3)).slice(0, -1)) under(u0, u1, w - 0.2, w + 0.2, hall - 0.08);
  for (const u of p.piers.slice(1, -1)) under(u - 0.25, u + 0.25, back, FRONT - DEEP, hall - 0.12);
};

/** The council's hall, one room behind both arches' whole outline: `n` cuts of its vault to a field. */
const fields = (p: Plan, i: number, n: number): { readonly look: PaneLook; readonly panes: readonly Pt[][] } => {
  const [a, b] = opening(p, i);
  const { mid, r, high, foot } = vault(p, a, b);
  const top = foot + high;
  const v0 = 0.35;
  const spring = top - r;
  const panes = [-1, 0, 1].map((k) => {
    const [x, y] = [mid + (k - 0.5) * ((2 * r) / 3), mid + (k + 0.5) * ((2 * r) / 3)];
    const turn = (u: number): number => Math.acos(Math.max(-1, Math.min(1, (u - mid) / r)));
    const arc = steps(turn(y), turn(x), n).map((t): Pt => [mid + Math.cos(t) * r, spring + Math.sin(t) * r, PANE]);
    return [[x, v0, PANE], [y, v0, PANE], ...arc] as Pt[];
  });
  return { look: { shape: "arch", room: "office", between: [a, b], floor: 0, seed: 12 + i, bars: 2, transom: true, rail: true, of: { mid, half: r, v0, v1: top } }, panes };
};

/** The heart behind an outer arch: three fields of glass up into the vault, each its own light, and that light on the piers' cheeks. */
const hallBehind = (fr: SuperFrame, p: Plan, i: number): void => {
  const [a, b] = opening(p, i);
  const { foot } = vault(p, a, b);
  const { look, panes } = fields(p, i, 4);
  const lights = i ? [[AMBER, 0.95], [CREAM, 1], [HONEY, 0.85]] as const : [[CREAM, 1], [HONEY, 0.9], [AMBER, 0.95]] as const;
  panes.forEach((pts, k) => litPane(fr, COUNCIL_HALL, pts, { color: lights[k]![0], strength: lights[k]![1] }, look));
  bloomStrip(fr, [b, fr.bed + 0.03, PANE + 0.1], [a, fr.bed + 0.03, PANE + 0.1], [a, fr.bed + 0.03, FRONT + 1.4], [b, fr.bed + 0.03, FRONT + 1.4], HONEY, 0.55);
  // Up one cheek, over under the vault and down the other: from the street the arch's own thickness stood black round the glass.
  const { mid, r, high } = vault(p, a, b);
  const round: readonly (readonly [number, number])[] = [[a + 0.02, 0.3], ...steps(Math.PI, 0, CUTS.full).map((t) => [mid + Math.cos(t) * (r - 0.02), foot + Math.sin(t) * (high - 0.02)] as const), [b - 0.02, 0.3]];
  for (let j = 0; j + 1 < round.length; j++) {
    const [[u, v], [x, y]] = [round[j]!, round[j + 1]!];
    bloomStrip(fr, [u, v, PANE + 0.05], [x, y, PANE + 0.05], [x, y, FRONT], [u, v, FRONT], HONEY, 0.5);
  }
};

/** The surround of an outer arch, a hand and a half wide and lighter than its wall, from springing to springing. */
const surround = (fr: SuperFrame, m: SuperColors, p: Plan, i: number): void => {
  const { mid, r, high, foot } = vault(p, ...opening(p, i));
  const at = (t: number, d: number): Pt => [mid + Math.cos(t) * (r + d), foot + Math.sin(t) * (high + d), FRONT + 0.03];
  const cuts = steps(Math.PI, 0, CUTS.full);
  fr.part("surround");
  for (let j = 0; j + 1 < cuts.length; j++) fr.quad(at(cuts[j]!, 0), at(cuts[j + 1]!, 0), at(cuts[j + 1]!, 0.26), at(cuts[j]!, 0.26), lighter(m.steel));
};

/** The heart on a phone: one pane under each outer arch. */
const plainHall = (fr: SuperFrame, p: Plan, i: number): void => {
  const [a, b] = opening(p, i);
  const { mid, r, high, foot } = vault(p, a, b);
  const pts = [[a, 0.35, PANE], [b, 0.35, PANE], ...steps(0, Math.PI, 4).map((t): Pt => [mid + Math.cos(t) * r, foot + high - r + Math.sin(t) * r, PANE])] as Pt[];
  litPane(fr, COUNCIL_HALL, pts, { color: i ? AMBER : CREAM, strength: 0.95 }, fields(p, i, 1).look);
};

/** The neon round the middle arch, for the carp: the accent, weaker than the hall. */
const archNeon = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const [a, b] = opening(p, 1);
  const { mid, r, high, foot } = vault(p, a, b);
  const at = (t: number, d: number): Pt => [mid + Math.cos(t) * (r + d), foot + Math.sin(t) * (high + d), FRONT + 0.03];
  const cuts = steps(Math.PI, 0, 8);
  fr.part(ARCH_NEON);
  for (let j = 0; j < 8; j++) fr.quad(at(cuts[j]!, 0.06), at(cuts[j + 1]!, 0.06), at(cuts[j + 1]!, 0.15), at(cuts[j]!, 0.15), m.accent, { glow: 0.4 });
};

/** The wall in the light of the sky, more of it the higher: over the lamps' reach the plaster alone was as dark as the night behind it. */
const skylit = (c: Rgb, p: Plan) => (at: Pt): Rgb => scale(c, 1 + 0.25 * Math.max(0, Math.min(1, (at[1] - p.hall) / (p.eave - p.hall))));

/** A slit of the hall's wall: nobody ever saw what is behind it. */
const SLIT: PaneLook = { room: "shaft" };

/** The hall's side near: the front's pilasters and slits run on round it, by one blind arch as high as both its floors. */
const sideWall = (fr: SuperFrame, m: SuperColors, p: Plan, u: number, s: number): void => {
  const { back, hall: v0, eave } = p;
  const [c, half, x] = [(back + FRONT) / 2, 1.45, u + s * 0.03];
  fr.part("wall").quad(...sideOn(u, s, back, FRONT, v0, eave), skylit(m.skin, p));
  const foot = eave - 1.1 - half;
  const arc = steps(0, Math.PI, 6).map((a): Pt => [x, foot + Math.sin(a) * half, c - s * Math.cos(a) * half]);
  fr.part("blind arch").fan([[x, v0 + 1, c + s * half], [x, v0 + 1, c - s * half], ...arc], darker(m.skin));
  darkPane(fr, sideOn(u + s * 0.05, s, c - 0.2, c + 0.2, v0 + 1.6, eave - 1.9), SLIT);
  fr.part("pilaster");
  const half2 = (FRONT - back) / 2;
  for (const d of [-half2 + 0.14, -half - 0.3, half + 0.3, half2 - 0.14]) fr.quad(...sideOn(u + s * 0.04, s, c + d - 0.13, c + d + 0.13, v0, eave - 0.4), skylit(m.steel, p));
  const slit = (half2 + half + 0.16) / 2;
  for (const d of [-slit, slit]) darkPane(fr, sideOn(x, s, c + d - 0.17, c + d + 0.17, v0 + 1.1, eave - 1.2), SLIT);
};

/** The line's light on a pier: bright in its middle and nothing at its edges, for a patch as wide as the pier reads as paint. */
const pierLight = (fr: SuperFrame, u: number, hall: number, color: Rgb): void => {
  const at = (x: number, y: number): Pt => [u + (x * PIER) / 2, hall - y, FRONT + 0.02];
  fr.part("bloom").bloom([at(-1, 5), at(0, 5), at(0, 0.6), at(-1, 0.6)], color, [0, 0, 0.32, 0]);
  fr.bloom([at(1, 5), at(1, 0.6), at(0, 0.6), at(0, 5)], color, [0, 0, 0.32, 0]);
};

/** The sky's cold line on the hall's two front edges, its cornice, its pinnacles and its ridge: it parts the mass from a night darker than it. */
const outline = (fr: SuperFrame, p: Plan): void => {
  const { u0, u1, c, hall: v0, eave, rise } = p;
  for (const s of [-1, 1]) {
    const u = (s > 0 ? u1 : u0) - s * 0.06;
    rim(fr, u, v0 + 0.35, u, eave - 0.4, FRONT + 0.24, 0.5, 0.06);
    const [x, y] = [(s > 0 ? u1 : u0) - s * 0.05, eave];
    rim(fr, x, y, x, y + 1.1, FRONT + 0.42, 0.5, 0.06);
    // Up the pinnacle's outer edge to its tip.
    const [w, tip]: [number, Pt] = [FRONT + 0.46, [(s > 0 ? u1 : u0) - s * 0.4, eave + 2.5, FRONT + 0.07]];
    fr.fan(s > 0 ? [[x - 0.06, y + 1.1, w], [x + 0.03, y + 1.1, w], tip] : [[x - 0.03, y + 1.1, w], [x + 0.06, y + 1.1, w], tip], COLD, { glow: 0.5 });
  }
  rim(fr, u0, eave - 0.05, u1, eave - 0.05, FRONT + 0.52, 0.34);
  const half = Math.min(3.1, (u1 - u0) * 0.2) * 0.45;
  rim(fr, c - half, rise - 0.12, c + half, rise - 0.12, (FRONT - 1.4 + p.back + 1.2) / 2 + 0.06, 0.5, 0.06);
};

/** The hall over the arches: its walls, pilasters, dark slits, cornice and railing. */
const hall = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { u0, u1, back, hall: v0, eave } = p;
  fr.layer(u0, u1, back, FRONT, v0, eave);
  fr.part("wall").box(u0, u1, v0, eave, back, FRONT, skylit(m.skin, p), fr.far ? "ft" : "ftd");
  for (const [u, s] of [[u1, 1], [u0, -1]] as const) {
    if (fr.full) sideWall(fr, m, p, u, s);
    else fr.wall([u, s > 0 ? FRONT : back], [u, s > 0 ? back : FRONT], v0, eave, skylit(m.skin, p), 1.6);
  }
  fr.part("cornice").box(u0, u1, eave - 0.4, eave, back, FRONT + 0.5, m.steel, fr.full ? "flrtd" : "f");
  // Honey, not the accent: from the street it runs on right behind the pink neon of the house's own gable (P3a-2).
  neonLine(fr, u0, u1, eave - 0.26, FRONT + 0.52, HONEY, 0.4);
  if (!fr.full) return;
  fr.wall([u1, back], [u0, back], v0, eave, m.skin, 2, 2);
  fr.part("cornice").box(u0, u1, v0 - 0.05, v0 + 0.35, FRONT, FRONT + 0.4, m.steel, "flrtd");
  const [n, r] = [12, lanternAxis(p).r];
  const q = (u1 - u0) / n;
  fr.part("pilaster");
  for (const u of steps(u0, u1, n)) if (Math.abs(u - p.c) >= r + 0.4) fr.box(Math.max(u0, u - 0.13), Math.min(u1, u + 0.13), v0 + 0.4, eave - 0.4, FRONT, FRONT + 0.22, skylit(m.steel, p), "flr");
  for (let i = 0; i < n; i++) {
    const u = u0 + q * (i + 0.5);
    if (Math.abs(u - p.c) >= r + 0.6) darkPane(fr, upright(u - 0.17, u + 0.17, v0 + 1.1, eave - 1.2, FRONT + 0.03), SLIT);
  }
  railing(fr, [[u0 + 0.2, back + 0.3], [u0 + 0.2, FRONT + 0.35], [u1 - 0.2, FRONT + 0.35], [u1 - 0.2, back + 0.3]], eave, m, { high: 0.9, step: 2.4 });
};

/** On the hall's roof: pinnacles in the corners and a narrow house under a steep roof. */
const attic = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { u0, u1, c, back, eave, rise } = p;
  if (!fr.far) for (const u of [u0 + 0.4, u1 - 0.4]) for (const w of fr.full ? [FRONT + 0.05, back + 0.4] : [FRONT + 0.05]) pinnacle(fr, m, u, w, eave, u < c);
  const [half, near, far, top] = [Math.min(3.1, (u1 - u0) * 0.2), FRONT - 1.4, back + 1.2, eave + 1.75];
  fr.layer(c - half, c + half, far, near, eave, top);
  fr.part("wall").box(c - half, c + half, eave, top, far, near, skylit(m.skin, p), fr.full ? "fblr" : "flr");
  if (fr.full) {
    const q = (half * 2 - 0.5) / 4;
    for (let i = 0; i < 4; i++) darkPane(fr, upright(c - half + 0.3 + i * q, c - half + 0.1 + (i + 1) * q, eave + 0.4, eave + 1.4, near + 0.03), { floor: eave, seed: 5 + i, bars: 1 });
  }
  const [e, mid, peak] = [0.3, (near + far) / 2, rise - 0.12];
  const [a, b, d, f]: Pt[] = [[c - half - e, top, near + e], [c + half + e, top, near + e], [c + half + e, top, far - e], [c - half - e, top, far - e]] as Pt[];
  const [s, t]: Pt[] = [[c - half * 0.45, peak, mid], [c + half * 0.45, peak, mid]];
  fr.part("roof").quad(a!, b!, t!, s!, patina(m.steel, 0.5));
  fr.quad(d!, f!, s!, t!, patina(m.steel, 0.5));
  fr.fan([b!, d!, t!], patina(m.steel, 0.4));
  fr.fan([f!, a!, s!], patina(m.steel, 0.4));
};

const pinnacle = (fr: SuperFrame, m: SuperColors, u: number, w: number, v: number, left: boolean): void => {
  fr.part("pinnacle");
  if (fr.full) fr.box(u - 0.35, u + 0.35, v, v + 1.1, w - 0.35, w + 0.35, m.skin, "fblr");
  const y = v + (fr.full ? 1.1 : 0);
  const foot = ([[-1, 1], [1, 1], [1, -1], [-1, -1]] as const).map(([a, b]): Pt => [u + a * 0.39, y, w + b * 0.39]);
  for (let i = 0; i < 4; i++) if (fr.full || i === 0 || i === (left ? 3 : 1)) fr.fan([foot[i]!, foot[(i + 1) % 4]!, [u, v + 2.5, w]], m.steel);
};

export const akwedukt: SuperKind<AkweduktSize> = {
  type: "akwedukt",
  heart: () => COUNCIL_HALL,
  lesser: [COUNCIL_WINDOW],
  draw: (fr, m, o) => {
    const p = planOf(o);
    piers(fr, m, p);
    if (!fr.far) for (const i of [0, ARCHES - 1]) (fr.full ? hallBehind : plainHall)(fr, p, i);
    arches(fr, m, p);
    if (!fr.far) floorBeams(fr, m, p);
    hall(fr, m, p);
    councilLantern(fr, m, p, COUNCIL_WINDOW);
    attic(fr, m, p);
    if (!fr.full) return;
    for (const i of [0, ARCHES - 1]) surround(fr, m, p, i);
    archNeon(fr, m, p);
    // The line's own light down the piers' faces.
    for (const u of p.piers) pierLight(fr, u, p.hall, m.accent);
    outline(fr, p);
    mast(fr, p.u0 + 1.6, FRONT - 0.6, p.eave, 7);
    mast(fr, p.u1 - 1.8, FRONT - 0.6, p.eave, 5);
    ties(fr, m, { up: { u: p.piers[1]! + PIER / 2 + 0.5, w: p.back + 3.4, v: p.hall - 1, by: "ladder" }, pipes: [p.piers[2]! + PIER / 2 + 0.1, FRONT - 0.3, p.hall - 0.4], coolers: [[p.piers[0]! + 1.4, 0, FRONT - 2.4], [p.piers[0]! + 2.4, 0, FRONT - 2.4]] });
    washing(fr, p.piers[2]! + PIER / 2 + 0.2, p.piers[3]! - PIER / 2 - 0.2, 2.2, FRONT - 0.9);
  },
  envelope: () => ({ adWall: null, roofPad: null }),
};
