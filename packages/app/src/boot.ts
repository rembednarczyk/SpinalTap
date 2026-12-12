/**
 * Entry point: the game, or with `?lublin-preview` the map city preview on its own (ADR-0044),
 * also with `?props-gallery`, its gallery of street furniture (ADR-0047). Each is its own chunk,
 * so neither loads the other.
 *
 * Lublin's map tiles come first (ADR-0114 E1a): the city's data is out of the JS bundle, fetched
 * from `map/` and installed before any module of the city loads. The game holds them through
 * `MapTileStream` (ADR-0115 B3c6d3): a start or a load waits for the tiles round it behind the
 * loading screen, the loop for those round the player. Today the game still opens every tile, as the
 * preview and its gallery do: the renderer reads past the tiles round the player (the robodogs by the
 * gateways read every passage of the city, `gateDogs`, found by the smoke over the tiles round the
 * start), so `openMapTiles(port, MAP_BOOT_AT)` waits for B3c6d3b.
 */
import { MapTileStream, installMapTilesAsync, openMapTiles } from "@seki/sim/map-tiles";
import { setBootTiles } from "./boot-tiles";
import { fetchTilePort } from "./map-tiles-fetch";

const params = new URLSearchParams(location.search);
const preview = params.has("lublin-preview") || params.has("props-gallery");
const port = fetchTilePort();

if (preview) await installMapTilesAsync(port);
else setBootTiles(new MapTileStream(await openMapTiles(port), port));

if (preview) void import("./lublin-preview/preview-main");
else void import("./main");

export {};
