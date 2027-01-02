import { prng } from "../city-kit-data";
import { DRESS_FLAG, type MeshSink, type Rgba, type Vec, hexColor } from "../mesh-sink";
import { CABLE } from "../../npr/paint-flags";
import { type FacadeFrame, type MapBuilding, type Wall, trimMeta, wallMeta } from "./facade-frame";
import { DOWN, slab, wallQuad } from "./facade-parts";
import { WINDOW_STYLE } from "./facade-style";
import type { P2 } from "./polygon";
import { hushed } from "./remembrance-clear";
import { type Uv, quadUv } from "./sink-ops";

/**
 * The layer over the streets of vertical Lublin 2077 (ADR-0051): what hangs between a building
 * and the one across the street. A span is found by walking out from the middle of a street wall
 * along its normal until another building's outline; each pair of buildings gets its spans once
 * (from the one with the lower id), and only when both carry some clutter, so the landmarks and
 * the Rynek stay clean. From the spans come:
 * - near: sagging cables with strings of lanterns, the frames of billboards hung over the
 *   street, and at a few places a narrow glazed footbridge two to four storeys up;
 * - far: the footbridges only;
 * - signs (`canyon-signs.ts`): neon curtains, billboard faces, their light beams and mist.
 * Pure functions of the frames: no randomness but the buildings' `look`.
 */

/** Another building's outline at a point: its id, the top of its walls and its clutter. */
export interface Across {
  readonly id: number;
  readonly top: number;
  readonly clutter: number;
  /** Its own ground floor. */
  readonly base?: number;
}

export type AcrossAt = (x: number, z: number, self: number) => Across | null;

export type GroundAt = (x: number, z: number) => number | null;

/** A row of the curtains down the deptak: how high over the street its line is tied (m), and its rods' colours by turns. */
export interface CurtainRow {
  readonly high: number;
  readonly colors: readonly string[];
}

export interface Span {
  /** On this building's wall. */
  readonly a: P2;
  /** On the other building's wall. */
  readonly b: P2;
  /** Unit vector along the street (along the wall at `a`). */
  readonly along: P2;
  readonly width: number;
  /** Street level (this building's ground floor) and the lower of the two tops. */
  readonly base: number;
  /** The higher of the two ground floors: a street across a slope climbs from one house to the other. */
  readonly foot?: number;
  /** The street's surface under it, for what hangs low over it (the full look's curtains, G-2086); told by who plans that. */
  readonly groundAt?: GroundAt;
  readonly top: number;
  readonly clutter: number;
  /** The first span of a wall: billboards and footbridges go only there. */
  readonly main: boolean;
  readonly seed: number;
  /** The places of remembrance its building's signs keep off (G-943): its billboard and curtain too. */
  readonly remembrance?: MapBuilding["remembrance"];
  /** One of the rows of curtains down the deptak hangs here (`curtainSpans`). */
  readonly row?: CurtainRow;
  /** Another footbridge of the same building hangs within FOOTBRIDGE_GAP: this span carries none. */
  readonly footbridgeless?: true;
  /** No cable of its own: the fixed fans of lanterns down the deptak hang there in the full look (`lantern-lines.ts`, ADR-0143 P3b-3). */
  readonly cableless?: true;
}

/** Narrowest and widest street a span crosses, metres. */
export const SPAN_MIN = 5;
export const SPAN_MAX = 34;
/** Share of main spans over a busy street that get a footbridge (a few in the whole city). */
const FOOTBRIDGE_CHANCE = 0.12;
/**
 * Least distance between two footbridges of one building, metres (ADR-0114 E5): a corner building
 * or an L-shaped one could hang two over the same crossing, 8 and 21 m apart; the first one stays.
 */
export const FOOTBRIDGE_GAP = 40;

const along = (w: Wall): P2 => ({ x: (w.b.x - w.a.x) / w.length, z: (w.b.z - w.a.z) / w.length });

/** What stands across the street from the point `a` of a wall: the building, and how far its wall is (m); null: nothing within `SPAN_MAX`. */
export const reachAcross = (f: FacadeFrame, w: Wall, a: P2, across: AcrossAt): { readonly hit: Across; readonly width: number } | null => {
  for (let d = 1; d <= SPAN_MAX; d++) {
    const hit = across(a.x + w.nx * d, a.z + w.nz * d, f.b.id);
    if (!hit) continue;
    // The other wall lies within the last metre: halve towards it.
    let [lo, hi] = [d - 1, d];
    for (let i = 0; i < 4; i++) {
      const mid = (lo + hi) / 2;
      if (across(a.x + w.nx * mid, a.z + w.nz * mid, f.b.id)) hi = mid;
      else lo = mid;
    }
    return { hit, width: hi };
  }
  return null;
};

/** The span from the point `a` of a wall to what stands `width` metres across from it. */
export const spanTo = (f: FacadeFrame, w: Wall, a: P2, { hit, width }: { readonly hit: Across; readonly width: number }, main: boolean, seed: number, groundAt?: GroundAt): Span => ({
  a, b: { x: a.x + w.nx * width, z: a.z + w.nz * width }, along: along(w), width, base: f.b.base, foot: Math.max(f.b.base, hit.base ?? f.b.base), top: Math.min(f.top, hit.top),
  clutter: ((f.b.clutter ?? 0) + hit.clutter) / 2, main, seed, ...(f.b.remembrance ? { remembrance: f.b.remembrance } : {}), ...(groundAt ? { groundAt } : {}),
});

/** The spans from one building's street walls to the buildings across. */
export const findSpans = (f: FacadeFrame, across: AcrossAt, groundAt?: GroundAt): Span[] => {
  if ((f.b.clutter ?? 0) <= 0) return [];
  const rand = prng((f.b.look ^ 0xca7) >>> 0);
  const out: Span[] = [];
  for (const w of f.walls) {
    if (w.blind || w.length < SPAN_MIN) continue;
    const ts = w.length >= 18 ? [0.5, 0.2, 0.8] : [0.5];
    ts.forEach((t, k) => {
      const a = { x: w.a.x + (w.b.x - w.a.x) * t, z: w.a.z + (w.b.z - w.a.z) * t };
      const far = reachAcross(f, w, a, across);
      if (far && far.hit.id > f.b.id && far.hit.clutter > 0 && Math.ceil(far.width) >= SPAN_MIN) out.push(spanTo(f, w, a, far, k === 0, rand(), groundAt));
    });
  }
  return spacedFootbridges(out);
};

const midpoint = (s: Span): P2 => ({ x: (s.a.x + s.b.x) / 2, z: (s.a.z + s.b.z) / 2 });

/** A building's spans with the footbridges closer than FOOTBRIDGE_GAP to an earlier one left off. */
const spacedFootbridges = (spans: Span[]): Span[] => {
  const kept: P2[] = [];
  return spans.map((s) => {
    if (spanFootbridge(s) === null) return s;
    const m = midpoint(s);
    if (kept.some((k) => Math.hypot(k.x - m.x, k.z - m.z) < FOOTBRIDGE_GAP)) return { ...s, footbridgeless: true };
    kept.push(m);
    return s;
  });
};

const DARK: Rgba = hexColor(CABLE.color);
const LANTERNS = ["#ff2e88", "#00e5ff", "#ffb000", "#ff4040", "#b46cff"] as const;

const lerp = (a: Vec, b: Vec, t: number, sag: number): Vec => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * sag, z: a.z + (b.z - a.z) * t });

const UP: Vec = { x: 0, y: 1, z: 0 };
const ALONG: readonly [Uv, Uv, Uv, Uv] = [
  [0, 0],
  [1, 0],
  [1, 0],
  [0, 0],
];

/**
 * Width of a cable's upper face (m), what the moon shadow sees of it (G-800). The shadow pass
 * culls the faces turned from the moon, so without it only the upright ribbon cast: 2.9 cm across
 * the light, about one texel of the widest shadow square (2.7 cm), which the receivers' 3-texel
 * filter drops. Two texels across the light even where the cable runs slanted to it: 7 cm.
 */
export const CABLE_SHADOW_TOP = 0.07;

/** A flat horizontal ribbon from `p` to `q`, `s` its half width across, facing `n` (up or down). */
const flatRibbon = (sink: MeshSink, p: Vec, q: Vec, s: { x: number; z: number }, n: Vec, color: Rgba, meta: ReturnType<typeof trimMeta>): void =>
  quadUv(
    sink,
    [
      { x: p.x - s.x, y: p.y, z: p.z - s.z },
      { x: q.x - s.x, y: q.y, z: q.z - s.z },
      { x: q.x + s.x, y: q.y, z: q.z + s.z },
      { x: p.x + s.x, y: p.y, z: p.z + s.z },
    ],
    n,
    color,
    ALONG,
    meta,
  );

/**
 * A sagging cable as ribbons: an upright one, both faces, one facing down to the street and one up
 * to the moon, at least `CABLE_SHADOW_TOP` wide (seen only from above, it carries the shadow).
 */
export const cable = (sink: MeshSink, a: Vec, b: Vec, sag: number, color: Rgba, thick = 0.05, segments = 6): void => {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len = Math.hypot(dx, dz) || 1;
  // Across the cable, horizontal: half the cable and half the upper face.
  const across = { x: -dz / len, z: dx / len };
  const half = { x: across.x * thick * 0.5, z: across.z * thick * 0.5 };
  const top = Math.max(thick, CABLE_SHADOW_TOP) * 0.5;
  const halfTop = { x: across.x * top, z: across.z * top };
  const meta = trimMeta(0.5);
  for (let i = 0; i < segments; i++) {
    const p = lerp(a, b, i / segments, sag);
    const q = lerp(a, b, (i + 1) / segments, sag);
    const up = { x: p.x, y: p.y + thick / 2, z: p.z };
    const n = { x: -dz / len, y: 0, z: dx / len };
    const upright: [Vec, Vec, Vec, Vec] = [
      { x: p.x, y: p.y - thick / 2, z: p.z },
      { x: q.x, y: q.y - thick / 2, z: q.z },
      { x: q.x, y: q.y + thick / 2, z: q.z },
      up,
    ];
    quadUv(sink, upright, n, color, ALONG, meta);
    quadUv(sink, upright, { x: -n.x, y: 0, z: -n.z }, color, ALONG, meta);
    flatRibbon(sink, p, q, half, DOWN, color, meta);
    flatRibbon(sink, p, q, halfTop, UP, color, meta);
  }
};

/** The drawn paving at (x, z), or null off the terrain. */
export type CanyonGround = (x: number, z: number) => number | null;

/** A cable across a span: its ends, its sag and the colour of the lanterns strung on it (null for none). */
export interface SpanCable {
  readonly a: Vec;
  readonly b: Vec;
  readonly sag: number;
  readonly lanterns: string | null;
}

/** A point of a sagging cable `t` of the way from `a` to `b` (0..1). */
export const cablePoint = (c: Pick<SpanCable, "a" | "b" | "sag">, t: number): Vec => lerp(c.a, c.b, t, c.sag);

/** The least a cable's or a lantern's lowest point clears the paving under it (m), G-268. */
const CABLE_CLEARANCE = 3.5;
/** How far under a cable a lantern's bottom hangs and the ribbon's half thickness, a little to spare for the samples (m). */
export const LANTERN_DROP = 0.36;
const RIBBON_HALF = 0.05;

/** The least height of a cable over the paving under it, along its whole sag (m). */
const clearance = (a: Vec, b: Vec, sag: number, ground: CanyonGround): number => {
  const n = Math.max(8, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5));
  let low = Infinity;
  for (let i = 0; i <= n; i++) {
    const p = lerp(a, b, i / n, sag);
    const g = ground(p.x, p.z);
    if (g !== null) low = Math.min(low, p.y - g);
  }
  return low;
};

/**
 * The board over Neon Koi's windows (`sim`'s `interiors.ts`, world x and y, on the wall at `z`), with a hand's breadth round it, and how high a cable whose end would be tied to it is tied instead
 * (G-2214).
 */
export const KOI_BOARD = { x: [311.2, 319.1], y: [5, 6.1], z: -94, over: 6.5 } as const;
export const offBoard = (p: Vec): Vec => (Math.abs(p.z - KOI_BOARD.z) < 0.3 && p.x > KOI_BOARD.x[0] && p.x < KOI_BOARD.x[1] && p.y > KOI_BOARD.y[0] && p.y < KOI_BOARD.y[1] ? { ...p, y: KOI_BOARD.over } : p);

/**
 * The cables across one span at different heights and angles, some strung with lanterns
 * (`lite`, a phone: fewer, none strung). The heights go from the building's ground floor, which
 * on a slope may lie metres under the street (G-268): a cable that comes too near the paving
 * under it is lifted clear of it, or left out when that would take it over the lower cornice.
 * Every draw from the span's random is kept, so the others stay put. Pure: the drawing and the
 * low patrols' air (ADR-0058 stage 7b) read the same cables.
 */
export const spanCables = (s: Span, lite: boolean, ground: CanyonGround): SpanCable[] => {
  const rand = prng(Math.floor(s.seed * 0xfffffff) ^ 0xc0de);
  const count = Math.round(s.clutter * (lite ? 1.5 : 5) * (0.5 + rand()));
  const low = s.base + 4.5;
  const high = s.top - 1;
  if (high <= low || s.cableless) return [];
  const out: SpanCable[] = [];
  for (let k = 0; k < count; k++) {
    const y = low + rand() * (high - low);
    const o1 = (rand() - 0.5) * 6;
    const o2 = o1 + (rand() - 0.5) * 5;
    const a0 = { x: s.a.x + s.along.x * o1, y, z: s.a.z + s.along.z * o1 };
    const b0 = { x: s.b.x + s.along.x * o2, y: y + (rand() - 0.5) * 2.5, z: s.b.z + s.along.z * o2 };
    const sag = 0.25 + rand() * 0.05 * s.width;
    const lanterns = lite || rand() > s.clutter * 0.6 ? null : (LANTERNS[Math.floor(rand() * LANTERNS.length)] ?? "#ffb000");
    const lift = Math.max(0, CABLE_CLEARANCE + (lanterns ? LANTERN_DROP : RIBBON_HALF) - clearance(a0, b0, sag, ground));
    if (lift > 0 && Math.max(a0.y, b0.y) + lift > high) continue;
    out.push({ a: offBoard({ ...a0, y: a0.y + lift }), b: offBoard({ ...b0, y: b0.y + lift }), sag, lanterns });
  }
  return out;
};

/** The middles of the lanterns strung on a cable of a span, `under` it. */
export const spanLanterns = (s: Span, c: SpanCable, under: number): Vec[] => {
  if (c.lanterns === null) return [];
  const n = Math.max(3, Math.floor(s.width / 1.6));
  return Array.from({ length: n - 1 }, (_, i) => {
    const p = cablePoint(c, (i + 1) / n);
    return { x: p.x, y: p.y - under, z: p.z };
  });
};

/** Draws the cables of a span, the lanterns hung under those strung with them; `bare`: none, the full look draws its own (`street-lanterns.ts`). */
const drawSpanCables = (sink: MeshSink, s: Span, lite: boolean, ground: CanyonGround, bare: boolean): void => {
  for (const c of spanCables(s, lite, ground)) {
    cable(sink, c.a, c.b, c.sag, DARK);
    if (c.lanterns === null || bare) continue;
    const color = hexColor(c.lanterns, DRESS_FLAG.lit);
    for (const at of spanLanterns(s, c, 0.2)) sink.box(at, 0.2, 0.26, 0.2, color, { bottom: true });
  }
};

/** The suspension and frame of a billboard hung over the street (its face is in the signs). */
export interface Billboard {
  readonly c: Vec;
  /** Unit normal of its face, along the street. */
  readonly n: P2;
  readonly w: number;
  readonly h: number;
  readonly cell: number;
  readonly color: string;
}

/** The billboard of a main span over a busy street, or null. */
export const spanBillboard = (s: Span): Billboard | null => {
  const rand = prng(Math.floor(s.seed * 0xfffffff) ^ 0xb111);
  if (!s.main || s.clutter < 0.5 || rand() > 0.35 || s.width < 8 || s.width > 30) return null;
  const w = Math.min(s.width * 0.55, 10);
  const h = w / 2;
  const top = Math.min(s.top - 1, s.base + 11 + rand() * 5);
  if (top - h < s.base + 5) return null;
  const c = { x: (s.a.x + s.b.x) / 2, y: top - h / 2, z: (s.a.z + s.b.z) / 2 };
  // None by a place of remembrance (G-943): its face runs across the street, `w` wide.
  const half = { x: (-s.along.z * w) / 2, z: (s.along.x * w) / 2 };
  if (hushed(s.remembrance, { x: c.x - half.x, z: c.z - half.z }, { x: c.x + half.x, z: c.z + half.z })) return null;
  return { c, n: s.along, w, h, cell: Math.floor(rand() * 4), color: LANTERNS[Math.floor(rand() * LANTERNS.length)] ?? "#00e5ff" };
};

/** Depth of a billboard's frame along the street (m): its faces hang in front of it (`canyon-signs.ts`, G-1824). */
export const BILLBOARD_DEPTH = 0.16;

const billboardFrame = (sink: MeshSink, s: Span, bb: Billboard): void => {
  // Thin along the street: the box's local z is the face normal.
  const yaw = Math.atan2(bb.n.x, bb.n.z);
  sink.box(bb.c, bb.w + 0.3, bb.h + 0.3, BILLBOARD_DEPTH, DARK, { rotY: yaw });
  // Hung from both walls.
  const across = { x: (s.b.x - s.a.x) / s.width, z: (s.b.z - s.a.z) / s.width };
  for (const side of [-1, 1]) {
    const corner = { x: bb.c.x + across.x * side * (bb.w / 2), y: bb.c.y + bb.h / 2, z: bb.c.z + across.z * side * (bb.w / 2) };
    const wall = side < 0 ? s.a : s.b;
    cable(sink, corner, { x: wall.x, y: corner.y + 2.5, z: wall.z }, 0.05, DARK, 0.07);
  }
};

/** A footbridge over a main span, or null: a few in the city, two to four storeys up. */
export const spanFootbridge = (s: Span): { y: number; ring: P2[] } | null => {
  const rand = prng(Math.floor(s.seed * 0xfffffff) ^ 0xf00b);
  if (!s.main || s.footbridgeless || s.clutter < 0.6 || s.width < 7 || s.width > 24 || rand() > FOOTBRIDGE_CHANCE) return null;
  // Two to four storeys up (the second storey starts some 6 m over the street), under both cornices.
  const y = Math.min(s.base + 6 + rand() * 5, s.top - 3.2);
  if (y < s.base + 5.5) return null;
  const hw = 1.3;
  const ring = [
    { x: s.a.x - s.along.x * hw, z: s.a.z - s.along.z * hw },
    { x: s.a.x + s.along.x * hw, z: s.a.z + s.along.z * hw },
    { x: s.b.x + s.along.x * hw, z: s.b.z + s.along.z * hw },
    { x: s.b.x - s.along.x * hw, z: s.b.z - s.along.z * hw },
  ];
  // Counter-clockwise on the map (its walls face out).
  const area = ring.reduce((sum, p, i) => sum + p.x * (ring[(i + 1) % 4] as P2).z - (ring[(i + 1) % 4] as P2).x * p.z, 0);
  return { y, ring: area < 0 ? ring.reverse() : ring };
};

/** The glazed box of a footbridge with a lit strip under it. */
const footbridge = (sink: MeshSink, fb: { y: number; ring: P2[] }, seed: number): void => {
  const color = hexColor("#3b4350");
  const h = 2.8;
  for (let i = 0; i < 4; i++) {
    const a = fb.ring[i] as P2;
    const b = fb.ring[(i + 1) % 4] as P2;
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 0.05) continue;
    const bay = len / Math.max(1, Math.round(len / 2.2));
    wallQuad(sink, a, b, { x: (b.z - a.z) / len, z: -(b.x - a.x) / len }, fb.y, fb.y + h, fb.y - h * 1.25, color, wallMeta(h, bay, WINDOW_STYLE.modern, seed));
  }
  slab(sink, fb.ring, fb.y + h, hexColor("#2a2d33"), trimMeta(seed));
  const under = fb.ring.map((p) => ({ x: p.x, y: fb.y, z: p.z }));
  quadUv(sink, [under[0] as Vec, under[1] as Vec, under[2] as Vec, under[3] as Vec], DOWN, hexColor("#5ce1ff", DRESS_FLAG.lit), [[0, 0], [1, 0], [1, 1], [0, 1]], trimMeta(seed));
};

/**
 * Near geometry over the streets from a cell's spans. `lite` (a phone): fewer cables, no lanterns.
 * `ground` is the drawn paving the cables keep clear of; `bare`: the cables without their lanterns.
 */
export const planNearCanyon = (sink: MeshSink, spans: readonly Span[], lite: boolean, ground: CanyonGround, bare = false): void => {
  for (const s of spans) {
    drawSpanCables(sink, s, lite, ground, bare);
    const bb = spanBillboard(s);
    if (bb) billboardFrame(sink, s, bb);
    const fb = spanFootbridge(s);
    if (fb) footbridge(sink, fb, s.seed);
  }
};

/** Far geometry over the streets: the footbridges. */
export const planFarCanyon = (sink: MeshSink, spans: readonly Span[]): void => {
  for (const s of spans) {
    const fb = spanFootbridge(s);
    if (fb) footbridge(sink, fb, s.seed);
  }
};
