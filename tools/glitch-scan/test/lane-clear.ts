import { type Slope, VEHICLE_SIZE } from "../../../packages/core/src";
import { WORLD_CHUNKS } from "../../../packages/sim/src/content/world-map";
import { WORLD_STREET_PROPS } from "../../../packages/sim/src/content/street-props";
import { WORLD_BARRIERS } from "../../../packages/sim/src/content/world-barriers";
import { surfaceY } from "../../../packages/sim/src/content/lublin/terrain";
import { p1DriveFloor } from "../../../packages/sim/src/content/alchemia/parking";
import { LANE_GRAPH, TRAFFIC_ROUTES, type TrafficRoute, pointAt } from "../../../packages/sim/src/content/traffic";
import { topAt } from "../../../packages/sim/src/world/collision";
import { type Prism, closestOnPrism, makePrism, prismsAt } from "../../../packages/sim/src/world/prism";

/**
 * The axis of a lane cars drive, or of a link between two lanes the patrol cars turn off by, nearer than half a patrol
 * car's width to a solid of the map (a trunk, a post, a piece of furniture, a wall, a fence, a parked car): a car keeping its line
 * hits it (G-2163, G-2168). The axis is read every metre against the simulation's own solids at the height of a car's body.
 * It asks none of the rules that lay the lanes (`lane-room.ts`): it would not see what they miss.
 */

/** Half the widest car that keeps to the axis, the patrol car's (m). */
export const HALF_CAR = VEHICLE_SIZE["tessen-hover"].width / 2;
/** The axis is read this often (m). */
export const STEP = 1;
/** A solid whose top is lower than this over the road goes under the car, one whose bottom is higher lets it under (m). */
export const BODY = { low: 0.25, high: 1.5 } as const;

type Prop = (typeof WORLD_CHUNKS)[number]["props"][number];
export interface Solid {
  readonly what: string;
  readonly at: { readonly x: number; readonly z: number };
  readonly prism: Prism;
  /** A ramp's step: its top slopes. */
  readonly slope?: Slope;
}

const prismsOf = (p: Prop): Prism[] => {
  if (p.prisms) return prismsAt(p.prisms, p.center);
  if (p.view.kind !== "block") return [];
  const { x, y, z } = p.view.size;
  const o = p.center;
  return [makePrism([{ x: o.x - x / 2, z: o.z - z / 2 }, { x: o.x + x / 2, z: o.z - z / 2 }, { x: o.x + x / 2, z: o.z + z / 2 }, { x: o.x - x / 2, z: o.z + z / 2 }], o.y - y / 2, o.y + y / 2)];
};

/** The map's solids by squares of `CELL` m of their boxes. */
const CELL = 8;
const key = (i: number, k: number): number => i * 65536 + k;
export const solidGrid = (solids: Iterable<Solid>): ((x: number, z: number, reach: number) => ReadonlySet<Solid>) => {
  const cells = new Map<number, Solid[]>();
  for (const s of solids) {
    const { min, max } = s.prism.box;
    for (let i = Math.floor(min.x / CELL); i <= Math.floor(max.x / CELL); i++)
      for (let k = Math.floor(min.z / CELL); k <= Math.floor(max.z / CELL); k++) {
        const list = cells.get(key(i, k));
        if (list) list.push(s);
        else cells.set(key(i, k), [s]);
      }
  }
  return (x, z, reach) => {
    const out = new Set<Solid>();
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++)
      for (let k = Math.floor((z - reach) / CELL); k <= Math.floor((z + reach) / CELL); k++) for (const s of cells.get(key(i, k)) ?? []) out.add(s);
    return out;
  };
};

/** Every solid of the city's chunks (of `chunks` alone, when given), named: a piece of furniture by its kind, a wall, fence or hedge as a barrier, a parked car by its model, else by its view. */
export const citySolids = (chunks: readonly (typeof WORLD_CHUNKS)[number][] = WORLD_CHUNKS): Solid[] => {
  // A sticker stands where its post does and has no solid of its own.
  const pieces = chunks.flatMap((c) => [...(WORLD_STREET_PROPS[c.id] ?? []), ...(WORLD_BARRIERS[c.id] ?? [])]);
  const named = new Map(pieces.filter((i) => i.prop !== "sticker").map((i) => [`${i.x},${i.y},${i.z}`, i.prop] as const));
  return chunks.flatMap((c) =>
    [...c.props, ...(c.street ?? []), ...(c.rooms ?? [])].flatMap((p) => {
      if (!p.solid) return [];
      const what = p.view.kind === "vehicle" ? `parked ${p.view.model}` : (named.get(`${p.center.x},${p.center.y},${p.center.z}`) ?? p.view.kind);
      return prismsOf(p).map((prism): Solid => ({ what, at: { x: p.center.x, z: p.center.z }, prism, ...(p.view.kind === "block" && p.view.slope ? { slope: p.view.slope } : {}) }));
    }),
  );
};

/** A lane's axis or a link's, named, and how high its road is at an arc length. */
export interface Axis {
  readonly id: string;
  readonly points: TrafficRoute["points"];
  readonly length: number;
  readonly floor: (x: number, z: number, s: number) => number;
}

const lengthOf = (pts: TrafficRoute["points"]): number => pts.reduce((l, p, k) => (k === 0 ? 0 : l + Math.hypot(p[0] - pts[k - 1]![0], p[1] - pts[k - 1]![1])), 0);

/** Every lane of the city (trolleybuses' and vans' too) and every link of the patrol cars' graph. */
export const cityAxes = (): Axis[] => [
  ...TRAFFIC_ROUTES.map((r, i): Axis => {
    const own = (s: number): boolean => r.ownWay?.some(([a, b]) => s >= a && s <= b) ?? false;
    return { id: `route ${i} ${r.id}`, points: r.points, length: r.length, floor: (x, z, s) => (own(s) ? (p1DriveFloor(x, z) ?? surfaceY(x, z)) : surfaceY(x, z)) };
  }),
  ...LANE_GRAPH.routes.flatMap((r) =>
    LANE_GRAPH.along(r).flatMap((n) =>
      LANE_GRAPH.out(n).flatMap((e): Axis[] => {
        if (!e.arc) return [];
        const [a, b] = [LANE_GRAPH.node(n), LANE_GRAPH.node(e.to)];
        return [{ id: `link ${a.route}@${a.s.toFixed(0)} to ${b.route}@${b.s.toFixed(0)}`, points: e.arc, length: lengthOf(e.arc), floor: surfaceY }];
      }),
    ),
  ),
];

/** A solid near an axis: where along it (its nearest metre) and how near. */
export interface Close {
  readonly axis: string;
  readonly s: number;
  readonly x: number;
  readonly z: number;
  readonly d: number;
  readonly solid: Solid;
}

/** The solids nearer than `under` to the axes, each once an axis, at the axis's nearest metre to it. */
export const closeTo = (axes: readonly Axis[], near: ReturnType<typeof solidGrid>, under: number): Close[] => {
  const q = { x: 0, z: 0 };
  return axes.flatMap((axis) => {
    const best = new Map<string, Close>();
    const n = Math.ceil(axis.length / STEP);
    for (let k = 0; k <= n; k++) {
      const s = Math.min(k * STEP, axis.length);
      const { x, z } = pointAt(axis.points, s);
      let y: number | undefined;
      for (const solid of near(x, z, under)) {
        closestOnPrism(solid.prism, x, z, q);
        const d = Math.hypot(q.x - x, q.z - z);
        if (d >= under) continue;
        y ??= axis.floor(x, z, s);
        const { min } = solid.prism.box;
        if (topAt(solid.prism.box, solid.slope, q.x, q.z) <= y + BODY.low || min.y >= y + BODY.high) continue;
        const id = `${solid.what}@${solid.at.x},${solid.at.z}`;
        const was = best.get(id);
        if (!was || d < was.d) best.set(id, { axis: axis.id, s, x, z, d, solid });
      }
    }
    return [...best.values()];
  });
};
