import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { FreeCamera, Matrix, Scene, TransformNode, Vector3 } from "../src/babylon";
import { FINGER_DRAW_DISTANCE, HANDS_REACH, handsInSight, handsViewOf } from "../src/renderer/character-lod";
import type { CharacterRig } from "../src/renderer/character-rig";
import { FIST_DEGREES } from "../src/renderer/clips/finger-table";
import { FingerCurl } from "../src/renderer/finger-curl";
import { AT_EASE, FingersShown, LIMP, RUNNING, closeHand, easeHands, fingerTarget, layFingers, slackHands } from "../src/renderer/finger-pose";

/* The rules of a figure's fingers, apart from the models (G-2017): 0 straight .. 1 a fist, thumb to little finger, left then right. */

const hands = (): CharacterRig => {
  const rig = { hands: { fingers: new Array<number>(10).fill(0), fist: [0, 0], hold: [0, 0] } } as unknown as CharacterRig;
  easeHands(rig);
  return rig;
};
const shown = (rig: CharacterRig): number[] => rig.hands.fingers.map((_, i) => fingerTarget(rig, i));
const near = (a: readonly number[], b: readonly number[]): void => b.forEach((v, i) => expect(a[i]).toBeCloseTo(v, 9));

describe("the hands at rest", () => {
  it("bend the index least and the little finger most, one hand not quite as the other", () => {
    for (const [name, pose] of [["at ease", AT_EASE], ["running", RUNNING], ["limp", LIMP]] as const) {
      for (const from of [0, 5]) for (let i = from + 2; i < from + 5; i++) expect(pose[i], `${name}, finger ${i}`).toBeGreaterThan(pose[i - 1]!);
      for (let i = 0; i < 5; i++) {
        const off = Math.abs(pose[i]! - pose[i + 5]!);
        expect(off, `${name}, finger ${i}`).toBeGreaterThan(0.01);
        expect(off, `${name}, finger ${i}`).toBeLessThan(0.08);
      }
    }
  });

  it("are neither straight nor a fist, half open when limp, and close loosely in a run", () => {
    // The four fingers in degrees: 40 to 100 at ease and limp, more than half a fist in a run.
    AT_EASE.concat(LIMP).forEach((v, i) => {
      if (i % 5 === 0) return;
      expect(v * FIST_DEGREES[i % 5]!).toBeGreaterThan(39);
      expect(v * FIST_DEGREES[i % 5]!).toBeLessThan(105);
    });
    RUNNING.forEach((v, i) => {
      expect(v).toBeGreaterThan(AT_EASE[i]!);
      expect(v).toBeLessThan(0.95);
      if (i % 5 > 0) expect(v).toBeGreaterThan(0.6);
    });
    const rig = hands();
    easeHands(rig, 0.5);
    near(rig.hands.fingers, AT_EASE.map((v, i) => (v + RUNNING[i]!) / 2));
  });
});

describe("a clip's fingers and a grip", () => {
  const CLIP = [0.1, 0.9, 0.8, 0.7, 0.6, 0.2, 0.3, 0.4, 0.5, 0.6];

  it("goes with the arms' share of the clip, each hand its own, and to rest under a clip without fingers", () => {
    const rig = hands();
    layFingers(rig, CLIP, 1, 0.5);
    near(rig.hands.fingers, CLIP.map((v, i) => (i < 5 ? v : (v + AT_EASE[i]!) / 2)));
    layFingers(rig, undefined, 1, 0);
    near(rig.hands.fingers.slice(0, 5), AT_EASE.slice(0, 5));
  });

  it("holds before the clip: the hand on something keeps to it, the other one goes with the clip", () => {
    const rig = hands();
    closeHand(rig, 1, 0.6, 1);
    layFingers(rig, CLIP, 1, 1);
    near(shown(rig), [...CLIP.slice(0, 5), 0.6, 0.6, 0.6, 0.6, 0.6]);
    // Half let go: halfway to the clip.
    slackHands(rig, 0);
    rig.hands.hold[1] = 0.5;
    near(shown(rig).slice(5), CLIP.slice(5).map((v) => (v + 0.6) / 2));
  });

  it("goes over from one hold to another without a jump, and a hold of no weight changes nothing", () => {
    const rig = hands();
    closeHand(rig, 0, 1, 1);
    closeHand(rig, 0, 0.6, 0.25);
    expect(rig.hands.fist[0]).toBeCloseTo(0.9, 9);
    expect(rig.hands.hold[0]).toBe(1);
    closeHand(rig, 1, 0.8, 0);
    expect([rig.hands.fist[1], rig.hands.hold[1]]).toEqual([0, 0]);
    closeHand(rig, 1, 0.8, 0.5);
    expect([rig.hands.fist[1], rig.hands.hold[1]]).toEqual([0.8, 0.5]);
  });

  it("lets go of everything out cold", () => {
    const rig = hands();
    closeHand(rig, 0, 1, 1);
    layFingers(rig, CLIP, 1, 1);
    slackHands(rig, 1);
    near(shown(rig), LIMP);
  });
});

describe("the fingers shown", () => {
  it("never bend by more than 25 degrees a frame at 60 a second, and still close in a sixth of a second", () => {
    const rig = hands();
    layFingers(rig, new Array<number>(10).fill(0), 1, 1);
    const show = new FingersShown();
    show.follow(rig, 1 / 60);
    // Just dressed: there at once.
    near(show.values, new Array<number>(10).fill(0));
    for (const to of [1, 0]) {
      closeHand(rig, 0, to, 1);
      closeHand(rig, 1, to, 1);
      let frames = 0;
      for (; frames < 60 && show.values.some((v) => v !== to); frames++) {
        const was = [...show.values];
        show.follow(rig, 1 / 60);
        show.values.forEach((v, i) => expect(Math.abs(v - was[i]!) * FIST_DEGREES[i % 5]!).toBeLessThanOrEqual(23));
      }
      expect(frames).toBeLessThanOrEqual(11);
    }
    closeHand(rig, 0, 1, 1);
    show.follow(rig, Infinity);
    near(show.values.slice(0, 5), [1, 1, 1, 1, 1]);
  });
});

/** A left hand of nodes in its bind pose, palm down: the fingers along +X, the thumb ahead. */
const bones = () => {
  const scene = new Scene(new NullEngine());
  const node = (name: string, parent: TransformNode | null, x: number, z: number): TransformNode => {
    const n = new TransformNode(name, scene);
    n.parent = parent;
    n.position.set(x, 0, z);
    return n;
  };
  const hand = node("lhand", null, 0, 0);
  const joints = ["thumb", "index", "middle", "ring", "little"].map((f, i) => {
    const chain = [node(`l${f}1`, hand, i === 0 ? 0.3 : 1, i === 0 ? 0.4 : (2 - i) * 0.2)];
    for (let j = 2; j <= 4; j++) chain.push(node(j < 4 ? `l${f}${j}` : `l${f}end`, chain[j - 2]!, 0.3, 0));
    return chain.slice(0, 3);
  });
  const curl = FingerCurl.create(hand, "l", () => Matrix.Identity(), new Vector3(0, -1, 0), (n) => n)!;
  const turns = (): number[][] => joints.map((f) => f.flatMap((j) => (j.rotationQuaternion ? [j.rotationQuaternion.x, j.rotationQuaternion.y, j.rotationQuaternion.z, j.rotationQuaternion.w] : [])));
  return { curl, turns, joints };
};

describe("bending the fingers of a model", () => {
  it("bends each finger as the hand's old closing did, and each apart", () => {
    const [a, b] = [bones(), bones()];
    a.curl.apply(0.6, 0.3, 0.9);
    b.curl.bend([0.9, 0.3, 0.6, 0.6, 0.6]);
    a.turns().forEach((q, f) => q.forEach((v, i) => expect(b.turns()[f]![i]).toBeCloseTo(v, 9)));
    b.curl.bend([9, 9, 9, 9, 9, 0.9, 0.3, 0.6, 0.6, 0.6], 5);
    a.turns().forEach((q, f) => q.forEach((v, i) => expect(b.turns()[f]![i]).toBeCloseTo(v, 9)));
  });

  it("does no work for a finger that keeps still, by steps of a hundredth of a fist (2 degrees)", () => {
    const { curl, turns, joints } = bones();
    const at = [0.4, 0.3, 0.4, 0.4, 0.4];
    curl.bend(at);
    // A mark on a joint stays while the finger is left alone.
    for (const f of joints) f[1]!.rotationQuaternion!.w = 7;
    const marked = (): boolean[] => turns().map((q) => q[7] === 7);
    curl.bend(at.map((v) => v + 0.004));
    expect(marked()).toEqual([true, true, true, true, true]);
    curl.bend(at.map((v, i) => (i === 1 ? v + 0.012 : v)));
    expect(marked()).toEqual([true, false, true, true, true]);
    // The step is fine enough not to be seen: the bend it gives is under 1.2 degrees off.
    const fine = bones();
    for (const v of [0.3049, 0.3051]) {
      curl.bend([v, v, v, v, v]);
      fine.curl.apply(v);
      const [q, p] = [turns()[4]!, fine.turns()[4]!];
      const off = [0, 4, 8].reduce((sum, j) => sum + 2 * Math.acos(Math.min(1, Math.abs([0, 1, 2, 3].reduce((dot, i) => dot + q[j + i]! * p[j + i]!, 0)))) * (180 / Math.PI), 0);
      expect(off).toBeLessThan(1.2);
    }
  });

  it("starts anew after a first-person pose set the same hand", () => {
    const { curl, turns } = bones();
    curl.bend([0.5, 0.5, 0.5, 0.5, 0.5]);
    const was = turns();
    curl.apply(1);
    expect(turns()).not.toEqual(was);
    curl.bend([0.5, 0.5, 0.5, 0.5, 0.5]);
    expect(turns()).toEqual(was);
    curl.apply(1);
    curl.bend([0.5, 0.5, 0.5, 0.5, 0.5]);
    expect(turns()).toEqual(was);
  });
});

describe("whose hands are worth moving", () => {
  const scene = new Scene(new NullEngine());
  const camera = new FreeCamera("eye", new Vector3(0, 1.6, 0), scene);
  camera.setTarget(new Vector3(0, 1.6, 10));
  camera.fov = 0.8;
  const view = handsViewOf(camera, 16 / 9)!;
  const seen = (x: number, y: number, z: number): boolean => handsInSight({ x, y, z }, view);

  it("those within 30 m, not a crowd further off", () => {
    expect(FINGER_DRAW_DISTANCE).toBe(30);
    expect(seen(0, 1.6, 29.5)).toBe(true);
    expect(seen(0, 1.6, 30.5)).toBe(false);
  });

  it("those in the picture, with an arm's reach past its edges to spare", () => {
    expect(HANDS_REACH).toBe(2.5);
    const edge = 10 * Math.tan(0.4) * (16 / 9);
    expect(seen(edge + 1, 1.6, 10)).toBe(true);
    expect(seen(-edge - 1, 1.6, 10)).toBe(true);
    expect(seen(edge + 5, 1.6, 10)).toBe(false);
    expect(seen(-edge - 5, 1.6, 10)).toBe(false);
    expect(seen(0, 1.6 + 10 * Math.tan(0.4) + 1, 10)).toBe(true);
    expect(seen(0, 1.6 + 10 * Math.tan(0.4) + 5, 10)).toBe(false);
    // By the camera, and behind it.
    expect(seen(0, 0, -1)).toBe(true);
    expect(seen(0, 0, -4)).toBe(false);
  });

  it("everyone's without a camera", () => {
    expect(handsViewOf(null, 1)).toBeNull();
    expect(handsInSight({ x: 500, y: 0, z: 0 }, null)).toBe(true);
  });
});
