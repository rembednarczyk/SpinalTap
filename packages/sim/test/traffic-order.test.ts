import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MAP_TRAFFIC_ROUTES_FILE } from "@seki/core";
import { trafficRoutes } from "../src/content/traffic-net";
import { routeDistrict } from "../src/content/traffic-rows";
import { TrafficLayers } from "../src/content/lublin/traffic-layers";
import type { TrafficTile } from "../src/content/lublin/traffic-pieces";
import { INDEX, load, read } from "./fixtures/tile-registry";
import { canonical, mainReaders, probePoints } from "./fixtures/traffic-main";

/*
 * The order the map tiles' `traffic` layers come in changes nothing the game reads (ADR-0115 B3c5c, step c2): three
 * processes, each with half the tiles in when the game's modules load and the rest coming after in its own order
 * (the index's, the reverse, every other), give one digest of the routes, the districts, the patrol cars' graph and the
 * readers of the lanes near a point, the digest of the net made from the whole city here (main). A process of its own
 * each (`fixtures/traffic-order-make.mjs`), so no module's state nor the slot on `globalThis` is shared between them.
 */

const MAKE = fileURLToPath(new URL("./fixtures/traffic-order-make.mjs", import.meta.url));

/** The digest the probe prints for `order`, in a node process of its own. */
const digestIn = (order: string): Promise<string> =>
  new Promise((done, fail) => {
    // No coverage of the test's process in the child: it would count the module runner's every block.
    const env = { ...process.env };
    delete env.NODE_V8_COVERAGE;
    execFile(process.execPath, [MAKE, order], { env, maxBuffer: 1 << 20 }, (e, out, err) => (e ? fail(new Error(`${order}: ${err || e.message}`)) : done(out)));
  });

describe("the traffic's net over the map tiles, whatever order they come in (ADR-0115 B3c5c2)", () => {
  it("gives one digest in three processes and three orders, the one of the net made from the whole city", async () => {
    const runs = Promise.all(["index", "reverse", "interleave"].map(digestIn));
    const layers = new Map(INDEX.tiles.map((t) => [t.id, load(t.id, "traffic")] as const));
    const routes = trafficRoutes();
    const main = mainReaders(routes);
    // The graph as the tiles hold it: `laneGraph()`'s, to the bit (traffic-tiles.test.ts).
    const all = new TrafficLayers(INDEX, read(MAP_TRAFFIC_ROUTES_FILE), layers);
    const graph = all.reader.nodes.map((n, i) => [n, all.reader.out[i]]);
    const answers = probePoints([...layers.values()] as TrafficTile[]).map(([x, z]) => [main.byLane(x, z, 2.425), main.onCarLane(x, z), main.nearCarLane(x, z, 1.5)]);
    expect(answers.flat().filter(Boolean).length).toBeGreaterThan(1000);
    const want = createHash("sha256")
      .update(canonical([routes, routes.map(routeDistrict), graph, answers]))
      .digest("hex");
    expect(await runs).toEqual([want, want, want]);
  });
});
