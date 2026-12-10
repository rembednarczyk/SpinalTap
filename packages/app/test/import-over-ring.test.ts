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
