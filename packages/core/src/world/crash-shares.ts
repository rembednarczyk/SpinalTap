/**
 * A crash of two bodies and how its energy is shared (ADR-0130 §1): a plastic impact of two masses (Brach,
 * "Mechanical Impact Dynamics"), the energy ½ μ v² at the reduced mass μ = mA·mB / (mA + mB), with `v` the closing
 * speed along the contact's normal, the one body's relative to the other's. Without the (1 − e²) of a restitution: a
 * wall's energy has not got it either, and the bounce stays the driving's.
 *
 * Each body takes ½ mᵢ Δvᵢ², its change of speed Δvᵢ = v · m_other / (mA + mB) (the measure of a crash's severity in
 * the reconstruction of road accidents, NHTSA's CRASH3): the lighter body takes the more, the two shares add up to
 * the energy, and a body's damage by its crash parameters (`CRASH_SPEC`) is (Δvᵢ / wreckSpeedᵢ)², the wall's rule
 * (there Δv = v). An infinite mass is a wall: the other body takes the whole ½ m v².
 */
export interface CrashShares {
  /** The crash's energy (J), ½ μ v². */
  readonly energy: number;
  /** Body A's share (J), ½ mA ΔvA², and body B's. */
  readonly a: number;
  readonly b: number;
  /** Body A's change of speed (m/s), v · mB / (mA + mB), and body B's. */
  readonly dvA: number;
  readonly dvB: number;
}

/** The crash of a body of mass `mA` (kg) and one of `mB` closing at `v` (m/s) along their contact's normal. */
export const crashShares = (mA: number, mB: number, v: number): CrashShares => {
  // A wall (or a body to a wall): the finite one takes the whole of its ½ m v².
  if (!Number.isFinite(mB)) return { energy: 0.5 * mA * v * v, a: 0.5 * mA * v * v, b: 0, dvA: v, dvB: 0 };
  if (!Number.isFinite(mA)) return { energy: 0.5 * mB * v * v, a: 0, b: 0.5 * mB * v * v, dvA: 0, dvB: v };
  const sum = mA + mB;
  const dvA = (v * mB) / sum;
  const dvB = (v * mA) / sum;
  return { energy: (0.5 * mA * mB * v * v) / sum, a: 0.5 * mA * dvA * dvA, b: 0.5 * mB * dvB * dvB, dvA, dvB };
};
