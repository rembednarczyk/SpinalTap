import { type StreetPropItem, VEHICLE_SIZE } from "@seki/core";
import { describe, expect, it } from "vitest";
import type { Pt } from "../src/content/lublin/road-chains";
import type { TrafficRoute } from "../src/content/traffic-lane";
import { vanRoutes } from "../src/content/traffic-net";
import { type Outline, type VanStretch, meets, vanLines } from "../src/content/van-line";
import { VAN_MORE, nearCarLane } from "../src/content/barrier-room";
import { TRAFFIC_ROUTES } from "../src/content/traffic";
import { lanePose } from "../src/world/traffic";
import { VAN_BODY, VAN_ROOM, barrierOutlines, inWay, softOutlines } from "../src/content/van-room";

/*
 * The line of a delivery van between made-up things on a street (G-2224): which side it goes by, how it bends, where a place is
 * too narrow for it. On the city's own streets it is `tools/glitch-scan/test/van-lines.test.ts`.
 */

/** A van of its own numbers, so that the places below do not move with the game's: 2.55 x 6.3 m with its room. */
const VAN = { w: 1.275, l: 3.15 };
const box = (x: number, z: number, hx: number, hz: number): Outline => [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]];
const all = (...o: Outline[]) => (): readonly Outline[] => o;
/** A street 60 m due north down x 0; its right is +x. */
const NORTH: Pt[] = [[0, 0], [0, 60]];
/** Walls across the street at z 30 but for a gap `wide`, its middle `x` right of the axis. */
const gap = (wide: number, x = 0) => all(box(x - wide / 2 - 20, 30, 20, 0.3), box(x + wide / 2 + 20, 30, 20, 0.3));
const spans = (ways: readonly VanStretch[]) => ways.map((w) => [w.from, w.to]);
const xs = (w: VanStretch) => w.points.map((p) => p[0]);

/** The line every half metre: where it is, its way, and how it bends (1/m, over the metre round it). */
const ridden = (pts: readonly Pt[]) => {
  const at: { x: number; z: number; tx: number; tz: number }[] = [];
  let [i, done] = [1, 0];
  for (let s = 0; i < pts.length; s += 0.5) {
    const len = (k: number) => Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]);
    while (i < pts.length && s > done + len(i)) done += len(i++);
    if (i >= pts.length) break;
    const [a, b, l] = [pts[i - 1]!, pts[i]!, len(i)];
    const [tx, tz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    at.push({ x: a[0] + tx * (s - done), z: a[1] + tz * (s - done), tx, tz });
  }
  const bend = at.slice(2, -2).map((_, k) => {
    const [a, b] = [at[k + 1]!, at[k + 3]!];
    return Math.asin(b.tx * a.tz - b.tz * a.tx);
  });
  return { at, bend };
};
/** Does the van overlap an outline anywhere on the line, by its own meeting test at its own heading? */
const touches = (pts: readonly Pt[], o: Outline, van = VAN): boolean =>
  ridden(pts).at.some((p) => {
    const m = meets(o, p.x, p.z, p.tx, p.tz, p.tz, -p.tx, van);
    return m !== null && m[0] < 0 && m[1] > 0;
  });

describe("where a van meets an outline", () => {
  it("is between two offsets aside: its half width past the outline's sides", () => {
    const m = meets(box(1, 0, 0.5, 0.5), 0, 0, 0, 1, 1, 0, VAN)!;
    expect(m[0]).toBeCloseTo(0.5 - 1.275, 9);
    expect(m[1]).toBeCloseTo(1.5 + 1.275, 9);
  });
  it("is nowhere for one past its nose or its tail", () => {
    for (const side of [1, -1]) {
      expect(meets(box(0, side * 3.66, 0.5, 0.5), 0, 0, 0, 1, 1, 0, VAN)).toBeNull();
      expect(meets(box(0, side * 3.64, 0.5, 0.5), 0, 0, 0, 1, 1, 0, VAN)).not.toBeNull();
    }
  });
  it("reads a slanting side as it slants, a square on its corner by the corner", () => {
    const diamond: Outline = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    // Its nose level with the middle: the corner at the side. Its nose's corner just past the foot: by the slanting edge.
    expect(meets(diamond, 0, 0, 0, 1, 1, 0, VAN)![1]).toBeCloseTo(1 + 1.275, 9);
    expect(meets(diamond, 0, -3.65, 0, 1, 1, 0, VAN)![1]).toBeCloseTo(0.5 + 1.275, 9);
  });
  it("counts a slanted van's own corners", () => {
    const [c, s] = [Math.cos(0.3), Math.sin(0.3)];
    expect(meets(box(0, 0, 0.01, 40), 0, 0, s, c, 1, 0, VAN)![1]).toBeCloseTo(0.01 + 1.275 * c + 3.15 * s, 9);
  });
});

describe("a van's line down a street", () => {
  it("is the street's axis where nothing stands on it", () => {
    expect(vanLines(NORTH, all(), VAN)).toEqual([{ from: 0, to: 60, points: NORTH }]);
  });

  it("goes by a bench on the side with less to go, its room clear, and comes back to the axis", () => {
    for (const side of [1, -1]) {
      const bench = box(side * 0.5, 30, 0.9, 0.3);
      const [way, ...more] = vanLines(NORTH, all(bench), VAN);
      expect(more).toEqual([]);
      expect(touches(NORTH, bench)).toBe(true);
      expect(touches(way!.points, bench)).toBe(false);
      // Its near side at -0.4: 1.675 m away, and no more than a hand further.
      const most = Math.max(...xs(way!).map((x) => -side * x));
      expect(most).toBeGreaterThan(1.675);
      expect(most).toBeLessThan(1.8);
      for (const p of [way!.points[0]!, way!.points.at(-1)!]) expect(Math.abs(p[0])).toBeLessThan(0.1);
    }
  });

  it("bends no tighter than 6 m and turns its wheels no faster than lock to lock in 7 m, between things on either side and round a corner", () => {
    const [one, two] = [box(-9, 30, 10, 0.2), box(9, 17, 10, 0.2)];
    const [slalom, ...more] = vanLines(NORTH, all(one, two), VAN);
    expect(more).toEqual([]);
    expect(touches(slalom!.points, one) || touches(slalom!.points, two)).toBe(false);
    const corner = vanLines([[0, 0], [0, 30], [30, 30]], all(), VAN);
    expect(corner).toHaveLength(1);
    // It cuts the corner inside, by the axis again at both ends.
    expect(Math.min(...corner[0]!.points.map(([x, z]) => Math.hypot(x, z - 30)))).toBeGreaterThan(2);
    expect(Math.min(...corner[0]!.points.map(([x, z]) => Math.hypot(x, z - 30)))).toBeLessThan(5);
    expect(corner[0]!.points.at(-1)![1]).toBeCloseTo(30, 0);
    for (const way of [slalom!, corner[0]!]) {
      const { bend } = ridden(way.points);
      expect(Math.max(...bend.map(Math.abs))).toBeLessThan(1 / 6);
      expect(Math.max(...bend.map(Math.abs))).toBeGreaterThan(0.07);
      expect(Math.max(...bend.slice(2).map((b, i) => Math.abs(b - bend[i]!)))).toBeLessThan(0.06);
    }
  });

  it("goes through a gap some 7 cm wider than the van with its room, and stops short of one 5 cm wider, straight on either side of it", () => {
    expect(spans(vanLines(NORTH, gap(2.62), VAN))).toEqual([[0, 60]]);
    const narrow = vanLines(NORTH, gap(2.6), VAN);
    expect(narrow).toHaveLength(2);
    for (const way of [...narrow, ...vanLines(NORTH, gap(2.5), VAN)]) expect(xs(way).every((x) => x === 0)).toBe(true);
    const [before, past] = narrow;
    // Its nose short of the walls' near face, its tail past their far one, and no street given up for nothing.
    expect(before!.to + VAN.l).toBeLessThan(29.7);
    expect(before!.to + VAN.l).toBeGreaterThan(24);
    expect(past!.from - VAN.l).toBeGreaterThan(30.3);
    expect(past!.from - VAN.l).toBeLessThan(32);
    expect(spans(narrow)).toEqual([[0, 22], [34, 60]]);
  });

  it("goes some 4 m off the axis for a gap and no further", () => {
    const [aside, ...more] = vanLines(NORTH, gap(2.8, 4), VAN);
    expect(more).toEqual([]);
    expect(Math.max(...xs(aside!))).toBeCloseTo(4, 1);
    expect(spans(vanLines(NORTH, gap(2.8, 4.3), VAN))).toEqual([[0, 26], [34, 60]]);
  });

  it("starts past what closes the street's mouth", () => {
    expect(spans(vanLines(NORTH, all(box(0, 3, 20, 0.2)), VAN))).toEqual([[7, 60]]);
  });

  it("is the same every time, its points close to a thousandth", () => {
    const near = all(box(0.5, 30, 0.9, 0.3), box(-1.5, 45, 0.4, 0.4));
    const [a, b] = [vanLines(NORTH, near, VAN), vanLines(NORTH, near, VAN)];
    expect(a).toEqual(b);
    // As few points as the bends need: the straight past the last thing by itself is one.
    expect(a[0]!.points.length).toBeLessThan(200);
    expect(a[0]!.points.length).toBeGreaterThan(80);
  });
});

describe("what a van keeps off", () => {
  it("is the bigger van's body with a quarter of a metre round it", () => {
    expect(VAN_ROOM).toBe(0.25);
    expect(VAN_BODY.w).toBeCloseTo(Math.max(VEHICLE_SIZE.van.width, VEHICLE_SIZE.delivery.width) / 2 + 0.25, 9);
    expect(VAN_BODY.l).toBeCloseTo(Math.max(VEHICLE_SIZE.van.length, VEHICLE_SIZE.delivery.length) / 2 + 0.25, 9);
  });

  it("is what stands between its wheels and its roof", () => {
    const roof = Math.max(VEHICLE_SIZE.van.height, VEHICLE_SIZE.delivery.height);
    expect(inWay({ bottom: 5, top: 5.14 }, 5)).toBe(false);
    expect(inWay({ bottom: 5, top: 5.16 }, 5)).toBe(true);
    expect(inWay({ bottom: 5 + roof + 0.09, top: 12 }, 5)).toBe(true);
    expect(inWay({ bottom: 5 + roof + 0.11, top: 12 }, 5)).toBe(false);
  });

  const item = (prop: StreetPropItem["prop"], yaw = 0, variant = 0) => ({ prop, x: 10, y: 0, z: 20, yaw, variant }) as StreetPropItem;
  const sizes = (o: Outline) => [0, 1].map((k) => Math.max(...o.map((p) => p[k]!)) - Math.min(...o.map((p) => p[k]!)));
  it("is a café's garden and those who sit, neither a solid, and no other piece here", () => {
    const [deck] = softOutlines(item("cafe-garden"));
    expect(sizes(deck!)[0]).toBeCloseTo(4.2, 9);
    expect(sizes(deck!)[1]).toBeCloseTo(3, 9);
    const turned = softOutlines(item("cafe-garden", Math.PI / 2))[0]!;
    expect(sizes(turned)[0]).toBeCloseTo(3, 9);
    // Turned as the map turns a piece: its +x to -z.
    const [x, z] = [turned[1]![0] - 10, turned[1]![1] - 20];
    expect([x, z].map((v) => Math.round(v * 1000) / 1000)).toEqual([-1.5, -2.1]);
    const sitters = softOutlines(item("figure"));
    expect(sitters.length).toBeGreaterThan(0);
    for (const o of sitters) expect(o.every((p) => Math.hypot(p[0] - 10, p[1] - 20) < 3)).toBe(true);
    expect(softOutlines(item("bench"))).toEqual([]);
  });

  type Barriers = Parameters<typeof barrierOutlines>[0];
  const fence = (x: number, kind = "fence") => barrierOutlines([{ kind, line: [x, 10, x, 14] }] as unknown as Barriers, NORTH);
  it("is a fence beside the street, a metre of it at a time, as thick as it is; none that lies across it, stands open or far off", () => {
    expect(fence(1.44)).toEqual([]);
    expect(fence(1.46)).toHaveLength(4);
    expect(fence(7.9)).toHaveLength(4);
    expect(fence(8.1)).toEqual([]);
    expect(fence(3, "gate")).toEqual([]);
    const [first] = fence(3);
    expect(sizes(first!)[0]).toBeCloseTo(0.12, 9);
    expect(sizes(first!)[1]).toBeCloseTo(1, 9);
    expect(Math.min(...first!.map((p) => p[1]))).toBeCloseTo(10, 9);
    // Across the street it opens for the van, and stands on beside it.
    const across = barrierOutlines([{ kind: "fence", line: [-4, 30, 4, 30] }] as unknown as Barriers, NORTH);
    expect(across.map((o) => Math.round((o[0]![0] + o[2]![0]) * 5) / 10)).toEqual([-3.5, -2.5, -1.5, 1.5, 2.5, 3.5]);
  });
});

describe("the fences by a lane (G-2224)", () => {
  /** How far right of a lane's line, half way down it, it is near by `r` and the vans' more (m, by the centimetre). */
  const near = (name: string, use: TrafficRoute["use"], r: number): number => {
    const lane = TRAFFIC_ROUTES.find((x) => x.id.startsWith(name) && x.use === use)!;
    const p = lanePose(lane, lane.length / 2);
    let cm = 0;
    while (nearCarLane(p.x + (p.tz * cm) / 100, p.z - (p.tx * cm) / 100, r, VAN_MORE)) cm++;
    return cm / 100;
  };
  it("give way to the vans' line by the van and the room it keeps, to a car's by less", () => {
    // 1.2 m to a car's line (`CAR_ROOM`), a hair over the van's room to the vans' (the cut is tested every quarter metre).
    expect(1.2 + VAN_MORE).toBeGreaterThan(VAN_BODY.w + 0.03);
    expect(1.2 + VAN_MORE).toBeLessThan(VAN_BODY.w + 0.07);
    expect(Math.abs(near("Zielona#", "deliveries", 1.2) - 1.2 - VAN_MORE)).toBeLessThan(0.011);
    expect(Math.abs(near("Peowiaków#", "cars", 1.2) - 1.2)).toBeLessThan(0.011);
  });
});

describe("the vans' routes of a street with a place too narrow (G-2224)", () => {
  const street = (len: number) => ({ id: "Wąska#1:d", street: "Wąska", use: "deliveries", points: [[0, 0], [0, len]], speed: 3.5, vehicles: 1 }) as unknown as TrafficRoute;
  const wall = (z: number) => all(box(0, z, 20, 0.3));
  const routes = (len: number, near: ReturnType<typeof all>) => vanRoutes(street(len), vanLines(street(len).points, near, VAN_BODY));
  it("are one each side of it, as long as a route is; one alone keeps the street's name", () => {
    const both = routes(120, wall(60));
    expect(both.map((r) => r.id)).toEqual(["Wąska#1:d/0", "Wąska#1:d/1"]);
    expect(both.map((r) => [r.street, r.use, r.speed, r.vehicles])).toEqual([["Wąska", "deliveries", 3.5, 1], ["Wąska", "deliveries", 3.5, 1]]);
    expect(both[0]!.length).toBeCloseTo(56, 1);
    // 44 m past it are none, 46 m are one.
    expect(routes(108, wall(60)).map((r) => r.id)).toEqual(["Wąska#1:d"]);
    expect(routes(110, wall(60)).map((r) => r.id)).toEqual(["Wąska#1:d/0", "Wąska#1:d/1"]);
    expect(routes(60, wall(30))).toEqual([]);
    // Exactly as long as a route is: one.
    const line = (to: number) => vanRoutes(street(100), [{ from: 0, to, points: [[0, 0], [0, to]] }]);
    expect(line(45)).toHaveLength(1);
    expect(line(44.9)).toEqual([]);
  });
});
