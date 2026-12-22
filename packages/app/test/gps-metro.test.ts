import { describe, expect, it } from "vitest";
import { PLAYER_SPAWN, RYNEK_FRONTS, W3_ASSEMBLY } from "@seki/sim";
import { createGpsTracker } from "../src/gps/gps-tracker";
import { METRO_STOPS, gpsRouteSteps } from "../src/gps/metro-route";
import { finish, findRoute } from "../src/gps/route";
import { BLOCKED, type PageState, WALK, type WalkGrid } from "../src/gps/walk-grid";
import { cityWalkGrid } from "../src/gps/walk-pages";

/*
 * The GPS route across the map's islands (ADR-0106 stage 2): the docks (Nabrzeże and W-3) have no way on foot from
 * the rest of Lublin, so the route walks to the nearest station, rides the metro and walks on from Nabrzeże
 * Bystrzycy. A route within one island is the walk of stage 1 as it was.
 */

const RYNEK = RYNEK_FRONTS.karaoke;
const SPAWN = { x: PLAYER_SPAWN.position.x, z: PLAYER_SPAWN.position.z };
/** On the quay before the Tessen yard, east of the station. */
const QUAY = { x: 2560, z: 380 };
/** In W-3's assembly hall: the route ends at the open cell nearest to it outside. */
const W3 = { x: (W3_ASSEMBLY.minX + W3_ASSEMBLY.maxX) / 2, z: (W3_ASSEMBLY.minZ + W3_ASSEMBLY.maxZ) / 2 };
/** By Plac Litewski's entrance, across the old town from the Rynek. */
const LITEWSKI = { x: 90, z: 10 };

const stop = (id: string) => METRO_STOPS.find((s) => s.station === id)!;
const pathLength = (pts: readonly number[]): number => {
  let l = 0;
  for (let k = 2; k + 1 < pts.length; k += 2) l += Math.hypot((pts[k] as number) - (pts[k - 2] as number), (pts[k + 1] as number) - (pts[k - 1] as number));
  return l;
};
const near = (pts: readonly number[], at: number, p: { x: number; z: number }) => Math.hypot((pts[at] as number) - p.x, (pts[at + 1] as number) - p.z);

describe("the GPS route to the docks through the metro (ADR-0106 stage 2)", () => {
  it.each([
    ["the quay", QUAY],
    ["W-3's hall", W3],
  ])("walks from the Rynek to Brama Krakowska, rides to Nabrzeże Bystrzycy and walks on to %s", (_, goal) => {
    const g = cityWalkGrid();
    // Before: no way on foot.
    expect(findRoute(g, RYNEK, goal)).toBeNull();
    const r = finish(gpsRouteSteps(g, RYNEK, goal));
    expect(r?.metro?.board.station).toBe("kanal");
    expect(r?.metro?.board.name).toBe("Brama Krakowska");
    expect(r?.metro?.alight.station).toBe("doki");
    expect(r?.metro?.alight.name).toBe("Nabrzeże Bystrzycy");
    const { points, metro } = r!;
    // The walk from the player to the station's entrance (its pavilion's nearest open cell).
    expect(points.slice(0, 2)).toEqual([RYNEK.x, RYNEK.z]);
    expect(near(points, points.length - 2, metro!.board)).toBeLessThan(8);
    // The walk from the station got off at to the goal (W-3's hall: by its wall outside).
    expect(near(metro!.then, 0, metro!.alight)).toBeLessThan(8);
    expect(near(metro!.then, metro!.then.length - 2, goal)).toBeLessThan(goal === W3 ? 20 : 1);
    expect(r!.length).toBe(Math.round(pathLength(points)) + metro!.thenLength);
    expect(metro!.thenLength).toBe(Math.round(pathLength(metro!.then)));
  });

  it("leads within one island by the walk of stage 1, without a ride", () => {
    const g = cityWalkGrid();
    for (const [from, to] of [
      [SPAWN, RYNEK],
      [RYNEK, LITEWSKI],
      [QUAY, W3],
    ] as const) {
      const r = finish(gpsRouteSteps(g, from, to));
      expect(r).toEqual(findRoute(g, from, to));
      expect(r?.metro).toBeUndefined();
    }
  });

  it("finds no way without a station on the goal's island, or with only the one boarded at", () => {
    const g = cityWalkGrid();
    expect(finish(gpsRouteSteps(g, RYNEK, QUAY, METRO_STOPS.filter((s) => s.station !== "doki")))).toBeNull();
    // A station of the player's island with an entrance on the goal's too (none in Lublin): no ride from it to itself.
    const kanal = METRO_STOPS.filter((s) => s.station === "kanal");
    expect(finish(gpsRouteSteps(g, RYNEK, QUAY, [...kanal, { ...stop("kanal"), x: stop("doki").x, z: stop("doki").z }]))).toBeNull();
    expect(finish(gpsRouteSteps(g, RYNEK, QUAY, [...kanal, stop("doki")]))?.metro?.alight.station).toBe("doki");
    // Without a station on the player's island either.
    expect(finish(gpsRouteSteps(g, RYNEK, QUAY, METRO_STOPS.filter((s) => s.station === "doki")))).toBeNull();
  });

  it("boards at the nearest station of the player's own island, not at a nearer one off it", () => {
    // Three 20 × 10 m islands in a row, split by walls, with the areas the import labels.
    const [w, h] = [32, 5];
    const cost = new Uint8Array(w * h).map((_, i) => (i % w === 10 || i % w === 21 ? BLOCKED : WALK));
    const label = new Uint32Array(w * h).map((_, i) => (i % w < 10 ? 1 : i % w < 21 && i % w > 10 ? 2 : i % w > 21 ? 3 : 0));
    const g: WalkGrid = { minX: 0, minZ: 0, w, h, cost, need: (): PageState => "ready", areas: { label, count: 3 } };
    const stops = [
      { station: "shinsekai" as const, name: "Plac Litewski", x: 1, z: 5 },
      { station: "kanal" as const, name: "Brama Krakowska", x: 25, z: 5 },
      { station: "doki" as const, name: "Nabrzeże Bystrzycy", x: 47, z: 5 },
    ];
    const r = finish(gpsRouteSteps(g, { x: 17, z: 5 }, { x: 61, z: 5 }, stops));
    expect([r?.metro?.board.station, r?.metro?.alight.station]).toEqual(["shinsekai", "doki"]);
  });

  it("rides nowhere while the goal's island is unknown (a grid without the import's areas, one side labelled by a flood)", () => {
    // Two 20 × 10 m halves split by a wall, painted by page: a search that finds no way labels the start's half alone.
    const [w, h] = [21, 5];
    const cost = new Uint8Array(w * h).map((_, i) => (i % w === 10 ? BLOCKED : WALK));
    const g: WalkGrid = { minX: 0, minZ: 0, w, h, cost, need: (): PageState => "ready" };
    const stops = [
      { station: "kanal" as const, name: "Brama Krakowska", x: 3, z: 5 },
      { station: "doki" as const, name: "Nabrzeże Bystrzycy", x: 39, z: 5 },
    ];
    const [from, to] = [{ x: 1, z: 1 }, { x: 41, z: 1 }];
    expect(finish(gpsRouteSteps(g, from, to, stops))).toBeNull();
    // Now the start's half has its area and the goal's none: no guess at a station there.
    expect(finish(gpsRouteSteps(g, from, to, stops))).toBeNull();
  });

  it("shows the ride on the HUD's route, and searches again from a player off the walk to the station", () => {
    let searches = 0;
    const track = createGpsTracker(() => {
      searches++;
      return cityWalkGrid();
    });
    const goal = { ...QUAY, to: "waypoint" as const };
    const first = track(RYNEK, goal);
    expect(first?.metro?.from).toBe("Brama Krakowska");
    expect(first?.metro?.to).toBe("Nabrzeże Bystrzycy");
    // Both walks: to the station and from the one got off at.
    const walk = pathLength(first!.points);
    expect(first!.length).toBe(Math.round((walk + Math.round(pathLength(first!.metro!.then))) / 10) * 10);
    expect(first!.length).toBeGreaterThan(Math.round(walk / 10) * 10);
    expect(track(RYNEK, goal)).toBe(first);
    expect(searches).toBe(1);
    // At the transfer: by the station's entrance, the ride stays the same object.
    const end = first!.points.length - 2;
    const at = { x: first!.points[end] as number, z: first!.points[end + 1] as number };
    const there = track(at, goal);
    expect(searches).toBe(1);
    expect(there?.metro).toBe(first?.metro);
    expect(there!.length).toBeLessThan(first!.length);
    // On past the walk's end into the station: 5 m off it is still on it (`OFF_ROUTE` 6 m), 7 m off is not.
    const [px, pz] = [first!.points[end - 2] as number, first!.points[end - 1] as number];
    const d = Math.hypot(at.x - px, at.z - pz);
    const past = (m: number) => ({ x: at.x + ((at.x - px) * m) / d, z: at.z + ((at.z - pz) * m) / d });
    expect(track(past(5), goal)?.metro).toBe(first?.metro);
    expect(searches).toBe(1);
    track(past(7), goal);
    expect(searches).toBe(2);
    // Off the walk, by Plac Litewski: searched again, to the station nearest to her now.
    const strayed = track(LITEWSKI, goal);
    expect(searches).toBe(3);
    expect(strayed?.metro?.from).toBe("Plac Litewski");
    expect(strayed?.metro?.to).toBe("Nabrzeże Bystrzycy");
    expect(strayed?.points.slice(0, 2)).toEqual([LITEWSKI.x, LITEWSKI.z]);
    // Off the ride (out at Nabrzeże): on foot to the goal, no ride.
    const out = track(stop("doki"), goal);
    expect(searches).toBe(4);
    expect(out?.metro).toBeUndefined();
    expect(out?.points.slice(-2)).toEqual([QUAY.x, QUAY.z]);
  });
});
