import { CREAM, CYAN, DARK, GRIMY, HONEY, type SuperColors, darker } from "../colors";
import { type Pt, type Rgb, type SuperFrame, mix, scale, steps } from "../frame";
import { bar, bloomStrip, lamp, litPane, neonLine, person, sideOn, upright } from "../glow";
import { chimney, footing, girder, post, ties } from "../parts";
import { type SuperKind, type SuperSize, storeysOf } from "./kind";

/** The workshop (ADR-0143, P3b), 2–3 storeys: a glazed hall under a saw-tooth roof, a crane by its right edge; the third storey lifts it on an open frame for the carts. */

export interface WarsztatSize extends SuperSize {
  /** Where it starts and ends along the front, when not half a metre in. */
  readonly span?: readonly [number, number];
}

export const HALL = "hall";
export const SHEDS = "sheds";

/** The hall's front behind the street wall's face, its height, the crane's reach over the street (m). */
const FRONT = -1.4;
const HIGH = 2.6;
const REACH = 0.9;

interface Plan {
  readonly u0: number;
  readonly u1: number;
  readonly depth: number;
  readonly v: number;
  readonly eave: number;
  readonly top: number;
  readonly teeth: number;
  /** A tooth's width. */
  readonly k: number;
  readonly open: boolean;
}
const planOf = (fr: SuperFrame, o: WarsztatSize): Plan => {
  const [u0, u1] = o.span ?? [0.5, fr.length - 0.5];
  const more = storeysOf(o) - 2;
  const v = 0.7 + more * 2.95;
  const teeth = Math.min(fr.full ? 6 : 5, Math.max(2, Math.round((u1 - u0) / 2.5)));
  return { u0, u1, depth: Math.min(o.depth, 10), v, eave: v + HIGH, top: o.rise - 0.8, teeth, k: (u1 - u0) / teeth, open: more > 0 };
};

/** The frame under it: posts and girders in the teeth's axes, or a dark footing where it stands low and nobody sees under it. */
const base = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { u0, u1, depth, v } = p;
  if (fr.far || (!fr.full && !p.open)) return footing(fr, u0, u1, v - 0.05, -depth, FRONT, fr.far ? "f" : "flr");
  const axes = steps(u0, u1, fr.full ? p.teeth : Math.ceil((u1 - u0) / 3.2));
  for (const a of axes) {
    const u = Math.min(u1 - 0.12, Math.max(u0 + 0.12, a));
    for (const w of fr.full ? [FRONT - 0.15, -depth / 2, -depth + 0.3] : [FRONT - 0.15, -depth + 0.3]) post(fr, u, w, 0, v - 0.3, m, 0.24, fr.full ? "fblr" : w > -3 ? "fr" : "f");
    girder(fr, u, v - 0.05, -depth, FRONT, m, 0.25, 0.24, fr.full ? "lrdf" : "lr");
  }
  if (!p.open || !fr.full) return;
  fr.part("tie").beam([axes[0]! + 0.1, 0.1, FRONT - 0.15], [axes[1]!, v - 0.3, FRONT - 0.15], 0.09, 0.09, m.steel);
  fr.beam([axes.at(-1)! - 0.1, 0.1, FRONT - 0.15], [axes.at(-2)!, v - 0.3, FRONT - 0.15], 0.09, 0.09, m.steel);
};

/** A field of the hall: its light and how far its blind is down. */
interface Field { readonly color: Rgb; readonly strength: number; readonly blind: number }
const fields = (warm: Rgb): readonly Field[] => [
  { color: CREAM, strength: 0.95, blind: 0 }, { color: warm, strength: 1, blind: 0 }, { color: GRIMY, strength: 0.6, blind: 0.9 },
  { color: HONEY, strength: 0.8, blind: 0 }, { color: CREAM, strength: 0.85, blind: 0.5 }, { color: HONEY, strength: 0.6, blind: 0 },
];

/** The heart: one glazed hall between pilasters. */
const hall = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { u0, u1, v, eave } = p;
  const n = fr.far ? Math.min(p.teeth, 4) : p.teeth;
  const q = (u1 - u0) / n;
  const w = FRONT + 0.04;
  for (let i = 0; i < n; i++) {
    const [a, b, foot, head] = [u0 + q * i + 0.14, u0 + q * (i + 1) - 0.14, v + 0.3, eave - 0.3];
    const { color, strength, blind } = fields(m.warm)[i % 6]!;
    if (fr.far) {
      if (i % 2 === 0) litPane(fr, HALL, upright(a, b, foot, head, w), { color: m.warm, strength: 0.7, floor: 1 });
      continue;
    }
    const sill = head - (fr.full ? blind : 0);
    litPane(fr, HALL, upright(a, b, foot, sill, w), { color, strength, floor: 0.4 }, [foot, head]);
    if (!fr.full) continue;
    if (blind) fr.part("blind").quad(...upright(a, b, sill, head, w), darker(m.steel));
    for (const t of i % 2 ? [0.36, 0.7] : [0.5]) bar(fr, a + (b - a) * t - 0.03, a + (b - a) * t + 0.03, foot, sill, w + 0.02);
    bar(fr, a, b, foot + 1.05, foot + 1.11, w + 0.02);
  }
  if (fr.full) crew(fr, p, q);
};

const crew = (fr: SuperFrame, { u0, u1, v, open }: Plan, q: number): void => {
  const w = FRONT + 0.075;
  const on = (u: number, y0: number) => (x: number, y: number): Pt => [u + x, y0 + y, w];
  person(fr, on(u0 + q * 0.45, v + 0.3), { pose: "bend", high: 1.6 });
  person(fr, on(u0 + q * 1.62, v + 0.3), { pose: "lean", high: 1.72, mirror: true });
  fr.part("cart").fan([[u0 + q * 1.12, v + 0.3, w], [u0 + q * 1.45, v + 0.3, w], [u0 + q * 1.45, v + 0.95, w], [u0 + q * 1.2, v + 1.05, w]], [0.05, 0.04, 0.06]);
  lamp(fr, on(u0 + q * 0.7, v + 1.9));
  lamp(fr, on(u0 + q * 1.35, v + 1.75), 0.1);
  bloomStrip(fr, [u0, v, FRONT + 0.17], [u1, v, FRONT + 0.17], [u1, v - 0.7, FRONT + 0.17], [u0, v - 0.7, FRONT + 0.17], HONEY, 0.2);
  if (!open) bloomStrip(fr, [u0, v, FRONT], [u1, v, FRONT], [u1, 0.12, -0.1], [u0, 0.12, -0.1], HONEY, 0.34);
};

/** The panes of one tooth, weaker than the hall's: a slope of glass from its foot at `a` up to its ridge at `c`. */
const toothPanes = (fr: SuperFrame, m: SuperColors, p: Plan, i: number, a: number, c: number): void => {
  const n = fr.full ? 3 : 1;
  const [x0, x1, w] = [a + p.k * 0.16, c - 0.16, FRONT + 0.03];
  const under = (u: number): number => p.eave + ((u - a) / p.k) * (p.top - p.eave) - 0.2;
  const tones = [CREAM, m.warm, HONEY];
  for (let j = 0; j < n; j++) {
    const [b, d, foot] = [x0 + ((x1 - x0) * j) / n + 0.04, x0 + ((x1 - x0) * (j + 1)) / n - 0.04, p.eave + 0.12];
    const pts: Pt[] = [[b, foot, w], [d, foot, w], [d, under(d), w]];
    if (under(b) > foot + 0.1) pts.push([b, under(b), w]);
    litPane(fr, SHEDS, pts, { color: i === 1 && j === 1 ? CYAN : tones[(i + j) % 3]!, strength: [0.75, 0.55, 0.4][(i * 2 + j) % 3]!, floor: 0.55 }, [p.eave, p.top]);
  }
};

const saw = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { depth, eave, top, teeth, k } = p;
  for (let i = 0; i < teeth; i++) {
    const [a, c] = [p.u0 + k * i, p.u0 + k * (i + 1)];
    fr.part("saw roof").fan([[a, eave, FRONT], [c, eave, FRONT], [c, top, FRONT]], m.skin);
    if (!fr.far) toothPanes(fr, m, p, i, a, c);
    fr.part("saw roof").quad([a - 0.05, eave + 0.05, FRONT + 0.25], [c + 0.05, top + 0.05, FRONT + 0.25], [c + 0.05, top + 0.05, -depth], [a - 0.05, eave + 0.05, -depth], mix(m.steel, DARK, 0.5));
    if (!fr.far || i === teeth - 1) fr.quad(...sideOn(c, 1, -depth, FRONT, eave, top), DARK);
    if (!fr.full) continue;
    fr.fan([[c, eave, -depth], [a, eave, -depth], [c, top, -depth]], m.skin);
    for (let j = 0; j < 3; j++) {
      const w1 = FRONT - 0.3 - ((depth - 2.2) * j) / 3;
      litPane(fr, SHEDS, sideOn(c + 0.03, 1, w1 - (depth - 2.2) / 3 + 0.15, w1, eave + 0.3, top - 0.2), { color: [m.warm, CREAM, HONEY][j]!, strength: 0.6 - 0.15 * j, floor: 1 });
    }
  }
};

/** The crane by the right edge, clear of the panes: a beam out over the street with its hook. */
const crane = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const [u, v] = [p.u0 + p.k * (p.teeth - 0.12), p.eave - 0.35];
  const paint = scale(m.accent, 0.5);
  fr.bears("crane", () => {
    fr.box(u - 0.12, u + 0.12, v, v + 0.3, fr.full ? -p.depth + 1 : FRONT, REACH, paint, "flrd");
  });
  fr.bears("strut", () => fr.beam([u, v, -0.1], [u, p.v + 0.3, FRONT + 0.02], 0.13, 0.13, m.steel));
  if (!fr.full) return;
  fr.part("hook").box(u - 0.28, u + 0.28, v - 0.42, v - 0.02, 0.1, 0.6, m.steel, "flrd");
  fr.box(u - 0.025, u + 0.025, v - 1.6, v - 0.4, 0.33, 0.38, DARK, "flr");
  fr.box(u - 0.16, u + 0.16, v - 1.85, v - 1.6, 0.24, 0.48, DARK, "flrd");
};

export const warsztat: SuperKind<WarsztatSize> = {
  type: "warsztat",
  heart: () => HALL,
  lesser: [SHEDS],
  draw: (fr, m, o) => {
    const p = planOf(fr, o);
    const { u0, u1, depth, v, eave } = p;
    base(fr, m, p);
    fr.layer(u0, u1, -depth, FRONT, v - 0.05, eave);
    fr.part("wall").box(u0, u1, v - 0.05, eave, -depth, FRONT, m.skin, fr.far ? "flr" : "fblrd");
    hall(fr, m, p);
    if (fr.full) {
      fr.part("pilaster");
      for (const u of steps(u0, u1, p.teeth)) fr.box(u - 0.1, u + 0.1, v, eave, FRONT, FRONT + 0.16, m.steel, "flr");
      fr.box(u0 - 0.1, u1 + 0.1, eave - 0.22, eave, FRONT, FRONT + 0.2, m.steel, "fd");
    }
    saw(fr, m, p);
    if (fr.far) return;
    crane(fr, m, p);
    neonLine(fr, u0, u1, v, FRONT + 0.18, m.accent);
    chimney(fr, u0 + 0.55, -3.2, eave - 0.5, o.rise - 0.02, 0.28);
    if (fr.full) chimney(fr, u0 + 1.2, -3.4, eave - 0.5, o.rise - 0.4, 0.2);
    ties(fr, m, { up: { u: u1 - 1.2, w: -depth, v: 0.9, by: "ladder" }, pipes: [u0 + 0.3, FRONT + 0.05, v + 0.6], coolers: [[u1 - 0.8, eave - 2.4, FRONT + 0.55]] });
  },
  envelope: () => ({ adWall: null, roofPad: null }),
};
