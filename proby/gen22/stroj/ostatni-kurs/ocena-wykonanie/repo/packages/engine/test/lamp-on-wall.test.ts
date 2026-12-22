import { describe, expect, it } from "vitest";
import { BARRIER_THICKNESS, LAMP_PIER, LAMP_SEEDS, type LampPier, STANDING_LAMPS, type StreetPropKind, lampPierHalf, withLampMount } from "@seki/core";
import { furniturePrisms } from "@seki/sim";
import { MeshSink } from "../src/renderer/mesh-sink";
import { wallColour } from "../src/renderer/mapcity/barrier-models";
import { planHalos, toWorld } from "../src/renderer/mapcity/prop-batch";
import { propModel } from "../src/renderer/mapcity/prop-models";
import { shapeMount, shapeOf } from "../src/renderer/mapcity/prop-shapes";

/**
 * G-1122: a lamp on a low wall's crown stands on the wall's pier, as the lanterns on a balustrade:
 * the wall widened a few centimetres from the ground up in its own material, the lamp's post
 * straight out of the pier's cap, its own pedestal left off (one base, not two; the curator's
 * review of #1408), its post shorter by the wall's height, so its lights hang as high over the
 * pavement as the lamp's on the ground; its pool of light lies on the pavement, not on the crown.
 */

const PIERS: readonly LampPier[] = [
  { host: "wall", material: "plain", top: LAMP_PIER.top },
  // A pier at a step of the wall's crown, its top higher (`pierTop`).
  { host: "retaining-wall", material: "stone", top: 0.35 },
];

const shapeOn = (wall: number, pier: LampPier): number => Math.floor(withLampMount(38343, wall, pier) / LAMP_SEEDS);

/** The model's vertices as (x, y, z). */
const vertices = (kind: StreetPropKind, shape: number): { x: number; y: number; z: number }[] => {
  const p = propModel(kind, shape).sink.positions;
  return Array.from({ length: p.length / 3 }, (_, i) => ({ x: p[3 * i]!, y: p[3 * i + 1]!, z: p[3 * i + 2]! }));
};

/** The farthest a model's vertices from `lo` to `hi` over its foot reach off its axis along x or z (m). */
const side = (kind: StreetPropKind, shape: number, lo: number, hi: number): number =>
  Math.max(...vertices(kind, shape).flatMap((v) => (v.y >= lo && v.y <= hi ? [Math.max(Math.abs(v.x), Math.abs(v.z))] : [])));

describe("a lamp on a low wall's crown (G-1122)", () => {
  it("reads the wall it stands on off the variant as the lamp's shape, the seed aside", () => {
    expect(shapeOf("lamp-pastoral", withLampMount(38343, 1))).toBe(10);
    expect(shapeOf("lamp-candelabra", 38343)).toBe(0);
    expect(shapeOf("lamp-wall-lantern", withLampMount(3, 1))).toBe(1);
    const stone = shapeOf("lamp-park", withLampMount(38343, 0.9, PIERS[1]));
    expect(shapeMount("lamp-park", stone)).toBeCloseTo(0.9, 6);
    expect(stone).not.toBe(shapeOf("lamp-park", withLampMount(38343, 0.9)));
  });

  it("stands every standing lamp on the wall's pier from the ground up, a wall lower, its lights as high over the ground", () => {
    for (const kind of STANDING_LAMPS) {
      for (const pier of PIERS) {
        for (const wall of [0.5, 1, 1.2]) {
          const shape = shapeOn(wall, pier);
          const [ground, crown] = [propModel(kind, 0), propModel(kind, shape)];
          const ys = vertices(kind, shape).map((v) => v.y);
          expect(Math.min(...ys), `${kind} on ${wall} m`).toBeCloseTo(-wall - 0.3, 6);
          expect(Math.max(...ys)).toBeCloseTo(Math.max(...vertices(kind, 0).map((v) => v.y)) - wall, 6);
          expect(crown.lights.map((l) => l.at.y + wall)).toEqual(ground.lights.map((l) => expect.closeTo(l.at.y, 6)));
          const s = crown.sink;
          expect(s.indices.every((i) => i < s.vertexCount) && s.positions.every(Number.isFinite) && s.colors.length === s.vertexCount * 4).toBe(true);
          expect(propModel(kind, shape)).toBe(crown);
        }
      }
    }
  });

  it("holds the pier within a few centimetres of the wall's faces, and the lamp on it within the pier: one base, not two", () => {
    for (const kind of STANDING_LAMPS) {
      for (const pier of PIERS) {
        const shape = shapeOn(1, pier);
        const half = BARRIER_THICKNESS[pier.host] / 2;
        // Round the crown nothing reaches more than 5 cm past the wall's faces.
        expect(side(kind, shape, -1.3, 0.6) - half, `${kind} on a ${pier.host}`).toBeLessThanOrEqual(0.05 + 1e-6);
        // Over the pier's cap the lamp's post, no pedestal wider than the pier's body.
        expect(side(kind, shape, pier.top + 1e-3, pier.top + 0.6), `${kind} over its pier`).toBeLessThan(half + LAMP_PIER.face);
      }
    }
  });

  it("builds the pier of the wall's material, as wide as the lamp's solid (core's `lampPierHalf`)", () => {
    for (const kind of STANDING_LAMPS) {
      for (const pier of PIERS) {
        const shape = shapeOn(1, pier);
        const c = propModel(kind, shape).sink.colors;
        expect([c[0], c[1], c[2], c[3]]).toEqual([...wallColour({ kind: pier.host, material: pier.material })[0]]);
        const drawn = side(kind, shape, -2, pier.top);
        expect(drawn).toBeCloseTo(lampPierHalf(pier.host), 6);
        const [solid] = furniturePrisms({ prop: kind, x: 0, y: 0, z: 0, yaw: 0, variant: withLampMount(38343, 1, pier) });
        expect(Math.max(...solid!.points.map((q) => Math.max(Math.abs(q.x), Math.abs(q.z))))).toBeCloseTo(drawn, 6);
        expect([solid!.bottom, solid!.top]).toEqual([expect.closeTo(-1.3, 6), expect.closeTo(pier.top, 6)]);
        // The pier's top: its cap's (as wide as the pier's body and over), as high as the solid's.
        const body = BARRIER_THICKNESS[pier.host] / 2 + LAMP_PIER.face - 1e-6;
        const base = vertices(kind, shape).filter((v) => v.y < pier.top + 0.5 && Math.max(Math.abs(v.x), Math.abs(v.z)) > body);
        expect(Math.max(...base.map((v) => v.y))).toBeCloseTo(pier.top, 6);
      }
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
    expect(pools(withLampMount(5, 1, PIERS[1]), 11)).toEqual(pools(5, 10));
  });
});
