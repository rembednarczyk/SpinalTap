import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { LublinChunkData } from "@seki/sim/lublin";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { INDEX, NABRZEZE, round } from "../../sim/test/fixtures/tile-registry";
import { buildCityMap } from "../src/city-map";
import { cityMapGame } from "../src/city-map-game";
import { gameLayerFromContent, gameLayerTable } from "./fixtures/city-map-game";

/*
 * The city map's game layer baked (ADR-0115 B3c5c3a, the curator's condition W5a before B3c5c3): the
 * table is what the game's scenes give over the whole city's content, and the map of the whole city is
 * made with the content of the tiles round the player only, equal to the map the content gives.
 * `CITY_MAP_BAKE=write` (`pnpm map:bake`) writes the table again.
 */

const TABLE = new URL("../src/city-map-game.generated.ts", import.meta.url);
const WRITE = process.env.CITY_MAP_BAKE === "write";

/** The chunks whose ground the game layer reads: the decks under the scenes on Krakowskie and in the Old Town, the car wash's paving. */
const UNDER_SCENES = ["krakowskie-1-0", "krakowskie-2-0", "krakowskie-2-1", "stare-miasto-1-0"];
const INDEX_KEYS = new Set(["id", "district", "bounds"]);
const tileOf = (chunk: string): string => INDEX.tiles.find((t) => t.chunks.some((c) => c.id === chunk))!.id;

describe("the city map's game layer, baked (ADR-0115 B3c5c3a)", () => {
  it("is the table the game's scenes give over the whole city's content", () => {
    const layer = gameLayerFromContent();
    const text = gameLayerTable(layer);
    if (WRITE) writeFileSync(TABLE, text);
    expect(readFileSync(TABLE, "utf8"), "the scenes and the table differ: `pnpm map:bake` writes the table again").toBe(text);
    if (!WRITE) expect(cityMapGame()).toEqual(layer);
    expect(layer.decks?.length).toBeGreaterThan(20);
    expect(layer.blocks.length).toBeGreaterThan(100);
  });

  it("makes the whole city's map over the tiles round the quay, the scenes' chunks ghosts, as their content does", async () => {
    const { blocks, streets, decks, links, water } = gameLayerFromContent();
    const whole = { ...buildCityMap(), blocks, streets, decks, links, water };
    const city = lublinTables();
    const registry = round(NABRZEZE);
    for (const id of UNDER_SCENES) expect(registry.has(tileOf(id)), id).toBe(false);
    // The simulation's modules still read the scenes' ground as they load (the Arkady's landing, `arkady.ts`), so a
    // chunk off the quay's tiles reads the city's while open and is the registry's ghost while shut. Every read of a
    // shut ghost is kept, so a reader that catches the ghost's error, or a ghost that answers, is seen too.
    const out = new Set(INDEX.tiles.filter((t) => !registry.has(t.id)).flatMap((t) => t.chunks.map((c) => c.id)));
    let shut = false;
    const reads: string[] = [];
    const chunks = city.chunks.map((c, i): LublinChunkData => {
      if (!out.has(c.id)) return c;
      const ghost = registry.tables.chunks[i]!;
      const own = (k: string | symbol): boolean => shut && typeof k === "string" && !INDEX_KEYS.has(k) && reads.push(`${c.id}.${k}`) > 0;
      return new Proxy(c, {
        get: (t, k, r) => (own(k) ? Reflect.get(ghost, k) : Reflect.get(t, k, r)),
        has: (t, k) => (own(k) ? Reflect.has(ghost, k) : Reflect.has(t, k)),
        ownKeys: (t) => (own("keys") ? Reflect.ownKeys(ghost) : Reflect.ownKeys(t)),
        getOwnPropertyDescriptor: (t, k) => (own(k) ? Reflect.getOwnPropertyDescriptor(ghost, k) : Reflect.getOwnPropertyDescriptor(t, k)),
      });
    });
    const off = (k: string | symbol): boolean => shut && typeof k === "string" && out.has(k) && reads.push(`props.${k}`) > 0;
    const props = new Proxy(city.props, { get: (t, k, r) => (off(k) ? Reflect.get(registry.tables.props, k) : Reflect.get(t, k, r)) });
    setLublinTables({ ...city, chunks, props });
    vi.resetModules();
    try {
      const overQuay = await import("../src/city-map");
      shut = true;
      expect(overQuay.buildCityMap()).toEqual(whole);
    } finally {
      shut = false;
      setLublinTables(city);
      vi.resetModules();
    }
    expect(reads).toEqual([]);
  });
});
