import type { EntityId } from "@seki/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Cell } from "../src/renderer/mapcity/map-cells";
import type { MapCity } from "../src/renderer/mapcity/map-city";
import { nullRenderer } from "./fixtures/null-renderer";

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
});
