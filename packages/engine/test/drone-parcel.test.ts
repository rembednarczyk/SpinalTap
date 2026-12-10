import { describe, expect, it } from "vitest";
import { GAP, holds, versions } from "./drone-hung";

/*
 * G-1163: the courier's parcel hangs from its hull, not in the air under it. On every version of the drone (the near
 * model of drone-props.glb, tools/city_drones.py, and the boxes drawn far and without the file) something stands on the
 * parcel's top and goes up into the hull: under all its top the hull's underside, as rays up from under it find it, no
 * higher than its top (a centimetre for the rounding of the file), and its top sunk into the hull a few centimetres at
 * most where the hull is highest (as a lamp's foot, `SINK` of tools/city_drones.py).
 */

/** The hanger's top sunk into the hull no more than this (m). */
const SUNK = 0.03;

describe("the courier's parcel hangs from its hull (G-1163)", () => {
  for (const [name, t] of versions("delivery")) {
    it(`hangs the ${name} courier's parcel on a hanger whose top meets the hull's underside`, () => {
      const { load, holds: hangers } = holds(t, "dumpster");
      expect(load, "a parcel").toBe(true);
      expect(hangers.length, "a hanger on the parcel").toBe(1);
      const { box, highest, where } = hangers[0]!;
      expect(highest - box.max[1], `hanger ${where}: a gap between its top and the hull`).toBeLessThanOrEqual(GAP);
      expect(box.max[1] - highest, `hanger ${where}: its top sunk into the hull`).toBeLessThanOrEqual(SUNK);
    });
  }
});
