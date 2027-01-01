import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as Junctions from "../src/content/traffic-junctions";
import { makeLaneGraph } from "../src/content/lane-graph-make";
import { LINE_ROOM } from "../src/content/lane-room";
import { TRAFFIC_ROUTES } from "../src/content/traffic";

/*
 * The arcs of the patrol cars' graph are each made once a meeting of two routes (G-2324): asked again for less room, or
 * with none free of the parked cars, the same arcs were made and laid on the carriageway up to three times over.
 */
const asked: string[] = [];
vi.mock("../src/content/traffic-junctions", async (load) => {
  const real = await load<typeof Junctions>();
  return { ...real, bezier: (...a: Parameters<typeof real.bezier>) => (asked.push(JSON.stringify(a)), real.bezier(...a)) };
});

/** Two streets of the city that turn into each other: the first pair the graph links. */
const pair = (() => {
  const g = makeLaneGraph(TRAFFIC_ROUTES.slice(0, 12), () => true);
  const n = g.out.findIndex((es) => es.some((e) => e.arc));
  const [from, to] = [g.nodes[n]!.route, g.nodes[g.out[n]!.find((e) => e.arc)!.to]!.route];
  // Without where they run on: the two alone.
  return [from, to].map((i) => ({ ...TRAFFIC_ROUTES[i]!, then: undefined })) as unknown as typeof TRAFFIC_ROUTES;
})();

describe("the arcs of the patrol cars' graph", () => {
  beforeEach(() => void (asked.length = 0));

  it("are made once each, with a parked car by every one of them too", () => {
    const rooms = new Set<number>();
    const g = makeLaneGraph(pair, (_x, _z, room) => (rooms.add(room), room === 0));
    // Asked for room for a car by, for half a car, and for none: three times the same arcs.
    expect(rooms.size).toBe(3);
    expect(g.out.flat().some((e) => e.arc)).toBe(false);
    expect(asked.length).toBeGreaterThan(20);
    expect(asked.length).toBe(new Set(asked).size);
  });

  it("are laid by a parked car with half a car.s room where there is no more", () => {
    const wide = makeLaneGraph(pair, () => true).out.flat().filter((e) => e.arc);
    const tight = makeLaneGraph(pair, (_x, _z, room) => room < LINE_ROOM).out.flat().filter((e) => e.arc);
    expect(wide.length).toBeGreaterThan(0);
    expect(tight.length).toBeGreaterThanOrEqual(wide.length);
  });
});
