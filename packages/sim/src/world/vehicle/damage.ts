import { wreckEnergy } from "@seki/core";
import type { CarState } from "./state";

/*
 * A car's damage (ADR-0097 §5, "uszkodzenia"): one number, 0 whole .. 1 a wreck, that grows with the
 * energy each hit takes out of the car. Arcade driving games keep it this way (a health bar for the
 * body, the engine failing past a share of it), not the per-panel deformation of simulators: the
 * picture shows it by smoke from under the bonnet, the engine loses power past `WEAK_FROM`, and a
 * wreck's engine is dead.
 */

/**
 * The energy (J) that wrecks a whole 1.35 t car: about three crashes into a wall at 50 km/h (130 kJ each). Each
 * body's own is its crash parameters' `wreckEnergy` (ADR-0130 §2), 400 kJ for the sedan; this one stays the
 * scale of a pedestrian's blow (ADR-0130 §8, "Piesi: bez zmian").
 */
export const DAMAGE_ENERGY = 400_000;
/** Crash speed into a wall or a car that counts as a hit (m/s): the body takes damage only past it. */
export const HIT_SPEED = 2.5;
/** Past this the engine weakens, down to `WEAKEST` of its torque just short of a wreck. */
export const WEAK_FROM = 0.4;
export const WEAKEST = 0.35;

/**
 * Damage the hit with `energy` (J) does to `car`, the energy over `toWreck`, by default its body's `wreckEnergy`
 * (ADR-0130 stage 1): a wall's ½ m v² of its crash mass is then (v / wreckSpeed)². True when it wrecked it now.
 */
export const takeHit = (car: CarState, energy: number, toWreck = wreckEnergy(car.model)): boolean => addDamage(car, energy, toWreck);

/** Damage the hit with `energy` (J) does to a body that `toWreck` wrecks whole, a car's or a vehicle's of the traffic (ADR-0130 §3). True when it wrecked it now. */
export const addDamage = (body: { damage: number }, energy: number, toWreck: number): boolean => {
  const before = body.damage;
  body.damage = Math.min(1, before + Math.max(0, energy) / toWreck);
  return before < 1 && body.damage >= 1;
};

/** True for a wreck: its engine is dead. */
export const wrecked = (car: CarState): boolean => car.damage >= 1;

/** The share of the engine's torque the damage leaves (1 whole, `WEAKEST` near a wreck, 0 a wreck). */
export const enginePower = (damage: number): number => {
  if (damage >= 1) return 0;
  if (damage <= WEAK_FROM) return 1;
  const k = (damage - WEAK_FROM) / (1 - WEAK_FROM);
  return 1 - (1 - WEAKEST) * k * k * (3 - 2 * k);
};
