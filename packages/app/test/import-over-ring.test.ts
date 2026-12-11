import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { NABRZEZE, QUAY, START } from "../../sim/test/fixtures/tile-registry";
import { shutRing } from "./fixtures/ring-ghosts";

/*
 * The game's modules load over the tiles round the player alone (ADR-0115 B3c5c3b, the curator's condition W6 before
 * B3c5c3): the simulation and the app's modules of the session's graph read no content of a chunk off those tiles as
 * they load, so a game holding only the tiles round the player starts. The ghosts are shut from the start (no window
 * open while the modules load, as `city-map-game.test.ts` had): a module that reads one fails to load, and a reader
 * that catches the ghost's error leaves its read in the list.
 */

const CITY = lublinTables();

/** The lists at their first use, as text, and what the steam's mix gives at `at`. */
const firstUse = async (at: { readonly x: number; readonly z: number }) => {
  const metro = await import("../../sim/src/content/metro");
  const { METRO_NAV } = await import("../../sim/src/content/metro-nav");
  const { INTERIORS, interiorAt } = await import("../../sim/src/content/interior-areas");
  const { ROOM_LAMPS, LIT_ROOMS } = await import("../../engine/src/renderer/rooms/room-lights");
  const { ALCHEMIA_LAMPS } = await import("../../engine/src/renderer/alchemia/alchemia-lights");
  const { SKYLINE_LANDMARKS } = await import("../../engine/src/renderer/mapcity/skyline-landmarks");
  const { DISTRICT_M0_VENTS, emitterMix } = await import("../../engine/src/audio/spatial");
  const machines = metro.METRO_STATIONS.flatMap((s) => s.entrances.map((e) => e.machine));
  const lists = {
    stations: metro.METRO_STATIONS,
    entrances: metro.METRO_ENTRANCES,
    cuts: metro.METRO_CUTS,
    platforms: metro.METRO_PLATFORMS,
    nav: METRO_NAV,
    kiosks: machines.map((m) => metro.kioskAt(m)?.id),
    halls: machines.map((m) => metro.metroHallAt({ ...m, y: m.y - 1 })),
    interiors: INTERIORS,
    rooms: machines.map((m) => interiorAt(m)?.id),
    lamps: [ROOM_LAMPS, [...LIT_ROOMS], ALCHEMIA_LAMPS],
    skyline: SKYLINE_LANDMARKS,
  };
  const steam = emitterMix({ position: { x: at.x, y: 0, z: at.z }, yaw: 0, speed: 0 }, DISTRICT_M0_VENTS, 1.5, 18);
  return { lists: JSON.stringify(lists), steam };
};

/** The modules transformed once over the whole city, so each test times their loading over the tiles alone. */
const load = async (): Promise<void> => {
  await import("@seki/sim");
  await import("../src/city-map");
  await import("../src/presenters/metro-map");
  await import("../src/game-session");
};

beforeAll(load);

afterEach(() => {
  setLublinTables(CITY);
  vi.resetModules();
});

describe("the game's modules over the tiles round the player (ADR-0115 B3c5c3b, W6)", () => {
  it.each([
    // Off the start's tiles the quay's chunks, off the quay's the scenes' on Krakowskie and in the Old Town; east of the
    // quay the fewest tiles in and the most chunks out, the castle's among them (the curator's W6a).
    ["the start", START, "nabrzeze-0-0", 4],
    ["the quay", NABRZEZE, "krakowskie-2-1", 13],
    ["the quay's east", QUAY, "podzamcze-1-0", 19],
  ])("load over the tiles round %s, reading no chunk off them", async (_, at, off, ghosts) => {
    const ring = shutRing(at);
    expect(ring.out.has(off), off).toBe(true);
    expect(ring.out.size).toBe(ghosts);
    setLublinTables(ring.tables);
    vi.resetModules();
    await load();
    expect(ring.reads).toEqual([]);
  });
});

/*
 * The whole city's lists the game reads at their first use, over the tiles round the player alone (ADR-0115 B3c6a): the
 * metro (its stations, entrances, cuts, platforms and level graph, built from the terrain baked under the entrances),
 * the interiors (Trasa Podziemna's rooms from the Trybunał's facade as a number), the rooms' and Alchemia's lamps, and
 * the castle's skyline (baked, the curator's W7) are what they are over the whole city, and read no chunk off those
 * tiles. The steam vents' mix skips a vent out of earshot before reading its height. The tests above load the modules;
 * these read them.
 */
describe("the city's lists at their first use over the tiles round the player (ADR-0115 B3c6a)", () => {
  let city: string;

  beforeAll(async () => {
    city = (await firstUse(START)).lists;
  });

  it.each([
    // Off the start's tiles the quay's chunks; off the quay's Krakowskie (the steam vents), the Old Town (Trasa
    // Podziemna) and the metro's stations but its own; east of the quay the castle (the skyline) too.
    ["the start", START, "nabrzeze-0-0"],
    ["the quay", NABRZEZE, "stare-miasto-0-0"],
    ["the quay's east", QUAY, "podzamcze-1-0"],
  ])("are the whole city's round %s, reading no chunk off its tiles", async (_, at, off) => {
    const ring = shutRing(at);
    expect(ring.out.has(off), off).toBe(true);
    setLublinTables(ring.tables);
    vi.resetModules();
    const { lists, steam } = await firstUse(at);
    expect(ring.reads).toEqual([]);
    expect(lists).toBe(city);
    if (at !== START) expect(steam).toEqual({ gain: 0, pan: 0 });
  });
});
