/**
 * Sine, exponential, logarithm and power out of +, -, *, / alone (ADR-0146): ECMAScript lets an engine round
 * `Math.sin` or `Math.exp` its own way, so Node and Chromium differ in the last bit and a sound's hash with them.
 * `Math.floor` and `Math.sqrt` are exact everywhere and stay.
 */
export const TAU = 6.283185307179586;
export const PI = 3.141592653589793;
const LN2 = 0.6931471805599453;
const SQRT2 = 1.4142135623730951;

/** sin(2π·t): the phase in turns, so that a running phase needs no reduction by a rounded π. */
export const sinTurn = (t: number): number => {
  let u = t - Math.floor(t + 0.5);
  if (u > 0.25) u = 0.5 - u;
  else if (u < -0.25) u = -0.5 - u;
  const x = u * TAU;
  const q = x * x;
  // Taylor to x^17 on a quarter turn: under 1e-13.
  return x * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - (q / 110) * (1 - (q / 156) * (1 - (q / 210) * (1 - q / 272))))))));
};

/** cos(2π·t). */
export const cosTurn = (t: number): number => sinTurn(t + 0.25);

export const exp = (x: number): number => {
  if (x < -700) return 0;
  const k = Math.floor(x / LN2 + 0.5);
  const r = x - k * LN2;
  let sum = 1;
  for (let i = 13; i > 0; i--) sum = 1 + (sum * r) / i;
  let scale = 1;
  for (let n = k < 0 ? -k : k, base = k < 0 ? 0.5 : 2; n > 0; n = Math.floor(n / 2), base *= base) if (n % 2 === 1) scale *= base;
  return sum * scale;
};

/** Natural logarithm of a positive number. */
export const ln = (x: number): number => {
  let m = x;
  let k = 0;
  while (m > SQRT2) {
    m /= 2;
    k++;
  }
  while (m < SQRT2 / 2) {
    m *= 2;
    k--;
  }
  const s = (m - 1) / (m + 1);
  const q = s * s;
  let sum = 0;
  for (let i = 21; i > 0; i -= 2) sum = sum * q + 1 / i;
  return 2 * s * sum + k * LN2;
};

/** x^y of a positive number (0 for 0). */
export const pow = (x: number, y: number): number => (x <= 0 ? 0 : exp(y * ln(x)));

export const clamp = (x: number, low: number, high: number): number => (x < low ? low : x > high ? high : x);
