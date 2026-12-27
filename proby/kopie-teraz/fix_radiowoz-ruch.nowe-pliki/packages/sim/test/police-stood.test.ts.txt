import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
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

/** The most one of the traffic on Grafa drives, the way of a unit that has stood `stuck` s crossing its lane 15 m on; null: it gives way to none. */
const cap = (stuck: number): number | null => {
  const at = lanePose(GRAFA, S);
  const over = lanePose(GRAFA, S + 15);
  const points = [-30, 0, 30].map((d) => [over.x + over.tz * d, over.z - over.tx * d] as const);
  const path = lanePath(points, points.map(() => 10));
  const u = { id: 1, stage: "respond", path, along: 15, stuck };
  const [x, z] = [over.x - over.tz * 15, over.z + over.tx * 15];
  const car = { id: 1, position: { x, y: 0, z }, yaw: Math.atan2(over.tz, -over.tx), car: { model: "tessen-hover" } };
  const ctx = { session: { police: { units: [u] } }, world: { with: () => ({ entities: [car] }) } } as unknown as SimContext;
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
});
