import { describe, expect, it } from "vitest";
import { TOON_FRAGMENT } from "../src/npr/toon-shader";
import { WET_REFLECTION_GLSL, wetReflection } from "../src/npr/wet-reflection";

/**
 * The probe in the wet street (ADR-0036, G-1126): the warm haze over the city mirrored as dark
 * pure red, puddles like blood. Brightness is cut and stepped, the hue kept, and a dim reflection
 * is grey; only a bright neon keeps its colour.
 */

type Rgb = readonly [number, number, number];

/** Saturation as in HSV: 0 grey, 1 a pure colour. */
const saturation = (c: Rgb): number => {
  const v = Math.max(...c);
  return v > 0 ? (v - Math.min(...c)) / v : 0;
};

/** Hue in degrees, as in HSV. */
const hue = ([r, g, b]: Rgb): number => {
  const v = Math.max(r, g, b);
  const d = v - Math.min(r, g, b);
  if (d === 0) return 0;
  const h = v === r ? ((g - b) / d) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
};

/** Dark saturated red, as blood reads on a dark street: hue within 25° of red, dim and deep. */
const bloodLike = (c: Rgb): boolean => {
  const h = hue(c);
  return Math.max(...c) > 0 && Math.max(...c) <= 0.4 && saturation(c) > 0.6 && (h <= 25 || h >= 335);
};

describe("wet reflection of the probe (G-1126)", () => {
  it("mirrors the warm haze over the city as grey, not as pure red", () => {
    for (const haze of [[0.4, 0.25, 0.2], [0.35, 0.22, 0.18], [0.45, 0.3, 0.22]] as const) {
      const out = wetReflection(haze);
      expect(saturation(out), `haze ${haze.join(", ")} -> ${out.map((x) => x.toFixed(3)).join(", ")}`).toBeLessThan(0.05);
    }
    // A brighter glow takes a little of its warmth back, a muted brown.
    expect(saturation(wetReflection([0.5, 0.28, 0.24]))).toBeLessThan(0.35);
  });

  it("never gives a puddle the dark deep red of blood, whatever the probe holds", () => {
    const grid = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
    const blood: string[] = [];
    for (const r of grid) for (const g of grid) for (const b of grid) {
      const out = wetReflection([r, g, b]);
      if (bloodLike(out)) blood.push(`${r},${g},${b}`);
    }
    expect(blood).toEqual([]);
  });

  it("keeps a bright neon's colour and its brightness in cel steps", () => {
    const red = wetReflection([1, 0.1, 0.2]);
    expect(red[0]).toBeCloseTo(5 / 6, 5);
    expect(red[0]).toBeGreaterThan(4 * red[1]);
    const cyan = wetReflection([0.1, 0.9, 1]);
    expect(cyan[2]).toBeGreaterThan(4 * cyan[0]);
    // The stepped brightness is the probe's brightness over the haze cut, as before.
    for (const v of [0.3, 0.5, 0.7, 0.9]) expect(Math.max(...wetReflection([v, v, v])) * 6).toBeCloseTo(Math.round(Math.max(...wetReflection([v, v, v])) * 6), 5);
    expect(wetReflection([0.15, 0.1, 0.05])).toEqual([0, 0, 0]);
  });

  it("is what the toon shader samples the probe with", () => {
    expect(TOON_FRAGMENT).toContain(WET_REFLECTION_GLSL);
    expect(TOON_FRAGMENT).toContain("wetReflection(textureCube(envSampler, r).rgb)");
    // Stepping each channel apart turned the hue; no channel-wise steps of the probe are left.
    expect(TOON_FRAGMENT).not.toMatch(/env = floor\(env \* 6\.0/);
  });
});
