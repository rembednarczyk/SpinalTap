import type { MeshSink } from "../mesh-sink";
import { doorwayFrames } from "./doorway-frame";
import type { FacadeFrame } from "./facade-frame";
import { type ObstacleQuery, type PropPlacer, planBladeHousings, planFacadeExtras, planShopfronts } from "./facade-props";
import { planFarBuilding, planNearBuilding } from "./facade-plan";
import { isLandmarkFrame, planFarLandmark, planLandmarkCables, planLandmarkSigns, planNearLandmark } from "./landmarks";
import { type SignGround, planBuildingSigns } from "./sign-plan";
import { planVenueSigns } from "./venue-plan";
import { designOf } from "./facade2077/assigned";
import { behind, planFacade2077 } from "./facade2077/plan-near";
import type { Overhead } from "./facade2077/taken";
import { planFarVertical, planNearVertical } from "./vertical-plan";
import { planWallClutter } from "./wall-clutter";

/**
 * The buildings of a map city cell, planned into its sinks: a landmark from its recipe
 * (ADR-0062), every other building from the facade plan with the surrounds of its doorways
 * (G-270), its superstructure (ADR-0051), clutter and signs.
 */

/** The far solids of a cell's buildings; `facades` with the fronts of 2077 (ADR-0143), whose windows run on past the doorways near and far alike. */
export const planFarSolids = (far: MeshSink, frames: readonly FacadeFrame[], facades = false): void => {
  for (const f of frames) {
    if (isLandmarkFrame(f)) {
      planFarLandmark(far, f);
      continue;
    }
    planFarBuilding(far, f, facades && designOf(f) !== null);
    planFarVertical(far, f);
  }
};

/**
 * The signs of a cell's buildings; `nameSlot` gives a name's row in the atlas, `lite` (the low
 * quality) draws the venues' signs without their streaks. Apart from the solids, so a cell whose
 * plaques change builds its signs alone (#1349).
 */
export const planFrameSigns = (signs: MeshSink, frames: readonly FacadeFrame[], nameSlot: (name: string) => number | null, ground: SignGround, lite = false): void => {
  for (const f of frames) {
    if (isLandmarkFrame(f)) {
      planLandmarkSigns(signs, f, nameSlot);
      continue;
    }
    planBuildingSigns(signs, f, nameSlot, ground);
    planVenueSigns(signs, f, ground, lite);
  }
};

/**
 * The detailed buildings of a cell; `place` takes the facade props (none on the low quality's `lite`). `over`, what
 * hangs over the cell's streets, builds the fronts of 2077 on the buildings of their table (ADR-0143); null: none.
 */
export const planNearFrames = (sink: MeshSink, frames: readonly FacadeFrame[], lite: boolean, place: PropPlacer | undefined, obstacles: ObstacleQuery, over: Overhead | null = null): void => {
  for (const f of frames) {
    if (isLandmarkFrame(f)) {
      planNearLandmark(sink, f);
      planLandmarkCables(sink, f);
      continue;
    }
    planNearBuilding(sink, f, over !== null && designOf(f) !== null);
    doorwayFrames(sink, f);
    planNearVertical(sink, f, place);
    const built = over && planFacade2077(sink, f, lite, over);
    // The clutter on the walls keeps off what is built there; its draws are the same either way.
    const onWalls = built ? behind(f, built, place) : place;
    if (!lite) planWallClutter(sink, f, onWalls);
    if (!lite && onWalls && place) planFacadeExtras(f, onWalls, obstacles);
    if (place) planBladeHousings(f, place);
    if (!lite && place) planShopfronts(f, place);
  }
};
