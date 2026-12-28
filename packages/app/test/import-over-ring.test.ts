import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { EMPTY_INPUT, type SaveSnapshot } from "@seki/core";
import { STORY_SOURCE } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore } from "@seki/ui";
import { MapTileStream, firstMapTiles, openMapTiles } from "@seki/sim/map-tiles";
import { METRO_STATIONS, metroStationSite, savedChunks } from "@seki/sim";
import { lublinTables, setLublinTables } from "../../sim/src/content/lublin/tile-slot";
import { setTrafficSource, trafficSource } from "../../sim/src/content/lublin/traffic-slot";
import { BRIDGE_DECKS, bridgeDeckAt } from "../../sim/src/content/lublin/decks";
import { INDEX, NABRZEZE, QUAY, START } from "../../sim/test/fixtures/tile-registry";
import { chunkSpeakers } from "../../engine/src/audio/radio-speakers";
import { chunkEmitters } from "../../engine/src/audio/room-emitter-ring";
import { FakeAudioContext, ManualTimer } from "../../engine/test/fixtures/fake-audio-context";
import { GameSession } from "../src/game-session";
import { diskPort, noteBrings, noteGhostReads, shutRing } from "./fixtures/ring-ghosts";
import { CITY_BUILD_MS, FakeRender, nearKaito } from "./story-helpers";

/*
 * The game's modules load over the tiles round the player alone (ADR-0115 B3c5c3b, the curator's condition W6 before
 * B3c5c3): the simulation and the app's modules of the session's graph read no content of a chunk off those tiles as
 * they load, so a game holding only the tiles round the player starts. The ghosts are shut from the start (no window
 * open while the modules load, as `city-map-game.test.ts` had): a module that reads one fails to load, and a reader
 * that catches the ghost's error leaves its read in the list.
 */

const CITY = lublinTables();
const TRAFFIC = trafficSource();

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
    // The 6 chunks of the Czechówka valley lie off both rings (ADR-0114 E5), Chopina's 4 too (18.12).
    // Niecała's 6 chunks lie off both quay rings too (ADR-0114, 17.12).
    ["the quay", NABRZEZE, "krakowskie-2-1", 29],
    // Podwale's 4 chunks lie off the quay's east ring too (ADR-0114, 17.12).
    ["the quay's east", QUAY, "podzamcze-1-0", 39],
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

/*
 * The game started over the map's tiles round its start or a save (ADR-0115 B3c6d3, the curator's Z5 with k1639 and
 * k1640): the tiles opened round the point (`openMapTiles(port, at)`) are the content's ring with the tiles its content
 * reads (`firstMapTiles`) and the traffic's ring (`TrafficRing.wanted`), and the session's tiles stream (`MapTileStream`)
 * finds nothing to add there: no ring of its own. Set up there, a new game or a load and 60 steps with their frames
 * read no chunk whose tile is not in, and the world, the player's height with it, is what the whole city gives (on
 * the footbridge of podzamcze-2-0, the viaduct of Zamkowa and the bridge of Mełgiewska over the Bystrzyca too).
 */
describe("the game started over the tiles round its start or a save (ADR-0115 B3c6d3, Z5)", () => {
  const SEED = 41;
  const deps = () => ({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui: createUiStore(), story: STORY_SOURCE, seed: () => SEED, now: () => new Date(2026, 9, 27, 21, 0), crowd: "high" as const, traffic: "high" as const });
  /** The world as plain data: each entity, its parts and where it stands. */
  const worldOf = (s: GameSession) => [...s.sim.world].map((e) => ({ id: e.id, keys: Object.keys(e).sort().join(), at: e.position && [e.position.x, e.position.y, e.position.z] }));
  const play = (s: GameSession) => {
    for (let k = 0; k < 60; k++) {
      s.step(EMPTY_INPUT);
      s.render(0);
    }
  };
  const mid = (id: string) => {
    const d = BRIDGE_DECKS.get(id)![0]!;
    return { x: (d.a.x + d.b.x) / 2, z: (d.a.z + d.b.z) / 2 };
  };
  const POINTS = {
    "the start": START,
    "the Old Town": { x: 560, z: -20 },
    "the footbridge of podzamcze-2-0": mid("podzamcze-2-0"),
    "the viaduct of Zamkowa": { x: 745.6, z: 170 },
    "north of the quay's west edge": { x: 2300, z: 240 },
    "Nabrzeże": NABRZEZE,
    "the bridge of Mełgiewska": mid("nabrzeze-0-1"),
    "the quay's east": QUAY,
  } as const;
  type Name = keyof typeof POINTS;
  /** A save there in the whole city's game (none at the start: a new game), and that game 60 steps on. */
  const city = new Map<Name, { snapshot: SaveSnapshot | null; world: ReturnType<typeof worldOf> }>();

  beforeAll(() => {
    for (const name of Object.keys(POINTS) as Name[]) {
      const at = POINTS[name];
      let snapshot: SaveSnapshot | null = null;
      if (at !== START) {
        const maker = new GameSession(deps());
        maker.newGame();
        const p = maker.sim.player()!;
        p.position = p.prevPosition = { x: at.x, y: maker.sim.streamer.ground.heightAt(at.x, at.z), z: at.z };
        maker.step(EMPTY_INPUT);
        snapshot = maker.saves.snapshot();
      }
      const s = new GameSession(deps());
      if (snapshot) s.restore(snapshot);
      else s.newGame();
      play(s);
      city.set(name, { snapshot, world: worldOf(s) });
    }
  }, CITY_BUILD_MS);

  afterEach(() => setTrafficSource(TRAFFIC));

  it("starts on the decks it is saved on", () => {
    for (const name of ["the footbridge of podzamcze-2-0", "the viaduct of Zamkowa", "the bridge of Mełgiewska"] as const) {
      const { x, z } = POINTS[name];
      const y = city.get(name)!.snapshot!.entities.find((e) => e.key === "player")!.position.y;
      expect(bridgeDeckAt(x, z), name).not.toBeNull();
      expect(y, name).toBeCloseTo(bridgeDeckAt(x, z)!, 6);
    }
  });

  it.each(Object.keys(POINTS) as Name[])("starts at %s over the tiles opened round it, reading none off them, as the city", async (name) => {
    const at = POINTS[name];
    const { snapshot, world } = city.get(name)!;
    const port = diskPort();
    const held = await openMapTiles(port, at);
    expect(held.registry.tilesIn()).toEqual(firstMapTiles(INDEX, at));
    expect(INDEX.tiles.filter((t) => held.traffic.has(t.id)).map((t) => t.id)).toEqual(held.traffic.ring.wanted(at.x, at.z, firstMapTiles(INDEX, at)));
    const stream = new MapTileStream(held, port);
    expect(stream.missing(at)).toEqual([]);
    const brought = noteBrings(stream);
    const reads = noteGhostReads(held.registry);
    vi.resetModules();
    const { GameSession: Over } = await import("../src/game-session");
    const s = new Over({ ...deps(), tiles: brought.tiles });
    if (snapshot) s.restore(snapshot);
    else s.newGame();
    // A load brings in the tiles its sleepers' chunks are counted from first, behind the loading screen.
    await vi.waitFor(() => expect(s.screen).toBe("playing"));
    play(s);
    expect(reads).toEqual([]);
    // Besides those round it, the tiles of its sleepers and those the GPS route's pages asked for (B3c7), once their
    // fetch is done: since Niecała (ADR-0114, 17.12) the pages' Krakowskie chunks read Niecała's tile -1_1 too
    // (`CONTENT_REACH`), not in round these starts, so its page is still on its way after the 60 steps.
    await vi.waitFor(() => expect(brought.pending()).toBe(0));
    const sleepers = snapshot ? held.registry.tilesOfChunks(savedChunks(snapshot.entities)) : [];
    const paged = held.registry.tilesOfChunks(brought.chunks);
    expect(held.registry.tilesIn()).toEqual(INDEX.tiles.map((t) => t.id).filter((id) => firstMapTiles(INDEX, at).includes(id) || sleepers.includes(id) || paged.includes(id)));
    expect(worldOf(s)).toEqual(world);
  });

  /** A new game over the tiles opened round the start, its ghost reads noted. */
  const overStart = async (port = diskPort()) => {
    const held = await openMapTiles(port, START);
    const stream = new MapTileStream(held, port);
    const reads = noteGhostReads(held.registry);
    vi.resetModules();
    const { GameSession: Over } = await import("../src/game-session");
    const d = deps();
    const s = new Over({ ...d, tiles: stream });
    s.newGame();
    return { s, ui: d.ui, stream, reads, render: d.render, registry: held.registry };
  };

  it("holds the game while the tiles round the player come in, and plays on over them", async () => {
    const { s, stream, reads } = await overStart();
    const p = s.sim.player()!;
    p.position = p.prevPosition = { x: QUAY.x, y: 0, z: QUAY.z };
    const tick = s.sim.tick;
    s.step(EMPTY_INPUT);
    expect([s.sim.tick, stream.ready(QUAY)]).toEqual([tick, false]);
    s.render(0);
    await vi.waitFor(() => expect(stream.ready(QUAY)).toBe(true));
    play(s);
    expect(s.sim.tick).toBe(tick + 60);
    expect(reads).toEqual([]);
  });

  it("rides the metro to the quay once the tiles round its stop are in", async () => {
    const { s, ui, stream, reads } = await overStart();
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
    s.step(EMPTY_INPUT);
    expect(s.sim.domain.metro.ride).toBeNull();
    await vi.waitFor(() => expect(stream.ready(stop)).toBe(true));
    play(s);
    expect(s.sim.domain.metro.ride?.to).toBe("doki");
    expect(reads).toEqual([]);
  });

  it("loads a save off the tiles in behind the map's stage, naming a tile that did not come, and on a retry as the city", async () => {
    const { snapshot, world } = city.get("the quay's east")!;
    const down = { tile: "9_0" };
    const port = diskPort(down);
    const held = await openMapTiles(port, START);
    const reads = noteGhostReads(held.registry);
    vi.resetModules();
    const { GameSession: Over } = await import("../src/game-session");
    const d = deps();
    const s = new Over({ ...d, tiles: new MapTileStream(held, port) });
    s.restore(snapshot!);
    expect([s.screen, d.ui.getState().loading.stage]).toEqual(["loading", "tiles"]);
    await vi.waitFor(() => expect(d.ui.getState().loading.failed).toEqual(["9_0"]));
    expect(s.screen).toBe("loading");
    down.tile = "";
    s.intents.retryLoading();
    await vi.waitFor(() => expect(s.screen).toBe("playing"));
    play(s);
    expect(reads).toEqual([]);
    expect(worldOf(s)).toEqual(world);
  });

  it("takes Kaito's job at the start, and loads that game at the quay, reading no chunk off their tiles (smoke of #1650)", async () => {
    // Once the street knows her, each step looks for the board's crimes in reach, in every district.
    const { s, ui, stream, reads } = await overStart();
    const [x, z, yaw] = nearKaito(s);
    const p = s.sim.player()!;
    p.position = p.prevPosition = { x, y: s.sim.streamer.ground.heightAt(x, z), z };
    p.yaw = p.prevYaw = yaw;
    s.step(EMPTY_INPUT);
    s.step({ ...EMPTY_INPUT, interact: true });
    for (let guard = 0; guard < 10 && !ui.getState().dialogue?.ended; guard++) s.intents.choose(0);
    s.intents.closeDialogue();
    play(s);
    expect(ui.getState().objective).toContain("Hebi courier");
    expect(reads).toEqual([]);
    p.position = p.prevPosition = { x: QUAY.x, y: 0, z: QUAY.z };
    s.step(EMPTY_INPUT);
    s.render(0);
    await vi.waitFor(() => expect(stream.ready(QUAY)).toBe(true));
    s.step(EMPTY_INPUT);
    const port = diskPort();
    const held = await openMapTiles(port, QUAY);
    const atQuay = noteGhostReads(held.registry);
    vi.resetModules();
    const { GameSession: Over } = await import("../src/game-session");
    const loaded = new Over({ ...deps(), tiles: new MapTileStream(held, port) });
    loaded.restore(s.saves.snapshot());
    await vi.waitFor(() => expect(loaded.screen).toBe("playing"));
    play(loaded);
    expect(atQuay).toEqual([]);
  });

  it("asks again for a tile that would not come in the game, ever later, then names it with the way to the title (U1)", async () => {
    // B3c6d3b, U1 of v1643: 30 asks in 30 frames, and the game held without a word.
    const down = diskPort({ tile: "9_0" });
    let frame = 0;
    const asks: number[] = [];
    const { s, ui, reads } = await overStart({ ...down, load: (id, layer) => (id === "9_0" && layer === "chunks" && asks.push(frame), down.load(id, layer)) });
    const p = s.sim.player()!;
    p.position = p.prevPosition = { x: QUAY.x, y: 0, z: QUAY.z };
    // Past the frame a fifth ask would come at without the limit (211 + 240).
    for (; frame < 470; frame++) {
      s.step(EMPTY_INPUT);
      s.render(0);
      await new Promise((r) => setTimeout(r, 0));
    }
    // Retry with Exponential Backoff: the waits double from half a second, and after four asks the game stops asking on
    // its own (some 3.5 s at 60 fps), however long it stands named.
    expect(asks.slice(1).map((f, i) => f - asks[i]!)).toEqual([30, 60, 120]);
    expect(asks).toHaveLength(4);
    expect([s.screen, ui.getState().loading.failed]).toEqual(["loading", ["9_0"]]);
    expect(reads).toEqual([]);
    s.intents.quitToTitle();
    expect(s.screen).toBe("title");
  });

  it("draws behind the title the city of the tiles there are, and the rest once its tile comes (G-2166)", async () => {
    const down = { tile: "9_0" };
    const { s, ui, reads, render, registry } = await overStart(diskPort(down));
    s.render(0);
    const slots = () => (s as unknown as { loop: { deps: { renderSync: { scenerySlots(): readonly string[] } } } }).loop.deps.renderSync.scenerySlots();
    const chunks = () => [...new Set(slots().map((k) => k.split("|")[0]!))];
    const onScreen = new Set<number>();
    const spawn = render.spawn.bind(render);
    render.spawn = (id, view, at) => (onScreen.add(id), spawn(id, view, at));
    render.clear = () => onScreen.clear();
    const frames = async (until: () => boolean) => {
      for (let i = 0; i < 400 && !until(); i++) {
        s.render(0);
        await new Promise((r) => setTimeout(r, 0));
      }
    };
    // On the way from the Old Town to the quay: the city behind her is in, a tile of the quay ahead is not.
    const at = { x: 1700, z: 0 };
    const p = s.sim.player()!;
    p.position = p.prevPosition = { x: at.x, y: 0, z: at.z };
    // In the game and behind the loading screen the picture holds as it was, whatever tiles there are.
    const picture = () => [slots().join(), [...onScreen].sort().join(), render.transforms.get(p.id)?.position.x];
    const held = picture();
    expect(slots().length).toBeGreaterThan(5);
    s.render(0);
    expect([s.screen, ...picture()]).toEqual(["playing", ...held]);
    await frames(() => s.screen === "loading");
    expect(ui.getState().loading.failed).toEqual(["9_0"]);
    s.render(0);
    expect([s.screen, ...picture()]).toEqual(["loading", ...held]);
    s.intents.quitToTitle();
    // The way to the title cleared the game's picture (G-2043).
    expect(onScreen.size).toBe(0);
    s.render(0);
    expect(onScreen.has(p.id)).toBe(true);
    const behind = chunks();
    expect(behind.length).toBeGreaterThan(5);
    expect(behind.filter((c) => !registry.holdsChunk(c))).toEqual([]);
    // Nothing more comes while the tile does not, and the frames read none of it.
    s.render(0);
    expect(chunks()).toEqual(behind);
    expect(reads).toEqual([]);
    // The tile in after all (the loading screen's ask): the city whole again behind the title.
    down.tile = "";
    await s.tiles!.bring(at);
    await frames(() => chunks().some((c) => registry.tilesOfChunks([c]).includes("9_0")));
    expect(chunks().length).toBeGreaterThan(behind.length);
    expect(s.screen).toBe("title");
    expect(reads).toEqual([]);
  });

  it.each([
    ["on the way to the quay, a tile ahead of her out", { x: 1700, z: 0 }],
    ["at the quay's east, none of the tiles round her in", QUAY],
  ])("listens behind the title %s, reading none of the chunks out, and as in the whole city once they come (G-2166)", async (_, at) => {
    // The page's frame gives the listener the place of the drawn player, behind the title too (`main.tsx`).
    const ear = { x: at.x, y: 0, z: at.z };
    const whole = { speakers: chunkSpeakers()(ear), emitters: chunkEmitters()(ear) };
    const disk = diskPort();
    const net = { down: false };
    const { s, reads, stream } = await overStart({ ...disk, load: (id, layer) => (net.down ? Promise.reject(new Error("HTTP 503")) : disk.load(id, layer)) });
    net.down = true;
    const { SynthAudio } = await import("../../engine/src/audio/synth-audio");
    const over = { ...(await import("../../engine/src/audio/radio-speakers")), ...(await import("../../engine/src/audio/room-emitter-ring")) };
    const timer = new ManualTimer();
    const ctx = new FakeAudioContext();
    const audio = new SynthAudio({ createContext: () => ctx.asContext(), setInterval: timer.setInterval, clearInterval: timer.clearInterval, fetchBytes: () => Promise.reject(new Error("no files")) });
    audio.unlock();
    audio.startAmbience();
    const p = s.sim.player()!;
    p.position = p.prevPosition = ear;
    s.intents.quitToTitle();
    const listen = () => {
      s.render(0);
      audio.setListener({ position: p.position, yaw: 0, speed: 0 });
    };
    listen();
    listen();
    expect([s.screen, stream.ready(at), reads]).toEqual(["title", false, []]);
    const [speakers, emitters] = [over.chunkSpeakers(), over.chunkEmitters()];
    // The scenes' speakers, of no chunk, are heard all the same.
    expect(speakers(p.position).length).toBeGreaterThan(0);
    expect(emitters(p.position).length).toBeLessThan(whole.emitters.length);
    expect(reads).toEqual([]);
    net.down = false;
    await s.tiles!.bring(at);
    listen();
    expect(stream.ready(at)).toBe(true);
    expect({ speakers: speakers(p.position), emitters: emitters(p.position) }).toEqual(whole);
    expect(reads).toEqual([]);
  });
});
