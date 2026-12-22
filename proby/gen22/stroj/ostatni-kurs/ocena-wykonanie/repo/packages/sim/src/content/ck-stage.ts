import { type ActivityId, type GameClock, dayOf, hourOf } from "@seki/core";
import { deriveRandom } from "../rng/derive-random";
import type { ActivitySpot } from "../world/activity-types";
import { groundY } from "./lublin/terrain";
import { lazyArray, lazyFields } from "./lazy";

/**
 * The stage before Centrum Kultury (ADR-0111 stage 2, `docs/lokacje/centrum-kultury.md`): a programme
 * by the time of day, played by the square's background passers-by (ADR-0040). Pattern: scenario
 * points (GTA V's, a point with its hours and a role, artist or audience) on smart spots (The Sims');
 * unlike either, the programme is a pure function of the seed and the game clock, so a loaded game
 * plays it again with nothing saved. The first passers-by of the chunk are the artists of the act on
 * now, the rest its audience; with no act on they keep their routine (the square's benches).
 */

/** The chunk of the square. */
export const STAGE_CHUNK = "krakowskie-0-0";

/**
 * The middle of the stage: on the square between its paths (x −148 to −136: the path w1550442719 crosses
 * the card's band at x −134), 8 m and more off the shrine and the monument (the card, topography review of #1250).
 */
export const STAGE = { x: -139, z: -183 } as const;
/**
 * Where the outdoor cinema's picture falls: on the north facade, (−149.6; −189.6) to (−87.0; −213.6) in OSM
 * w67884882, east of the mural (the curator's review of #1250).
 */
export const SCREEN = { x: -138, z: -194 } as const;

/** The programme's acts: mornings the mural and the dancers' rehearsal, afternoons the buskers and the juggler, evenings the cinema or the holo show. */
export type StageAct = "mural" | "rehearsal" | "buskers" | "circus" | "cinema" | "holo";

/** An artist's place and what they do there. */
export interface StageRole {
  readonly spot: ActivitySpot;
  readonly activity: ActivityId;
}

/** What is on: its acts, the artists in the order of the passers-by, the audience's places. */
export interface StageShow {
  readonly acts: readonly StageAct[];
  readonly artists: readonly StageRole[];
  readonly audience: readonly ActivitySpot[];
}

/** Facing from (x, z) towards (tx, tz) (the renderer's convention: +z at 0, +x at a quarter turn). */
const facing = (x: number, z: number, tx: number, tz: number): number => Math.atan2(tx - x, tz - z);

const spot = (id: string, x: number, z: number, yaw: number): ActivitySpot => ({ id, chunk: STAGE_CHUNK, kind: "stage", at: { x, y: groundY(x, z), z }, yaw });

/** An artist facing the square's audience (north). */
const artist = (id: string, x: number, z: number, activity: ActivityId, yaw = 0): StageRole => ({ spot: spot(id, x, z, yaw), activity });

/** The programme's roles and places: they stand on the square's terrain. */
const makeRoles = () => {
  /** The painter at the mural on the facade's west end, facing the wall (it turns 21° off east-west there). */
  const PAINTER = artist("ck-painter", -144.1, -190.6, "paint", -2.78);
  const DANCER = artist("ck-dancer", -137.5, -182, "dance");
  const BUSKER_SOLO = artist("ck-busker", STAGE.x, STAGE.z, "perform_music");
  const JUGGLER_SOLO = artist("ck-juggler", STAGE.x, STAGE.z, "perform_circus");
  const BUSKER_SIDE = artist("ck-busker-side", -144, -183, "perform_music");
  const JUGGLER_SIDE = artist("ck-juggler-side", -137, -184.5, "perform_circus");
  /**
   * The projectionist at the cinema's projector by the back row of its audience, facing the picture, off the paths; the ticket
   * is bought from it (ADR-0111 §4, stage 2b2).
   */
  const PROJECTIONIST = artist("ck-projectionist", -143.6, -181, "idle", facing(-143.6, -181, SCREEN.x, SCREEN.z));

  /** The audience of the stage, in an arc north of it, each facing its middle. */
  const STAGE_AUDIENCE: readonly ActivitySpot[] = [
    [-142, -175],
    [-137.5, -175.5],
    [-133.5, -176.5],
    [-147, -181],
  ].map(([x, z], i) => spot(`ck-watch-${i + 1}`, x!, z!, facing(x!, z!, STAGE.x, STAGE.z)));

  /** The cinema's audience on the square before the facade, facing the picture. */
  const CINEMA_AUDIENCE: readonly ActivitySpot[] = [
    [-143.1, -184.1],
    [-140.3, -185.1],
    [-137.5, -186.2],
    [-140.6, -181.8],
  ].map(([x, z], i) => spot(`ck-cinema-${i + 1}`, x!, z!, facing(x!, z!, SCREEN.x, SCREEN.z)));

  /** The player's lounger (`CINEMA_SEAT`). */
  const SEAT = CINEMA_AUDIENCE[CINEMA_AUDIENCE.length - 1]!;
  /** The cinema's places for the passers-by: all but the player's lounger. */
  const CINEMA_CROWD: readonly ActivitySpot[] = CINEMA_AUDIENCE.filter((s) => s !== SEAT);
  return { PAINTER, DANCER, BUSKER_SOLO, JUGGLER_SOLO, BUSKER_SIDE, JUGGLER_SIDE, PROJECTIONIST, STAGE_AUDIENCE, CINEMA_AUDIENCE, SEAT, CINEMA_CROWD };
};

/**
 * The roles, made on the first call (ADR-0115 B3b3b2d): their places stand on the terrain. A memo of its own rather than
 * `lazy` (as `interiors()`): the passers-by of the square ask for their stop each step.
 */
let made: ReturnType<typeof makeRoles> | undefined;
const roles = (): ReturnType<typeof makeRoles> => (made ??= makeRoles());

/**
 * The player's lounger of the cinema (ADR-0111 §4, stage 2b2): the last place of its audience, kept
 * for her, so no passer-by ever sits in it. Its fields made on their first read.
 */
export const CINEMA_SEAT: ActivitySpot = lazyFields(["id", "chunk", "kind", "at", "yaw"], () => roles().SEAT);

/** Every place of the programme: the artists', the stage's audience and the cinema's. */
export const STAGE_SPOTS: readonly ActivitySpot[] = lazyArray(() => {
  const r = roles();
  const artists = [r.PAINTER, r.DANCER, r.BUSKER_SOLO, r.JUGGLER_SOLO, r.BUSKER_SIDE, r.JUGGLER_SIDE, r.PROJECTIONIST];
  return [...artists.map((a) => a.spot), ...r.STAGE_AUDIENCE, ...r.CINEMA_AUDIENCE];
});

/** The programme's hours (from, to) of the morning, the afternoon and the evening; nothing on from midnight to eight. */
export const STAGE_HOURS = { morning: [8, 12], afternoon: [12, 19], evening: [19, 24] } as const;

const within = (hour: number, [from, to]: readonly [number, number]): boolean => hour >= from && hour < to;

/**
 * What is on at the clock's time: the day's draws from `deriveRandom(seed, "ck-program:<day>")` (the
 * dancers' rehearsal or not, the afternoon's act, the evening's), so a day keeps its programme from
 * hour to hour. Null at night.
 */
export const stageShow = (seed: number, clock: GameClock): StageShow | null => {
  const hour = hourOf(clock);
  const rng = deriveRandom(seed, `ck-program:${dayOf(clock)}`);
  const [rehearsal, afternoon, evening] = [rng.next(), rng.next(), rng.next()];
  const { PAINTER, DANCER, BUSKER_SOLO, JUGGLER_SOLO, BUSKER_SIDE, JUGGLER_SIDE, PROJECTIONIST, STAGE_AUDIENCE, CINEMA_CROWD } = roles();
  if (within(hour, STAGE_HOURS.morning)) {
    return rehearsal < 0.6
      ? { acts: ["mural", "rehearsal"], artists: [PAINTER, DANCER], audience: STAGE_AUDIENCE }
      : { acts: ["mural"], artists: [PAINTER], audience: STAGE_AUDIENCE };
  }
  if (within(hour, STAGE_HOURS.afternoon)) {
    if (afternoon < 0.4) return { acts: ["buskers"], artists: [BUSKER_SOLO], audience: STAGE_AUDIENCE };
    if (afternoon < 0.75) return { acts: ["circus"], artists: [JUGGLER_SOLO], audience: STAGE_AUDIENCE };
    return { acts: ["buskers", "circus"], artists: [BUSKER_SIDE, JUGGLER_SIDE], audience: STAGE_AUDIENCE };
  }
  if (within(hour, STAGE_HOURS.evening)) {
    return evening < 0.6 ? { acts: ["cinema"], artists: [PROJECTIONIST], audience: CINEMA_CROWD } : { acts: ["holo"], artists: [], audience: STAGE_AUDIENCE };
  }
  return null;
};

/** The act an artist of passer-by `index` plays at the clock's time, for its tips (ADR-0111 §4): the day, the part of it, the place. */
export const stageTipKey = (seed: number, clock: GameClock, index: number): string => {
  const hour = hourOf(clock);
  const part = within(hour, STAGE_HOURS.morning) ? "m" : within(hour, STAGE_HOURS.afternoon) ? "a" : within(hour, STAGE_HOURS.evening) ? "e" : "n";
  return `${dayOf(clock)}:${part}:${(stageShow(seed, clock)?.acts ?? []).join("+")}:${index}`;
};

/** The cinema's show on at the clock's time, for its ticket (ADR-0111 §4): its day; null with no film on. */
export const cinemaShowKey = (seed: number, clock: GameClock): string | null => (stageShow(seed, clock)?.acts.includes("cinema") ? `${dayOf(clock)}:cinema` : null);

/**
 * Where passer-by `index` of `chunk` is in the stage's programme at the clock's time: an artist of
 * the act on, or in its audience (the cinema's sitting in its loungers, ADR-0111 stage 3a, the stage's standing);
 * null off the square, with no act on or with no place left (it keeps its routine then).
 */
export const stageStop = (seed: number, chunk: string, index: number, clock: GameClock): StageRole | null => {
  if (chunk !== STAGE_CHUNK) return null;
  const show = stageShow(seed, clock);
  if (!show) return null;
  const artistRole = show.artists[index];
  if (artistRole) return artistRole;
  const seat = show.audience[index - show.artists.length];
  return seat ? { spot: seat, activity: show.acts.includes("cinema") ? "sit" : "watch" } : null;
};
