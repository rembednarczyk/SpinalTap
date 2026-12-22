import { mulberry32Output } from "../math/mulberry32";
import { GAME_SECONDS_PER_REAL_SECOND } from "../time/game-clock";
import type { Weather } from "./weather";

/**
 * A strike of lightning in a storm (ADR-0112 §4): when it flashes, how far off, how bright, and how
 * long its thunder takes to come (sound at 343 m/s).
 */
export interface LightningStrike {
  /** Game seconds of the flash. */
  readonly at: number;
  /** How far off it struck, km. */
  readonly distance: number;
  /** How bright the flash and how loud the thunder, 0-1: the nearer the stronger. */
  readonly strength: number;
  /** Real seconds from the flash to its thunder. */
  readonly thunderDelay: number;
}

/** The storm's schedule is drawn per slot of this many game seconds (8 real seconds). */
export const STRIKE_SLOT = 8 * GAME_SECONDS_PER_REAL_SECOND;
const KEY = 0x6c696768;
const SPEED_OF_SOUND = 0.343;

/** A number in [0, 1) for the seed, a slot and a draw. */
const draw = (seed: number, slot: number, k: number): number =>
  mulberry32Output((Math.imul(seed >>> 0, 0x9e3779b1) ^ Math.imul(KEY + k, 0x85ebca6b) ^ Math.imul(slot, 0xc2b2ae35)) >>> 0);

/** How stormy the sky is, 0-1: none outside a storm; a storm's rain of 0.65 a light one, 0.95 the heaviest. */
export const stormIntensity = (w: Weather): number => (w.id === "storm" ? Math.max(0.15, Math.min(1, (w.rain - 0.65) / 0.3)) : 0);

/**
 * The strikes in the game seconds (from, to] of a storm of `intensity` (ADR-0112). Pattern: a Poisson
 * process sampled per slot (one draw a slot decides a strike, more draws its moment, distance and
 * strength), as weather systems schedule lightning; a pure function of the seed and the clock, so a
 * loaded game hears the same storm. A strike in a slot at a chance of 25% in a light storm to 75% in
 * the heaviest: one every 10-30 real seconds.
 */
export const strikesBetween = (seed: number, from: number, to: number, intensity: number): LightningStrike[] => {
  if (intensity <= 0 || to <= from) return [];
  const out: LightningStrike[] = [];
  const chance = 0.25 + 0.5 * Math.min(1, intensity);
  for (let slot = Math.floor(from / STRIKE_SLOT); slot <= Math.floor(to / STRIKE_SLOT); slot++) {
    if (draw(seed, slot, 0) >= chance) continue;
    const at = (slot + draw(seed, slot, 1)) * STRIKE_SLOT;
    if (at <= from || at > to) continue;
    // Most strikes far off, a few close: 0.5-6 km, the nearer the brighter.
    const distance = 0.5 + 5.5 * draw(seed, slot, 2) ** 0.6;
    const strength = Math.max(0.15, Math.min(1, 1.15 - distance / 6));
    out.push({ at, distance, strength, thunderDelay: distance / SPEED_OF_SOUND });
  }
  return out;
};
