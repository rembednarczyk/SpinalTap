import { afterEach, describe, expect, it, vi } from "vitest";
import { MAP_TRAFFIC_ROUTES_FILE } from "@seki/core";
import type * as Patrol from "../src/world/police-patrol";
import { patrolAt, patrolBeats } from "../src/world/police-patrol";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { TrafficLayers, TrafficRing } from "../src/content/lublin/traffic-layers";
import type * as Traffic from "../src/content/traffic";
import { trafficRoutes } from "../src/content/traffic-net";
import { routeDistrict, routeLoops } from "../src/content/traffic-rows";
import { INDEX, QUAY, load, read, round } from "./fixtures/tile-registry";

/*
 * Tessen's patrols over part of the map tiles (ADR-0115 B3c5c4, W1): the beats are the city's whichever tiles are in,
 * each lane's district and loop from the table of routes, never from the streets of the chunks in nor the lane's
 * points, and a patrol away from the player is where its timetable puts it, its lane and the measure along it, read
 * from the table alone. Over the tiles round the quay (the fewest in, its beats' lanes mostly ghosts), as over the city.
 */

const TABLE = read(MAP_TRAFFIC_ROUTES_FILE);
const CITY = lublinTables();
const SOURCE = trafficSource();
const SEEDS = [1, 7, 20_771];
const CLOCKS = [0, 9.5 * 3600, 23 * 3600 + 1234.5].map((seconds) => ({ seconds }));
/** The net made from the whole city (main's), the beats and the patrols' places over it. */
const CITY_ROUTES = trafficRoutes();
const MAIN = patrolBeats();
const MAIN_ON = MAIN.flatMap((b) => SEEDS.flatMap((seed) => CLOCKS.map((clock) => ({ route: patrolAt(seed, b.unit, clock).route, s: patrolAt(seed, b.unit, clock).s }))));

afterEach(() => {
  setLublinTables(CITY);
  setTrafficSource(SOURCE);
  vi.resetModules();
});

describe("the patrols over part of the map tiles (ADR-0115 B3c5c4)", () => {
  it("keeps the city's beats over the tiles round the quay, their districts and loops from the table, and each patrol on its timetable with no tile read (W1)", async () => {
    const registry = round(QUAY);
    setLublinTables(registry.tables);
    const ids = new TrafficRing(INDEX, TABLE).wanted(QUAY.x, QUAY.z, registry.tilesIn());
    const net = new TrafficLayers(INDEX, TABLE, new Map(ids.map((id) => [id, load(id, "traffic")] as const)));
    setTrafficSource({ net });
    vi.resetModules();
    const patrol = (await import("../src/world/police-patrol")) as typeof Patrol;
    const traffic = (await import("../src/content/traffic")) as typeof Traffic;
    // What a beat takes of each lane, the table's: equal to the city's streets and points.
    expect([traffic.TRAFFIC_DISTRICTS, traffic.TRAFFIC_LOOPS]).toEqual([CITY_ROUTES.map(routeDistrict), CITY_ROUTES.map(routeLoops)]);
    expect(traffic.TRAFFIC_LOOPS.filter(Boolean).length).toBeGreaterThan(2);
    expect(patrol.patrolBeats()).toEqual(MAIN);
    expect(MAIN.length).toBeGreaterThan(4);
    // Most beats lie on tiles not in: their lanes are ghosts, whose points no beat nor timetable reads.
    const ghosts = MAIN.filter((b) => !net.reader.whole(b.route));
    expect(ghosts.length).toBeGreaterThan(MAIN.length / 2);
    expect(MAIN.flatMap((b) => SEEDS.flatMap((seed) => CLOCKS.map((clock) => patrol.patrolOn(seed, b.unit, clock))))).toEqual(MAIN_ON);
    // The pose is the lane's points: on a ghost an error naming it, never a place.
    expect(() => patrol.patrolAt(SEEDS[0]!, ghosts[0]!.unit, CLOCKS[0]!)).toThrow(/^route .*: its tiles .* are not loaded, points read$/);
  });
});
