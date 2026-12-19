import { describe, expect, it } from "vitest";
import { type RouteUse, type TrafficRoute } from "../../../packages/sim/src/content/traffic-lane";
import { laneDeadEnds } from "./lane-dead-end";

type Pt = readonly [number, number];
const lane = (id: string, points: Pt[], extra: Partial<TrafficRoute> = {}, use: RouteUse = "cars"): TrafficRoute => {
  let length = 0;
  for (let i = 1; i < points.length; i++) length += Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]);
  return { id, street: id, use, points, length, speed: 10, vehicles: 1, stops: [], ...extra };
};
const everywhere = () => true;
/** The ends found among `lanes` (the routes `then` counts in), by id. */
const deadEnds = (lanes: TrafficRoute[]) => laneDeadEnds(lanes, lanes, everywhere).map((f) => f.route.id);

/** A lane east to (100; 0), and a street going on east-north-east past it, (90; -4) to (200; 30). */
const ending = (then?: TrafficRoute["then"]) => lane("A", [[0, 0], [100, 0]], then ? { then } : {});
const street = lane("B", [[90, -4], [200, 30]]);
/** How far along `street` (100; 0) lies, 0.87 m off it: its foot on the line. */
const footOf = (10 * 110 + 4 * 34) / Math.hypot(110, 34);

describe("lane ends with no way on (lane-dead-end)", () => {
  it("finds a lane ending blind, and none where a lane starts at its end its way or it is outside the map", () => {
    expect(deadEnds([ending()])).toEqual(["A"]);
    expect(deadEnds([ending(), lane("C", [[101, 0], [200, 0]])])).toEqual(["C"]);
    expect(deadEnds([ending(), lane("C", [[101, 0], [0, 0]])])).toEqual(["A", "C"]);
    expect(laneDeadEnds([ending()], [ending()], () => false)).toEqual([]);
  });

  it("takes a merge into another lane's middle, right at its end and its way, as a way on (G-1597), and no other link", () => {
    // `street` ends at the map's edge here: `everywhere` would call its end blind too, so it is left out of the lanes.
    const found = (then: TrafficRoute["then"], into = street) => {
      const a = ending(then);
      return laneDeadEnds([a], [a, into], everywhere).map((f) => f.route.id);
    };
    expect(found({ route: 1, s: footOf })).toEqual([]);
    expect(found({ route: 1, s: footOf + 20 })).toEqual(["A"]);
    expect(found({ route: 1, s: footOf }, lane("B", [[200, 30], [90, -4]]))).toEqual(["A"]);
    expect(found({ route: 1, s: footOf }, lane("B", [[90, -4], [200, 30]], {}, "trolley"))).toEqual(["A"]);
    expect(found({ route: 0, s: 100 })).toEqual(["A"]);
  });
});
