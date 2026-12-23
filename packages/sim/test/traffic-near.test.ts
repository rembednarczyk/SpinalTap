import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { type Entity } from "../src";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { lookAhead } from "../src/systems/traffic-yield";
import type { SimContext } from "../src/world/context";
import { halfSize, lanePose } from "../src/world/traffic";

type V = Parameters<typeof lookAhead>[1];

/** Whom `lookAhead` hands on to be pushed out of a vehicle's footprint once it has driven the step (G-953): within 1 m of it. */
describe("passers-by near a vehicle's footprint", () => {
  const RADIUS = 0.3;
  const half = halfSize("sedan");
  const pose = lanePose(TRAFFIC_ROUTES[0]!, 20);
  /** Is a passer-by handed on who stands `fwd` ahead of the car's middle and `lat` beside it (m)? */
  const near = (fwd: number, lat: number): boolean => {
    const world = new World<Entity>();
    const x = pose.x + pose.tx * fwd + pose.tz * lat;
    const z = pose.z + pose.tz * fwd - pose.tx * lat;
    world.add({ position: { x, y: 0, z }, body: { radius: RADIUS, height: 1.7 } } as unknown as Entity);
    const vehicle = { route: 0, index: 0, guest: false, half, s: 20, v: 0, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null };
    const self = { id: 3_000_000, position: { x: pose.x, y: 0, z: pose.z }, yaw: pose.yaw, vehicle } as unknown as V;
    return lookAhead({ world } as unknown as SimContext, self, new Map([[self.id, self]]), pose).near.length === 1;
  };

  it("are those up to 1 m off it, ahead, behind and to either side", () => {
    for (const side of [1, -1]) {
      expect(near(side * (half.l + RADIUS + 0.9), 0)).toBe(true);
      expect(near(side * (half.l + RADIUS + 1.1), 0)).toBe(false);
      expect(near(0, side * (half.w + RADIUS + 0.9))).toBe(true);
      expect(near(0, side * (half.w + RADIUS + 1.1))).toBe(false);
    }
  });
});

/** Whom `lookAhead` names beside a vehicle's way: it goes round that one (`traffic-drive.ts`). */
describe("the player and a wreck beside a vehicle's way", () => {
  const half = halfSize("sedan");
  const pose = lanePose(TRAFFIC_ROUTES[0]!, 20);
  const at = (fwd: number, lat: number) => ({ x: pose.x + pose.tx * fwd + pose.tz * lat, y: 0, z: pose.z + pose.tz * fwd - pose.tx * lat });
  const car = (id: number, fwd: number, lat: number, damage: number): V =>
    ({ id, position: at(fwd, lat), yaw: pose.yaw, vehicle: { route: 0, index: 0, guest: false, half, s: 20 + fwd, v: 0, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null, damage } }) as unknown as V;
  /** How far to its right the one named stands, the player `her` m to its right and a wreck `wreck` m (null: not there). */
  const beside = (her: number | null, wreck: number | null): number | null => {
    const world = new World<Entity>();
    if (her !== null) world.add({ position: at(3, her), player: true, body: { radius: 0.38, height: 1.8 } } as unknown as Entity);
    const self = car(3_000_000, 0, 0, 0);
    const live = [self, ...(wreck === null ? [] : [car(3_000_001, 3, wreck, 1)])];
    return lookAhead({ world } as unknown as SimContext, self, new Map(live.map((v) => [v.id, v])), pose).beside;
  };

  it("the player is named before a wreck on its other side, a wreck alone by itself, nobody when neither is there", () => {
    expect(beside(1.5, -2.2)).toBeCloseTo(1.5, 9);
    expect(beside(-1.5, 2.2)).toBeCloseTo(-1.5, 9);
    expect(beside(null, -2.2)).toBeCloseTo(-2.2, 9);
    expect(beside(1.5, null)).toBeCloseTo(1.5, 9);
    expect(beside(null, null)).toBeNull();
  });
});
