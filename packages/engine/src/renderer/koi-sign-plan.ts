import { SUPER_MARK } from "../npr/toon-panes";
import { plainMeta } from "./mapcity/facade-frame";
import { MeshSink, type Rgba, type Vec, hexColor } from "./mesh-sink";

/**
 * Neon Koi's sign over its aquarium (ADR-0143 P4), of one family with the carp over the roof: letters bent of neon tubes in
 * the carp's coral and pink on dark sheet metal cut into scales. Two versions wait for the user's choice: "scales", a board
 * of scales the whole way with a small carp before the name, and "wave", taller letters over a crest of scales with the
 * carp leaping at its end. Metres from the plate's middle on the wall: u to the reader's right, y up, w out from the wall.
 */
export type KoiSignLook = "scales" | "wave";

type P3 = readonly [u: number, y: number, w: number];
type P2 = readonly [u: number, y: number];
type Tube = "coral" | "pink";

/** The rows of the tubes' texture. */
export const TUBE_ROW: Readonly<Record<Tube, number>> = { coral: 0.25, pink: 0.75 };

/** Turns a point or a direction of the sign into the world's axes about the plate's middle. */
export type SignFrame = (p: P3) => Vec;

export interface KoiSignPlan {
  /** The sheet metal, for the facades' material. */
  readonly metal: MeshSink;
  /** The tubes, uv = (across the tube, `TUBE_ROW`). */
  readonly tubes: MeshSink;
  /** The tubes' light seen from in front (m²). */
  readonly light: number;
}

const META = plainMeta(0.3);
/** The alpha of the superstructures' steel, and the carp's. */
const STEEL = SUPER_MARK;
const DARK = hexColor("#100d18", STEEL);
const SCALES: readonly Rgba[] = ["#343a52", "#2b3046", "#3d3850", "#2a2f44", "#4a2f45"].map((c) => hexColor(c, STEEL));

const arc = (cu: number, cy: number, ru: number, ry: number, from: number, to: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cu + ru * Math.cos(a), cy + ry * Math.sin(a)];
  });

/** A letter's tubes in a box 1 high: how wide it is, and its strokes. */
const LETTERS: Readonly<Record<string, { readonly wide: number; readonly strokes: readonly (readonly P2[])[] }>> = {
  N: { wide: 0.86, strokes: [[[0, 0], [0, 1], [0.86, 0], [0.86, 1]]] },
  E: { wide: 0.72, strokes: [[[0.72, 1], ...arc(0.16, 0.84, 0.16, 0.16, 90, 180, 3), ...arc(0.16, 0.16, 0.16, 0.16, 180, 270, 3), [0.72, 0]], [[0.04, 0.51], [0.6, 0.51]]] },
  O: { wide: 0.94, strokes: [[...arc(0.64, 0.7, 0.3, 0.3, 0, 90, 4), ...arc(0.3, 0.7, 0.3, 0.3, 90, 180, 4), ...arc(0.3, 0.3, 0.3, 0.3, 180, 270, 4), ...arc(0.64, 0.3, 0.3, 0.3, 270, 360, 4), [0.94, 0.7]]] },
  K: { wide: 0.8, strokes: [[[0, 0], [0, 1]], [[0.78, 1], [0.08, 0.46]], [[0.27, 0.6], [0.8, 0]]] },
  I: { wide: 0, strokes: [[[0, 0], [0, 1]]] },
};

/** A carp a metre long, its nose at the left: its back with the tail and the fin, its belly, its eye. */
const CARP: { readonly back: readonly (readonly P2[])[]; readonly belly: readonly (readonly P2[])[] } = {
  back: [
    [[0, 0.01], [0.07, 0.09], [0.18, 0.16], [0.32, 0.18], [0.5, 0.13], [0.7, 0.045], [0.84, 0.14], [0.98, 0.23], [0.92, 0.02], [0.98, -0.17], [0.82, -0.09], [0.7, -0.03]],
    [[0.24, 0.18], [0.35, 0.28], [0.42, 0.25], [0.52, 0.13]],
  ],
  belly: [[[0, 0.01], [0.05, -0.05], [0.18, -0.12], [0.34, -0.14], [0.52, -0.1], [0.7, -0.03]], arc(0.13, 0.05, 0.022, 0.022, 0, 360, 6), [[0.27, -0.03], [0.35, -0.16], [0.42, -0.04]]],
};

/** How far a tube's corner reaches at most, in its own half widths: a sharper bend is cut off, not drawn to a spike. */
const MITRE = 1.8;

class Bench {
  readonly metal = new MeshSink();
  readonly tubes = new MeshSink();
  light = 0;

  constructor(private readonly at: SignFrame) {}

  /** A flat piece of four corners (three: the last twice) facing `n`. */
  plate(c: readonly [P3, P3, P3, P3], n: P3, color: Rgba): void {
    this.metal.quad([this.at(c[0]), this.at(c[1]), this.at(c[2]), this.at(c[3])], this.at(n), color, undefined, META);
  }

  /** A tube bent along `line`: three faces with a hot core, `r` its half. */
  tube(line: readonly P2[], w: number, r: number, color: Tube): void {
    const row = TUBE_ROW[color];
    const n = line.length;
    // Across the tube at each bend, longer where it turns, so its width stays.
    const side = line.map((p, i): P2 => {
      const dir = (a: P2, b: P2): P2 => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      };
      const d0 = i > 0 ? dir(line[i - 1]!, p) : dir(p, line[1]!);
      const d1 = i < n - 1 ? dir(p, line[i + 1]!) : d0;
      const [mx, my] = [d0[0] + d1[0], d0[1] + d1[1]];
      const l = Math.hypot(mx, my) || 1;
      const k = Math.min(MITRE, l / (mx * d0[0] + my * d0[1]));
      return [(-my / l) * r * k, (mx / l) * r * k];
    });
    const profile: readonly P2[] = [[-1, 0], [-0.5, 0.87], [0.5, 0.87], [1, 0]];
    const point = (i: number, k: number): P3 => [line[i]![0] + side[i]![0] * profile[k]![0], line[i]![1] + side[i]![1] * profile[k]![0], w + r * profile[k]![1]];
    for (let i = 0; i + 1 < n; i++) {
      this.light += 2 * r * Math.hypot(line[i + 1]![0] - line[i]![0], line[i + 1]![1] - line[i]![1]);
      for (let k = 0; k < 3; k++) {
        const [a, b] = [0.5 + 0.5 * profile[k]![0], 0.5 + 0.5 * profile[k + 1]![0]];
        this.tubes.quad([this.at(point(i, k)), this.at(point(i + 1, k)), this.at(point(i + 1, k + 1)), this.at(point(i, k + 1))], this.at([0, 0, 1]), [1, 1, 1, 1], [[a, row], [a, row], [b, row], [b, row]]);
      }
    }
  }

  /** Scales in rows under `top(u)` as far down as `low(u)`, each lifting at its tip over the next row; `w` the sheet behind them. */
  scales(from: number, to: number, top: (u: number) => number, low: (u: number) => number, w: number): void {
    const [wide, high] = [0.21, 0.17];
    const count = Math.round((to - from) / wide);
    const step = (to - from) / count;
    const rows = Math.ceil(Math.max(...Array.from({ length: count }, (_, k) => top(from + (k + 0.5) * step) - low(from + (k + 0.5) * step))) / high);
    // Every other row half a scale on, one scale shorter.
    for (let r = rows - 1; r >= 0; r--) for (let k = 0; k <= count - (r % 2); k++) {
      const u = from + (k + (r % 2) * 0.5) * step;
      const y = top(u) - r * high;
      if (y - high < low(u) - 0.02) continue;
      const [a, b] = [Math.max(from, u - step * 0.47), Math.min(to, u + step * 0.47)];
      const [y1, y2] = [y - high * 0.75, y - high * 1.35];
      const color = SCALES[(r * 3 + k * 7 + ((k * k) % 5)) % SCALES.length]!;
      const [near, far] = [w + 0.045, w + 0.055];
      this.plate([[a, y, w + 0.005], [b, y, w + 0.005], [b, y1, near], [a, y1, near]], [0, 0.2, 1], color);
      this.plate([[a, y1, near], [b, y1, near], [u, y2, far], [u, y2, far]], [0, 0.1, 1], color);
    }
  }

  /** The sheet behind the scales, its foot along `low`, from the wall at `back` out to `w`. */
  sheet(from: number, to: number, top: (u: number) => number, low: (u: number) => number, back: number, w: number): void {
    const n = 14;
    for (let i = 0; i < n; i++) {
      const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
      this.plate([[a, low(a), w], [b, low(b), w], [b, top(b), w], [a, top(a), w]], [0, 0, 1], DARK);
      this.plate([[a, low(a), back], [b, low(b), back], [b, low(b), w], [a, low(a), w]], [0, -1, 0], DARK);
      this.plate([[a, top(a), back], [b, top(b), back], [b, top(b), w + 0.03], [a, top(a), w + 0.03]], [0, 1, 0], SCALES[0]!);
      this.plate([[a, top(a) - 0.05, w + 0.03], [b, top(b) - 0.05, w + 0.03], [b, top(b), w + 0.03], [a, top(a), w + 0.03]], [0, 0, 1], SCALES[0]!);
    }
    for (const [u, s] of [[from, -1], [to, 1]] as const) this.plate([[u, low(u), back], [u, low(u), w], [u, top(u), w], [u, top(u), back]], [s, 0, 0], DARK);
  }

  /** The name from `u` on: each letter a thick tube with a thin one of the other colour beside it; returns where it ends. */
  name(u: number, foot: (u: number) => number, high: number, w: number, colors: readonly [Tube, Tube], gap: number): number {
    let x = u;
    for (const ch of "NEON KOI") {
      const l = LETTERS[ch];
      if (!l) {
        x += 0.5 * high;
        continue;
      }
      const y = foot(x + (l.wide * high) / 2);
      for (const stroke of l.strokes) {
        this.tube(stroke.map(([a, b]) => [x + a * high, y + b * high]), w, 0.04, colors[0]);
        this.tube(stroke.map(([a, b]) => [x + a * high + 0.06, y + b * high - 0.05]), w - 0.03, 0.011, colors[1]);
      }
      x += l.wide * high + gap;
    }
    return x - gap;
  }

  carp(u: number, y: number, long: number, tilt: number, w: number): void {
    const [c, s] = [Math.cos(tilt) * long, Math.sin(tilt) * long];
    const place = ([a, b]: P2): P2 => [u + a * c - b * s, y + a * s + b * c];
    for (const line of CARP.back) this.tube(line.map(place), w, 0.028, "coral");
    for (const line of CARP.belly) this.tube(line.map(place), w, 0.021, "pink");
  }
}

/** The plate is 7 m long (`interiors.ts`); the sheet metal hangs a hand lower and higher than it, under the sills and over the arches of the windows. */
const HALF = 3.5;

const scalesSign = (b: Bench): void => {
  const top = (): number => 0.41;
  const low = (): number => -0.3;
  b.sheet(-HALF, HALF, top, low, 0, 0.26);
  b.scales(-HALF, HALF, () => 0.37, () => -0.39, 0.26);
  const w = 0.36;
  b.carp(-3.3, 0.02, 1.2, 0, w);
  b.name(-1.82, () => -0.28, 0.61, w, ["coral", "pink"], 0.22);
};

const waveSign = (b: Bench): void => {
  // One long crest: high at the left end, low under the name, up again under the leaping carp.
  const crest = (u: number): number => -0.17 + 0.07 * Math.cos(((u + HALF) / (2 * HALF)) * 2 * Math.PI * 1.5);
  b.sheet(-HALF, HALF, crest, () => -0.37, 0, 0.24);
  b.scales(-HALF, HALF, (u) => crest(u) - 0.04, () => -0.45, 0.24);
  const line = (dy: number, amp: number): P2[] => Array.from({ length: 43 }, (_, i) => {
    const u = -HALF + 0.06 + ((2 * HALF - 0.12) * i) / 42;
    return [u, crest(u) + dy + amp * Math.sin(u * 5.2)];
  });
  b.tube(line(-0.02, 0.015), 0.33, 0.026, "coral");
  b.name(-3.15, (u) => crest(u) + 0.07, 0.56, 0.36, ["pink", "coral"], 0.24);
  b.carp(1.9, 0.02, 1.35, 0.14, 0.36);
};

export const planKoiSign = (look: KoiSignLook, frame: SignFrame): KoiSignPlan => {
  const bench = new Bench(frame);
  (look === "scales" ? scalesSign : waveSign)(bench);
  return bench;
};
