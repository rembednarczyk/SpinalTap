/**
 * Entry point: the game, or with `?lublin-preview` the map city preview on its own (ADR-0044),
 * also with `?props-gallery`, its gallery of street furniture (ADR-0047). Each is its own chunk,
 * so neither loads the other.
 *
 * Lublin's map tiles come first (ADR-0114 E1a): the city's data is out of the JS bundle, fetched
 * from `map/` and installed before any module of the city loads. The game opens the tiles round its
 * boot point, the new game's start (`openMapTiles(port, MAP_BOOT_AT)`, ADR-0115 B3c6d3b), and holds
 * them through `MapTileStream`: a load elsewhere brings the tiles round its save in behind the loading
 * screen, the loop those round the player, and lets go of those it left (`release`, ADR-0115 B3c8d), save
 * those a reader off the ring holds. The preview and its gallery draw the whole city.
 * Tiles that do not come are asked for again, then the page says so with a retry (`openAtBoot`, G-1277) instead of
 * staying blank.
 */
import { MAP_BOOT_AT, MapTileStream, installMapTilesAsync, openMapTiles } from "@seki/sim/map-tiles";
import { setBootTiles } from "./boot-tiles";
import { bootFailScreen, bootLocale, openAtBoot } from "./boot-start";
import { fetchTilePort } from "./map-tiles-fetch";

const params = new URLSearchParams(location.search);
const preview = params.has("lublin-preview") || params.has("props-gallery");
const port = fetchTilePort();
// Reading localStorage itself throws when site data is blocked.
const storage = ((): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();
const screen = bootFailScreen(document, bootLocale(storage));
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

if (preview) await openAtBoot(() => installMapTilesAsync(port), screen, wait);
else setBootTiles(new MapTileStream(await openAtBoot(() => openMapTiles(port, MAP_BOOT_AT), screen, wait), port, { release: true }), () => port.mapUpdated());

if (preview) void import("./lublin-preview/preview-main");
else void import("./main");

export {};
