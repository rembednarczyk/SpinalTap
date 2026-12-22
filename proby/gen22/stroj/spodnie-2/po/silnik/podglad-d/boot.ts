// Silnik czyta kafle mapy przy ladowaniu modulow, wiec instalujemy te wokol startu gry, jak packages/app/src/boot.ts.
import { MAP_BOOT_AT, openMapTiles } from "@seki/sim/map-tiles";
import { fetchTilePort } from "/home/user/SpinalTap/packages/app/src/map-tiles-fetch";
await openMapTiles(fetchTilePort(), MAP_BOOT_AT);
void import("./main");
