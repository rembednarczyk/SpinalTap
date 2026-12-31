import { afterEach, describe, expect, it } from "vitest";
import { VAN_LINES } from "../src/content/lublin/van-lines.generated";
import { type VanTable, heldVanRow, setVanTable, vanTable } from "../src/content/lublin/van-slot";
import { vanRoutes, vanStreets, trafficLanes } from "../src/content/traffic-net";
import { vanRowOf } from "../src/content/van-room";

/*
 * The table of the delivery vans' lines `pnpm osm:props` writes (G-2224, `van-slot.ts`): the lines the code lays down the
 * pedestrian streets as they are now. Fails after a change of the streets, of what stands on them or of the lines' code:
 * run `pnpm map:przelicz --od osm:props` and commit the table.
 */

const STREETS = vanStreets();
const committed = vanTable();
afterEach(() => setVanTable(committed));

describe("the table of the vans' lines (G-2224)", () => {
  it("is in, a row for every pedestrian street a van drives down", () => {
    expect(committed).toEqual(VAN_LINES);
    expect(STREETS.length).toBeGreaterThan(15);
    expect(Object.keys(VAN_LINES)).toEqual(STREETS.map((r) => r.id));
  });

  it.each(STREETS.map((r) => [r.id, r] as const))("holds the lines laid now down %s, to the bit", (id, r) => {
    expect(VAN_LINES[id]).toEqual(vanRowOf(r.points));
  });

  it("is what the net's lanes are made of", () => {
    const lanes = new Map(trafficLanes().map((r) => [r.id, r.points]));
    for (const r of STREETS) for (const way of vanRoutes(r, VAN_LINES[r.id]!.ways)) expect(lanes.get(way.id), way.id).toEqual(way.points);
  });
});

describe("a row of the vans' table", () => {
  const AXIS: [number, number][] = [[0, 0], [0, 60], [30, 60]];
  const row = { axis: AXIS, ways: [] };
  it("is read for the axis it was laid along and no other", () => {
    setVanTable({ "Wąska#1:d": row } satisfies VanTable);
    expect(heldVanRow("Wąska#1:d", AXIS.map((p) => [...p] as const))).toBe(row);
    expect(heldVanRow("Inna#1:d", AXIS)).toBeUndefined();
    expect(heldVanRow("Wąska#1:d", AXIS.slice(0, 2))).toBeUndefined();
    expect(heldVanRow("Wąska#1:d", [[0, 0], [0, 60], [30.001, 60]])).toBeUndefined();
    expect(heldVanRow("Wąska#1:d", [[0, 0], [0, 60], [30, 60.001]])).toBeUndefined();
  });
  it("is none with no table in: the import lays the lines itself", () => {
    setVanTable(undefined);
    expect(heldVanRow("Wąska#1:d", AXIS)).toBeUndefined();
  });
});
