import { describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { CharacterDeaths } from "../src/renderer/character-deaths";
import { deathClipEnd, noteHit } from "../src/renderer/clips/death-clips";
import { hipsAt, legOver } from "../src/renderer/clips/ground";
import { DT, type Figure, figure } from "./stance-rig";

/*
 * The legs of a figure falling with a death clip lie on the ground, not in it, on a build of any height (G-2155).
 */

const HITS = { front: [new Vector3(0, 1.2, 0.3), false], back: [new Vector3(0, 1.2, -0.3), false], head: [new Vector3(0, 1.6, 0.2), true] } as const;
type Hit = keyof typeof HITS;

/** Shot dead where it stands, on legs `stand` long when told; `each` runs after every frame, `t` seconds in, to the end of the clip. */
const fall = (hit: Hit, stand?: number, each: (f: Figure, t: number) => void = () => undefined): Figure => {
  const f = figure("man", 0, "pistol", 0.5);
  if (stand) f.rig.legL.position.y = f.rig.legR.position.y = stand;
  noteHit(f.rig, HITS[hit][0], HITS[hit][1]);
  const deaths = new CharacterDeaths(() => undefined);
  deaths.keep(f.rig, false);
  for (let t = 0; t < deathClipEnd(f.rig) + 0.1; t += DT) {
    deaths.update(DT);
    each(f, t);
  }
  return f;
};

describe("a figure shot down on legs of any length (G-2155)", () => {
  it("the hips lie as high over the ground on long legs as on short ones", () => {
    for (const hit of Object.keys(HITS) as Hit[]) {
      const [long, short] = [0.952, 0.793].map((stand) => hipsAt(fall(hit, stand).rig)) as [number, number];
      expect(Math.abs(long - short), hit).toBeLessThan(0.019);
      expect(long, hit).toBeGreaterThan(0.08);
      expect(long, hit).toBeLessThan(0.22);
    }
  });

  it("shot in the head it goes along the ground as far as its legs are long: 0.38 m on those of the clip", () => {
    for (const stand of [0.92, 0.793, 0.6]) {
      const { rig } = fall("head", stand);
      const hips = Vector3.TransformCoordinates(new Vector3(0, stand, 0), rig.body.computeWorldMatrix(true));
      expect(Math.hypot(hips.x - rig.root.position.x, hips.z - rig.root.position.z) / stand, `${stand}`).toBeCloseTo(0.38 / 0.92, 2);
    }
  });

  it("the legs lie on the ground and the feet are on it as he stands yet: neither in it nor off it", () => {
    for (const hit of Object.keys(HITS) as Hit[]) {
      const { rig } = fall(hit, undefined, (f, t) => {
        const over = [legOver(f.rig, 0), legOver(f.rig, 1)] as const;
        for (const { boot, ankle, lies } of over) {
          expect(boot, `${hit}, ${t.toFixed(2)} s`).toBeGreaterThan(-0.012);
          expect(ankle - 0.07 * lies, `${hit}, ${t.toFixed(2)} s`).toBeGreaterThan(-0.012);
        }
        // Rocked back, the clip itself has the boots 5 cm up at 0.35 s.
        if (hipsAt(f.rig) > 0.75) expect(Math.min(over[0].boot, over[1].boot), `${hit}, ${t.toFixed(2)} s`).toBeLessThan(0.055);
      });
      expect(Math.min(legOver(rig, 0).ankle, legOver(rig, 1).ankle), hit).toBeLessThan(0.085);
    }
  });
});
