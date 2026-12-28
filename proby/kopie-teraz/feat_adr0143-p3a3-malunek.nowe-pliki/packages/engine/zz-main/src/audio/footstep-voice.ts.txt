import type { FootstepProfile } from "@seki/core";
import { MIN_STEP_GAP, STEP_MIN_SPEED, stepInterval } from "./footsteps";

/** Top of hearing (Hz): a lowpass this high leaves the step as recorded. */
export const FULL_BAND = 20000;

/** How one footstep sounds: its loudness, pitch, timbre and the gap to the next on the clock's own. */
export interface FootstepVoice {
  /** Loudness 0..1 the recording (or the synth) plays at. */
  readonly gain: number;
  /** Playback rate over the recording's own: below 1 lower and longer. */
  readonly rate: number;
  /** Lowpass cutoff (Hz); `FULL_BAND` leaves the recording open. */
  readonly cutoff: number;
  /** Seconds between steps while the figure's footfalls do not lead (no figure drawn). */
  readonly interval: number;
}

/**
 * The footstep's sound from her body's profile (ADR-0013, dopisek 13.12) and the speed she moves
 * at, with no tuning of its own:
 * - loudness is the footfall's momentum over the base sprint's, mass times pace, eased by how far
 *   below her gait's speed she goes (a half-pushed stick treads lighter, down to half);
 * - pitch falls with the square root of the mass, as a mass on a spring rings lower;
 * - the timbre opens with the impact's energy, the pace squared: a sneak's rolled foot is a muffled
 *   thud under 2 kHz, a walk dull, a sprint the full recording;
 * - the gap is her stride over her speed.
 * Without a profile (no character yet) the step follows the speed alone, as before.
 */
export const footstepVoice = (profile: FootstepProfile | undefined, speed: number): FootstepVoice => {
  if (!profile) return { gain: Math.min(1, Math.max(0.4, speed / 6.5)), rate: 1, cutoff: FULL_BAND, interval: stepInterval(speed) };
  const push = profile.speed > 0 ? Math.min(1, Math.max(0.5, speed / profile.speed)) : 1;
  return {
    gain: Math.min(1, profile.mass * profile.pace * push),
    rate: 1 / Math.sqrt(Math.max(1, profile.mass)),
    cutoff: Math.min(FULL_BAND, FULL_BAND * profile.pace * profile.pace),
    interval: Math.max(MIN_STEP_GAP, profile.stride / Math.max(speed, STEP_MIN_SPEED)),
  };
};
