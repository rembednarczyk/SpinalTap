// @ts-expect-error The engine is typed for the browser; the test reads the file off disk.
import { readFileSync } from "node:fs";
import type { EntityId } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Scene } from "../src/babylon";
import type { CityKitLoader } from "../src/renderer/city-kit-loader";
import type { FrameWork } from "../src/renderer/frame-work";
import type { Cell } from "../src/renderer/mapcity/map-cells";
import type { MapCity } from "../src/renderer/mapcity/map-city";
import type { RendererLoading } from "../src/renderer/renderer-loading";
import type { VehicleViews } from "../src/renderer/vehicle-views";
import { nullRenderer } from "./fixtures/null-renderer";

const cityBytes = (name: string): Uint8Array<ArrayBuffer> => (readFileSync as (url: URL) => Uint8Array<ArrayBuffer>)(new URL(`../../app/public/city/${name}`, import.meta.url));
const kitBytes = (): Uint8Array<ArrayBuffer> => cityBytes("city-kit.glb");

/** The player's place; the test's city is one building by it. */
const START = { x: 20, z: 20 };

/**
 * The start's pace of the city's detail in the real `BabylonRenderer` (G-2132): `start-city.test.ts` drives the parts with
 * a frame loop of its own, so it does not see whether the renderer tells the loading of its props files and the city of its pace.
 */
describe("the renderer's pace of the city's detail at a start (G-2132)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("holds the detail for the first try of a lost kit alone, and at the next start for the kit that came late to go in (G-2130)", async () => {
    const asks: ((r: Response | Error) => void)[] = [];
    vi.stubGlobal("fetch", () => new Promise<Response>((ok, no) => asks.push((r) => (r instanceof Error ? no(r) : ok(r)))));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const renderer = nullRenderer({ cityKit: "city-kit.glb" }, { quality: "low" });
    const { stage, loading, cityKit } = renderer as unknown as { stage: { scene: { whenReadyAsync: () => Promise<void>; isReady: () => boolean; dispose: () => void } }; loading: RendererLoading; cityKit: CityKitLoader };
    stage.scene.whenReadyAsync = async () => {};
    stage.scene.isReady = () => true;
    const start = () => {
      const run = { over: false };
      void renderer.prepare({ x: START.x, y: 0, z: START.z }, () => {}).then(() => (run.over = true));
      return run;
    };
    const frame = async (dt = 1 / 60) => {
      for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
      renderer.frame(dt);
    };
    const first = start();
    for (let i = 0; i < 5; i++) await frame();
    expect(loading.pace).toBe("hold");
    asks.shift()!(new TypeError("Failed to fetch"));
    // The next frame, not the five seconds of the file's clock.
    await frame();
    expect([loading.pace, asks.length]).toEqual(["start", 0]);
    for (let i = 0; i < 20 && !first.over; i++) await frame();
    expect(first.over).toBe(true);
    // The second ask, in play, comes: the kit goes in behind the next loading screen, before the detail is built.
    await frame(5);
    await frame();
    expect(asks).toHaveLength(1);
    asks.shift()!(new Response(kitBytes()));
    await frame();
    expect(cityKit.kit).toBeNull();
    const wentIn: string[] = [];
    vi.spyOn(cityKit as unknown as { takeKit: () => void }, "takeKit").mockImplementation(() => void wentIn.push(loading.pace));
    const second = start();
    expect(loading.pace).toBe("hold");
    for (let i = 0; i < 20 && !second.over; i++) await frame();
    expect([second.over, wentIn]).toEqual([true, ["hold"]]);
    stage.scene.dispose();
  });

  it("holds the detail till the city kit's files answer, then builds it at the start's pace, and at the game's once it is over", async () => {
    // The kit's file: under way till `answer`, then missing (the loader keeps the plain blocks and settles).
    let answer = () => {};
    const kit = new Promise<Response>((r) => (answer = () => r(new Response(null, { status: 404 }))));
    vi.stubGlobal("fetch", () => kit);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    // The phones' quality: without the line art, whose geometry buffer the fixture only stands in for.
    const renderer = nullRenderer({ cityKit: "city-kit.glb" }, { quality: "low" });
    const { scene } = (renderer as unknown as { stage: { scene: { whenReadyAsync: () => Promise<void>; isReady: () => boolean; dispose: () => void } } }).stage;
    // No shaders to compile without a GPU: the scene is ready at once.
    scene.whenReadyAsync = async () => {};
    scene.isReady = () => true;
    const outline = [{ x: -10, z: -8 }, { x: 10, z: -8 }, { x: 10, z: 8 }, { x: -10, z: 8 }];
    const at = { position: { x: START.x + 40, y: 0, z: START.z + 40 }, yaw: 0, pitch: 0, speed: 0 };
    renderer.spawn(900001 as EntityId, { kind: "building", outline, height: 14, levels: 4, use: "commercial", look: 1, shopfront: true }, at);
    const city = (renderer as unknown as { map: { current: MapCity } }).map.current;
    const near = () => [...(city as unknown as { cells: Map<string, Cell> }).cells.values()].filter((c) => c.near !== null).length;
    // No player to follow: the camera stays where it is put.
    renderer.rig.camera.position.set(START.x, 2, START.z);
    let over = false;
    void renderer.prepare({ x: START.x, y: 0, z: START.z }, () => {}).then(() => (over = true));
    /** Frames until `done`, each after what the files and the preparation do between frames. */
    const paces: string[] = [];
    const frames = async (n: number, done = () => false) => {
      for (let f = 0; f < n && !done(); f++) {
        await new Promise((r) => setTimeout(r, 0));
        renderer.frame(1 / 60);
        if (paces.at(-1) !== city.pace) paces.push(city.pace);
      }
    };
    await frames(5);
    expect([paces, near()]).toEqual([["hold"], 0]);
    answer();
    await frames(200, () => over);
    expect(over).toBe(true);
    await frames(1);
    expect(paces).toEqual(["hold", "start", "play"]);
    expect(near()).toBeGreaterThan(0);
    scene.dispose();
  });

  it("lays the cars out once, with their looks, behind the loading screen: not for the kit alone while its props files are on their way (G-2139)", async () => {
    let answer = () => {};
    const props = new Promise<Response>((r) => (answer = () => r(new Response(cityBytes("vehicle-props.glb")))));
    vi.stubGlobal("fetch", (url: string) => (url.includes("props") ? props : Promise.resolve(new Response(kitBytes()))));
    const renderer = nullRenderer({ cityKit: "city-kit.glb", cityProps: ["vehicle-props.glb"] }, { quality: "low" });
    const { stage, loading, cityKit, vehicles } = renderer as unknown as { stage: { scene: { whenReadyAsync: () => Promise<void>; isReady: () => boolean; dispose: () => void } }; loading: RendererLoading; cityKit: CityKitLoader; vehicles: VehicleViews };
    stage.scene.whenReadyAsync = async () => {};
    stage.scene.isReady = () => true;
    const looks: boolean[] = [];
    const update = vehicles.update.bind(vehicles);
    vi.spyOn(vehicles, "update").mockImplementation((...of) => (looks.push(cityKit.kit?.loadedProps != null), update(...of)));
    renderer.spawn(900002 as EntityId, { kind: "vehicle", model: "taxi", tint: 1, parked: true }, { position: { x: START.x + 5, y: 0, z: START.z }, yaw: 0, pitch: 0, speed: 0 });
    let over = false;
    /** The vertices of the parked cars standing as the loading screen goes. */
    let ready = 0;
    void renderer.prepare({ x: START.x, y: 0, z: START.z }, () => {}).then(() => {
      over = true;
      ready = (stage.scene as unknown as Scene).getMeshByName("parked")?.getTotalVertices() ?? 0;
    });
    const frames = async (n: number, done = () => false) => {
      for (let f = 0; f < n && !done(); f++) {
        await new Promise((r) => setTimeout(r, 0));
        renderer.frame(1 / 60);
      }
    };
    await frames(50, () => cityKit.kit !== null);
    await frames(3);
    expect([cityKit.kit !== null, loading.pace, looks]).toEqual([true, "hold", []]);
    answer();
    await frames(200, () => over);
    expect([over, looks.includes(false)]).toEqual([true, false]);
    expect(ready).toBeGreaterThan(100);
    stage.scene.dispose();
  });
});

/** A character's file that comes in play is worked out over the frames (ADR-0142 C4), one behind the loading screen and in a game stepped by hand at once. */
describe("the renderer's time for the files of characters", () => {
  it("is half a slice of a frame in play, and has no end behind the loading screen or in a game stepped by hand", () => {
    const renderer = nullRenderer({}, { quality: "low" });
    const { stage, loading, characters } = renderer as unknown as { stage: { scene: { dispose: () => void } }; loading: RendererLoading; characters: { library: { work: FrameWork } } };
    const slices = vi.spyOn(characters.library.work, "run");
    renderer.frame(1 / 60);
    renderer.frame(0.2);
    loading.stepped = true;
    renderer.frame(1 / 60);
    loading.stepped = false;
    void renderer.prepare({ x: START.x, y: 0, z: START.z }, () => {});
    expect(loading.pace).not.toBe("play");
    renderer.frame(1 / 60);
    expect(slices.mock.calls.map(([ms]) => ms)).toEqual([4, 10, Infinity, Infinity]);
    loading.cancel();
    stage.scene.dispose();
    vi.restoreAllMocks();
  });
});
