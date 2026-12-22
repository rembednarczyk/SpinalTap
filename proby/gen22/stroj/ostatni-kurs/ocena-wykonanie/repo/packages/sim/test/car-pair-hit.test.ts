import { type DomainEvents, bodySpec } from "@seki/core";
import { describe, expect, it } from "vitest";
import { fromYaw, qmul } from "../src/world/vehicle/frame";
import { placeEntity } from "../src/world/vehicle/world-car";
import { collect } from "./helpers";
import { pitScene } from "./police-pit-scene";

/*
 * Her car head-on into a unit of Tessen's with its body (ADR-0116 stage 6e, ADR-0130 §5): one crash, one sound. The
 * unit is struck as a car of the traffic is, its hit first, and hers the only one not struck. The unit's id is lower
 * than hers, so the order is no matter of the ids'.
 */

describe("her car into another car with physics: one sound (ADR-0130 §5, stage 6e)", () => {
  it("head-on into a patrol unit at 18 + 18 m/s: the unit's hit struck, then hers", () => {
    const s = pitScene({ level: 2, speed: 18 });
    const { her, unit } = s;
    expect(unit.id).toBeLessThan(her.id);
    const [f, hh, hu] = [{ x: Math.sin(s.yaw()), z: Math.cos(s.yaw()) }, bodySpec("sedan").half, bodySpec("tessen-hover").half];
    const ahead = hh.z + hu.z + 0.3;
    unit.car.pos = { x: her.car.pos.x + f.x * ahead, y: unit.car.pos.y, z: her.car.pos.z + f.z * ahead };
    unit.car.q = qmul(fromYaw(Math.PI), her.car.q);
    unit.car.vel = { x: -her.car.vel.x, y: 0, z: -her.car.vel.z };
    placeEntity(unit, unit.car);
    const hits = collect<DomainEvents["VehicleHit"]>(s.sim, "VehicleHit");
    let crash: DomainEvents["VehicleHit"][] = [];
    for (let i = 0; i < 6 && crash.length === 0; i++) {
      s.step();
      crash = hits.filter((h) => h.vehicleId === her.id || h.vehicleId === unit.id);
    }
    expect(crash.map((h) => [h.vehicleId, h.other, h.struck ?? false])).toEqual([
      [unit.id, her.id, true],
      [her.id, unit.id, false],
    ]);
    // Each its share of the crash, the two summed into the one sound.
    expect(crash.every((h) => h.energy > 0)).toBe(true);
  });
});
