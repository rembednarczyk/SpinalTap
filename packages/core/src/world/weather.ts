import { mulberry32Output } from "../math/mulberry32";
import { type GameClock, SECONDS_PER_HOUR } from "../time/game-clock";

/**
 * The weather of Lublin 2077 (ADR-0112): a pure function of the run's seed and the game clock, so
 * a load, a replay and a headless test see the same sky at the same tick and nothing is saved.
 *
 * Pattern: value noise over time (smooth random curves sampled from the clock, as games derive
 * weather and wind from time), one curve per channel: cloud, precipitation, morning fog, smog. The
 * state is read off the channels by thresholds. Unlike a Markov chain of states (WGEN, Richardson
 * 1981, the ADR's first sketch) it needs no walk from the first day to know today's sky, and its
 * changes are continuous: rain only grows out of drizzle under cloud, a storm only out of rain.
 * The thresholds are set for the climate the user chose (29.11): rain of any kind some 25-30% of
 * the time, more than the real Lublin's, for the neon in the rain; `weather.test.ts` measures it.
 */

export type WeatherId = "clear" | "overcast" | "drizzle" | "rain" | "storm" | "fog" | "smog";

export const WEATHER_IDS: readonly WeatherId[] = ["clear", "overcast", "drizzle", "rain", "storm", "fog", "smog"];

/** The sky at a moment: its state and the channels it was read from, all 0-1, for the look and the sound. */
export interface Weather {
  readonly id: WeatherId;
  /** How much of the sky is cloud. */
  readonly cloud: number;
  /** How hard it falls: 0 dry, up to 1 in a storm's downpour. */
  readonly rain: number;
  /** Fog's and smog's density in the air. */
  readonly fog: number;
  readonly smog: number;
  /** How wet the streets are: up in the rain, drying for hours after it. */
  readonly wetness: number;
}

/** A channel's curve: random knots `hours` apart, eased between, two octaves. */
interface Curve {
  readonly key: number;
  readonly hours: number;
}

const CLOUD: Curve = { key: 0x636c6f75, hours: 5 };
const PRECIP: Curve = { key: 0x7261696e, hours: 3.5 };
const FOG: Curve = { key: 0x666f6721, hours: 3 };
const SMOG: Curve = { key: 0x736d6f67, hours: 7 };

/** Precipitation's thresholds on its curve: drizzle, rain, storm (set by `weather.test.ts`'s shares). */
const DRIZZLE_AT = 0.63;
const RAIN_AT = 0.685;
const STORM_AT = 0.82;
/** Cloud thickens ahead of the rain: within this of drizzle's threshold the sky is overcast at least. */
const CLOUD_AHEAD = 0.07;
const OVERCAST_AT = 0.57;
/** The cloud's thickening ahead of the rain is eased over this rise of the precipitation curve. */
const CLOUD_EASE = 0.12;
/** Fog lies in the valleys of the Bystrzyca and the Czechówka in the small hours and the morning. */
const FOG_AT = 0.46;
const FOG_HOURS: readonly [number, number] = [3, 11];
const SMOG_AT = 0.64;

/** A number in [0, 1) for the seed, the curve and a knot. */
const knot = (seed: number, key: number, k: number): number => mulberry32Output((Math.imul(seed >>> 0, 0x9e3779b1) ^ Math.imul(key, 0x85ebca6b) ^ Math.imul(k, 0xc2b2ae35)) >>> 0);

/** The value noise of one octave at `t` hours: smoothstep between the knots either side. */
const octave = (seed: number, key: number, t: number): number => {
  const k = Math.floor(t);
  const f = t - k;
  const s = f * f * (3 - 2 * f);
  return knot(seed, key, k) * (1 - s) + knot(seed, key, k + 1) * s;
};

/** A channel's curve at `hours` of game time, 0-1: a slow octave and a faster one at a third of its weight. */
const curve = (seed: number, c: Curve, hours: number): number => (octave(seed, c.key, hours / c.hours) * 3 + octave(seed, c.key + 1, (hours * 2.3) / c.hours)) / 4;

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/** 0 below `from`, 1 above `to`, smoothstep between: a channel eased in instead of switched on. */
const ramp = (v: number, from: number, to: number): number => {
  const t = clamp01((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Fog's and smog's ease below their thresholds and the curve's rise to their full density over them. */
const HAZE_EASE = 0.05;
const HAZE_THICK = 0.2;
/** From this density on the sky is foggy or smoggy (the state); below it the haze is only in the air. */
const HAZE_STATE = 0.35;
/** Fog and smog clear over this rise of the precipitation curve as the drizzle comes. */
const DRY_EASE = 0.1;

/** How much of the morning's fog the hour allows: none before 3:00 or after 11:00, an hour's ease at either end. */
const morningOf = (hours: number): number => {
  const h = ((hours % 24) + 24) % 24;
  return ramp(h, FOG_HOURS[0], FOG_HOURS[0] + 1) * (1 - ramp(h, FOG_HOURS[1] - 1, FOG_HOURS[1]));
};

/** How hard it falls at `hours` (0 below drizzle's threshold, 1 at a storm's height). */
const rainAt = (seed: number, hours: number): number => clamp01((curve(seed, PRECIP, hours) - DRIZZLE_AT) / (STORM_AT + 0.08 - DRIZZLE_AT));

/** How long the streets take to dry after the rain stops (game hours to lose two thirds of the wet). */
const DRYING_HOURS = 1.5;
/** How far back the wet is looked for, and how often (game hours). */
const WET_BACK = 4;
const WET_STEP = 1 / 6;

/** The wet of the streets: the hardest rain of the last hours, faded by how long ago it fell. */
const wetnessAt = (seed: number, hours: number): number => {
  let wet = 0;
  for (let back = 0; back <= WET_BACK; back += WET_STEP) {
    const r = rainAt(seed, hours - back);
    if (r > 0) wet = Math.max(wet, Math.min(1, r * 3) * Math.exp(-back / DRYING_HOURS));
  }
  return wet;
};

/**
 * The share of the full rain (the look and the sound the city had before ADR-0112, when it
 * always rained) for how hard it falls (`Weather.rain`): drizzle as fine drops, a storm as all of it.
 */
export const rainShare = (rain: number): number => (rain > 0 ? 0.15 + 0.85 * Math.min(1, rain) : 0);

/** The sky over the city at `clock` for the run's `seed` (ADR-0112). */
export const weatherAt = (seed: number, clock: GameClock): Weather => {
  const hours = clock.seconds / SECONDS_PER_HOUR;
  const precip = curve(seed, PRECIP, hours);
  const cloudCurve = curve(seed, CLOUD, hours);
  const fogCurve = curve(seed, FOG, hours);
  const smogCurve = curve(seed, SMOG, hours);
  const rain = rainAt(seed, hours);
  const wetness = wetnessAt(seed, hours);
  // Every channel eases in and out (ADR-0112: the renderer follows them without a jump): the cloud
  // thickens ahead of the rain, fog and smog clear as it begins, fog lies only in the morning's hours.
  const ahead = ramp(precip, DRIZZLE_AT - CLOUD_EASE, DRIZZLE_AT);
  const cloud = clamp01(Math.max(cloudCurve, ahead * (0.7 + rain * 0.3)));
  const dry = 1 - ramp(precip, DRIZZLE_AT - DRY_EASE, DRIZZLE_AT);
  const fog = morningOf(hours) * ramp(fogCurve, FOG_AT - HAZE_EASE, FOG_AT + HAZE_THICK) * dry;
  const smog = ramp(smogCurve, SMOG_AT - HAZE_EASE, SMOG_AT + HAZE_THICK) * dry;
  const overcast = cloudCurve > OVERCAST_AT || precip > DRIZZLE_AT - CLOUD_AHEAD;
  const id: WeatherId =
    precip > STORM_AT ? "storm" : precip > RAIN_AT ? "rain" : precip > DRIZZLE_AT ? "drizzle" : fog >= HAZE_STATE ? "fog" : smog >= HAZE_STATE ? "smog" : overcast ? "overcast" : "clear";
  return { id, cloud, rain, fog, smog, wetness };
};

/**
 * A sky of each state as the run's curves give it on average (their means over 240 days, 30.11),
 * for the debug page's `?weather=` and the snapshots that hold one (ADR-0112 §5).
 */
const TYPICAL: Readonly<Record<WeatherId, Omit<Weather, "id">>> = {
  clear: { cloud: 0.35, rain: 0, fog: 0, smog: 0, wetness: 0 },
  overcast: { cloud: 0.7, rain: 0, fog: 0, smog: 0, wetness: 0 },
  drizzle: { cloud: 0.75, rain: 0.1, fog: 0, smog: 0, wetness: 0.45 },
  rain: { cloud: 0.85, rain: 0.45, fog: 0, smog: 0, wetness: 0.95 },
  storm: { cloud: 0.95, rain: 0.85, fog: 0, smog: 0, wetness: 1 },
  fog: { cloud: 0.5, rain: 0, fog: 0.8, smog: 0, wetness: 0 },
  smog: { cloud: 0.5, rain: 0, fog: 0, smog: 0.75, wetness: 0 },
};

/** The typical sky of a state (`?weather=rain`), held whatever the clock says. */
export const typicalWeather = (id: WeatherId): Weather => ({ id, ...TYPICAL[id] });

/** The state a word names (`?weather=` on the debug page), or null for any other word. */
export const weatherIdOf = (word: string | null): WeatherId | null => WEATHER_IDS.find((id) => id === word) ?? null;
