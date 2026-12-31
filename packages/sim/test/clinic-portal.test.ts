import { describe, expect, it } from "vitest";
import { CLINIC_DOOR, DISTRICT_M0_PROPS, Simulation, clinicPoint } from "../src";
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
/** What stands out of the clinic's front wall on the street, by its door: parts of the wall's own solids. */
const walls = DISTRICT_M0_PROPS.filter((p) => p.interior && p.prisms && Math.hypot(p.center.x - CLINIC_DOOR.at.x, p.center.z - CLINIC_DOOR.at.z) < 3);
const solids = walls.map((p) => (p.prisms ?? []).map(({ points, bottom, top }) => {
    const [xs, zs] = [points.map((q) => p.center.x + q.x), points.map((q) => p.center.z + q.z)];
    return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y0: p.center.y + bottom, y1: p.center.y + top };
  }));
const boxes = solids.map(([, b]) => b!).sort((a, b) => a.x0 - b.x0);

describe("the pedestals of the clinic's portal", () => {
  it("stand by both sides of the door, clear of its opening", () => {
    const door = CLINIC_DOOR.at.x;
    expect(boxes).toHaveLength(2);
    expect(boxes[0]!.x1).toBeLessThanOrEqual(door - CLINIC_DOOR.width / 2);
    expect(boxes[1]!.x0).toBeGreaterThanOrEqual(door + CLINIC_DOOR.width / 2);
    // Under its column, which stands by the opening.
    expect(door - CLINIC_DOOR.width / 2 - boxes[0]!.x1).toBeLessThan(0.02);
    expect(boxes[1]!.x0 - door - CLINIC_DOOR.width / 2).toBeLessThan(0.02);
    expect(boxes[0]!.z0).toBeCloseTo(-72.78, 5);
    // From the floor to over her head, half a metre wide, off the wall's own face.
    for (const b of boxes) expect([b.x1 - b.x0, b.z1 - b.z0, b.y0 - clinicPoint(0, 0, 0).y, b.y1 - b.y0]).toEqual([0.5, 0.32, 0, 2.6].map((x) => expect.closeTo(x, 5)));
  });

  it("leave the wall they are a part of as it is drawn", () => {
    expect(walls).toHaveLength(2);
    for (const [i, { center: c, view }] of walls.entries()) {
      if (view.kind !== "block") throw new Error("a block");
      const { x, y, z } = view.size;
      const [b] = solids[i]!;
      expect([b!.x0, b!.x1, b!.y0, b!.y1, b!.z0, b!.z1]).toEqual([c.x - x / 2, c.x + x / 2, c.y - y / 2, c.y + y / 2, c.z - z / 2, c.z + z / 2].map((n) => expect.closeTo(n, 5)));
    }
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
