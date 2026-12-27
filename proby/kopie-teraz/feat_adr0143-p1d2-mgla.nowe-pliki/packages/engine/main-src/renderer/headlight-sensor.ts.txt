/**
 * The cars' twilight sensor (ADR-0134 stage 1). Pattern: PodRcr's headlights (`src/render/fx/Headlights.ts`), whose pods
 * light up in a cave's dark: the same hysteresis (on at 0.4 of the dark, off at 0.25, so a lamp at the edge does not
 * flicker), the same start (a flash, a dip, then full light over 0.32 s, as a xenon lamp strikes) and the same fading out
 * over 0.25 s. Here the dark is the night's (`1 − daylight`, ADR-0017) or a roof's over the car (a gate's passage, a room
 * under the floors), whichever is darker; each car's threshold moves by up to ±0.05 by its id, so a street does not light
 * up at one instant. By day the lamps glow as they do (daytime running lights, art. 51 ust. 2 PoRD); the beam and the
 * pool on the road come only with the dipped beam. Pure: no Babylon, no clock of its own.
 */

/** The dark at which the dipped beam comes on, and at which it goes off again (PodRcr's ON_DEPTH, OFF_DEPTH). */
export const HEADLIGHTS_ON = 0.4;
export const HEADLIGHTS_OFF = 0.25;
/** How far one car's thresholds move from the street's, either way, by its id. */
export const THRESHOLD_SPREAD = 0.05;
/** Seconds of the start's flash and dip, and of the fading out (PodRcr's SWITCH_ON, SWITCH_OFF). */
export const SWITCH_ON = 0.32;
export const SWITCH_OFF = 0.25;
/**
 * Seconds a beam stays on at least once on (G-1684): a roof's dark is all or nothing, so a car through a short gate's
 * passage by day would blink; an automatic light switch holds the lights a few seconds after the dark has gone.
 */
export const MIN_ON = 3;

/** How dark it is at a car: the night's or the roof's over it (1 under a roof), the darker. */
export const darknessAt = (daylight: number, covered: boolean): number => (covered ? 1 : Math.max(0, Math.min(1, 1 - daylight)));

/** A car's own shift of both thresholds, −THRESHOLD_SPREAD..THRESHOLD_SPREAD, the same for an id every time. */
export const thresholdShift = (id: number): number => {
  // A 32-bit integer hash (Chris Wellons' lowbias32): neighbouring ids land far apart.
  let h = id >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return ((h >>> 0) / 0xffffffff - 0.5) * 2 * THRESHOLD_SPREAD;
};

/** One car's dipped beam: on or off, the seconds since it last switched, and how bright it is now (0..1). */
export interface HeadlightState {
  on: boolean;
  since: number;
  level: number;
}

export const headlightsOff = (): HeadlightState => ({ on: false, since: SWITCH_OFF, level: 0 });

/**
 * The brightness of a beam `since` seconds after it came on: a flash (0.8), a dip (0.15), then up from 0.6 to full
 * over the rest of SWITCH_ON, as PodRcr's.
 */
export const startLevel = (since: number): number => {
  const t = since / SWITCH_ON;
  return t >= 1 ? 1 : t < 0.25 ? 0.8 : t < 0.5 ? 0.15 : 0.6 + 0.4 * t;
};

/**
 * Moves a car's beam `dt` seconds on at a `dark` (`darknessAt`) with its threshold `shift` (`thresholdShift`): on past
 * HEADLIGHTS_ON + shift, off below HEADLIGHTS_OFF + shift but not before MIN_ON seconds on, the level after the start or
 * fading. A null `dt` (the
 * reference frame, a frozen world) settles it at once: whole or out, as the light slots settle (G-030). Returns the state.
 */
export const stepHeadlights = (s: HeadlightState, dark: number, shift: number, dt: number | null): HeadlightState => {
  const want = s.on ? dark > HEADLIGHTS_OFF + shift || (dt !== null && s.since < MIN_ON) : dark > HEADLIGHTS_ON + shift;
  if (want !== s.on) {
    s.on = want;
    s.since = 0;
  }
  if (dt === null) {
    s.since = s.on ? SWITCH_ON : SWITCH_OFF;
    s.level = s.on ? 1 : 0;
    return s;
  }
  s.since += Math.max(0, dt);
  s.level = s.on ? startLevel(s.since) : Math.max(0, s.level - Math.max(0, dt) / SWITCH_OFF);
  return s;
};
