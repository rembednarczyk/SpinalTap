import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { METRO_ENTRANCE_SITES } from "../src/content/metro";
import { metroGroundOfMap } from "../src/content/metro-ground";
import { METRO_GROUND_TABLE } from "../src/content/metro-ground.generated";
import { metroGroundTable } from "./fixtures/metro-ground-table";

/*
 * The terrain under the metro's entrances, baked (ADR-0115 B3c6a): the table is what the map's terrain gives under each
 * entrance of the plan, so the entrances are built as they were from the terrain, and without the chunks under them.
 * `CITY_MAP_BAKE=write` (`pnpm map:bake`) writes the table again.
 */

const TABLE = new URL("../src/content/metro-ground.generated.ts", import.meta.url);
const WRITE = process.env.CITY_MAP_BAKE === "write";

describe("the terrain under the metro's entrances, baked (ADR-0115 B3c6a)", () => {
  it("is the table the terrain under the entrances on the map gives", () => {
    const text = metroGroundTable(metroGroundOfMap());
    if (WRITE) writeFileSync(TABLE, text);
    expect(readFileSync(TABLE, "utf8"), "the map's terrain and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (WRITE) return;
    // One row an entrance, with the platform's terrain where it has a platform.
    expect(Object.keys(METRO_GROUND_TABLE)).toEqual(METRO_ENTRANCE_SITES.map((e) => `${e.station} ${e.label}`));
    for (const e of METRO_ENTRANCE_SITES) expect(METRO_GROUND_TABLE[`${e.station} ${e.label}`]!.over !== undefined, `${e.station} ${e.label}`).toBe(e.platform !== null);
  });
});
