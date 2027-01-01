import { describe, expect, it } from "vitest";
import type { ShaderMaterial } from "../src/babylon";
import { METRO_PLATFORMS } from "@seki/sim";
import { TOON_FRAGMENT, TOON_VERTEX } from "../src/npr/toon-shader";
import { ToonWetGround, wetLook } from "../src/npr/toon-wet-ground";
import { WATER_COLOR } from "../src/renderer/mapcity/ground-plan";
import { DRESS_FLAG, MeshSink } from "../src/renderer/mesh-sink";
import { planPlatform } from "../src/renderer/metro/platform-plan";

/**
 * Wet streets by the weather (ADR-0112 stage 2b): the toon materials' `wetness` follows the sky's,
 * the rain's look of ADR-0084 at 1, dry at 0. Before, the streets were wet always.
 */

/** A material that keeps its float uniforms. */
const material = () => {
  const floats = new Map<string, number>();
  const m = { setFloat: (k: string, v: number) => void floats.set(k, v), setColor3: () => m, setArray4: () => m };
  return { m: m as unknown as ShaderMaterial, floats };
};

describe("wet streets by the weather (ADR-0112)", () => {
  it("are dry in a dry spell, as wet as in the rain while it falls, half wet in a drizzle", () => {
    expect(wetLook(0)).toBe(0);
    expect(wetLook(0.04)).toBe(0);
    // The rain's wetness (`min(1, rain * 3)` at rain 0.25 and more): the look of the snapshots.
    expect(wetLook(0.73)).toBe(1);
    expect(wetLook(1)).toBe(1);
    expect(wetLook(0.3)).toBeGreaterThan(0.35);
    expect(wetLook(0.3)).toBeLessThan(0.65);
    for (let k = 1; k <= 100; k++) expect(wetLook(k / 100)).toBeGreaterThanOrEqual(wetLook((k - 1) / 100));
  });

  it("keeps the rain's look until a weather comes, then follows it on every material, a new one too", () => {
    const a = material();
    const wet = new ToonWetGround(new Map([["street", a.m]]));
    wet.apply("street", a.m);
    expect(a.floats.get("wetness")).toBe(1);
    const b = material();
    const all = new Map([["street", a.m], ["wall", b.m]]);
    const ground = new ToonWetGround(all);
    ground.setWetness(0);
    // Nothing set the new uniform before: a material built now starts dry, as the street is.
    ground.apply("wall", b.m);
    expect(a.floats.get("wetness")).toBe(0);
    expect(b.floats.get("wetness")).toBe(0);
    ground.setWetness(0.9);
    expect(a.floats.get("wetness")).toBe(1);
    expect(b.floats.get("wetness")).toBe(1);
  });
});

describe("glass and water stay a mirror in a dry spell (ADR-0112)", () => {
  it("dries only the wet street's flag, the glass's keeps its gloss", () => {
    expect(TOON_FRAGMENT).toContain("float shiny = wetFlag * wetness + glassFlag;");
    expect(TOON_FRAGMENT).toContain("g = mix(gloss, 1.8, shiny);");
    expect(TOON_FRAGMENT).toContain("wetK = shiny;");
    // The flags apart: glass between wet and painted, both off the self-lit band.
    expect(DRESS_FLAG.glass).toBeGreaterThan(0.58);
    expect(DRESS_FLAG.glass).toBeLessThan(0.75);
    expect(DRESS_FLAG.wet).toBeLessThan(0.58);
  });

  it("marks the map's water and the metro platforms' screens as glass", () => {
    expect(WATER_COLOR[3]).toBe(DRESS_FLAG.glass);
    const sink = new MeshSink();
    planPlatform(sink, METRO_PLATFORMS[0]!);
    const screen = Array.from({ length: sink.vertexCount }, (_, i) => i).filter((i) => [0x4f, 0x74, 0x88].every((c, k) => Math.abs(sink.colors[i * 4 + k]! - c / 255) < 1e-6));
    expect(screen.length).toBeGreaterThan(0);
    for (const i of screen) expect(sink.colors[i * 4 + 3]).toBe(DRESS_FLAG.glass);
  });
});

describe("the dressing's puddles dry with the street (G-1047)", () => {
  it("flags a puddle's middle and rim apart, both wet to the fragment stage", () => {
    const sink = new MeshSink();
    sink.puddle({ x: 0, y: 0, z: 0 }, 0.7, 0.5, 10, [0.1, 0.1, 0.12]);
    const alpha = Array.from({ length: sink.vertexCount }, (_, i) => sink.colors[i * 4 + 3]!);
    const at = (i: number) => ({ x: sink.positions[i * 3]!, z: sink.positions[i * 3 + 2]! });
    alpha.forEach((a, i) => {
      const middle = Math.hypot(at(i).x, at(i).z) < 1e-9;
      expect(a, `vertex ${i}`).toBe(middle ? DRESS_FLAG.puddleCore : DRESS_FLAG.puddleRim);
      // The fragment stage's wet band: as glossy as any wet dressing in the rain.
      expect(a).toBeGreaterThanOrEqual(0.25);
      expect(a).toBeLessThan(0.58);
    });
  });

  it("sinks the rim under the ground faster than the middle as the street dries", () => {
    expect(TOON_VERTEX).toContain("uniform float wetness;");
    expect(TOON_VERTEX).toContain("wp.y -= (1.0 - wetness) * (0.04 * puddleRim + 0.012 * puddleCore);");
    // 8 mm over the ground: the middle stays above it while wetter than a third, the rim from 80%.
    const height = (wet: number, rim: boolean) => 0.008 - (1 - wet) * (rim ? 0.04 : 0.012);
    expect(height(1, true)).toBeGreaterThan(0);
    expect(height(0.8, true)).toBeCloseTo(0, 6);
    expect(height(0.34, false)).toBeGreaterThan(0);
    expect(height(0.3, false)).toBeLessThan(0);
  });
});

