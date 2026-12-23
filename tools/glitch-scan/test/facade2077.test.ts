import { describe, expect, it } from "vitest";
import { facade2077Boxes } from "../../../packages/engine/src/renderer/mapcity/facade2077/boxes";
import { clinicCell } from "../../../packages/engine/test/facade2077-fixture";
import { GAME_PROPS, WORLD_STREET_PROPS } from "../../../packages/sim/src/content/street-props";
import { type Piece, boxSolid, doorFrameSolids, piecesInSolids, platePiece, wallFurniturePieces } from "./facade-solids";
import { scanProps } from "./patrol-mesh";
import { mapSignPlates, neonPlate } from "./sign-cornice";

/**
 * The fronts of 2077 (ADR-0143, P3a) by the scan's own measure (G-1672): what hangs on the fourteen tenements' walls
 * as the game bakes it (models of the props files too), sampled every 5 cm, in none of the pieces built on them.
 */

const near = (x: number, z: number): boolean => x > 230 && x < 400 && z > -140 && z < -40;
const pieces = (): Piece[] => {
  const { frames } = clinicCell();
  const items = Object.values(WORLD_STREET_PROPS).flat().filter((i) => near(i.x, i.z));
  return [...GAME_PROPS.flatMap((p) => neonPlate(p) ?? []), ...mapSignPlates(frames, (i) => `building ${i}`, () => 0)].map(platePiece).filter((p) => near(p.mid[0], p.mid[2])).concat(wallFurniturePieces(items, scanProps()));
};
const solids = () => clinicCell().fronts.flatMap(({ d, f }) => facade2077Boxes(f, clinicCell().over).map((b) => boxSolid({ ...b, building: d.id })));

describe("what hangs on the walls of the fronts of 2077 (ADR-0143, P3a)", () => {
  it("is cut by none of their pieces", { timeout: 20_000 }, () => {
    const all = pieces();
    // The house numbers and the shops' boards are in the sample.
    for (const what of ["house-plate", "kind"]) expect(all.some((p) => p.what.includes(what)), what).toBe(true);
    expect(piecesInSolids(all, solids(), clinicCell().frames.map((f) => f.b.ring))).toEqual([]);
  });

  it("finds one that is: a board drawn through a balcony", () => {
    const balcony = clinicCell().fronts.flatMap(({ f }) => facade2077Boxes(f, clinicCell().over)).find((b) => b.part === "balcony" && b.h > 0.1)!;
    const { x, y, z } = balcony.c;
    const board = platePiece({ what: "board", a: [x - 0.5, y - 0.5, z], b: [x + 0.5, y - 0.5, z], d: [x - 0.5, y + 0.5, z] });
    expect(piecesInSolids([board], solids(), []).map((h) => h.part)).toEqual(["balcony"]);
  });

  it("the doors of the street keep their surrounds clear", () => {
    const doors = doorFrameSolids(Object.values(WORLD_STREET_PROPS).flat().filter((i) => near(i.x, i.z)));
    expect(doors.length).toBeGreaterThan(20);
    const middles = doors.map((b) => ({ what: b.part, mid: [b.c.x, b.c.y, b.c.z] as const, points: Float64Array.from([b.c.x, b.c.y, b.c.z]) }));
    expect(piecesInSolids(middles, solids(), [])).toEqual([]);
  });
});
