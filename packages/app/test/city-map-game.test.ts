import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { NABRZEZE, START } from "../../sim/test/fixtures/tile-registry";
import { buildCityMap } from "../src/city-map";
import { cityMapCleared, cityMapGame, cityMapInteriors } from "../src/city-map-game";
import { clearedFromContent, gameLayerFromContent, gameLayerTable, interiorLabelsFromContent } from "./fixtures/city-map-game";
import { shutRing } from "./fixtures/ring-ghosts";

/*
 * The city map's game layer baked (ADR-0115 B3c5c3a, the curator's condition W5a before B3c5c3): the
 * table is what the game's scenes give over the whole city's content, and the map of the whole city is
 * made with the content of the tiles round the player only, equal to the map the content gives. Since
 * B3c5c3b (W6) the table holds the interiors' names and the buildings the set pieces clear as well, and
 * the modules load over those tiles with the ghosts shut from the start (`import-over-ring.test.ts`).
 * `CITY_MAP_BAKE=write` (`pnpm map:bake`) writes the table again.
 */

const TABLE = new URL("../src/city-map-game.generated.ts", import.meta.url);
const WRITE = process.env.CITY_MAP_BAKE === "write";

/** The chunks whose ground the game layer reads: the decks under the scenes on Krakowskie and in the Old Town, the car wash's paving. */
const UNDER_SCENES = ["krakowskie-1-0", "krakowskie-2-0", "krakowskie-2-1", "stare-miasto-1-0"];

describe("the city map's game layer, baked (ADR-0115 B3c5c3a)", () => {
  it("is the table the game's scenes give over the whole city's content", () => {
    const layer = gameLayerFromContent();
    const interiors = interiorLabelsFromContent();
    const cleared = clearedFromContent();
    const text = gameLayerTable(layer, interiors, cleared);
    if (WRITE) writeFileSync(TABLE, text);
    expect(readFileSync(TABLE, "utf8"), "the scenes and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (!WRITE) expect(cityMapGame()).toEqual(layer);
    if (!WRITE) expect(cityMapInteriors()).toEqual(interiors);
    if (!WRITE) expect(cityMapCleared()).toEqual(new Set(cleared.map(([c, i]) => `${c}/${i}`)));
    expect(cleared.length).toBeGreaterThan(0);
    expect(interiors.length).toBeGreaterThan(5);
    expect(layer.decks?.length).toBeGreaterThan(20);
    expect(layer.blocks.length).toBeGreaterThan(100);
  });

  // Round the quay the scenes' chunks are ghosts; round the start the quay's, W-3's and its interiors'.
  it.each([
    ["the quay", NABRZEZE, UNDER_SCENES],
    ["the start", START, ["nabrzeze-0-0", "nabrzeze-1-1"]],
  ])("makes the whole city's map over the tiles round %s, the modules loaded with the ghosts shut, as their content does", async (_, at, off) => {
    const { blocks, streets, decks, links, water } = gameLayerFromContent();
    const whole = { ...buildCityMap(), blocks, streets, decks, links, water };
    const city = lublinTables();
    // No window: the ghosts are shut while the modules load too (W6), and every read of one is kept.
    const ring = shutRing(at);
    for (const id of off) expect(ring.out.has(id), id).toBe(true);
    setLublinTables(ring.tables);
    vi.resetModules();
    try {
      const overRing = await import("../src/city-map");
      expect(overRing.buildCityMap()).toEqual(whole);
    } finally {
      setLublinTables(city);
      vi.resetModules();
    }
    expect(ring.reads).toEqual([]);
  });
});
