import { describe, expect, it } from "vitest";
import { giveWayToSirens } from "../src/systems/traffic-siren";
import type { SimContext } from "../src/world/context";
import { lanePath } from "../src/world/police-lanes";
import { lanePose } from "../src/world/traffic";
import { GRAFA } from "./police-way-scene";

/*
 * A unit on a call that has stood on its way for 3 s crosses nobody's way (G-2143): the traffic stopped for it at a crossing goes on. Before,
 * those waited for the unit and the unit for one of them, its nose on the unit's way, or for the queue they held up, for good (Grafa by the roundabout).
 */

const HALF = { l: 2.2, w: 0.9 };
const S = 60;

/** The most one of the traffic on Grafa drives, the way of units that have stood `stood` s crossing its lane 15 m on, Tessen hunting or not; null: it gives way to none. */
const cap = (stood: number | readonly number[], hunt = false): number | null => {
  const at = lanePose(GRAFA, S);
  const over = lanePose(GRAFA, S + 15);
  const points = [-30, 0, 30].map((d) => [over.x + over.tz * d, over.z - over.tx * d] as const);
  const path = lanePath(points, points.map(() => 10));
  const units = [stood].flat().map((stuck, k) => ({ id: k + 1, stage: "respond", path, along: 15, stuck }));
  const [x, z] = [over.x - over.tz * 15, over.z + over.tx * 15];
  const cars = units.map(({ id }) => ({ id, position: { x, y: 0, z }, yaw: Math.atan2(over.tz, -over.tx), car: { model: "tessen-hover" } }));
  const heat = hunt ? { faction: "tessen", level: 2, lastKnown: { x: 0, y: 0, z: 0 } } : { faction: null, level: 0, lastKnown: null };
  const ctx = { state: { domain: { heat } }, session: { police: { units } }, world: { with: () => ({ entities: cars }) } } as unknown as SimContext;
  return giveWayToSirens(ctx, GRAFA, S, at, 0, HALF, 2.8)?.cap ?? null;
};

describe("the traffic by a unit on a call that stands (G-2143)", () => {
  it("stops short of the way of one driving, or standing 3 s", () => {
    expect(cap(0)).toBeLessThan(12);
    expect(cap(2.9)).toBe(cap(0));
  });

  it("goes on over it once it has stood longer", () => {
    expect(cap(3.1)).toBeNull();
  });

  it("still stops for another one driving there, whichever was called first", () => {
    expect(cap([10, 0])).toBe(cap(0));
    expect(cap([0, 10])).toBe(cap(0));
  });

  it("on Tessen's hunt it waits on, as ever", () => {
    expect(cap(10, true)).toBe(cap(0));
  });
});
