import { describe, expect, it } from "vitest";
import { PARKED_CARS, parkedStages } from "../src/content/parked-cars";
import { type CarBody, overlap, overlappingPairs } from "../src/content/parked-clash";

/**
 * No parked car stands on another (ADR-0114 E1c, the verifier's review of #1339): the cars of the
 * city, and the cars of the kerbs and of the kerb car parks before the last pass drops those on
 * earlier ones (the aisles leave theirs to that pass, so they are not checked here).
 * The kerbs and the kerb car parks lay each car clear of theirs so far (`ParkedClash`); a pass that
 * forgot one would leave two on each other, or the last pass dropping one of them.
 */
describe("parked cars on each other", () => {
  it("finds a pair the sweep along x would miss by its order, and none of two cars apart", () => {
    const car = (x: number, z: number, yaw = 0): CarBody => ({ x, z, yaw, model: "sedan" });
    expect(overlappingPairs([car(10, 0), car(0, 0), car(10.5, 1, 0.3), car(0, 6)])).toEqual([[0, 2]]);
    expect(overlap(car(10, 0), car(10.5, 1, 0.3))).toBe(true);
    expect(overlappingPairs([car(0, 0), car(0, 6)])).toEqual([]);
  });

  it("stands no parked car of the city on another", () => {
    const pairs = overlappingPairs(PARKED_CARS);
    expect(pairs.map(([i, j]) => `${PARKED_CARS[i]!.x},${PARKED_CARS[i]!.z} on ${PARKED_CARS[j]!.x},${PARKED_CARS[j]!.z}`)).toEqual([]);
  });

  it("lays no car of the kerbs or of the kerb car parks on one of its own", () => {
    // Both lay each car clear of theirs so far (`ParkedClash`); the aisles' bays (62 pairs on 4.12) leave theirs to the last pass.
    const [, , kerb, bays] = parkedStages();
    for (const cars of [kerb!, bays!]) {
      expect(cars.length).toBeGreaterThan(10);
      expect(overlappingPairs(cars)).toEqual([]);
    }
  });
});
