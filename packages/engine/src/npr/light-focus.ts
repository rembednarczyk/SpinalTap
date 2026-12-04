import { type Camera, Vector3 } from "../babylon";

/**
 * How far ahead of the camera the point light slots are centred (m). The shader has eight slots for the nearest lights
 * (`ToonPointLights`); measured from the camera itself they went to the lights round and behind it, whose light is
 * mostly out of the frame (the reference frame, 4.12: the signs round the camera took the slots, the lantern lighting
 * Neon Koi's wall 22 m ahead). From a point ahead they go to what the view shows, the way a renderer ranks lights by
 * their part in the view. Looking down, the point comes back towards the feet.
 */
export const LIGHT_LOOK_AHEAD = 8;

/** The point the slots are centred on: `LIGHT_LOOK_AHEAD` along the view's direction on the ground, from `eye`. */
export const lightFocus = (eye: { readonly x: number; readonly z: number }, forward: { readonly x: number; readonly z: number }): [number, number] => [
  eye.x + forward.x * LIGHT_LOOK_AHEAD,
  eye.z + forward.z * LIGHT_LOOK_AHEAD,
];

/** The slots' centre for a camera (`lightFocus` along its view). */
export const lightFocusOf = (camera: Camera): [number, number] => lightFocus(camera.position, camera.getDirection(Vector3.Forward()));

/**
 * A part registers its lights from this far from the eye (m) or farther: past the reach of the scenes' lights
 * (`LIGHT_REACH` ranges, 14 m the longest, 35 m) from any centre the view puts ahead, so a light comes in dark, never
 * whole. The tests hold every scene's light to it.
 */
export const LIGHT_REGISTER_REACH = 60;
