/** What is left of a recording without its tones (Crackdown 2's "residual"): the crunch a generator's tones go on. */
import { fft } from "./miary";

const SIZE = 2048;
const HOP = SIZE / 4;
/** Frames and bins either way of a median: a tone lasts over the first, a click spreads over the second. */
const LASTS = 8;
const SPREADS = 12;

const median = (xs: number[]): number => xs.sort((a, b) => a - b)[xs.length >> 1]!;

/** The sound less what stays at one pitch for long (median filtering, Fitzgerald 2010), as long as it was. */
export const residue = (x: Float32Array): Float32Array => {
  const window = Float64Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE));
  const count = Math.ceil((x.length + SIZE) / HOP);
  const frames = Array.from({ length: count }, (_, f) => {
    const re = Float64Array.from(window, (w, i) => w * (x[f * HOP - SIZE / 2 + i] ?? 0));
    const im = new Float64Array(SIZE);
    fft(re, im);
    return { re, im, size: Float64Array.from({ length: SIZE / 2 + 1 }, (_, k) => Math.hypot(re[k]!, im[k]!)) };
  });
  const out = new Float32Array(x.length);
  frames.forEach((frame, f) => {
    for (let k = 0; k <= SIZE / 2; k++) {
      const tone: number[] = [];
      for (let g = Math.max(0, f - LASTS); g <= Math.min(count - 1, f + LASTS); g++) tone.push(frames[g]!.size[k]!);
      const click: number[] = [];
      for (let b = Math.max(0, k - SPREADS); b <= Math.min(SIZE / 2, k + SPREADS); b++) click.push(frame.size[b]!);
      const [t, c] = [median(tone) ** 2, median(click) ** 2];
      const kept = c + t > 0 ? c / (c + t) : 0;
      for (const b of k === 0 || k === SIZE / 2 ? [k] : [k, SIZE - k]) {
        frame.re[b] = frame.re[b]! * kept;
        frame.im[b] = frame.im[b]! * kept;
      }
    }
    // The inverse by the forward: conjugate in, and the real part is the answer. Hann twice at a quarter's hop sums to 1.5.
    const im = frame.im.map((v) => -v);
    fft(frame.re, im);
    for (let i = 0; i < SIZE; i++) {
      const at = f * HOP - SIZE / 2 + i;
      if (at >= 0 && at < out.length) out[at] = out[at]! + (frame.re[i]! * window[i]!) / SIZE / 1.5;
    }
  });
  return out;
};
