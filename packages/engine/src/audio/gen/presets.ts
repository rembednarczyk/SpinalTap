import type { EngineCard, ImpactCard, Material, RotorCard } from "./cards";

/**
 * Stage 1's cards (ADR-0146) and, apart from them, the shares of a voice's layers: a card says what a thing is,
 * a voice how the generator mixes it. Steel, glass and polypropylene from handbooks' tables; the loss is that of a
 * part built in and folded: with `MOUNT_DECAY` it gives the fading measured in the game's crash recordings (15 dB in
 * 60 to 240 ms, much the same from 500 Hz to 4 kHz).
 */
export const STEEL: Material = { density: 7850, young: 2.1e11, poisson: 0.3, loss: 0.003 };
export const GLASS: Material = { density: 2500, young: 7e10, poisson: 0.22, loss: 0.003 };
export const PLASTIC: Material = { density: 1000, young: 1.8e9, poisson: 0.4, loss: 0.03 };
export const ASPHALT: Material = { density: 2300, young: 5e9, poisson: 0.35, loss: 0.1 };

/** How the generator mixes an impact's layers: shares of the tones, the noise and the pieces, tones a part, overall gain. */
export interface ImpactVoice {
  readonly tones: number;
  readonly rest: number;
  readonly debris: number;
  readonly voices: number;
  readonly gain: number;
}
export const CRASH_VOICE: ImpactVoice = { tones: 1, rest: 0.8, debris: 20, voices: 40, gain: 0.006 };

/** The Kozioł GT's front into a wall: 1350 kg (`KOZIOL_SPEC`), panels as stiffeners divide them, deep-drawn steel sheet. */
export const KOZIOL_FRONT: ImpactCard = {
  mass: 1350,
  crush: 260_000,
  fold: 0.05,
  nose: { mass: 9, radius: 0.12, material: PLASTIC },
  parts: [
    { shape: "plate", material: STEEL, a: 1.25, b: 1.05, thickness: 0.0009, count: 1 },
    { shape: "plate", material: STEEL, a: 0.62, b: 0.5, thickness: 0.0008, count: 2 },
    { shape: "plate", material: STEEL, a: 0.45, b: 0.3, thickness: 0.0007, count: 2 },
    { shape: "plate", material: STEEL, a: 0.28, b: 0.2, thickness: 0.0012, count: 2 },
    { shape: "plate", material: PLASTIC, a: 0.8, b: 0.25, thickness: 0.003, count: 1 },
    { shape: "beam", material: STEEL, length: 0.9, side: 0.09, wall: 0.0018, count: 2 },
    { shape: "beam", material: STEEL, length: 1.3, side: 0.08, wall: 0.0015, count: 1 },
  ],
  debris: [
    { material: PLASTIC, side: [0.03, 0.14], thickness: 0.0028, perJoule: 1 / 6000 },
    { material: GLASS, side: [0.02, 0.06], thickness: 0.003, perJoule: 1 / 9000 },
  ],
};

const even = (cylinders: number, bank: (i: number) => number): EngineCard["firing"] =>
  Array.from({ length: cylinders }, (_, i) => ({ angle: (720 / cylinders) * i, bank: bank(i) }));

/** The Kozioł GT's engine: our own guess of a 4.0 l flat six (420 N·m is some 13 bar), a pipe to each bank, one silencer. */
export const KOZIOL_ENGINE: EngineCard = {
  firing: even(6, (i) => i % 2),
  displacement: 0.004,
  valve: 0.0011,
  runners: [0.48, 0.52, 0.5, 0.46, 0.53, 0.49],
  banks: [
    { length: 1.1, near: 1 },
    { length: 1.18, near: 0.8 },
  ],
  common: { share: 0.6, length: 0.7 },
  silencer: { chambers: [0.18, 0.27, 0.41], packing: 3200 },
  tail: 0.045,
  friction: [14, 9],
};
export const R4: EngineCard = {
  ...KOZIOL_ENGINE,
  firing: even(4, () => 0),
  displacement: 0.0024,
  runners: [0.5, 0.42, 0.42, 0.5],
  banks: [{ length: 2.6, near: 1 }],
  common: { share: 1, length: 0.9 },
  friction: [10, 6],
};
export const R6: EngineCard = {
  ...R4,
  firing: even(6, () => 0),
  displacement: 0.0035,
  runners: [0.55, 0.48, 0.42, 0.42, 0.48, 0.55],
  friction: [13, 8],
};
/** A cross-plane V8: even as a whole, each bank at 270, 180, 90 and 180°, and each with a pipe of its own. */
export const V8: EngineCard = {
  ...KOZIOL_ENGINE,
  firing: [0, 1, 1, 0, 1, 0, 0, 1].map((bank, i) => ({ angle: 90 * i, bank })),
  displacement: 0.0048,
  runners: [0.5, 0.45, 0.55, 0.48, 0.52, 0.46, 0.54, 0.5],
  banks: [
    { length: 2.3, near: 1 },
    { length: 2.5, near: 0.6 },
  ],
  common: { share: 0, length: 0.7 },
  friction: [16, 10],
};
/** Not used to set anything: the check that a new card changes the sound the way its build says. */
export const R5: EngineCard = { ...R4, firing: even(5, () => 0), displacement: 0.0025, runners: [0.55, 0.48, 0.42, 0.48, 0.55] };

/** How the generator mixes an engine: the exhaust, its jet's noise, the intake, the block, and how far a light load is lifted to a full one (0..1). */
export interface EngineVoice {
  readonly exhaust: number;
  readonly jet: number;
  readonly intake: number;
  readonly block: number;
  readonly lift: number;
  readonly gain: number;
}
export const ENGINE_VOICE: EngineVoice = { exhaust: 1, jet: 0.15, intake: 1, block: 1, lift: 0.45, gain: 0.2 };

export interface RotorVoice {
  readonly blades: number;
  readonly air: number;
  readonly motor: number;
  readonly gain: number;
}
export const ROTOR_VOICE: RotorVoice = { blades: 1, air: 1.6, motor: 1, gain: 4 };

/** A box fan of a terminal, and a roof extractor in its shaft. */
export const SMALL_FAN: RotorCard = { rotors: 1, blades: 7, radius: 0.06, chord: 0.026, spread: 0 };
export const LARGE_FAN: RotorCard = { rotors: 1, blades: 5, radius: 0.45, chord: 0.16, spread: 0, duct: 1.4 };
/** A courier's quad with five-inch rotors, and a cargo one. */
export const SMALL_DRONE: RotorCard = { rotors: 4, blades: 3, radius: 0.065, chord: 0.014, spread: 0.02, polePairs: 7 };
export const LARGE_DRONE: RotorCard = { rotors: 4, blades: 2, radius: 0.3, chord: 0.045, spread: 0.02, polePairs: 14 };
