import { AMBER, COLD, CREAM, DARK, GRIMY, HONEY, type SuperColors, darker } from "../colors";
import { type Level, type Pt, type Rgb, type SuperFrame, scale, steps } from "../frame";
import { bar, bloomStrip, darkPane, lamp, litPane, neonLine, person, plant, rim, sideOn } from "../glow";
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

const BAYS = 4;
/** The heart behind an outer arch: four panes up to the vault, bars, hanging lamps, people at the rail, light on the piers' cheeks. */
const hallBehind = (fr: SuperFrame, p: Plan, i: number): void => {
  const [a, b] = opening(p, i);
  const { mid, r, high, foot } = vault(p, a, b);
  const right = i > 0;
  const arc = (u: number): number => foot + high * Math.sqrt(Math.max(0, 1 - ((u - mid) / r) ** 2)) - 0.05;
  const tones = [CREAM, AMBER, HONEY, CREAM];
  for (let j = 0; j < BAYS; j++) {
    const [x, y, q] = [a + ((b - a) * j) / BAYS + 0.05, a + ((b - a) * (j + 1)) / BAYS - 0.05, j + (right ? 1 : 0)];
    const grimy = (q + (right ? 1 : 0)) % 4 === 3;
    const strength = grimy ? 0.75 : [1, 0.88, 0.95, 0.8][q % 4]!;
    litPane(fr, COUNCIL_HALL, [[x, 0.35, PANE], [y, 0.35, PANE], [y, foot, PANE], [x, foot, PANE]], { color: grimy ? GRIMY : tones[q % 4]!, strength, floor: 0.46 }, [0.35, foot + high * 0.7]);
    litPane(fr, COUNCIL_HALL, [[x, foot + 0.1, PANE], [y, foot + 0.1, PANE], [y, Math.max(foot + 0.12, arc(y)), PANE], [x, Math.max(foot + 0.12, arc(x)), PANE]], { color: tones[(q + 1) % 4]!, strength: strength * 0.85, floor: 1 });
  }
  bar(fr, a, b, 2.35, 2.43, PANE + 0.02);
  for (let j = 0; j < 3; j++) {
    const [u, v] = [a + ((b - a) * (j + 0.5)) / 3, foot + 0.3 - (j % 2) * 0.5];
    bar(fr, u - 0.015, u + 0.015, v + 0.1, foot + high * 0.75, PANE + 0.03);
    lamp(fr, (x, y) => [u + x, v + y, PANE + 0.04], 0.17);
  }
  const on = (u: number) => (x: number, y: number): Pt => [u + x, 0.4 + y, PANE + 0.05];
  person(fr, on(mid - 0.9), { pose: "lean", high: 1.75 });
  if (!right) {
    person(fr, on(mid + 0.1), { pose: "cup", high: 1.62, mirror: true });
    person(fr, on(mid + 1.25), { pose: "bend" });
  }
  plant(fr, right ? mid + 1.2 : a + 0.6, 0.4, PANE + 0.05, 1.6);
  bloomStrip(fr, [a, fr.bed + 0.03, PANE + 0.1], [b, fr.bed + 0.03, PANE + 0.1], [b, fr.bed + 0.03, FRONT + 1.4], [a, fr.bed + 0.03, FRONT + 1.4], HONEY, 0.55);
  for (const [u, s] of [[a, 1], [b, -1]] as const) bloomStrip(fr, [u + s * 0.02, 0.3, PANE + 0.05], [u + s * 0.02, foot, PANE + 0.05], [u + s * 0.02, foot, FRONT], [u + s * 0.02, 0.3, FRONT], HONEY, 0.5);
};

/** The heart on a phone: one pane under each outer arch. */
const plainHall = (fr: SuperFrame, p: Plan, i: number): void => {
  const [a, b] = opening(p, i);
  const { mid, high, foot } = vault(p, a, b);
  litPane(fr, COUNCIL_HALL, [[a, 0.3, PANE], [b, 0.3, PANE], [b, foot, PANE], [mid, foot + high * 0.92, PANE], [a, foot, PANE]], { color: i ? AMBER : CREAM, strength: 0.95, floor: 0.4 }, [0, foot + high]);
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
const skylit = (c: Rgb, p: Plan) => (at: Pt): Rgb => scale(c, 1.4 + 0.9 * Math.max(0, Math.min(1, (at[1] - p.hall) / (p.eave - p.hall))));

/** The hall's side near: the front's pilasters and slits run on round it, by one blind arch as high as both its floors. */
const sideWall = (fr: SuperFrame, m: SuperColors, p: Plan, u: number, s: number): void => {
  const { back, hall: v0, eave } = p;
  const [c, half, x] = [(back + FRONT) / 2, 1.45, u + s * 0.03];
  fr.part("wall").quad(...sideOn(u, s, back, FRONT, v0, eave), skylit(m.skin, p));
  const foot = eave - 1.1 - half;
  const arc = steps(0, Math.PI, 6).map((a): Pt => [x, foot + Math.sin(a) * half, c - s * Math.cos(a) * half]);
  fr.part("blind arch").fan([[x, v0 + 1, c + s * half], [x, v0 + 1, c - s * half], ...arc], darker(m.skin));
  fr.part("dark pane").quad(...sideOn(u + s * 0.05, s, c - 0.2, c + 0.2, v0 + 1.6, eave - 1.9), DARK);
  fr.part("pilaster");
  const half2 = (FRONT - back) / 2;
  for (const d of [-half2 + 0.14, -half - 0.3, half + 0.3, half2 - 0.14]) fr.quad(...sideOn(u + s * 0.04, s, c + d - 0.13, c + d + 0.13, v0, eave - 0.4), skylit(m.steel, p));
  const slit = (half2 + half + 0.16) / 2;
  fr.part("dark pane");
  for (const d of [-slit, slit]) fr.quad(...sideOn(x, s, c + d - 0.17, c + d + 0.17, v0 + 1.1, eave - 1.2), DARK);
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
  fr.part("dark pane");
  for (let i = 0; i < n; i++) {
    const u = u0 + q * (i + 0.5);
    if (Math.abs(u - p.c) >= r + 0.6) darkPane(fr, u - 0.17, u + 0.17, v0 + 1.1, eave - 1.2, FRONT + 0.03);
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
    fr.part("dark pane");
    const q = (half * 2 - 0.5) / 4;
    for (let i = 0; i < 4; i++) darkPane(fr, c - half + 0.3 + i * q, c - half + 0.1 + (i + 1) * q, eave + 0.4, eave + 1.4, near + 0.03);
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
    archNeon(fr, m, p);
    outline(fr, p);
    mast(fr, p.u0 + 1.6, FRONT - 0.6, p.eave, 7);
    mast(fr, p.u1 - 1.8, FRONT - 0.6, p.eave, 5);
    ties(fr, m, { up: { u: p.piers[1]! + PIER / 2 + 0.5, w: p.back + 3.4, v: p.hall - 1, by: "ladder" }, pipes: [p.piers[2]! + PIER / 2 + 0.1, FRONT - 0.3, p.hall - 0.4], coolers: [[p.piers[0]! + 1.4, 0, FRONT - 2.4], [p.piers[0]! + 2.4, 0, FRONT - 2.4]] });
    washing(fr, p.piers[2]! + PIER / 2 + 0.2, p.piers[3]! - PIER / 2 - 0.2, 2.2, FRONT - 0.9);
  },
  envelope: () => ({ adWall: null, roofPad: null }),
};
