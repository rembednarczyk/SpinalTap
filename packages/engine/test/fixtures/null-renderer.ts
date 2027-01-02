import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { GlowLayer, Scene } from "../../src/babylon";
import { BabylonRenderer, type RendererOptions } from "../../src/renderer/babylon-renderer";
import type { LargerCanvas } from "../../src/renderer/canvas-size";
import type { Stage, StageOptions } from "../../src/renderer/stage";

/**
 * The whole `BabylonRenderer` facade over a `NullEngine` (ADR-0046: the wiring of its parts, without a browser), for the
 * tests of what one part hands another. Two things Node has not are stood in: a canvas for the drawn textures (the sign
 * atlas, the letters: a 2D context that draws nothing) and the geometry buffer the line art reads (a `NullEngine` cannot
 * make multiple render targets). Medium quality by default: the line art and the drones, without the contact shade's pass.
 */
const context: unknown = new Proxy(function () {}, {
  get: (_t, key) => (key === "measureText" ? () => ({ width: 10 }) : key === "getImageData" ? () => ({ data: new Uint8ClampedArray(4) }) : () => context),
  set: () => true,
  apply: () => context,
});

const canvas = (width: number, height: number) => ({ width, height, getContext: () => context });

export const nullRenderer = (options: RendererOptions = {}, stageOptions: Partial<StageOptions> = {}, larger: Pick<LargerCanvas, "canvasSize"> | null = null): BabylonRenderer => {
  // Set each time: another file in the shared worker may have left a canvas whose context lacks what the renderer calls.
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas = function (width: number, height: number) {
    return canvas(width, height);
  };
  const engine = new NullEngine();
  const scene = new Scene(engine);
  const glow = new GlowLayer("glow", scene);
  const gbuffer = { enableNormal: false, enableDepth: false, normalsAreUnsigned: true, renderTransparentMeshes: true, getGBuffer: () => ({ textures: [], onAfterUnbindObservable: { add: () => null } }), getTextureIndex: () => 0, isReady: () => false };
  (scene as unknown as { enableGeometryBufferRenderer: () => unknown }).enableGeometryBufferRenderer = () => gbuffer;
  const stage = { engine, scene, glow, canvas: canvas(1280, 720), options: { quality: "medium", ...stageOptions }, larger, pacer: { canDraw: true, canWarmUp: true, drawn: () => {}, reset: () => {} }, setRenderResolution: () => {}, dispose: () => engine.dispose() };
  return new BabylonRenderer(stage as unknown as Stage, { farCity: false, ...options });
};
