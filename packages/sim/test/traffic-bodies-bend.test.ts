import { describe, expect, it } from "vitest";
import { World } from "miniplex";
import type { VehicleModel } from "@seki/core";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { lookAhead } from "../src/systems/traffic-system";
import { halfSize, lanePose } from "../src/world/traffic";
import type { Entity } from "../src/world/components";
import type { SimContext } from "../src/world/context";
import { drive } from "./traffic-drive";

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
  it.each([12, 1, 3])("by Karłowicza's bend, seed %i: no two vehicles meet", (seed) => {
    expect(drive(seed, -298, -195).collisions).toBe(0);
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
  const routeOf = (id: string): number => TRAFFIC_ROUTES.findIndex((r) => r.id === id);
  const turystyczna = routeOf("Turystyczna#nabrzeze-0-1.18:1>Rondo Porucznika Henryka Cybulskiego#nabrzeze-0-0.3:1>Mełgiewska#nabrzeze-1-0.8:1");
  const fromMelgiewska = routeOf("Mełgiewska#nabrzeze-0-0.0:t>Rondo Porucznika Henryka Cybulskiego#nabrzeze-0-0.3:t>Mełgiewska#nabrzeze-1-0.8:t");
  const toAndersa = routeOf("Mełgiewska#nabrzeze-1-0.10:t>Rondo Porucznika Henryka Cybulskiego#nabrzeze-1-0.6:t>Mełgiewska#nabrzeze-0-1.3:t>Aleja Władysława Andersa#nabrzeze-0-1.1:t");
  // The trolleybus has the lower id, as on the road: of two whose bodies meet about as far ahead, the lower id goes first.
  const at = (id: number, route: number, s: number, v: number, model: VehicleModel): V => {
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
    expect([turystyczna, fromMelgiewska, toAndersa].every((r) => r >= 0)).toBe(true);
  });

  // The crossing holds neither; their bodies meet 2.2 m ahead of the car (seed 1, 50 s after 8:00).
  // Without the rule neither gave way.
  it.each([
    [279.69, 1.36, 163.74, 2.17],
    [279.9, 1.7, 164.06, 2.5],
    [280.45, 2.36, 164.82, 3.17],
  ])("a car at %f m of Turystyczna gives way to a trolleybus's body crossing its way, which goes on", (s, v, bus, busV) => {
    const [car, trolleybus] = allowed(at(2, turystyczna, s, v, "hatchback"), at(1, fromMelgiewska, bus, busV, "trolleybus"));
    // Stopping short of where they meet, not standing while the body is still metres off.
    expect(car).toBeGreaterThan(2);
    expect(car).toBeLessThan(4.5);
    expect(trolleybus).toBe(Infinity);
  });

  // The crossing holds a trolleybus turning for Aleja Andersa for the car (seed 4, 35 s after 8:00); their bodies meet as
  // well. Giving way to it, the car stood as it did, both for good (G-1578: Mełgiewska, a lane held for a minute).
  it.each([
    [221.5, 0],
    [222, 0],
    [221.75, 2.02],
  ])("a car at %f m of Turystyczna, %f m/s, does not give way to a trolleybus the crossing holds for it", (s, v) => {
    const [car, trolleybus] = allowed(at(2, turystyczna, s, v, "sedan"), at(1, toAndersa, 267.87, 0, "trolleybus"));
    expect(trolleybus).toBe(0);
    expect(car).toBe(Infinity);
  });
});
