import { beforeAll, describe, expect, it } from "vitest";
import { SCENERY_NEAR_RADIUS } from "@seki/core";
import { MAP_CHUNKS, PLAYER_SPAWN, WORLD_CHUNKS, distanceToRect, ground } from "@seki/sim";
import { createGpsTracker } from "../src/gps/gps-tracker";
import { buildWalkGrid } from "../src/gps/walk-pages";
import { buildDistrictMap, sidewalkProps } from "../src/minimap";
import { CITY_BUILD_MS, type Ui, setup, steps, teleport } from "./story-helpers";

/*
 * The session reads the city's content round the player, not the whole city's (ADR-0115 B2): the
 * city map's game layer from the chunks' own props of the game, the GPS route over the walking grid
 * painted by page along it. What the player sees is what the whole city's content gave: the same
 * map, the same routes.
 */

/** Whose solids (`props`, `street`, `rooms`) the table's chunks were asked for, in the order asked. */
const read: string[] = [];
for (const c of WORLD_CHUNKS) {
  for (const key of ["props", "street", "rooms"] as const) {
    const d = Object.getOwnPropertyDescriptor(c, key);
    if (!d) continue;
    const get = d.get ?? (() => d.value as unknown);
    Object.defineProperty(c, key, { configurable: true, enumerable: true, get: () => (read.push(c.id), get.call(c)) });
  }
}

/** The chunks of the map (with a tile) asked for since the last call. */
const taken = (): string[] => [...new Set(read.splice(0))].filter((id) => MAP_CHUNKS.some((m) => m.id === id));

const START = PLAYER_SPAWN.position;
const AT_START = MAP_CHUNKS.filter((c) => distanceToRect(START.x, START.z, c.bounds) === 0).map((c) => c.id);
const NEAR_START = new Set(MAP_CHUNKS.filter((c) => distanceToRect(START.x, START.z, c.bounds) <= SCENERY_NEAR_RADIUS).map((c) => c.id));

describe("the city's content a session reads (ADR-0115 B2)", () => {
  let session: ReturnType<typeof setup>["session"];
  let ui: Ui;
  const atSetup: string[] = [];
  const atNewGame: string[] = [];

  beforeAll(() => {
    ({ session, ui } = setup());
    atSetup.push(...taken());
    session.newGame();
    session.render(0);
    atNewGame.push(...taken());
    // A new game builds the city once: the first build's own time, the same as `buildCity`'s (#1451).
  }, CITY_BUILD_MS);

  it("reads at the setup no chunk's solids but the start's, and at a new game with its first route only the near ring's", () => {
    expect(AT_START).toHaveLength(1);
    expect(atSetup).toEqual(AT_START);
    expect(ui.getState().mapRoute?.to).toBe("quest");
    expect(atNewGame.filter((c) => !NEAR_START.has(c))).toEqual([]);
    expect(atNewGame.length).toBeLessThan(NEAR_START.size);
  });

  it("draws the city map's game layer the whole city's props give", () => {
    const all = buildDistrictMap([...WORLD_CHUNKS.flatMap((c) => c.props), ...sidewalkProps()], (x, z) => ground(x, z).y);
    const map = ui.getState().map;
    expect(map).not.toBeNull();
    const { blocks, streets, decks, links, water } = all;
    expect({ blocks: map?.blocks, streets: map?.streets, decks: map?.decks, links: map?.links, water: map?.water }).toEqual({ blocks, streets, decks, links, water });
    expect(decks?.length).toBeGreaterThan(20);
  });

  it("leads to a waypoint far off as the grid painted whole does, and to the docks only through the metro", () => {
    const whole = createGpsTracker(() => buildWalkGrid());
    const p = { x: START.x, z: START.z };
    teleport(session, p.x, p.z);
    for (const [x, z] of [
      [1100, 770],
      [-190, -260],
      [886.2, 233.1],
    ] as const) {
      session.intents.setWaypoint(x, z);
      steps(session, 1);
      const route = ui.getState().mapRoute;
      expect(route?.to).toBe("waypoint");
      const player = session.sim.player()!.position;
      expect(route).toEqual(whole({ x: player.x, z: player.z }, { x, z, to: "waypoint" }));
    }
    // Nowhere on foot to the docks: on foot to a station and from Nabrzeże Bystrzycy (ADR-0106 stage 2).
    session.intents.setWaypoint(2600, 60);
    steps(session, 1);
    expect(ui.getState().mapRoute?.metro?.to).toBe("Nabrzeże Bystrzycy");
  });
});
