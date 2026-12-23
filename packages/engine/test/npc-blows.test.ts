import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Quaternion, Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine, startReload, startSwing } from "../src/renderer/characters";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { fightFrame, npcImpactOf, npcBlowClip, strikeClipOf, strikeTime } from "../src/renderer/clips/fist-clips";
import { RIG_LEG, poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { rotationOf } from "../src/renderer/clips/pose-lay";
import { npcBlowEase } from "../src/renderer/melee-timing";

/*
 * The blows of NPCs (ADR-0125 4b2b1): two jabs of “Boxing” and the hook of “Fist Fight A” in turn,
 * each landing with the simulation's blow after the NPC's telegraphed windup, on a brawler with bare
 * fists and on a gunner whose magazine ran dry, who keeps the gun in the right hand.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 60;
/** The simulation's times for an NPC's blow of the fists: `npcWindup` and the jab's recovery. */
const WINDUP = 0.45;
const RECOVERY = 0.22;

/** One frame as the game draws it: an NPC gunner in a fight aims all along, `engaged` (`render-sync.ts`). */
const frame = (r: CharacterRig, speed = 0, aim = r.melee ? 0 : 1, crouch = 0): void => {
  animateRig(r, speed, DT, crouch, { aim });
  poseLegsFromClips(r, { x: 0, z: 0 }, speed, DT, crouch);
  poseBodyFromClips(r, speed, DT, crouch);
};
const figure = (name: string, fists: boolean): CharacterRig => {
  const r = buildHeroine(scene, materials, name);
  r.melee = r.fists = fists;
  for (let i = 0; i < 60; i++) frame(r);
  return r;
};
/** The NPC's next blow, its strike as the simulation has it: the first two of the combo in turn. */
const blow = (r: CharacterRig, n: number): void => startSwing(r, n % 2, WINDUP, RECOVERY, { own: false });
const at = (r: CharacterRig, n: CharacterRig["wristR"], along = 0): Vector3 => {
  r.root.computeWorldMatrix(true);
  return Vector3.TransformCoordinates(new Vector3(0, -along, 0), n.computeWorldMatrix(true));
};
const SHIN = 0.42;

/** The clip of the blow under way. */
const clipOf = (r: CharacterRig) => (r.swing!.nth === undefined ? strikeClipOf(r.swing!.strike) : npcBlowClip(r.swing!.nth));

/** The figure threw `n` blows before this one, which is played to its end: the left fist's way ahead frame by frame. */
const thrown = (r: CharacterRig, n: number): number[] => {
  for (let i = 0; i < n; i++) blow(r, i);
  for (let i = 0; i < 60; i++) frame(r);
  blow(r, n);
  const out: number[] = [];
  while (r.swing) {
    frame(r);
    out.push(at(r, r.wristL).z);
  }
  return out;
};

describe("the clips of an NPC's blows (ADR-0125 4b2b1)", () => {
  it("two jabs, then the hook, whatever strikes of the combo the simulation throws; a kick between them counts for none", () => {
    const r = figure("turn", true);
    const clips = [];
    for (let n = 0; n < 6; n++) {
      blow(r, n);
      clips.push(clipOf(r));
      startSwing(r, 0, WINDUP, 0.65, { move: "kick", own: false });
      expect(r.swing!.nth).toBeUndefined();
    }
    const { npcJab, npcHook } = BODY_CLIPS;
    expect(clips).toEqual([npcJab, npcJab, npcHook, npcJab, npcJab, npcHook]);
  });

  it("hers stay the combo's own", () => {
    const r = figure("own", true);
    const clips = [0, 1, 2].map((strike) => {
      startSwing(r, strike, 0.12, 0.22, { own: true });
      return clipOf(r);
    });
    expect(clips).toEqual([BODY_CLIPS.punch, BODY_CLIPS.punch, BODY_CLIPS.punchCross]);
    // Nor do they count for an NPC's turn.
    blow(r, 0);
    expect(r.swing!.nth).toBe(0);
  });

  it.each([
    ["a brawler's jab", true, 0],
    ["a brawler's hook", true, 2],
    ["a dry gunner's jab", false, 0],
    ["a dry gunner's hook", false, 2],
  ] as const)("%s: the fist is furthest out within a frame of the simulation's blow", (name, fists, n) => {
    const out = thrown(figure(name, fists), n);
    // Drawn back first, so the blow can be read: the way out is from there.
    const start = out.indexOf(Math.min(...out.slice(0, Math.round(0.3 / DT))));
    // Till half way through the recovery: then the pose under it takes over.
    const way = out.slice(start, Math.round((WINDUP + RECOVERY / 2) / DT));
    const most = Math.max(...way);
    expect(most).toBeGreaterThan(way[0]! + 0.25);
    // Within a frame of the windup's end at the 2 cm flat top of its way.
    const near = way.map((z, i) => (z > most - 0.02 ? Math.abs((start + i + 1) * DT - WINDUP) : Infinity));
    expect(Math.min(...near)).toBeLessThanOrEqual(DT + 1e-6);
    expect(strikeTime(npcBlowClip(n), WINDUP, WINDUP, RECOVERY)).toBeCloseTo(npcImpactOf(npcBlowClip(n)), 6);
  });

  interface Foot {
    readonly t: number;
    /** How far over the ground the lower foot is (m, negative under it), and in the same pose without the blow. */
    readonly over: number;
    readonly bare: number;
  }
  /** The feet frame by frame of blow `n` of one who came at `came` m/s and goes on at `on`, crouched as far as `crouch`. */
  const feet = (fists: boolean, n: number, came: number, on: number, crouch: number): Foot[] => {
    const lowest = (r: CharacterRig): number => Math.min(at(r, r.kneeL, SHIN).y, at(r, r.kneeR, SHIN).y);
    const ground = lowest(buildHeroine(scene, materials, "plain"));
    const [r, twin] = [figure("feet", fists), figure("feet", fists)];
    const both = (speed: number): void => {
      for (const g of [r, twin]) frame(g, speed, undefined, crouch);
    };
    for (let i = 0; i < n; i++) blow(r, i);
    for (let i = 0; i < 90; i++) both(came);
    blow(r, n);
    const out: Foot[] = [];
    while (r.swing) {
      both(on);
      out.push({ t: r.swing?.elapsed ?? WINDUP + RECOVERY, over: lowest(r) - ground, bare: lowest(twin) - ground });
    }
    return out;
  };
  const FEET = [true, false].flatMap((fists) => [0, 1.5, 2.5, 4].flatMap((came) => [0, 1].map((crouch) => [fists ? "a brawler" : "a dry gunner", came, crouch, fists] as const)));

  it.each(FEET)("%s who came at %s m/s (crouched %s) and stops for the blow has a foot on the ground, neither under it nor off it", (_, came, crouch, fists) => {
    for (const n of [0, 2]) {
      for (const { t, over, bare } of feet(fists, n, came, 0, crouch)) {
        const when = `blow ${n}, ${t.toFixed(2)} s`;
        // The stance itself steps a little under the ground as he stops: the blow adds nothing to it.
        expect(over, when).toBeGreaterThan(Math.min(0, bare) - 0.005);
        // Nor is that taken out at a stroke: the figure would jump up in the blow's first frame.
        if (t < 0.02 && bare < 0) expect(over - bare, when).toBeLessThan(0.01);
        if (!fists && crouch === 0) expect(over, when).toBeGreaterThan(-0.015);
        expect(over, when).toBeLessThan(0.015);
      }
    }
  });

  it.each(FEET.filter(([, came, crouch]) => came > 0 && crouch === 0))("%s who goes on at %s m/s through the blow puts no foot under the ground", (_, came, _crouch, fists) => {
    for (const n of [0, 2]) expect(Math.min(...feet(fists, n, came, came, 0).map((f) => f.over))).toBeGreaterThan(-0.015);
  });

  it("a blow is all in 0.1 s after its start and gives way from the moment it lands", () => {
    const ease = (t: number): number => npcBlowEase(t, WINDUP, RECOVERY);
    expect([ease(0), ease(0.11), ease(WINDUP - 0.01), ease(WINDUP + RECOVERY)]).toEqual([0, 1, 1, expect.closeTo(0, 9)]);
    expect(ease(0.09)).toBeLessThan(1);
    expect(ease(WINDUP + 0.03)).toBeLessThan(1);
    // Half way through the recovery he is half way up from the lunge.
    expect(ease(WINDUP + RECOVERY / 2)).toBeCloseTo(0.5, 6);
  });
});

describe("a gunner's punch with an empty gun (ADR-0125 4b2b1)", () => {
  /** The right arm from the shoulder to the gun's grip: how far down, and how far out along the ground (m). */
  const gunArm = (r: CharacterRig): { readonly down: number; readonly out: number } => {
    const d = at(r, r.wristR).subtract(at(r, r.armR));
    return { down: -d.y, out: Math.hypot(d.x, d.z) };
  };

  it.each([0, 2])("aiming at her as in the game, it takes the gun down for blow %s and up again after it", (n) => {
    const r = figure(`aimed ${n}`, false);
    expect(gunArm(r).out).toBeGreaterThan(0.45);
    for (let i = 0; i <= n; i++) blow(r, i);
    while (r.swing) {
      frame(r);
      const { elapsed = WINDUP + RECOVERY } = r.swing ?? {};
      if (elapsed < 0.11 || elapsed > WINDUP) continue;
      // Held up it would point out to the side, the chest turned under it.
      expect(gunArm(r).down, `${elapsed.toFixed(2)} s`).toBeGreaterThan(0.3);
      expect(gunArm(r).out, `${elapsed.toFixed(2)} s`).toBeLessThan(0.42);
    }
    expect(r.aim).toBeGreaterThan(0.95);
    frame(r);
    expect(gunArm(r).out).toBeGreaterThan(0.45);
    expect(gunArm(r).down).toBeLessThan(0.15);
  });

  it("goes down and up with the blow, without a jump; her own blow and a kick leave the aim be", () => {
    const r = figure("eased", false);
    blow(r, 0);
    let last = r.aim;
    while (r.swing) {
      frame(r);
      expect(Math.abs(r.aim - last)).toBeLessThan(0.3);
      last = r.aim;
    }
    startSwing(r, 0, WINDUP, RECOVERY, { own: true });
    for (let i = 0; i < 12; i++) frame(r);
    expect(r.aim).toBe(1);
    startSwing(r, 0, WINDUP, 0.65, { move: "kick", own: false });
    for (let i = 0; i < 12; i++) frame(r);
    expect(r.aim).toBe(1);
  });

  it("the gun at low ready, the right hand keeps it as it was, the left one closes to a fist and lets go after", () => {
    const [r, twin] = [figure("dry", false), figure("dry", false)];
    const low = (g: CharacterRig): void => frame(g, 0, 0);
    for (let i = 0; i < 180; i++) for (const g of [r, twin]) low(g);
    const open = r.hands.fist[0] * r.hands.hold[0];
    blow(r, 0);
    while (r.swing!.elapsed < WINDUP) for (const g of [r, twin]) low(g);
    expect(r.hands.fist[0]).toBeGreaterThan(0.95);
    expect(r.hands.hold[0]).toBeGreaterThan(0.95);
    expect(r.armR.rotation.x).toBeCloseTo(twin.armR.rotation.x, 3);
    expect(r.elbowR.rotation.x).toBeCloseTo(twin.elbowR.rotation.x, 3);
    while (r.swing) low(r);
    low(r);
    expect(r.hands.fist[0] * r.hands.hold[0]).toBeCloseTo(open, 6);
  });

  it("cuts the reload short: what is left of it runs out in a quarter of a second, without the blow it goes on", () => {
    const left = (seconds: number, swings: boolean): number => {
      const r = figure("reload", false);
      startReload(r, 2);
      if (swings) blow(r, 0);
      for (let i = 0; i < Math.round(seconds / DT); i++) frame(r);
      return r.reload;
    };
    expect(left(0.2, true)).toBeGreaterThan(0);
    expect(left(0.2, true)).toBeLessThan(0.6);
    expect(left(0.27, true)).toBe(0);
    expect(left(0.27, false)).toBeCloseTo(1.73, 2);
  });
});

describe("an NPC's blow as a whole (ADR-0125 4b2b1)", () => {
  /** Plays blow `n` beside a twin that stands without one: `look` at each frame of it, `t` seconds in. */
  const beside = (fists: boolean, n: number, look: (r: CharacterRig, twin: CharacterRig, t: number) => void, aim?: number): void => {
    const [r, twin] = [figure(`beside ${n}`, fists), figure(`beside ${n}`, fists)];
    for (let i = 0; i <= n; i++) blow(r, i);
    while (r.swing) {
      for (const g of [r, twin]) frame(g, 0, aim);
      look(r, twin, r.swing?.elapsed ?? WINDUP + RECOVERY);
    }
  };

  it.each([0, 2])("blow %s: the gun is all the way down till it lands and comes up again as the blow gives way", (n) => {
    beside(false, n, (r, _, t) => {
      if (t > 0.11 && t < WINDUP) expect(r.aim, `${t.toFixed(2)} s`).toBeLessThan(0.005);
      // Half way through the recovery it is half way up, a frame either way; at the end back on her.
      if (Math.abs(t - WINDUP - RECOVERY / 2) < DT / 2) {
        expect(r.aim).toBeGreaterThan(0.38);
        expect(r.aim).toBeLessThan(0.62);
      }
      expect(r.aim, `${t.toFixed(2)} s`).toBeCloseTo(1 - npcBlowEase(t, WINDUP, RECOVERY), 6);
    });
  });

  it.each([true, false])("fists %s: both of a brawler's arms go as in the clip, a gunner's right one does not", (fists) => {
    for (const n of [0, 2]) {
      const clip = npcBlowClip(n);
      beside(fists, n, (r, _, t) => {
        if (t < 0.11 || t > WINDUP) return;
        const { arms } = fightFrame(clip, strikeTime(clip, t, WINDUP, RECOVERY), false);
        /** How far the upper arm is off the clip's in the chest's frame (rad). */
        const off = (arm: CharacterRig["armL"], elbow: CharacterRig["armL"], at: number): number => {
          const way = elbow.position.applyRotationQuaternion(rotationOf(arm)).normalize();
          return Math.acos(Math.min(1, Vector3.Dot(way, new Vector3(arms[at]!, arms[at + 1]!, arms[at + 2]!).normalize())));
        };
        expect(off(r.armL, r.elbowL, 0), `left, ${t.toFixed(2)} s`).toBeLessThan(0.03);
        if (fists) expect(off(r.armR, r.elbowR, 9), `right, ${t.toFixed(2)} s`).toBeLessThan(0.03);
        else expect(off(r.armR, r.elbowR, 9), `right, ${t.toFixed(2)} s`).toBeGreaterThan(0.2);
      });
    }
  });

  it.each([true, false])("fists %s: the hips sway aside with the clip's, and are back where they were after it", (fists) => {
    for (const n of [0, 2]) {
      const clip = npcBlowClip(n);
      const hips = (r: CharacterRig): number => (at(r, r.legL).x + at(r, r.legR).x) / 2;
      let most = 0;
      let after = 1;
      beside(fists, n, (r, twin, t) => {
        after = Math.abs(hips(r) - hips(twin));
        if (t < 0.11 || t > WINDUP) return;
        const sway = fightFrame(clip, strikeTime(clip, t, WINDUP, RECOVERY), false).hips.x * RIG_LEG;
        most = Math.max(most, Math.abs(r.body.position.x - twin.body.position.x));
        expect(hips(r) - hips(twin), `blow ${n}, ${t.toFixed(2)} s`).toBeCloseTo(sway, 2);
      });
      // The torso turns about them: its own origin, over the feet, goes further aside.
      expect(most).toBeGreaterThan(0.05);
      expect(after).toBeLessThan(0.01);
    }
  });

  it.each([true, false])("fists %s: off the ground there is nothing of it", (fists) => {
    const [r, twin] = [figure("jumps", fists), figure("jumps", fists)];
    const fly = (g: CharacterRig): void => {
      animateRig(g, 0, DT, 0, { aim: fists ? 0 : 1 }, { air: 2 });
      poseLegsFromClips(g, { x: 0, z: 0 }, 0, DT, 0);
      poseBodyFromClips(g, 0, DT, 0);
    };
    for (let i = 0; i < 60; i++) for (const g of [r, twin]) fly(g);
    blow(r, 0);
    while (r.swing!.elapsed < WINDUP) {
      for (const g of [r, twin]) fly(g);
      for (const part of ["body", "head", "legL", "legR", "kneeL", "kneeR"] as const) expect(Quaternion.Dot(rotationOf(r[part]), rotationOf(twin[part])) ** 2, part).toBeGreaterThan(0.9999);
    }
  });
});

describe("“Taunt” for the thug's challenge (ADR-0125 4b2b2)", () => {
  it("opens the arms from the guard and brings them back up", () => {
    const clip = BODY_CLIPS.taunt;
    expect(clip.cycle).toBeCloseTo(2.1, 2);
    // The upper arms' height (the chest's frame): up in the guard at both ends, down and open between.
    const high = (f: number): number => clip.arms[f * 18 + 4]! + clip.arms[f * 18 + 13]!;
    const middle = Math.round(clip.frames / 2);
    expect(high(0)).toBeGreaterThan(high(middle) + 0.5);
    expect(high(clip.frames - 1)).toBeGreaterThan(high(middle) + 0.5);
  });
});
