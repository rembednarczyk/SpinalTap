import { describe, expect, it } from "vitest";
import { ALCHEMIA_GRIDS } from "../src/content/alchemia/grids";
import { TRASA_FACADE, trasaFacadeOfMap } from "../src/content/kanal-underground";
import { MAP_CHUNKS, SITE_HEIGHTS, rawHeight } from "../src/content/lublin/sites";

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
