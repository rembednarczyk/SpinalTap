import { World } from "miniplex";
import { type VehicleModel, VEHICLE_SIZE } from "@seki/core";
import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES, projectOn } from "../src/content/traffic";
import { type Sample, bodyAt } from "../src/systems/traffic-body-stretches";
import { type Narrow, narrowsBetween, narrowsOf, roomBeforeNarrow } from "../src/systems/traffic-narrows";
import { lookAhead } from "../src/systems/traffic-yield";
import type { Entity } from "../src/world/components";
import type { SimContext } from "../src/world/context";
import { halfSize, lanePose } from "../src/world/traffic";

/**
 * Narrow places of two oncoming lanes (G-2375): found off the lanes' geometry and the two bodies, one vehicle drives
 * through the whole of it and the other waits before it. The bend itself in the rush: `traffic-narrows-drive.test.ts`.
 */

const half = halfSize("sedan");
const body = bodyAt(half);
/** A straight lane `length` m long from (x, z) along the unit heading (fx, fz), read every half metre from `s0` on. */
const line = (x: number, z: number, fx: number, fz: number, length: number, s0 = 0): Sample[] =>
  Array.from({ length: length * 2 + 1 }, (_, k) => ({ s: s0 + k / 2, x: x + (fx * k) / 2, z: z + (fz * k) / 2, fx, fz }));

describe("where two oncoming vehicles do not fit side by side (G-2375)", () => {
  // Two sedans 1.82 m wide with 0.1 m between them.
  it("is the whole stretch the two lanes run closer than both bodies and their gap, none a centimetre wider", () => {
    const wide = 2 * half.w + 0.1;
    const east = line(0, 0, 1, 0, 30);
    const west = (off: number) => line(40, off, -1, 0, 30);
    expect(narrowsOf(east, body, west(wide + 0.01), body)).toEqual([]);
    const [only, ...more] = narrowsOf(east, body, west(wide - 0.01), body);
    expect(more).toEqual([]);
    // The other's lane ends at x = 10: a sedan's length, the gap and a sample's half metre before it is the first within reach.
    expect(only!.from).toBe(5);
    expect(only!.to).toBe(30);
    expect([only!.oFrom, only!.oTo]).toEqual([only!.from, 30]);
  });

  it("is no crossing, no merge and no lane going the same way, however close", () => {
    const east = line(0, 0, 1, 0, 30);
    expect(narrowsOf(east, body, line(15, -15, 0, 1, 30), body)).toEqual([]);
    expect(narrowsOf(east, body, line(0, 1, 1, 0, 30), body)).toEqual([]);
    // Oncoming at first, then across its way and along it: the lanes' own turns at the junction.
    const turning = [...line(20, 0, -1, 0, 5), ...line(15, 0, 0, 1, 5, 5.5), ...line(15, 1, 1, 0, 5, 11)];
    expect(narrowsOf(east, body, turning, body)).toEqual([]);
  });

  it("is oncoming at 45 degrees from head-on, not at 46", () => {
    const at = (deg: number) => {
      const a = ((180 - deg) * Math.PI) / 180;
      return narrowsOf(line(0, 0, 1, 0, 30), body, line(15 - 10 * Math.cos(a), -10 * Math.sin(a), Math.cos(a), Math.sin(a), 20), body).length;
    };
    expect([at(45), at(46)]).toEqual([1, 0]);
  });

  it("is one with the next where no car and its gap fit between them, two where one does", () => {
    // The oncoming lane swings in to the other twice, `between` m from the end of the one place to the start of the next.
    const places = (apart: number): readonly Narrow[] => {
      const west = line(60, 0, -1, 0, 60).map((p) => ({ ...p, z: p.x > 40 || p.x < 40 - apart ? 1.5 : 9 }));
      return narrowsOf(line(0, 0, 1, 0, 60), body, west, body);
    };
    const room = 2 * body.l + 2.2;
    // Along the oncoming lane, where the two lie apart; on the straight one a body by either reaches the other.
    const gap = (n: readonly Narrow[]) => Math.max(...n.map((p) => p.oFrom)) - Math.min(...n.map((p) => p.oTo));
    const counts = Array.from({ length: 30 }, (_, k) => places(1 + k / 2));
    const two = counts.findIndex((n) => n.length === 2);
    expect(two).toBeGreaterThan(0);
    expect(counts.slice(0, two).every((n) => n.length === 1)).toBe(true);
    // The first two kept apart leave a car its room, and hardly more.
    expect(gap(counts[two]!)).toBeGreaterThan(room);
    expect(gap(counts[two]!)).toBeLessThanOrEqual(room + 1);
  });

  it("leaves a car its room along either of the two lanes, and is the same place in whatever order the lane is read", () => {
    // The other way round: the lane that swings in is the first now.
    const swings = (apart: number) => line(60, 0, -1, 0, 60).map((p) => ({ ...p, z: p.x > 40 || p.x < 40 - apart ? 1.5 : 9 }));
    const east = line(0, 0, 1, 0, 60);
    expect([5, 12].map((apart) => narrowsOf(swings(apart), body, east, body).length)).toEqual([1, 2]);
    expect([5, 12].map((apart) => narrowsOf(east, body, swings(apart), body).length)).toEqual([1, 2]);
    expect([5, 12].map((apart) => narrowsOf(swings(apart).reverse(), body, [...east].reverse(), body).length)).toEqual([1, 2]);
    // Its two ends first, its middle last: two places until the middle joins them.
    const west = line(60, 1, -1, 0, 60);
    const mixed = [...east.slice(0, 12), ...east.slice(-12), ...east.slice(12, -12)];
    expect(narrowsOf(mixed, body, west, body)).toEqual(narrowsOf(east, body, west, body));
    expect(narrowsOf(east, body, west, body)).toHaveLength(1);
  });

  it("leaves a crossing farther along the same two lanes to the crossing's own turns", () => {
    const a = (120 * Math.PI) / 180;
    const both = [...line(20, 1, -1, 0, 10), ...line(80 - 10 * Math.cos(a), -10 * Math.sin(a), Math.cos(a), Math.sin(a), 20, 50)];
    const found = narrowsOf(line(0, 0, 1, 0, 100), body, both, body);
    expect(found).toHaveLength(1);
    expect(found[0]!.to).toBeLessThan(40);
  });
});

/** The lanes round Chmielna's bend, by where they run there: down from Bolesława Prusa and the other way. */
const laneBy = (x: number, z: number): number => TRAFFIC_ROUTES.findIndex((r) => r.use === "cars" && projectOn(r.points, x, z).d < 0.5);
const UP = laneBy(-92.9, 324.8);
const DOWN = laneBy(-89, 323.4);

type V = Parameters<typeof lookAhead>[1];
const at = (id: number, route: number, s: number, v: number, model: VehicleModel = "delivery", aside = 0): V => {
  const p = lanePose(TRAFFIC_ROUTES[route]!, s, aside);
  const vehicle = { route, index: 0, guest: false, half: halfSize(model), s, v, aside, blocked: 0, horn: 0, panic: null, patrol: null, damage: 0 };
  return { id, position: { x: p.x, y: 0, z: p.z }, yaw: p.yaw, velocity: { x: 0, y: 0, z: 0 }, vehicle } as unknown as V;
};
/** `roomBeforeNarrow` with the two alone on the street, or with `more` of its vehicles. */
const roomFor = (self: V, o: V, reach: number, ...more: readonly V[]): number | null => roomBeforeNarrow(self, o, reach, new Map([self, o, ...more].map((v) => [v.id, v])));
const bend = (model: VehicleModel) => narrowsBetween(at(1, UP, 0, 0, model), at(2, DOWN, 0, 0, model));

describe("the turns at Chmielna's bend (G-2375)", () => {
  const [n] = bend("delivery") as readonly [Narrow];

  it("is read off the lanes and the bodies: delivery vans share one place through the bend, hatchbacks less of it", () => {
    expect([UP, DOWN].every((r) => r >= 0) && UP !== DOWN).toBe(true);
    expect(bend("delivery")).toHaveLength(1);
    expect(n.to - n.from).toBeGreaterThan(40);
    expect(n.to - n.from).toBeLessThan(70);
    const narrower = bend("hatchback").reduce((sum, p) => sum + p.to - p.from, 0);
    expect(narrower).toBeLessThan((n.to - n.from) / 2);
    expect(VEHICLE_SIZE.hatchback.width).toBeLessThan(VEHICLE_SIZE.delivery.width);
    // The same place from the other side, and none of a lane with itself.
    expect(narrowsBetween(at(2, DOWN, 0, 0), at(1, UP, 0, 0))).toEqual([{ from: n.oFrom, to: n.oTo, oFrom: n.from, oTo: n.to }]);
    expect(narrowsBetween(at(1, UP, 0, 0), at(2, UP, 50, 0))).toEqual([]);
  });

  it("is read for both bodies: a van's with a hatchback coming is less than with another van", () => {
    const withA = (model: VehicleModel) => narrowsBetween(at(1, UP, 0, 0, "delivery"), at(2, DOWN, 0, 0, model))[0]!;
    expect(withA("hatchback").to).toBeLessThan(withA("delivery").to - 5);
  });

  it("is read by the widest body of each lane: two trolleybuses share two places on Krakowskie Przedmieście", () => {
    const lanes = TRAFFIC_ROUTES.flatMap((t, i) => (t.use === "trolley" && projectOn(t.points, -429, -76).d < 3.5 ? [i] : []));
    const places = lanes.flatMap((a) => lanes.flatMap((b) => (a < b ? [narrowsBetween(at(1, a, 0, 0, "trolleybus"), at(2, b, 0, 0, "trolleybus")).length] : [])));
    expect(places).toContain(2);
  });

  it("one on it goes on, the other waits a metre before it", () => {
    const [on, comes] = [at(2, UP, n.from + 1, 3), at(1, DOWN, n.oFrom - 10, 8)];
    expect(roomFor(on, comes, 20)).toBe(Infinity);
    expect(roomFor(comes, on, 20)).toBeCloseTo(9, 9);
    expect(roomFor(at(1, DOWN, n.oFrom - 0.5, 0), on, 20)).toBe(0);
    // Past it, it holds nobody; to its very end it does.
    expect(roomFor(comes, at(2, UP, n.to - 0.01, 3), 20)).toBeCloseTo(9, 9);
    expect(roomFor(comes, at(2, UP, n.to + 0.01, 3), 20)).toBeNull();
    expect(roomFor(at(2, UP, n.to + 0.01, 3), comes, 20)).toBeNull();
  });

  it("of two coming up to it the nearer goes first, the lower id when as near, never both nor neither", () => {
    const rooms = (a: number, b: number): readonly (number | null)[] => {
      const [p, q] = [at(1, UP, n.from - a, 4), at(2, DOWN, n.oFrom - b, 4)];
      return [roomFor(p, q, 20), roomFor(q, p, 20)];
    };
    expect(rooms(12, 6)).toEqual([expect.closeTo(11, 9), Infinity]);
    expect(rooms(6, 12)).toEqual([Infinity, expect.closeTo(11, 9)]);
    expect(rooms(9, 9)).toEqual([Infinity, expect.closeTo(8, 9)]);
  });

  it("one that stands on it, held by something else, lets by a vehicle there is room for, and holds one there is none for", () => {
    const place = bend("sedan")[1]!;
    const room = (s: number, v: number) => roomFor(at(1, DOWN, place.oFrom - 3, 4, "sedan"), at(2, UP, s, v, "sedan"), 20);
    // A metre in there is room by it, seven in none; driving on, it has its turn wherever it is.
    expect([room(place.from + 1, 0), room(place.from + 7, 0)]).toEqual([null, expect.closeTo(2, 9)]);
    expect(room(place.from + 1, 0.01)).toBeCloseTo(2, 9);
    // Read through the whole place, past the reach: a van standing at its far end is in the way too.
    expect(roomFor(at(1, DOWN, n.oFrom - 3, 4), at(2, UP, n.from + 1, 0), 10)).toBeCloseTo(2, 9);
    // 14 m in the two vans drive by each other 5 cm apart: less than the gap bodies keep, and room all the same.
    expect(roomFor(at(1, DOWN, n.oFrom - 3, 4), at(2, UP, n.from + 14.04, 0), 20)).toBeNull();
  });

  it("one that stands before it, held by something else, holds nobody, the nearer or not", () => {
    const comes = at(2, DOWN, n.oFrom - 8, 4);
    expect(roomFor(comes, at(1, UP, n.from - 3, 0), 20)).toBeNull();
    expect(roomFor(comes, at(1, UP, n.from - 3, 0.01), 20)).toBeCloseTo(7, 9);
    // It waits itself once the other is on it.
    expect(roomFor(at(1, UP, n.from - 3, 0), at(2, DOWN, n.oFrom + 1, 4), 20)).toBeCloseTo(2, 9);
  });

  it("one that stands before it for another driving through goes next, not the column behind that one", () => {
    const [comes, stands] = [at(2, DOWN, n.oFrom - 8, 4), at(1, UP, n.from - 1, 0)];
    const room = (s: number, v: number, route = DOWN) => roomFor(comes, stands, 20, at(3, route, s, v));
    expect(room(n.oTo - 0.01, 4)).toBeCloseTo(7, 9);
    expect(room(n.oFrom - 7.99, 0.01)).toBeCloseTo(7, 9);
    // Nobody ahead drives: past it, behind, standing, or on the other lane.
    expect([room(n.oTo + 0.01, 4), room(n.oFrom - 8.01, 4), room(n.oTo - 10, 0), room(n.oTo - 10, 4, UP)]).toEqual([null, null, null, null]);
    // On it, with room by it, the one that stands lets the column by all the same.
    const [place] = bend("hatchback") as readonly [Narrow];
    expect(roomFor(at(2, DOWN, place.oFrom - 8, 4, "hatchback"), at(1, UP, place.from + 2, 0, "hatchback"), 20, at(3, DOWN, place.oTo - 1, 4, "hatchback"))).toBeNull();
  });

  it("one that stands on it with room by it stays till the other, already in it or past stopping before it, has driven by", () => {
    const place = bend("sedan")[1]!;
    const rooms = (s: number, v: number, from: number, oV: number): readonly (number | null)[] => {
      const [stands, comes] = [at(1, UP, place.from + s, v, "sedan"), at(2, DOWN, place.oFrom + from, oV, "sedan")];
      return [roomFor(stands, comes, 20), roomFor(comes, stands, 20)];
    };
    expect(rooms(1, 0, 0.5, 3)).toEqual([0, Infinity]);
    // 0.4 m short of where it would stop before it: too late at 3 m/s, in time at 2, and then the one standing may go on.
    expect(rooms(1, 0, -1.4, 3)).toEqual([0, Infinity]);
    expect(rooms(1, 0, -1.4, 2)).toEqual([Infinity, null]);
    // Past the one standing where no room was, the other has it behind and drives on.
    const [van, past] = [at(1, UP, n.from + 40, 0), at(2, DOWN, n.oFrom + 30, 3)];
    expect([roomFor(van, past, 20), roomFor(past, van, 20), roomFor(at(2, DOWN, n.oFrom - 3, 3), van, 20)]).toEqual([0, Infinity, expect.closeTo(2, 9)]);
    // No room by it, both standing or both driving: the bodies' own rules.
    expect([rooms(7, 0, 0.5, 3), rooms(1, 0, 0.5, 0), rooms(1, 3, 0.5, 3)]).toEqual([[null, null], [null, null], [null, null]]);
  });

  it("one whose body is already in the other's way goes first, though the other, as near, has the lower id: by Plac Zamkowy", () => {
    const [low, up] = [laneBy(734.05, 282.92), laneBy(735.31, 287.75)];
    const place = narrowsBetween(at(1, low, 0, 0, "hatchback"), at(2, up, 0, 0))[0]!;
    const rooms = (short: number): readonly (number | null)[] => {
      const [waits, goes] = [at(1, low, place.from - 0.98, 0.3, "hatchback"), at(2, up, place.oFrom - short, 1.3)];
      return [roomFor(waits, goes, 20), roomFor(goes, waits, 20)];
    };
    expect(rooms(0.05)).toEqual([0, Infinity]);
    expect(rooms(0.4)).toEqual([Infinity, 0]);
  });

  it("of two places ahead the one it waits before holds it, first at the other or passed over there", () => {
    const [near, far] = bend("sedan") as readonly [Narrow, Narrow];
    const room = (s: number, o: number, v: number) => roomFor(at(1, UP, s, 4, "sedan"), at(2, DOWN, o, v, "sedan"), 60);
    expect(room(near.from - 3, far.oFrom + 3, 4)).toBeCloseTo(far.from - near.from + 2, 9);
    // Nearer to the first than it, but standing on the second: no room by it there.
    const o = far.oFrom + 4.5;
    const from = near.from - (near.oFrom - o) - 2.5;
    expect(room(from, o, 0)).toBeCloseTo(far.from - 1 - from, 9);
  });

  it("is read within its reach alone, and not where one stepped aside or both are on it", () => {
    const [far, o] = [at(1, UP, n.from - 15, 4), at(2, DOWN, n.oFrom - 3, 4)];
    expect(roomFor(far, o, 15.01)).toBeCloseTo(14, 9);
    expect(roomFor(far, o, 14.99)).toBeNull();
    expect(roomFor(at(1, UP, n.from - 15, 4, "delivery", 0.3), o, 20)).toBeNull();
    expect(roomFor(far, at(2, DOWN, n.oFrom - 3, 4, "delivery", 0.3), 20)).toBeNull();
    expect(roomFor(at(1, UP, n.from + 1, 4), at(2, DOWN, n.oFrom + 1, 4), 20)).toBeNull();
  });

  it("is the junction's where a lane ends in its turn out into the other's street: Sądowa's into Spokojna (G-2288)", () => {
    const off = TRAFFIC_ROUTES.flatMap((t, i) => (t.use === "cars" && t.then && projectOn(t.points, -394, -245).d < 8 ? [i] : []));
    const on = TRAFFIC_ROUTES.flatMap((t, i) => (t.use === "cars" && projectOn(t.points, -394, -245).d < 8 ? [i] : []));
    const pairs = off.flatMap((a) => on.flatMap((b) => narrowsBetween(at(1, a, 0, 0), at(2, b, 0, 0)).map((place) => ({ a, b, place }))));
    expect(pairs.length).toBeGreaterThan(0);
    for (const { a, b, place } of pairs) {
      const [turning, street] = [at(1, a, place.from - 3, 2), at(2, b, place.oFrom - 6, 8)];
      expect([roomFor(turning, street, 20), roomFor(street, turning, 20)]).toEqual([null, null]);
    }
  });

  it("holds the one waiting as its driver looks ahead, and not the one going through for the one that waits", () => {
    const ctx = { world: new World<Entity>() } as unknown as SimContext;
    const look = (v: V, o: V, ...more: readonly V[]) => lookAhead(ctx, v, new Map([v, o, ...more].map((k) => [k.id, k])), lanePose(TRAFFIC_ROUTES[v.vehicle.route]!, v.vehicle.s)).allowed;
    const [waits, goes] = [at(1, UP, n.from - 1, 0), at(2, DOWN, n.oFrom + 1, 6)];
    expect(look(waits, goes)).toBe(0);
    expect(look(goes, waits)).toBe(Infinity);
    // Nor by where their bodies would meet, both driving on: read alone, that stopped the one on it for the one waiting.
    expect(look(at(2, DOWN, n.oFrom + 36, 3), at(1, UP, n.from - 2, 0))).toBe(Infinity);
    expect(look(at(1, UP, n.from - 4, 4), goes)).toBeCloseTo(Math.sqrt(2 * 6 * 3), 6);
    // The next of a column waits for the one whose turn comes once the column's first is through.
    const [next, turn] = [at(2, DOWN, n.oFrom - 4, 2), at(1, UP, n.from - 1, 0)];
    expect(look(next, turn)).toBeGreaterThan(6.5);
    expect(look(next, turn, at(3, DOWN, n.oTo - 1, 6))).toBeCloseTo(Math.sqrt(2 * 6 * 3), 6);
    // A wreck on it waits for nobody and nobody for it: the rules of going round it stay.
    const wreck = at(2, DOWN, n.oFrom + 1, 0);
    wreck.vehicle.damage = 1;
    expect(look(at(1, UP, n.from - 1, 0), wreck)).toBe(Infinity);
  });
});
