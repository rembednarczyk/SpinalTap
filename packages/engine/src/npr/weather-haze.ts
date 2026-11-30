import { type LightingRig, mixHex } from "./lighting";

/** The air's haze of the sky (ADR-0112): fog's and smog's density, 0-1 (`Weather.fog`, `Weather.smog`). */
export interface Haze {
  readonly fog: number;
  readonly smog: number;
}

/** No haze: the rig as the time of day and the district give it (the look before ADR-0112 stage 2b). */
export const CLEAR_AIR: Haze = { fog: 0, smog: 0 };

/**
 * How much thicker the air is in a full fog and a full smog. The toon fog falls off as
 * `1 - exp(-(d * density)^2)`: the day's 0.007 hides some 40% at 100 m; the run's typical fog (0.8,
 * x5.4) hides 90% at 40 m, a real fog's visibility, and a full one at 33 m; the typical smog (0.75,
 * x2.8) three quarters at 60 m, a thick brown haze down a street. Measured on Krakowskie (30.11):
 * a third of this left the street's far end hardly greyer, the grade flattening the rest.
 */
const FOG_THICKENS = 5.5;
const SMOG_THICKENS = 2.4;

/**
 * The haze's own colour by day and by night. Fog is a pale grey, lit by the lamps at night (a glow,
 * not black); smog a dirty yellow-brown (ADR-0112 §4), its night a brown glow over the neon.
 */
const FOG_TINT = { day: "#aab0b4", night: "#3a3f44" } as const;
const SMOG_TINT = { day: "#9c8650", night: "#40331f" } as const;
/** How far the haze's colour takes over the fog's at full density. */
const FOG_COLOURS = 0.85;
const SMOG_COLOURS = 0.85;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/**
 * The rig under the sky's haze (ADR-0112 §4): fog and smog thicken the toon fog and tint it, every
 * material, the far city, the skyline and the signs following the rig as they do the time of day.
 * Pattern: exponential-squared distance fog (the fixed-function `GL_EXP2` fog, Babylon's
 * `FOGMODE_EXP2`) with its density and colour driven by the weather, as engines' volumetric-less
 * weather does it. The rig unchanged in clear air, so the snapshots of a dry sky keep their look.
 */
export const rigWithHaze = (rig: LightingRig, haze: Haze, daylight: number): LightingRig => {
  const fog = clamp01(haze.fog);
  const smog = clamp01(haze.smog);
  if (fog === 0 && smog === 0) return rig;
  const t = clamp01(daylight);
  const fogTint = mixHex(FOG_TINT.night, FOG_TINT.day, t);
  const smogTint = mixHex(SMOG_TINT.night, SMOG_TINT.day, t);
  const withSmog = mixHex(rig.fogColor, smogTint, smog * SMOG_COLOURS);
  return {
    ...rig,
    fogColor: mixHex(withSmog, fogTint, fog * FOG_COLOURS),
    fogDensity: rig.fogDensity * (1 + fog * FOG_THICKENS + smog * SMOG_THICKENS),
  };
};
