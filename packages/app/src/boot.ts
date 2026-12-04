/**
 * Entry point: the game, or with `?lublin-preview` the map city preview on its own (ADR-0044),
 * also with `?props-gallery`, its gallery of street furniture (ADR-0047). Each is its own chunk,
 * so neither loads the other.
 *
 * Lublin's map tiles come first (ADR-0114 E1a): the city's data is out of the JS bundle, fetched
 * from `map/` and installed before any module of the city loads. E1a fetches the whole city, as
 * the bundle held it; loading only round the player is E1c.
 */
import { installMapTilesAsync } from "@seki/sim/map-tiles";
import { fetchTilePort } from "./map-tiles-fetch";

await installMapTilesAsync(fetchTilePort());

const params = new URLSearchParams(location.search);
if (params.has("lublin-preview") || params.has("props-gallery")) void import("./lublin-preview/preview-main");
else void import("./main");

export {};
