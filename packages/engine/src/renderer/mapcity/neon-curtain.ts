import { prng } from "../city-kit-data";
import { type MeshSink, type Rgba, type Vec, hexColor } from "../mesh-sink";
import { type AcrossAt, type CurtainRow, type GroundAt, type Span, SPAN_MIN, reachAcross, spanTo } from "./canyon-plan";
import { type FacadeFrame, trimMeta } from "./facade-frame";
import { isFront } from "./facade2077/assigned";
import type { P2 } from "./polygon";
import { hushed } from "./remembrance-clear";
import { MAP_SIGN_KIND } from "./sign-plan";
import { type Uv, quadUv } from "./sink-ops";

/**
 * The curtains of neon of the full look (ADR-0143 P3b-2, G-2086, `?look=elewacje`): a dark line sags from wall to wall
 * under the cornices, and round rods hang close along the whole of it, short over the middle of the street and long by
 * its sides, so the street's end and the crowns over it stay in sight between them.
 *
 * Down the deptak they hang where the sketch of the look has them: in threes, one behind the other, far enough from the
 * clinic's crossing to close the view along the street, and none over the crossing itself. Elsewhere chance hangs them.
 */

export const NEON_CURTAIN = {
  /** From rod to rod, a rod's radius, the first one's distance from a wall (m). */
  every: 0.45,
  radius: 0.05,
  edge: 1,
  /** The same in the deptak's rows: past the ends of the blades on its walls, which stand out up to 1.56 m, so no rod cuts through a sign's letters. */
  rowEdge: 1.75,
  /** How high the line is tied over the street, from and to, and how far under the lower of the two cornices; its sag. */
  high: [9.4, 9.8],
  cornice: 0.6,
  sag: 0.4,
  /** Tied lower than this there is none: a street of cottages. */
  low: 5,
  /** A rod's length: `mid` by the middle, up to `more` more by a wall as the distance to the `power`, give or take `by`. */
  mid: 1,
  more: [3.2, 3.6],
  power: 1.7,
  by: 0.25,
  /** The least air under a rod over the street, and the shortest rod worth hanging (m). */
  clear: 3.4,
  least: 0.5,
} as const;
const C = NEON_CURTAIN;

/** The rods' four colours: turquoise, violet, magenta and green, each once in a curtain before the first comes again. */
export const ROD_COLORS = ["#00e5ff", "#b46cff", "#ff1f7a", "#2bff5a"] as const;
/** The three rows of a three, from the crossing away: all four, then in another order, then without turquoise: with two colours each they read turquoise and lilac from the crossing, and the sketch has green and magenta among them. */
const [CYAN, VIOLET, MAGENTA, GREEN] = ROD_COLORS;
const FIRST = ROD_COLORS;
const SECOND = [MAGENTA, GREEN, VIOLET, CYAN] as const;
const THIRD = [GREEN, MAGENTA, VIOLET] as const;

/**
 * The rows down the deptak: a point of the street's middle and what hangs there. The first to the west stands 1.2 m nearer
 * the crossing than the even step has it: there the street's lantern cables hang behind it, not across the ends of its rods.
 */
export const CURTAIN_ROWS: readonly (CurtainRow & { readonly at: P2 })[] = [
  { at: { x: 378, z: -96.5 }, high: 9.8, colors: FIRST }, { at: { x: 391, z: -98 }, high: 9.6, colors: SECOND }, { at: { x: 404, z: -98.6 }, high: 9.4, colors: THIRD },
  { at: { x: 279.2, z: -75.9 }, high: 9.8, colors: FIRST }, { at: { x: 266.3, z: -72.1 }, high: 9.6, colors: SECOND }, { at: { x: 253.8, z: -69.2 }, high: 9.4, colors: THIRD },
];
/** The stretch of the deptak the rows stand for (world x) and how far from the line through them it reaches (m): chance hangs nothing there. */
const STRETCH = { from: 247, to: 412, aside: 7 } as const;
const AXIS = [...CURTAIN_ROWS.map((r) => r.at), { x: 322, z: -83.5 }].sort((p, q) => p.x - q.x);

/** Is a span over the stretch the rows stand for? */
export const onStretch = (s: Pick<Span, "a" | "b">): boolean => {
  const [x, z] = [(s.a.x + s.b.x) / 2, (s.a.z + s.b.z) / 2];
  if (x < STRETCH.from || x > STRETCH.to) return false;
  const i = Math.max(1, Math.min(AXIS.length - 1, AXIS.findIndex((p) => p.x >= x)));
  const [p, q] = [AXIS[i - 1]!, AXIS[i]!];
  return Math.abs(p.z + ((q.z - p.z) * (x - p.x)) / (q.x - p.x) - z) < STRETCH.aside;
};

/** The rows that hang from this building: from its front on the deptak square across to the house on the other side, told once, by the houses of the south side. */
const rowSpans = (f: FacadeFrame, across: AcrossAt, groundAt: GroundAt): Span[] => CURTAIN_ROWS.flatMap(({ at, high, colors }, i) => f.walls.flatMap((w) => {
  const d = { x: (w.b.x - w.a.x) / w.length, z: (w.b.z - w.a.z) / w.length };
  const u = (at.x - w.a.x) * d.x + (at.z - w.a.z) * d.z;
  const off = (at.x - w.a.x) * w.nx + (at.z - w.a.z) * w.nz;
  if (w.nz <= 0 || u < 0 || u >= w.length || off < 0 || off > SPAN_MIN * 4 || !isFront(f, w)) return [];
  const a = { x: w.a.x + d.x * u, z: w.a.z + d.z * u };
  const far = reachAcross(f, w, a, across);
  return far ? [{ ...spanTo(f, w, a, far, false, (i + 0.5) / CURTAIN_ROWS.length, groundAt), row: { high, colors } }] : [];
}));

/** The spans of a building the full look may hang its curtains on: its own, but for those over the rows' stretch of the deptak, and the rows. */
export const curtainSpans = (f: FacadeFrame, spans: readonly Span[], across: AcrossAt, groundAt: GroundAt): Span[] => [...spans.filter((s) => !onStretch(s)), ...rowSpans(f, across, groundAt)];

export interface NeonRod {
  /** Metres across the street from the span's start, its top's height, its length. */
  readonly t: number;
  readonly top: number;
  readonly long: number;
}

export interface NeonCurtain {
  /** Where its line is tied on both walls, and its offset along the street. */
  readonly y: number;
  readonly off: number;
  readonly rods: readonly NeonRod[];
  /** Its rods' colours, by turns: all of `ROD_COLORS`, in its own order; a row's own. */
  readonly colors: readonly string[];
}

/** A curtain's point `t` metres across, at height `y`. */
export const curtainPoint = (s: Span, off: number, t: number, y: number): Vec => ({
  x: s.a.x + ((s.b.x - s.a.x) / s.width) * t + s.along.x * off, y, z: s.a.z + ((s.b.z - s.a.z) / s.width) * t + s.along.z * off,
});

/** The four colours in an order of the draws' own. */
const shuffled = (rand: () => number): readonly string[] => {
  const left: string[] = [...ROD_COLORS];
  return ROD_COLORS.map(() => left.splice(Math.min(left.length - 1, Math.floor(rand() * left.length)), 1)[0]!);
};

/** How high a curtain's line is tied, or null: the houses are too low for one. A row of the deptak hangs over the street as it is drawn, from walls that are all higher (tested). */
const tiedAt = (s: Span, street: number, rand: () => number): number | null => {
  if (s.row !== undefined) return (s.groundAt?.((s.a.x + s.b.x) / 2, (s.a.z + s.b.z) / 2) ?? street) + s.row.high;
  const y = Math.min(s.top - C.cornice, street + C.high[0] + rand() * (C.high[1] - C.high[0]));
  return y < street + C.low ? null : y;
};

/** The curtain over a span whose own draw hung one, from the draws after it (`rand`); null where the houses are too low for one or it would hang by a place of remembrance (G-943). */
export const neonCurtain = (s: Span, rand: () => number): NeonCurtain | null => {
  const street = s.foot ?? s.base;
  const y = tiedAt(s, street, rand);
  if (y === null) return null;
  const off = s.row === undefined ? (rand() - 0.5) * 6 : 0;
  const more = C.more[0] + rand() * (C.more[1] - C.more[0]);
  const own = shuffled(rand);
  const colors = s.row?.colors ?? own;
  if (hushed(s.remembrance, curtainPoint(s, off, 0, 0), curtainPoint(s, off, s.width, 0))) return null;
  const mid = s.width / 2;
  const n = Math.floor((mid - (s.row ? C.rowEdge : C.edge)) / C.every);
  const rods: NeonRod[] = [];
  for (let k = -n; k <= n; k++) {
    const t = mid + k * C.every;
    const q = Math.abs(k * C.every) / mid;
    const top = y - C.sag * (1 - q * q) - 0.02;
    // Over the street as it lies there: on an embankment it is higher than either house's ground floor.
    const at = curtainPoint(s, off, t, top);
    const ground = s.groundAt?.(at.x, at.z) ?? street;
    const under = s.row === undefined ? Math.max(street, ground) : ground;
    const long = Math.min((C.mid + more * q ** C.power) * (1 - C.by + 2 * C.by * rand()), top - under - C.clear);
    if (long >= C.least) rods.push({ t, top, long });
  }
  return rods.length ? { y, off, rods, colors } : null;
};

/** The seed of a rod's corners (uv2.x) among the tubes: the signs' shader keeps it at least a pixel wide and nearer its own colour (`map-signs.ts`). No tube's own seed comes near it. */
export const ROD_SEED = 32;
/** How strong a rod burns: over a tube's, as its light is spread over more than its own width far off. */
const GLOW = 1.7;

/** The rods into the additive sign mesh: three sides each, the light of a side fullest along its middle, so a rod reads round from wherever it is seen. */
const drawNeonRods = (sink: MeshSink, s: Span, c: NeonCurtain): void => {
  const across = { x: (s.b.x - s.a.x) / s.width, z: (s.b.z - s.a.z) / s.width };
  const UVS: readonly [Uv, Uv, Uv, Uv] = [[0, 0], [0, 1], [1, 1], [1, 0]];
  c.rods.forEach(({ t, top, long }, k) => {
    const [r, g, b] = hexColor(c.colors[k % c.colors.length]!);
    const color: Rgba = [r, g, b, GLOW];
    const at = curtainPoint(s, c.off, t, top);
    const rim = (i: number, y: number): Vec => {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
      const [e, d] = [Math.cos(a) * C.radius, Math.sin(a) * C.radius];
      return { x: at.x + across.x * e - across.z * d, y, z: at.z + across.z * e + across.x * d };
    };
    for (let i = 0; i < 3; i++) {
      const a = ((i + 0.5) / 3) * Math.PI * 2 + Math.PI / 2;
      const n = { x: across.x * Math.cos(a) - across.z * Math.sin(a), y: 0, z: across.z * Math.cos(a) + across.x * Math.sin(a) };
      quadUv(sink, [rim(i, top - long), rim(i + 1, top - long), rim(i + 1, top), rim(i, top)], n, color, UVS, [ROD_SEED, MAP_SIGN_KIND.tube]);
    }
  });
};

const LINE: Rgba = [0.05, 0.05, 0.07, 1];
/** Half its thickness (m) and its pieces: less of a cable than those the street's wires are (`cable`), whose upper faces are there for the moon's shadow. */
const THIN = 0.02;
const PIECES = 6;
/** The dark line they hang from, into the near mesh: upright and seen from both ends of the street. */
export const drawCurtainLine = (sink: MeshSink, s: Span, c: NeonCurtain): void => {
  const at = (i: number, d: number): Vec => {
    const q = (2 * i) / PIECES - 1;
    return curtainPoint(s, c.off, (s.width * i) / PIECES, c.y - C.sag * (1 - q * q) + d);
  };
  const n = { x: -(s.b.z - s.a.z) / s.width, y: 0, z: (s.b.x - s.a.x) / s.width };
  const UVS: readonly [Uv, Uv, Uv, Uv] = [[0, 9], [1, 9], [1, 9], [0, 9]];
  for (let i = 0; i < PIECES; i++) for (const k of [1, -1]) {
    quadUv(sink, [at(i, -THIN), at(i + 1, -THIN), at(i + 1, THIN), at(i, THIN)], { x: n.x * k, y: 0, z: n.z * k }, LINE, UVS, trimMeta(0.5));
  }
};

/** Whether a span hangs a curtain at all, and the stream its measures are drawn from after that. */
export const curtainStream = (s: Span): { readonly hangs: boolean; readonly rand: () => number } => {
  const rand = prng(Math.floor(s.seed * 0xfffffff) ^ 0x5c1);
  return { hangs: rand() < s.clutter * 0.5, rand };
};

/** The full look's curtain of a span, or null (`neonCurtain`); none on a phone. */
export const spanNeon = (s: Span, lite: boolean): NeonCurtain | null => {
  const { hangs, rand } = curtainStream(s);
  return lite || !(hangs || s.row !== undefined) ? null : neonCurtain(s, rand);
};

/** The rods of the full look's curtains over a cell's streets, into its sign mesh. */
export const planNeonRods = (sink: MeshSink, spans: readonly Span[], lite: boolean): void => {
  for (const s of spans) {
    const c = spanNeon(s, lite);
    if (c) drawNeonRods(sink, s, c);
  }
};

/** The lines they hang from, a phone's sheets too, into its near mesh. */
export const planNeonLines = (sink: MeshSink, spans: readonly Span[]): void => {
  for (const s of spans) {
    const c = spanNeon(s, false);
    if (c) drawCurtainLine(sink, s, c);
  }
};

/**
 * A phone's curtain: one upright sheet across the street, its rods drawn on it by the signs' shader, for the price of a quad.
 * The seed: which row's colours it has, and its rods on one side of the middle in hundredths. uv = (rods from the middle,
 * metres under the line's ends).
 */
export const ROD_SHEET_SEED = 40;
const ROWS = [FIRST, SECOND, THIRD] as const;
const f2 = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(n));
const vec3 = (hex: string): string => `vec3(${hexColor(hex).slice(0, 3).map((c) => c.toFixed(3)).join(", ")})`;
const pick = (colors: readonly string[]): string => colors.slice(0, -1).reduceRight((rest, c, i) => `mod(k + n, ${f2(colors.length)}) < ${f2(i + 0.5)} ? ${vec3(c)} : ${rest}`, vec3(colors.at(-1)!));
/** A pixel's width a metre away, and the least pixels a rod of the sheet is wide; as it widens it dims by the root only, or a phone would show none. */
const SHEET = { pixel: 0.0016, least: 2.5, glow: 1.15 } as const;

/** In the signs' fragment stage, a tube of a sheet's seed: `a` and `col` of the pixel. */
export const ROD_SHEET_GLSL = /* glsl */ `    float n = floor(fract(seed) * 100.0 + 0.5);
    float k = clamp(floor(uv.x + 0.5), -n, n);
    float q = abs(k) / (n + ${(C.rowEdge / C.every + 0.5).toFixed(3)});
    float wide = max(${f2(C.radius)}, 0.5 * ${f2(SHEET.least * SHEET.pixel)} * length(cameraPosition - vWorld));
    float off = abs(uv.x - k) * ${f2(C.every)} / wide;
    float under = uv.y - ${f2(C.sag)} * (1.0 - q * q) - 0.02;
    float drop = (${f2(C.mid)} + ${f2((C.more[0] + C.more[1]) / 2)} * pow(q, ${f2(C.power)})) * (${f2(1 - C.by)} + ${f2(2 * C.by)} * hash(vec2(k, n)));
    a = ${f2(SHEET.glow)} * (1.0 - 0.45 * off * off) * step(off, 1.0) * step(0.0, under) * step(under, drop) * sqrt(${f2(C.radius)} / wide) * hum;
    col = seed < ${f2(ROD_SHEET_SEED + 1)} ? (${pick(ROWS[0])}) : seed < ${f2(ROD_SHEET_SEED + 2)} ? (${pick(ROWS[1])}) : (${pick(ROWS[2])});
`;

/** The sheets of a phone's curtains, into its cell's sign mesh. */
export const planRodSheets = (sink: MeshSink, spans: readonly Span[]): void => {
  for (const s of spans) {
    const c = spanNeon(s, false);
    if (!c) continue;
    const n = (c.rods.length - 1) / 2;
    const row = Math.max(0, ROWS.findIndex((r) => r === c.colors));
    const [from, to] = [c.rods[0]!.t - C.every / 2, c.rods.at(-1)!.t + C.every / 2];
    const drop = c.y - Math.min(...c.rods.map((r) => r.top - r.long));
    const normal = { x: -(s.b.z - s.a.z) / s.width, y: 0, z: (s.b.x - s.a.x) / s.width };
    // Its own colour is what it lends the walls round it (`signSources`): between its rods' four.
    const [r, g, b] = hexColor("#a878e8");
    const at = (t: number, y: number): Vec => curtainPoint(s, c.off, t, y);
    quadUv(sink, [at(from, c.y - drop), at(to, c.y - drop), at(to, c.y), at(from, c.y)], normal, [r, g, b, 1], [[-n - 0.5, drop], [n + 0.5, drop], [n + 0.5, 0], [-n - 0.5, 0]], [ROD_SHEET_SEED + row + n / 100, MAP_SIGN_KIND.tube]);
  }
};
