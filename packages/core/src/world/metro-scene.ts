import type { ContractKind } from "../contracts/kinds";
import { seedHash } from "../math/seed-hash";
import type { FactionId, ReputationTier } from "../reputation/reputation";
import type { DayPhase } from "../time/game-clock";
import { METRO_STATION_IDS, type MetroArchetype, type MetroRiderActivity, type MetroStationId } from "./wave2";
import type { WeatherId } from "./weather";

/**
 * The scene generator of the metro car (ADR-0117). A scene is a storylet (Emily Short): an ink knot
 * with the conditions it may play under. The ride asks with its facts and the most specific rule
 * that matches wins (Elan Ruskin, Valve, GDC 2012, "AI-driven Dynamic Dialog through Fuzzy Pattern
 * Matching"); a tie goes by the ride's seed, and a window of the last scenes keeps them from coming
 * back too soon. Pure functions: the app counts the facts, the narrative holds the rules.
 */

/** The direction of a ride along the line: east towards Nabrzeże, west towards Plac Litewski. */
export type MetroDirection = "east" | "west";

/** What the car knows at the departure. */
export interface MetroRideFacts {
  readonly from: MetroStationId;
  readonly to: MetroStationId;
  /** The stops on the way in the order of the ride, without `from`, with `to` last. */
  readonly stops: readonly MetroStationId[];
  readonly direction: MetroDirection;
  readonly seconds: number;
  /** The game hour, 0-23. */
  readonly hour: number;
  readonly phase: DayPhase;
  readonly weather: WeatherId;
  readonly act: 1 | 2 | 3;
  readonly flags: readonly string[];
  readonly reputation: Readonly<Record<FactionId, ReputationTier>>;
  readonly heat: number;
  /** The kind of the contract under way, or null. */
  readonly contract: ContractKind | null;
  readonly contractsDone: number;
  /** She holds the standing metro pass. */
  readonly pass: boolean;
}

/** A rule's criteria; each one present counts once towards how specific it is (a flag and a faction each on its own). */
export interface MetroSceneWhen {
  readonly to?: readonly MetroStationId[];
  readonly from?: readonly MetroStationId[];
  /** Any station of the ride, `from` included. */
  readonly via?: readonly MetroStationId[];
  readonly direction?: MetroDirection;
  readonly phase?: readonly DayPhase[];
  /** Hours `[from, to)`, through midnight when `from > to` (`[23, 4]` is 23:00 to 3:59). */
  readonly hours?: readonly [number, number];
  readonly weather?: readonly WeatherId[];
  readonly act?: readonly (1 | 2 | 3)[];
  /** Every one of them set. */
  readonly flags?: readonly string[];
  /** None of them set. */
  readonly without?: readonly string[];
  readonly rep?: Readonly<Partial<Record<FactionId, readonly ReputationTier[]>>>;
  readonly heat?: { readonly min?: number; readonly max?: number };
  /** A contract under way (true), none (false), or one of these kinds. */
  readonly contract?: boolean | readonly ContractKind[];
  readonly minContracts?: number;
  readonly pass?: boolean;
}

/** The shortest ride a scene fits: 7, 9 or 11 seconds (one, two or three stops). */
export type MetroRideLength = 7 | 9 | 11;

/**
 * A role of a scene (ADR-0117 §6): who in the car says the lines of a speaker code of the knot, or a
 * silent one its narration points at (the man asleep on his feet, the snake on a neck). The cast of a
 * storylet (Emily Short): the scene asks for people, the car seats them.
 */
export interface MetroSceneRole {
  /** The ink speaker code of the role's lines (`PASAZERKA`); none for a silent one. */
  readonly speaker?: string;
  readonly archetype: MetroArchetype;
  readonly activity: MetroRiderActivity;
}

export interface MetroSceneRule {
  /** The ink knot of the scene, in both languages. */
  readonly knot: string;
  readonly minRide: MetroRideLength;
  readonly when: MetroSceneWhen;
  /** The people of the scene; the loudspeaker and the ads are no one. None: the extras alone. */
  readonly cast?: readonly MetroSceneRole[];
}

/** Scenes kept out after they played (ADR-0117 §3; 4 in stage 1, 6 since stage 2 with over 30 scenes). */
export const METRO_SCENE_MEMORY = 4;

/** Subtitle reading speed (Netflix Timed Text Style Guide, adult English: up to 20 characters a second). */
export const METRO_READ_CPS = 20;
/** The shortest a line stays up, seconds (Netflix: 5/6 s, rounded up). */
export const METRO_MIN_LINE_SECONDS = 1;

/** Seconds a line of subtitles needs to be read. */
export const readSeconds = (text: string): number => Math.max(METRO_MIN_LINE_SECONDS, text.length / METRO_READ_CPS);

/** The stops after `from` up to `to`, in the order of the ride. */
export const metroRoute = (from: MetroStationId, to: MetroStationId): MetroStationId[] => {
  const a = METRO_STATION_IDS.indexOf(from);
  const b = METRO_STATION_IDS.indexOf(to);
  const step = b > a ? 1 : -1;
  const out: MetroStationId[] = [];
  for (let i = a + step; a !== b && i !== b + step; i += step) out.push(METRO_STATION_IDS[i]!);
  return out;
};

export const metroDirection = (from: MetroStationId, to: MetroStationId): MetroDirection =>
  METRO_STATION_IDS.indexOf(to) > METRO_STATION_IDS.indexOf(from) ? "east" : "west";

const inHours = ([a, b]: readonly [number, number], hour: number): boolean => (a <= b ? hour >= a && hour < b : hour >= a || hour < b);

const has = <T>(list: readonly T[] | undefined, value: T): boolean => list === undefined || list.includes(value);

/** Whether every criterion of `when` holds for the ride. */
export const sceneMatches = (when: MetroSceneWhen, f: MetroRideFacts): boolean => {
  if (!has(when.to, f.to) || !has(when.from, f.from) || !has(when.phase, f.phase) || !has(when.weather, f.weather) || !has(when.act, f.act)) return false;
  if (when.via && !when.via.some((s) => s === f.from || f.stops.includes(s))) return false;
  if (when.direction !== undefined && when.direction !== f.direction) return false;
  if (when.hours && !inHours(when.hours, f.hour)) return false;
  if (when.flags && !when.flags.every((flag) => f.flags.includes(flag))) return false;
  if (when.without && when.without.some((flag) => f.flags.includes(flag))) return false;
  if (when.rep && !Object.entries(when.rep).every(([faction, tiers]) => tiers.includes(f.reputation[faction as FactionId]))) return false;
  if (when.heat && (f.heat < (when.heat.min ?? -Infinity) || f.heat > (when.heat.max ?? Infinity))) return false;
  if (when.contract !== undefined) {
    const ok = typeof when.contract === "boolean" ? (f.contract !== null) === when.contract : f.contract !== null && when.contract.includes(f.contract);
    if (!ok) return false;
  }
  if (when.minContracts !== undefined && f.contractsDone < when.minContracts) return false;
  if (when.pass !== undefined && when.pass !== f.pass) return false;
  return true;
};

/** How specific a rule is: the number of its criteria (Ruskin), each flag and each faction on its own. */
export const sceneSpecificity = (when: MetroSceneWhen): number => {
  let n = 0;
  for (const [key, value] of Object.entries(when)) {
    if (value === undefined) continue;
    if (key === "flags" || key === "without") n += (value as readonly string[]).length;
    else if (key === "rep") n += Object.keys(value as object).length;
    else n += 1;
  }
  return n;
};

/**
 * The scene for a ride: of the rules that match and fit its seconds, the ones not among `recent`
 * (the last scenes, oldest first), then the most specific, a tie broken by `seed`. When every
 * match is recent, the one used longest ago. Null when nothing matches.
 */
export const pickMetroScene = (
  rules: readonly MetroSceneRule[],
  facts: MetroRideFacts,
  seed: number,
  recent: readonly string[] = [],
): MetroSceneRule | null => {
  const matches = rules.filter((r) => r.minRide <= facts.seconds && sceneMatches(r.when, facts));
  if (matches.length === 0) return null;
  const fresh = matches.filter((r) => !recent.includes(r.knot));
  if (fresh.length === 0) return matches.reduce((a, b) => (recent.indexOf(b.knot) < recent.indexOf(a.knot) ? b : a));
  const best = Math.max(...fresh.map((r) => sceneSpecificity(r.when)));
  const top = fresh.filter((r) => sceneSpecificity(r.when) === best);
  return top[seedHash(seed, 0x6d657472) % top.length]!;
};
