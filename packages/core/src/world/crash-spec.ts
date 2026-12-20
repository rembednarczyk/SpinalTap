import type { VehicleModel } from "../ports/types";

/**
 * A body's crash parameters (ADR-0130 §2, the user's decision 1 of 18.12): its mass in a crash and the speed into a
 * wall that wrecks it whole. Read only by the crashes (car into car, wall, parked car, a hovercar's hard landing),
 * never by the driving: `VehicleSpec.mass` and `HoverSpec.mass` drive the car as before.
 */
export interface CrashSpec {
  /** The mass (kg) in a crash, off the real car of the body's kind. */
  readonly mass: number;
  /** The speed (m/s) into a wall that wrecks the whole car; the damage of a hit is (Δv / wreckSpeed)². */
  readonly wreckSpeed: number;
}

/**
 * The speeds into a wall that wrecked the cars before the table: 400 kJ (ADR-0097 §5) at 1350 kg, about 24.3 m/s
 * (87.6 km/h), and at the patrol car's 1600 kg about 22.4 m/s (80.5 km/h). They stay, so a wall damages each body
 * as it did ((v / w)² whatever the mass) and a heavier body is tougher only car into car (ADR-0130 §2).
 */
const CAR_WRECK = Math.sqrt((2 * 400_000) / 1350);
const PATROL_WRECK = Math.sqrt((2 * 400_000) / 1600);

/**
 * The trolleybus's: about four hard hits of a 1350 kg car at 50 km/h wreck it, each about a quarter (the user's
 * decision 5 of 18.12, "Da się go rozbić"). By (Δv / w)² with its Δv of some 1.35 m/s in such a hit, w is 2.7 m/s;
 * the trolleybus only runs in the traffic (kinematic, it hits no wall), and a wall of its own waits for a body of
 * its own to drive (ADR-0130, "Trolejbus da się rozbić autem").
 */
const TROLLEYBUS_WRECK = 2.7;

/**
 * The crash parameters of each body (ADR-0130 §2), a Type Object (Nystrom, "Game Programming Patterns") as
 * `BODY_SHARES`: keyed by the body, so a look on another's body (the Kozioł GT and the Porsche 930 on the sedan and
 * the hatchback) takes that body's, and a look needing its own gets a body of its own, as the Datsun (ADR-0058).
 * The values are a base for tuning: "too weak" or "too strong" tunes a body's `wreckSpeed`, not the formula.
 */
export const CRASH_SPEC: Readonly<Record<VehicleModel, CrashSpec>> = {
  // The Porsche 930 Turbo some 1335 kg; the Kozioł GT's `KOZIOL_SPEC` 1350.
  sedan: { mass: 1350, wreckSpeed: CAR_WRECK },
  // A 3/5-door compact (a VW Golf IV some 1150-1250 kg).
  hatchback: { mass: 1150, wreckSpeed: CAR_WRECK },
  // A big taxi sedan (a Mercedes W124, a Toyota Crown Comfort some 1400-1450 kg).
  taxi: { mass: 1450, wreckSpeed: CAR_WRECK },
  // The Datsun 240K GT, a Skyline C110 some 1080-1145 kg.
  datsun: { mass: 1100, wreckSpeed: CAR_WRECK },
  // A 5 m people carrier (a VW T4, a Toyota HiAce some 1800-2100 kg).
  van: { mass: 2000, wreckSpeed: CAR_WRECK },
  // A 3.5 t van (a Sprinter, an Iveco Daily: 2.2-2.5 t empty, laden in the traffic).
  delivery: { mass: 3200, wreckSpeed: CAR_WRECK },
  // A 12 m trolleybus (11-12 t empty, 18 t gross) with a dozen and some aboard.
  trolleybus: { mass: 12_500, wreckSpeed: TROLLEYBUS_WRECK },
  // Tessen's patrol car, `TESSEN_HOVER` (as it was).
  "tessen-hover": { mass: 1600, wreckSpeed: PATROL_WRECK },
  // The civilian hovercar, `CYBER_HOVER` (as it was).
  "cyber-hover": { mass: 1350, wreckSpeed: CAR_WRECK },
};

/** The energy (J) that wrecks a whole car of `model`: ½ · mass · wreckSpeed² of its crash parameters. */
export const wreckEnergy = (model: VehicleModel): number => {
  const spec = CRASH_SPEC[model];
  return 0.5 * spec.mass * spec.wreckSpeed * spec.wreckSpeed;
};

/** The energy (J) a car of `model` takes hitting a wall (an infinite mass) at `speed` (m/s) along the contact's normal. */
export const wallEnergy = (model: VehicleModel, speed: number): number => 0.5 * CRASH_SPEC[model].mass * speed * speed;
