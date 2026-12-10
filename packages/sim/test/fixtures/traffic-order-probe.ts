// First: the slot filled with half the tiles' layers before the game's modules below load.
import { LAYERS, NET, REST } from "./traffic-order-net";
import { createHash } from "node:crypto";
import type { TrafficTile } from "../../src/content/lublin/traffic-pieces";
import { TRAFFIC_ROUTES } from "../../src/content/traffic";
import { byLane } from "../../src/content/parked-cars";
import { onCarLane } from "../../src/content/crowd";
import { nearCarLane } from "../../src/content/barrier-room";
import { canonical, probePoints } from "./traffic-main";

/**
 * The traffic's net the game reads with the map tiles' `traffic` layers coming in an order (ADR-0115 B3c5c2): half of
 * them at the start (`traffic-order-net.ts`), the game's modules loaded over those (their routes ghosts), the readers
 * of the lanes asked, the rest coming in; then the digest of what the game reads. Loaded by `traffic-order-make.mjs`
 * in a process of its own, so no state of a module or of `globalThis` is shared between the orders.
 */
export const probe = (): string => {
  const points = probePoints([...LAYERS.values()] as TrafficTile[]);
  // Asked with half the tiles in: the answers near the tiles in are made, and kept, before the rest come.
  for (const [x, z] of points) {
    try {
      byLane(x, z, 2.425);
      onCarLane(x, z);
      nearCarLane(x, z, 1.5);
    } catch {
      // A tile it needs is not in yet.
    }
  }
  for (const id of REST) NET.enter(id, LAYERS.get(id));
  const graph = NET.reader.nodes.map((n, i) => [n, NET.reader.out[i]]);
  const answers = points.map(([x, z]) => [byLane(x, z, 2.425), onCarLane(x, z), nearCarLane(x, z, 1.5)]);
  return createHash("sha256")
    .update(canonical([TRAFFIC_ROUTES, NET.reader.districts, graph, answers]))
    .digest("hex");
};
