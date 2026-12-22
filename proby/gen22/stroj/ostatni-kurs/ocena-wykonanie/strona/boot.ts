// Silnik czyta kafle mapy przy ladowaniu modulow, wiec instalujemy te wokol startu gry, jak packages/app/src/boot.ts.
import { MAP_BOOT_AT, openMapTiles } from "@seki/sim/map-tiles";
import { fetchTilePort } from "/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/ostatni-kurs/ocena-wykonanie/repo/packages/app/src/map-tiles-fetch";
await openMapTiles(fetchTilePort(), MAP_BOOT_AT);
void import("./main");
