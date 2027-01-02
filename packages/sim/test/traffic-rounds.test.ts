import { World } from "miniplex";
import { describe, expect, it } from "vitest";
import { hm } from "@seki/core";
import { ROAD_CHAINS } from "../src/content/lublin/roads";
import { Simulation, ground } from "../src";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS, type TrafficRoute, projectOn } from "../src/content/traffic";
import type { Entity } from "../src/world/components";
import { halfSize, lanePose } from "../src/world/traffic";
import { bodiesMeet, goesFirst } from "../src/systems/traffic-bodies";
import { meetsOn } from "../src/systems/traffic-body-stretches";
import { entriesOf, onEntry, roundsOf } from "../src/systems/traffic-round-entries";
import { paceLettingIn, queueAtRound, roomBeforeRound, waitsForRound } from "../src/systems/traffic-rounds";
import { lookAhead } from "../src/systems/traffic-yield";
import type { SimContext } from "../src/world/context";
import { teleportPlayer } from "./helpers";

/**
 * Who goes first at a roundabout (G-2327): one coming in waits short of its lanes for those going round (signs C-12 and A-7)
 * and for room past them (art. 25 ust. 4 pkt 1 PoRD). Read off the map's own lanes at Rondo Dmowskiego: Aleja Tysiąclecia's
 * left lane (58) crosses the corner of the roundabout's two lanes (70, 78) into Aleja Unii Lubelskiej, its right one (57) and
 * the trolleybus's (13) beside it.
 */
type V = Entity & { vehicle: NonNullable<Entity["vehicle"]> };

const route = (street: string, n: number, part = ""): number => TRAFFIC_ROUTES.flatMap((r, i) => (r.street === street && r.use === "cars" && r.id.includes(part) ? [i] : []))[n]!;
const LEFT = TRAFFIC_ROUTES.findIndex((r, i) => r.street === "Aleja Tysiąclecia" && r.use === "cars" && entriesOf(i).some((e) => e.by.size === 2 && [...e.by.values()].every(([a, b]) => b - a > 5)));
const RIGHT = TRAFFIC_ROUTES.findIndex((r, i) => i !== LEFT && r.street === "Aleja Tysiąclecia" && r.use === "cars" && entriesOf(i).length > 0);
const OUTER = route("Mieczysława Biernackiego", 0, "Rondo Romana Dmowskiego");
const INNER = route("Ruska", 0, "Rondo Romana Dmowskiego");
const UNII = TRAFFIC_ROUTES.findIndex((r) => r.use === "trolley" && r.id.includes("Rondo Romana Dmowskiego"));
const TROLLEY = TRAFFIC_ROUTES.findIndex((r, i) => r.use === "trolley" && i !== UNII && entriesOf(i).some((e) => e.by.has(OUTER)));

let ids = 1;
const at = (route: number, s: number, v: number, extra: Partial<V["vehicle"]> = {}): V => {
  const p = lanePose(TRAFFIC_ROUTES[route]!, s);
  const half = halfSize(TRAFFIC_ROUTES[route]!.use === "trolley" ? "trolleybus" : "sedan");
  const position = { x: p.x, y: 0, z: p.z };
  return { id: ids++, position, prevPosition: position, yaw: p.yaw, prevYaw: p.yaw, vehicle: { route, index: 0, guest: false, half, s, v, aside: 0, blocked: 0, horn: 0, panic: null, damage: 0, patrol: null, ...extra } } as V;
};
const entry = entriesOf(LEFT)[0]!;
/** One standing where one coming in stops, half a metre short. */
const first = (extra: Partial<V["vehicle"]> = {}) => at(LEFT, entry.from - 0.5, 0, extra);
const GAP = 2.2;

describe("where the lanes come in on the roundabouts", () => {
  const RINGS = ROAD_CHAINS.filter((c) => c.name.startsWith("Rondo"));
  const ring = (r: TrafficRoute, s: number) => {
    const p = lanePose(r, s);
    return Math.min(...RINGS.map((c) => projectOn(c.points, p.x, p.z).d));
  };

  it("a route's stretch round one lies on it, whole", () => {
    const round = TRAFFIC_ROUTES.flatMap((r, i) => roundsOf(i).map((s) => [r, s] as const));
    expect(round.length).toBeGreaterThan(8);
    for (const [r, [a, b]] of round) for (let s = a + 2; s < b - 2; s += 2) expect(ring(r, s), `${r.id} at ${s}`).toBeLessThan(6);
  });

  it("every lane that drives in on one of the three from outside comes in by an entry just before it", () => {
    const into = TRAFFIC_ROUTES.flatMap((r, i) => roundsOf(i).filter(([a]) => a > 20).map(([a]) => [i, a] as const));
    expect(into.length).toBeGreaterThan(6);
    for (const [i, a] of into) expect(entriesOf(i).some((e) => e.from > a - 20 && e.from <= a && e.to > a - 2), TRAFFIC_ROUTES[i]!.id).toBe(true);
    // Those past a corner of one (Aleja Tysiąclecia, Podzamcze, Mełgiewska) and those ending on one (Aleja Unii Lubelskiej) too.
    const past = new Set(TRAFFIC_ROUTES.flatMap((r, i) => (entriesOf(i).length > 0 && roundsOf(i).length === 0 ? [r.street] : [])));
    expect([...past]).toEqual(expect.arrayContaining(["Lubartowska", "Aleja Tysiąclecia", "Podzamcze", "Mełgiewska", "Aleja Unii Lubelskiej"]));
  });

  it("every lane from outside whose vehicles touch those going round comes in there, also one running beside them past their box", () => {
    const pairs = TRAFFIC_ROUTES.flatMap((_, a) => (roundsOf(a).length > 0 ? [] : TRAFFIC_ROUTES.flatMap((_, b) => (roundsOf(b).some(([s, t]) => (meetsOn(a, b, s, t)[0]?.[0] ?? 0) > 0) ? [[a, b] as const] : []))));
    const beside = pairs.filter(([a, b]) => {
      const [p, q] = [TRAFFIC_ROWS[a]!.box, TRAFFIC_ROWS[b]!.box];
      return p[0] > q[2] || q[0] > p[2] || p[1] > q[3] || q[1] > p[3];
    });
    expect(beside.length, "Mełgiewska into Turystyczna beside those round Rondo Cybulskiego").toBeGreaterThan(0);
    expect(pairs.filter(([a, b]) => !entriesOf(a).some((e) => e.by.has(b)))).toEqual([]);
  });

  it("an entry ends where a lane is across the roundabout's, or the whole vehicle on them", () => {
    // Across both lanes: 11 m of corner and a car's length. On along one: the trolleybus's own length and little more.
    expect(entry.to - entry.from).toBeGreaterThan(14);
    expect(entry.to - entry.from).toBeLessThan(18);
    const on = entriesOf(UNII)[0]!;
    expect(on.to - on.from).toBeGreaterThan(12);
    expect(on.to - on.from).toBeLessThan(22);
    // Podzamcze's lanes cross Rondo Mohyły's at a slant, 8.6 m longer than a car: across them too, not on along them.
    const slant = TRAFFIC_ROUTES.flatMap((r, i) => (r.street === "Podzamcze" ? entriesOf(i).map((e) => e.to - e.from) : []));
    expect(Math.max(...slant)).toBeGreaterThan(14);
    // One past where the first 2 m of the way in meet its lane lets it in behind it; the roundabout's far side meets none of it.
    for (const [b, [a, z]] of entry.by) expect([TRAFFIC_ROUTES[b]!.id.includes("Dmowskiego"), z - a > 5, z - a < 12], `${b}`).toEqual([true, true, true]);
  });
});

it("one past the last place its first 2 m meet lets it in behind it: read a metre on, the samples' room", () => {
  const bus = TRAFFIC_ROUTES.findIndex((r, i) => r.street === "Mełgiewska" && r.use === "trolley" && entriesOf(i).length > 0);
  const e = entriesOf(bus)[0]!;
  const [ring, [near, last]] = [...e.by][0]!;
  let met = -Infinity;
  for (let s = e.from; s <= e.from + 2; s += 0.25) for (let q = near; q < last + 10; q += 0.25) if (bodiesMeet(at(bus, s, 0), 0, at(ring, q, 0), 0)) met = Math.max(met, q);
  expect(last - met).toBeGreaterThan(0.5);
  expect(last - met).toBeLessThan(1.5);
});

it("two bodies are found to meet as far apart as they touch: a trolleybus nose to tail with another, 12 m either way", () => {
  const from = TRAFFIC_ROUTES.findIndex((r) => r.use === "trolley" && r.street === "Aleja Tysiąclecia" && r.then !== undefined);
  const onto = TRAFFIC_ROUTES[from]!.then!.route;
  const met = meetsOn(from, onto, 0, TRAFFIC_ROUTES[onto]!.length).filter(([s]) => s > TRAFFIC_ROUTES[from]!.length - 2.5);
  const places = new Set(met.map(([s]) => s));
  expect(places.size).toBeGreaterThan(3);
  for (const s of places) {
    const q = met.flatMap(([t, q]) => (t === s ? [q] : []));
    expect(Math.max(...q) - Math.min(...q), `${s}`).toBeGreaterThan(23.5);
  }
});

describe("one coming in on a roundabout", () => {
  const [near, far] = entry.by.get(INNER)!;

  it("waits short of its lanes for one going round that would be there before it is across", () => {
    // From a stand it is across in some 3.6 s, and a second to spare: one at 8 m/s within 37 m is there first.
    const across = Math.sqrt((2 * (entry.to - entry.from + 0.5)) / 2.5) + 1;
    const o = (s: number, v = 8) => at(INNER, s, v);
    expect(roomBeforeRound(first(), [o(near - 8 * across + 1)], GAP)).toBe(0);
    expect(roomBeforeRound(first(), [o(near - 8 * across - 1)], GAP)).toBe(Infinity);
    // Driving up at 8 m/s, it is across the sooner.
    const coming = at(LEFT, entry.from - 10, 8);
    const sooner = (Math.sqrt(64 + 5 * (entry.to - entry.from + 10)) - 8) / 2.5 + 1;
    expect(roomBeforeRound(coming, [o(near - 8 * sooner + 1)], GAP)).toBeCloseTo(9.5, 6);
    expect(roomBeforeRound(coming, [o(near - 8 * sooner - 1)], GAP)).toBe(Infinity);
    // One standing just short of it may drive off at a turn's pace; one past it has gone by.
    expect(roomBeforeRound(first(), [o(near - 4 * across + 1, 0)], GAP)).toBe(0);
    expect(roomBeforeRound(first(), [o(near - 4 * across - 1, 0)], GAP)).toBe(Infinity);
    expect(waitsForRound(first(), o(far - 0.5, 0))).toBe(true);
    expect(waitsForRound(first(), o(far + 0.5, 0))).toBe(false);
  });

  it("waits for none that is past before it comes to their lanes: from its stop in 0.6 s, driving up in 1.1 s", () => {
    const [stop, coming] = [Math.sqrt((2 * 0.5) / 2.5), (Math.sqrt(64 + 5 * 10) - 8) / 2.5];
    const up = at(LEFT, entry.from - 10, 8);
    expect(far - 8 * stop - 0.3, "on the lane it meets").toBeGreaterThan(near);
    expect(waitsForRound(first(), at(INNER, far - 8 * stop - 0.3, 8))).toBe(true);
    expect(waitsForRound(first(), at(INNER, far - 8 * stop + 0.3, 8))).toBe(false);
    expect(waitsForRound(up, at(INNER, far - 8 * coming - 0.3, 8))).toBe(true);
    expect(waitsForRound(up, at(INNER, far - 8 * coming + 0.3, 8))).toBe(false);
  });

  it("is read by nobody going round while it waits, and waits for none on the street before the roundabout nor for a wreck", () => {
    const o = at(INNER, near - 5, 8);
    expect(waitsForRound(first(), o)).toBe(true);
    expect(waitsForRound(o, first())).toBe(false);
    expect(waitsForRound(first(), at(INNER, near - 5, 0, { damage: 1 }))).toBe(false);
    expect(waitsForRound(first({ damage: 1 }), o)).toBe(false);
    const fast = at(INNER, roundsOf(INNER)[0]![0] - 1, 60);
    expect(waitsForRound(first(), fast)).toBe(false);
    expect(waitsForRound(first(), at(INNER, roundsOf(INNER)[0]![0] + 1, 60))).toBe(true);
  });

  it("waits only within 25 m of it and where it still stops, and not once on its lanes", () => {
    const o = at(INNER, near, 0);
    expect(waitsForRound(at(LEFT, entry.from - 24.5, 8), o)).toBe(true);
    expect(waitsForRound(at(LEFT, entry.from - 25.5, 8), o)).toBe(false);
    // 9 m/s² at the hardest: 8 m/s takes 3.6 m.
    expect(waitsForRound(at(LEFT, entry.from - 3.8, 8), o)).toBe(true);
    expect(waitsForRound(at(LEFT, entry.from - 3.3, 8), o)).toBe(false);
    expect(waitsForRound(at(LEFT, entry.from + 0.1, 0), o)).toBe(false);
  });

  it("having waited 4 s, goes before one that can still slow for it gently, not before one there or too near", () => {
    const [waited, not] = [first({ queued: 4.1 }), first({ queued: 3.9 })];
    // 6 m/s takes 6 m at 3 m/s², and a metre to spare.
    expect(waitsForRound(not, at(INNER, near - 8, 6))).toBe(true);
    expect(waitsForRound(waited, at(INNER, near - 8, 6))).toBe(false);
    expect(waitsForRound(waited, at(INNER, near - 6.5, 6))).toBe(true);
    expect(waitsForRound(waited, at(INNER, near - 1.2, 0))).toBe(false);
    expect(waitsForRound(waited, at(INNER, near - 0.8, 0))).toBe(true);
    expect(waitsForRound(waited, at(INNER, far - 0.5, 0))).toBe(true);
  });

  it("counts its wait standing or at a crawl before it, from nothing again once in", () => {
    const v = first();
    for (let i = 0; i < 10; i++) queueAtRound(v, 0.5);
    expect(v.vehicle.queued).toBe(5);
    v.vehicle.v = 1.9;
    queueAtRound(v, 0.5);
    v.vehicle.v = 2.1;
    queueAtRound(v, 0.5);
    expect(v.vehicle.queued).toBe(5.5);
    Object.assign(v.vehicle, { s: entry.from + 1, v: 1 });
    queueAtRound(v, 0.5);
    expect(v.vehicle.queued).toBe(0);
  });

  it("waits for room past them: one that stands or crawls there holds it, one driving on or a wreck does not", () => {
    // Its nose stops `GAP` short of the one ahead: its whole body past the lanes and the gap, half a metre each way.
    const past = (s: number, v: number, extra = {}) => roomBeforeRound(first(), [at(LEFT, s, v, extra)], GAP);
    const own = 2 * halfSize("sedan").l;
    expect(past(entry.to + GAP + own - 1.5, 1.9)).toBe(0);
    expect(past(entry.to + GAP + own + 1, 1.9)).toBe(Infinity);
    expect(past(entry.to + 2, 2.1)).toBe(Infinity);
    expect(past(entry.to + 2, 0, { damage: 1 })).toBe(Infinity);
  });
});

describe("one going round lets in one that has stood 4 s before the lanes", () => {
  const near = entry.by.get(INNER)![0];
  const waits = (queued = 4.1, back = 0) => at(LEFT, entry.from - 0.5 - back, 0, { queued });
  const pace = (self: V, v: V, ...others: V[]) => paceLettingIn(self, v, [self, v, ...others], GAP);
  /** Gently, 3 m/s², to a stand a metre and a half short of where they meet. */
  const gently = (way: number) => Math.sqrt(2 * 3 * (way - 1.5));

  it("slows for it gently, standing short of it, once it has waited at its stop", () => {
    expect(pace(at(INNER, near - 10, 5), waits())).toBeCloseTo(gently(10), 6);
    expect(pace(at(INNER, near - 1.2, 0), waits())).toBe(0);
    expect(pace(at(INNER, near - 10, 5), waits(3.9))).toBe(Infinity);
    expect(pace(at(INNER, near - 10, 5), waits(4.1, 0.9))).toBeCloseTo(gently(10), 6);
    expect(pace(at(INNER, near - 10, 5), waits(4.1, 1.1))).toBe(Infinity);
    expect(pace(at(INNER, near - 10, 5), at(LEFT, entry.from + 0.5, 0, { queued: 4.1 }))).toBe(Infinity);
  });

  it("drives on too near to slow so, or on its lanes already, or not yet on the roundabout", () => {
    expect(pace(at(INNER, near - 7.2, 6), waits())).toBeCloseTo(gently(7.2), 6);
    expect(pace(at(INNER, near - 6.8, 6), waits())).toBe(Infinity);
    expect(pace(at(INNER, near - 0.8, 0), waits())).toBe(Infinity);
    expect(pace(at(INNER, entry.by.get(INNER)![1] + 1, 0), waits())).toBe(Infinity);
    const start = roundsOf(INNER)[0]![0];
    expect(pace(at(INNER, start - 1, 5), waits())).toBe(Infinity);
    expect(pace(at(INNER, start + 1, 5), waits())).toBeLessThan(Infinity);
  });

  it("drives on standing in the way of another that waits, or with no room for that one past the lanes", () => {
    // Coming round to Aleja Unii Lubelskiej's way in, across the one of Aleja Tysiąclecia's left lane.
    const lane = TRAFFIC_ROUTES.findIndex((r, i) => r.street === "Aleja Unii Lubelskiej" && r.use === "cars" && entriesOf(i).some((e) => (e.by.get(INNER)?.[0] ?? 0) > near + 30));
    const farther = at(lane, entriesOf(lane)[0]!.from - 0.5, 0, { queued: 4.1 });
    const [a, b] = entry.by.get(INNER)!;
    const on = (s: number, queued = 0.1) => pace(at(INNER, s, 2), farther, waits(queued));
    expect([on(a + 0.3), on(b - 0.3)]).toEqual([Infinity, Infinity]);
    expect([on(a + 0.3, 0), on(a - 0.3), on(b + 0.3)].every((p) => p < Infinity)).toBe(true);
    const self = at(INNER, near - 10, 5);
    expect(pace(self, waits(), at(LEFT, entry.to + 2, 0))).toBe(Infinity);
    // No room for it with its gap behind the one ahead either, as where it stops itself.
    expect(pace(self, waits(), at(LEFT, entry.to + GAP + 2 * halfSize("sedan").l - 1.5, 0))).toBe(Infinity);
    expect(pace(self, waits(), at(LEFT, entry.to + GAP + 2 * halfSize("sedan").l + 1, 0))).toBeCloseTo(gently(10), 6);
    expect(pace(self, waits(), at(LEFT, entry.to + 2, 0, { damage: 1 }))).toBeCloseTo(gently(10), 6);
    // One ahead of it still on the lanes leaves them: it does not close up behind that one.
    expect(pace(self, waits(), at(INNER, near + 5, 0))).toBeCloseTo(gently(10), 6);
  });
});

describe("two coming in side by side", () => {
  const swing = entriesOf(TROLLEY).find((e) => e.by.has(OUTER))!;
  const bus = () => at(TROLLEY, swing.from - 0.5, 0);

  it("the trolleybus lets the car beside it in first: it would swing out where the car may stop, and block the roundabout", () => {
    const car = at(LEFT, entry.from - 10, 5);
    expect(bodiesMeet(bus(), swing.to - swing.from + GAP, car, 9.5), "the swing over the car's way to its stop").not.toBeNull();
    expect(roomBeforeRound(bus(), [car], GAP)).toBe(0);
    expect(roomBeforeRound(car, [bus()], GAP)).toBe(Infinity);
    // Whatever their ids: only one is in the other's way.
    expect(roomBeforeRound({ ...bus(), id: 0 }, [car], GAP)).toBe(0);
    // Not yet near enough to come in, it waits for none.
    expect(roomBeforeRound(bus(), [at(LEFT, entry.from - 26, 5)], GAP)).toBe(Infinity);
  });

  it("of two each in the other's way the one with the higher id waits", () => {
    const ahead = at(RIGHT, entriesOf(RIGHT)[0]!.from - 0.5, 0);
    const back = at(TROLLEY, swing.from - 8, 0);
    expect(roomBeforeRound({ ...back, id: ahead.id + 1 }, [ahead], GAP)).toBeCloseTo(7.5, 6);
    expect(roomBeforeRound({ ...back, id: ahead.id - 1 }, [ahead], GAP)).toBe(Infinity);
  });

  it("nor does one wait for one coming up behind it", () => {
    const ahead = at(RIGHT, entriesOf(RIGHT)[0]!.from - 0.5, 0);
    const behind = at(TROLLEY, swing.from - 15, 5);
    expect(roomBeforeRound(ahead, [behind], GAP)).toBe(Infinity);
  });
});

it("one already on its way in over the lanes goes before one going round that still stops short of it", () => {
  const unii = TRAFFIC_ROUTES.findIndex((r, i) => r.street === "Aleja Unii Lubelskiej" && r.use === "cars" && entriesOf(i).some((e) => e.by.has(OUTER)));
  const e = entriesOf(unii)[0]!;
  const [a, b] = [at(unii, e.from + 6, 0), at(INNER, entriesOf(unii + 1)[0]!.by.get(INNER)![0], 0)];
  expect([onEntry(unii, a.vehicle.s), onEntry(INNER, b.vehicle.s)]).toEqual([true, false]);
  // The nearer and, in a tie, the lower id: it is neither.
  expect(goesFirst({ ...a, id: 9 }, 5, { ...b, id: 1 }, 2)).toBe(true);
  expect(goesFirst({ ...b, id: 1 }, 2, { ...a, id: 9 }, 5)).toBe(false);
  expect([onEntry(unii, e.from - 0.1), onEntry(unii, e.to + 0.1)]).toEqual([false, false]);
});

/** How fast `self` may drive, `o` the only other one on the road. */
const ctx = { world: new World<Entity>() } as unknown as SimContext;
type Driven = Parameters<typeof lookAhead>[1];
const allowed = (self: V, o: V): number => lookAhead(ctx, self as Driven, new Map([self, o].map((e) => [e.id, e as Driven])), lanePose(TRAFFIC_ROUTES[self.vehicle.route]!, self.vehicle.s)).allowed;

it("where their lines cross, one on its way in goes on before a nearer one that can still stop, not before one too fast to", () => {
  const unii = TRAFFIC_ROUTES.flatMap((r, i) => (r.street === "Aleja Unii Lubelskiej" && r.use === "cars" && entriesOf(i).some((e) => e.by.has(INNER)) ? [i] : [])).at(-1)!;
  const e = entriesOf(unii)[0]!;
  const car = at(unii, e.from + 2.5, 3);
  const beside = (v: number) => allowed(car, at(INNER, e.by.get(INNER)![0] - 8, v));
  expect(beside(0)).toBe(Infinity);
  expect(beside(10.8)).toBe(Infinity);
  expect(beside(12.2)).toBeLessThan(6);
  // The trolleybus and one 4.3 m short of its way: at 9 m/s² that one stops from 7.7 m/s.
  const swing = entriesOf(TROLLEY).find((e) => e.by.has(OUTER))!;
  const bus = at(TROLLEY, swing.from + 0.5, 3);
  const near = (v: number) => allowed(bus, at(OUTER, swing.by.get(OUTER)![0] - 1, v));
  expect(near(7)).toBe(Infinity);
  expect(near(8.5)).toBeLessThan(6);
});

it("as they drive: one going round drives on past one that waits, the one coming in brakes to where it stops", () => {
  const e = entriesOf(RIGHT)[0]!;
  // The one that waits is the nearer and has the lower id: by the rules of two vehicles it would go first.
  const waits = at(RIGHT, e.from - 3, 4);
  expect(allowed(at(OUTER, e.by.get(OUTER)![0] - 5, 6), waits)).toBe(Infinity);
  // 9.5 m to where it stops, at 6 m/s²; the other still farther off than any other rule reads it.
  expect(allowed(at(LEFT, entry.from - 10, 8), at(INNER, entry.by.get(INNER)![0] - 26, 14))).toBeCloseTo(Math.sqrt(2 * 6 * 9.5), 6);
  // One that has waited its time is let in.
  expect(allowed(at(INNER, entry.by.get(INNER)![0] - 10, 5), at(LEFT, entry.from - 0.5, 0, { queued: 4.1 }))).toBeCloseTo(Math.sqrt(2 * 3 * 8.5), 6);
  // So too with one standing past the lanes that leaves it no gap behind it, not with one a metre and a half farther on.
  const past = (on: number) => allowed(at(LEFT, entry.from - 10, 8), at(LEFT, entry.to + GAP + 2 * halfSize("sedan").l + on, 0));
  expect(past(-1)).toBeCloseTo(Math.sqrt(2 * 6 * 9.5), 6);
  expect(past(1)).toBeGreaterThan(11);
});

it("in the city, one coming in stands half a metre short of the lanes and goes after 4 s before one that stands back from its way", () => {
  const sim = Simulation.create({ seed: 7, crowd: "off", traffic: "high" });
  const now = Math.floor((sim.clock.seconds % 86400) / 60);
  sim.enqueue({ type: "wait", minutes: (hm(8) - now + 1440) % 1440 });
  sim.step();
  const by = lanePose(TRAFFIC_ROUTES[LEFT]!, entry.from);
  teleportPlayer(sim, ground(by.x - 12, by.z + 12), 0);
  for (let i = 0; i < 12; i++) sim.step();
  const all = () => [...sim.world].filter((e): e is V => e.vehicle !== undefined);
  const [v, o] = all().filter((e) => !e.vehicle.patrol && e.view?.kind === "vehicle" && e.view.model !== "trolleybus") as [V, V];
  const put = (e: V, route: number, s: number, v: number) => {
    const p = lanePose(TRAFFIC_ROUTES[route]!, s);
    Object.assign(e.vehicle, { route, s, v, aside: 0, guest: true, bend: null, blocked: 0, panic: null });
    [e.position, e.yaw] = [{ ...e.position, x: p.x, z: p.z }, p.yaw];
  };
  put(v, LEFT, entry.from - 10, 5);
  let stood = 0;
  let place = 0;
  for (let i = 0; i < 20 * 60 && v.vehicle.s < entry.to; i++) {
    for (const e of all()) if (e !== v && e !== o) sim.world.remove(e);
    put(o, INNER, entry.by.get(INNER)![0] - 3, 0);
    sim.step();
    if (v.vehicle.v === 0) [stood, place] = [stood + 1 / 60, v.vehicle.s];
  }
  expect(entry.from - place).toBeCloseTo(0.5, 1);
  expect(stood).toBeGreaterThan(3);
  expect(stood).toBeLessThan(4.5);
  expect(v.vehicle.s).toBeGreaterThan(entry.to);
});
