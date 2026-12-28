import { describe, expect, it } from "vitest";
import { World } from "miniplex";
import type { VehicleModel } from "@seki/core";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { type RouteUse, projectOn } from "../src/content/traffic-lane";
import { lookAhead } from "../src/systems/traffic-yield";
import { halfSize, lanePose } from "../src/world/traffic";
import type { Entity } from "../src/world/components";
import type { SimContext } from "../src/world/context";
import { halvesOf, minutes } from "./traffic-drive";

/**
 * Bodies of a street's two lanes coming round a sharp bend at right angles (G-1578). Karłowicza
 * turns by 86 degrees at (-298; -195), its lanes 3.5 m apart, and the two halves of its loop (f+b)
 * reach the corner heading across each other: read as crossing traffic, their ways keep apart and
 * neither gave way; the bodies were read only once one had turned oncoming, too late to stop, and the
 * front of one swinging round the corner met the other. Measured over seeds 1-24 with the player at
 * the bend before the fix: seeds 12 and 15 met there (from Kołłątaja's bend, `traffic-bodies-shifted`,
 * 12, 15, 28, 31, 32 and 38).
 */

describe("bodies of a street's two lanes at a sharp bend, at right angles (G-1578)", () => {
  // Seed 12 met there, 1 and 3 never did. Since G-1458 reads crossing traffic's bodies as far ahead as the crossing
  // rule looks, seed 12 meets again only without both readings (19.12); seed 15 no longer meets without either.
  // Each seed's minute in two tests (`minutes`, G-2053).
  const minute = minutes(-298, -195);
  it.each(halvesOf([12, 1, 3]))("by Karłowicza's bend, seed %i, %s: no two vehicles meet", (seed, _, seconds) => {
    expect(minute(seed, seconds).collisions).toBe(0);
  });
});

/**
 * The rule itself, two vehicles placed by hand where the morning rush brought them (19.12): a minute of
 * the rush no longer shows it, so the rule is asked as `lookAhead` asks it, the two alone on the road.
 * By Rondo Cybulskiego a car coming down Turystyczna and a trolleybus coming in from Mełgiewska head
 * across each other at 70 to 85 degrees; read as far ahead as the crossing rule looks (G-1458), the car's body
 * goes first, read within the trolleybus's own reach it does not.
 */
describe("giving way to the body of crossing traffic, the two placed by hand (G-1578)", () => {
  type V = Parameters<typeof lookAhead>[1];
  const ctx = { world: new World<Entity>() } as unknown as SimContext;
  // The lanes are found by their streets and where they run, not by their ids: a lane joined on at either end (G-1630:
  // the trolleybus from Mełgiewska now comes in from Aleja Andersa) takes another id and lengths along it.
  const streetsOf = (id: string): string => id.split(">").map((part) => part.split("#")[0]).join(" > ");
  const lanesOf = (use: RouteUse, streets: string): number[] =>
    TRAFFIC_ROUTES.flatMap((r, i) => (r.use === use && streetsOf(r.id).endsWith(streets) ? [i] : []));
  /** The lane of `use` through `streets` passing (x; z), its line no farther than 0.1 m from it, and how far along it (x; z) lies. */
  const placeOn = (use: RouteUse, streets: string, x: number, z: number): { route: number; s: number } => {
    const near = lanesOf(use, streets)
      .map((route) => ({ route, ...projectOn(TRAFFIC_ROUTES[route]!.points, x, z) }))
      .filter((p) => p.d < 0.1);
    return near.length === 1 ? { route: near[0]!.route, s: near[0]!.s } : { route: -1, s: 0 };
  };
  const RONDO = "Rondo Porucznika Henryka Cybulskiego";
  const turystyczna = (x: number, z: number) => placeOn("cars", `Turystyczna > ${RONDO} > Mełgiewska`, x, z);
  const fromMelgiewska = (x: number, z: number) => placeOn("trolley", `Mełgiewska > ${RONDO} > Mełgiewska`, x, z);
  const toAndersa = placeOn("trolley", `Mełgiewska > ${RONDO} > Mełgiewska > Aleja Władysława Andersa`, 2492.854, 289.991);
  // The trolleybus has the lower id, as on the road: of two whose bodies meet about as far ahead, the lower id goes first.
  const at = (id: number, { route, s }: { route: number; s: number }, v: number, model: VehicleModel): V => {
    const p = lanePose(TRAFFIC_ROUTES[route]!, s);
    return {
      id,
      position: { x: p.x, y: 0, z: p.z },
      yaw: p.yaw,
      velocity: { x: 0, y: 0, z: 0 },
      vehicle: { route, index: 0, guest: false, half: halfSize(model), s, v, aside: 0, blocked: 0, horn: 0, panic: null, patrol: null },
    } as V;
  };
  // How fast each of the two may drive, the other the only one on the road.
  const allowed = (a: V, b: V): [number, number] => {
    const live = new Map([
      [a.id, a],
      [b.id, b],
    ]);
    const look = (v: V) => lookAhead(ctx, v, live, lanePose(TRAFFIC_ROUTES[v.vehicle.route]!, v.vehicle.s)).allowed;
    return [look(a), look(b)];
  };

  it("finds the lanes by Rondo Cybulskiego", () => {
    const lanes = [turystyczna(2466.155, 245.185), turystyczna(2488.196, 298.879), fromMelgiewska(2454.045, 245.666), toAndersa];
    expect(lanes.every((l) => l.route >= 0)).toBe(true);
  });

  // The crossing holds neither; their bodies meet 2.2 m ahead of the car (seed 1, 50 s after 8:00).
  // Without the rule neither gave way.
  // Where they were: the car 279.69-280.45 m along Turystyczna's lane, the trolleybus 163.74-164.82 m along Mełgiewska's
  // (before it came in from Aleja Andersa).
  // Which of the two goes first is sensitive to where `bodiesAhead`'s 1 m steps lie on each route (G-768): the trolleybus
  // line coming in from Aleja Andersa (G-1630) moved them by 0.5 m, the two bodies met within `HOLD` of each other from
  // there, and the car gave way by the lower id instead (G-1458, 1.18 m/s). The first case was placed again on the new
  // lanes (car 279.78 m, trolleybus 281.535 m): with either route's steps moved by up to 0.5 m either way the rule still
  // decides, as the crossing read of their bodies puts the trolleybus 0.52-1.44 m farther from where they meet.
  it.each([
    [2466.128, 245.099, 1.36, 2455.16, 245.002, 2.17],
    [2466.093, 244.985, 1.7, 2454.303, 245.477, 2.5],
    [2465.929, 244.46, 2.36, 2454.968, 245.109, 3.17],
  ])("a car at (%f; %f) on Turystyczna gives way to a trolleybus's body crossing its way, which goes on", (x, z, v, bx, bz, busV) => {
    const [car, trolleybus] = allowed(at(2, turystyczna(x, z), v, "hatchback"), at(1, fromMelgiewska(bx, bz), busV, "trolleybus"));
    // Stopping short of where they meet, not standing while the body is still metres off.
    expect(car).toBeGreaterThan(2);
    expect(car).toBeLessThan(4.5);
    expect(trolleybus).toBe(Infinity);
  });

  // The crossing holds a trolleybus turning for Aleja Andersa for the car (seed 4, 35 s after 8:00); their bodies meet as
  // well. Giving way to it, the car stood as it did, both for good (G-1578: Mełgiewska, a lane held for a minute).
  // The car 221.5-222 m along Turystyczna's lane, the trolleybus 267.87 m along its own.
  it.each([
    [2488.196, 298.879, 0],
    [2487.939, 298.451, 0],
    [2488.067, 298.665, 2.02],
  ])("a car at (%f; %f) on Turystyczna, %f m/s, does not give way to a trolleybus the crossing holds for it", (x, z, v) => {
    const [car, trolleybus] = allowed(at(2, turystyczna(x, z), v, "sedan"), at(1, toAndersa, 0, "trolleybus"));
    expect(trolleybus).toBe(0);
    expect(car).toBe(Infinity);
  });
});
