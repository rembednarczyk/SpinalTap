import { bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES, pointAt } from "../src/content/traffic";
import { ONCOMING_TIME, type SideRead, approachInput, closing, herWay, inHerFrame, laneBeside, otherWayBeside, pickSide, placeBeside, stripOf, stripTaken } from "../src/world/police-pit-approach";
import { rearAxleOf } from "../src/world/police-pit";
import { v3 } from "../src/world/vehicle/frame";
import { newCar, type CarState } from "../src/world/vehicle/state";

/*
 * The draw up to her rear corner's rules (ADR-0116 stage 6f), each threshold from both sides: the unit's place by her
 * rear axle 1 m off her side, a lane beside her within 1.5 m of it, the strip it draws up over (0.5 m off her side to
 * 1.5 m and its width, from its tail to her front bumper), its closing speed 0.8 per metre and 6 m/s at most, its
 * holding back 2.5 m behind her tail until beside her (its middle within its half width of the line beside her), the
 * side picked, and with a lane the other way beside her (within the same 1.5 m) the strip read 4 s ahead at each one's
 * speed off hers. Pure, no world; the threshold of 40 m from her is `police-pit-approach.test.ts`'s.
 */

const HER = bodySpec("sedan").half;
const UNIT = bodySpec("tessen-hover").half;
/** A route's heading 10 m along it, her car heading along it (or against it). */
const ROUTE = 0;
const heading = (): number => {
  const pts = TRAFFIC_ROUTES[ROUTE]!.points;
  const [a, b] = [pointAt(pts, 10), pointAt(pts, 11)];
  return Math.atan2(b.x - a.x, b.z - a.z);
};
const her = (yaw = 0, speed = 12): CarState => {
  const c = newCar("sedan", 0, 0, 0, yaw);
  c.vel = v3(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed);
  return c;
};
const unitAt = (x: number, z: number, yaw = 0): CarState => newCar("tessen-hover", x, 0, z, yaw);

describe("the draw up to her rear corner's rules (ADR-0116 stage 6f)", () => {
  it("the unit's place: its bumper at her rear axle, its side 1 m off hers, on either", () => {
    const [h, u] = [her(), unitAt(0, -12)];
    expect(placeBeside(h, u, -1).lat).toBeCloseTo(-(HER.x + UNIT.x + 1), 9);
    expect(placeBeside(h, u, 1).lat).toBeCloseTo(HER.x + UNIT.x + 1, 9);
    expect(placeBeside(h, u, 1).along).toBeCloseTo(rearAxleOf("sedan") - UNIT.z, 9);
    expect(inHerFrame(her(Math.PI / 2), { x: 3, z: -2 })).toEqual({ along: expect.closeTo(3, 9), lat: expect.closeTo(2, 9) });
  });

  it("a lane beside her within 1.5 m of the unit's place, its way hers or the other", () => {
    const yaw = heading();
    const h = her(yaw);
    const u = unitAt(0, -12, yaw);
    const place = placeBeside(h, u, -1);
    // A lane `d` m off the unit's place across her, at both points read.
    const lanesAt = (d: number) => (x: number, z: number, within: number) => {
      const p = inHerFrame(h, { x, z });
      return Math.abs(p.lat - place.lat - d) <= within ? [{ route: ROUTE, s: 10, d: Math.abs(d) }] : [];
    };
    expect([1.45, 1.55, -1.45, -1.55].map((d) => laneBeside(h, u, -1, lanesAt(d)))).toEqual(["same", null, "same", null]);
    const back = her(yaw + Math.PI);
    const backPlace = placeBeside(back, u, -1);
    const backLanes = (x: number, z: number, within: number) =>
      Math.abs(inHerFrame(back, { x, z }).lat - backPlace.lat) <= within ? [{ route: ROUTE, s: 10, d: 0 }] : [];
    expect(laneBeside(back, u, -1, backLanes)).toBe("other");
  });

  it("the strip: from 0.5 m off her side to 1.5 m and the unit's width off it, from its tail to her front bumper", () => {
    const h = her();
    const left = stripOf(h, unitAt(-3, -12), -1, -14);
    expect(left.least).toBeCloseTo(-(HER.x + 1.5 + 2 * UNIT.x), 9);
    expect(left.most).toBeCloseTo(-(HER.x + 0.5), 9);
    expect([left.back, left.front]).toEqual([-14, HER.z]);
    // Its tail before her tail: the strip still starts at hers.
    expect(stripOf(h, unitAt(-3, 0), -1, 1).back).toBe(-HER.z);
    const right = stripOf(h, unitAt(3, -12), 1, -14);
    expect([right.least, right.most]).toEqual([expect.closeTo(HER.x + 0.5, 9), expect.closeTo(HER.x + 1.5 + 2 * UNIT.x, 9)]);
    // One on foot (0.3 m round) just in and just out of each edge.
    const taken = (x: number, z: number): boolean => stripTaken(h, left, [{ x, z, w: 0.3, l: 0.3 }]);
    const [inner, outer] = [-(HER.x + 0.5), -(HER.x + 1.5 + 2 * UNIT.x)];
    expect([taken(inner + 0.25, -5), taken(inner + 0.35, -5)]).toEqual([true, false]);
    expect([taken(outer - 0.25, -5), taken(outer - 0.35, -5)]).toEqual([true, false]);
    expect([taken(-3, HER.z + 0.25), taken(-3, HER.z + 0.35)]).toEqual([true, false]);
    expect([taken(-3, -14 - 0.25), taken(-3, -14 - 0.35)]).toEqual([true, false]);
    // A car behind her in her lane, its side 0.05 m out of her line: not on the strip.
    expect(stripTaken(h, left, [{ x: -0.05, z: -8, w: HER.x, l: HER.z }])).toBe(false);
  });

  it("a lane the other way beside her within 1.5 m of the unit's place, at her rear axle or her front bumper", () => {
    const yaw = heading();
    const u = unitAt(0, -12, yaw);
    // The route's lane `d` m off the unit's place across her, at her front bumper only (`front`) or at both points read.
    const lanesAt = (h: CarState, d: number, front = false) => (x: number, z: number, within: number) => {
      const p = inHerFrame(h, { x, z });
      const at = !front || p.along > HER.z - 0.5;
      return at && Math.abs(p.lat - placeBeside(h, u, -1).lat - d) <= within ? [{ route: ROUTE, s: 10, d: Math.abs(d) }] : [];
    };
    // Her heading against the route: the lane runs the other way.
    const back = her(yaw + Math.PI);
    expect([1.45, 1.55, -1.45, -1.55].map((d) => otherWayBeside(back, u, -1, lanesAt(back, d)))).toEqual([true, false, true, false]);
    expect(otherWayBeside(back, u, -1, lanesAt(back, 0, true))).toBe(true);
    // Her heading along it: her way's lane only.
    const along = her(yaw);
    expect(otherWayBeside(along, u, -1, lanesAt(along, 0))).toBe(false);
  });

  it("with a lane the other way the strip reads 4 s ahead, each at its speed off hers: the oncoming at the sum of both", () => {
    const h = her(0, 12);
    const left = stripOf(h, unitAt(-3, -12), -1, -14);
    // A sedan on the lane beside her `z` m along her (its middle) at `vz` m/s along her (12 m/s hers).
    const car = (z: number, vz = 0) => ({ x: -3, z, w: HER.x, l: HER.z, vx: 0, vz });
    const taken = (z: number, vz = 0, ahead = ONCOMING_TIME): boolean => stripTaken(h, left, [car(z, vz)], ahead);
    // Oncoming at 12 m/s: 24 m/s for 4 s, 96 m past her front bumper and its half length.
    const oncoming = 2 * HER.z + 96;
    expect([taken(oncoming - 0.1, -12), taken(oncoming + 0.1, -12)]).toEqual([true, false]);
    // Standing: her 12 m/s for 4 s, 48 m.
    const standing = 2 * HER.z + 48;
    expect([taken(standing - 0.1), taken(standing + 0.1)]).toEqual([true, false]);
    // Her way at her speed: only where it is now.
    expect([taken(2 * HER.z - 0.1, 12), taken(2 * HER.z + 0.1, 12)]).toEqual([true, false]);
    // Catching up from behind at 20 m/s: 8 m/s for 4 s, 32 m behind the unit's tail.
    const behind = -14 - HER.z - 32;
    expect([taken(behind + 0.1, 20), taken(behind - 0.1, 20)]).toEqual([true, false]);
    // Read for now only (her way's lane alone), the oncoming one 1 m past her bumper is off the strip.
    expect(taken(2 * HER.z + 1, -12, 0)).toBe(false);
  });

  it("it heads her way: within a quarter turn of her heading", () => {
    const deg = Math.PI / 180;
    expect([89, 91, -89, -91].map((a) => herWay(her(0.3), unitAt(0, -12, 0.3 + a * deg)))).toEqual([true, false, true, false]);
  });

  it("its closing speed: 0.8 m/s a metre short of its place, 6 m/s at most either way", () => {
    expect([closing(5), closing(-5), closing(7.4), closing(7.6), closing(-7.6), closing(40)]).toEqual([4, -4, expect.closeTo(5.92, 9), 6, -6, 6]);
  });

  it("not yet beside her (its middle off the line beside her by more than its half width), it holds 2.5 m behind her tail", () => {
    const h = her(0, 12);
    // The unit at her speed, `lat` m right of its place on her left, its middle `along` m along her.
    const throttle = (lat: number, along: number): number => {
      const u = unitAt(-(HER.x + UNIT.x + 1) + lat, along);
      u.vel = v3(0, 0, 12);
      return approachInput(h, u, -1).throttle;
    };
    const hold = -HER.z - UNIT.z;
    expect([throttle(3, hold - 2.8), throttle(3, hold - 2.2)].map((t) => t > 0)).toEqual([true, false]);
    // 1 m short of the place it holds at: beside her it closes on her corner; not beside, it falls back.
    expect([throttle(0.9 * UNIT.x, hold - 1.5), throttle(1.1 * UNIT.x, hold - 1.5)].map((t) => t > 0)).toEqual([true, false]);
  });

  it("the side: a lane and its strip free; her way's lane first, then her left", () => {
    const read = (left: Omit<SideRead, "side">, right: Omit<SideRead, "side">): SideRead[] => [{ side: -1, ...left }, { side: 1, ...right }];
    const [same, other, none] = [{ lane: "same", free: true }, { lane: "other", free: true }, { lane: null, free: false }] as const;
    expect(pickSide(read(same, same))).toBe(-1);
    expect(pickSide(read(other, same))).toBe(1);
    expect(pickSide(read(same, other))).toBe(-1);
    expect(pickSide(read(other, other))).toBe(-1);
    expect(pickSide(read({ lane: "same", free: false }, other))).toBe(1);
    expect(pickSide(read(none, other))).toBe(1);
    expect(pickSide(read(none, { lane: "same", free: false }))).toBeNull();
  });
});
