import type { Camera, GlowLayer, Scene } from "../babylon";
import { marksScene } from "./city-look";
import { CONTACT_SHADE } from "./contact-shade";
import type { FewerPixels } from "./fewer-pixels";
import { keepGlowBehindFigures } from "./figure-glow";
import { leafWindInDepth } from "./leaf-wind-clock";
import { keepMarks } from "./light-mark";
import { LineArt, inkLightOf } from "./line-art";
import { paintPassFor } from "./paint-pass";
import { type RenderQuality, qualityTier } from "./quality";
import type { ToonMaterials } from "./toon-material";
import { WetMirrorPass } from "./wet-mirror-pass";

export interface ScenePasses {
  readonly materials: ToonMaterials;
  readonly quality: RenderQuality | undefined;
  /** The trial of fewer pixels (ADR-0079 K2). */
  readonly pixels?: FewerPixels | undefined;
  /** The glow of the city's lights. */
  readonly glow: GlowLayer;
  /** How far the scanner is on, 0..1. */
  readonly scan: () => number;
}

/**
 * The passes on the scene's own picture, in the order they are drawn: the reflections of the wet street (P1c), the paint of the trial look (ADR-0143 P1d-1), the
 * contact shade and the ink. They go on the camera as they are built, before the speed lines and the grading, so the ink
 * lies sharp on the paint and gets graded too. The line art, null where the quality has none.
 */
export const buildScenePasses = (scene: Scene, camera: Camera, { materials, quality = "high", glow, scan, pixels }: ScenePasses): LineArt | null => {
  const tier = qualityTier(quality);
  if (marksScene(materials.cityLook)) keepMarks(scene.getEngine());
  let lineArt: LineArt | null = null;
  // In front of the paint: what the street mirrors is painted with it.
  if (materials.cityLook.wet && tier.lineArt) new WetMirrorPass(scene, camera, { materials, quality, depth: () => lineArt?.geometryBuffer ?? null });
  paintPassFor(scene, camera, { look: materials.cityLook, quality, depth: tier.lineArt ? () => lineArt?.geometryBuffer ?? null : null, scan, ambient: () => materials.currentRig.ambient });
  if (!tier.lineArt) return null;
  lineArt = new LineArt(scene, camera, { contactShade: tier.contactShade ? CONTACT_SHADE : null, painted: inkLightOf(materials), sheet: materials.sheet, ...(pixels ? { pixels } : {}) });
  lineArt.geometryBuffer.renderTransparentMeshes = false;
  if (materials.sheet) keepGlowBehindFigures(scene, glow, lineArt.geometryBuffer);
  leafWindInDepth(lineArt.geometryBuffer, materials.wind);
  return lineArt;
};
