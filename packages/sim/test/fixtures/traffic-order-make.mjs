// The traffic's net read with the tiles' layers in the order `argv[2]` (`traffic-order-probe.ts`), in a process of its
// own: Lublin's map tiles in from the disk before the module runner loads the city (ADR-0114 E1a), the digest to stdout.
import "../../../../tools/osm-import/src/tiles-install.ts";
import process from "node:process";
import { URL, fileURLToPath } from "node:url";
import { runnerImport } from "vite";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const { module } = await runnerImport(fileURLToPath(new URL("./traffic-order-probe.ts", import.meta.url)), { root, configFile: false, logLevel: "warn" });
process.stdout.write(module.probe());
