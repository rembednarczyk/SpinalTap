import { describe, expect, it } from "vitest";
import { INTERIORS, groundY } from "@seki/sim";
import { DuskRoof } from "../src/renderer/dusk-roof";
import { INDOOR_FADE } from "../src/renderer/indoor-fade";

/** Where the dusk look leaves the light alone (ADR-0143 P1b): under the roofs of the game's rooms and under the ground. */

describe("the roofs the dusk stays off", () => {
  it("are every room the game knows", () => {
    for (const i of INTERIORS)
      for (const r of i.rooms) expect(new DuskRoof().over({ x: (r.minX + r.maxX) / 2, y: (r.bottom + r.top) / 2, z: (r.minZ + r.maxZ) / 2 }), i.id).toBe(true);
  });

  it("are the tunnels no room is made of, half a metre under the ground on, and not the street or a low camera over it", () => {
    // Alchemia's T1 and the foot of the ramp to P-1, as the budget scenes stand in them.
    expect(new DuskRoof().over({ x: 410, y: -4.8, z: 22.5 })).toBe(true);
    for (const [x, z] of [[312, -84], [597, -95], [540, 177], [-188, 155], [2515, 345]] as const) {
      const g = groundY(x, z);
      for (const up of [1.6, 0.05, -0.45]) expect(new DuskRoof().over({ x, y: g + up, z }), `${x}, ${z}`).toBe(false);
      expect(new DuskRoof().over({ x, y: g - 0.55, z })).toBe(true);
    }
  });

  it("hold a doorway: out of the room the eye is still under its roof for a hand's breadth", () => {
    const clinic = INTERIORS.find((i) => i.id === "clinic")!.rooms[0]!;
    const z = (off: number) => ({ x: 321, y: 1.6, z: clinic.minZ - off });
    const roof = new DuskRoof();
    expect(roof.over(z(0.2))).toBe(false);
    expect(roof.over(z(-1))).toBe(true);
    expect(roof.over(z(0.25))).toBe(true);
    expect(roof.over(z(0.4))).toBe(false);
  });

  it("look again after the eye has moved a hand, not each frame", () => {
    const clinic = INTERIORS.find((i) => i.id === "clinic")!.rooms[0]!;
    const roof = new DuskRoof();
    expect(roof.over({ x: 321, y: 1.6, z: clinic.minZ - 0.04 })).toBe(false);
    expect(roof.over({ x: 321, y: 1.6, z: clinic.minZ + 0.04 })).toBe(false);
    expect(roof.over({ x: 321, y: 1.6, z: clinic.minZ + 0.08 })).toBe(true);
  });

  it("give the light back as fast as a room's own comes on", () => {
    const roof = new DuskRoof();
    const [inside, outside] = [{ x: 321, y: 1.6, z: -67 }, { x: 321, y: 1.6, z: -80 }];
    expect(roof.update(INDOOR_FADE / 2, outside)).toBe(0);
    expect(roof.update(INDOOR_FADE / 2, inside)).toBeCloseTo(0.5, 9);
    expect(roof.update(INDOOR_FADE, inside)).toBe(1);
    expect(roof.update(INDOOR_FADE / 4, outside)).toBeCloseTo(0.75, 9);
  });
});
