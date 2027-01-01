import { describe, expect, it } from "vitest";
import { TRAFFIC_ROUTES, type TrafficRoute, pointAt } from "../src/content/traffic";
import { onCarriageway, deepInMap, swerve, tightest, wayOf } from "../src/content/traffic-junctions";
import { slice } from "../src/content/traffic-lane";

/**
 * A lane that ends at a street running on past it turns into that street's lane (G-2288): in her sight a car stood on its
 * end for good, Słowikowskiego's with a patrol behind it. Measured before: 53 ends of car lanes inside the map, none going on.
 */

const end = (r: TrafficRoute) => pointAt(r.points, r.length);
/** Where a route runs on into another street's middle. */
const runsOn = TRAFFIC_ROUTES.flatMap((r) => (r.then && r.then.s > 0 && r.arcs ? [{ r, then: r.then, o: TRAFFIC_ROUTES[r.then.route]!, arc: r.arcs.at(-1)! }] : []));
const turns = runsOn.filter(({ r, arc }) => r.turns?.at(-1)?.[0] === arc[0]);

describe("a car lane ending at a street that runs on past it (G-2288)", () => {
  it("Słowikowskiego's turns right into Szkolna at (881; 632)", () => {
    const r = TRAFFIC_ROUTES.find((o) => o.id.startsWith("Księdza Michała Słowikowskiego#") && Math.hypot(end(o).x - 881.35, end(o).z - 631.87) < 15)!;
    expect(r.then, r.id).toBeDefined();
    expect(TRAFFIC_ROUTES[r.then!.route]!.street).toBe("Szkolna");
    const at = r.arcs!.at(-1)![0];
    expect(Math.hypot(pointAt(r.points, at).x - 881.35, pointAt(r.points, at).z - 631.87)).toBeLessThan(3);
    expect(wayOf(pointAt(r.points, at), end(r))).toBe("right");
  });

  it("only the ends with no lane to turn into are left inside the map, each for its own reason", () => {
    const left = TRAFFIC_ROUTES.filter((r) => r.use === "cars" && !r.ring && !r.then && deepInMap(end(r).x, end(r).z)).map((r) => `${r.street} (${Math.round(end(r).x)}; ${Math.round(end(r).z)})`);
    expect(left.sort()).toEqual(
      [
        // A street with no lane on past its end: a pedestrian street or none of the game's ahead.
        "Kowalska (568; 160)",
        "Plac Zamkowy (740; 281)",
        "Podwale (760; -3)",
        "Wodopojna (349; -47)",
        "Wodopojna (353; -48)",
        "Zesłańców Sybiru (-94; 230)",
        "Łęczyńska (2659; 94)",
        // The street's lane lies over 12 m on: its end was set back from the junction's turns.
        "Kalinowszczyzna (2361; 431)",
        "Żołnierzy Niepodległej (-123; 49)",
        // No turn of 4 m and more fits on the carriageway.
        "Tadeusza Kościuszki (12; -189)",
        // A street lamp stands on the corner, in the turn's way (85.7; 307.3).
        "Niecała (84; 309)",
        // Alchemia's P-1: its cabins take the cars in.
        "Wacława Bajkowskiego (401; 27)",
      ].sort(),
    );
  });

  it("each turns along an arc of 4 m and more, bending one way, on the carriageway, and comes in heading the lane's way", () => {
    // 37 car lanes and Aleja Tysiąclecia's trolleybus line (G-2326).
    expect(turns.length).toBe(38);
    expect(turns.filter(({ r }) => r.use === "trolley").map(({ r }) => r.street)).toEqual(["Aleja Tysiąclecia"]);
    for (const { r, then, o, arc } of turns) {
      const pts = slice(r.points, arc[0], arc[1]);
      expect(arc[1], r.id).toBeCloseTo(r.length, 2);
      // The tiles hold the points to the centimetre: a hair under what the arc was made to.
      expect(tightest(pts), r.id).toBeGreaterThan(3.8);
      expect(swerve(pts), r.id).toBeLessThan(0.15);
      expect(onCarriageway(pts), r.id).toBe(true);
      const [e, p] = [end(r), pointAt(o.points, then.s)];
      expect(Math.hypot(e.x - p.x, e.z - p.z), r.id).toBeLessThan(0.05);
      expect(e.tx * p.tx + e.tz * p.tz, r.id).toBeGreaterThan(0.97);
      const [a, b] = [pointAt(r.points, arc[0] - 0.3), pointAt(r.points, arc[0] + 0.3)];
      expect(a.tx * b.tx + a.tz * b.tz, r.id).toBeGreaterThan(0.97);
      // It is a stretch of its own: no turn of its lane runs into it.
      for (const list of [r.turns!, r.arcs!]) for (let k = 1; k < list.length; k++) expect(list[k]![0], r.id).toBeGreaterThanOrEqual(list[k - 1]![1]);
      expect(o.length - then.s, r.id).toBeGreaterThanOrEqual(19);
    }
  });

  it("the avenue's lanes cut in two for their vehicles' ids run straight on into the next part, at the avenue's pace", () => {
    const avenue = runsOn.filter(({ r, arc }) => r.use === "cars" && r.turns?.at(-1)?.[0] !== arc[0]).map(({ r, o }) => `${r.id.split(">").at(-1)!.split("#")[0]} > ${o.street}`);
    expect(avenue.sort()).toEqual([
      "Aleja Solidarności > Aleja Tysiąclecia",
      "Aleja Solidarności > Aleja Tysiąclecia",
      "Aleja Tysiąclecia > Aleja Solidarności",
      "Aleja Tysiąclecia > Aleja Solidarności",
      "Aleja Władysława Andersa > Mełgiewska",
      "Aleja Władysława Andersa > Mełgiewska",
    ]);
  });
});
