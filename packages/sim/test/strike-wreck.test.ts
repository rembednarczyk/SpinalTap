import { describe, expect, it } from "vitest";
import { atTheWheel, record, roll, untilStrike, walker } from "./strike-helpers";

/*
 * A strike that wrecks the car (G-1543): the blow's energy brings its damage to a wreck's, and the car tells it as any
 * hit that wrecks it does (`VehicleWrecked`: the engine's stop, the HUD), once, with the car's id and where it is.
 */
describe("a car wrecked by striking someone on foot (G-1543)", () => {
  it("sends VehicleWrecked once when the strike's damage makes it a wreck", () => {
    const { sim, car, ahead } = atTheWheel(5);
    walker(sim, ahead(9));
    car.car.damage = 1 - 1e-6;
    const hits = record(sim, "VehicleRanOver");
    const wrecks = record(sim, "VehicleWrecked");
    roll(car, 30 / 3.6);
    untilStrike(sim, car, hits);
    expect(car.car.damage).toBe(1);
    expect(wrecks).toHaveLength(1);
    expect(wrecks[0]!.vehicleId).toBe(car.id);
    expect(Math.hypot(wrecks[0]!.at.x - car.position.x, wrecks[0]!.at.z - car.position.z)).toBeLessThan(1);
  });

  it("sends none when the strike leaves the car short of a wreck", () => {
    const { sim, car, ahead } = atTheWheel(5);
    walker(sim, ahead(9));
    const hits = record(sim, "VehicleRanOver");
    const wrecks = record(sim, "VehicleWrecked");
    roll(car, 30 / 3.6);
    untilStrike(sim, car, hits);
    expect(car.car.damage).toBeGreaterThan(0);
    expect(car.car.damage).toBeLessThan(1);
    expect(wrecks).toHaveLength(0);
  });
});
