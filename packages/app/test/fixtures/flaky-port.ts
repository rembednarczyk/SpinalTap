import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { MAP_TRAFFIC_ROUTES_FILE, type MapTileIndex, type MapTileLayer, type MapTilePort } from "@seki/core";

const MAP = join(dirname(fileURLToPath(import.meta.url)), "../../public/map");
const read = (name: string): unknown => JSON.parse(readFileSync(join(MAP, name), "utf8"));

/** A port that counts the index's requests (`asked`): the boot's tries, each of which asks for the index first. */
export type FlakyPort = MapTilePort & { asked: number };

/**
 * The map's tiles on disk behind a server that refuses the index (HTTP 503) while `down` holds for its request's number
 * (G-1277). Read by path: under jsdom the global `URL` is jsdom's, which `fs` does not take (`ring-ghosts.ts`'s port).
 */
export const flakyPort = (down: (asked: number) => boolean): FlakyPort => {
  const port: FlakyPort = {
    asked: 0,
    index: async () => {
      if (down(++port.asked)) throw new Error("map/index.json: HTTP 503");
      return read("index.json") as MapTileIndex;
    },
    load: async (id: string, layer: MapTileLayer) => read(`${id}.${layer}.json`),
    routes: async () => read(MAP_TRAFFIC_ROUTES_FILE),
  };
  return port;
};
