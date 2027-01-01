import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES, TURN_SPEED, type TrafficRoute, cityRoutes, junctionRoutes, pointAt, projectOn, trafficLanes, trafficRoutes } from "../src/content/traffic";
import { deptakMouthRoutes, ontoRings } from "../src/content/traffic-deptak";
import { laneDrops } from "../src/content/traffic-drops";
import { ownEnd, slice } from "../src/content/traffic-lane";
import { ontoLanes } from "../src/content/traffic-merges";
import { alchemiaRampRoutes } from "../src/content/traffic-ramp";
import { JUNCTION_REACH, deepInMap, joinAtJunctions, junctionJoins } from "../src/content/traffic-junctions";
import { surfacesAt } from "../src/content/lublin/roads";
import { inBuilding } from "../src/content/lublin/places";
import { VEHICLE_IDS_PER_ROUTE } from "../src/world/traffic";
// The net made from the whole city here (ADR-0115 B3c5c2): the game reads `TRAFFIC_ROUTES` from the map tiles.
const CITY_ROUTES = cityRoutes();
const JUNCTION_ROUTES = junctionRoutes();
const TRAFFIC_LANES = trafficLanes();

const end = (r: TrafficRoute) => pointAt(r.points, r.length);
/** Lane `n` (its id's last part) of `street` that ends by (x, z): found by place, as the chains' numbers move with the map's data. */
const laneEnding = (street: string, n: string, x: number, z: number): TrafficRoute =>
  TRAFFIC_LANES.find((r) => r.street === street && r.id.endsWith(`:${n}`) && Math.hypot(end(r).x - x, end(r).z - z) < 4)!;
const joinOf = (r: TrafficRoute) => junctionJoins(TRAFFIC_LANES).find((j) => TRAFFIC_LANES[j.from] === r);
/** The route a lane drives on. */
const routeOf = (id: string) => TRAFFIC_ROUTES.find((r) => r.id.split(">").includes(id));

/** A route as made, without its link on into a ring (`ontoRings`, G-1008). */
const withoutLink = (r: TrafficRoute): TrafficRoute => {
  const copy: { -readonly [K in keyof TrafficRoute]?: TrafficRoute[K] } = { ...r };
  delete copy.then;
  return copy as TrafficRoute;
};

/** Cars' bodies in two lanes heading opposite ways meet closer than this (m): the widest car's width and a margin. */
const BODY = 2;
/** A route may come this close to a route coming the other way for this long (m): a turn crossing its lane. */
const CROSSING = 6;

/**
 * Each car route's stretches running along a car route the other way (headings over 145 degrees
 * apart) within `BODY` of it for more than `CROSSING`, as "route from–to (x; z)", sampled every metre (G-1081).
 */
const headOn = (routes: readonly TrafficRoute[]): string[] => {
  const cars = routes.filter((r) => r.use === "cars" && r.points.length >= 2);
  const cell = (x: number, z: number) => `${Math.floor(x / 4)},${Math.floor(z / 4)}`;
  const samples = cars.map((r) => Array.from({ length: Math.floor(r.length) + 1 }, (_, s) => ({ s, ...pointAt(r.points, s) })));
  const grid = new Map<string, { i: number; x: number; z: number; tx: number; tz: number }[]>();
  samples.forEach((ss, i) => ss.forEach((p) => (grid.get(cell(p.x, p.z)) ?? grid.set(cell(p.x, p.z), []).get(cell(p.x, p.z))!).push({ i, ...p })));
  const meets = (i: number, p: { x: number; z: number; tx: number; tz: number }) =>
    [-4, 0, 4].some((a) => [-4, 0, 4].some((b) => (grid.get(cell(p.x + a, p.z + b)) ?? []).some((o) => o.i !== i && Math.hypot(o.x - p.x, o.z - p.z) < BODY && o.tx * p.tx + o.tz * p.tz < -0.8)));
  return samples.flatMap((ss, i) => {
    const out: string[] = [];
    let from = -1;
    for (const p of [...ss, null]) {
      if (p && meets(i, p)) from = from < 0 ? p.s : from;
      else if (from >= 0) {
        const to = p ? p.s : ss[ss.length - 1]!.s + 1;
        const at = ss[from]!;
        if (to - from > CROSSING) out.push(`${cars[i]!.id} ${from}–${to} (${at.x.toFixed(0)}; ${at.z.toFixed(0)})`);
        from = -1;
      }
    }
    return out;
  });
};

describe("turns at junctions (ADR-0055)", () => {
  it.each([
    ["Ruska", "0", 1081, 448, "Lwowska:0", "right"],
    // Furmańska's southern carriageway turns right into one-way Cyrulicza's one lane (ADR-0105: neither tags `lanes`).
    ["Furmańska", "0", 632, 252, "Cyrulicza:0", "right", { x: 652.9, z: 321.2 }],
  ] as const)("a lane ending at a junction (G-006: %s) turns along an arc into another street's lane, on the road, out of the buildings", (street, n, x, z, into, way, start?: { readonly x: number; readonly z: number }) => {
    // Two carriageways' lanes may end at one node: the one starting by `start`.
    const from = start ? TRAFFIC_LANES.find((r) => r.street === street && r.id.endsWith(`:${n}`) && Math.hypot(end(r).x - x, end(r).z - z) < 4 && Math.hypot(r.points[0]![0] - start.x, r.points[0]![1] - start.z) < 4)! : laneEnding(street, n, x, z);
    const join = joinOf(from);
    expect(join, from.id).toBeDefined();
    const to = TRAFFIC_LANES[join!.to]!;
    expect(`${to.street}:${to.id.split(":").pop()}`).toBe(into);
    expect(join!.way).toBe(way);
    const route = routeOf(from.id)!;
    expect(route.id).toContain(`${from.id}>${to.id}`);
    // Its end is no end of the traffic any more: the route drives on past it.
    const e = end(from);
    expect(TRAFFIC_ROUTES.some((r) => Math.hypot(end(r).x - e.x, end(r).z - e.z) < 1)).toBe(false);
    // The arc is one of the route's turns, near the old end, tangent to both lanes and on the carriageway.
    const turn = route.turns!.find(([a, b]) => [a, b].some((s) => Math.hypot(pointAt(route.points, s).x - e.x, pointAt(route.points, s).z - e.z) < JUNCTION_REACH));
    expect(turn).toBeDefined();
    const [a, b] = turn!;
    for (let s = a; s <= b; s += 0.25) {
      const p = pointAt(route.points, s);
      expect(surfacesAt(p.x, p.z), `${from.id} at ${s}`).toContain("road");
      expect(inBuilding(p.x, p.z), `${from.id} at ${s}`).toBe(false);
    }
    const heading = (s: number) => pointAt(route.points, s);
    const kink = (s: number) => heading(s - 0.3).tx * heading(s + 0.3).tx + heading(s - 0.3).tz * heading(s + 0.3).tz;
    expect(kink(a)).toBeGreaterThan(0.98);
    expect(kink(b)).toBeGreaterThan(0.98);
    expect(TURN_SPEED).toBeLessThan(route.speed);
  });

  it("turns side by side do not cross: Aleja Tysiąclecia's two lanes into Aleja Unii Lubelskiej's two", () => {
    // Once Furmańska's two carriageways into Cyrulicza, all three with two lanes; since ADR-0105 and the street graph's
    // widths (BDOT10k, E4) they have one, so the case is the city's own: the avenue's carriageway turning right at (1051; 281).
    const joins = junctionJoins(TRAFFIC_LANES);
    const into = joins.filter((j) => {
      const e = end(TRAFFIC_LANES[j.from]!);
      return j.way === "right" && Math.hypot(e.x - 1051, e.z - 281) < 8 && TRAFFIC_LANES[j.from]!.street === "Aleja Tysiąclecia" && TRAFFIC_LANES[j.to]!.street === "Aleja Unii Lubelskiej" && TRAFFIC_LANES[j.from]!.use === "cars";
    });
    // The trolleybuses turn there too since Podwale carries the avenue on south (ADR-0114, 17.12): their lane runs on the outer car lane's line.
    expect(joins.some((j) => TRAFFIC_LANES[j.from]!.use === "trolley" && TRAFFIC_LANES[j.to]!.street === "Aleja Unii Lubelskiej" && into.some((c) => c.arc[0]![0] === j.arc[0]![0]))).toBe(true);
    // Both lanes turn right side by side, each into its own lane.
    expect(into).toHaveLength(2);
    expect(new Set(into.map((j) => j.to)).size).toBe(2);
    const [outer, inner] = [into[0]!.arc, into[1]!.arc];
    // Nowhere closer than a lane's width apart, from their ends on.
    for (const p of outer.slice(2, -2)) expect(Math.min(...inner.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]))), `${p}`).toBeGreaterThan(1);
  });

  it("an end left without a way on stops short of the junction's arcs: Furmańska's northern carriageway by one-lane Cyrulicza", () => {
    const joins = junctionJoins(TRAFFIC_LANES);
    const lost = TRAFFIC_LANES.find((r) => r.street === "Furmańska" && Math.hypot(end(r).x - 632.3, end(r).z - 252) < 4 && Math.hypot(r.points[0]![0] - 625.7, r.points[0]![1] - 160) < 4)!;
    expect(joinOf(lost)).toBeUndefined();
    const stuck = TRAFFIC_ROUTES.find((r) => r.id === lost.id)!;
    // Since G-2288 it turns left across there from its own end, held short as before.
    expect(ownEnd(stuck)).toBeLessThan(lost.length);
    const e = pointAt(stuck.points, ownEnd(stuck));
    for (const j of joins) for (const [x, z] of j.arc) expect(Math.hypot(x - e.x, z - e.z)).toBeGreaterThanOrEqual(5);
  });

  it("the one-way ends of G-024 have no other car street in the junction's reach: only delivery streets meet them", () => {
    // Lubartowska's two by Olejna went with the deptak south of them (T-324): the street there has no car lane.
    const ends = [
      ["Kowalska", 567, 159],
      ["Kowalska", 568, 161],
      ["Świętoduska", 349, -47],
      ["Świętoduska", 353, -48],
    ] as const;
    for (const [street, x, z] of ends) {
      const r = TRAFFIC_LANES.find((o) => o.street === street && o.use === "cars" && Math.hypot(end(o).x - x, end(o).z - z) < 2)!;
      expect(r, `${street} ${x},${z}`).toBeDefined();
      const e = end(r);
      const nearest = Math.min(...TRAFFIC_LANES.filter((o) => o.use === r.use && o.street !== r.street).map((o) => Math.hypot(pointAt(o.points, 0).x - e.x, pointAt(o.points, 0).z - e.z)));
      // Measured: 56 m on Kowalska, 48 m on Świętoduska.
      expect(nearest, r.id).toBeGreaterThan(JUNCTION_REACH * 2.5);
      expect(joinOf(r)).toBeUndefined();
    }
  });

  it("takes every lane's start and end once at most, and every lane drives on one route", () => {
    const joins = junctionJoins(TRAFFIC_LANES);
    expect(joins.length).toBeGreaterThan(30);
    expect(new Set(joins.map((j) => j.to)).size).toBe(joins.length);
    expect(new Set(joins.map((j) => j.from)).size).toBe(joins.length);
    // The junctions' routes; the city's put Bajkowskiego's by the deptak in their place (`traffic-deptak.ts`), Alchemia's two ramp routes after them drive pieces of one of them (`traffic-ramp.ts`).
    const driven = JUNCTION_ROUTES.flatMap((r) => r.id.split(">"));
    expect([...driven].sort()).toEqual(TRAFFIC_LANES.map((r) => r.id).sort());
    // The city keeps its traffic: within 2% of its lanes' vehicles, and no route over its ids.
    const all = TRAFFIC_LANES.reduce((s, r) => s + r.vehicles, 0);
    expect(Math.abs(JUNCTION_ROUTES.reduce((s, r) => s + r.vehicles, 0) - all)).toBeLessThanOrEqual(all * 0.02);
    expect(Math.abs(CITY_ROUTES.reduce((s, r) => s + r.vehicles, 0) - all)).toBeLessThanOrEqual(all * 0.02);
    expect(Math.max(...TRAFFIC_ROUTES.map((r) => r.vehicles))).toBeLessThanOrEqual(VEHICLE_IDS_PER_ROUTE);
    // Every join's arc, straight on too, is one of its route's arcs (the scan's `turn-off-road` reads them).
    expect(JUNCTION_ROUTES.reduce((s, r) => s + (r.arcs?.length ?? 0), 0)).toBe(joins.length);
    for (const j of joins) {
      expect(j.d).toBeLessThan(JUNCTION_REACH);
      expect(TRAFFIC_LANES[j.to]!.use).toBe(TRAFFIC_LANES[j.from]!.use);
    }
  });

  // Where a two-way street splits into a dual road (Ruska west of Lwowska, Podzamcze, Turystyczna)
  // the carriageways' axes meet at a node, and a left lane 1.6 m off its axis lay on the other
  // carriageway's lanes: Ruska's lane change ran 0.3-0.7 m along the lane coming the other way, and
  // two cars met nose to nose and stood for good (G-1081; measured before the fix: 8 stretches, 7-41 m).
  it("no route runs along a lane coming the other way, closer than a car's width (G-1081)", () => {
    expect(headOn(TRAFFIC_ROUTES)).toEqual([]);
  });

  it("is a pure function of the lanes: the same routes every time, in the same order", () => {
    const again = joinAtJunctions(TRAFFIC_LANES);
    expect(again).toEqual(JUNCTION_ROUTES);
    expect(laneDrops(deptakMouthRoutes(again, TRAFFIC_LANES))).toEqual(CITY_ROUTES);
    // The routes driven are the city's and Alchemia's, as they are but for the links on into the deptak's ring (G-1008)
    // and the lanes merged into another street's or turning into it (G-1597, G-2288): those run on along their arc.
    expect(TRAFFIC_ROUTES).toEqual(ontoLanes(ontoRings([...CITY_ROUTES, ...alchemiaRampRoutes(CITY_ROUTES)])));
    const merged = (i: number) => TRAFFIC_ROUTES[i]!.then !== undefined && TRAFFIC_ROUTES[TRAFFIC_ROUTES[i]!.then!.route]!.ring !== true;
    const kept = (rs: readonly TrafficRoute[]) => rs.filter((_, i) => !merged(i));
    expect(kept(TRAFFIC_ROUTES.slice(0, CITY_ROUTES.length)).map(withoutLink)).toEqual(kept(CITY_ROUTES));
    for (const [i, r] of CITY_ROUTES.entries()) {
      if (!merged(i)) continue;
      // Its own way up to where its arc begins: its end, or where a turn starts short of it (G-2288).
      const own = slice(TRAFFIC_ROUTES[i]!.points, 0, ownEnd(TRAFFIC_ROUTES[i]!));
      expect(own.slice(0, -1), r.id).toEqual(r.points.slice(0, own.length - 1));
      const [x, z] = own.at(-1)!;
      const at = projectOn(r.points, x, z);
      expect(at.d, r.id).toBeLessThan(0.01);
      expect(r.length - at.s, r.id).toBeLessThanOrEqual(6.01);
    }
    expect(junctionJoins(TRAFFIC_LANES)).toEqual(junctionJoins(TRAFFIC_LANES));
  });

  // Mełgiewska's trolleybus lanes ended at the mouths of Rondo Cybulskiego inside the map (plan §6: the wires run round
  // it), the eastbound one 12 m short of it: the trolleybus off Aleja Andersa and Mełgiewska's own stood there in the
  // cars' right lane as long as she watched (G-1614). Followed on through each lane merged into, the lines go round it to
  // the map's edge where OSM hangs the wires: east along Mełgiewska, west into Aleja Andersa (on along Mełgiewska's last
  // 125 m they stood at the edge in view with its cars, G-1613). The net as the source makes it; the tiles hold the same.
  it.each([
    ["Mełgiewska#nabrzeze-0-0.0:t", "Mełgiewska"],
    ["Mełgiewska#nabrzeze-1-0.10:t", "Aleja Władysława Andersa"],
  ])("trolleybus lane %s runs on round Rondo Cybulskiego to the map's edge along %s (G-1614)", (lane, street) => {
    const net = trafficRoutes();
    let r = net.find((o) => o.id.split(">").includes(lane))!;
    const seen = new Set<TrafficRoute>();
    while (r.then && !seen.has(r)) {
      seen.add(r);
      r = net[r.then.route]!;
    }
    const e = end(r);
    expect(r.use).toBe("trolley");
    expect(deepInMap(e.x, e.z), `${r.id} ends at (${e.x.toFixed(1)}; ${e.z.toFixed(1)})`).toBe(false);
    expect(r.id.split(">").at(-1)!.startsWith(`${street}#`), r.id).toBe(true);
  });

  // A trolleybus lane along part of its carriageway (round the roundabout, Mełgiewska's 68 m into Aleja Andersa) has its
  // own trolleybuses by its own length, none on so short a stretch: one counted off the whole street's 190 m crowded the
  // route it joins (`compose` weighs each lane's density), 4 trolleybuses on its 526 m. Nabrzeże's lines carry the 6
  // its lanes had before they ran on round Rondo Cybulskiego (G-1614).
  it("the trolleybus lanes cut short have none of their own, and Nabrzeże's lines as many trolleybuses as before (G-1614)", () => {
    const own = (id: string) => TRAFFIC_LANES.find((r) => r.id === id)!.vehicles;
    expect(["Mełgiewska#nabrzeze-0-0.0:t", "Mełgiewska#nabrzeze-0-1.3:t", "Rondo Porucznika Henryka Cybulskiego#nabrzeze-0-0.3:t", "Rondo Porucznika Henryka Cybulskiego#nabrzeze-1-0.6:t"].map(own)).toEqual([0, 0, 0, 0]);
    const lines = trafficRoutes().filter((r) => r.use === "trolley" && r.id.includes("#nabrzeze-"));
    expect(lines.reduce((n, r) => n + r.vehicles, 0), lines.map((r) => `${r.id}: ${r.vehicles}`).join("; ")).toBe(6);
  });

  // The eastbound trolleybus lane began at the map's edge, 108 m along Mełgiewska west of Aleja Andersa, where OSM hangs no
  // wire (w172992308, w849891711), and its own trolleybus came in there (G-1630, T-429). It begins where Andersa's line
  // comes onto Mełgiewska: the line comes in down Andersa alone.
  it("the eastbound trolleybus line comes onto Mełgiewska from Aleja Andersa, none along Mełgiewska west of it (G-1630)", () => {
    const lane = TRAFFIC_LANES.find((r) => r.id === "Mełgiewska#nabrzeze-0-0.0:t")!;
    const andersa = end(TRAFFIC_LANES.find((r) => r.id === "Aleja Władysława Andersa#nabrzeze-0-1.0:t")!);
    const start = pointAt(lane.points, 0);
    expect(Math.hypot(start.x - andersa.x, start.z - andersa.z), `starts at (${start.x.toFixed(1)}; ${start.z.toFixed(1)})`).toBeLessThan(3);
    const line = trafficRoutes().find((r) => r.id.split(">").includes(lane.id))!;
    expect(line.id.split(">")[0]!.startsWith("Aleja Władysława Andersa#"), line.id).toBe(true);
  });
});
