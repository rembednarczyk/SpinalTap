import { type EnemyTypeId, EMPTY_INPUT, type InputFrame, type VehicleModel, type WeaponId } from "@seki/core";
import { SIM_HZ } from "@seki/sim";
import type { ArenaView, Shot } from "./arena-camera";
import { type ArenaCover, CLIMB_Z } from "./place";

/** A stretch of the player's input. */
export interface Act {
  /** What the picture's caption calls it. */
  readonly name: string;
  readonly seconds: number;
  /** Held through the whole act. */
  readonly hold?: Partial<InputFrame>;
  /** Pressed in its first step alone. */
  readonly press?: Partial<InputFrame>;
  /** Radians she turns through over the act, evenly; positive to her right. */
  readonly turn?: number;
  /** Radians her look goes down over the act, evenly. */
  readonly tilt?: number;
}

export interface ArenaEnemy {
  readonly type: EnemyTypeId;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  /** Its health at the start, 0..1 of its whole; whole by default. */
  readonly health?: number;
}

/**
 * A situation of the arena (ADR-0144): the same steps of the simulation each time, from a seed, a start and the player's
 * input. Data only; another one is another entry of `SITUATIONS`.
 */
export interface Situation {
  readonly seed: number;
  /** Where she stands on the floor of the arena and which way she faces (0: +z, a quarter turn: +x). */
  readonly start: { readonly x: number; readonly z: number; readonly yaw: number };
  readonly enemies: readonly ArenaEnemy[];
  /** Low walls, each with the place behind it. */
  readonly covers?: readonly ArenaCover[];
  /** A car of her own standing there; the page has the files of the looks of a `sedan` alone (`arena-main.ts`). */
  readonly car?: { readonly model: VehicleModel; readonly x: number; readonly z: number; readonly yaw: number };
  /** What a new game has not given her yet: the story's flags, her level, a gun with a full magazine and ammo to fill it again. */
  readonly story?: { readonly flags: readonly string[]; readonly level: number; readonly weapon: WeaponId };
  readonly acts: readonly Act[];
  /** The moments of the strip's pictures, seconds from the start. */
  readonly frames: readonly number[];
  /** The cameras, and how many times wider than high the picture is that holds everyone in it. */
  readonly camera: Readonly<Record<ArenaView, Shot>> & { readonly aspect: number };
}

const EAST = Math.PI / 2;
/** From her right, so she goes to the right of the picture. */
const RIGHT = Math.PI / 2;
/** Her alone: the whole figure with a hand's breadth over and under. */
const ALONE = { bok: { distance: 5, ahead: 0, turn: RIGHT }, przod: { distance: 5, ahead: 0, turn: 0 }, aspect: 2 / 3 } as const;

/** Behind a low wall each, so far apart that the submachine gun of his is in its band. */
const HERS = { x: -9, z: 0, yaw: EAST } as const;
const HIS = { x: -0.5, z: 0, yaw: -EAST } as const;
/** After the first job with the fixer: until then the Hebi spare a newcomer who carries no gun (hers alone would do here). At this level they are no novices, who take no cover. */
const ARMED = { flags: ["met_fixer"], level: 5, weapon: "unity9" } as const;
/** From her wall at his chest: her gun is over her right shoulder. */
const AT_HIM = EAST - 0.062;
const AT_CHEST = 0.02;

const TABLE = {
  /** A run brought to a stand, on the flat and half way up the steps. */
  stop: {
    seed: 7,
    start: { x: 2, z: CLIMB_Z, yaw: EAST },
    enemies: [],
    acts: [
      { name: "bieg", seconds: 1.4, hold: { moveZ: 1 } },
      { name: "stop", seconds: 1 },
      { name: "bieg po schodach", seconds: 1.8, hold: { moveZ: 1 } },
      { name: "stop na schodach", seconds: 1 },
    ],
    frames: [1.35, 1.45, 1.6, 1.8, 2.3, 4.15, 4.25, 4.4, 4.6, 5.1],
    camera: ALONE,
  },
  /** Her gaits one after another, and a turn on the run. */
  chod: {
    seed: 7,
    start: { x: -9, z: 2, yaw: EAST },
    enemies: [],
    acts: [
      { name: "chod", seconds: 1.5, hold: { moveZ: 0.5 } },
      { name: "bieg", seconds: 1.5, hold: { moveZ: 1 } },
      { name: "sprint", seconds: 1.2, hold: { moveZ: 1, sprint: true } },
      { name: "skret", seconds: 0.6, hold: { moveZ: 1 }, turn: EAST },
      { name: "bieg po skrecie", seconds: 0.4, hold: { moveZ: 1 } },
    ],
    frames: [1, 1.2, 1.4, 2.3, 2.5, 2.7, 3.7, 3.85, 4.4, 4.7, 5],
    camera: ALONE,
  },
  /** Bare fists against a Hebi with a baton in reach: her two blows land on him, then his on her. */
  cios: {
    seed: 7,
    start: { x: 0, z: CLIMB_Z, yaw: EAST },
    enemies: [{ type: "hebi_brawler", x: 1.3, z: CLIMB_Z, yaw: -EAST }],
    // The Hebi spare her unarmed early in the story (`SPARES_UNARMED_UNTIL`): her first blow is what starts the fight.
    acts: [
      { name: "garda", seconds: 0.6, press: { weaponSlot: 3 } },
      { name: "cios 1", seconds: 0.1, hold: { fire: true } },
      { name: "cios 1", seconds: 0.3 },
      { name: "cios 2", seconds: 0.1, hold: { fire: true } },
      { name: "cios 2", seconds: 0.4 },
      { name: "cios Hebi", seconds: 1.8 },
    ],
    // Those at 0.75, 1.15 and 2.835 s are the steps the blows land in (`arena-situations.test.ts`).
    frames: [0.5, 0.65, 0.75, 0.9, 1.15, 1.35, 2.6, 2.835, 2.95, 3.2],
    camera: { bok: { distance: 6, ahead: 0.95, turn: RIGHT }, przod: { distance: 6, ahead: 0.95, turn: 0.75 }, aspect: 1.25 },
  },
  /** She parries the baton of a Hebi and hits him while he is stunned: he goes down on his back and gets up. */
  powalony: {
    seed: 7,
    start: { x: 0, z: CLIMB_Z, yaw: EAST },
    enemies: [{ type: "hebi_brawler", x: 1.3, z: CLIMB_Z, yaw: -EAST }],
    acts: [
      { name: "garda", seconds: 0.6, press: { weaponSlot: 3 } },
      { name: "cios", seconds: 0.1, hold: { fire: true } },
      { name: "czeka", seconds: 2 },
      { name: "parowanie", seconds: 0.35, hold: { aim: true } },
      { name: "cios w ogluszonego", seconds: 0.15, hold: { fire: true } },
      { name: "pada", seconds: 1.6 },
      { name: "wstaje", seconds: 3.4 },
      { name: "stoi", seconds: 0.4 },
    ],
    // The parry at 2.833 s and the blow that lays him down at 3.2 s are the steps of their pictures.
    frames: [2.833, 3.2, 3.5, 3.9, 4.7, 5.2, 5.7, 6.1, 6.5, 6.9, 7.3, 7.8, 8.3],
    camera: { bok: { distance: 6, ahead: 0, turn: RIGHT, at: { x: 1.2, z: CLIMB_Z }, yaw: EAST }, przod: { distance: 6, ahead: 0, turn: 0.75, at: { x: 1.2, z: CLIMB_Z }, yaw: EAST }, aspect: 1.45 },
  },
  /** She and a Hebi gunner behind a low wall each: she rises, hits him and ducks; he hides, then rises and hits her. */
  oslona: {
    seed: 7,
    start: { x: HERS.x, z: HERS.z, yaw: AT_HIM },
    enemies: [{ type: "hebi_ganger", x: 0, z: HIS.z, yaw: -EAST }],
    covers: [HERS, HIS],
    story: ARMED,
    acts: [
      { name: "za oslona", seconds: 0.8, hold: { crouch: true } },
      { name: "wychylenie", seconds: 0.6, hold: { aim: true }, tilt: AT_CHEST },
      { name: "ogien Seki", seconds: 0.1, hold: { aim: true, fire: true } },
      { name: "ogien Seki", seconds: 0.3, hold: { aim: true } },
      { name: "ukrycie", seconds: 1, hold: { crouch: true } },
      { name: "ogien Hebi", seconds: 1.6, hold: { aim: true } },
    ],
    frames: [0.75, 1.1, 1.35, 1.417, 1.55, 1.85, 2.3, 2.7, 2.983, 3.2, 4.167, 4.3],
    // Both from the side; from the front him alone.
    camera: { bok: { distance: 9.2, ahead: 0, turn: RIGHT, at: { x: -4.5, z: 0 }, yaw: EAST }, przod: { distance: 5.6, ahead: 0, turn: 0.6, at: { x: -0.16, z: 0 }, yaw: -EAST }, aspect: 2.2 },
  },
  /** A Hebi gunner hurt before he is behind his wall, and hurt again as he rises over it. */
  "oslona-ranny": {
    seed: 7,
    start: { x: HERS.x, z: HERS.z, yaw: EAST - 0.05 },
    enemies: [{ type: "hebi_ganger", x: 2, z: HIS.z, yaw: -EAST, health: 0.5 }],
    covers: [HERS, HIS],
    story: ARMED,
    acts: [
      { name: "cel", seconds: 0.6, hold: { aim: true }, tilt: AT_CHEST },
      { name: "trafienie", seconds: 0.1, hold: { aim: true, fire: true } },
      { name: "wchodzi ranny", seconds: 1, hold: { aim: true }, turn: -0.012 },
      { name: "za oslona", seconds: 0.8, hold: { aim: true } },
      { name: "wychylenie", seconds: 0.8, hold: { aim: true } },
      { name: "trafienie 2", seconds: 0.1, hold: { aim: true, fire: true } },
      { name: "ogien Hebi", seconds: 2.4, hold: { aim: true } },
      { name: "ukrycie", seconds: 0.8, hold: { aim: true } },
    ],
    frames: [0.55, 0.617, 0.75, 0.95, 1.15, 1.35, 1.5, 1.95, 2.65, 3.3, 3.317, 3.45, 5.95, 6.4],
    camera: { bok: { distance: 5.8, ahead: 0, turn: RIGHT, at: { x: 0.6, z: 0 }, yaw: EAST }, przod: { distance: 5.8, ahead: 0, turn: 0.6, at: { x: 0.6, z: 0 }, yaw: -EAST }, aspect: 1.45 },
  },
  /** A car of hers: in by the driver's door, off, braked to a stand, out. */
  auto: {
    seed: 7,
    start: { x: -8.8, z: 1.9, yaw: Math.PI },
    enemies: [],
    car: { model: "sedan", x: -9, z: 0, yaw: EAST },
    acts: [
      { name: "stoi", seconds: 0.2 },
      { name: "wsiada", seconds: 3.2, press: { interact: true } },
      { name: "rusza", seconds: 1.5, hold: { moveZ: 1 } },
      { name: "hamuje", seconds: 1.4, hold: { moveZ: -1 } },
      { name: "wysiada", seconds: 2.6, press: { interact: true } },
    ],
    frames: [0.15, 0.5, 0.9, 1.4, 1.9, 2.4, 3.1, 4, 4.8, 5.5, 6.2, 6.8, 7.4, 8, 8.6],
    // From the left, the driver's side.
    camera: { bok: { distance: 6.2, ahead: 0, turn: -RIGHT }, przod: { distance: 6.4, ahead: 0.4, turn: -0.7 }, aspect: 1.85 },
  },
} as const satisfies Record<string, Situation>;

export type SituationId = keyof typeof TABLE;
export const SITUATIONS: Readonly<Record<SituationId, Situation>> = TABLE;
export const SITUATION_IDS = Object.keys(TABLE) as SituationId[];
export const isSituation = (name: string): name is SituationId => Object.hasOwn(TABLE, name);

const stepsOf = (seconds: number): number => Math.round(seconds * SIM_HZ);

/** The player's input of each step, over all the acts. */
export const inputsOf = (s: Situation): InputFrame[] =>
  s.acts.flatMap(({ seconds, hold, press, turn, tilt }) => {
    const n = stepsOf(seconds);
    const held: InputFrame = { ...EMPTY_INPUT, ...hold, ...(turn === undefined ? {} : { lookYaw: turn / n }), ...(tilt === undefined ? {} : { lookPitch: tilt / n }) };
    return Array.from({ length: n }, (_, i) => (i === 0 && press ? { ...held, ...press } : held));
  });

export interface ArenaFrame {
  /** Steps of the simulation done when it is taken. */
  readonly step: number;
  readonly seconds: number;
  /** The act under way. */
  readonly act: string;
}

/** The moments of the pictures, in order. */
export const framesOf = (s: Situation): ArenaFrame[] => {
  const acts = s.acts.flatMap((a) => Array.from({ length: stepsOf(a.seconds) }, () => a.name));
  return s.frames.map((seconds) => {
    const step = stepsOf(seconds);
    const act = acts[step - 1];
    if (act === undefined) throw new Error(`arena: a picture at ${seconds} s is outside the situation (${acts.length} steps)`);
    return { step, seconds, act };
  });
};
