/**
 * Crime, witnesses and heat (ADR-0028). A crime exists only once someone saw it: a civilian who
 * then phones it in, a camera, or a patrol. Heat is the district security's pursuit of the
 * player, from 0 (none) to 3, and drops after the player stays out of sight long enough.
 */
/**
 * `driveBy` and `hitAndRun`: a shot from behind the wheel and a pedestrian struck by her car (ADR-0116 stage 8c);
 * `policeAssault` and `recklessDriving`: a policeman or a patrol car rammed, and driving on the pavement or against the
 * lane's way that she did not stop for (stage 8c2); `brandishing` and `evadingStop`: a weapon in hand she did not put away when a
 * patrol warned her, and a patrol's stop she ran from (stage 8d1); `vandalism` and `carBreakIn`: a parked car or a city camera
 * smashed, and a parked car broken into without driving it off, its trunk too (stage 8d2).
 */
export type CrimeKind =
  | "gunfire"
  | "assault"
  | "murder"
  | "trespass"
  | "hacking"
  | "theft"
  | "driveBy"
  | "hitAndRun"
  | "policeAssault"
  | "recklessDriving"
  | "brandishing"
  | "evadingStop"
  | "vandalism"
  | "carBreakIn";

/** What a patrol of Tessen tells her (ADR-0116 stage 8d1): put the weapon away, or stop for a check. */
export type PoliceWarningKind = "weapon" | "stop";

/** How a crime reached the security: a civilian's call takes a few seconds and can be cut off. */
export type WitnessChannel = "civilian" | "camera" | "patrol";

export type HeatLevel = 0 | 1 | 2 | 3;

export const MAX_HEAT: HeatLevel = 3;

/** How the people on the street respond to a disturbance (ADR-0028), in order of fear. */
export type CrowdState = "calm" | "alarmed" | "fleeing" | "cowering";

/** What made the street notice: the sound or sight of it, heard up to `radius` metres away. */
export type DisturbanceKind = "gunshot" | "fight" | "body" | "alarm" | "hack";
