import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALCHEMIA_GRIDS } from "../src/content/alchemia/grids";
import { TRASA_FACADE, trasaFacadeOfMap } from "../src/content/kanal-underground";
import { MAP_CHUNKS, SITE_HEIGHTS, rawHeight } from "../src/content/lublin/sites";
import { METRO_ENTRANCE_SITES } from "../src/content/metro";
import { metroGroundOfMap } from "../src/content/metro-ground";
import { METRO_GROUND_TABLE } from "../src/content/metro-ground.generated";
import { metroGroundTable } from "./fixtures/metro-ground-table";

/*
 * What the content baked of the map's terrain so its modules load without the tiles (ADR-0115 B3c5c3b, the curator's
 * W6): the heights the places stand on and the grids Alchemia's pads lie on are the tiles' own. An import that
 * changes one fails here, naming it, instead of shaping the terrain off the map's.
 */

const cm = (y: number): number => Math.round(y * 100) / 100;

describe("the terrain the content baked (ADR-0115 B3c5c3b)", () => {
  it("has the map's own height, to 1 cm, at each place's point", () => {
    for (const [name, p] of Object.entries(SITE_HEIGHTS)) expect(cm(rawHeight(p.x, p.z)), `SITE_HEIGHTS.${name} (lublin/sites.ts)`).toBe(p.y);
  });

  it("has the Trybunał's facade where Trasa Podziemna's vestibule meets it, as the map's outline gives it (B3c6a)", () => {
    expect(trasaFacadeOfMap(), "TRASA_FACADE (kanal-underground.ts)").toEqual(TRASA_FACADE);
  });

  it("has the tiles' grid of each chunk under Alchemia's pads", () => {
    for (const [id, g] of Object.entries(ALCHEMIA_GRIDS)) {
      const t = MAP_CHUNKS.find((c) => c.id === id)?.terrain;
      expect(t && { originX: t.originX, originZ: t.originZ, cell: t.cell }, `ALCHEMIA_GRIDS["${id}"] (alchemia/grids.ts)`).toEqual(g);
    }
  });
});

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
