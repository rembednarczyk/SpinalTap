import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CONTRACT_SITE_IDS, type ClockPort, EMPTY_INPUT, type SaveSnapshot } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { type MapRouteVm, createUiStore } from "@seki/ui";
import { MapTileStream, openMapTiles } from "@seki/sim/map-tiles";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../../sim/src/content/lublin/traffic-slot";
import { NABRZEZE, QUAY, START } from "../../sim/test/fixtures/tile-registry";
import { GpsController } from "../src/controllers/gps-controller";
import { GameSession } from "../src/game-session";
import { createGpsTracker } from "../src/gps/gps-tracker";
import { WAIT, findRoute, routeSteps } from "../src/gps/route";
import { MAP_CHUNKS, WORLD_CHUNKS, WORLD_METRO } from "@seki/sim";
import { CELL, type CellWindow } from "../src/gps/walk-grid";
import { PAGE, buildWalkGrid, pagedWalkGrid } from "../src/gps/walk-pages";
import { PAINT_REACH, TOUCH, type WalkSource, solidParts, walkPainter } from "../src/gps/walk-paint";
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

/**
 * Frames until one shows `route` with no tile on its way: the search goes on once its tiles came. Each frame waits for
 * the tiles it asked for, not for the clock, which a busy machine outruns (G-2046).
 */
const led = async (brought: ReturnType<typeof noteBrings>, frame: () => MapRouteVm | null, route: MapRouteVm | null): Promise<void> => {
  let shown = frame();
  for (let i = 0; i < 100 && (brought.pending() > 0 || shown === null); i++) {
    await brought.settled();
    shown = frame();
  }
  expect([brought.pending(), shown]).toEqual([0, route]);
};

afterEach(() => {
  setLublinTables(CITY);
  setTrafficSource(TRAFFIC);
  vi.resetModules();
});

describe("the GPS route over the map's tiles round the player (ADR-0115 B3c7, G-1262)", () => {
  /**
   * The quay's east lies 100 m past the walking grid's east edge (x ≤ 2700, k1657): its routes end before any search,
   * and before B3c7 a load there with the contract at Neon Koi's back read the ground of a part over tile 2_1 as its
   * goal was snapped. Nabrzeże is on the grid: its routes to the contracts on its side of the gap T-022 are there.
   */
  const POINTS = { "the quay's east": QUAY, Nabrzeże: NABRZEZE } as const;
  type Name = keyof typeof POINTS;
  /** The contracts on Nabrzeże's side of the gap T-022, led to on foot from it. */
  const ON_NABRZEZE = ["docks_escort", "tessen_office", "quay_terminal", "w3_hall"];
  const CASES = (Object.keys(POINTS) as Name[]).flatMap((name) => CONTRACT_SITE_IDS.map((site) => [name, site] as const));
  /** A save at each point with each contract running, made over the whole city, and the route its game shows once loaded. */
  const saves = new Map<string, { readonly snapshot: SaveSnapshot; readonly route: MapRouteVm | null }>();

  beforeAll(() => {
    const d = deps();
    const city = new GameSession(d);
    for (const name of Object.keys(POINTS) as Name[]) {
      const at = POINTS[name];
      const maker = new GameSession(deps());
      maker.newGame();
      maker.sim.enqueue({ type: "set-flag", flag: "met_fixer" });
      const p = maker.sim.player()!;
      p.position = p.prevPosition = { x: at.x, y: maker.sim.streamer.ground.heightAt(at.x, at.z), z: at.z };
      maker.step(EMPTY_INPUT);
      const base = maker.saves.snapshot();
      for (const site of CONTRACT_SITE_IDS) {
        const contracts = { active: { id: "c9", siteId: site, targets: 3, reward: 500, status: "active" }, completed: 8 };
        const snapshot = { ...base, domain: { ...base.domain, quests: { ...base.domain.quests, m0_first_contract: { status: "completed" } }, contracts } } as SaveSnapshot;
        city.restore(snapshot);
        city.render(0);
        saves.set(`${name}:${site}`, { snapshot, route: d.ui.getState().mapRoute });
      }
    }
  }, CITY_BUILD_MS);

  it("leads the whole city's game from Nabrzeże on foot to the contracts on its side of the gap T-022, by metro to the rest, and from the quay's east nowhere", () => {
    const from = (site: string) => saves.get(`Nabrzeże:${site}`)!.route;
    expect(CONTRACT_SITE_IDS.filter((site) => from(site) !== null && from(site)?.metro === undefined)).toEqual(ON_NABRZEZE);
    // Across the gap: from Nabrzeże Bystrzycy's entrance by the metro (ADR-0106 stage 2).
    expect(CONTRACT_SITE_IDS.filter((site) => from(site)?.metro?.from === "Nabrzeże Bystrzycy")).toEqual(CONTRACT_SITE_IDS.filter((site) => !ON_NABRZEZE.includes(site)));
    expect(CONTRACT_SITE_IDS.filter((site) => saves.get(`the quay's east:${site}`)!.route !== null)).toEqual([]);
  });

  it.each(CASES)("loads at %s with the contract at %s, its route's pages waiting for their tiles, as the city", async (name, site) => {
    const { snapshot, route } = saves.get(`${name}:${site}`)!;
    const port = diskPort();
    const held = await openMapTiles(port, POINTS[name]);
    const brought = noteBrings(new MapTileStream(held, port));
    const reads = noteGhostReads(held.registry);
    vi.resetModules();
    const { GameSession: Over } = await import("../src/game-session");
    const d = deps();
    const s = new Over({ ...d, tiles: brought.tiles });
    s.restore(snapshot);
    await vi.waitFor(() => expect(s.screen).toBe("playing"));
    await led(brought, () => (s.render(0), d.ui.getState().mapRoute), route);
    expect(reads).toEqual([]);
  });

  it("leads over the tiles opened at the quay's east from the start to Podzamcze's far corner, bringing in the tiles of the pages along it, as the city", async () => {
    // Every point's ring in the game holds the tiles its routes need today; these tiles hold none of the start's.
    const goal = { x: 1100, z: 770 };
    const whole = new GpsController(createUiStore());
    whole.setWaypoint(goal.x, goal.z);
    const route = whole.frame(START, [], false).mapRoute;
    expect(route).not.toBeNull();
    const port = diskPort();
    const held = await openMapTiles(port, QUAY);
    expect(held.registry.holds(START.x, START.z)).toBe(false);
    const brought = noteBrings(new MapTileStream(held, port));
    const reads = noteGhostReads(held.registry);
    vi.resetModules();
    const { GpsController: Over } = await import("../src/controllers/gps-controller");
    const gps = new Over(createUiStore(), null, brought.tiles);
    gps.setWaypoint(goal.x, goal.z);
    await led(brought, () => gps.frame(START, [], false).mapRoute, route);
    expect(brought.chunks.length).toBeGreaterThan(0);
    expect(reads).toEqual([]);
  });

  it("paints the pages along it while the stream lets go of the tiles off the quay's east: a page holds its tiles till it is painted (B3c8d, v1657)", async () => {
    const goal = { x: 1100, z: 770 };
    const whole = new GpsController(createUiStore());
    whole.setWaypoint(goal.x, goal.z);
    const route = whole.frame(START, [], false).mapRoute;
    const port = diskPort();
    const held = await openMapTiles(port, QUAY);
    const stream = new MapTileStream(held, port, { release: true });
    const brought = noteBrings(stream);
    const reads = noteGhostReads(held.registry);
    vi.resetModules();
    const { GpsController: Over } = await import("../src/controllers/gps-controller");
    const gps = new Over(createUiStore(), null, brought.tiles);
    gps.setWaypoint(goal.x, goal.z);
    // The frames of a game at the quay's east: its stream lets go of every tile off its ring that nothing holds, the
    // start's among them, which each page brings in again with its own (some 2 s).
    await vi.waitFor(
      () => {
        stream.pump(QUAY);
        expect([brought.pending(), gps.frame(START, [], false).mapRoute]).toEqual([0, route]);
      },
      { timeout: 8000 },
    );
    expect(reads).toEqual([]);
    // Painted, the pages hold nothing: the next frame lets go of their tiles.
    stream.pump(QUAY);
    expect(held.registry.tilesIn().filter((id) => !held.registry.wanted(QUAY.x, QUAY.z).includes(id))).toEqual([]);
  });
});

describe("a page of the walking grid waiting for its tiles (ADR-0115 B3c7)", () => {
  const SOURCE: WalkSource = { map: MAP_CHUNKS, world: WORLD_CHUNKS, entrances: WORLD_METRO.flatMap((e) => e.entrances) };
  const g = pagedWalkGrid();
  // The start's page and its box in metres.
  const [pc, pr] = [Math.floor((319.6 - g.minX) / CELL / PAGE), Math.floor((-64.9 - g.minZ) / CELL / PAGE)];
  const win: CellWindow = { c0: pc * PAGE, c1: (pc + 1) * PAGE - 1, r0: pr * PAGE, r1: (pr + 1) * PAGE - 1 };
  const box = { x0: g.minX + win.c0 * CELL, x1: g.minX + (win.c1 + 1) * CELL, z0: g.minZ + win.r0 * CELL, z1: g.minZ + (win.r1 + 1) * CELL };
  type Box = { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number };
  const reaches = (b: Box, by: number) => b.maxX + by >= box.x0 && b.minX - by <= box.x1 && b.maxZ + by >= box.z0 && b.minZ - by <= box.z1;
  const middle = (b: Box) => ({ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 });
  const same = (p: { x: number; z: number }, q: { x: number; z: number }) => p.x === q.x && p.z === q.z;

  it("lacks the chunks reaching into the page whose content is not in, before any solid of theirs is read", () => {
    const near = MAP_CHUNKS.filter((c) => reaches(c.bounds, PAINT_REACH));
    expect(near.length).toBeGreaterThan(1);
    const out = near[0]!;
    expect(walkPainter(SOURCE).lacks(g, win, (at) => !same(at, middle(out.bounds)))).toEqual([out.id]);
  });

  it("lacks the chunks under the middle of a solid's part reaching into the page whose content is not in: the ground there is read (G-1262)", () => {
    const parts = WORLD_CHUNKS.filter((c) => reaches(c.bounds, PAINT_REACH)).flatMap((c) => solidParts([...c.props, ...(c.street ?? []), ...(c.rooms ?? [])].map((q) => [q, c.id] as const)));
    const part = parts.find((q) => reaches(q.box, TOUCH))!;
    const mid = middle(part.box);
    const under = MAP_CHUNKS.filter((c) => mid.x >= c.bounds.minX && mid.x <= c.bounds.maxX && mid.z >= c.bounds.minZ && mid.z <= c.bounds.maxZ).map((c) => c.id);
    expect(under.length).toBeGreaterThan(0);
    expect(walkPainter(SOURCE).lacks(g, win, (at) => !same(at, mid))).toEqual(under);
    expect(walkPainter(SOURCE).lacks(g, win, () => true)).toEqual([]);
  });

  it("waits while they come, ends with no route when they did not, and asks again on the next search", async () => {
    const [from, to] = [{ x: 319.6, z: -64.9 }, { x: 328, z: -77 }];
    let came = false;
    let fails = true;
    const asked: string[][] = [];
    // The holds on the tiles asked for (B3c8d): taken with each ask, let go once painted or not come.
    let holding = 0;
    const g = pagedWalkGrid(undefined, {
      hold: () => {
        holding++;
        return () => void holding--;
      },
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
    expect([asked.length, holding]).toEqual([1, 1]);
    await new Promise((r) => setTimeout(r, 0));
    expect(holding).toBe(0);
    expect(first.next()).toEqual({ done: true, value: null });
    fails = false;
    const second = routeSteps(g, from, to);
    expect(second.next().value).toBe(WAIT);
    expect([asked.length, holding]).toEqual([2, 1]);
    await new Promise((r) => setTimeout(r, 0));
    let step = second.next();
    while (!step.done) step = second.next();
    expect(step.value).toEqual(findRoute(buildWalkGrid(), from, to));
    expect(holding).toBe(0);
  });

  it("lets go of the tiles a page waiting holds once its search is given up, the tracker's reset (B3c8d3)", async () => {
    const [from, to] = [{ x: 319.6, z: -64.9 }, { x: 328, z: -77 }];
    let came = false;
    let answer: () => void = () => {};
    let holding = 0;
    const g = pagedWalkGrid(undefined, {
      hold: () => {
        holding++;
        return () => void holding--;
      },
      holds: () => came,
      bring: () =>
        new Promise<void>((done) => {
          answer = () => {
            came = true;
            done();
          };
        }),
    });
    const track = createGpsTracker(() => g);
    const goal = { ...to, to: "waypoint" as const };
    expect(track(from, goal)).toBeNull();
    expect(holding).toBe(1);
    // A new game, a load or no goal: the search and the holds of its pages go; one reset more lets go of nothing more.
    track.reset();
    track.reset();
    expect(holding).toBe(0);
    // The tiles come all the same: the next search paints the page without asking again, the route that of the city.
    answer();
    await new Promise((r) => setTimeout(r, 0));
    const route = track(from, goal);
    expect(route).not.toBeNull();
    expect(route).toEqual(createGpsTracker(() => buildWalkGrid())(from, goal));
    expect(holding).toBe(0);
  });

  it("lets go of the tiles a page of a search given up for another goal holds once the new search ends without it (B3c8d3b, v1740)", async () => {
    const from = { x: 319.6, z: -64.9 };
    // The content within `NEAR` of the start is in; the rest comes when asked for, once answered.
    const NEAR = 500;
    let came = false;
    let answer: () => void = () => {};
    let holding = 0;
    const g = pagedWalkGrid(undefined, {
      hold: () => {
        holding++;
        return () => void holding--;
      },
      holds: (at) => came || Math.hypot(at.x - from.x, at.z - from.z) < NEAR,
      bring: () =>
        new Promise<void>((done) => {
          answer = () => {
            came = true;
            done();
          };
        }),
    });
    const track = createGpsTracker(() => g);
    const far = { x: 1100, z: 770, to: "waypoint" as const };
    const near = { x: 328, z: -77, to: "waypoint" as const };
    // The far goal's search waits on a page off the start's: the near goal's search ends at once without it.
    expect(track(from, far)).toBeNull();
    expect(holding).toBe(1);
    const route = track(from, near);
    expect(route).toEqual(createGpsTracker(() => buildWalkGrid())(from, near));
    // Nothing the shown route needs is held: the far page's tiles may leave with the player's ring, even once they came.
    expect(holding).toBe(0);
    answer();
    await new Promise((r) => setTimeout(r, 0));
    expect(track(from, near)).toEqual(route);
    expect(holding).toBe(0);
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
