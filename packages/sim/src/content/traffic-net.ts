import { type VehicleModel, offsetPolylineRight, polylineTangent } from "@seki/core";
import { type Pt, ROAD_CHAINS, type RoadChain, polylineLength } from "./lublin/roads";
import { KERB_ROOM, laneOffset } from "./lublin/road-chains";
import { MAP_CHUNKS } from "./lublin/sites";
import { GAME_PROPS, GAME_STREET, type StreetSource, propsNear } from "./street-props";
import { METRO_FOOTPRINTS } from "./metro";
import { groundY } from "./lublin/terrain";
import { type RouteUse, type TrafficRoute, pointAt, projectOn, slice, uTurn } from "./traffic-lane";
import { deepInMap, joinAtJunctions } from "./traffic-junctions";
import { alchemiaRampRoutes } from "./traffic-ramp";
import { deptakMouthRoutes, ontoRings } from "./traffic-deptak";
import { laneDrops } from "./traffic-drops";
import { ontoLanes } from "./traffic-merges";
import { ownSideSpans } from "./traffic-sides";
import { type Street, reachAt, roadHalfWidth, turnedRound } from "./traffic-reach";
import { parkingShift } from "./traffic-parking";
import { offsetClear } from "./lane-room";
import { trolleyLineEnds } from "./traffic-trolley-ends";
import { type VanTable, heldVanRow } from "./lublin/van-slot";
import type { VanStretch } from "./van-line";
import { vanRowOf } from "./van-room";
import { lazy } from "./lazy";

export { type RouteUse, type TrafficDensity, type TrafficRoute, type TrafficRow, TRAFFIC_RANGE, TURN_SPEED, pointAt, projectOn } from "./traffic-lane";
export { type Street, roadHalfWidth, turnedRound } from "./traffic-reach";

/**
 * The street's traffic (ADR-0050): the lanes cars drive along on the map's roads, the
 * trolleybuses on the lines of the plan, the rare delivery van on the pedestrian streets and
 * how busy the roads are by the hour. Pure data of the map, built once, on first use (ADR-0115
 * B3b3b2b): the net reads the walls, the terrain and the furniture of every chunk, so a module
 * taking it from here (the crowd's) loads over the tiles not yet in memory. `traffic.ts` holds it
 * made, for the simulation's systems, which read it in their hot loops as a plain array.
 */

/** Cars on each road kind: speed (m/s) and the gap between them at full traffic (m). */
const ROAD_KINDS: Readonly<Record<string, { speed: number; spacing: number }>> = {
  primary: { speed: 13.5, spacing: 42 },
  primary_link: { speed: 10, spacing: 60 },
  secondary: { speed: 12, spacing: 55 },
  secondary_link: { speed: 10, spacing: 70 },
  tertiary: { speed: 10, spacing: 75 },
  tertiary_link: { speed: 9, spacing: 90 },
  residential: { speed: 8, spacing: 120 },
  unclassified: { speed: 8, spacing: 120 },
};

/** The trolleybus network of the plan (`docs/world/lublin-street-plan.md` §6): the streets the lines run along. */
const TROLLEY_STREETS: ReadonlySet<string> = new Set([
  "Lubartowska",
  "Królewska",
  "Prymasa Stefana Wyszyńskiego",
  "Aleja Tysiąclecia",
  "Lwowska",
  "Aleja Unii Lubelskiej",
  "Mełgiewska",
  "Aleja Władysława Andersa",
  "Krakowskie Przedmieście",
]);
/**
 * The roundabouts the lines go round from one of the network's streets to the next (plan §6): without Rondo Cybulskiego
 * Mełgiewska's lanes ended at its mouths inside the map, and their trolleybuses stood there in the cars' lane while she
 * watched (G-1614). Short, so not under `MIN_TROLLEY`: their lanes only carry the lines on (`lineAlong`). Each from the
 * street whose line comes in to the one it goes out along, by OSM's wires (`trolley_wire=yes`): at Rondo Dmowskiego from
 * Aleja Unii Lubelskiej (w230519119) round the eastern side (w330086795) into Lwowska (w60610291), the map's edge 47 m on
 * (G-1638). Its western side's wires (w184191188) come from Lwowska southbound, which has no line in the game.
 */
const TROLLEY_RINGS: ReadonlyMap<string, { readonly from: string; readonly to: string }> = new Map([
  ["Rondo Porucznika Henryka Cybulskiego", { from: "Mełgiewska", to: "Mełgiewska" }],
  ["Rondo Romana Dmowskiego", { from: "Aleja Unii Lubelskiej", to: "Lwowska" }],
]);
const TROLLEY_SPEED = 8.5;
const TROLLEY_SPACING = 420;
/** A line of the network kept clear of the streets where the network breaks off (G-1631); it goes on round `TROLLEY_RINGS`. */
const trolleyLine = (pts: Pt[], c: RoadChain, all: readonly RoadChain[]): Pt[] => trolleyLineEnds(pts, c, all, (name) => TROLLEY_STREETS.has(name) || TROLLEY_RINGS.has(name));
const DELIVERY_SPEED = 3.5;
/** The kerb's parking strip and the lane beside it: with the chains (`road-chains.ts`), whose references the generator writes with the kerb lines (ADR-0115 B3c6c). */
export { KERB_ROOM, laneOffset };

/** Trolleybus lines shorter than this have none (a stub of a street at the map's edge). */
const MIN_TROLLEY = 150;

/** Streets shorter than this carry nobody. */
export const MIN_ROUTE = 45;
/** A one-way street keeps one lane if a tenth of it is too narrow for two. */
const NARROW_Q = 0.1;

/** The polyline moved `off` metres to its right (+x east, +z north: heading north, right is east), to the centimetre. */
export const offsetLine = (pts: readonly Pt[], off: number): Pt[] =>
  offsetPolylineRight(pts, off).map(([x, z]) => [Math.round(x * 100) / 100, Math.round(z * 100) / 100] as const);

/** The local width of a street is sampled this often along it (m), and its narrowest taken over this many samples. */
const WIDTH_STEP = 5;
const WIDTH_WINDOW = 5;
/** Less asphalt than this beside the axis is a chunk's seam or an island, not a lane's room (m). */
const MIN_REACH = 1;
/**
 * A lane's car keeps this far inside the kerb: half the widest car, a hand's breadth, and the 0.1 m
 * the asphalt drawn lies inside the import's width by Zesłańców Sybiru and Plac Wolności (a chunk
 * simplifies its outline by up to 0.3 m; ADR-0080). No more than measured: each tenth brings the
 * two lanes of a narrow street closer, where their bodies meet in a bend (G-744) (m).
 */
const LANE_REACH = 1.1;
/** Within this of a street's end cars turn at a walk and hold the line: brought in further there, the turn round at a dead end would only get tighter (Cicha, G-2163) (m). */
const LANE_END = 10;
/** How fast a lane edges towards the axis where the carriageway narrows (m aside per m along). */
const LANE_EDGE = 0.1;

/**
 * The right-hand lane of a two-way street walked along `st`: the whole street's lane, `whole` m
 * from its axis, brought in towards the axis where the carriageway right there is too narrow for
 * its car. A street of wide and narrow stretches (Staszica) kept the lane of its median and ran
 * over the narrow stretch's kerb (G-090). The width is the narrowest of a few samples, so a side
 * street's mouth does not move the lane out, and the lane comes in gently, ahead of the narrowing.
 * It comes in so past a solid at the kerb too: a trunk, a post or a wall nearer than a car's side (`lane-room.ts`, G-2163).
 */
const laneLine = (st: Street, whole: number): Pt[] => {
  const pts = st.points;
  const len = polylineLength(pts);
  const at: number[] = [];
  for (let s = WIDTH_STEP / 2; s < len; s += WIDTH_STEP) at.push(s);
  const widths = at.map((s) => reachAt(st, s, 1));
  const axisAt = (s: number) => pointAt(pts, s);
  const off = widths.map((_, i) => {
    const near = widths.slice(Math.max(0, i - (WIDTH_WINDOW >> 1)), i + (WIDTH_WINDOW >> 1) + 1).filter((w) => w >= MIN_REACH);
    const half = Math.min(...near);
    const own = near.length === 0 ? whole : Math.min(whole, Math.max(laneOffset(half), half - LANE_REACH));
    // As far as the samples either side: the line runs straight between their offsets.
    const slow = Math.min(at[i]!, len - at[i]!) < LANE_END;
    return offsetClear(axisAt, Math.max(0, at[i]! - WIDTH_STEP), Math.min(len, at[i]! + WIDTH_STEP), own, slow);
  });
  for (let i = 1; i < off.length; i++) off[i] = Math.min(off[i]!, off[i - 1]! + LANE_EDGE * WIDTH_STEP);
  for (let i = off.length - 2; i >= 0; i--) off[i] = Math.min(off[i]!, off[i + 1]! + LANE_EDGE * WIDTH_STEP);
  if (off.every((o) => o === whole)) return offsetLine(pts, whole);
  return offsetAlong(pts, at, off);
};

/**
 * The polyline moved to its right by `off[j]` at arc length `at[j]`, linearly between and level
 * past the ends: its own points keep their way across a corner (as `offsetLine`), and a point is
 * put in where the offset bends along a straight piece.
 */
const offsetAlong = (pts: readonly Pt[], at: readonly number[], off: readonly number[]): Pt[] => {
  const offAt = (s: number): number => {
    if (s <= at[0]!) return off[0]!;
    const j = at.findIndex((a) => a >= s);
    if (j < 0) return off[off.length - 1]!;
    return off[j - 1]! + ((off[j]! - off[j - 1]!) * (s - at[j - 1]!)) / (at[j]! - at[j - 1]!);
  };
  const round = (v: number) => Math.round(v * 100) / 100;
  const out: Pt[] = [];
  let acc = 0;
  pts.forEach((p, i) => {
    if (i > 0) {
      const a = pts[i - 1]!;
      const seg = Math.hypot(p[0] - a[0], p[1] - a[1]);
      const [tx, tz] = seg > 1e-9 ? [(p[0] - a[0]) / seg, (p[1] - a[1]) / seg] : [0, 0];
      at.forEach((s, j) => {
        const bends = off[j] !== (off[j - 1] ?? off[j]) || off[j] !== (off[j + 1] ?? off[j]);
        if (!bends || s <= acc + 0.5 || s >= acc + seg - 0.5) return;
        const x = a[0] + tx * (s - acc);
        const z = a[1] + tz * (s - acc);
        out.push([round(x + tz * off[j]!), round(z - tx * off[j]!)]);
      });
      acc += seg;
    }
    const [tx, tz] = polylineTangent(pts, i);
    const o = offAt(acc);
    out.push([round(p[0] + tz * o), round(p[1] - tx * o)]);
  });
  return out;
};

/**
 * Is a major road one carriageway of a dual one: another major road close by and running the
 * other way along most of it? Then it is driven one way, the way OSM draws it.
 */
const isCarriageway = (c: RoadChain, all: readonly RoadChain[]): boolean => {
  if (c.name.startsWith("Rondo")) return true;
  if (!c.kind.startsWith("primary") && !c.kind.startsWith("secondary")) return false;
  const len = polylineLength(c.points);
  let twin = 0;
  let samples = 0;
  for (let s = 5; s < len; s += 15) {
    samples++;
    const p = pointAt(c.points, s);
    for (const o of all) {
      if (o === c || (!o.kind.startsWith("primary") && !o.kind.startsWith("secondary"))) continue;
      const q = projectOn(o.points, p.x, p.z);
      if (q.d < 4 || q.d > 32) continue;
      const t = pointAt(o.points, q.s);
      if (t.tx * p.tx + t.tz * p.tz < -0.7) {
        twin++;
        break;
      }
    }
  }
  return samples > 0 && twin / samples > 0.5;
};

/** How far right of a lane its stops stand at most (m). */
const STOP_REACH = 10;

/** The bus and trolleybus stops of the furniture along a lane: within `STOP_REACH` to its right. */
export const stopsAlong = (pts: readonly Pt[], street: StreetSource = GAME_STREET): number[] => {
  const out: number[] = [];
  // The chunks within 10 m of the lane's box, in the table's order: a stop nearer than that stands in one of them.
  const box = { minX: Math.min(...pts.map((p) => p[0])), maxX: Math.max(...pts.map((p) => p[0])), minZ: Math.min(...pts.map((p) => p[1])), maxZ: Math.max(...pts.map((p) => p[1])) };
  for (const i of propsNear(street, box, STOP_REACH)) {
    if (i.prop !== "bus-stop" && i.prop !== "bus-shelter") continue;
    const q = projectOn(pts, i.x, i.z);
    if (q.d > STOP_REACH || q.side < 0) continue;
    if (out.some((s) => Math.abs(s - q.s) < 30)) continue;
    out.push(Math.round(q.s * 10) / 10);
  }
  return out.sort((a, b) => a - b);
};

const routeOf = (id: string, street: string, use: RouteUse, points: Pt[], speed: number, vehicles: number): TrafficRoute => ({
  id,
  street,
  use,
  points,
  length: polylineLength(points),
  speed,
  vehicles,
  stops: use === "trolley" ? stopsAlong(points) : [],
});

/**
 * The ids of the chains a route's lanes are made of, in its id's order (`Name#<chain id>:` of each lane; ADR-0115
 * B3c5a): a lane's id is its street's name and its chain's id (`RoadChain.id`), never the chain's index in the city.
 */
export const chainIdsOf = (routeId: string): string[] => [...routeId.matchAll(/#([^#:]+):/g)].map((m) => m[1]!);

/**
 * The stretch of a one-way carriageway a trolleybus line runs along, or null for none. A roundabout carries the lines
 * from the point where the street they come in by ends on it to the one where the street they go out by starts (Rondo
 * Cybulskiego: Mełgiewska in at its western point, out east at its southern); that street carries them on however short it
 * is (Lwowska, 47 m to the map's edge, G-1638). Any other carries them all along but for a
 * stub at the map's edge shorter than `MIN_TROLLEY` past the point where another street of the network starts from it
 * or before the point where one ends on it: the line turns off or comes on there (westbound Mełgiewska into Aleja
 * Andersa, G-1614; eastbound from Andersa, G-1630). OSM hangs the wires the same way: none on Mełgiewska west of Andersa.
 */
const lineAlong = (c: RoadChain, all: readonly RoadChain[], len: number): readonly Pt[] | null => {
  const pts = c.points;
  const lines = all.filter((q) => q !== c && TROLLEY_STREETS.has(q.name));
  const meets = (p: Pt, q: Pt) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.05;
  const ring = TROLLEY_RINGS.get(c.name);
  if (ring) {
    const k = pts.findIndex((p) => lines.some((q) => q.name === ring.from && meets(p, q.points[q.points.length - 1]!)));
    const out = pts.findIndex((p, i) => i > k && lines.some((q) => q.name === ring.to && meets(p, q.points[0]!)));
    return k < 0 || out < 0 ? null : pts.slice(k, out + 1);
  }
  if (!TROLLEY_STREETS.has(c.name)) return null;
  if (len < MIN_TROLLEY) return all.some((q) => TROLLEY_RINGS.get(q.name)?.to === c.name && q.points.some((p) => meets(p, pts[0]!))) ? pts : null;
  const atEdge = (p: Pt) => !deepInMap(p[0], p[1]);
  let [from, to] = [0, pts.length - 1];
  for (let k = 1; atEdge(pts[0]!) && k < to && polylineLength(pts.slice(0, k + 1)) < MIN_TROLLEY; k++) {
    if (lines.some((q) => meets(pts[k]!, q.points[q.points.length - 1]!))) {
      from = k;
      break;
    }
  }
  for (let k = pts.length - 2; atEdge(pts[pts.length - 1]!) && k > from && polylineLength(pts.slice(k)) < MIN_TROLLEY; k--) {
    if (lines.some((q) => meets(pts[k]!, q.points[0]!))) {
      to = k;
      break;
    }
  }
  return from === 0 && to === pts.length - 1 ? pts : pts.slice(from, to + 1);
};

/** The lanes of one street: one or two per carriageway, both ways on a two-way street. */
const lanesOf = (c: RoadChain, all: readonly RoadChain[]): TrafficRoute[] => {
  const len = polylineLength(c.points);
  if (len < MIN_ROUTE) return [];
  const id = `${c.name}#${c.id}`;
  if (c.use === "deliveries") {
    // One van now and then on a long enough pedestrian street, down its middle (`vanWay` lays its line).
    return len >= 80 ? [routeOf(`${id}:d`, c.name, "deliveries", [...c.points], DELIVERY_SPEED, 1)] : [];
  }
  const road = ROAD_KINDS[c.kind] ?? ROAD_KINDS.residential!;
  const cars = (l: number) => Math.max(1, Math.floor(l / road.spacing));
  const trolley = TROLLEY_STREETS.has(c.name) && len >= MIN_TROLLEY;
  const out: TrafficRoute[] = [];
  // A one-way street or one carriageway of a dual road: its lanes all go the way it is drawn.
  if (c.oneway || isCarriageway(c, all)) {
    // Two lanes side by side only where the map tags them (a one-way street untagged has one, OSM's
    // convention, ADR-0105: Peowiaków's parking strip by its 5.7 m) and the carriageway reaches past
    // both nearly all the way; a dual road's carriageway mapped two-way is read by its width as before.
    const half = Math.min(roadHalfWidth(c, 1, NARROW_Q), roadHalfWidth(c, -1, NARROW_Q));
    // One lane keeps off a parking strip the carriageway's width takes in (traffic-parking.ts).
    const offsets = (c.oneway ? c.lanes >= 2 : true) && half >= 2.6 ? [1.6, -1.6] : [parkingShift(c.points, roadHalfWidth(c, 1, NARROW_Q), roadHalfWidth(c, -1, NARROW_Q))];
    offsets.forEach((off, n) => out.push(routeOf(`${id}:${n}`, c.name, "cars", offsetLine(c.points, off), road.speed, cars(len))));
    const line = lineAlong(c, all, len);
    // A whole street's line has a trolleybus at least. One along part of it or a stub (a roundabout, the way off it) by its own
    // length only, none on a few metres: they would crowd the route it joins, which weighs each lane's density (`compose`).
    const own = trolley && line === c.points ? Math.max(1, Math.round(len / TROLLEY_SPACING)) : Math.round(polylineLength(line ?? []) / TROLLEY_SPACING);
    // A street's line keeps its ends off the streets where the network breaks off (G-1631); a roundabout's runs between two of the network's.
    const lane = line && (TROLLEY_RINGS.has(c.name) ? offsetLine(line, offsets[0]!) : trolleyLine(offsetLine(line, offsets[0]!), c, all));
    if (lane) out.push(routeOf(`${id}:t`, c.name, "trolley", lane, TROLLEY_SPEED, own));
    return out;
  }
  // Each lane by its own side's width: an axis off the carriageway's middle (Kołłątaja, 0.4 m) moved both lanes in by the narrower side's.
  const back = turnedRound(c);
  const ways: [string, Pt[]][] = [
    ["f", laneLine(c, laneOffset(roadHalfWidth(c, 1)))],
    ["b", laneLine(back, laneOffset(roadHalfWidth(back, 1)))],
  ];
  for (const [w, pts] of ways) {
    out.push(routeOf(`${id}:${w}`, c.name, "cars", pts, road.speed, cars(len)));
    if (trolley) out.push(routeOf(`${id}:${w}t`, c.name, "trolley", trolleyLine(pts, c, all), TROLLEY_SPEED, Math.max(1, Math.round(len / TROLLEY_SPACING))));
  }
  return out;
};

/** A vehicle keeps this far from the game's blocks: half the widest car and a margin (m). */
const BLOCK_REACH = 1.4;
/** Blocks whose underside is higher than this above the ground (a sign, a deck) let vehicles under (m). */
const VEHICLE_HEADROOM = 3;

/**
 * The game's solid blocks standing on the roads (a crate, a cart; the metro pavilions' footprints),
 * grown by `BLOCK_REACH`: lanes stop short of them.
 */
const roadBlocks = lazy((): readonly { minX: number; maxX: number; minZ: number; maxZ: number }[] =>
  GAME_PROPS.flatMap((p) =>
    p.solid && p.view.kind === "block" && p.center.y - p.view.size.y / 2 < groundY(p.center.x, p.center.z) + VEHICLE_HEADROOM
      ? [{ minX: p.center.x - p.view.size.x / 2 - BLOCK_REACH, maxX: p.center.x + p.view.size.x / 2 + BLOCK_REACH, minZ: p.center.z - p.view.size.z / 2 - BLOCK_REACH, maxZ: p.center.z + p.view.size.z / 2 + BLOCK_REACH }]
      : [],
  ).concat(METRO_FOOTPRINTS.map((r) => ({ minX: r.minX - BLOCK_REACH, maxX: r.maxX + BLOCK_REACH, minZ: r.minZ - BLOCK_REACH, maxZ: r.maxZ + BLOCK_REACH }))),
);

/** Arc lengths along a lane where it runs into one of the game's blocks, every half metre. */
const blockedAlong = (r: TrafficRoute): number[] => {
  const xs = r.points.map((p) => p[0]);
  const zs = r.points.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const near = roadBlocks().filter((b) => b.maxX > x0 && b.minX < x1 && b.maxZ > z0 && b.minZ < z1);
  const out: number[] = [];
  if (near.length === 0) return out;
  for (let s = 0; s <= r.length; s += 0.5) {
    const p = pointAt(r.points, s);
    if (near.some((b) => p.x > b.minX && p.x < b.maxX && p.z > b.minZ && p.z < b.maxZ)) out.push(s);
  }
  return out;
};

/** A piece of a lane clear of the blocks, and whether it stops short at its start or its end: a block cut it, or the street ends there. */
interface Piece {
  readonly route: TrafficRoute;
  readonly cutStart: boolean;
  readonly cutEnd: boolean;
}

/** A street's end this far from every other car street and from the map's edge is a dead end (m). */
const DEAD_END_REACH = 8;

const onMap = (x: number, z: number): boolean => MAP_CHUNKS.some(({ bounds: b }) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);

/**
 * Does no car go on from this end of street `k`: the street ends there in OSM, or turns into a
 * pedestrian street or one for deliveries? Its lanes turn round there, as before a block. An end
 * at a junction, at a chunk's seam or at the map's edge is not one.
 */
const deadEnd = (k: number, [x, z]: Pt): boolean =>
  [-1, 0, 1].every((a) => [-1, 0, 1].every((b) => onMap(x + a * DEAD_END_REACH, z + b * DEAD_END_REACH))) &&
  ROAD_CHAINS.every((o, j) => j === k || o.use !== "cars" || projectOn(o.points, x, z).d > DEAD_END_REACH);

type DeadEnds = { readonly first: boolean; readonly last: boolean };

/** Whether a street's first and last points are dead ends. */
const deadEndsOf = (c: RoadChain, k: number): DeadEnds => ({ first: deadEnd(k, c.points[0]!), last: deadEnd(k, c.points[c.points.length - 1]!) });

/**
 * The lanes of one street as their pieces clear of the game's blocks, `MIN_ROUTE` long at least.
 * A block in one lane closes the street's other lanes there too, so no lane starts among them.
 */
const clearOfBlocks = (lanes: readonly TrafficRoute[], dead: DeadEnds): Piece[] => {
  const blocked = lanes.flatMap(blockedAlong);
  // A lane that runs the other way meets the same block, and the street's ends, at the other end of its arc length.
  const isBack = (r: TrafficRoute) => r.id.endsWith(":b") || r.id.endsWith(":bt");
  const deadStart = (r: TrafficRoute) => (isBack(r) ? dead.last : dead.first);
  const deadStop = (r: TrafficRoute) => (isBack(r) ? dead.first : dead.last);
  if (blocked.length === 0) return lanes.map((route) => ({ route, cutStart: deadStart(route), cutEnd: deadStop(route) }));
  return lanes.flatMap((r) => {
    const back = isBack(r);
    const own = blocked.map((s) => (back ? r.length - s : s)).sort((a, b) => a - b);
    const free: [number, number][] = [];
    let from = 0;
    for (const s of own) {
      if (s - 0.5 > from) free.push([from, s - 0.5]);
      from = Math.max(from, s + 0.5);
    }
    if (from < r.length) free.push([from, r.length]);
    return free
      .filter(([a, b]) => b - a >= MIN_ROUTE)
      .map(([a, b], n) => ({
        route: routeOf(`${r.id}/${n}`, r.street, r.use, slice(r.points, a, b), r.speed, Math.max(1, Math.round((r.vehicles * (b - a)) / r.length))),
        cutStart: a > 0 || deadStart(r),
        cutEnd: b < r.length || deadStop(r),
      }));
  });
};

/** A lane keeps this far inside the map's edge (m): the paving is clipped to the chunks, and a point on the edge itself is on neither side of it. */
const EDGE_REACH = 0.1;
/** The step a lane's end is cut back by (m). */
const EDGE_STEP = 0.05;

const inMap = (p: { x: number; z: number }): boolean => [-EDGE_REACH, EDGE_REACH].every((a) => [-EDGE_REACH, EDGE_REACH].every((b) => onMap(p.x + a, p.z + b)));

/**
 * A lane's ends cut back onto the map (G-138). The import clips a street's axis at the map's
 * edge; its lane, moved aside from the axis, runs on past the edge where the street meets it
 * aslant (up to 1.5 m), over no paving, where the simulation's ground is the nearest chunk's and
 * the map's is 0. Inside the map (its seams too) nothing is cut.
 */
const onTheMap = (p: Piece): Piece => {
  const r = p.route;
  let a = 0;
  while (a < r.length && !inMap(pointAt(r.points, a))) a += EDGE_STEP;
  let b = r.length;
  while (b > a && !inMap(pointAt(r.points, b))) b -= EDGE_STEP;
  if (a === 0 && b === r.length) return p;
  return { ...p, route: routeOf(r.id, r.street, r.use, slice(r.points, a, b), r.speed, r.vehicles) };
};

/**
 * A delivery van's piece laid as it drives it (G-2224): between the street's planters, benches and figures, through the
 * gates (a way under Brama Grodzka is OSM's, 1.4 m off its axis, G-136), and short of what closes the street. Any other as it is.
 */
export const vanWay = (p: Piece): Piece[] => {
  const r = p.route;
  if (r.use !== "deliveries") return [p];
  return vanRoutes(r, (heldVanRow(r.id, r.points) ?? madeVanTable()[r.id]!).ways).map((route) => ({ ...p, route }));
};
/** The routes of a van down the street of `r` by its lines there: one, or one each side of a place too narrow, long enough to drive. */
export const vanRoutes = (r: TrafficRoute, lines: readonly VanStretch[]): TrafficRoute[] => {
  const ways = lines.filter((w) => w.to - w.from >= MIN_ROUTE);
  return ways.map((w, n) => routeOf(ways.length > 1 ? `${r.id}/${n}` : r.id, r.street, r.use, w.points, r.speed, r.vehicles));
};

/** A lane cut short by a block or a dead end turns round onto a lane the other way starting this close to its end (m). */
const TURN_REACH = 16;
/** How far short of the lanes' ends the half circle's top stays (m): at a flat dead end of the carriageway it would lie on its edge, and over it by the rounding (G-962). */
const TURN_CLEAR = 0.5;

/**
 * The pieces as lanes: one cut short by a block or a dead end turns round there onto the nearest
 * unclaimed piece of the same use that starts beside its end the other way (the two carriageways
 * of Aleja Tysiąclecia before the market, the other lane of a two-way street that runs into a
 * pedestrian one), so its vehicles do not queue at a dead end. A one-way street has no such lane.
 */
const turnRound = (pieces: readonly Piece[]): TrafficRoute[] => {
  const pairs: { d: number; i: number; j: number }[] = [];
  pieces.forEach((a, i) => {
    if (!a.cutEnd) return;
    const end = a.route.points[a.route.points.length - 1]!;
    const ta = pointAt(a.route.points, a.route.length);
    pieces.forEach((b, j) => {
      if (!b.cutStart || b.route.use !== a.route.use || i === j) return;
      const tb = pointAt(b.route.points, 0);
      const d = Math.hypot(tb.x - end[0], tb.z - end[1]);
      if (d < TURN_REACH && ta.tx * tb.tx + ta.tz * tb.tz < -0.7) pairs.push({ d, i, j });
    });
  });
  pairs.sort((p, q) => p.d - q.d || p.i - q.i || p.j - q.j);
  const next = new Map<number, number>();
  const taken = new Set<number>();
  for (const p of pairs) {
    if (next.has(p.i) || taken.has(p.j)) continue;
    next.set(p.i, p.j);
    taken.add(p.j);
  }
  return pieces.flatMap((a, i) => {
    if (taken.has(i)) return [];
    const j = next.get(i);
    if (j === undefined) return [a.route];
    const b = pieces[j]!.route;
    // The half circle bulges forward by its radius: both lanes give that up and a margin more, so it stays clear of the block and on the carriageway.
    const end = a.route.points[a.route.points.length - 1]!;
    const r = Math.hypot(b.points[0]![0] - end[0], b.points[0]![1] - end[1]) / 2;
    const back = Math.min(r + TURN_CLEAR, a.route.length, b.length);
    const into = slice(a.route.points, 0, a.route.length - back);
    const out = slice(b.points, back, b.length);
    const t = pointAt(into, a.route.length - back);
    const points = [...into, ...uTurn(into[into.length - 1]!, out[0]!, t.tx, t.tz), ...out];
    const joined = routeOf(`${a.route.id}+${b.id}`, a.route.street, a.route.use, points, a.route.speed, a.route.vehicles + b.vehicles);
    return [{ ...joined, turns: [[a.route.length - back, joined.length - (b.length - back)]] as const }];
  });
};

/**
 * The pieces with each carriageway's left lane cut to its own side of the road, or left out where that is too short
 * (`traffic-sides.ts`, G-1081). A cut end is no dead end: the lane does not turn round there.
 */
const onOwnSides = (pieces: readonly Piece[]): Piece[] => {
  const spans = ownSideSpans(pieces.map((p) => p.route));
  return pieces.flatMap((p, i) => {
    const span = spans[i];
    if (span === undefined) return [p];
    if (span === null) return [];
    const [a, b] = span;
    const r = p.route;
    const route = routeOf(r.id, r.street, r.use, slice(r.points, a, b), r.speed, Math.max(1, Math.round((r.vehicles * (b - a)) / r.length)));
    return [{ route, cutStart: p.cutStart && a === 0, cutEnd: p.cutEnd && b === r.length }];
  });
};

/** The pieces of every street, clear of the game's blocks, on the map: the vans' still down their streets' axes. */
const streetPieces = lazy((): readonly Piece[] => ROAD_CHAINS.flatMap((c, k) => clearOfBlocks(lanesOf(c, ROAD_CHAINS), deadEndsOf(c, k)).map(onTheMap)));
/** The pedestrian streets a van drives down, their points the axis. */
export const vanStreets = (): TrafficRoute[] => streetPieces().flatMap(({ route }) => (route.use === "deliveries" ? [route] : []));
/** The vans' lines laid now, the whole table: what `pnpm osm:props` writes (`van-slot.ts`). Seconds of work. */
export const madeVanTable = lazy((): VanTable => Object.fromEntries(vanStreets().map((r) => [r.id, vanRowOf(r.points)])));

/** Every lane of the city's traffic, in a stable order (the chains' order, then lane by lane), clear of the game's blocks, on the map. */
export const trafficLanes = lazy((): readonly TrafficRoute[] => turnRound(onOwnSides(streetPieces().flatMap(vanWay))));

/** The lanes joined at the junctions (ADR-0055): each lane on one route. */
export const junctionRoutes = lazy((): readonly TrafficRoute[] => joinAtJunctions(trafficLanes()));

/**
 * The city's routes: the junctions' routes, Bajkowskiego's turned south at the deptak's mouth with the ring past it
 * (T-324, `traffic-deptak.ts`), and the lanes ending at a junction beside a lane going on changed onto it (G-989, `traffic-drops.ts`).
 */
export const cityRoutes = lazy((): readonly TrafficRoute[] => laneDrops(deptakMouthRoutes(junctionRoutes(), trafficLanes())));

/**
 * The routes the vehicles drive: the city's, then Alchemia's P-1 in and out (ADR-0074 §4, G-491); the ones ending where the
 * deptak's ring starts linked into it (G-1008), and on another street's lane going their way merged into it (G-1597).
 */
export const trafficRoutes = lazy((): readonly TrafficRoute[] => ontoLanes(ontoRings([...cityRoutes(), ...alchemiaRampRoutes(cityRoutes())])));

/** How busy the roads are by the hour (0..1 of full traffic): the rush hours, a quiet night. */
export const TRAFFIC_BY_HOUR: readonly number[] = [
  //0   1    2    3    4    5    6    7    8    9   10   11   12   13   14   15   16   17   18   19   20   21   22   23
  0.3, 0.2, 0.15, 0.1, 0.1, 0.2, 0.5, 0.9, 1.0, 0.8, 0.7, 0.7, 0.8, 0.8, 0.8, 0.9, 1.0, 1.0, 0.9, 0.8, 0.65, 0.55, 0.45, 0.35,
];

/** Delivery vans on the pedestrian streets only in the morning. */
export const DELIVERY_HOURS = { from: 6, to: 11 } as const;

/** The cars of the kit by how common they are on Lublin's streets in 2077 (weights). */
export const CAR_MODELS: readonly (readonly [VehicleModel, number])[] = [
  ["sedan", 30],
  ["hatchback", 25],
  ["taxi", 15],
  ["van", 15],
  ["delivery", 15],
];
