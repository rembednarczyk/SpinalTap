import { type HoverSpec, type VehicleSpec, hoverIdleRest, hoverRest, hoverSpec, propulsionOf, vehicleSpec } from "@seki/core";
import { restHeight } from "./body";
import { stepHover } from "./hover";
import { type HoverState, newHoverState } from "./hover-state";
import type { CarState } from "./state";
import type { CarGround } from "./car-ground";

/*
 * What carries a car, wheels or repulsors (ADR-0116 stage 3), as the State pattern (Nystrom, "Game
 * Programming Patterns"; GoF): the car hands what depends on it to its mode's object, which the
 * model's propulsion picks (`propulsionOf`), instead of asking `car.hover` wherever it matters (the
 * substeps, the parking anchor, the ground under it, the stand on all four, the dashboard). Unlike
 * the pattern's states a car does not change its mode while it lives: the mode is the Type Object's
 * (`HoverSpec` or `VehicleSpec`), so it is a Strategy chosen by the type; what changes is the mode's
 * own state (`HoverState`), made on the first step of a car on repulsors that has none (a car built
 * or loaded without it never drives on wheels it does not have).
 */

/** What a 60 Hz step of the drive gives back: whether the box changed gear in it. */
export interface DriveStep {
  readonly shifted: boolean;
}

export interface DriveMode {
  /**
   * The step's substeps: on wheels the suspension, the drive and the tyres (`substep`, handed in by
   * `step.ts`), on repulsors `stepHover`. `manned`: someone at the wheel or the stick.
   */
  step(car: CarState, manned: boolean, ground: CarGround, dt: number, substeps: number, wheels: (spec: VehicleSpec, h: number) => boolean): DriveStep;
  /** Braked so that the parking anchor holds it when all but still (`holdStill`). */
  braked(car: CarState): boolean;
  /** The ground under the body now (world y): where its collisions start, where the one getting in stands. */
  groundUnder(car: CarState): number;
  /** On all four (wheels on the ground, or repulsors with the ground in reach): where it last stood (`catchFallen`). */
  stands(car: CarState): boolean;
  /** The dashboard's gear ("R", "N", its number; "H" hovering) and its bar (the revs, or the thrust), 0..1. */
  gear(car: CarState): string;
  gauge(car: CarState): number;
}

const WHEELS: DriveMode = {
  step(car, _manned, _ground, dt, substeps, wheels) {
    const spec = vehicleSpec(car.model);
    const h = dt / substeps;
    let shifted = false;
    for (let k = 0; k < substeps; k++) shifted = wheels(spec, h) || shifted;
    return { shifted };
  },
  braked(car) {
    const c = car.controls;
    // In reverse the pedals swap (`automatic`): the brake pedal drives it.
    const [throttle, brake] = car.gear < 0 ? [c.brake, c.throttle] : [c.throttle, c.brake];
    return (c.handbrake || brake > 0.3) && throttle < 0.05;
  },
  groundUnder: (car) => car.pos.y - restHeight(vehicleSpec(car.model)),
  stands: (car) => car.wheels.every((w) => w.contact !== null),
  gear: (car) => (car.gear < 0 ? "R" : car.gear === 0 ? "N" : String(car.gear)),
  gauge(car) {
    const { idle, limiter } = vehicleSpec(car.model).engine;
    return Math.min(1, Math.max(0, (car.rpm - idle) / (limiter - idle)));
  },
};

/** The spec and the repulsors' state of a car on repulsors, the state made if it has none. */
const hoverOf = (car: CarState): { spec: HoverSpec; state: HoverState } => {
  const spec = hoverSpec(car.model)!;
  car.hover ??= newHoverState(spec);
  return { spec, state: car.hover };
};

const HOVER: DriveMode = {
  step(car, manned, ground, dt, substeps) {
    const { spec, state } = hoverOf(car);
    stepHover(car, state, spec, ground, manned, dt, substeps);
    return { shifted: false };
  },
  // The brake at a crawl backs it up, so only the air brake holds it (ADR-0116 §3 pkt 8). The brake
  // pedal held with it (`HELD`, getting in or out) does not let go: on the air brake the brake gives no
  // reverse thrust (`thrustForces`).
  braked: (car) => car.controls.handbrake && car.controls.throttle < 0.05,
  /**
   * The pods' mean gap to the ground under the body: the hover less their mean compression. A car nobody
   * drives sinks to its idle hover, its centre of mass 0.37 m lower than at the hover; the ground under
   * it stays where it is (stage 2's note: `restOf` alone put it 0.37 m under the road).
   */
  groundUnder(car) {
    const spec = hoverSpec(car.model)!;
    const seen = (car.hover?.repulsors ?? []).filter((r): r is number => r !== null);
    if (seen.length === 0) return car.pos.y - (car.hover?.manned === false ? hoverIdleRest(spec) : hoverRest(spec));
    return car.pos.y - hoverRest(spec) + seen.reduce((a, b) => a + b, 0) / seen.length;
  },
  stands: (car) => car.hover?.repulsors.every((r) => r !== null) ?? false,
  gear: () => "H",
  // The thrust the stick asks for, ahead or back.
  gauge: (car) => Math.min(1, Math.max(Math.abs(car.controls.throttle), car.controls.brake)),
};

/** The mode of a car: its model's propulsion's. */
export const driveModeOf = (car: CarState): DriveMode => (propulsionOf(car.model) === "hover" ? HOVER : WHEELS);
