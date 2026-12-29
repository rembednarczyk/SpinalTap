/**
 * The shape of Neon Koi's carp (ADR-0143 P4, the user's choice A of 28.12), the sculpture's over the roof and the
 * hologram's that swims out of it: one fish in its own coordinates, `s` metres along its spine from the nose, `y` towards
 * its back and `z` out of its side towards the street, and the spine that lays it out in the world.
 */
export type P3 = readonly [number, number, number];

export const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const mix = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A curve through the points (Catmull-Rom), `n` steps between two. */
export const curve = (p: readonly P3[], n: number): P3[] => {
  const g = (i: number): P3 => p[Math.max(0, Math.min(p.length - 1, i))]!;
  const out: P3[] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const at = (k: 0 | 1 | 2): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      out.push([at(0), at(1), at(2)]);
    }
  }
  out.push(p[p.length - 1]!);
  return out;
};

/** A line one goes along by its metres; past its ends straight on. */
export class Line {
  private readonly at: number[] = [0];
  readonly long: number;

  constructor(private readonly points: readonly P3[]) {
    for (let i = 1; i < points.length; i++) this.at.push(this.at[i - 1]! + Math.hypot(...sub(points[i]!, points[i - 1]!)));
    this.long = this.at[points.length - 1]!;
  }

  point(s: number): P3 {
    const last = this.points.length - 1;
    let [lo, hi] = [0, last - 1];
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (this.at[mid]! <= s) lo = mid;
      else hi = mid - 1;
    }
    const [a, b] = [this.at[lo]!, this.at[lo + 1]!];
    return mix(this.points[lo]!, this.points[lo + 1]!, (s - a) / (b - a || 1));
  }

  /** Which way it goes there. */
  along(s: number, over = 0.1): P3 {
    return unit(sub(this.point(s + over), this.point(s - over)));
  }
}

/** A place of the spine: the point, the way to the tail, the back's side and the side to the street. */
export interface Frame {
  readonly p: P3;
  readonly t: P3;
  readonly up: P3;
  readonly out: P3;
}

/** The corner of the front on its left as one stands before it, and the terrace's edge (world m). */
const FRONT = { x: 325.8, z: -94, roof: 12.2 } as const;
/** The fish lies in a plane that leans 30 degrees to the street: from the paving one sees its side, not its belly alone. */
const LEAN = (30 * Math.PI) / 180;
const [CL, SL] = [Math.cos(LEAN), Math.sin(LEAN)];
/** The plane's way up and the way out of it. */
export const LEANS: P3 = [0, CL, SL];
export const FACES: P3 = [0, -SL, CL];
/** A direction given along the front, up the plane and out of it. */
const way = (u: number, h: number, b: number): P3 => [-u, h * CL - b * SL, h * SL + b * CL];

/** Its spine from the nose to the root of the tail: along the front, up the plane, and how far the head leans out. */
const SPINE: readonly P3[] = [[5.95, 3, 0.75], [7.1, 4, 0.55], [8.9, 4.6, 0.15], [10.8, 3.9, -0.2], [12.5, 2.8, -0.25], [13.9, 2.75, 0], [14.9, 3.65, 0.25]];
export const spinePoints = (): P3[] => curve(SPINE.map(([u, h, b]) => add([FRONT.x - u, FRONT.roof + 0.75, FRONT.z - 1.95], way(0, h, b))), 16);

export const REST = new Line(spinePoints());
/** Metres from the nose to the root of the tail. */
export const LONG = REST.long;

/** The frame of the sculpture's spine at `s`. */
export const restFrame = (s: number): Frame => {
  const t = REST.along(Math.max(0, Math.min(LONG, s)), 0.12);
  const up = unit(add(LEANS, t, -dot(t, LEANS)));
  const side = unit(cross(t, up));
  return { p: REST.point(s), t, up, out: dot(side, FACES) > 0 ? side : [-side[0], -side[1], -side[2]] };
};

const TALL = 1.16;
/** Half its height at the share `t` of its length; its half width is `WIDE` of it. */
export const half = (t: number): number => TALL * (t < 0.3 ? Math.sin(((Math.max(0, t) + 0.018) / 0.318) * (Math.PI / 2)) ** 0.62 : (1 - ((Math.min(1, t) - 0.3) / 0.7) ** 1.45) * 0.8 + 0.2);
export const WIDE = 0.7;

/** A point of its skin: `t` along it, the angle `f` round it (0 to the street, 90 its back, -90 its belly), `e` over the skin. */
export const skin = (t: number, f: number, e = 0): P3 => {
  const a = (f * Math.PI) / 180;
  const r = half(t);
  return [t * LONG, Math.sin(a) * (r + e), Math.cos(a) * (r * WIDE + e)];
};

/** The rounded end of its snout before the skin's first ring, which is open: metres before it and the share of its radius; and its tip. */
export const SNOUT = [[0, 1], [0.09, 0.7], [0.16, 0.19]] as const;
export const TIP = 0.178;

/** A point of the snout: on its ring `i` at the angle `f`, `e` over it. */
export const snoutAt = (i: number, f: number, e = 0): P3 => {
  const [before, wide] = SNOUT[i]!;
  const [, y, z] = skin(0, f);
  const r = Math.hypot(y, z);
  return [-before - e, y * wide + (y / r) * e, z * wide + (z / r) * e];
};

/** The red patches of its back and sides. */
export const patch = (t: number, f: number): boolean =>
  ([[0.27, 55, 0.085, 62], [0.5, 75, 0.1, 75], [0.74, 60, 0.075, 95], [0.4, -30, 0.04, 28], [0.96, 0, 0.05, 200]] as const).some(([a, b, c, d]) => ((t - a) / c) ** 2 + ((f - b) / d) ** 2 < 1);
/** The same on both of its sides. */
export const patched = (t: number, f: number): boolean => patch(t, f) || (Math.abs(f) > 90 && patch(t, (f < 0 ? -1 : 1) * (180 - Math.abs(f))));

/** A direction of the world as the fish has it at `t` in its rest. */
const own = (t: number, d: P3): P3 => {
  const f = restFrame(t * LONG);
  return [dot(d, f.t), dot(d, f.up), dot(d, f.out)];
};

export type FinName = "tailTop" | "tailLow" | "back" | "breast" | "belly" | "vent";
/** A fin: a fan of rays from its root on the skin out to its edge. */
export interface Fin {
  readonly name: FinName;
  readonly root: readonly P3[];
  readonly edge: readonly P3[];
}

const fan = (name: FinName, rays: number, a: P3, b: P3, tip: (q: number, i: number, root: P3) => P3): Fin => {
  const root = Array.from({ length: rays + 1 }, (_, i) => mix(a, b, i / rays));
  return { name, root, edge: root.map((r, i) => tip(i / rays, i, r)) };
};

/** Every other ray is longer: the edge is ragged. */
const ragged = (i: number, short: number): number => (i % 2 ? short : 1.05);

export const fins = (): Fin[] => {
  const [top, low, end]: P3[] = [skin(0.985, 85), skin(0.985, -85), [LONG, 0, 0]];
  const [up, tilt] = [own(1, LEANS), (h: number, b: number) => own(1, way(0, h, b))];
  const to = (from: P3, dir: P3, long: number, q: number, i: number): P3 => add(from, unit(dir), long * (0.72 + 0.28 * Math.sin(q * Math.PI)) * ragged(i, 0.9));
  return [
    fan("tailTop", 6, top!, end!, (q, i, r) => to(r, mix(add([0.45, 0, 0], up), add([1, 0, 0], tilt(0.25, 0.3)), q), 2.75, q, i)),
    fan("tailLow", 6, end!, low!, (q, i, r) => to(r, mix(add([1, 0, 0], tilt(-0.05, 0.4)), add([0.9, 0, 0], up, -0.85), q), 2.35, q, i)),
    fan("back", 8, skin(0.3, 90, -0.05), skin(0.66, 90, -0.05), (q, i) => add(skin(0.37 + 0.36 * q, 90), [0, 1, 0], (0.92 - 0.52 * q) * ragged(i, 0.93) * Math.min(1, 0.55 + q * 3))),
    fan("breast", 6, skin(0.27, -28, 0.02), skin(0.32, -48, 0.02), (q, i, r) => add(r, unit([0.45 + 0.75 * q, -0.75 + 0.35 * q, 0.85 - 0.35 * q]), 1.5 * (0.75 + 0.25 * Math.sin(q * Math.PI)) * ragged(i, 0.92))),
    fan("belly", 4, skin(0.56, -80), skin(0.62, -84), (q, i, r) => add(r, unit([0.5 + 0.8 * q, -1, 0.3]), 0.95 * ragged(i, 0.9))),
    fan("vent", 3, skin(0.8, -85), skin(0.86, -85), (q, i, r) => add(r, unit([0.5 + 0.9 * q, -1, 0]), 0.7 * ragged(i, 0.9))),
  ];
};

/** Its two whiskers. */
export const whiskers = (): P3[][] =>
  ([[0.03, -30, [-0.35, -0.75, 0.55], 1.35], [0.055, -48, [0.1, -0.95, 0.35], 1.05]] as const).map(([t, f, d, l]) => {
    const dir = unit(own(t, way(d[0], d[1], d[2])));
    return Array.from({ length: 6 }, (_, i) => {
      const q = i / 5;
      return add(add(skin(t, f), dir, l * q), own(t, way(Math.sin(q * 4) * -0.22, -0.25 * q * q, 0)));
    });
  });

/** How a part of it moves: `sway` from side to side with the tail, `flap` a fin's own beat along `y` and `z`, `lag` behind the root (rad). */
export interface Motion {
  readonly sway: number;
  readonly flap: readonly [y: number, z: number];
  readonly lag: number;
}

/** The sculpture's beat: seconds to a beat of the tail and of the fins, and how far the tail's end goes out (m). */
export const BEAT = { tail: 7, fin: 5, wide: 0.46, from: 0.7 } as const;

/** How far a point `s` along it swings with the tail, 0..1 at the tail's end: still up to its stand's second post. */
export const swayAt = (s: number, from: number = BEAT.from): number => {
  const q = Math.max(0, (s / LONG - from) / (1.27 - from));
  return Math.min(1.1, q * q * (0.4 + 0.6 * q) + 0.12 * q);
};

const FLAPS: Readonly<Partial<Record<FinName, readonly [number, number, number]>>> = { breast: [0.3, 0.16, 0], back: [0, 0.12, 1.1], belly: [0.05, 0.16, 2.1], vent: [0.02, 0.1, 2.8] };

/** The motion of a point of a fin `out` of the way to its edge (0..1). */
export const finMotion = (name: FinName, at: P3, out: number): Motion => {
  const [y, z, lag] = FLAPS[name] ?? [0, 0, 0];
  return { sway: swayAt(at[0]), flap: [y * out, z * out], lag };
};
