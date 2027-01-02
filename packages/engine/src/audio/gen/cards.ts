/**
 * What the generator knows of a thing (ADR-0146): its build in SI units, no setting of a sound. They move to
 * `core` with the first sound the game plays; stage 1 is a trial the game does not import.
 */
export interface Material {
  /** kg/m³ */
  readonly density: number;
  /** Young's modulus, Pa. */
  readonly young: number;
  readonly poisson: number;
  /** Loss factor of a part built in (paint, mounts, folds), not of the bare metal. */
  readonly loss: number;
}

/** A sheet held at its edges, `count` alike. */
export interface Plate {
  readonly shape: "plate";
  readonly material: Material;
  /** Sides and thickness, m. */
  readonly a: number;
  readonly b: number;
  readonly thickness: number;
  readonly count: number;
}

/** A closed square profile free at its ends. */
export interface Beam {
  readonly shape: "beam";
  readonly material: Material;
  /** Length, side and wall, m. */
  readonly length: number;
  readonly side: number;
  readonly wall: number;
  readonly count: number;
}

export type Part = Plate | Beam;

/** What breaks off: pieces falling and bouncing. */
export interface Debris {
  readonly material: Material;
  /** Smallest and largest side, and thickness, m. */
  readonly side: readonly [number, number];
  readonly thickness: number;
  /** Pieces per joule. */
  readonly perJoule: number;
}

/** A body crushed against something it does not move. */
export interface ImpactCard {
  /** kg */
  readonly mass: number;
  /** Mean force of crushing it, N. */
  readonly crush: number;
  /** Length of metal one fold takes, m. */
  readonly fold: number;
  /** What touches first: its mass (kg), radius (m) and material. */
  readonly nose: { readonly mass: number; readonly radius: number; readonly material: Material };
  readonly parts: readonly Part[];
  readonly debris: readonly Debris[];
}

/** A four-stroke engine and its exhaust. */
export interface EngineCard {
  /** Crank angle (0..720°) each cylinder fires at, and the exhaust bank it blows into. */
  readonly firing: readonly { readonly angle: number; readonly bank: number }[];
  /** m³, all cylinders. */
  readonly displacement: number;
  /** Exhaust valves' open area of a cylinder, m². */
  readonly valve: number;
  /** Length of each cylinder's own pipe to its bank, m (one each). */
  readonly runners: readonly number[];
  /** Each bank's pipe: length (m) and how near the listener its end is (0..1). */
  readonly banks: readonly { readonly length: number; readonly near: number }[];
  /** Share of the gas that goes on into the common pipe (0: every bank ends on its own), its length (m). */
  readonly common: { readonly share: number; readonly length: number };
  /** The silencer: length of its chambers (m), and the cutoff of its packing (Hz). */
  readonly silencer: { readonly chambers: readonly number[]; readonly packing: number };
  /** Radius of the exhaust's end, m. Not read yet: stage 1 takes one fixed edge of 600 Hz for every engine. */
  readonly tail: number;
  /** Friction torque at rest and at 1000 rpm more, N·m. */
  readonly friction: readonly [still: number, perThousand: number];
}

/** A fan, or the rotors of a drone. */
export interface RotorCard {
  readonly rotors: number;
  readonly blades: number;
  /** Radius to the tip and blade's chord, m. */
  readonly radius: number;
  readonly chord: number;
  /** How much the rotors' speeds differ, share of one. */
  readonly spread: number;
  /** A pipe it stands in: length, m. */
  readonly duct?: number;
  /** An electric motor on each: pairs of poles. */
  readonly polePairs?: number;
}
