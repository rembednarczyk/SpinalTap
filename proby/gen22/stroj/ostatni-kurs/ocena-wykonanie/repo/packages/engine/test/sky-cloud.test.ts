import { describe, expect, it } from "vitest";
import { CLOUD_UV_OFFSET, CLOUD_UV_SCALE, DAY_ZENITH, SKY_CLOUD, cloudBanks, cloudColour } from "../src/renderer/atmosphere";

/**
 * The sky shader's cloud noise on the CPU (`SKY_FRAGMENT` in atmosphere.ts: `hash`, `noise`, `fbm`,
 * the plane `xz / max(y, 0.08)` and `smoothstep(coverLo, coverHi, …)`), to measure how much of the
 * dome is cloud by the weather. Doubles stand for the GPU's floats: the hash's last digits differ,
 * the coverage over thousands of directions does not.
 */
const fract = (x: number) => x - Math.floor(x);
const hash = (x: number, y: number) => fract(Math.sin(x * 41.3 + y * 289.1) * 43758.5453);
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const noise = (x: number, y: number) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  return lerp(lerp(hash(ix, iy), hash(ix + 1, iy), fx), lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), fx), fy);
};
const fbm = (x0: number, y0: number) => {
  let [x, y, v, a] = [x0, y0, 0, 0.5];
  for (let i = 0; i < 4; i++) {
    v += a * noise(x, y);
    x *= 2.03;
    y *= 2.03;
    a *= 0.5;
  }
  return v;
};
const smoothstep = (lo: number, hi: number, x: number) => smooth(Math.max(0, Math.min(1, (x - lo) / (hi - lo))));

/** How much cloud the shader draws towards elevation `el` and azimuth `az` (degrees) under `cloud`. */
const cloudAt = (cloud: number, el: number, az: number) => {
  const e = (el * Math.PI) / 180;
  const a = (az * Math.PI) / 180;
  const y = Math.max(Math.sin(e), 0.08);
  const [lo, hi] = cloudBanks(cloud);
  const f = fbm((Math.cos(e) * Math.cos(a) * CLOUD_UV_SCALE) / y + CLOUD_UV_OFFSET[0], (Math.cos(e) * Math.sin(a) * CLOUD_UV_SCALE) / y + CLOUD_UV_OFFSET[1]);
  return smoothstep(lo, hi, f);
};

/** The dome's mean cloud between two elevations, each direction weighted by its solid angle. */
const cover = (cloud: number, from: number, to: number) => {
  let sum = 0;
  let weight = 0;
  for (let el = from + 0.5; el < to; el += 1) {
    const w = Math.cos((el * Math.PI) / 180);
    for (let az = 0; az < 360; az += 2) {
      sum += w * cloudAt(cloud, el, az);
      weight += w;
    }
  }
  return sum / weight;
};

const CLEAR = 0.35;
const STORM = 0.95;

/** The dome's cloud banks by the weather's cloud (ADR-0112 §4), visible since G-1050. */
describe("the sky's cloud by the weather (ADR-0112)", () => {
  it("keeps the reference frame's banks at its cloud", () => {
    expect(cloudBanks(SKY_CLOUD)).toEqual([0.42, 0.62]);
  });

  it("lowers the thresholds as the cloud grows, always in order", () => {
    let prev = cloudBanks(0);
    for (let k = 1; k <= 100; k++) {
      const now = cloudBanks(k / 100);
      expect(now[0]).toBeLessThanOrEqual(prev[0] + 1e-12);
      expect(now[1]).toBeLessThanOrEqual(prev[1] + 1e-12);
      expect(now[1] - now[0]).toBeGreaterThan(0.14);
      prev = now;
    }
  });

  it("draws banks over the dome: a few under a clear sky, half of it in the rain, a lid in a storm (G-1050)", () => {
    expect(cover(CLEAR, 10, 90)).toBeLessThan(0.1);
    expect(cover(SKY_CLOUD, 10, 60)).toBeGreaterThan(0.3);
    expect(cover(SKY_CLOUD, 10, 60)).toBeLessThan(0.7);
    expect(cover(STORM, 10, 90)).toBeGreaterThan(0.85);
  });

  // G-1052: an overcast sky (0.7) drew 16–23% of the dome over 10°, near a clear one's.
  it("covers an overcast sky well past a clear one's and short of the rain's, the drizzle between (G-1052)", () => {
    const [clear, overcast, drizzle, rain] = [CLEAR, 0.7, 0.75, SKY_CLOUD].map((c) => cover(c, 10, 60));
    expect(overcast).toBeGreaterThan(0.3);
    expect(overcast).toBeGreaterThan(clear! + 0.25);
    expect(drizzle).toBeGreaterThan(overcast!);
    expect(rain).toBeGreaterThan(drizzle!);
    expect(cover(0.7, 60, 90)).toBeGreaterThan(0.2);
  });

  it("breaks the sky into banks with gaps between them, not one sheet (G-1050)", () => {
    // Around the 30° ring the cloud goes from bank (over 0.7) to gap (under 0.2) and back a dozen
    // times; at the old scale (0.35) the whole ring lay in one or two cells of the noise, twice.
    const switches = (el: number) => {
      let state: number | undefined;
      let n = 0;
      for (let az = 0; az <= 360; az++) {
        const c = cloudAt(SKY_CLOUD, el, az);
        const now = c > 0.7 ? 1 : c < 0.2 ? 0 : state;
        if (state !== undefined && now !== state) n++;
        state = now;
      }
      return n;
    };
    expect(switches(30)).toBeGreaterThanOrEqual(8);
  });

  it("clouds the zenith as the rest of the sky: closed in a storm, banks in the rain, bare when clear", () => {
    expect(cover(STORM, 60, 90)).toBeGreaterThan(0.85);
    expect(cover(SKY_CLOUD, 60, 90)).toBeGreaterThan(0.3);
    expect(cover(CLEAR, 60, 90)).toBeLessThan(0.1);
  });

  it("darkens a storm's lid by day below the clear sky's zenith, as before at night and in the rain (G-1053)", () => {
    const lum = (hex: string) => 0.2126 * parseInt(hex.slice(1, 3), 16) + 0.7152 * parseInt(hex.slice(3, 5), 16) + 0.0722 * parseInt(hex.slice(5, 7), 16);
    // The reference frame's rain and the night keep their colours.
    expect(cloudColour(1, SKY_CLOUD)).toBe("#a3a9b4");
    expect(cloudColour(0, 1)).toBe("#3a3442");
    expect(cloudColour(0, SKY_CLOUD)).toBe("#3a3442");
    // Overhead the shader draws the undersides at 0.7 of their colour: a storm's by day under the clear zenith.
    expect(0.7 * lum(cloudColour(1, 0.95))).toBeLessThan(0.85 * lum(DAY_ZENITH));
    // Thicker is darker by day, never lighter.
    for (let k = 0; k < 20; k++) expect(lum(cloudColour(1, (k + 1) / 20))).toBeLessThanOrEqual(lum(cloudColour(1, k / 20)));
  });
});
