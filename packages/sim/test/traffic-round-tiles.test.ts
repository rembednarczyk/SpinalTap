import { afterEach, expect, it, vi } from "vitest";
import { MAP_TRAFFIC_ROUTES_FILE } from "@seki/core";
import { TrafficLayers } from "../src/content/lublin/traffic-layers";
import type { RouteTable } from "../src/content/lublin/traffic-pieces";
import { setTrafficSource, trafficSource } from "../src/content/lublin/traffic-slot";
import { INDEX, load, read } from "./fixtures/tile-registry";

/*
 * Where the routes come in on a roundabout, read over part of the map's tiles (G-2327, ADR-0115 B3c8b3b): those round it far
 * from the player are ghosts, which the entries leave out, and read again once they are whole.
 */
const SOURCE = trafficSource();
afterEach(() => {
  setTrafficSource(SOURCE);
  vi.resetModules();
});

const TABLE = read(MAP_TRAFFIC_ROUTES_FILE);
const ROWS = (TABLE as RouteTable).routes;
const LAYERS = new Map(INDEX.tiles.map((t) => [t.id, load(t.id, "traffic")] as const));

it("reads a lane's entries again as the tiles of a route round the roundabout leave and come back", async () => {
  const net = new TrafficLayers(INDEX, TABLE, LAYERS);
  setTrafficSource({ net });
  vi.resetModules();
  const { entriesOf, roundsOf } = await import("../src/systems/traffic-round-entries");
  const all = (route: number) => entriesOf(route).flatMap((e) => [...e.by.keys()]);
  // A lane coming in on the lanes of two or more, one of which has a tile that neither it nor another of them lies on.
  const [lane, gone, tile] = ROWS.flatMap((r, a) => {
    const by = all(a);
    return by.flatMap((b) => {
      const t = ROWS[b]!.tiles.find((t) => [a, ...by.filter((c) => c !== b)].every((c) => !ROWS[c]!.tiles.includes(t)));
      return by.length > 1 && t ? [[a, b, t] as const] : [];
    });
  })[0]!;
  const before = entriesOf(lane);
  expect(roundsOf(gone).length).toBeGreaterThan(0);
  expect(all(lane)).toContain(gone);
  net.leave(tile);
  expect(() => roundsOf(gone)).toThrow(/are not loaded/);
  const without = all(lane);
  expect(without).not.toContain(gone);
  expect(without.length).toBeGreaterThan(0);
  net.enter(tile, LAYERS.get(tile));
  expect(entriesOf(lane)).toEqual(before);
});
