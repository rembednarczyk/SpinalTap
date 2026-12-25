import { prng } from "../city-kit-data";
import type { MeshSink, Rgba, Vec } from "../mesh-sink";
import type { Span } from "./canyon-plan";
import { trimMeta } from "./facade-frame";
import { hushed } from "./remembrance-clear";
import { MAP_SIGN_KIND } from "./sign-plan";
import { type Uv, quadUv } from "./sink-ops";

/**
 * The curtains of neon of the full look (ADR-0143 P3b-2, G-2086, `?look=elewacje`): a dark line sags from wall to wall
 * under the cornices, and round rods hang close along the whole of it, short over the middle of the street and long by
 * its sides, so the street's end and the crowns over it stay in sight between them.
 */

export const NEON_CURTAIN = {
  /** From rod to rod, a rod's radius, the first one's distance from a wall (m). */
  every: 0.45,
  radius: 0.05,
  edge: 1,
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
  /** Its rods' colours, by turns: numbers 0..1 to pick them by. */
  readonly picks: readonly [number, number, number];
}

/** A curtain's point `t` metres across, at height `y`. */
export const curtainPoint = (s: Span, off: number, t: number, y: number): Vec => ({
  x: s.a.x + ((s.b.x - s.a.x) / s.width) * t + s.along.x * off, y, z: s.a.z + ((s.b.z - s.a.z) / s.width) * t + s.along.z * off,
});

/** The curtain over a span whose own draw hung one, from the draws after it (`rand`); null where the houses are too low for one or it would hang by a place of remembrance (G-943). */
export const neonCurtain = (s: Span, rand: () => number): NeonCurtain | null => {
  const street = s.foot ?? s.base;
  const y = Math.min(s.top - C.cornice, street + C.high[0] + rand() * (C.high[1] - C.high[0]));
  if (y < street + C.low) return null;
  const off = (rand() - 0.5) * 6;
  const more = C.more[0] + rand() * (C.more[1] - C.more[0]);
  const picks = [rand(), rand(), rand()] as const;
  if (hushed(s.remembrance, curtainPoint(s, off, 0, 0), curtainPoint(s, off, s.width, 0))) return null;
  const mid = s.width / 2;
  const n = Math.floor((mid - C.edge) / C.every);
  const rods: NeonRod[] = [];
  for (let k = -n; k <= n; k++) {
    const t = mid + k * C.every;
    const q = Math.abs(k * C.every) / mid;
    const top = y - C.sag * (1 - q * q) - 0.02;
    // Over the street as it lies there: on an embankment it is higher than either house's ground floor.
    const at = curtainPoint(s, off, t, top);
    const under = Math.max(street, s.groundAt?.(at.x, at.z) ?? street);
    const long = Math.min((C.mid + more * q ** C.power) * (1 - C.by + 2 * C.by * rand()), top - under - C.clear);
    if (long >= C.least) rods.push({ t, top, long });
  }
  return rods.length ? { y, off, rods, picks } : null;
};

/** The rods into the additive sign mesh: three sides each, the light of a side fullest along its middle, so a rod reads round from wherever it is seen. */
export const drawNeonRods = (sink: MeshSink, s: Span, c: NeonCurtain, colorOf: (pick: number) => Rgba): void => {
  const across = { x: (s.b.x - s.a.x) / s.width, z: (s.b.z - s.a.z) / s.width };
  const UVS: readonly [Uv, Uv, Uv, Uv] = [[0, 0], [0, 1], [1, 1], [1, 0]];
  c.rods.forEach(({ t, top, long }, k) => {
    const color = colorOf(c.picks[k % c.picks.length]!);
    const at = curtainPoint(s, c.off, t, top);
    const rim = (i: number, y: number): Vec => {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
      const [e, d] = [Math.cos(a) * C.radius, Math.sin(a) * C.radius];
      return { x: at.x + across.x * e - across.z * d, y, z: at.z + across.z * e + across.x * d };
    };
    for (let i = 0; i < 3; i++) {
      const a = ((i + 0.5) / 3) * Math.PI * 2 + Math.PI / 2;
      const n = { x: across.x * Math.cos(a) - across.z * Math.sin(a), y: 0, z: across.z * Math.cos(a) + across.x * Math.sin(a) };
      quadUv(sink, [rim(i, top - long), rim(i + 1, top - long), rim(i + 1, top), rim(i, top)], n, color, UVS, [0, MAP_SIGN_KIND.tube]);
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
  return lite || !hangs ? null : neonCurtain(s, rand);
};

/** The lines of the full look's curtains over a cell's streets. */
export const planNeonLines = (sink: MeshSink, spans: readonly Span[], lite: boolean): void => {
  for (const s of spans) {
    const c = spanNeon(s, lite);
    if (c) drawCurtainLine(sink, s, c);
  }
};
