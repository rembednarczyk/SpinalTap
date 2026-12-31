import { beforeAll, describe, expect, it } from "vitest";
import { VEHICLE_SIZE } from "../../../packages/core/src";
import { WORLD_CHUNKS } from "../../../packages/sim/src/content/world-map";
import { WORLD_STREET_PROPS } from "../../../packages/sim/src/content/street-props";
import { surfaceY } from "../../../packages/sim/src/content/lublin/terrain";
import { TRAFFIC_ROUTES, type TrafficRoute, pointAt } from "../../../packages/sim/src/content/traffic";
import { topAt } from "../../../packages/sim/src/world/collision";
import { makePrism } from "../../../packages/sim/src/world/prism";
import { type Solid, citySolids, solidGrid } from "./lane-clear";

/*
 * The delivery vans' lines on the pedestrian streets (G-2224): the van driven down each of them as the simulation puts it
 * (its middle on the line, its nose along it) touches nothing that stands there, and turns as a van does. It asks none of the
 * rules that lay the line (`van-line.ts`, `van-room.ts`): it would not see what they miss.
 */

/** The bigger of the two vans, and the room it keeps (m). */
const VAN = VEHICLE_SIZE.delivery;
const ROOM = 0.25;
/** The chunks this near a van's line are read (m): past the reach of its body, whose solids are asked 4 m round it. */
const BY = 30;
/** The van is read this often along its line (m). */
const EVERY = 0.2;

type P2 = { readonly x: number; readonly z: number };

/** The van's corners with `room` round it, its middle at arc length `s` of the line. */
const vanAt = (r: Pick<TrafficRoute, "points">, s: number, room: number): P2[] => {
  const p = pointAt(r.points, s);
  const [w, l] = [VAN.width / 2 + room, VAN.length / 2 + room];
  return ([[w, l], [w, -l], [-w, -l], [-w, l]] as const).map(([a, b]) => ({ x: p.x + p.tz * a + p.tx * b, z: p.z - p.tx * a + p.tz * b }));
};

const way = (a: readonly [number, number], b: readonly [number, number]): readonly [number, number] => [b[0] - a[0], b[1] - a[1]];
const at = (r: Pick<TrafficRoute, "points">, s: number): readonly [number, number] => {
  const p = pointAt(r.points, s);
  return [p.tx, p.tz];
};
/** The angle from one way to another, to the right (rad). */
const turn = (a: readonly [number, number], b: readonly [number, number]): number => Math.atan2(a[1] * b[0] - a[0] * b[1], a[0] * b[0] + a[1] * b[1]);

/** Do two convex outlines overlap: does no side of either have all of the other past it? */
const overlap = (a: readonly P2[], b: readonly P2[]): boolean =>
  [a, b].every((o) =>
    o.every((p, i) => {
      const q = o[(i + 1) % o.length]!;
      const [nx, nz] = [q.z - p.z, p.x - q.x];
      const span = (of: readonly P2[]) => of.map((c) => c.x * nx + c.z * nz);
      const [sa, sb] = [span(a), span(b)];
      return Math.max(...sa) > Math.min(...sb) && Math.max(...sb) > Math.min(...sa);
    }),
  );

/** The solids the van comes within `room` of, each once, at the first place it does. */
const touched = (r: Pick<TrafficRoute, "id" | "points" | "length">, near: ReturnType<typeof solidGrid>, room: number, floor: (x: number, z: number) => number = surfaceY): string[] => {
  const out = new Map<string, string>();
  for (let s = 0; s <= r.length; s += EVERY) {
    const van = vanAt(r, s, room);
    const p = pointAt(r.points, s);
    const y = floor(p.x, p.z);
    for (const solid of near(p.x, p.z, 4)) {
      const { min, max } = solid.prism.box;
      const top = Math.max(topAt(solid.prism.box, solid.slope, p.x, p.z), solid.slope ? min.y : max.y);
      if (top <= y + 0.2 || min.y >= y + VAN.height || !overlap(van, solid.prism.points)) continue;
      const id = `${solid.what} at ${solid.at.x}, ${solid.at.z}`;
      if (!out.has(id)) out.set(id, `${r.id} S ${s.toFixed(1)}: ${id}`);
    }
  }
  return [...out.values()];
};

/** The cafés' gardens, their decks 4.2 x 3 m: no solid of the simulation, but no way for a van. */
const gardens = (): Solid[] =>
  Object.values(WORLD_STREET_PROPS).flat().filter((p) => p.prop === "cafe-garden").map((p) => {
    const [c, s] = [Math.cos(p.yaw), Math.sin(p.yaw)];
    const deck = ([[-2.1, -1.5], [2.1, -1.5], [2.1, 1.5], [-2.1, 1.5]] as const).map(([x, z]) => ({ x: p.x + x * c + z * s, z: p.z - x * s + z * c }));
    return { what: "garden", at: { x: p.x, z: p.z }, prism: makePrism(deck, p.y, p.y + 2.5) };
  });

const LINE = { id: "line", points: [[0, 0], [30, 0]] as [number, number][], length: 30 };
const post = (z: number, bottom = 0, top = 1): Solid => ({ what: "post", at: { x: 15, z }, prism: makePrism([{ x: 14.8, z }, { x: 15.2, z }, { x: 15.2, z: z + 0.4 }, { x: 14.8, z: z + 0.4 }], bottom, top) });

describe("the van's body on a line", () => {
  const met = (z: number, bottom = 0, top = 1): number => touched(LINE, solidGrid([post(z, bottom, top)]), ROOM, () => 0).length;
  it("comes within its room of a post beside it, and not of one a hand further off, too low or above it", () => {
    expect(VAN.width / 2 + ROOM).toBeCloseTo(1.275, 6);
    expect(met(1.27)).toBe(1);
    expect(met(1.28)).toBe(0);
    expect(met(0, 0, 0.19)).toBe(0);
    expect(met(0, 0, 0.21)).toBe(1);
    expect(met(0, 2.4, 3)).toBe(1);
    expect(met(0, 2.5, 3)).toBe(0);
  });
});

describe("the delivery vans' lines (G-2224)", () => {
  const vans = TRAFFIC_ROUTES.filter((r) => r.use === "deliveries");
  let near: ReturnType<typeof solidGrid>;
  beforeAll(() => {
    // The chunks by the vans' streets: the whole city's solids take seconds, and a chunk's bounds enclose its own.
    const by = ({ minX, maxX, minZ, maxZ }: (typeof WORLD_CHUNKS)[number]["bounds"]) =>
      vans.some((r) => r.points.some(([x, z]) => x > minX - BY && x < maxX + BY && z > minZ - BY && z < maxZ + BY));
    near = solidGrid([...citySolids(WORLD_CHUNKS.filter((c) => by(c.bounds))), ...gardens()]);
  });

  it("a van drives every one of them to its end a quarter of a metre clear of everything standing there", () => {
    expect(vans.length).toBe(20);
    expect(vans.flatMap((r) => touched(r, near, ROOM))).toEqual([]);
  });

  it("turns as a van does: no tighter than 6 m, its nose no more than 4 degrees at once, its wheels no faster than lock to lock in 2 s", () => {
    for (const r of vans) {
      for (let i = 1; i + 1 < r.points.length; i++) expect(Math.abs(turn(way(r.points[i - 1]!, r.points[i]!), way(r.points[i]!, r.points[i + 1]!))) * (180 / Math.PI), `${r.id} at ${r.points[i]}`).toBeLessThan(4);
      // How it bends (1/m), over each metre and a half: past a point's own turn.
      const bends = Array.from({ length: Math.floor((r.length - 1.5) / 0.5) }, (_, i) => turn(at(r, i * 0.5), at(r, i * 0.5 + 1.5)) / 1.5);
      expect(Math.max(...bends.map(Math.abs)), r.id).toBeLessThan(1 / 6);
      expect(Math.max(...bends.slice(2).map((b, i) => Math.abs(b - bends[i]!))), r.id).toBeLessThan(0.06);
    }
  });

  it("stays on its street: no wheel over a step the axis has not", () => {
    for (const r of vans) for (let s = 0.5; s <= r.length; s += 0.5) {
      const [p, q] = [pointAt(r.points, s - 0.5), pointAt(r.points, s)];
      expect(Math.abs(surfaceY(q.x, q.z) - surfaceY(p.x, p.z)), `${r.id} S ${s}`).toBeLessThan(0.15);
    }
  });
});
