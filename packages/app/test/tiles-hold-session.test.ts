import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { EMPTY_INPUT, type MapTilePort, type SaveSnapshot } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { MapTileStream, openMapTiles } from "@seki/sim/map-tiles";
import { CRIME_REACH, METRO_STATIONS, metroStationSite, stateHash } from "@seki/sim";
import { CONTENT_REACH } from "../../sim/src/content/lublin/content-reach.generated";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../../sim/src/content/lublin/traffic-slot";
import { INDEX, QUAY, START } from "../../sim/test/fixtures/tile-registry";
import { GameSession } from "../src/game-session";
import { diskPort, noteBrings, noteGhostReads } from "./fixtures/ring-ghosts";
import { CITY_BUILD_MS, FakeRender } from "./story-helpers";

/*
 * The game letting go of the tiles it left (ADR-0115 B3c8d, `release` on in `boot.ts`) while a reader off the player's
 * ring brings tiles in: a load behind the loading screen and a metro ticket to a far stop hold what they brought till
 * they read it (the load's start, the ride's departure). The frames between ask for the tiles round where the player
 * stands and let go of every other one nothing holds; the port gives each layer a task later, so frames run while the
 * tiles come in one by one. Without the holds the load never gets all its tiles in at once, and the ride departs to
 * tiles let go.
 */

const CITY = lublinTables();
const TRAFFIC = trafficSource();
const SEED = 41;
const deps = () => ({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed: () => SEED, now: () => new Date(2026, 9, 27, 21, 0), crowd: "high" as const, traffic: "high" as const });
const task = () => new Promise((r) => setTimeout(r, 0));
/** The disk's port, the layers coming over the next tasks: the n-th asked for (n % 8) + 1 tasks later. */
const slowPort = (): MapTilePort => {
  const disk = diskPort();
  let asked = 0;
  return {
    ...disk,
    load: async (id, layer) => {
      for (let k = asked++ % 8; k >= 0; k--) await task();
      return disk.load(id, layer);
    },
  };
};
/** Frames of the game, a task between two, while `until` is false (at most `n`). */
const frames = async (s: GameSession, until: () => boolean, n = 300): Promise<void> => {
  for (let k = 0; k < n && !until(); k++) {
    s.render(0);
    await task();
  }
};

afterEach(() => {
  setLublinTables(CITY);
  setTrafficSource(TRAFFIC);
  vi.resetModules();
});

describe("the game letting go of the tiles it left, its readers off the ring holding theirs (ADR-0115 B3c8d)", () => {
  /** A save at the quay's east made over the whole city, and its state's hash once loaded there. */
  let quay: { snapshot: SaveSnapshot; hash: string } | null = null;

  beforeAll(() => {
    const maker = new GameSession(deps());
    maker.newGame();
    const p = maker.sim.player()!;
    p.position = p.prevPosition = { x: QUAY.x, y: maker.sim.streamer.ground.heightAt(QUAY.x, QUAY.z), z: QUAY.z };
    maker.step(EMPTY_INPUT);
    const snapshot = maker.saves.snapshot();
    const city = new GameSession(deps());
    city.restore(snapshot, false);
    quay = { snapshot, hash: stateHash(city.sim.snapshot(null, "t", "")) };
  }, CITY_BUILD_MS);

  /** A new game over the tiles opened round the start from a slow port, letting go of those it leaves. */
  const overStart = async () => {
    const port = slowPort();
    const held = await openMapTiles(port, START);
    const stream = new MapTileStream(held, port, { release: true });
    const noted = noteBrings(stream);
    const reads = noteGhostReads(held.registry);
    vi.resetModules();
    const { GameSession: Over } = await import("../src/game-session");
    const d = deps();
    const s = new Over({ ...d, tiles: noted.tiles });
    s.newGame();
    await vi.waitFor(() => expect(s.screen).toBe("playing"));
    return { s, ui: d.ui, stream, reads, held, holds: noted.holds };
  };

  it("loads a save at the quay's east from the start, the frames behind the loading screen letting go of what they left", async () => {
    const { s, reads, held, holds } = await overStart();
    s.restore(quay!.snapshot, false);
    expect(s.screen).toBe("loading");
    expect(holds.filter((h) => h.held).map((h) => h.at)).toEqual([expect.objectContaining({ x: QUAY.x, z: QUAY.z })]);
    await frames(s, () => s.screen === "playing");
    expect(s.screen).toBe("playing");
    expect(holds.filter((h) => h.held)).toEqual([]);
    expect(stateHash(s.sim.snapshot(null, "t", ""))).toBe(quay!.hash);
    expect(reads).toEqual([]);
    // The load's hold let go: the start's tiles leave with the next frame.
    s.render(0);
    expect(held.registry.holds(START.x, START.z)).toBe(false);

  });

  it("lets go of the tiles round where she was once the picture moves, not while it holds round there (the renderer's rings)", async () => {
    const { s, stream, held, reads } = await overStart();
    const p = s.sim.player()!;
    p.position = p.prevPosition = { x: QUAY.x, y: 0, z: QUAY.z };
    let frame = 0;
    for (; frame < 300 && !stream.ready(QUAY); frame++) {
      s.render(0);
      // The picture holds with its rings round the start, whose tiles the renderer reads till they move.
      expect(held.registry.holds(START.x, START.z)).toBe(true);
      await task();
    }
    expect(frame).toBeGreaterThan(1);
    s.render(0);
    expect(held.registry.holds(START.x, START.z)).toBe(false);
    expect(reads).toEqual([]);
  });

  it("plans the drones over the far ring at W-3's bridge without a read of a tile left, the lanes those over the whole city (v1706)", async () => {
    const { s, stream, held, reads } = await overStart();
    const sync = (s as unknown as { loop: { deps: { renderSync: { scenerySlots(): readonly string[] } } } }).loop.deps.renderSync;
    // From the start to Tessen's W-3 on the bridge: the far ring's streets run on into the Old Town's ground (`2_-1`, `2_0`,
    // tiles the ring's content reads, held since Podwale's tiles read them, ADR-0114), which reads Krakowskie's east
    // (`1_-1`, `1_0`), left with the start's tiles (before Podwale `2_-1` was the tile left).
    const W3 = { x: 2460.2, z: 422.5 };
    await stream.bring(W3);
    const p = s.sim.player()!;
    p.position = p.prevPosition = { x: W3.x, y: -26.75, z: W3.z };
    await frames(s, () => false, 40);
    expect(["2_0", "2_-1", "1_-1", "1_0"].map((t) => held.registry.has(t))).toEqual([true, true, false, false]);
    expect(CONTENT_REACH["2_-1"]).toEqual(expect.arrayContaining(["1_-1", "1_0"]));
    const { LanePlanner } = await import("../../engine/src/renderer/drones/lane-planner");
    const { WORLD_SCENERY_CATALOG } = await import("@seki/sim");
    const far = WORLD_SCENERY_CATALOG.chunks().map((c) => c.id).filter((c) => sync.scenerySlots().includes(`${c}|far`));
    expect(far.filter((c) => !held.registry.holdsChunk(c))).toEqual([]);
    const ring = { catalog: WORLD_SCENERY_CATALOG, version: 1, chunks: (t: string) => (t === "far" ? far : []) };
    const planner = new LanePlanner({ held: ring, now: () => 0 });
    planner.run(Number.POSITIVE_INFINITY);
    expect(planner.plan!.droneLanes.length).toBeGreaterThan(0);
    expect(reads).toEqual([]);
    // The lanes are those a planner over the whole city plans over the same ring.
    await stream.bring(START);
    const whole = new LanePlanner({ held: ring, now: () => 0 });
    whole.run(Number.POSITIVE_INFINITY);
    expect([planner.plan!.droneLanes, planner.plan!.patrolLanes]).toEqual([whole.plan!.droneLanes, whole.plan!.patrolLanes]);
  });

  it("rides the metro from Podzamcze to the quay, the frames at the kiosk letting go of what they left", async () => {
    const { s, ui, stream, reads, held, holds } = await overStart();
    const machine = METRO_STATIONS.find((m) => m.id === "targ")!.entrances[0]!;
    const p = s.sim.player()!;
    p.position = p.prevPosition = { ...machine.ticket };
    p.yaw = p.prevYaw = machine.ticketYaw;
    s.step(EMPTY_INPUT);
    s.step({ ...EMPTY_INPUT, interact: true });
    expect(ui.getState().metroMap?.from).toBe("targ");
    const stop = metroStationSite("doki").node;
    s.intents.selectMetroStop("doki");
    s.intents.buyMetroTicket();
    expect(stream.ready(stop)).toBe(false);
    // The ticket's tiles come in while the frames at the kiosk go on; a few more frames once they are in.
    await frames(s, () => stream.ready(stop));
    await frames(s, () => false, 5);
    for (let k = 0; k < 60; k++) {
      s.step(EMPTY_INPUT);
      s.render(0);
    }
    expect(s.sim.domain.metro.ride?.to).toBe("doki");
    expect(reads).toEqual([]);
    // On the ride both stops stay held: the street she left goes on till the traffic lets its vehicles go.
    const kiosk = metroStationSite("targ").node;
    expect(holds.filter((h) => h.held).map((h) => h.at)).toEqual([stop, kiosk]);
    // A street crime within reach of her platform stands over content in (`crimeInReach`, #1650): read as the city does.
    const onMap = (x: number, z: number) => INDEX.tiles.some((t) => t.chunks.some((c) => x >= c.bounds.minX && x <= c.bounds.maxX && z >= c.bounds.minZ && z <= c.bounds.maxZ));
    const round = Array.from({ length: 64 }, (_, k) => ({ x: stop.x + ((CRIME_REACH * (1 + (k % 4))) / 4) * Math.cos(k / 2.5), z: stop.z + ((CRIME_REACH * (1 + (k % 4))) / 4) * Math.sin(k / 2.5) }));
    expect(round.filter((at) => onMap(at.x, at.z)).length).toBeGreaterThan(32);
    expect(round.filter((at) => onMap(at.x, at.z) && !held.registry.holds(at.x, at.z))).toEqual([]);
    // The arrival lets go of both holds (B3c8d3): the tiles round the stop she left that the platform does not want
    // (those the kiosk's hold kept through the ride) go in the next frames round her.
    const due = s.sim.domain.metro.ride!.arriveTick - s.sim.tick + 10;
    for (let k = 0; k < due && s.sim.domain.metro.ride; k++) s.step(EMPTY_INPUT);
    expect(s.sim.domain.metro.ride).toBeNull();
    expect(holds.filter((h) => h.held)).toEqual([]);
    const platform = s.sim.player()!.position;
    const left = held.registry.toLeave(platform.x, platform.z);
    expect(left.length).toBeGreaterThan(0);
    await frames(s, () => held.registry.toLeave(platform.x, platform.z).length === 0, 5);
    expect(held.registry.tilesIn().filter((id) => left.includes(id))).toEqual([]);
    expect(reads).toEqual([]);
  });
});
