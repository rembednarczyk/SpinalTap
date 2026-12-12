import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CONTRACT_SITE_IDS, type ClockPort, EMPTY_INPUT, type SaveSnapshot } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { type MapRouteVm, createUiStore } from "@seki/ui";
import { MapTileStream, openMapTiles } from "@seki/sim/map-tiles";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../../sim/src/content/lublin/traffic-slot";
import { QUAY } from "../../sim/test/fixtures/tile-registry";
import { GameSession } from "../src/game-session";
import { WAIT, findRoute, routeSteps } from "../src/gps/route";
import { buildWalkGrid, pagedWalkGrid } from "../src/gps/walk-pages";
import { diskPort, noteBrings, noteGhostReads } from "./fixtures/ring-ghosts";
import { CITY_BUILD_MS, FakeRender } from "./story-helpers";

/*
 * The GPS route's page as a source of the map's tiles (ADR-0115 B3c7): a page whose paint reads the content of a tile
 * not in, its chunks' or the ground under a solid's part (G-1262), asks for those tiles and waits, and the search goes
 * on once they came, so a game loaded over the tiles round the player shows the route the whole city's game shows,
 * reading no chunk off its tiles. Before, a load at the quay's east with the contract at Neon Koi's back read the
 * ground of a part over tile 2_1 and left the loading screen up for good, naming it.
 */

const CITY = lublinTables();
const TRAFFIC = trafficSource();
const SEED = 41;
const deps = () => ({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed: () => SEED, now: () => new Date(2026, 9, 27, 21, 0), crowd: "high" as const, traffic: "high" as const });

afterEach(() => {
  setLublinTables(CITY);
  setTrafficSource(TRAFFIC);
  vi.resetModules();
});

describe("the GPS route over the map's tiles round the player (ADR-0115 B3c7, G-1262)", () => {
  /** A save at the quay's east with each contract running, made over the whole city, and the route its game shows once loaded. */
  const saves = new Map<string, { readonly snapshot: SaveSnapshot; readonly route: MapRouteVm | null }>();

  beforeAll(() => {
    const maker = new GameSession(deps());
    maker.newGame();
    maker.sim.enqueue({ type: "set-flag", flag: "met_fixer" });
    const p = maker.sim.player()!;
    p.position = p.prevPosition = { x: QUAY.x, y: maker.sim.streamer.ground.heightAt(QUAY.x, QUAY.z), z: QUAY.z };
    maker.step(EMPTY_INPUT);
    const base = maker.saves.snapshot();
    const d = deps();
    const city = new GameSession(d);
    for (const site of CONTRACT_SITE_IDS) {
      const contracts = { active: { id: "c9", siteId: site, targets: 3, reward: 500, status: "active" }, completed: 8 };
      const snapshot = { ...base, domain: { ...base.domain, quests: { ...base.domain.quests, m0_first_contract: { status: "completed" } }, contracts } } as SaveSnapshot;
      city.restore(snapshot);
      city.render(0);
      saves.set(site, { snapshot, route: d.ui.getState().mapRoute });
    }
  }, CITY_BUILD_MS);

  it.each(CONTRACT_SITE_IDS)("loads at the quay's east with the contract at %s, its route's pages waiting for their tiles, as the city", async (site) => {
    const { snapshot, route } = saves.get(site)!;
    const port = diskPort();
    const held = await openMapTiles(port, QUAY);
    const brought = noteBrings(new MapTileStream(held, port));
    const reads = noteGhostReads(held.registry);
    vi.resetModules();
    const { GameSession: Over } = await import("../src/game-session");
    const d = deps();
    const s = new Over({ ...d, tiles: brought.tiles });
    s.restore(snapshot);
    await vi.waitFor(() => expect(s.screen).toBe("playing"));
    // A frame a try: the search goes on once its tiles came, and is over when a frame asks for none.
    await vi.waitFor(() => {
      s.render(0);
      expect([brought.pending(), d.ui.getState().mapRoute]).toEqual([0, route]);
    });
    expect(reads).toEqual([]);
  });
});

describe("a page of the walking grid waiting for its tiles (ADR-0115 B3c7)", () => {
  it("waits while they come, ends with no route when they did not, and asks again on the next search", async () => {
    const [from, to] = [{ x: 319.6, z: -64.9 }, { x: 328, z: -77 }];
    let came = false;
    let fails = true;
    const asked: string[][] = [];
    const g = pagedWalkGrid(undefined, {
      holds: () => came,
      bring: (chunks) => {
        asked.push([...chunks]);
        if (fails) return Promise.reject(new Error("HTTP 503"));
        came = true;
        return Promise.resolve();
      },
    });
    const first = routeSteps(g, from, to);
    expect(first.next().value).toBe(WAIT);
    expect(first.next().value).toBe(WAIT);
    expect(asked.length).toBe(1);
    await new Promise((r) => setTimeout(r, 0));
    expect(first.next()).toEqual({ done: true, value: null });
    fails = false;
    const second = routeSteps(g, from, to);
    expect(second.next().value).toBe(WAIT);
    expect(asked.length).toBe(2);
    await new Promise((r) => setTimeout(r, 0));
    let step = second.next();
    while (!step.done) step = second.next();
    expect(step.value).toEqual(findRoute(buildWalkGrid(), from, to));
  });
});

describe("the GPS route's search a slice a frame in the session (ADR-0115 B3c7, uwaga 3 of #1391)", () => {
  it("runs the search in the frame alone, not in the HUD's syncs between frames", () => {
    let reads = 0;
    let t = 0;
    const workClock: ClockPort = { now: () => (reads++, (t += 1)) };
    const d = deps();
    const s = new GameSession({ ...d, workClock });
    s.newGame();
    // Podzamcze's far corner: the first route there paints some 40 pages over many frames.
    s.intents.setWaypoint(1100, 770);
    s.render(0);
    expect(reads).toBeGreaterThan(0);
    const before = reads;
    for (let k = 0; k < 5; k++) s.syncHud();
    expect(reads).toBe(before);
    expect(d.ui.getState().mapRoute?.to).not.toBe("waypoint");
    let frames = 1;
    for (; d.ui.getState().mapRoute?.to !== "waypoint" && frames < 2000; frames++) s.render(0);
    expect(frames).toBeGreaterThan(1);
    expect(d.ui.getState().mapRoute?.to).toBe("waypoint");
  });
});
