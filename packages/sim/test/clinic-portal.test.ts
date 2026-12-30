import { describe, expect, it } from "vitest";
import { CLINIC_DOOR, CLINIC_PEDESTALS, Simulation, clinicPoint } from "../src";
import { BODY_RADIUS } from "../src/content/walker-size";
import { input, run, teleportPlayer } from "./helpers";

/** The clinic's portal of 2077 stands out of its wall (ADR-0143 P3a-3): nobody walks through its columns, and its door is as wide as it was. */
const quietAt = (x: number, z: number, yaw: number): Simulation => {
  const sim = Simulation.create({ seed: 3 });
  teleportPlayer(sim, { x, y: clinicPoint(0, 0, 0).y, z }, yaw);
  run(sim, 2);
  for (const g of [...sim.world.with("ai")]) sim.world.remove(g);
  return sim;
};
const boxes = CLINIC_PEDESTALS.map((p) => {
  if (p.view.kind !== "block") throw new Error("a block");
  return { x0: p.center.x - p.view.size.x / 2, x1: p.center.x + p.view.size.x / 2, z0: p.center.z - p.view.size.z / 2 };
}).sort((a, b) => a.x0 - b.x0);

describe("the pedestals of the clinic's portal", () => {
  it("stand by both sides of the door, clear of its opening", () => {
    const door = CLINIC_DOOR.at.x;
    expect(boxes[0]!.x1).toBeLessThanOrEqual(door - CLINIC_DOOR.width / 2);
    expect(boxes[1]!.x0).toBeGreaterThanOrEqual(door + CLINIC_DOOR.width / 2);
    expect(boxes[0]!.z0).toBeCloseTo(-72.78, 5);
  });

  it("keep her body off the columns as she walks along the wall", () => {
    const sim = quietAt(boxes[0]!.x0 - 1.2, -72.9, Math.PI / 2);
    for (let i = 0; i < 150; i++) {
      run(sim, 1, input({ moveZ: 1 }));
      const { x, z } = sim.player()!.position;
      for (const b of boxes) {
        const off = Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0));
        expect(off).toBeGreaterThan(BODY_RADIUS - 0.03);
      }
    }
  });

  it("let her in by the middle of the door", () => {
    const sim = quietAt(CLINIC_DOOR.at.x, -74.6, 0);
    run(sim, 240, input({ moveZ: 1 }));
    expect(sim.player()!.position.z).toBeGreaterThan(-71.5);
  });
});
