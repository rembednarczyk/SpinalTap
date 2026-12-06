import { afterEach, describe, expect, it, vi } from "vitest";
import { STANDING_LAMPS, type StreetPropItem } from "@seki/core";
import type * as Lublin from "../src/content/lublin";
import type * as LampHosts from "../src/content/lamp-hosts";
import type * as Places from "../src/content/lublin/places";
import { LUBLIN_STREET_PROPS } from "../src/content/lublin";
import { lampHost } from "../src/content/lamp-hosts";
import { nearestWall } from "../src/content/lublin/places";
import { MAP_REACH } from "../src/content/lublin/map-chunks";
import { SET_PIECES } from "../src/content/cleared-buildings";
import { type MapTileRegistry } from "../src/content/lublin/tiles";
import { lublinTables, setLublinTables } from "../src/content/lublin/tile-slot";
import { NOT_LOADED, QUAY, START, content, round } from "./fixtures/tile-registry";

/**
 * The whole city's readers over the registry of the map tiles round the start (ADR-0115 B3c2): the quay's four tiles
 * out, their chunks ghosts whose every read fails naming them. The world map, the content's index and the streamer
 * load, a wall and a lamp's host are found away from the quay, and a quay chunk's content is read only for the quay;
 * once its tiles are in, the answers are the whole city's.
 */

const CITY = lublinTables();

/** The registry round the start in the tile slot, and modules loaded over it from now on. */
const overRegistry = (): MapTileRegistry => {
  const registry = round(START);
  setLublinTables(registry.tables);
  vi.resetModules();
  return registry;
};
const enterQuay = (registry: MapTileRegistry): void => {
  for (const id of registry.toEnter(QUAY.x, QUAY.z)) registry.enter(id, content(id));
};

afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

describe("the whole city's readers over the map tiles' registry (ADR-0115 B3c2)", () => {
  it("loads the world map, the content's index and the streamer round the start; the furniture's keys wait for the quay", async () => {
    const registry = overRegistry();
    await import("../src/content/world-map");
    await import("../src/content");
    await import("../src/world/streaming");
    const lublin = (await import("../src/content/lublin")) as typeof Lublin;
    expect(lublin.LUBLIN_STREET_PROPS["krakowskie-1-1"]).toEqual(LUBLIN_STREET_PROPS["krakowskie-1-1"]);
    expect(() => lublin.LUBLIN_STREET_PROPS["nabrzeze-0-0"]).toThrow(NOT_LOADED);
    expect(() => Object.keys(lublin.LUBLIN_STREET_PROPS)).toThrow(NOT_LOADED);
    enterQuay(registry);
    expect(Object.keys(lublin.LUBLIN_STREET_PROPS)).toEqual(Object.keys(LUBLIN_STREET_PROPS));
  });

  it("finds a wall off the quay without its tiles, one on the quay once they are in", async () => {
    const registry = overRegistry();
    const places = (await import("../src/content/lublin/places")) as typeof Places;
    // Hideo's sake on Stare Miasto, in a tile held; the car wash's corner on Krakowskie clears by its set piece's blocks.
    for (const [x, z] of [[559.6, -83.5], [400, -46]] as const) expect(places.nearestWall(x, z), `${x},${z}`).toEqual(nearestWall(x, z));
    // Genzō's container on the quay, out: its walls are W-3's cleared buildings, on the quay's terrain.
    expect(() => places.nearestWall(2491, 386)).toThrow(NOT_LOADED);
    enterQuay(registry);
    expect(places.nearestWall(2491, 386)).toEqual(nearestWall(2491, 386));
  });

  it("finds a lamp's low wall from the chunks round it: the lamps held as the city's, the quay's once its tiles are in", async () => {
    const registry = overRegistry();
    const part = (await import("../src/content/lamp-hosts")) as typeof LampHosts;
    const lublin = (await import("../src/content/lublin")) as typeof Lublin;
    const lamps = (id: string, props: Readonly<Record<string, readonly StreetPropItem[]>>) => (props[id] ?? []).filter((i) => STANDING_LAMPS.has(i.prop));
    const held = registry.tables.chunks.filter((c) => !c.id.startsWith("nabrzeze-"));
    let hosted = 0;
    for (const c of held) {
      const city = lamps(c.id, LUBLIN_STREET_PROPS).map(lampHost);
      expect(lamps(c.id, lublin.LUBLIN_STREET_PROPS).map(part.lampHost), c.id).toEqual(city);
      hosted += city.filter((p) => p !== null).length;
    }
    expect(hosted).toBeGreaterThan(0);
    const quay = lamps("nabrzeze-1-1", LUBLIN_STREET_PROPS)[0]!;
    expect(() => part.lampHost(quay)).toThrow(NOT_LOADED);
    enterQuay(registry);
    expect(part.lampHost(quay)).toEqual(lampHost(quay));
  });

  it("keeps each set piece's blocks in its site, W-3's in the quay's chunks alone", () => {
    for (const s of SET_PIECES) {
      for (const b of s.blocks()) expect(b.minX >= s.site.minX && b.maxX <= s.site.maxX && b.minZ >= s.site.minZ && b.maxZ <= s.site.maxZ, JSON.stringify(b)).toBe(true);
    }
    expect(SET_PIECES.map((s) => MAP_REACH.near(s.site, 0).map((c) => c.id))).toEqual([["nabrzeze-0-1", "nabrzeze-1-1"], ["krakowskie-2-0", "krakowskie-2-1"]]);
  });
});
