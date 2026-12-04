/**
 * `node --experimental-transform-types --import ./node-resolve.ts scan-make.ts <name> <file>`:
 * writes `SCAN_MAKERS[name]()` of `scan-makers.ts`, serialised, to `<file>` (`writeResult`).
 * The scan's cache runs it in a process of its own, out of the reach of the test's coverage (`scan-cache.ts`).
 */
// Lublin's map tiles in before the city's modules load (ADR-0114 E1a).
import "../../osm-import/src/tiles-install.ts";
import { writeResult } from "./process-cache.ts";
import { SCAN_MAKERS, isMaker } from "./scan-makers.ts";

const [name = "", file] = process.argv.slice(2);
if (!isMaker(name)) throw new Error(`scan-make: no ${name}; ${Object.keys(SCAN_MAKERS).join(", ")}`);
writeResult(file!, SCAN_MAKERS[name]());
