import { PI, TAU, cosTurn, exp, sinTurn } from "./math";

/** A seeded stream of numbers in [0, 1) (mulberry32): integers only, the same bits in every engine. */
export type Random = () => number;

export const randomOf = (seed: number): Random => {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** A number around 1, within `spread` either way. */
export const around = (random: Random, spread: number): number => 1 + spread * (2 * random() - 1);

/** A value over time, `rate` points a second, straight between them, held at the ends. */
export interface Curve {
  readonly rate: number;
  readonly values: ArrayLike<number>;
}

export const at = (curve: Curve, t: number): number => {
  const last = curve.values.length - 1;
  const x = t * curve.rate;
  if (x <= 0) return curve.values[0]!;
  if (x >= last) return curve.values[last]!;
  const i = Math.floor(x);
  return curve.values[i]! + (curve.values[i + 1]! - curve.values[i]!) * (x - i);
};

/** Under this a filter's state is zeroed: numbers near 1e-310 slow a fading voice some 30 times. */
const SILENT = 1e-15;
export const settled = (x: number): number => (x < SILENT && x > -SILENT ? 0 : x);

/** One-pole low-pass; the high-pass is what it leaves (`x - low(x)`). */
export class OnePole {
  private y = 0;
  private readonly a: number;

  constructor(cutoff: number, sampleRate: number) {
    this.a = 1 - exp((-TAU * cutoff) / sampleRate);
  }

  low(x: number): number {
    this.y = settled(this.y + this.a * (x - this.y));
    return this.y;
  }

  high(x: number): number {
    return x - this.low(x);
  }
}

/** Two-pole band-pass (Audio EQ Cookbook, 0 dB at the centre). */
export class BandPass {
  private readonly b: number;
  private readonly a1: number;
  private readonly a2: number;
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;

  constructor(centre: number, q: number, sampleRate: number) {
    const turn = centre / sampleRate;
    const alpha = sinTurn(turn) / (2 * q);
    this.b = alpha / (1 + alpha);
    this.a1 = (-2 * cosTurn(turn)) / (1 + alpha);
    this.a2 = (1 - alpha) / (1 + alpha);
  }

  next(x: number): number {
    const y = this.b * (x - this.x2) - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = settled(y);
    return y;
  }
}

/** A delay by a part of a sample too (linear between two). */
export class Delay {
  private readonly line: Float64Array;
  private readonly whole: number;
  private readonly part: number;
  private i = 0;

  constructor(seconds: number, sampleRate: number) {
    const n = Math.max(1, seconds * sampleRate);
    this.whole = Math.floor(n);
    this.part = n - this.whole;
    this.line = new Float64Array(this.whole + 2);
  }

  /** What went in the delay ago; read before this sample's `push`. */
  read(): number {
    const n = this.line.length;
    const k = this.i - this.whole;
    const a = this.line[k < 0 ? k + n : k]!;
    const b = this.line[k < 1 ? k - 1 + n : k - 1]!;
    return a + (b - a) * this.part;
  }

  push(x: number): void {
    this.line[this.i] = settled(x);
    this.i = this.i + 1 === this.line.length ? 0 : this.i + 1;
  }
}

/** One decaying tone: a rotating pair, struck by adding to it. */
export const ring = (out: Float32Array, hits: readonly (readonly [sample: number, push: number])[], f: number, decay: number, sampleRate: number): void => {
  const r = exp(-decay / sampleRate);
  const c = r * cosTurn(f / sampleRate);
  const s = r * sinTurn(f / sampleRate);
  let re = 0;
  let im = 0;
  for (let h = 0; h < hits.length; h++) {
    const [from, push] = hits[h]!;
    const to = Math.min(out.length, hits[h + 1]?.[0] ?? out.length);
    re += push;
    for (let i = from; i < to; i++) {
      out[i] = out[i]! + im;
      const next = c * re - s * im;
      im = s * re + c * im;
      re = next;
      if (re * re + im * im < SILENT) {
        re = 0;
        im = 0;
        break;
      }
    }
  }
};

/** The spectrum of a push of the length `tau` (1 - cos, unit impulse) at `f`: 1 when slow, falling fast past 1/tau. */
export const pushAt = (f: number, tau: number): number => {
  const x = f * tau;
  if (x < 1e-6) return 1;
  const gap = 1 - x * x;
  return gap < 1e-4 && gap > -1e-4 ? 0.5 : sinTurn(x / 2) / (PI * x * gap);
};

/** Full scale is never reached: straight up to some -12 dB, rounded over above. */
export const round = (x: number): number => x / Math.sqrt(1 + x * x);

/** The last `seconds` faded out, and the sum rounded under full scale at `gain`. */
export const finish = (x: Float32Array, gain: number, sampleRate: number, seconds = 0.02): Float32Array => {
  const n = Math.min(x.length, Math.floor(seconds * sampleRate));
  for (let i = 0; i < x.length; i++) {
    const left = x.length - 1 - i;
    x[i] = round(x[i]! * gain) * (left < n ? left / n : 1);
  }
  return x;
};
