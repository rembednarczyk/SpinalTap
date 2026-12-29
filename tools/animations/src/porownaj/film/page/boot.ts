/** The engine reads the map's tiles as its modules load, so those round the game's start come first, as in `packages/app/src/boot.ts`. */
import { MAP_BOOT_AT, openMapTiles } from "../../../../../../packages/sim/src/content/lublin/tiles.ts";
import { fetchTilePort } from "../../../../../../packages/app/src/map-tiles-fetch.ts";

await openMapTiles(fetchTilePort(), MAP_BOOT_AT);
void import("./main.ts");
