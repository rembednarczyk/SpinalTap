import type { Transform, Vec3 } from "@seki/core";
import { type MetroRideView, namesFocus } from "./metro-ride";

/** Where the parts of a renderer frame centre their work (`frameFocus`). */
export interface FrameFocus {
  /**
   * The moon shadow's square and the point light slots (`light-focus.ts`): the figure the camera
   * follows, on foot or at the wheel; else the camera (a metro ride, the reference view, no player).
   */
  readonly light: Vec3;
  /**
   * The plaques' names (`NameRows`) and the order the map's cells build in (`MapCity.flush`): the
   * destination's platform on a metro ride, where the rider and the scenery's rings already are
   * (#1349); else `light`.
   */
  readonly place: Vec3;
  /** The car the camera chases (`VehicleViews`, #1347): the followed figure at the wheel; null on foot. */
  readonly chase: Vec3 | null;
}

/**
 * The places one renderer frame hands its parts, in one pure function, so a test holds what
 * `BabylonRenderer.frame` passes on (the names' focus on a ride, the chased car) without a
 * browser or a whole renderer.
 */
export const frameFocus = (target: Transform | null, ride: MetroRideView | null, eye: Vec3): FrameFocus => {
  const light = target && !ride ? target.position : eye;
  return { light, place: namesFocus(ride, light), chase: target?.seat === "driver" ? target.position : null };
};
