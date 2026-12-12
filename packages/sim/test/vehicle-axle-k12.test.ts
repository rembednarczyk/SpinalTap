import { VEHICLE_MODELS, vehicleSpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { answer } from "../src/world/vehicle/contact";
import { type Quat, qmul, toWorld, v3 } from "../src/world/vehicle/frame";
import { mountOf, newCar } from "../src/world/vehicle/state";

/*
 * `bottomOut` takes into an axle's block only its wheels past their stops (G-1255 round 2): a shift up
 * at one mount raises the other one too (k12 > 0). With k12 < 0 (a new model, a wider track, another
 * inertia) the wheel left out would be pushed past its stop and not come back that substep (G-1259,
 * ADR-0120 D3). The rear axle of the trolleybus keeps 0.5% of k11 over 0 (v1644b).
 */

const about = (axis: "x" | "z", deg: number): Quat => {
  const a = (deg * Math.PI) / 360;
  return { w: Math.cos(a), x: axis === "x" ? Math.sin(a) : 0, y: 0, z: axis === "z" ? Math.sin(a) : 0 };
};

const ANGLES = Array.from({ length: 33 }, (_, i) => -80 + 5 * i);

describe("the coupling of an axle's two wheels along the body's up (G-1259)", () => {
  it.each(VEHICLE_MODELS)("a %s's wheels of each axle raise each other at any pitch and roll to 80°", (model) => {
    const spec = vehicleSpec(model);
    const car = newCar(model, 0, 0, 0, 0);
    let least = Infinity;
    for (const pitch of ANGLES)
      for (const roll of ANGLES) {
        car.q = qmul(about("x", pitch), about("z", roll));
        const body = answer(car, spec);
        const up = toWorld(car.q, v3(0, 1, 0));
        for (const [a, b] of [[0, 1], [2, 3]] as const) {
          const k12 = body.couple(toWorld(car.q, mountOf(spec, a)), up, toWorld(car.q, mountOf(spec, b)), up);
          least = Math.min(least, k12);
        }
      }
    expect(least).toBeGreaterThan(0);
  });
});
