import { AMBER, BLIND, CREAM, DARK, HONEY, type SuperColors, lighter } from "../colors";
import { type Pt, type Rgb, type SuperFrame, WHITE, mix } from "../frame";
import { type Light, type PaneLook, arched, bloomDisc, bloomStrip, litPane, neonLine, sideOn, upright } from "../glow";
import { bearBeam, bearBox, brass, deck, footing, mast, patina, railing, ties } from "../parts";
import { type SuperKind, type SuperSize, storeysOf } from "./kind";

/** The pigeon post (ADR-0143, P3b), 2–3 storeys: a tower of nests on four spread legs, its gallery at the foot the heart, a small lantern in the accent on top. */

export const PIGEON_GALLERY = "pigeon gallery";
export const LANTERN = "lantern";

/** Half the tower's side, its middle behind the street wall's face, and how far its deck reaches past it (m). */
const HALF = 1.75;
const AXIS = -3.9;
const LEDGE = 0.62;
/** Half the lantern's side. */
const TOP = 0.5;

const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;

interface Plan {
  readonly c: number;
  /** The deck, the tower's height, its rows of nests. */
  readonly v: number;
  readonly high: number;
  readonly rows: number;
}
const planOf = (length: number, o: SuperSize): Plan => {
  const more = storeysOf(o) - 2;
  return { c: length / 2, v: 1.75 + more * 0.9, high: 2.45 + more * 1.5, rows: more > 0 ? 5 : 3 };
};

/** The tower's own frame on its walls: posts in its corners, a band over the gallery and one under the eaves. */
const carcass = (fr: SuperFrame, m: SuperColors, { c, v, high }: Plan): void => {
  const [g, a, b, e] = [0.09, AXIS - HALF, AXIS + HALF, HALF];
  fr.part("pilaster");
  for (const s of [-1, 1]) fr.box(s < 0 ? c - e - g : c + e - 0.16, s < 0 ? c - e + 0.16 : c + e + g, v, v + high, b - 0.16, b + g, m.steel, "flr");
  fr.part("cornice").box(c - e - g, c + e + g, v + 1.8, v + 1.94, a, b + g + 0.05, lighter(m.steel), "flrtd");
  fr.box(c - e - g, c + e + g, v + high - 0.16, v + high, a, b + g + 0.05, m.steel, "flrd");
};

/** The legs, a frame of girders on them, two ties. */
const legs = (fr: SuperFrame, m: SuperColors, { c, v }: Plan): void => {
  const [e, r] = [HALF - 0.15, HALF + LEDGE];
  if (fr.far) return footing(fr, c - e, c + e, v - 0.2, AXIS - e, AXIS + e);
  for (const [x, y] of CORNERS) {
    if (fr.full) bearBeam(fr, "leg", [c + x * (HALF + 0.5), 0, AXIS + y * (HALF + 0.5)], [c + x * e, v - 0.2, AXIS + y * e], 0.24, 0.24, m.steel);
    else bearBox(fr, "leg", c + x * e - 0.12, c + x * e + 0.12, 0, v - 0.2, AXIS + y * e - 0.12, AXIS + y * e + 0.12, m.steel, y > 0 ? "flr" : "lr");
  }
  for (const y of [-1, 1]) bearBox(fr, "girder", c - r, c + r, v - 0.42, v - 0.2, AXIS + y * e - 0.12, AXIS + y * e + 0.12, m.steel, fr.full ? "fblrd" : "fd");
  if (!fr.full) return;
  for (const x of [-1, 1]) bearBox(fr, "girder", c + x * e - 0.12, c + x * e + 0.12, v - 0.42, v - 0.2, AXIS - r, AXIS + r, m.steel, "flrd");
  fr.part("tie");
  for (const s of [-1, 1]) fr.beam([c + s * (HALF + 0.42), 0.3, AXIS + HALF + 0.42], [c - s * e, v - 0.35, AXIS + e], 0.08, 0.08, m.steel);
};

/** The room behind the arches of a face, from end to end of it: sacks and crates of the post, the couriers among them. */
const roomOf = (v: number, a: number, b: number): PaneLook => ({ shape: "arch", room: "goods", between: [a, b], floor: v, seed: 4, bars: 1, transom: true, rail: true });

/** An arch of the gallery on a face of the tower, and the stone lip under it. `on` places it, `off` steps off the wall. */
const nestArch = (fr: SuperFrame, on: (x: number, v: number, off: number) => Pt, half: number, v0: number, v1: number, light: Light, look: PaneLook): void => {
  litPane(fr, PIGEON_GALLERY, arched((x, y) => on(x, y, 0.03), half, v0, v1), light, look);
  fr.part("wall").quad(on(-half - 0.06, v0 - 0.1, 0.1), on(half + 0.06, v0 - 0.1, 0.1), on(half + 0.06, v0, 0.1), on(-half - 0.06, v0, 0.1), BLIND);
  fr.quad(on(-half - 0.06, v0, 0.1), on(half + 0.06, v0, 0.1), on(half + 0.06, v0, 0), on(-half - 0.06, v0, 0), DARK);
};

/** The heart: three arches to the street and two on each side, for the roofs next door. */
const gallery = (fr: SuperFrame, { c, v }: Plan): void => {
  const k = (2 * HALF) / 3;
  const [v0, v1, w] = [v + 0.12, v + 1.72, AXIS + HALF];
  const front: readonly Light[] = [{ color: HONEY, strength: 1 }, { color: CREAM, strength: 1.05 }, { color: AMBER, strength: 0.95 }];
  front.forEach((light, i) => {
    const u = c - HALF + k * (i + 0.5);
    nestArch(fr, (x, y, off) => [u + x, y, w + off], k / 2 - 0.09, v0, v1, light, roomOf(v, c - HALF, c + HALF));
  });
  bloomDisc(fr, (x, y) => [c + x, fr.bed + 0.05, w + 0.6 - y], Math.min(3.3, fr.length / 2 - 0.3), 2.4, HONEY, 0.3);
  for (const s of [-1, 1]) {
    const sides: readonly (readonly [number, Light])[] = [[AXIS + 0.85, { color: CREAM, strength: 0.85 }], [AXIS - 0.55, { color: HONEY, strength: 0.55 }]];
    for (const [w0, light] of sides) nestArch(fr, (x, y, off) => [c + s * (HALF + off), y, w0 - s * x], 0.5, v0, v1, light, roomOf(v, AXIS - HALF, w));
  }
  const r = HALF + LEDGE;
  bloomStrip(fr, [c + HALF, v + 0.02, w + 0.05], [c - HALF, v + 0.02, w + 0.05], [c - r, v + 0.02, AXIS + r], [c + r, v + 0.02, AXIS + r], HONEY, 0.45);
};

/** The top row of nests over the gallery, on three sides, and the perches under the rows. */
const nests = (fr: SuperFrame, m: SuperColors, { c, v, high, rows }: Plan): void => {
  const w = AXIS + HALF;
  const y0 = v + 0.35 + ((rows - 1) * (high - 0.35)) / rows;
  fr.part("nests");
  for (let i = 0; i < 5; i++) {
    const x = -HALF + ((2 * HALF) / 5) * (i + 0.5);
    fr.quad(...upright(c + x - 0.17, c + x + 0.17, y0, y0 + 0.42, w + 0.03), BLIND);
    for (const s of [-1, 1]) fr.quad(...sideOn(c + s * (HALF + 0.03), s, AXIS + x - 0.17, AXIS + x + 0.17, y0, y0 + 0.42), BLIND);
  }
  fr.part("perch");
  for (let j = 1; j < rows; j++) {
    const y = v + 0.22 + (j * (high - 0.35)) / rows;
    // The perches over the gallery alone: one before its arches would cut them.
    if (y > v + 1.75) fr.box(c - HALF - 0.1, c + HALF + 0.1, y, y + 0.06, w, w + 0.35, lighter(m.steel), "ftd");
  }
};

/** The gallery on a phone: three warm arches, and a row of nests. */
const plainFront = (fr: SuperFrame, { c, v, high }: Plan): void => {
  const [k, w] = [(2 * HALF) / 3, AXIS + HALF + 0.03];
  [HONEY, CREAM, AMBER].forEach((color, i) => {
    const [u, g] = [c - HALF + k * (i + 0.5), k / 2 - 0.08];
    litPane(fr, PIGEON_GALLERY, arched((x, y) => [u + x, y, w], g, v + 0.15, v + 1.6, 3), { color, strength: 0.9 }, roomOf(v, c - HALF, c + HALF));
    fr.part("nests").quad(...upright(u - 0.3, u + 0.3, v + 0.35 + (high - 0.35) / 2 + 0.35, v + 0.95 + (high - 0.35) / 2, w), BLIND);
  });
};

const roof = (fr: SuperFrame, m: SuperColors, { c, v, high }: Plan, rise: number): void => {
  const [foot, top, wide] = [v + high, rise - 1.1, HALF + 0.4];
  fr.part("roof");
  for (let i = 0; i < 4; i++) {
    const [[x, y], [X, Y]] = [CORNERS[(i + 3) % 4]!, CORNERS[i]!];
    fr.quad([c + x * wide, foot, AXIS - y * wide], [c + X * wide, foot, AXIS - Y * wide], [c + X * TOP, top, AXIS - Y * TOP], [c + x * TOP, top, AXIS - y * TOP], patina(m.skin, 0.6));
  }
};

/** The lantern: two panes a side near, a lit box from further off. */
const lantern = (fr: SuperFrame, m: SuperColors, { c }: Plan, rise: number): void => {
  const [e, v0] = [TOP - 0.05, rise - 1.1];
  if (!fr.full) {
    const lit = (pts: [Pt, Pt, Pt, Pt]): void => litPane(fr, LANTERN, pts, { color: m.accent, strength: 0.85 }, { room: "shaft" });
    lit(upright(c - e, c + e, v0, rise - 0.05, AXIS + e));
    for (const s of fr.far ? [] : [-1, 1]) lit(sideOn(c + s * e, s, AXIS - e, AXIS + e, v0, rise - 0.05));
    if (!fr.far) mast(fr, c, AXIS, rise - 0.1, 2.6);
    return;
  }
  fr.part("lantern frame").box(c - e, c + e, v0, rise - 0.2, AXIS - e, AXIS + e, DARK, "flrb");
  for (const [x, z] of [[0, 1], [1, 0], [-1, 0]] as const) for (const d of [-1, 1]) {
    const [a, b] = d < 0 ? [-e + 0.05, -0.04] : [0.04, e - 0.05];
    const at = (t: number, y: number): Pt => [c + x * (e + 0.02) + (z ? t : 0), y, AXIS + z * (e + 0.02) + (z ? 0 : -x * t)];
    const color: Rgb = mix(m.accent, WHITE, d < 0 ? 0.2 : 0);
    litPane(fr, LANTERN, [at(a, v0 + 0.08), at(b, v0 + 0.08), at(b, rise - 0.3), at(a, rise - 0.3)], { color, strength: d < 0 ? 0.8 : 0.6 }, { room: "shaft" });
  }
  fr.part("lantern frame").tube(c, AXIS, rise - 0.2, rise, TOP * 1.6, 0.2, 4, DARK, { cap: true, turn: Math.PI / 4 });
  mast(fr, c, AXIS, rise - 0.1, 3);
  fr.part("perch", true);
  for (const y of [1.1, 1.9]) fr.beam([c - 1.2, rise + y, AXIS], [c + 1.2, rise + y, AXIS], 0.05, 0.05, DARK);
};

export const golebnik: SuperKind = {
  type: "golebnik",
  heart: () => PIGEON_GALLERY,
  lesser: [LANTERN],
  draw: (fr, m, o) => {
    const p = planOf(fr.length, o);
    const { c, v, high } = p;
    const r = HALF + LEDGE;
    legs(fr, m, p);
    deck(fr, c - r, c + r, AXIS - r, AXIS + r, v, m, 0.2, fr.far ? "ft" : "flrtd");
    fr.layer(c - HALF, c + HALF, AXIS - HALF, AXIS + HALF, v, v + high);
    fr.part("wall").box(c - HALF, c + HALF, v, v + high, AXIS - HALF, AXIS + HALF, m.skin, "fblr");
    if (fr.full) {
      carcass(fr, m, p);
      neonLine(fr, c - r, c + r, v - 0.15, AXIS + r + 0.02, m.accent, 0.28);
      const e = r - 0.06;
      railing(fr, [[c - e, AXIS - e], [c - e, AXIS + e], [c + e, AXIS + e], [c + e, AXIS - e]], v, m, { rail: brass });
      gallery(fr, p);
      nests(fr, m, p);
    } else if (!fr.far) plainFront(fr, p);
    roof(fr, m, p, o.rise);
    lantern(fr, m, p, o.rise);
    ties(fr, m, { up: { u: c - r - 0.35, w: AXIS - 0.6, v, by: "ladder" }, pipes: [c + 0.9, AXIS + r - 0.3, v], coolers: [[c + r - 0.5, v, AXIS - r + 0.8]] });
  },
  envelope: () => ({ adWall: null, roofPad: null }),
};
