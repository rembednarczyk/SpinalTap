import { type EnemyTypeId, EMPTY_INPUT, type InputFrame } from "@seki/core";
import { SIM_HZ } from "@seki/sim";
import { CLIMB_Z } from "./place";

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
}

export interface ArenaEnemy {
  readonly type: EnemyTypeId;
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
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
  /** Flags of the story the situation needs. */
  readonly flags: readonly string[];
  readonly acts: readonly Act[];
  /** The moments of the strip's pictures, seconds from the start. */
  readonly frames: readonly number[];
  /** The cameras: metres from what they look at, how far ahead of her that is, and the front one's turn off her facing (radians). */
  readonly camera: { readonly distance: number; readonly ahead: number; readonly frontTurn: number; readonly aspect: number };
}

const EAST = Math.PI / 2;
/** Her alone: the whole figure with a hand's breadth over and under. */
const ALONE = { distance: 5, ahead: 0, frontTurn: 0, aspect: 2 / 3 } as const;

const TABLE = {
  /** A run brought to a stand, on the flat and half way up the steps. */
  stop: {
    seed: 7,
    start: { x: 2, z: CLIMB_Z, yaw: EAST },
    enemies: [],
    flags: [],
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
    flags: [],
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
    // Before it the Hebi spare her unarmed (`SPARES_UNARMED_UNTIL`). Her first blow starts the fight, whatever he has noticed.
    flags: ["met_fixer"],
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
    camera: { distance: 7, ahead: 0.8, frontTurn: 0.75, aspect: 1 },
  },
} as const satisfies Record<string, Situation>;

export type SituationId = keyof typeof TABLE;
export const SITUATIONS: Readonly<Record<SituationId, Situation>> = TABLE;
export const SITUATION_IDS = Object.keys(TABLE) as SituationId[];
export const isSituation = (name: string): name is SituationId => Object.hasOwn(TABLE, name);

const stepsOf = (seconds: number): number => Math.round(seconds * SIM_HZ);

/** The player's input of each step, over all the acts. */
export const inputsOf = (s: Situation): InputFrame[] =>
  s.acts.flatMap(({ seconds, hold, press, turn }) => {
    const n = stepsOf(seconds);
    const held: InputFrame = { ...EMPTY_INPUT, ...hold, ...(turn === undefined ? {} : { lookYaw: turn / n }) };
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
