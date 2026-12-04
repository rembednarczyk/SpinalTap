/**
 * The point light slots (`ToonPointLights`) go to the lights most important at one point, the focus: what the camera
 * follows (the player, the metro car, the reference view's figure), else the camera itself, as for the shadow. Unity's
 * forward renderer ranks the lights by their importance to each lit object; the shader's slots are shared by every
 * material, so they are ranked for the one the view is about. Measured from the camera alone, the slots went to the lights
 * round and behind it (the reference frame, 4.12: the signs round the camera, 5 m behind Seki, took them from the lamp
 * lighting Neon Koi's wall); a point 8 m ahead of the camera swept round at 24 m/s when the view turned (3 rad/s) and
 * traded the slots as it went. The followed figure stays put while the view turns round it, and so do the slots.
 *
 * The focus is never farther than this from the camera (m): the car chase's 6.5 m, the reference view's 5.3 m.
 */
export const LIGHT_FOCUS_FROM_EYE = 8;

/**
 * A part registers its lights from this far from the eye (m) or farther: past the reach of the scenes' lights
 * (`lightReach`, 43 m for the longest range of 14 m) from a focus up to `LIGHT_FOCUS_FROM_EYE` away, so a light comes in
 * dark, never whole. The tests hold every scene's light to it.
 */
export const LIGHT_REGISTER_REACH = 60;
