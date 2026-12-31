import { describe, expect, it } from "vitest";
import { DOOR_PANES } from "../src/npr/door-panes";
import { SUPER_MARK } from "../src/npr/toon-panes";
import { CLINIC_DOOR, CLINIC_WALL, planClinicDoor } from "../src/renderer/clinic-door";
import { groundGlass } from "../src/renderer/mapcity/door-slots";
import { frameWallMeta } from "../src/renderer/mapcity/facade-frame";
import { clinicCell } from "./facade2077-fixture";

/** The glass of the clinic's door shows the room of the shop windows beside it (ADR-0143 P3a-3), so its numbers are the wall's own. */
describe("the clinic's door in its portal", () => {
  const { f } = clinicCell().fronts.find((c) => c.d.id === "w67499277")!;
  const wall = f.walls.find((w) => !w.blind)!;
  const at = { x: CLINIC_DOOR.x, y: 0.8, z: -72.31 };
  const door = planClinicDoor({ x: CLINIC_DOOR.wide, y: CLINIC_DOOR.high, z: 0.08 }, at);
  const panes = Array.from({ length: door.vertexCount }, (_, i) => i).filter((i) => Math.abs(door.colors[4 * i + 3]! - DOOR_PANES.mark) < DOOR_PANES.slack);

  it("knows the wall it stands in", () => {
    expect([wall.a.x, wall.a.z, f.b.base]).toEqual([CLINIC_WALL.x, CLINIC_WALL.z, expect.closeTo(CLINIC_WALL.base, 6)]);
    expect(frameWallMeta(f, wall)).toEqual([expect.closeTo(CLINIC_WALL.meta[0], 9), expect.closeTo(CLINIC_WALL.meta[1], 9)]);
    const [first, second] = groundGlass(f, wall);
    const middle = CLINIC_DOOR.x - CLINIC_WALL.x;
    expect(middle).toBeGreaterThan(first!.u1);
    expect(middle).toBeLessThan(second!.u1);
    expect(CLINIC_WALL.room).toBe(1);
  });

  it("tells each of its three panes to the street where it is on that wall and how far behind its face", () => {
    expect(panes).toHaveLength(12);
    for (const i of panes) {
      expect(door.normals[3 * i + 2]).toBe(-1);
      expect(door.uvs[2 * i + 1]).toBeCloseTo(door.positions[3 * i + 1]! + at.y - f.b.base, 6);
      expect(door.colors[4 * i]! + at.x + door.positions[3 * i]!).toBeCloseTo(CLINIC_DOOR.x + door.uvs[2 * i]! - wall.a.x, 6);
      expect(door.colors[4 * i + 1]).toBeCloseTo(at.z + door.positions[3 * i + 2]! - wall.a.z, 6);
    }
  });

  it("has a mark of its own among the colours' alphas", () => {
    expect(DOOR_PANES.mark - DOOR_PANES.slack).toBeGreaterThan(0.75);
    expect(DOOR_PANES.mark + DOOR_PANES.slack).toBeLessThan(SUPER_MARK - 0.05);
  });
});
