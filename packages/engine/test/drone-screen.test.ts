import { describe, expect, it } from "vitest";
import { GAP, holds, versions } from "./drone-hung";

/*
 * G-1194: the ad drone's screen hangs from its airframe, not in the air under it. On every version of the drone (the
 * near model of drone-props.glb, tools/city_drones.py, and the boxes drawn far and without the file) two posts stand on
 * the screen's top and go up into the airframe: under all of each post's top the airframe's underside, as rays up from
 * under it find it, no higher than its top (a centimetre for the rounding of the file), and its top sunk into it a
 * centimetre where it is highest (`SINK` of tools/city_drones.py) and the file's rounding. Before: the model's posts
 * stopped 53 cm under it, the boxes had none and their screen hung 39 cm under the hull.
 */

/** A post's top sunk into the airframe no more than this (m): `SINK` and a centimetre. */
const SUNK = 0.02;

describe("the ad drone's screen hangs from its airframe (G-1194)", () => {
  for (const [name, t] of versions("ad")) {
    it(`hangs the ${name} ad drone's screen on two posts whose tops meet the airframe's underside`, () => {
      const { load, holds: posts } = holds(t, "sign-back");
      expect(load, "a screen").toBe(true);
      expect(posts.length, "posts on the screen").toBe(2);
      for (const { box, highest, where } of posts) {
        expect(highest - box.max[1], `post ${where}: a gap between its top and the airframe`).toBeLessThanOrEqual(GAP);
        expect(box.max[1] - highest, `post ${where}: its top sunk into the airframe`).toBeLessThanOrEqual(SUNK);
      }
    });
  }
});
