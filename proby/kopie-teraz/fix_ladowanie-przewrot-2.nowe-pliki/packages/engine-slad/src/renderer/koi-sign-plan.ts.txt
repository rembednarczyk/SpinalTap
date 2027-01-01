import { SUPER_MARK } from "../npr/toon-panes";
import { plainMeta } from "./mapcity/facade-frame";
import { MeshSink, type Rgba, type Vec, hexColor } from "./mesh-sink";

/**
 * Neon Koi's sign over its aquarium (ADR-0143 P4), of one family with the carp over the roof: letters bent of neon tubes in
 * the carp's pink on a crest of dark scales, with the carp itself leaping at its end. The user chose this wave over a board
 * of scales. Metres from the plate's middle on the wall: u to the reader's right, y up, w out from the wall.
 */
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
  /** The tubes, uv = (across the tube, `TUBE_ROW`); uv2 on the letters': which way and how far a corner goes as its tube is a half wider (`FarTube`). */
  readonly tubes: MeshSink;
  /** The tubes' light seen from in front (m²). */
  readonly light: number;
}

const META = plainMeta(0.3);
/** The alpha of the superstructures' steel, and the carp's. */
const STEEL = SUPER_MARK;
const DARK = hexColor("#100d18", STEEL);
const SCALES: readonly Rgba[] = ["#20243a", "#1a1e30", "#262338", "#191c2c", "#2e1d2e"].map((c) => hexColor(c, STEEL));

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

/** A tube across, in its halves: to the side, out from the metal, and where in the texture. As deep as round glass is, so the letters keep their width as one walks up along the wall. */
const PROFILE: readonly (readonly [side: number, out: number, tex: number])[] = [[-1, 0, 0.06], [-0.7, 1.3, 0.3], [0, 1.75, 0.5], [0.7, 1.3, 0.7], [1, 0, 0.94]];

class Bench {
  readonly metal = new MeshSink();
  readonly tubes = new MeshSink();
  light = 0;

  constructor(private readonly at: SignFrame) {}

  /** A flat piece of four corners (three: the last twice) facing `n`. */
  plate(c: readonly [P3, P3, P3, P3], n: P3, color: Rgba): void {
    this.metal.quad([this.at(c[0]), this.at(c[1]), this.at(c[2]), this.at(c[3])], this.at(n), color, undefined, META);
  }

  /** A tube bent along `line`: four faces with a hot core, `r` its half; no higher than `HIGH`, where the sharp corners of the N end flat. `far`: it is drawn wider from afar. */
  tube(line: readonly P2[], w: number, r: number, color: Tube, far = false): void {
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
    const point = (i: number, k: number): P3 => [line[i]![0] + side[i]![0] * PROFILE[k]![0], Math.min(HIGH, line[i]![1] + side[i]![1] * PROFILE[k]![0]), w + r * PROFILE[k]![1]];
    for (let i = 0; i + 1 < n; i++) {
      this.light += 2 * r * Math.hypot(line[i + 1]![0] - line[i]![0], line[i + 1]![1] - line[i]![1]);
      for (let k = 0; k + 1 < PROFILE.length; k++) {
        const [a, b] = [PROFILE[k]![2], PROFILE[k + 1]![2]];
        this.tubes.quad([this.at(point(i, k)), this.at(point(i + 1, k)), this.at(point(i + 1, k + 1)), this.at(point(i, k + 1))], this.at([0, 0, 1]), [1, 1, 1, 1], [[a, row], [a, row], [b, row], [b, row]]);
        if (!far) continue;
        const wider = ([j, q]: readonly [number, number]): number[] => {
          const v = this.at([(side[j]![0] / r) * PROFILE[q]![0], (side[j]![1] / r) * PROFILE[q]![0], 0]);
          return [v.x, v.y];
        };
        this.tubes.uvs2.splice(-8, 8, ...([[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]] as const).flatMap(wider));
      }
    }
  }

  /** Scales in rows under `top(u)` as far down as `low(u)`, each lifting at its tip over the next row; `w` the sheet behind them. */
  scales(from: number, to: number, top: (u: number) => number, low: (u: number) => number, w: number): void {
    const [wide, high] = [0.21, 0.13];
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

  /** A band of dark metal behind a tube, `half` its half, no higher than `HIGH`: the tube stands off the wall's light by it. */
  back(line: readonly P2[], w: number, half: number): void {
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [du, dy] = [((b[0] - a[0]) / l) * half, ((b[1] - a[1]) / l) * half];
      const at = (p: P2, along: number, across: number): P3 => [p[0] + du * along - dy * across, Math.min(HIGH, p[1] + dy * along + du * across), w];
      // Half its width past its ends, so the bends close.
      this.plate([at(a, -0.7, -1), at(b, 0.7, -1), at(b, 0.7, 1), at(a, -0.7, 1)], [0, 0, 1], DARK);
    }
  }

  /** The name from `u` on, each letter a tube on its dark band; returns where it ends. */
  name(u: number, foot: (u: number) => number, high: number, w: number): number {
    let x = u;
    for (const ch of "NEON KOI") {
      const l = LETTERS[ch];
      if (!l) {
        x += WORDS - GAP;
        continue;
      }
      const y = foot(x + (l.wide * high) / 2);
      for (const stroke of l.strokes) {
        const line = stroke.map(([a, b]): P2 => [x + a * high, y + b * high]);
        this.tube(line, w, TUBE.letter, "pink", true);
        this.back(line, w - 0.015, BAND.letter);
      }
      x += l.wide * high + GAP;
    }
    return x - GAP;
  }

  carp(u: number, y: number, long: number, tilt: number, w: number): void {
    const [c, s] = [Math.cos(tilt) * long, Math.sin(tilt) * long];
    const place = ([a, b]: P2): P2 => [u + a * c - b * s, y + a * s + b * c];
    for (const [lines, r, color] of [[CARP.back, TUBE.back, "coral"], [CARP.belly, TUBE.belly, "pink"]] as const)
      for (const line of lines.map((l) => l.map(place))) {
        this.tube(line, w, r, color);
        this.back(line, w - 0.015, BAND.carp);
      }
  }
}

/** The plate is 7 m long (`interiors.ts`); the sign hangs between the arches of the windows under it and the sills over it. */
const HALF = 3.5;
/** The highest anything of it reaches: 3 cm under the first floor's sills. */
const HIGH = 0.395;
/** The halves of the tubes (m): the letters', the crest's line, the carp's back and its belly. With the carp over the roof they keep to 2 hundredths of the wall. */
export const TUBE = { letter: 0.048, crest: 0.0115, back: 0.028, belly: 0.022 } as const;
/** The halves of the dark bands behind them. */
const BAND = { letter: 0.066, carp: 0.044 } as const;
/** Between two letters, and between the two words (m). */
const GAP = 0.275;
const WORDS = 0.68;

export const planKoiSign = (frame: SignFrame): KoiSignPlan => {
  const b = new Bench(frame);
  // One long crest: high at the left end, low under the name, up again under the leaping carp.
  const crest = (u: number): number => -0.255 + 0.045 * Math.cos(((u + HALF) / (2 * HALF)) * 2 * Math.PI * 1.5);
  b.sheet(-HALF, HALF, crest, () => -0.42, 0, 0.24);
  b.scales(-HALF, HALF, (u) => crest(u) - 0.03, () => -0.47, 0.24);
  b.tube(Array.from({ length: 43 }, (_, i): P2 => {
    const u = -HALF + 0.06 + ((2 * HALF - 0.12) * i) / 42;
    return [u, crest(u) - 0.02 + 0.015 * Math.sin(u * 5.2)];
  }), 0.33, TUBE.crest, "coral");
  b.name(-3.2, (u) => crest(u) + 0.054, 0.505, 0.36);
  b.carp(1.9, -0.03, 1.2, 0.1, 0.36);
  return b;
};
