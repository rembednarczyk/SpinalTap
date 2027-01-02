import { MAP_TRAFFIC_ROUTES_FILE, type MapTileIndex, type MapTileLayer, type MapTilePort } from "@seki/core";
import { load, read } from "../../../sim/test/fixtures/tile-registry";

/** A port that counts the index's requests (`asked`): the boot's tries, each of which asks for the index first. */
export type FlakyPort = MapTilePort & { asked: number };

/**
 * The map's tiles on disk (the tile registry's fixture, which loads under jsdom since G-1291) behind a server that
 * refuses the index (HTTP 503) while `down` holds for its request's number (G-1277). Each try reads the index anew.
 */
export const flakyPort = (down: (asked: number) => boolean): FlakyPort => {
  const port: FlakyPort = {
    asked: 0,
    index: async () => {
      if (down(++port.asked)) throw new Error("map/index.json: HTTP 503");
      return read("index.json") as MapTileIndex;
    },
    load: async (id: string, layer: MapTileLayer) => load(id, layer),
    routes: async () => read(MAP_TRAFFIC_ROUTES_FILE),
  };
  return port;
};
