/** What the tool measures of a sound: level, loudness, brightness, tones (ADR-0146). No sound is judged here. */

export const db = (x: number): number => 20 * Math.log10(Math.max(x, 1e-12));

export const peak = (x: Float32Array): number => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

/** Loudest 50 ms, RMS in dBFS: the game's own measure of a short sound (`tools/audio_levels.py`). */
export const burst = (x: Float32Array, sampleRate: number): number => {
  const w = Math.floor(sampleRate * 0.05);
  let best = 0;
  for (let i = 0; i < x.length; i += w) {
    let sum = 0;
    for (let k = i; k < Math.min(i + w, x.length); k++) sum += x[k]! * x[k]!;
    best = Math.max(best, sum / w);
  }
  return db(Math.sqrt(best));
};

/** In-place FFT of a length that is a power of two. */
export const fft = (re: Float64Array, im: Float64Array): void => {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j]!, re[i]!];
      [im[i], im[j]] = [im[j]!, im[i]!];
    }
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    for (let k = 0; k < half; k++) {
      const c = Math.cos((-2 * Math.PI * k) / size);
      const s = Math.sin((-2 * Math.PI * k) / size);
      for (let i = k; i < n; i += size) {
        const r = re[i + half]! * c - im[i + half]! * s;
        const q = re[i + half]! * s + im[i + half]! * c;
        re[i + half] = re[i]! - r;
        im[i + half] = im[i]! - q;
        re[i] = re[i]! + r;
        im[i] = im[i]! + q;
      }
    }
  }
};

/** Power by frequency of the whole sound (Hann window, padded): `power[i]` at `i·step` Hz. */
export const spectrum = (x: Float32Array, sampleRate: number): { power: Float64Array; step: number } => {
  let n = 1024;
  while (n < x.length) n *= 2;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < x.length; i++) re[i] = x[i]! * (0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / x.length));
  fft(re, im);
  return { power: Float64Array.from({ length: n / 2 }, (_, i) => re[i]! * re[i]! + im[i]! * im[i]!), step: sampleRate / n };
};

/** The same of a struck sound, which starts at its loudest: no window to fade its start. */
const struckSpectrum = (x: Float32Array, sampleRate: number): { power: Float64Array; step: number } => {
  let n = 1024;
  while (n < x.length) n *= 2;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  re.set(x);
  fft(re, im);
  return { power: Float64Array.from({ length: n / 2 }, (_, i) => re[i]! * re[i]! + im[i]! * im[i]!), step: sampleRate / n };
};

/** Brightness: the mean frequency of a sound's power, Hz. */
export const brightness = (x: Float32Array, sampleRate: number): number => {
  const { power, step } = struckSpectrum(x, sampleRate);
  let sum = 0;
  let all = 0;
  power.forEach((p, i) => {
    sum += p * i * step;
    all += p;
  });
  return all > 0 ? sum / all : 0;
};

/** Octaves' levels from 63 Hz to 8 kHz, dB, the loudest 0. */
export const octaves = (x: Float32Array, sampleRate: number): number[] => {
  const { power, step } = struckSpectrum(x, sampleRate);
  const sums = [63, 125, 250, 500, 1000, 2000, 4000, 8000].map((c) => {
    let s = 0;
    for (let i = Math.ceil(c / Math.SQRT2 / step); i * step < c * Math.SQRT2 && i < power.length; i++) s += power[i]!;
    return s;
  });
  const most = Math.max(...sums, 1e-30);
  return sums.map((s) => Math.round(10 * Math.log10(Math.max(s / most, 1e-9))));
};

/** Power of the tone within `width` of `f`, Hz. */
export const toneAt = (s: { power: Float64Array; step: number }, f: number, width: number): number => {
  let sum = 0;
  for (let i = Math.max(1, Math.ceil((f - width) / s.step)); i * s.step <= f + width && i < s.power.length; i++) sum += s.power[i]!;
  return sum;
};

/**
 * The pitch a steady sound repeats at, Hz, with nothing known of what made it: the highest one whose multiples hold
 * (nearly) as much of its tones, by amplitude, as any lower one's do.
 */
export const repetition = (x: Float32Array, sampleRate: number, low: number, high: number): number => {
  const s = spectrum(x, sampleRate);
  const width = (2 * sampleRate) / x.length;
  const top = Math.min(3000, 12 * high);
  const held = (f: number): number => {
    let sum = 0;
    for (let k = 1; k * f < top; k++) sum += Math.sqrt(toneAt(s, k * f, width)) / Math.sqrt(1 + (k * f) / 1000);
    return sum;
  };
  const tries: [number, number][] = [];
  // Steps a tenth of a tone's width at its 12th multiple.
  for (let f = low; f <= high; f += width / 60) tries.push([f, held(f) * Math.sqrt(f)]);
  return tries.reduce((best, t) => (t[1] > best[1] ? t : best))[0];
};

const biquad = (x: Float64Array, [b0, b1, b2, a1, a2]: readonly [number, number, number, number, number]): Float64Array => {
  const y = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) y[i] = b0 * x[i]! + b1 * (x[i - 1] ?? 0) + b2 * (x[i - 2] ?? 0) - a1 * (y[i - 1] ?? 0) - a2 * (y[i - 2] ?? 0);
  return y;
};

/** The two filters of ITU-R BS.1770's loudness, for any sample rate. */
const weighted = (x: Float64Array, sampleRate: number): Float64Array => {
  const shelf = ((): [number, number, number, number, number] => {
    const k = Math.tan((Math.PI * 1681.974450955533) / sampleRate);
    const q = 0.7071752369554196;
    const vh = 10 ** (3.999843853973347 / 20);
    const vb = vh ** 0.4996667741545416;
    const a0 = 1 + k / q + k * k;
    return [(vh + (vb * k) / q + k * k) / a0, (2 * (k * k - vh)) / a0, (vh - (vb * k) / q + k * k) / a0, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0];
  })();
  const k = Math.tan((Math.PI * 38.13547087602444) / sampleRate);
  const q = 0.5003270373238773;
  const a0 = 1 + k / q + k * k;
  return biquad(biquad(x, shelf), [1, -2, 1, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0]);
};

/** Loudness (LUFS, ITU-R BS.1770-4, gated), a block each `step` s; a sound under 400 ms is taken with silence after it. */
export const loudness = (x: Float32Array, sampleRate: number, step = 0.1): number => {
  const block = Math.round(0.4 * sampleRate);
  const padded = new Float64Array(Math.max(x.length, block));
  padded.set(x);
  const y = weighted(padded, sampleRate);
  const powers: number[] = [];
  for (let i = 0; i + block <= y.length; i += Math.round(step * sampleRate)) {
    let sum = 0;
    for (let k = i; k < i + block; k++) sum += y[k]! * y[k]!;
    powers.push(sum / block);
  }
  const lufs = (p: number): number => -0.691 + 10 * Math.log10(Math.max(p, 1e-12));
  const mean = (ps: readonly number[]): number => ps.reduce((s, p) => s + p, 0) / Math.max(1, ps.length);
  const heard = powers.filter((p) => lufs(p) > -70);
  const gate = lufs(mean(heard)) - 10;
  return lufs(mean(heard.filter((p) => lufs(p) > gate)));
};

/**
 * How loud a sound is in a file with silence around it, however quiet it comes: blocks each 25 ms, so that where
 * it starts within one does not matter, and its level raised first, so that the gate at -70 LUFS does not.
 */
export const heard = (x: Float32Array, sampleRate: number): number => {
  const top = peak(x);
  if (top === 0) return -Infinity;
  const pad = Math.round(0.4 * sampleRate);
  const around = new Float32Array(x.length + 2 * pad);
  x.forEach((v, i) => (around[pad + i] = v / top));
  return loudness(around, sampleRate, 0.025) + db(top);
};
