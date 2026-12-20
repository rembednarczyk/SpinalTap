import { describe, expect, it } from "vitest";
import { type LublinChunkData } from "../src/content/lublin/types";
import { placedChains, turnsBack } from "../src/content/lublin/road-chains";
import { wayInto } from "../src/content/traffic-junctions";
import { turnsInto } from "../src/content/lane-graph-make";

/*
 * A one-way pair (G-1807): Bernardyńska's two carriageways from where it splits (583.2, -528.5) south of Miedziana to
 * Wyszyńskiego (635.3, -568.6), as `map:przelicz` cut them into the chunks of the cells down to z -600 (21cdd049): the
 * southbound w215236380 and w215236471 (on, w215632435, to Zamojska), the northbound w181172330, w215632441 and
 * w347398152 (and w215236483 from Wyszyńskiego further north). Each carriageway is a chain and a route of its own, the way
 * OSM drives it; where the two meet at Wyszyńskiego the southbound lane does not turn back into the northbound one.
 */

type Street = LublinChunkData["streets"][number];
const street = (kind: string, line: number[], lanes?: number): Street => ({ name: "Bernardyńska", kind, line, oneway: true, ...(lanes ? { lanes } : {}) }) as unknown as Street;
const chunk = (id: string, ...streets: Street[]): LublinChunkData => ({ id, district: "narutowicza", streets }) as unknown as LublinChunkData;
const PAIR = [
  chunk(
    "bernardynska-0-0",
    street("tertiary", [583.2, -528.5, 606.6, -568.1], 2),
    street("residential", [606.6, -568.1, 610, -568.8]),
    street("tertiary", [606.6, -568.1, 610, -573.7]),
    street("residential", [610, -547.8, 606.9, -545.9]),
    street("tertiary", [606.9, -545.9, 583.2, -528.5], 2),
  ),
  chunk(
    "bernardynska-1-0",
    street("tertiary", [635.3, -568.6, 613.3, -549.8]),
    street("residential", [610, -568.8, 617.2, -570.3, 635.3, -568.6]),
    street("residential", [634.5, -549.7, 623.5, -551.9, 613.3, -549.8]),
    street("tertiary", [610, -573.7, 625.4, -600]),
    street("residential", [613.3, -549.8, 610, -547.8]),
  ),
];
const SPLIT = [583.2, -528.5];
const WYSZYNSKIEGO = [635.3, -568.6];

/** A heading `deg` degrees left of due east. */
const heading = (deg: number) => ({ tx: Math.cos((deg * Math.PI) / 180), tz: Math.sin((deg * Math.PI) / 180) });

describe("a one-way pair's carriageways (G-1807)", () => {
  it("joins each carriageway into a chain of its own, the way OSM drives it, none turning back", () => {
    const chains = placedChains(PAIR);
    const from = (p: readonly number[]) => chains.find((c) => c.chain.points[0]![0] === p[0] && c.chain.points[0]![1] === p[1])!.chain.points;
    expect(from(SPLIT).at(-1)).toEqual(WYSZYNSKIEGO);
    expect(from(WYSZYNSKIEGO).at(-1)).toEqual(SPLIT);
    for (const { chain, members } of chains) {
      expect(members.every((m) => m.first < m.last), chain.id).toBe(true);
      const p = chain.points;
      for (let i = 2; i < p.length; i++) expect(turnsBack(p[i - 1]![0] - p[i - 2]![0], p[i - 1]![1] - p[i - 2]![1], p[i]![0] - p[i - 1]![0], p[i]![1] - p[i - 1]![1]), chain.id).toBe(false);
    }
  });

  it("does not turn the southbound lane's end into the northbound lane's start at Wyszyńskiego: a U-turn, not a junction", () => {
    // The lanes' headings there over the cells to z -600 (`trafficLanes`): bernardynska-0-0.6:1 ending, -0.9:0 starting.
    const end = { tx: 0.9956, tz: 0.0937 };
    const start = { tx: -0.7602, tz: 0.6497 };
    const pair = { street: "Bernardyńska" };
    expect(wayInto(pair, end, pair, start)).toBeNull();
    // Into another street as sharp a turn is one (a junction's left turn, `wayOf`).
    expect(wayInto(pair, end, { street: "Prymasa Stefana Wyszyńskiego" }, start)).toBe("left");
  });

  it("drives on into its own street's lane up to a turn of 100 degrees, no sharper", () => {
    const own = { street: "Bernardyńska" };
    expect(wayInto(own, heading(0), own, heading(98))).toBe("left");
    expect(wayInto(own, heading(0), own, heading(-98))).toBe("right");
    expect(wayInto(own, heading(0), own, heading(102))).toBeNull();
    expect(wayInto(own, heading(0), own, heading(-102))).toBeNull();
    expect(wayInto(own, heading(0), { street: "Miedziana" }, heading(102))).toBe("left");
  });
});

describe("the patrols' lane graph at a one-way pair's end (G-1807)", () => {
  const own = { street: "Bernardyńska" };

  it("links no lane's end into the other carriageway of its own street: a U-turn, not a junction", () => {
    // Bernardyńska southbound (zamojska-0-1.7:1) by Wyszyńskiego (623, -568), into the northbound lane's start (.5:0),
    // cos -0.696 over the cells of Zamojska (`makeLaneGraph`): just above `OPPOSITE_COS`, linked before G-1807.
    const end = { tx: 0.9956, tz: 0.0939 };
    const start = { tx: -0.7602, tz: 0.6497 };
    expect(turnsInto(own, end, own, start, true)).toBe(false);
    // Into another street as sharp a turn is a junction's left turn.
    expect(turnsInto(own, end, { street: "Prymasa Stefana Wyszyńskiego" }, start, true)).toBe(true);
  });

  it("turns into its own street up to 100 degrees, no sharper, as its chain and the traffic's lanes go on", () => {
    expect(turnsInto(own, heading(0), own, heading(98), true)).toBe(true);
    expect(turnsInto(own, heading(0), own, heading(-98), true)).toBe(true);
    expect(turnsInto(own, heading(0), own, heading(102), true)).toBe(false);
    expect(turnsInto(own, heading(0), own, heading(-102), true)).toBe(false);
  });

  it("turns into another street up to the way back (cos -0.7), side by side only at a lane's end", () => {
    const other = { street: "Miedziana" };
    const back = (Math.acos(-0.7) * 180) / Math.PI;
    expect(turnsInto(own, heading(0), other, heading(back - 1), false)).toBe(true);
    expect(turnsInto(own, heading(0), other, heading(back + 1), false)).toBe(false);
    expect(turnsInto(own, heading(0), other, heading(20), false)).toBe(false);
    expect(turnsInto(own, heading(0), other, heading(20), true)).toBe(true);
    expect(turnsInto(own, heading(0), other, heading(40), false)).toBe(true);
  });
});
