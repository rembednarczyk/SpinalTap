import { MAP_TRAFFIC_ROUTES_FILE, type MapTileIndex, type MapTileLayer, type MapTilePort } from "@seki/core";
import { load, read } from "../../../sim/test/fixtures/tile-registry";

/**
 * A port that counts the index's requests (`asked`): the boot's tries, each of which asks for the index first.
 * `request(n)` comes with the `n`th of them, however long the boot's modules load before it.
 */
export type FlakyPort = MapTilePort & { asked: number; request(n: number): Promise<void> };

/**
 * The map's tiles on disk (the tile registry's fixture, which loads under jsdom since G-1291) behind a server that
 * refuses the index (HTTP 503) while `down` holds for its request's number (G-1277). Each try reads the index anew.
 */
export const flakyPort = (down: (asked: number) => boolean): FlakyPort => {
  const waiting = new Map<number, () => void>();
  const port: FlakyPort = {
    asked: 0,
    request: (n) => (port.asked >= n ? Promise.resolve() : new Promise((come) => void waiting.set(n, come))),
    index: async () => {
      const refused = down(++port.asked);
      waiting.get(port.asked)?.();
      if (refused) throw new Error("map/index.json: HTTP 503");
      return read("index.json") as MapTileIndex;
    },
    load: async (id: string, layer: MapTileLayer) => load(id, layer),
    routes: async () => read(MAP_TRAFFIC_ROUTES_FILE),
  };
  return port;
};
