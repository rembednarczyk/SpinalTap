import { readFileSync } from "node:fs";
import { MAP_TRAFFIC_ROUTES_FILE, type MapTileIndex } from "@seki/core";
import { TrafficLayers } from "../../src/content/lublin/traffic-layers";
import { setTrafficSource } from "../../src/content/lublin/traffic-slot";

/**
 * The traffic's layers with half the map tiles in, in the order `process.argv[2]` names (ADR-0115 B3c5c2), put in the
 * slot when this module loads: the first import of `traffic-order-probe.ts`, so the game's modules it imports next
 * load over them, their routes ghosts until the rest come in.
 */

const MAP = new URL("../../../app/public/map/", import.meta.url);
export const read = (name: string): unknown => JSON.parse(readFileSync(new URL(name, MAP), "utf8"));

export const ORDERS: Readonly<Record<string, (ids: readonly string[]) => string[]>> = {
  index: (ids) => [...ids],
  reverse: (ids) => [...ids].reverse(),
  interleave: (ids) => [...ids.filter((_, i) => i % 2), ...ids.filter((_, i) => i % 2 === 0)],
};

const index = read("index.json") as MapTileIndex;
export const LAYERS = new Map(index.tiles.map((t) => [t.id, read(`${t.id}.traffic.json`)] as const));
const ids = ORDERS[process.argv[2] ?? "index"]!(index.tiles.map((t) => t.id));
const half = Math.floor(ids.length / 2);
/** The tiles still to come, in the order. */
export const REST = ids.slice(half);
export const NET = new TrafficLayers(index, read(MAP_TRAFFIC_ROUTES_FILE), new Map(ids.slice(0, half).map((id) => [id, LAYERS.get(id)!])));
setTrafficSource({ net: NET });
