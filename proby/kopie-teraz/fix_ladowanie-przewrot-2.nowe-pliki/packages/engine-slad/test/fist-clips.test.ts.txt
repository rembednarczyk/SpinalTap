import { HEAVY_STAGGER } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Quaternion, Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine, startStagger, startSwing } from "../src/renderer/characters";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { GUARD_AT, impactOf, strikeClipOf, strikeTime } from "../src/renderer/clips/fist-clips";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { rotationOf } from "../src/renderer/clips/pose-lay";
import { PIVOT_LEFT, PIVOT_RIGHT, pivotFrame } from "../src/renderer/clips/pivot-clips";
import { swingEnd } from "../src/renderer/melee-timing";

/*
 * Bare fists from Mixamo clips (ADR-0125 stage 1): the fight stance with the fists up, the jab and
 * the cross landing with the simulation's blow, the guard raising both fists, and a blow taken
 * unguarded jolting the head back as in “Taking Punch”.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;

const frame = (r: CharacterRig, speed = 0, guard = 0, crouch = 0): void => {
  animateRig(r, speed, DT, crouch, { guard });
  poseLegsFromClips(r, { x: 0, z: 0 }, speed, DT, crouch);
  poseBodyFromClips(r, speed, DT, crouch);
};

/** A heroine with the melee slot active; `fists` false is a baton's holder (the procedural melee pose). */
const fighter = (name: string, fists: boolean): CharacterRig => {
  const r = buildHeroine(scene, materials, name);
  r.melee = true;
  r.fists = fists;
  for (let i = 0; i < 40; i++) frame(r);
  return r;
};

/** Where a node is in the figure's frame (the figure at the origin facing +Z). */
const at = (r: CharacterRig, n: CharacterRig["wristR"]): Vector3 => {
  r.root.computeWorldMatrix(true);
  return n.computeWorldMatrix(true).getTranslation().clone();
};
const fistsAhead = (r: CharacterRig): number => Math.max(at(r, r.wristL).z, at(r, r.wristR).z);
const fistsHigh = (r: CharacterRig): number => Math.min(at(r, r.wristL).y, at(r, r.wristR).y);
/** The torso's tilt in the figure's frame (rad): `lean` forward, `side` to the right. */
const torsoTilt = (r: CharacterRig): { readonly lean: number; readonly side: number } => {
  r.root.computeWorldMatrix(true);
  const up = Vector3.TransformNormal(Vector3.Up(), r.body.computeWorldMatrix(true)).normalize();
  return { lean: Math.atan2(up.z, up.y), side: Math.atan2(up.x, up.y) };
};
/** A thigh's turn in the root's frame. */
const thighTurn = (r: CharacterRig, thigh: CharacterRig["legL"]): Quaternion => rotationOf(r.body).multiply(rotationOf(thigh));
const angleBetween = (a: Quaternion, b: Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(a, b))));

describe("bare fists from the clips (ADR-0125)", () => {
  it("stands in the fight stance: the fists come up in front of the chest", () => {
    const fists = fighter("stance", true);
    const plain = fighter("stance-plain", false);
    // From the hips up: in the stance the knees are bent and the feet on the ground, so all of her is lower (G-2051).
    const overHips = (r: CharacterRig): number => fistsHigh(r) - at(r, r.legL).y;
    expect(overHips(fists)).toBeGreaterThan(overHips(plain) + 0.1);
    expect(fistsHigh(fists)).toBeGreaterThan(at(fists, fists.body).y);
  });

  it("times each blow to land at the end of the windup: the clip's fist furthest ahead", () => {
    for (const strike of [0, 2]) {
      const clip = strikeClipOf(strike);
      expect(strikeTime(clip, 0.2, 0.2, 0.3)).toBeCloseTo(impactOf(clip));
      expect(strikeTime(clip, 0, 0.2, 0.3)).toBeLessThan(impactOf(clip));
      expect(strikeTime(clip, swingEnd(0.2, 0.3), 0.2, 0.3)).toBeGreaterThan(impactOf(clip));
    }
    expect(strikeClipOf(0)).toBe(BODY_CLIPS.punch);
    expect(strikeClipOf(2)).toBe(BODY_CLIPS.punchCross);
  });

  it("a jab draws a fist back and throws it out at the blow; the cross throws the rear fist far past the stance", () => {
    const jab = fighter("jab", true);
    startSwing(jab, 0, 0.12, 0.22);
    let back = Infinity;
    let out = -Infinity;
    for (let t = 0; t < 0.4; t += DT) {
      frame(jab);
      back = Math.min(back, fistsAhead(jab));
      out = Math.max(out, fistsAhead(jab));
    }
    expect(out).toBeGreaterThan(back + 0.15);
    const cross = fighter("cross", true);
    const rear = at(cross, cross.wristR).z;
    startSwing(cross, 2, 0.3, 0.45);
    let most = rear;
    for (let t = 0; t < 0.45; t += DT) {
      frame(cross);
      most = Math.max(most, at(cross, cross.wristR).z);
    }
    expect(most).toBeGreaterThan(rear + 0.3);
  });

  it("goes over into a blow in 0.08 s, one that shows every bone of its clips in 0.12 (G-2252)", () => {
    /** How far the left fist is off the stance on a jab's first picture (m). */
    const gone = (name: string, full: boolean): number => {
      const r = fighter(name, true);
      r.full = full;
      frame(r);
      const was = at(r, r.wristL);
      startSwing(r, 0, 0.16, 0.3, { own: true });
      frame(r);
      return Vector3.Distance(at(r, r.wristL), was);
    };
    // Eased twice as fast, 0.056; in 0.12 s, 0.063. With every bone eased in 0.08 s, 0.106.
    expect(gone("into", false)).toBeCloseTo(0.093, 2);
    expect(gone("into-full", true)).toBeCloseTo(0.179, 2);
  });

  it("the guard lifts both fists to the face, higher than the stance", () => {
    const r = fighter("guard", true);
    const stance = fistsHigh(r);
    for (let i = 0; i < 20; i++) frame(r, 0, 1);
    expect(r.guard).toBeGreaterThan(0.9);
    expect(fistsHigh(r)).toBeGreaterThan(stance + 0.05);
    expect(GUARD_AT).toBeGreaterThan(0);
  });

  it("walking, the legs stay the walk's: the stance holds only the upper body", () => {
    const fists = fighter("walk", true);
    const plain = buildHeroine(scene, materials, "walk-plain");
    plain.melee = true;
    for (let i = 0; i < 40; i++) {
      frame(fists, 2);
      animateRig(plain, 2, DT);
      poseLegsFromClips(plain, { x: 0, z: 0 }, 2, DT, 0);
      poseBodyFromClips(plain, 2, DT, 0);
    }
    // The walk's legs, give or take the lean the stance leaves on the next frame's leg clips: the thighs
    // in the root's frame (the stance turns the body they hang from, G-1593), the knees on the thighs.
    const off = (a: CharacterRig["legL"], b: CharacterRig["legL"]) => Math.max(...a.rotation.asArray().map((v, i) => Math.abs(v - b.rotation.asArray()[i]!)));
    expect(angleBetween(thighTurn(fists, fists.legL), thighTurn(plain, plain.legL))).toBeLessThan(0.05);
    expect(off(fists.kneeR, plain.kneeR)).toBeLessThan(0.05);
  });

  it("running with the fists up, the guard too, the torso leans as the run's and the legs run straight (G-1593)", () => {
    const plain = buildHeroine(scene, materials, "run-plain");
    for (let i = 0; i < 40; i++) frame(plain);
    const fists = fighter("run", true);
    const guard = fighter("run-guard", true);
    const worst = { lean: 0, side: 0, legs: 0 };
    for (let i = 0; i < 60; i++) {
      frame(plain, 7);
      frame(fists, 7);
      frame(guard, 7, 1);
      if (i < 20) continue;
      for (const r of [fists, guard]) {
        const [a, b] = [torsoTilt(r), torsoTilt(plain)];
        worst.lean = Math.max(worst.lean, Math.abs(a.lean - b.lean));
        worst.side = Math.max(worst.side, Math.abs(a.side - b.side));
        worst.legs = Math.max(worst.legs, angleBetween(thighTurn(r, r.legL), thighTurn(plain, plain.legL)), angleBetween(thighTurn(r, r.legR), thighTurn(plain, plain.legR)));
      }
    }
    // Before: the stance's tilt over the run's lean, about 22–36° to the side and 18–24° forward (the run's 14°).
    expect(worst.side).toBeLessThan(0.03);
    expect(worst.lean).toBeLessThan(0.03);
    expect(worst.legs).toBeLessThan(0.05);
    // The fists stay up before the face, over the plain run's swinging hands.
    expect(fistsHigh(guard)).toBeGreaterThan(fistsHigh(plain) + 0.1);
  });

  it("off the fight clips (in the air) a swing of the fists does not twist the torso as a baton's does", () => {
    /** Most the body's yaw parts between a figure swinging in the air and its twin not swinging. */
    const twist = (fists: boolean): number => {
      const [a, b] = [fighter(`air-a-${fists}`, fists), fighter(`air-b-${fists}`, fists)];
      const air = (r: CharacterRig) => {
        animateRig(r, 0, DT, 0, {}, { air: 2 });
        poseBodyFromClips(r, 0, DT, 0);
      };
      for (let i = 0; i < 20; i++) [a, b].forEach(air);
      startSwing(a, 2, 0.3, 0.45);
      let most = 0;
      for (let i = 0; i < 20; i++) {
        [a, b].forEach(air);
        most = Math.max(most, Math.abs(a.body.rotation.y - b.body.rotation.y));
      }
      return most;
    };
    expect(twist(false)).toBeGreaterThan(0.1);
    expect(twist(true)).toBeLessThan(0.02);
  });

  it("a blow taken unguarded jolts the head back as in “Taking Punch”, longer than a shot's flinch", () => {
    const head = (r: CharacterRig): number => at(r, r.head).z;
    const hit = (name: string, punched: boolean): number[] => {
      const r = buildHeroine(scene, materials, name);
      for (let i = 0; i < 30; i++) frame(r, 2);
      const z0 = head(r);
      if (punched) startStagger(r, 0.3);
      r.flinch = 1;
      const back: number[] = [];
      for (let i = 0; i < 45; i++) {
        frame(r, 2);
        back.push(z0 - head(r));
      }
      return back;
    };
    const punched = hit("punched", true);
    const shot = hit("shot", false);
    expect(Math.max(...punched)).toBeGreaterThan(Math.max(...shot) + 0.05);
    // Still back after the shot's reaction has long ended (0.43 s).
    expect(punched[24]!).toBeGreaterThan(0.05);
  });

  it("the combo's finisher snaps the head up as in “Receive Uppercut To The Face” (ADR-0125 etap 3b)", () => {
    /** How far the head turns at most from where it was (radians, world) over 1.5 s after a blow staggering `stagger` s, and when. */
    const tipBack = (name: string, stagger: number, shotAfter = 0): [number, number] => {
      const r = buildHeroine(scene, materials, name);
      for (let i = 0; i < 30; i++) frame(r);
      const turn = (): Quaternion => {
        r.root.computeWorldMatrix(true);
        const q = new Quaternion();
        r.head.computeWorldMatrix(true).decompose(undefined, q);
        return q;
      };
      const q0 = turn();
      startStagger(r, stagger);
      for (let i = 0; i < shotAfter; i++) frame(r);
      r.flinch = 1;
      let most: [number, number] = [0, 0];
      for (let i = 0; i < 45; i++) {
        frame(r);
        const a = 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(q0, turn()))));
        if (a > most[0]) most = [a, i * DT];
      }
      return most;
    };
    const heavy = tipBack("uppercut", HEAVY_STAGGER + 0.1);
    const light = tipBack("jab", HEAVY_STAGGER - 0.3);
    // The uppercut snaps the head further (2.03 against 1.17 rad) and sooner (0.17 s against 0.3 s).
    expect(heavy[0]).toBeGreaterThan(light[0] + 0.6);
    expect(heavy[1]).toBeLessThan(0.2);
    // Shot in a parry's stun (0.9 s, as long as a finisher's), it is jolted as in “Taking Punch” (G-1366).
    const shot = tipBack("shot in the stun", 0.9, 5);
    expect(shot[0]).toBeLessThan(heavy[0] - 0.4);
    expect(shot[1]).toBeGreaterThan(0.2);
  });
});

describe("crouched still with the fists up (G-1334)", () => {
  /** The simulation's crouch eases over 0.22 s (`CROUCH_TIME`); the hips' most per frame as in crouch-clips. */
  const STEP = DT / 0.22;
  const MOST_PER_FRAME = 0.11;
  /** The ankle at the end of the shin (the rig's 0.42 m), in the world. */
  const ankle = (r: CharacterRig, knee: CharacterRig["kneeL"]): number => {
    r.root.computeWorldMatrix(true);
    return Vector3.TransformCoordinates(new Vector3(0, -0.42, 0), knee.computeWorldMatrix(true)).y;
  };
  /**
   * Plays spans of crouch held down or not (seconds), the crouch easing after it, with `punching` a
   * blow every 20 frames; the hips' height per frame and the lower ankle's lowest.
   */
  const play = (r: CharacterRig, held: readonly (readonly [boolean, number])[], punching = false): { ys: number[]; feet: number } => {
    let c = 0;
    let n = 0;
    let feet = Infinity;
    const ys: number[] = [];
    for (const [down, seconds] of held) {
      for (let i = 0; i < Math.round(seconds / DT); i++, n++) {
        c = down ? Math.min(1, c + STEP) : Math.max(0, c - STEP);
        if (punching && n % 20 === 0) startSwing(r, (n / 20) % 3, 0.15, 0.3);
        frame(r, 0, 0, c);
        ys.push(at(r, r.legL).y);
        feet = Math.min(feet, ankle(r, r.kneeL), ankle(r, r.kneeR));
      }
    }
    return { ys, feet };
  };
  const kneeler = (name: string, fists: boolean): CharacterRig => {
    const r = fists ? fighter(name, true) : buildHeroine(scene, materials, name);
    play(r, [[true, 2]]);
    return r;
  };
  /** The fists relative to the head: as high and as far ahead. */
  const guard = (r: CharacterRig): [number, number] => [fistsHigh(r) - at(r, r.head).y, fistsAhead(r) - at(r, r.head).z];

  it("kneels on the ground as without the fists, which stay up in the stance", () => {
    const r = kneeler("crouch-fists", true);
    const plain = kneeler("crouch-plain", false);
    const backKnee = (k: CharacterRig) => Math.min(at(k, k.kneeL).y, at(k, k.kneeR).y);
    // As low as the kneel without the fists: the simulation's crouched eye (G-1095) is measured on it.
    expect(Math.abs(at(r, r.legL).y - at(plain, plain.legL).y), "hips").toBeLessThan(0.01);
    expect(Math.min(ankle(r, r.kneeL), ankle(r, r.kneeR)), "ankles").toBeGreaterThan(-0.01);
    // Each foot where the plain kneel has it: the one in front flat, the one behind on its toes.
    for (const [a, b] of [[r.kneeL, plain.kneeL], [r.kneeR, plain.kneeR]] as const) expect(Math.abs(ankle(r, a) - ankle(plain, b)), "feet").toBeLessThan(0.03);
    expect(Math.abs(backKnee(r) - backKnee(plain)), "back knee").toBeLessThan(0.05);
    expect(backKnee(r), "back knee").toBeLessThan(0.15);
    // The fists where the stance has them under the head (give or take the crouch's lean), well over a plain kneel's hands.
    const [high, ahead] = guard(r);
    const [standHigh, standAhead] = guard(fighter("crouch-fists-stand", true));
    expect(Math.abs(high - standHigh), "fists' height under the head").toBeLessThan(0.1);
    expect(Math.abs(ahead - standAhead), "fists ahead of the head").toBeLessThan(0.1);
    expect(high, "fists over a plain kneel's hands").toBeGreaterThan(guard(plain)[0] + 0.15);
  });

  it.each([
    ["down and up", [[false, 0.5], [true, 2], [false, 2]]],
    ["a tap", [[false, 0.5], [true, 0.15], [false, 2]]],
    ["down again half way up", [[false, 0.5], [true, 2], [false, 0.4], [true, 2], [false, 2]]],
  ] as const)("%s: the hips move no more in a frame than the procedural crouch did, the feet stay on the ground", (what, held) => {
    const { ys, feet } = play(fighter(`crouch-fists-${what}`, true), held);
    expect(Math.max(...ys.slice(1).map((y, i) => Math.abs(y - ys[i]!))), what).toBeLessThan(MOST_PER_FRAME);
    // The stance's straight legs under hips still down (the rise outlasts the simulation's crouch) would push the feet in.
    expect(feet, what).toBeGreaterThan(-0.03);
    // Punching on the way, a blow's turn of the body moves the hips' joints a few centimetres more.
    expect(play(fighter(`crouch-fists-${what}-punching`, true), held, true).feet, `${what}, punching`).toBeGreaterThan(-0.05);
  });
});

describe("turning on the spot with the fists up (ADR-0125 etap 3, “Pivot”)", () => {
  /** Where a node is in the figure's own frame (it turns). */
  const inRoot = (r: CharacterRig, n: CharacterRig["kneeR"]): Vector3 =>
    Vector3.TransformCoordinates(n.computeWorldMatrix(true).getTranslation(), r.root.computeWorldMatrix(true).clone().invert());
  /** How far the rear knee moves from the stance's over `seconds` turning at `rate` (rad/s). */
  const kneeSwing = (name: string, rate: number, seconds = 0.5): number => {
    const r = fighter(name, true);
    const stance = inRoot(r, r.kneeR);
    let most = 0;
    for (let t = 0; t < seconds; t += DT) {
      r.root.rotation.y += rate * DT;
      frame(r);
      most = Math.max(most, Vector3.Distance(inRoot(r, r.kneeR), stance));
    }
    return most;
  };

  it("pivots as in the clip, the rear leg stepping round, both ways; standing still the stance's feet stay put", () => {
    expect(kneeSwing("pivot-still", 0)).toBeLessThan(0.05);
    expect(kneeSwing("pivot-right", 3)).toBeGreaterThan(0.12);
    expect(kneeSwing("pivot-left", -3)).toBeGreaterThan(0.12);
  });

  it("takes the clip's pivot of the turn's way, only standing in the stance and turning faster than a slow look round", () => {
    const r = buildHeroine(scene, materials, "pivot-way");
    const turned = (rate: number, standing = 1) => {
      let f = null as ReturnType<typeof pivotFrame>;
      for (let i = 0; i < 6; i++) {
        r.root.rotation.y += rate * DT;
        f = pivotFrame(r, DT, standing);
      }
      return f;
    };
    const right = turned(3)!;
    expect(right.t).toBeGreaterThan(PIVOT_RIGHT[0]);
    expect(right.t).toBeLessThan(PIVOT_RIGHT[1]);
    const left = turned(-3)!;
    expect(left.t).toBeGreaterThanOrEqual(PIVOT_LEFT[0]);
    expect(left.t).toBeLessThan(PIVOT_LEFT[1]);
    for (let i = 0; i < 30; i++) turned(0.3);
    expect(turned(0.3)).toBeNull();
    for (let i = 0; i < 30; i++) turned(3, 0);
    expect(turned(3, 0)).toBeNull();
  });
});
