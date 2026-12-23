import { MELEE_KNOCKDOWN } from "@seki/core";
import { describe, expect, it } from "vitest";
import { startStagger } from "../src/renderer/characters";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { idleClipOf } from "../src/renderer/clips/body-pose";
import { stepCover } from "../src/renderer/clips/cover-clips";
import { poseKnockdown } from "../src/renderer/clips/knockdown-clips";
import { DT, type Figure, ankles, at, facing, figure, joints, furthest } from "./stance-rig";

/*
 * G-2035: two of the men's idles leaned on a wall with their back to the front (the chest 162° and 170°
 * off it, one of them crouched so that he hung 0.5 m over the ground) and one looked round over the
 * shoulder (99°). A man stands facing his front, his lower foot on the ground, unarmed and aiming.
 */

const MEN = [0, 1, 2, 3, 4] as const;
/** Every man of `held`, in each idle, watched over a whole loop of the longest. */
const watch = (f: Figure, look: () => void): void => {
  for (let t = 0; t < 4.2; t += DT) {
    f.frame();
    look();
  }
};
/** Degrees off the front a chest may stand at, m the lower foot may be off the ground. */
const CHEST = 45;
const [UNDER, OVER] = [-0.01, 0.02];

describe("a man standing faces his front with a foot on the ground (G-2035)", () => {
  it("stands in five idles of his own", () => {
    expect(new Set(MEN.map((i) => idleClipOf(figure("man", i, "nothing", 0).rig)))).toEqual(new Set([BODY_CLIPS.idleM, BODY_CLIPS.idleShift, BODY_CLIPS.idleM3, BODY_CLIPS.idleM4, BODY_CLIPS.idleM5]));
  });

  it.each(MEN.flatMap((i) => (["nothing", "pistol", "rifle"] as const).flatMap((held) => [0, 1].map((crouch) => [i, held, crouch] as const))))("idle %s with %s, crouched %s", (i, held, crouch) => {
    const f = figure("man", i, held, 2, crouch);
    watch(f, () => {
      expect(Math.abs(facing(f.rig, f.rig.body))).toBeLessThan(held === "pistol" ? 1 : CHEST);
      if (held !== "nothing") expect(Math.abs(facing(f.rig, f.rig.head))).toBeLessThan(1);
      expect(f.foot()).toBeGreaterThan(UNDER);
      expect(f.foot()).toBeLessThan(OVER);
    });
  });

  it.each([0, 1])("Seki in idle %s with a rifle has a foot on the ground too", (i) => {
    const f = figure("seki", i, "rifle");
    watch(f, () => expect(Math.abs(f.foot())).toBeLessThan(0.01));
  });

  it("aiming turns the torso to the target, not the feet from where the idle has them", () => {
    for (const i of MEN) {
      const [free, aimed] = [figure("man", i, "nothing"), figure("man", i, "pistol")];
      const [a, b] = [free, aimed].map((f) => {
        const [l, r] = ankles(f.rig);
        return r.subtract(l);
      }) as [ReturnType<typeof at>, ReturnType<typeof at>];
      expect(Math.hypot(a.x - b.x, a.z - b.z), `idle ${i}`).toBeLessThan(0.1);
    }
  });

  it("stopping and starting off, he does not bob: the hips go no more than 4 cm in a frame", () => {
    for (const i of MEN) {
      const f = figure("man", i, "nothing");
      let last = at(f.rig, f.rig.legL).y;
      for (const [speed, seconds] of [[1.4, 1], [0, 1.5]] as const)
        for (let t = 0; t < seconds; t += DT) {
          f.frame(speed);
          const y = at(f.rig, f.rig.legL).y;
          expect(Math.abs(y - last), `idle ${i}, ${speed} m/s, ${t.toFixed(2)} s`).toBeLessThan(0.04);
          last = y;
        }
    }
  });
});

describe("a clip of the whole figure takes the idle's place, whatever idle was under it (G-2035)", () => {
  /** The five men in the same clip: how far apart the same joints of them are at most, m. */
  const apart = (play: (f: Figure) => void): number => {
    const poses = MEN.map((i) => {
      const f = figure("man", i, "nothing", 4);
      play(f);
      return joints(f.rig);
    });
    return Math.max(...poses.map((p) => furthest(p.map((v) => v.multiplyByFloats(0, 1, 0)), poses[0]!.map((v) => v.multiplyByFloats(0, 1, 0)))));
  };

  it("off the ground", () => {
    expect(
      apart(({ frame }) => {
        for (let t = 0; t < 0.8; t += DT) frame(0, 0, { air: 3 - 9 * t });
      }),
    ).toBeLessThan(0.01);
  });

  it("in a roll", () => {
    expect(
      apart(({ rig, frame }) => {
        for (rig.roll = 0; rig.roll < 0.4; rig.roll += DT) frame();
      }),
    ).toBeLessThan(0.01);
  });

  it("against a wall in cover", () => {
    expect(
      apart(({ rig, frame }) => {
        rig.cover = { amount: 1, lateral: 0, low: false };
        for (let t = 0; t < 1.5; t += DT) {
          stepCover(rig, 0, DT, false);
          frame();
        }
      }),
    ).toBeLessThan(0.02);
  });

  it("over a ladder's top", () => {
    expect(
      apart(({ rig, frame }) => {
        for (let t = 0; t < 0.7; t += DT) {
          rig.ladderOut = { kind: "top", t };
          frame();
        }
      }),
    ).toBeLessThan(0.02);
  });

  it("knocked down", () => {
    expect(
      apart(({ rig, frame }) => {
        startStagger(rig, MELEE_KNOCKDOWN);
        for (let t = 0; t < 2; t += DT) {
          frame();
          poseKnockdown(rig);
        }
      }),
    ).toBeLessThan(0.01);
  });
});
