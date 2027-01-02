/** Listening files: sounds brought to one loudness, joined with silence, and blind pairs with their key apart (ADR-0146). */
import { heard, peak } from "./miary";

/** Highest sample of a listening file: an MP3 rounds some 1 dB over what went in. */
export const CEILING = 10 ** (-2 / 20);

const scaled = (x: Float32Array, gain: number): Float32Array => x.map((v) => v * gain);

/** The sounds at one loudness, the highest that keeps every peak under the ceiling (and under `most` LUFS). */
export const level = (sounds: readonly Float32Array[], sampleRate: number, most = -16): Float32Array[] => {
  const loud = sounds.map((x) => heard(x, sampleRate));
  const target = Math.min(most, ...sounds.map((x, i) => loud[i]! + 20 * Math.log10(CEILING / Math.max(peak(x), 1e-9))));
  return sounds.map((x, i) => scaled(x, 10 ** ((target - loud[i]!) / 20)));
};

/** The sounds as loud to each other as they are, the highest peak of all at the ceiling. */
export const together = (sounds: readonly Float32Array[]): Float32Array[] => {
  const gain = CEILING / Math.max(...sounds.map(peak), 1e-9);
  return sounds.map((x) => scaled(x, gain));
};

/** One after another, `gap` seconds of silence between and at the end. */
export const joined = (sounds: readonly Float32Array[], sampleRate: number, gap = 1): Float32Array => {
  const silence = Math.round(gap * sampleRate);
  const out = new Float32Array(sounds.reduce((n, x) => n + x.length + silence, 0));
  let at = 0;
  for (const x of sounds) {
    out.set(x, at);
    at += x.length + silence;
  }
  return out;
};

/** A piece of a sound with its ends faded over 30 ms. */
export const piece = (x: Float32Array, from: number, to: number, sampleRate: number): Float32Array => {
  const out = x.slice(Math.round(from * sampleRate), Math.round(to * sampleRate));
  const n = Math.round(0.03 * sampleRate);
  for (let i = 0; i < n; i++) {
    out[i] = (out[i]! * i) / n;
    out[out.length - 1 - i] = (out[out.length - 1 - i]! * i) / n;
  }
  return out;
};

export interface Pair {
  readonly what: string;
  /** Today's sound and the new one, by version and sound. */
  readonly old: readonly [name: string, sound: Float32Array];
  readonly made: readonly [name: string, sound: Float32Array];
}
export interface BlindPair {
  readonly file: string;
  readonly what: string;
  readonly a: string;
  readonly b: string;
  readonly sounds: readonly [Float32Array, Float32Array];
}

/** A seeded order (Park and Miller's numbers): the same files for the same seed. */
const shuffler = (seed: number): (() => number) => {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
};

/** The pairs in a drawn order, each with a drawn side for the old sound, and one control: the first pair's old sound twice. */
export const blind = (pairs: readonly Pair[], seed: number, sampleRate: number): BlindPair[] => {
  const random = shuffler(seed);
  const first = pairs[0]!;
  const all: Pair[] = [...pairs, { what: "kontrolna", old: first.old, made: first.old }];
  const drawn = all.map((p) => ({ p, at: random(), swap: random() < 0.5 })).sort((x, y) => x.at - y.at);
  return drawn.map(({ p, swap }, i) => {
    const [old, made] = level([p.old[1], p.made[1]], sampleRate);
    return { file: `para-${String(i + 1).padStart(2, "0")}`, what: p.what, a: swap ? p.made[0] : p.old[0], b: swap ? p.old[0] : p.made[0], sounds: swap ? [made!, old!] : [old!, made!] };
  });
};
