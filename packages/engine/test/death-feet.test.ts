import { describe, expect, it } from "vitest";
import { Vector3 } from "../src/babylon";
import { CharacterDeaths } from "../src/renderer/character-deaths";
import type { BodyClip } from "../src/renderer/clips/body-clip";
import { deathClipEnd, deathClipOf, noteHit } from "../src/renderer/clips/death-clips";
import { planFoot, standsAt } from "../src/renderer/clips/death-feet";
import { ankleOf, hipsAt, legOver } from "../src/renderer/clips/ground";
import { DT, type Figure, figure, toes, went } from "./stance-rig";

/*
 * The hips of a death clip are held back (`DEATH_CARRY`), the feet are not (G-1153): under the shortened way they slid
 * up to 0.7 m ahead along the ground the clip has them stand on. Told against the clip's own feet, not the plan.
 */

const HITS = { front: [new Vector3(0, 1.2, 0.3), false], back: [new Vector3(0, 1.2, -0.3), false], head: [new Vector3(0, 1.6, 0.2), true] } as const;
type Hit = keyof typeof HITS;

/** Whether `clip` has a foot stand `t` seconds in: its ankle or its toes low, and still. */
const standsIn = (clip: BodyClip, t: number, side: 0 | 1): boolean => {
  const f = Math.max(1, Math.min(clip.frames - 1, Math.round((t / clip.cycle) * clip.frames)));
  const at = (g: number, j: number, i: number): number => (clip.hips[g * 3 + i]! + clip.legs[g * 24 + j * 3 + i]!) * 0.86;
  return [side * 4 + 2, side * 4 + 3].some((j) => at(f, j, 1) - at(0, j, 1) < 0.043 && (Math.hypot(at(f, j, 0) - at(f - 1, j, 0), at(f, j, 2) - at(f - 1, j, 2)) * clip.frames) / clip.cycle < 0.25);
};

/** Falls dead of `hit`: how far a foot went at the most while it stood in one place in the clip, and how far a leg's joint in a frame (m). */
const slide = (f: Figure, hit: Hit, dt = DT) => {
  noteHit(f.rig, HITS[hit][0], HITS[hit][1]);
  const deaths = new CharacterDeaths(() => undefined);
  deaths.keep(f.rig, false);
  const clip = deathClipOf(f.rig);
  const end = deathClipEnd(f.rig);
  const feet = () => ([0, 1] as const).map((s) => [ankleOf(f.rig, s).clone(), toes(f.rig)[s].clone()]);
  let [was, t, most] = [feet(), clip.cycle - end, 0];
  const gone = [0, 1].map(() => [Vector3.Zero(), Vector3.Zero()]);
  const legs = went(f, Math.ceil(end / dt), () => {
    deaths.update(dt);
    t += dt;
    const now = feet();
    for (const s of [0, 1] as const) {
      if (!standsIn(clip, t, s) || legOver(f.rig, s).boot > 0.03) {
        for (const g of gone[s]!) g.setAll(0);
        continue;
      }
      gone[s]!.forEach((g, i) => g.addInPlaceFromFloats(now[s]![i]!.x - was[s]![i]!.x, 0, now[s]![i]!.z - was[s]![i]!.z));
      // Of a boot that rolls over its toes, the point that stays.
      most = Math.max(most, Math.min(...gone[s]!.map((g) => g.length())));
    }
    was = now;
  }).map((w) => w.legs);
  return { most, legs: Math.max(...legs) };
};
/** A gunner, or Seki, on the way at `speed` for so many frames more, or standing. */
const moving = (speed: number, frames: number, who: "man" | "seki" = "man"): Figure => {
  const f = figure(who, 0, "pistol", 0.5);
  for (let k = 0; k < 40 + frames && speed > 0; k++) f.frame(speed);
  return f;
};

describe("the feet of a figure shot down (G-1153)", () => {
  it.each(Object.keys(HITS) as Hit[])("hit %s as it stands, a foot stays where the clip has it stand", (hit) => {
    const { most, legs } = slide(moving(0, 0), hit);
    expect(most).toBeLessThan(0.09);
    expect(legs).toBeLessThan(0.1);
  });

  // The hips come down on the right foot of these runs: it slips out from under them, and no knee turns over.
  it.each([["front", 12], ["front", 16], ["front", 20], ["back", 8], ["head", 28]] as const)("hit %s in a run, %i frames on, it stands from where it came down", (hit, frames) => {
    const { most, legs } = slide(moving(5, frames), hit);
    expect(most).toBeLessThan(0.12);
    expect(legs).toBeLessThan(0.15);
  });

  /** Told every 9 frames over the two steps of a walk or a run, which take up to 72. */
  const PHASES = Array.from({ length: 8 }, (_, i) => i * 9);
  // Held back, the hips come down where a foot of the clip still stands: it slid out up to 0.33 m, now it steps out.
  it.each([["man", 1.4, 60], ["man", 1.4, 120], ["seki", 1.4, 60], ["man", 5, 120], ["seki", 5, 60]] as const)("%s going %f m/s, whatever the step and the hit, at %i frames a second: no foot slides", (who, speed, fps) => {
    for (const hit of Object.keys(HITS) as Hit[])
      for (const frames of PHASES) {
        const { most, legs } = slide(moving(speed, frames, who), hit, 1 / fps);
        expect(most, `hit ${hit}, ${frames} frames on`).toBeLessThan(0.12);
        expect(legs, `hit ${hit}, ${frames} frames on`).toBeLessThan(fps === 120 ? 0.1 : 0.15);
      }
  });

  it("a boot 4 cm over the ground stands on it as he dies, one 7 cm up is in the air", () => {
    const lifted = (up: number) => {
      const { rig } = moving(0, 0);
      rig.body.position.y += up - legOver(rig, 0).boot;
      return standsAt(rig)[0] !== null;
    };
    expect(lifted(0.04)).toBe(true);
    expect(lifted(0.07)).toBe(false);
  });

  it("the hips lie as high over the ground on long legs as on short ones (G-2155)", () => {
    for (const hit of Object.keys(HITS) as Hit[]) {
      const [long, short] = [0.952, 0.793].map((stand) => {
        const f = moving(0, 0);
        f.rig.legL.position.y = f.rig.legR.position.y = stand;
        slide(f, hit);
        return hipsAt(f.rig);
      }) as [number, number];
      expect(Math.abs(long - short), hit).toBeLessThan(0.019);
      expect(long, hit).toBeGreaterThan(0.08);
      expect(long, hit).toBeLessThan(0.22);
    }
  });

  it("the legs lie on the ground and the feet are on it as he stands yet: neither in it nor off it", () => {
    for (const hit of Object.keys(HITS) as Hit[]) {
      const f = moving(0, 0);
      noteHit(f.rig, HITS[hit][0], HITS[hit][1]);
      const deaths = new CharacterDeaths(() => undefined);
      deaths.keep(f.rig, false);
      for (let t = 0; t < deathClipEnd(f.rig) + 0.1; t += DT) {
        deaths.update(DT);
        const over = [legOver(f.rig, 0), legOver(f.rig, 1)] as const;
        for (const { boot, ankle, lies } of over) {
          expect(boot, `${hit}, ${t.toFixed(2)} s`).toBeGreaterThan(-0.012);
          expect(ankle - 0.07 * lies, `${hit}, ${t.toFixed(2)} s`).toBeGreaterThan(-0.012);
        }
        if (hipsAt(f.rig) > 0.75) expect(Math.min(over[0].boot, over[1].boot), `${hit}, ${t.toFixed(2)} s`).toBeLessThan(0.05);
      }
      expect(Math.min(legOver(f.rig, 0).ankle, legOver(f.rig, 1).ankle), hit).toBeLessThan(0.085);
    }
  });
});

/** A clip of ten frames a second: the hips go a leg length back over it and come down from frame to frame as `down` has them, each foot is up as `up` tells (leg lengths). */
const clipOf = (frames: number, up: (f: number) => number, down: (f: number) => number = () => 0): BodyClip => {
  const all = Array.from({ length: frames }, (_, f) => f);
  const back = (f: number): number => -f / (frames - 1);
  return {
    cycle: frames / 10, frames, chest: [], head: [], arms: [], gun: [],
    hips: all.flatMap((f) => [0, down(f), back(f)]),
    // Hip, knee, ankle, toe: the feet stay at 0 on the ground whatever the hips do.
    legs: all.flatMap((f) => [0, 1].flatMap(() => [0, 0, 0, 0, -0.5, 0, 0, up(f) - 1 - down(f), -back(f), 0, up(f) - 1.05 - down(f), 0.1 - back(f)])),
  };
};
const zOf = ({ off }: ReturnType<typeof planFoot>): number[] => Array.from({ length: off.length / 2 }, (_, f) => off[f * 2 + 1]!);
const NONE = Vector3.Zero();

describe("the plan of a foot under hips held back", () => {
  it("makes up for all the hips are held back by while the foot is on the ground", () => {
    const off = zOf(planFoot({ clip: clipOf(11, () => 0), leg: 1, share: 0.4 }, 0, 0, NONE));
    // Hips 0.1 back a frame, 0.04 of it kept: 0.06 a frame to make up for.
    off.forEach((z, f) => expect(z).toBeCloseTo(-0.06 * f, 5));
    expect(zOf(planFoot({ clip: clipOf(11, () => 0), leg: 0.5, share: 0.4 }, 1, 0, NONE))[10]).toBeCloseTo(-0.3, 5);
  });

  it("a foot 4 cm of a leg's metre up is on the ground, one 6 cm up in the air", () => {
    const at = (up: number): number => zOf(planFoot({ clip: clipOf(11, (f) => (f > 4 && f < 9 ? up : 0)), leg: 1, share: 0.4 }, 0, 0, NONE))[10]!;
    expect(at(0.045)).toBeCloseTo(-0.6, 5);
    // It comes down where the clip has it, and makes up again for the two frames on the ground.
    expect(at(0.055)).toBeCloseTo(-0.12, 5);
  });

  it("in the air it goes over to where the clip has it, no faster than 2.5 m/s", () => {
    // Up for one frame of a tenth of a second: two steps of it to come down, 0.5 m at the most.
    const at = (off: number): number => zOf(planFoot({ clip: clipOf(11, (f) => (f === 5 ? 1 : 0)), leg: 1, share: 1 }, 0, 0, new Vector3(0, 0, off)))[10]!;
    expect(at(0.45)).toBeCloseTo(0, 5);
    expect(at(0.7)).toBeCloseTo(0.2, 5);
  });

  it("slips out from under the hips that come down on it, half a leg from their joint, as fast and begun so much sooner", () => {
    // The hips come down to 0.1 over the ground, 1 m behind the feet; a foot 0.9 behind the clip's is right under them.
    const planOf = (off: number) => planFoot({ clip: clipOf(11, () => 0, (f) => -0.09 * f), leg: 1, share: 1 }, 0, 0, new Vector3(0, 0, off));
    const plan = (off: number): number[] => zOf(planOf(off));
    plan(-0.3).forEach((z) => expect(z).toBeCloseTo(-0.3, 5));
    const out = plan(-0.9);
    const nearest = Math.min(...out.map((z, f) => Math.hypot(1 - 0.09 * f, z + f / 10)));
    expect(nearest).toBeGreaterThan(0.49);
    expect(nearest).toBeLessThan(0.53);
    out.slice(1).forEach((z, f) => expect(z - out[f]!).toBeLessThan(0.2501));
    expect(out[10]).toBeGreaterThan(-0.6);
    // It steps there, 8 cm up at half that speed and faster, half as high a frame before and after, and stands else.
    expect(Math.max(...planOf(-0.3).lift)).toBeCloseTo(0, 5);
    const { lift } = planOf(-0.9);
    const goes = out.map((z, f) => (f > 0 ? Math.min(1, (z - out[f - 1]!) / 0.125) : 0));
    expect(goes.some((g) => g > 0.9)).toBe(true);
    goes.forEach((g, f) => expect(lift[f]!, `frame ${f}`).toBeCloseTo(0.08 * Math.max(g, (goes[f - 1] ?? 0) / 2, (goes[f + 1] ?? 0) / 2), 5));
  });
});
