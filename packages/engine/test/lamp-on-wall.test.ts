import { describe, expect, it } from "vitest";
import { LAMP_PLINTH, LAMP_PLINTH_HALF, STANDING_LAMPS, type StreetPropKind, withLampMount } from "@seki/core";
import { MeshSink } from "../src/renderer/mesh-sink";
import { planHalos, toWorld } from "../src/renderer/mapcity/prop-batch";
import { PLINTH } from "../src/renderer/mapcity/prop-lamp-mount";
import { propModel } from "../src/renderer/mapcity/prop-models";
import { shapeOf } from "../src/renderer/mapcity/prop-shapes";

/**
 * G-1122: a lamp on a low wall's crown is its own model on a plinth, its post shorter by the
 * wall's height and the plinth's, so its lights hang as high over the pavement as the lamp's on
 * the ground; its pool of light lies on the pavement, not on the crown.
 */

const heights = (kind: StreetPropKind, shape: number): { min: number; max: number } => {
  const p = propModel(kind, shape).sink.positions;
  let [min, max] = [Infinity, -Infinity];
  for (let i = 1; i < p.length; i += 3) [min, max] = [Math.min(min, p[i]!), Math.max(max, p[i]!)];
  return { min, max };
};

describe("a lamp on a low wall's crown (G-1122)", () => {
  it("reads the wall's crown off the variant as the lamp's shape, the seed aside", () => {
    expect(shapeOf("lamp-pastoral", withLampMount(38343, 1))).toBe(10);
    expect(shapeOf("lamp-candelabra", 38343)).toBe(0);
    expect(shapeOf("lamp-wall-lantern", withLampMount(3, 1))).toBe(1);
  });

  it("stands every standing lamp on a plinth, a wall lower, its lights as high over the ground", () => {
    for (const kind of STANDING_LAMPS) {
      for (const wall of [0.5, 1, 1.2]) {
        const shape = Math.round(wall * 10);
        const ground = propModel(kind, 0);
        const crown = propModel(kind, shape);
        // The plinth sinks into the crown; the top comes down by the wall (the shaft takes the plinth).
        expect(heights(kind, shape).min).toBeLessThan(-0.1);
        expect(heights(kind, shape).max).toBeCloseTo(heights(kind, 0).max - wall, 6);
        expect(crown.lights.map((l) => l.at.y + wall)).toEqual(ground.lights.map((l) => expect.closeTo(l.at.y, 6)));
        expect(crown.sink.vertexCount).toBeGreaterThan(ground.sink.vertexCount);
        const s = crown.sink;
        expect(s.indices.every((i) => i < s.vertexCount) && s.positions.every(Number.isFinite) && s.colors.length === s.vertexCount * 4).toBe(true);
        expect(propModel(kind, shape)).toBe(crown);
      }
    }
    expect(PLINTH).toBe(LAMP_PLINTH);
  });

  it("draws the plinth as wide as the solid's (core's `LAMP_PLINTH_HALF`), round the lamp's foot", () => {
    for (const kind of STANDING_LAMPS) {
      const p = propModel(kind, 10).sink.positions;
      let [plinth, foot] = [0, 0];
      for (let i = 0; i < p.length; i += 3) {
        const side = Math.max(Math.abs(p[i]!), Math.abs(p[i + 2]!));
        if (p[i + 1]! < PLINTH + 1e-6) plinth = Math.max(plinth, side);
        else if (p[i + 1]! < PLINTH + 0.05) foot = Math.max(foot, side);
      }
      expect(plinth, kind).toBeCloseTo(LAMP_PLINTH_HALF[kind]!, 6);
      expect(foot, kind).toBeLessThan(plinth);
    }
  });

  it("pools a lamp's light on the pavement under the wall, not on its crown", () => {
    const pools = (variant: number, y: number): number[] => {
      const [p] = toWorld([{ prop: "lamp-pastoral", x: 0, y, z: 0, yaw: 0, variant }], { x: 0, y: 0, z: 0 });
      const sink = new MeshSink();
      planHalos(sink, p!, propModel("lamp-pastoral", p!.shape).lights);
      // The pool's quad is the second of the light's: its four corners at its height.
      return [sink.positions[4 * 3 + 1]!, sink.positions[7 * 3 + 1]!];
    };
    expect(pools(withLampMount(5, 1), 11)).toEqual(pools(5, 10));
  });
});
