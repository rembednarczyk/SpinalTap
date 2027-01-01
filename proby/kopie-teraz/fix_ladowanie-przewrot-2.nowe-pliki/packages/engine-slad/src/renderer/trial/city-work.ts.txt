import { RenderTargetTexture } from "../../babylon";
import type { WorkPart, WorkSplit } from "../../perf/frame-work";
import type { BabylonRenderer } from "../babylon-renderer";
import { SheetChains } from "../sheet-chains";
import { SpringBones } from "../spring-bones";
import type { Stage } from "../stage";

export interface CityWorkDeps {
  readonly stage: Pick<Stage, "scene" | "glow" | "pacer">;
  readonly renderer: BabylonRenderer;
  /** The pacer held a frame back: the card had too many unfinished. */
  readonly refused?: () => void;
}

/**
 * Names the renderer's parts of the processor's time in `split` (`?koszt=`). It stands in front of their calls from outside,
 * so the player's game, which never calls it, counts nothing at all.
 */
export const countCityWork = (split: WorkSplit, { stage, renderer, refused }: CityWorkDeps): void => {
  const { vehicles, shadow, lineArt } = renderer;
  split.watch(renderer["characters"], "update", () => "poses");
  split.watch(renderer["crowd"], "update", () => "poses");
  split.watch(SpringBones.prototype, "update", () => "springs");
  split.watch(SheetChains.prototype, "update", () => "springs");
  split.watch(renderer["drones"], "update", () => "drones");
  // Their vertices are written as the scene asks whether they are in the view, inside its drawing.
  split.watch(renderer["drones"], "show", () => "drones");
  split.watch(vehicles, "update", () => "cars");
  split.watch(stage.pacer, "canDraw", () => "ask", (can) => {
    if (can === false) refused?.();
  });
  split.watch(stage.pacer, "drawn", () => "ask");
  // Asked at every call: the glow and the buffer make their textures anew with the screen's size.
  const targetPart = (target: RenderTargetTexture): WorkPart | null => {
    if (target === shadow.texture || target === shadow.movingTexture) return "shadow";
    if (target === lineArt?.geometryBuffer.getGBuffer()) return "buffer";
    return target === stage.glow["_mainTexture"] ? "effects" : null;
  };
  split.watch(RenderTargetTexture.prototype, "render", targetPart);
  split.watch(stage.glow, "render", () => "effects");
  split.watch(stage.scene.postProcessManager, "_finalizeFrame", () => "effects");
};
