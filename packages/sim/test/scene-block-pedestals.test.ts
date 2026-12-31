import { describe, expect, it } from "vitest";
import { BLOCK_CLEARANCE, nearCrowdBlock } from "../src/content/crowd";
import { DISTRICT_M0_PROPS } from "../src/content/district-m0";
import { CLINIC_DOOR } from "../src/content/interiors";

/*
 * The clinic's front wall carries its portal's two pedestals (ADR-0143 P3a-3), half a metre wide each. The crowd keeps
 * `BLOCK_CLEARANCE` off each part of the solid by itself: off a pedestal by its front, off the bare wall by the wall's.
 * One box round the whole solid held the crowd 32 cm further off all 7 m of the wall (G-2310).
 */

/** The front line (to the street, -z) of each part of the solids across (x, -72.4): the clinic's front wall. */
const fronts = DISTRICT_M0_PROPS.flatMap((p) =>
  (p.solid && p.view.kind === "block" ? (p.prisms ?? []) : []).map((q) => {
    const [xs, zs] = [q.points.map((c) => p.center.x + c.x), q.points.map((c) => p.center.z + c.z)];
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  }),
).filter((r) => Math.abs(r.minX - CLINIC_DOOR.at.x) < 5 && r.minZ < CLINIC_DOOR.at.z && r.maxZ > CLINIC_DOOR.at.z - 0.3);
const pedestals = fronts.filter((r) => r.maxX - r.minX < 0.6);
const walls = fronts.filter((r) => r.maxX - r.minX > 2);

describe("the crowd's room by the clinic's front wall (G-2310)", () => {
  it("is measured from the wall beside the pedestals and from the pedestals by them", () => {
    expect([walls.length, pedestals.length]).toEqual([2, 2]);
    const wallFront = Math.min(...walls.map((r) => r.minZ));
    for (const p of pedestals) {
      const x = (p.minX + p.maxX) / 2;
      expect(p.minZ, "a pedestal stands out of the wall").toBeLessThan(wallFront - 0.2);
      expect(nearCrowdBlock(x, p.minZ - BLOCK_CLEARANCE + 0.02), `by the pedestal at ${x.toFixed(2)}`).toBe(true);
      expect(nearCrowdBlock(x, p.minZ - BLOCK_CLEARANCE - 0.02), `clear of the pedestal at ${x.toFixed(2)}`).toBe(false);
    }
    // The wall's far ends lie further from both pedestals than the clearance.
    for (const x of [Math.min(...walls.map((r) => r.minX)) + 0.05, Math.max(...walls.map((r) => r.maxX)) - 0.05]) {
      expect(nearCrowdBlock(x, wallFront - BLOCK_CLEARANCE + 0.02), `by the wall at ${x.toFixed(2)}`).toBe(true);
      expect(nearCrowdBlock(x, wallFront - BLOCK_CLEARANCE - 0.02), `clear of the wall at ${x.toFixed(2)}`).toBe(false);
    }
  });
});
