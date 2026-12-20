import { type HeatState, bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import type { PoliceUnit } from "../src/world/components/police";
import { SIREN_SPEED } from "../src/world/police-siren";
import {
  acrossCorners,
  acrossSteer,
  beforeHer,
  blockFlag,
  blockOf,
  blockRank,
  coverOf,
  junctionsAhead,
  offAcross,
  roomAcross,
  laneAt,
  wayToBlock,
} from "../src/world/police-block";
import { roomBeforePlayerCars } from "../src/systems/traffic-player-cars";
import type { SimContext } from "../src/world/context";
import { approachScene } from "./police-pit-approach-scene";
import { BLOCK_STRAIGHTS, blockScene } from "./police-block-scene";

/*
 * The road block's rules (ADR-0116 stage 6g), each threshold from both sides: the unit (rank and level), the junctions'
 * window, the room across the lane, the crew's place behind the car, getting there before her, the turn across, the flag;
 * and the traffic stopping before a car across its lane by its own rule (`roomBeforePlayerCars`).
 */

const heat = (level: HeatState["level"]): HeatState => ({
  level,
  faction: "tessen",
  searching: false,
  lastKnown: { x: 0, y: 0, z: 0 },
  searchLeft: 60,
  cooldown: 0,
});
const unit = (id: number, stage: PoliceUnit["stage"] = "respond"): PoliceUnit =>
  ({ unit: id, id, stage, call: { at: { x: 0, y: 0, z: 0 }, kind: "secure", seconds: 10 } }) as unknown as PoliceUnit;
const H = bodySpec("tessen-hover").half;

describe("the road block's rules (ADR-0116 stage 6g)", () => {
  it("the unit: the third of the level's by id at level 3, none at level 2; those going back and those that joined apart", () => {
    const us = [unit(7), unit(3), unit(5), unit(9)];
    const d = { calls: [], units: us };
    expect(us.filter((u) => blockRank(d, u, heat(3))).map((u) => u.id)).toEqual([7]);
    expect(us.some((u) => blockRank(d, u, heat(2)))).toBe(false);
    expect(us.filter((u) => blockRank(d, u, heat(3), [5])).map((u) => u.id)).toEqual([9]);
    us[0]!.stage = "return";
    expect(us.filter((u) => blockRank(d, u, heat(3))).map((u) => u.id)).toEqual([9]);
    expect(blockRank({ calls: [], units: [unit(1), unit(2)] }, unit(2), heat(3))).toBe(false);
  });

  it("the junctions 120–250 m on along her lane, from both sides", () => {
    approachScene(BLOCK_STRAIGHTS[0]!, { units: 1 });
    const r = TRAFFIC_ROUTES.findIndex((o) => o.id === BLOCK_STRAIGHTS[0]!.route);
    // Al. Tysiąclecia's junctions at 470, 476 and 478 m.
    expect(junctionsAhead(r, 476 - 119.9)).not.toContain(476);
    expect(junctionsAhead(r, 476 - 120.1)).toContain(476);
    expect(junctionsAhead(r, 476 - 249.9)).toContain(476);
    expect(junctionsAhead(r, 476 - 250.1)).not.toContain(476);
    expect(junctionsAhead(r, 300)).toEqual([...junctionsAhead(r, 300)].sort((a, b) => a - b));
  });

  it("room across the lane: every corner of the car across it on the carriageway, none in a building", () => {
    const p = { x: 0, z: 0, tx: 0, tz: 1 };
    // A carriageway `w` m wide across the lane (along x), the lane along z.
    const road = (w: number) => (x: number) => Math.abs(x) <= w / 2;
    expect(roomAcross(p, road(2 * H.z - 0.1), () => false)).toBe(false);
    expect(roomAcross(p, road(2 * H.z + 0.1), () => false)).toBe(true);
    expect(roomAcross(p, road(20), (x) => x > H.z - 0.05)).toBe(false);
    expect(roomAcross(p, road(20), (x) => x > H.z + 0.05)).toBe(true);
    const cs = acrossCorners(p);
    expect(Math.max(...cs.map((c) => Math.abs(c.x)))).toBeCloseTo(H.z, 6);
    expect(Math.max(...cs.map((c) => Math.abs(c.z)))).toBeCloseTo(H.x, 6);
  });

  it("its crew's place: 1 m past the car's far side along her lane", () => {
    const c = coverOf({ x: 10, z: 5, tx: 0.6, tz: 0.8 });
    expect(Math.hypot(c.x - 10, c.z - 5)).toBeCloseTo(H.x + 1, 6);
    expect((c.x - 10) * 0.6 + (c.z - 5) * 0.8).toBeGreaterThan(0);
  });

  it("there before her: its way's seconds with the siren on against hers, her speed 1 m/s at least", () => {
    // She 130 m short at 13 m/s: 10 s; it 14 s of way at its routes' speeds, 10 s with the siren on.
    expect(beforeHer(10 * SIREN_SPEED - 0.1, 130, 13)).toBe(true);
    expect(beforeHer(10 * SIREN_SPEED + 0.1, 130, 13)).toBe(false);
    // Standing (0.5 m/s), she is read at 1 m/s.
    expect(beforeHer(100 * SIREN_SPEED - 0.1, 100, 0.5)).toBe(true);
    expect(beforeHer(100 * SIREN_SPEED + 0.1, 100, 0.5)).toBe(false);
    expect(beforeHer(100 * SIREN_SPEED + 0.1, 100, 1.1)).toBe(false);
    expect(beforeHer(90 * SIREN_SPEED, 100, 1.1)).toBe(true);
  });

  it("the turn across: square within 0.1 rad, the wheel 4 per radian off it, full beyond; positive turns left", () => {
    const p = { tx: 0, tz: 1 };
    const square = Math.PI / 2;
    expect(offAcross(square, p)).toBeCloseTo(0, 9);
    expect(offAcross(-square, p)).toBeCloseTo(0, 9);
    expect(acrossSteer(square + 0.09, p)).toBeNull();
    expect(acrossSteer(square - 0.09, p)).toBeNull();
    expect(acrossSteer(square + 0.11, p)).toBeCloseTo(0.44, 6);
    expect(acrossSteer(square - 0.11, p)).toBeCloseTo(-0.44, 6);
    expect(acrossSteer(square + 0.2, p)).toBeCloseTo(0.8, 6);
    // Along the lane: a quarter turn off, the wheel full over.
    expect(Math.abs(acrossSteer(0.3, p)!)).toBe(1);
  });

  it("the way to a block: the first junction out of her sight with room across, none with every one seen or none with room", () => {
    const s = blockScene(BLOCK_STRAIGHTS[0]!);
    const u = s.units[2]!;
    const here = s.body(u)!.car.pos;
    const her = { lane: { route: s.route, s: BLOCK_STRAIGHTS[0]!.s }, speed: 13 };
    const first = wayToBlock(u, here, her, () => false);
    expect(first?.at.s).toBe(476);
    // 476 seen: the next one; every one seen, or none with room: none.
    expect(wayToBlock(u, here, her, (p) => Math.hypot(p.x - laneAt(first!.at).x, p.z - laneAt(first!.at).z) < 0.1)?.at.s).toBe(478);
    expect(wayToBlock(u, here, her, () => true)).toBeNull();
    expect(
      wayToBlock(
        u,
        here,
        her,
        () => false,
        () => false,
      ),
    ).toBeNull();
  });

  it("the flag: the unit's, its route and place, one decimal", () => {
    const f = blockFlag(3978002, { route: 57, s: 476.04 });
    expect(f).toBe("tessen-block:3978002@57@476.0");
    expect(blockOf([f], 3978002)).toEqual({ flag: f, route: 57, s: 476 });
    expect(blockOf([f], 397800)).toBeNull();
  });

  it("the traffic stops before the car across its lane, and drives by one along the kerb (its rule for the cars with physics)", () => {
    // Standing (ADR-0133 P2a reads a car's speed along the lane: `vel`).
    const still = { x: 0, y: 0, z: 0 };
    const across = { position: { x: 0, y: 0, z: 30 }, yaw: Math.PI / 2, car: { model: "tessen-hover", vel: still } };
    const along = { position: { x: 2.6, y: 0, z: 30 }, yaw: 0, car: { model: "tessen-hover", vel: still } };
    const ctx = (c: object) => ({ world: { with: () => [c] } }) as unknown as SimContext;
    const pose = { x: 0, z: 0, tx: 0, tz: 1 };
    const half = { l: 2.3, w: 0.9 };
    const room = (c: object, at = 0) => roomBeforePlayerCars(ctx(c), 0, { ...pose, z: at }, half, 40, 4, 2, 0.3);
    expect(room(across)).toBeLessThan(Infinity);
    expect(room(across, 30 - H.x - half.l - 1.9)).toBe(0);
    expect(room(across, 30 - H.x - half.l - 2.1)).toBeGreaterThan(0);
    expect(room(along)).toBe(Infinity);
  });
});
