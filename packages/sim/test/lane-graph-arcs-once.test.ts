import { describe, expect, it } from "vitest";
import { type Turn, firstClear, makeLaneGraph } from "../src/content/lane-graph-make";
import { HALF_CAR, LINE_ROOM } from "../src/content/lane-room";
import { TRAFFIC_ROUTES } from "../src/content/traffic";

/*
 * The arcs of the patrol cars' graph are each made once a meeting of two routes (G-2324): asked again for less room, or
 * with none free of the parked cars, the same arcs were made and laid on the carriageway up to three times over.
 */

/** Two streets of the city that turn into each other: the first pair the graph links. */
const pair = (() => {
  const g = makeLaneGraph(TRAFFIC_ROUTES.slice(0, 12), () => true);
  const n = g.out.findIndex((es) => es.some((e) => e.arc));
  const [from, to] = [g.nodes[n]!.route, g.nodes[g.out[n]!.find((e) => e.arc)!.to]!.route];
  // Without where they run on: the two alone.
  return [from, to].map((i) => ({ ...TRAFFIC_ROUTES[i]!, then: undefined })) as unknown as typeof TRAFFIC_ROUTES;
})();

const arcsOf = (g: ReturnType<typeof makeLaneGraph>) => g.out.flat().filter((e) => e.arc);

/** Three arcs on lane 0's carriageway, and how many of them have been made. */
const three = () => {
  const made = { n: 0 };
  const arcs = (function* (): Generator<Turn> {
    for (const s of [1, 2, 3]) yield (made.n++, { s, t: 0, arc: TRAFFIC_ROUTES[0]!.points.slice(0, 2), length: 4 });
  })();
  return { made, arcs };
};

describe("the arcs of the patrol cars' graph", () => {
  it("are made once each, however often they are asked for, and no more of them than it takes", () => {
    const { made, arcs } = three();
    const probed: number[] = [];
    // By the cars: none free with room for a car by, the first with half a car's.
    const of = firstClear(arcs, (_x, _z, room) => (probed.push(room), room < LINE_ROOM));
    expect(of(HALF_CAR)?.s).toBe(1);
    expect(made.n).toBe(1);
    expect(of(LINE_ROOM)).toBeNull();
    expect(made.n).toBe(3);
    expect([of(LINE_ROOM), of(HALF_CAR)?.s, of(0)?.s]).toEqual([null, 1, 1]);
    expect(made.n).toBe(3);
    expect(new Set(probed)).toEqual(new Set([HALF_CAR, LINE_ROOM, 0]));
  });

  it("are laid by a parked car with half a car's room where there is no more, and by one with none at all nowhere", () => {
    const wide = arcsOf(makeLaneGraph(pair, () => true));
    const tight = arcsOf(makeLaneGraph(pair, (_x, _z, room) => room < LINE_ROOM));
    expect(wide.length).toBeGreaterThan(0);
    expect(tight.length).toBeGreaterThanOrEqual(wide.length);
    expect(arcsOf(makeLaneGraph(pair, (_x, _z, room) => room === 0))).toEqual([]);
  });
});
