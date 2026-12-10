import { describe, expect, it } from "vitest";
import type { Scene } from "../src/babylon";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import { nullRenderer } from "./fixtures/null-renderer";

/**
 * G-1162: a passer-by sitting on a bench of the map sat on a stool-crate of its own, because the facade
 * dropped what the simulation says of the seat (smart objects: the seat is the bench's, the character
 * only uses it). Through the whole `BabylonRenderer`: on the scene's seat no stool, without it the stool.
 */

const at = (x: number) => ({ position: { x, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 });

const stools = (renderer: BabylonRenderer): number =>
  (renderer as unknown as { stage: { scene: Scene } }).stage.scene.transformNodes.filter((n) => n.name.endsWith("-stool")).length;

describe("a seated character through the renderer's facade (G-1162)", () => {
  it("brings no stool onto the scene's seat, and its stool to a doorway", () => {
    const renderer = nullRenderer();
    renderer.spawn(1, { kind: "npc", preset: "civilian" }, at(0));
    renderer.spawn(2, { kind: "npc", preset: "civilian" }, at(3));
    renderer.attachCamera(1);
    renderer.setActivity(1, "sit", { seat: "scene" });
    for (let i = 0; i < 30; i++) renderer.frame(1 / 60);
    expect(stools(renderer)).toBe(0);
    renderer.setActivity(2, "sit");
    for (let i = 0; i < 30; i++) renderer.frame(1 / 60);
    expect(stools(renderer)).toBe(1);
  });
});
