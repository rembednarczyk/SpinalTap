import { afterEach, describe, expect, it, vi } from "vitest";
import { EMPTY_INPUT, type MapTilePort } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { FixedStepLoop } from "@seki/sim";
import { MapTileStream, openMapTiles } from "@seki/sim/map-tiles";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../../sim/src/content/lublin/traffic-slot";
import { NABRZEZE, START } from "../../sim/test/fixtures/tile-registry";
import { diskPort, noteGhostReads } from "./fixtures/ring-ghosts";
import { FakeRender } from "./story-helpers";

/*
 * G-2317: the ways into a place whose tiles are not in that read the ground there before they came. W-3's start save
 * is made on the title screen, over the tiles round the clinic (or those a game at the quay left), and failed with
 * "its tile is not loaded"; the debug's teleport threw the same and never moved her, so no frame asked for the tiles.
 */

const CITY = lublinTables();
const TRAFFIC = trafficSource();
/** The streets of Nabrzeże where the error was seen. */
const QUAY_STREET = { x: 2395, z: 190 };

afterEach(() => {
  setLublinTables(CITY);
  setTrafficSource(TRAFFIC);
  vi.resetModules();
});

/** The title over the tiles opened round `at`, letting go of those left, the ghosts' reads noted. */
const titleOver = async (at: { readonly x: number; readonly z: number }, port: MapTilePort = diskPort()) => {
  const held = await openMapTiles(port, at);
  const stream = new MapTileStream(held, port, { release: true });
  const reads = noteGhostReads(held.registry);
  vi.resetModules();
  const { GameSession } = await import("../src/game-session");
  const { createDebugApi } = await import("../src/debug-api");
  const ui = createUiStore();
  const s = new GameSession({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 41, now: () => new Date(2026, 9, 27, 21, 0), crowd: "high", traffic: "high", tiles: stream });
  const debug = createDebugApi(s, ui, new FixedStepLoop({ now: () => 0 }, { update() {}, render() {} }), () => ({}) as never, () => {});
  return { s, ui, stream, reads, debug };
};

const play = (s: { step(i: typeof EMPTY_INPUT): void; render(a: number): void }, n: number): void => {
  for (let k = 0; k < n; k++) {
    s.step(EMPTY_INPUT);
    s.render(0);
  }
};

describe("W-3's start save from the title (G-2317)", () => {
  it.each([
    ["the clinic, where the game boots", START],
    ["the quay, after a game there", NABRZEZE],
  ])("starts over the tiles round %s, its load bringing in those round her", async (_, at) => {
    const { s, stream, reads } = await titleOver(at);
    const spot = (await import("../src/start-save")).W3_SLICE_SPOT;
    expect(stream.ready(spot)).toBe(at === NABRZEZE);
    expect(await s.starts.startW3SliceAsync()).toBe(true);
    await vi.waitFor(() => expect(s.screen).toBe("playing"));
    play(s, 60);
    expect(s.sim.tick).toBe(60);
    const p = s.sim.player()!.position;
    expect([p.x, p.z]).toEqual([spot.x, spot.z]);
    expect(p.y).toBeCloseTo(s.sim.streamer.ground.heightAt(p.x, p.z), 6);
    expect(reads).toEqual([]);
  });

  it("names a tile that did not come on the loading screen, and starts on a retry", async () => {
    const down = { tile: "9_0" };
    const { s, ui, reads } = await titleOver(START, diskPort(down));
    expect(await s.starts.startW3SliceAsync()).toBe(true);
    await vi.waitFor(() => expect(ui.getState().loading.failed).toEqual(["9_0"]));
    expect(s.screen).toBe("loading");
    down.tile = "";
    s.intents.retryLoading();
    await vi.waitFor(() => expect(s.screen).toBe("playing"));
    play(s, 1);
    expect(s.sim.tick).toBe(1);
    expect(reads).toEqual([]);
  });
});

describe("the debug's teleport off the tiles in (G-2317)", () => {
  /** A new game over the tiles round the start. */
  const playing = async (port?: MapTilePort) => {
    const t = await titleOver(START, port);
    t.s.newGame();
    await vi.waitFor(() => expect(t.s.screen).toBe("playing"));
    return t;
  };

  it("holds the game till the tiles there come, then puts her on the ground, and the game goes on", async () => {
    const { s, stream, reads, debug } = await playing();
    const tick = s.sim.tick;
    const p = s.sim.player()!;
    const { y } = p.position;
    expect(y).not.toBe(0);
    debug.teleport(QUAY_STREET.x, QUAY_STREET.z, 1, 0.2);
    expect([p.position, p.yaw, p.prevYaw, p.pitch]).toEqual([{ x: QUAY_STREET.x, y, z: QUAY_STREET.z }, 1, 1, 0.2]);
    debug.step(5);
    expect(s.sim.tick).toBe(tick);
    await vi.waitFor(() => expect(stream.ready(QUAY_STREET)).toBe(true));
    const ground = s.sim.streamer.ground.heightAt(QUAY_STREET.x, QUAY_STREET.z);
    expect(ground).toBeLessThan(-5);
    expect([p.position.y, p.prevPosition.y]).toEqual([ground, ground]);
    play(s, 60);
    expect(s.sim.tick).toBe(tick + 60);
    expect(reads).toEqual([]);
  });

  it("stands her at once on the ground of tiles in, and at the height given anywhere", async () => {
    const { s, debug } = await playing();
    debug.teleport(START.x + 2, START.z);
    expect(s.sim.player()!.position.y).toBe(s.sim.streamer.ground.heightAt(START.x + 2, START.z));
    debug.teleport(QUAY_STREET.x, QUAY_STREET.z, 0, 0, 12);
    await debug.tilesAt(QUAY_STREET.x, QUAY_STREET.z);
    expect(s.sim.player()!.position.y).toBe(12);
  });

  it("leaves her where a later teleport put her before the tiles came", async () => {
    const { s, debug } = await playing();
    debug.teleport(QUAY_STREET.x, QUAY_STREET.z);
    debug.teleport(START.x, START.z);
    const at = s.sim.player()!.position;
    await debug.tilesAt(QUAY_STREET.x, QUAY_STREET.z);
    expect(s.sim.player()!.position).toBe(at);
  });

  it("names in the console a tile that did not come", async () => {
    const { debug } = await playing(diskPort({ tile: "9_0" }));
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    debug.teleport(QUAY_STREET.x, QUAY_STREET.z);
    await vi.waitFor(() => expect(said).toHaveBeenCalled());
    expect(String(said.mock.calls[0]![0])).toContain("9_0");
    said.mockRestore();
  });
});
