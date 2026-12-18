// @ts-expect-error The engine is typed for the browser; the test reads the kit off disk.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { w3 } from "@seki/sim";
import { type Scene, VertexBuffer } from "../src/babylon";
import type { ToonMaterials } from "../src/npr/toon-material";
import { CityKit } from "../src/renderer/city-kit";
import { parseCityKit } from "../src/renderer/city-kit-data";
import { W3View } from "../src/renderer/tessen-w3/w3-view";
import { nullRenderer } from "./fixtures/null-renderer";

const file = (name: string): ArrayBuffer => {
  const b = (readFileSync as (url: URL) => Uint8Array)(new URL(`../../app/public/city/${name}`, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
};

/**
 * W-3's machines on the figures' clock (G-1499): the units on the belts, the arms and the crane move
 * by the clock `frame` gives the characters (the simulation's in a test's snapshot, ADR-0128 stage 2),
 * so two frames of a frozen game draw them the same, as the walks; the frames' own seconds move nothing.
 */
describe("W-3's line in the renderer's frame (G-1499)", () => {
  const setup = () => {
    const renderer = nullRenderer();
    const parts = renderer as unknown as { stage: { scene: Scene }; materials: ToonMaterials; w3: W3View };
    const { scene } = parts.stage;
    const kit = new CityKit(scene, parts.materials, null, parseCityKit(file("city-kit.glb")), { labels: false });
    // In the assembly hall by the belts: the line drawn and moving (High's arms, not low's still ones).
    const view = new W3View({ scene, materials: parts.materials, kit: () => kit, city: () => true, eye: () => w3(2520, 1.6, 418), still: false });
    Object.assign(parts, { w3: view });
    const line = () => Array.from((view as unknown as { line: { getVerticesData(k: string): ArrayLike<number> } }).line.getVerticesData(VertexBuffer.PositionKind));
    return { renderer, line };
  };

  it("holds the units, the arms and the crane over frames with the figures' clock still, and moves them by its steps", () => {
    const { renderer, line } = setup();
    renderer.frame(0.1, 0);
    const before = line();
    // A frozen game on the simulation's clock: the frames take their seconds, the figures' clock stands.
    renderer.frame(0.1, 0);
    renderer.frame(0.1, 0);
    expect(line()).toEqual(before);
    // A step of the game moves them.
    renderer.frame(0.1, 0.1);
    expect(line().some((p, i) => p !== before[i])).toBe(true);
  });
});
