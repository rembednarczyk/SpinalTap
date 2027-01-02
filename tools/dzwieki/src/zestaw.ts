/**
 * Stage 1's sounds (ADR-0146), by name: everything the generator makes for the trial, out of plain numbers, so that
 * Node and a browser make the same samples (`przegladarka.ts`).
 */
import {
  CRASH_VOICE,
  type Curve,
  KOZIOL_ENGINE,
  KOZIOL_FRONT,
  LARGE_DRONE,
  LARGE_FAN,
  R4,
  R6,
  type RotorCard,
  SMALL_DRONE,
  SMALL_FAN,
  V8,
  engine,
  impact,
  rotor,
} from "../../../packages/engine/src/audio/gen/index";

export const RATE = 48_000;
export const ENERGIES = [5, 20, 60, 200] as const;
/** One seed a sound: a take's noise, its folds and where they fall. */
const SEED = 146;

/** What the sounds need of the drive (`jazda.ts`), which Node alone works out. */
export interface Revs {
  readonly rate: number;
  readonly seconds: number;
  readonly rpm: readonly number[];
  readonly torque: readonly number[];
}

const flat = (rpm: number): Curve => ({ rate: 1, values: [rpm] });
/** A drone over 9 s: started, hanging, climbing, hanging, coming down. */
const flight = (hover: number): Curve => ({ rate: 1, values: [0.25, 0.9, 1, 1, 1.18, 1.18, 1, 0.97, 0.86, 0.9].map((k) => k * hover) });

const ROTORS: Readonly<Record<string, readonly [RotorCard, Curve, number]>> = {
  "wentylator-maly": [SMALL_FAN, flat(2600), 6],
  "wentylator-duzy": [LARGE_FAN, flat(760), 6],
  "dron-maly": [SMALL_DRONE, flight(15_000), 9],
  "dron-duzy": [LARGE_DRONE, flight(4200), 9],
};
const ENGINES = { budowa: KOZIOL_ENGINE, r4: R4, r6: R6, v8: V8 } as const;

export const SOUNDS: readonly string[] = [
  ...ENERGIES.flatMap((e) => [`zderzenie-${e}kJ-budowa`, `zderzenie-${e}kJ-tony`]),
  ...Object.keys(ENGINES).map((k) => `silnik-${k}`),
  ...Object.keys(ROTORS),
];

/** A sound of `SOUNDS` as the generator gives it, no level changed. */
export const make = (name: string, revs: Revs): Float32Array => {
  const crash = /^zderzenie-(\d+)kJ-(budowa|tony)$/.exec(name);
  if (crash) return impact(KOZIOL_FRONT, { energy: Number(crash[1]) * 1000 }, SEED, RATE, crash[2] === "tony" ? { ...CRASH_VOICE, rest: 0 } : CRASH_VOICE);
  const turning = ROTORS[name];
  if (turning) return rotor(turning[0], { rpm: turning[1], seconds: turning[2] }, SEED, RATE);
  const card = ENGINES[name.replace("silnik-", "") as keyof typeof ENGINES] as (typeof ENGINES)[keyof typeof ENGINES] | undefined;
  if (!card) throw new Error(`nie ma dźwięku ${name}`);
  return engine(card, { rpm: { rate: revs.rate, values: revs.rpm }, torque: { rate: revs.rate, values: revs.torque }, seconds: revs.seconds }, SEED, RATE);
};

/** The bytes of a sound, for its hash: little-endian 32-bit floats, in base64 pieces a browser can hand over. */
export const bytesOf = (x: Float32Array): string => {
  const bytes = new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
  let text = "";
  for (let i = 0; i < bytes.length; i += 30_000) text += btoa(String.fromCharCode(...bytes.subarray(i, i + 30_000)));
  return text;
};
