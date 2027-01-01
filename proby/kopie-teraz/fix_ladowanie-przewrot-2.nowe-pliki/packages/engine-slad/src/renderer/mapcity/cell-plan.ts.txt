import type { MeshSink } from "../mesh-sink";
import { doorwayFrames } from "./doorway-frame";
import type { FacadeFrame } from "./facade-frame";
import { type ObstacleQuery, type PropPlacer, planBladeHousings, planFacadeExtras, planShopfronts } from "./facade-props";
import { planFarBuilding, planNearBuilding } from "./facade-plan";
import { isLandmarkFrame, monumentLit, planFarLandmark, planLandmarkCables, planLandmarkSigns, planNearLandmark } from "./landmarks";
import { pondHouse } from "./koi-wall";
import { type SignGround, planBuildingSigns } from "./sign-plan";
import { planStreetBladeCases } from "./street-blades";
import { planVenueSigns } from "./venue-plan";
import { designOf } from "./facade2077/assigned";
import { plainDoorGlass } from "./facade2077/door-glass";
import { planFarFacade2077 } from "./facade2077/plan-far";
import { type Fronts2077, behind } from "./facade2077/plan-near";
import { openCourse } from "./facade2077/portal";
import { wornWalls } from "./facade2077/worn";
import { planFarSuper, planNearSuper } from "./superstructure";
import { planFarVertical, planNearVertical } from "./vertical-plan";
import { townWalls } from "./town-walls";
import { drainpipes, planWallClutter } from "./wall-clutter";

/**
 * The buildings of a map city cell, planned into its sinks: a landmark from its recipe
 * (ADR-0062), every other building from the facade plan with the surrounds of its doorways
 * (G-270), its superstructure (ADR-0051), clutter and signs.
 */

/** The far solids of a cell's buildings; `facades` with the fronts of 2077 (ADR-0143), whose windows run on past the doorways near and far alike and whose crowns stand over the eaves, and the superstructures of 2077 (P3b); `runOn`: every other building has the windows of its upper floors run on, so none is cut in half beside a doorway and its frame of light stucco is whole (P1d-2); `rooms`: the windows show what is behind them, so Neon Koi's run on too, for its aquarium (P4). */
export const planFarSolids = (far: MeshSink, frames: readonly FacadeFrame[], facades = false, runOn = false, rooms = false): void => {
  for (const f of frames) {
    if (isLandmarkFrame(f)) {
      monumentLit(far, f, () => planFarLandmark(far, f));
      continue;
    }
    const from = far.vertexCount;
    planFarBuilding(far, f, (facades && designOf(f) !== null) || (rooms && pondHouse(f)) || (runOn && "upper"));
    if (facades && !designOf(f)) townWalls(far, from, far.vertexCount, f);
    if (!facades || !planFarSuper(far, f)) planFarVertical(far, f);
    if (facades && designOf(f)) {
      wornWalls(far, from, f);
      const crown = far.vertexCount;
      planFarFacade2077(far, f);
      wornWalls(far, crown, f);
    }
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
 * The detailed buildings of a cell; `place` takes the facade props (none on the low quality's `lite`). `fronts`: what the
 * fronts of 2077 built on the buildings of their table (ADR-0143), in the sink from its start (`Fronts2077`); null: none. `runOn` and `rooms` as in `planFarSolids`.
 */
export const planNearFrames = (sink: MeshSink, frames: readonly FacadeFrame[], lite: boolean, place: PropPlacer | undefined, obstacles: ObstacleQuery, fronts: Fronts2077["built"] | null = null, runOn = false, rooms = false): void => {
  for (const f of frames) {
    if (isLandmarkFrame(f)) {
      monumentLit(sink, f, () => {
        planNearLandmark(sink, f);
        planLandmarkCables(sink, f);
      });
      continue;
    }
    const front = fronts?.get(f);
    const from = sink.vertexCount;
    planNearBuilding(sink, front ? openCourse(f, front) : f, front !== undefined || (rooms && pondHouse(f)) || (runOn && "upper"));
    if (fronts && !front) townWalls(sink, from, sink.vertexCount, f, lite ? [] : drainpipes(f));
    doorwayFrames(sink, f);
    if (front) wornWalls(sink, from, f);
    else if (rooms) plainDoorGlass(sink, f, lite);
    // With a front of 2077 comes its superstructure of 2077 (P3b), on the houses of that table.
    if (!front || !planNearSuper(sink, f, lite, place)) planNearVertical(sink, f, place);
    // The clutter on the walls keeps off what is built there; its draws are the same either way.
    const onWalls = front ? behind(f, front, place) : place;
    if (!lite) planWallClutter(sink, f, onWalls);
    if (!lite && onWalls && place) planFacadeExtras(f, onWalls, obstacles);
    if (place) planBladeHousings(f, place);
    if (!lite && place) planShopfronts(f, place);
  }
};

/** The cases of the model street's upright signs, near and far alike; `street` is the ground under them, null outside the full look (ADR-0143 F3). */
export function planStreetCases(sink: MeshSink, frames: readonly FacadeFrame[], street: SignGround | null): void {
  if (street) planStreetBladeCases(sink, frames, street);
}
