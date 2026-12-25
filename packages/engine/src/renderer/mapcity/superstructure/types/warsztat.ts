import { CREAM, CYAN, DARK, GRIMY, HONEY, type SuperColors, darker } from "../colors";
import { type Rgb, type SuperFrame, mix, scale, steps } from "../frame";
import { type PaneLook, bloomStrip, darkPane, litPane, neonLine, sideOn, upright } from "../glow";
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

/** The one hall behind the fields: its machines, its lamps and its crew from end to end. */
const roomOf = ({ u0, u1, v }: Plan): PaneLook => ({ room: "works", between: [u0, u1], floor: v, seed: 6, transom: true });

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
      if (i % 2 === 0) litPane(fr, HALL, upright(a, b, foot, head, w), { color: m.warm, strength: 0.7 }, roomOf(p));
      continue;
    }
    const sill = head - (fr.full ? blind : 0);
    litPane(fr, HALL, upright(a, b, foot, sill, w), { color, strength }, { ...roomOf(p), bars: i % 2 ? 2 : 1, of: { mid: (a + b) / 2, half: (b - a) / 2, v0: foot, v1: head } });
    if (!fr.full) continue;
    if (blind) fr.part("blind").quad(...upright(a, b, sill, head, w), darker(m.steel));
  }
  if (fr.full) spill(fr, p);
};

/** The hall's light on the wall under it, and down on the roof where the workshop stands low. */
const spill = (fr: SuperFrame, { u0, u1, v, open }: Plan): void => {
  bloomStrip(fr, [u1, v, FRONT + 0.17], [u0, v, FRONT + 0.17], [u0, v - 0.7, FRONT + 0.17], [u1, v - 0.7, FRONT + 0.17], HONEY, 0.2);
  if (!open) bloomStrip(fr, [u1, v, FRONT], [u0, v, FRONT], [u0, 0.12, -0.1], [u1, 0.12, -0.1], HONEY, 0.34);
};

/** The glass of one tooth, weaker than the hall's: from its foot at `a` up its slope to the ridge at `c`, over the roof's own room. */
const toothPane = (fr: SuperFrame, m: SuperColors, p: Plan, i: number, a: number, c: number): void => {
  const foot = p.eave + 0.12;
  const over = (v: number): number => a + ((v + 0.2 - p.eave) / (p.top - p.eave)) * p.k;
  const [x0, x1, w] = [over(foot), c - 0.16, FRONT + 0.03];
  const head = p.eave + ((x1 - a) / p.k) * (p.top - p.eave) - 0.2;
  litPane(fr, SHEDS, [[x0, foot, w], [x1, foot, w], [x1, head, w]], { color: [CREAM, CYAN, m.warm][i % 3]!, strength: [0.7, 0.55, 0.45][i % 3]! }, { shape: "tooth", room: "works", between: [p.u0, p.u1], floor: p.eave - 1, seed: 7, bars: fr.full ? 2 : 1 });
};

const saw = (fr: SuperFrame, m: SuperColors, p: Plan): void => {
  const { depth, eave, top, teeth, k } = p;
  for (let i = 0; i < teeth; i++) {
    const [a, c] = [p.u0 + k * i, p.u0 + k * (i + 1)];
    fr.part("saw roof").fan([[a, eave, FRONT], [c, eave, FRONT], [c, top, FRONT]], m.skin);
    if (!fr.far) toothPane(fr, m, p, i, a, c);
    fr.part("saw roof").quad([a - 0.05, eave + 0.05, FRONT + 0.25], [c + 0.05, top + 0.05, FRONT + 0.25], [c + 0.05, top + 0.05, -depth], [a - 0.05, eave + 0.05, -depth], mix(m.steel, DARK, 0.5));
    if (!fr.far || i === teeth - 1) fr.quad(...sideOn(c, 1, -depth, FRONT, eave, top), DARK);
    if (!fr.full) continue;
    fr.fan([[c, eave, -depth], [a, eave, -depth], [c, top, -depth]], m.skin);
    for (let j = 0; j < 3; j++) {
      const w1 = FRONT - 0.3 - ((depth - 2.2) * j) / 3;
      litPane(fr, SHEDS, sideOn(c + 0.03, 1, w1 - (depth - 2.2) / 3 + 0.15, w1, eave + 0.3, top - 0.2), { color: [m.warm, CREAM, HONEY][j]!, strength: 0.6 - 0.15 * j }, { room: "works", floor: eave - 1, seed: 8 + j, bars: 2 });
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
      // One sill along the whole front, and on its bare sides a rib and a row of dark windows.
      fr.part("sill").box(u0, u1, v + 0.2, v + 0.3, FRONT, FRONT + 0.14, m.steel, "ft");
      for (const [u, s] of [[u1, 1], [u0, -1]] as const) for (const t of [0.28, 0.72]) {
        const w = FRONT - (FRONT + depth) * t;
        darkPane(fr, sideOn(u + s * 0.03, s, w - 0.8, w + 0.8, v + 0.95, eave - 0.45), { ...roomOf(p), between: [-depth, FRONT], seed: 10, bars: 2 });
      }
      fr.part("cornice").box(u0 - 0.1, u1 + 0.1, eave - 0.22, eave, FRONT, FRONT + 0.2, m.steel, "fd");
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
