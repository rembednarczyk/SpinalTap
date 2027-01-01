import { afterEach, describe, expect, it, vi } from "vitest";
import { EMPTY_INPUT, type MapTilePort } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { MapTileStream, openMapTiles } from "@seki/sim/map-tiles";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../../sim/src/content/lublin/traffic-slot";
import { NABRZEZE, START } from "../../sim/test/fixtures/tile-registry";
import { diskPort, noteGhostReads } from "./fixtures/ring-ghosts";
import { FakeRender } from "./story-helpers";

/*
 * G-2317: the ways into a place whose tiles are not in that read the ground there before they came. W-3's start save
 * is made on the title screen, over the tiles round the clinic (or those a game at the quay left), and failed with
 * "its tile is not loaded".
 */

const CITY = lublinTables();
const TRAFFIC = trafficSource();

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
  const ui = createUiStore();
  const s = new GameSession({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCE, seed: () => 41, now: () => new Date(2026, 9, 27, 21, 0), crowd: "high", traffic: "high", tiles: stream });
  return { s, ui, stream, reads };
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
