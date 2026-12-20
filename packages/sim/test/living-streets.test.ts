import { describe, expect, it } from "vitest";
import { type LublinChunkData } from "../src/content/lublin/types";
import { piecesOf } from "../src/content/lublin/road-chains";
import { TRAFFIC_ROUTES, TRAFFIC_ROWS } from "../src/content/traffic";
import { LIVING_SPEED, livingLane } from "../src/content/traffic-living";
import { LINK_SPEED, drivable } from "../src/content/lane-graph";
import { type BeatRow, beatsOf } from "../src/content/police-reach";
import { laneGraph } from "../src/world/police-lanes";
import { ROAD_CHAINS } from "../src/content/lublin/roads";

/*
 * Cars and patrols on the living streets (strefa zamieszkania) and on Królewska, by the user's decision of 20.12 (G-1752):
 * at most 20 km/h (art. 20 ust. 2 PoRD), the walkers going first (art. 11 ust. 4), none where the map closes the way to cars.
 */

type Street = LublinChunkData["streets"][number];
const chunk = (district: LublinChunkData["district"], ...streets: Partial<Street>[]): LublinChunkData =>
  ({ id: "c-0-0", district, streets: streets.map((s) => ({ name: "Kozia", kind: "living_street", line: [0, 0, 50, 0], ...s })) }) as unknown as LublinChunkData;
const uses = (c: LublinChunkData) => piecesOf(c).map((p) => `${p.name}:${p.use}`);
/** The routes a route's row links on into, as the net carries them past `TrafficRow`'s type. */
const linksOf = (i: number): readonly number[] => (TRAFFIC_ROWS[i] as { links?: readonly number[] }).links ?? [];

describe("the living streets' traffic (G-1752)", () => {
  it("drives a living street's cars outside the Old Town, Królewska's in it; the deptak, a closed one and the Old Town's side streets keep their vans", () => {
    expect(uses(chunk("shinsekai-7", { name: "Bernardyńska" }, { name: "Kozia", carFree: true }, { name: "Jana Gilasa", kind: "pedestrian" }))).toEqual([
      "Bernardyńska:cars",
      "Kozia:deliveries",
      "Jana Gilasa:deliveries",
    ]);
    expect(uses(chunk("narutowicza", { name: "Dolna Panny Marii" }))).toEqual(["Dolna Panny Marii:cars"]);
    expect(uses(chunk("kanal", { name: "Olejna" }, { name: "Królewska", kind: "residential" }, { name: "Grodzka", kind: "residential" }))).toEqual([
      "Olejna:deliveries",
      "Królewska:cars",
      "Grodzka:deliveries",
    ]);
  });

  it("drives Wyszyńskiego's cars in the Old Town, to the node of Królewska and Podwale; Podwale keeps its vans (G-1752, step 2)", () => {
    expect(uses(chunk("kanal", { name: "Prymasa Stefana Wyszyńskiego", kind: "residential" }, { name: "Podwale", kind: "residential" }))).toEqual([
      "Prymasa Stefana Wyszyńskiego:cars",
      "Podwale:deliveries",
    ]);
    // On the map: a car (and a patrol) drives from Wyszyńskiego onto Królewska and from Królewska onto Wyszyńskiego, on
    // one route through the node or from one route's end into another's.
    const W = "Prymasa Stefana Wyszyńskiego";
    const lanes = (r: (typeof TRAFFIC_ROUTES)[number]) => r.id.split(/[>~+]/).map((lane) => lane.split("#")[0]!);
    const cars = TRAFFIC_ROUTES.flatMap((r, i) => (r.use === "cars" ? [i] : []));
    const drives = (from: string, to: string) =>
      cars.some((i) => {
        const ls = lanes(TRAFFIC_ROUTES[i]!);
        if (ls.some((l, k) => l === from && ls[k + 1] === to)) return true;
        return ls.at(-1) === from && linksOf(i).some((j) => lanes(TRAFFIC_ROUTES[j]!)[0] === to);
      });
    expect(drives(W, "Królewska")).toBe(true);
    expect(drives("Królewska", W)).toBe(true);
    const g = laneGraph();
    const wysz = cars.filter((i) => lanes(TRAFFIC_ROUTES[i]!).includes(W));
    expect(wysz.some((i) => g.routes.includes(i))).toBe(true);
    // Its 20 m in the Old Town join its street's chain past the Old Town's edge, of Bernardyńska's district (narutowicza).
    const chains = ROAD_CHAINS.filter((c) => c.name === W && c.use === "cars");
    expect(chains.length).toBeGreaterThan(0);
    for (const c of chains) expect(c.district, c.id).toBe("narutowicza");
  });

  it("joins a living street's pieces only with each other: a chain drives at its first piece's kind", () => {
    const keys = piecesOf(chunk("shinsekai-7", { name: "Stanisława Staszica" }, { name: "Stanisława Staszica", kind: "residential", line: [50, 0, 90, 0] })).map((p) => p.key);
    expect(new Set(keys).size).toBe(2);
  });

  it("drives the living streets' lanes as routes of their own, under 20 km/h when hurrying, not slower than a turn", () => {
    const living = TRAFFIC_ROUTES.filter(livingLane);
    // Dolna Panny Marii's living street since the cells south of Krakowskie (narutowicza-1-0, -2-0, ADR-0114, 20.12).
    expect(new Set(living.map((r) => r.street))).toEqual(new Set(["Walerego Wróblewskiego", "Zielona", "Bernardyńska", "Zamkowa", "Dolna Panny Marii"]));
    for (const r of living) {
      // One street's lanes only (turned round at a dead end), never joined to another street's route.
      expect(new Set(r.id.split(/[>+~]/).map((lane) => lane.split("#")[0])), r.id).toEqual(new Set([r.street]));
      expect(r.use, r.id).toBe("cars");
      // A car hurrying after its timetable drives at most 1.3 times the route's speed (`HURRY`).
      expect(r.speed * 1.3, r.id).toBeLessThanOrEqual(20 / 3.6);
      expect(r.speed, r.id).toBeGreaterThan(LINK_SPEED - 0.05);
    }
    expect(LIVING_SPEED * 1.3).toBeLessThanOrEqual(20 / 3.6);
    expect(LIVING_SPEED).toBeGreaterThanOrEqual(LINK_SPEED);
    // No car on Kozia (`motor_vehicle=no`, `access=delivery`; its 57 m are too short for a van's lane), Świętoduska keeps its pace past Staszica.
    expect(TRAFFIC_ROUTES.filter((r) => r.street === "Kozia" && r.use !== "deliveries")).toEqual([]);
    for (const r of TRAFFIC_ROUTES.filter((q) => q.street === "Świętoduska" && q.use === "cars")) expect(r.speed, r.id).toBeGreaterThan(7);
  });

  it("lets a patrol on a call drive a living street, linked into the city's lanes both ways", () => {
    const g = laneGraph();
    for (const street of ["Walerego Wróblewskiego", "Bernardyńska", "Zielona"]) {
      const lanes = TRAFFIC_ROUTES.flatMap((r, i) => (r.street === street && livingLane(r) ? [i] : []));
      expect(lanes.length, street).toBeGreaterThan(0);
      for (const i of lanes) {
        expect(drivable(TRAFFIC_ROUTES[i]!), street).toBe(true);
        expect(g.routes.includes(i), street).toBe(true);
        // Out of it into another route, and from another into it.
        expect(linksOf(i).some((j) => j !== i), street).toBe(true);
        expect(TRAFFIC_ROWS.some((_, j) => j !== i && linksOf(j).includes(i)), street).toBe(true);
      }
    }
  });

  it("keeps no beat on a lane at a living street's pace, one a hair faster may be one", () => {
    const row = (street: string, speed: number): BeatRow => ({ use: "cars", length: 300, speed, street });
    const beats = (speed: number) => beatsOf([row("Zamkowa", speed)], () => "targ", () => true).length;
    expect(beats(LIVING_SPEED)).toBe(0);
    expect(beats(LIVING_SPEED - 0.01)).toBe(0);
    expect(beats(LIVING_SPEED + 0.01)).toBe(1);
    expect(beats(8)).toBe(1);
  });
});
