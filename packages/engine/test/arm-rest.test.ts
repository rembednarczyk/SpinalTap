import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Vector3 } from "../src/babylon";
import { startStagger } from "../src/renderer/characters";
import { type Doing, armScene, worldOf } from "./arm-scene";

/*
 * Hands that rest on the thighs, seated and hurt, and the way there and back (G-2097): over the whole of a clip, as
 * its worst is a few frames long, and no wrist jumps in it.
 */

const [HAND, FORE] = [0.005, 0.0055];
const HURT: Doing = { with: { hurt: 1 } };

const scene = armScene();
beforeAll(scene.warm, 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

const degrees = (r: number): number => (r * 180) / Math.PI;
/** How each hand lies on its thigh: how far down it (0 at the hip, 1 at the knee) and out from its middle (m), how far its fingers point in and down into it (degrees), and how far out the elbow is from the shoulder (m). */
const lie = (d: Awaited<ReturnType<typeof scene.dressed>>) => {
  const into = d.rig.root.computeWorldMatrix(true).clone().invert();
  return d.bones.map(({ shoulder, elbow, wrist, knuckle }, side) => {
    const sign = side === 0 ? -1 : 1;
    const [hip, knee] = d.legs[side]!;
    const [h, k, s, e, w, f] = [hip!, knee!, shoulder, elbow, wrist, knuckle].map((n) => Vector3.TransformCoordinates(worldOf(n), into)) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
    const thigh = k.subtract(h);
    const along = Vector3.Dot(w.subtract(h), thigh) / thigh.lengthSquared();
    const off = w.subtract(h).subtract(thigh.scale(along));
    const fingers = f.subtract(w).normalize();
    return { along, aside: off.x * sign, inward: degrees(Math.asin(-fingers.x * sign)), down: degrees(Math.asin(-Vector3.Dot(fingers, off.normalize()))), elbow: (e.x - s.x) * sign };
  });
};

describe("hurt, standing, the whole of its clip", () => {
  /** The frames of the clip each id gets: two bend to the knees, one stands calm. */
  const CLIPS = { 1: 181, 7: 153, 2: 280 } as const;
  /** The most a wrist goes in a frame (m): on main 58, 110 and 13 mm. */
  const JUMP = { 1: 0.045, 7: 0.075, 2: 0.03 } as const;
  /** Deeper than that without an ugly pose, for a frame or a few, hand and forearm: at the deepest bend the hoodie's sleeve in its own front and Ume's hand by her knee (main: 31 mm for 11 frames), hers in the skirt as she comes up. */
  const BUT: Readonly<Record<string, readonly [number, number]>> = { "kurosawa 1": [HAND, 0.034], "kurosawa 7": [HAND, 0.034], "ume 1": [0.022, 0.012], "hana 7": [HAND, 0.045], "mei 7": [HAND, 0.014] };
  /** All of Seki's clothes give way, so her clip takes four times as long to measure: in two runs, the second from the frame the first ends at. */
  const HALF = 92;
  it.each([
    ["kaito", 1, 0, CLIPS[1]], ["kurosawa", 1, 0, CLIPS[1]], ["tetsu", 1, 0, CLIPS[1]], ["hana", 1, 0, CLIPS[1]], ["ume", 1, 0, CLIPS[1]],
    ["seki", 1, 0, HALF], ["seki", 1, HALF, CLIPS[1]],
    ["kaito", 7, 0, CLIPS[7]], ["kurosawa", 7, 0, CLIPS[7]], ["tetsu", 7, 0, CLIPS[7]], ["hana", 7, 0, CLIPS[7]], ["mei", 7, 0, CLIPS[7]],
    ["kaito", 2, 0, CLIPS[2]], ["hana", 2, 0, CLIPS[2]],
  ] as const)("%s, id %d, frames %d to %d: no hand in the body, no wrist jumps", async (who, id, from, to) => {
    const d = await scene.dressed(who, id);
    scene.go(d, HURT, 30 + from);
    const seen = scene.watch(d, HURT, to - from, id === 2 ? 14 : 4);
    for (const side of [0, 1] as const) {
      const [hand, fore] = BUT[`${who} ${id}`] ?? [HAND, FORE];
      expect(seen.hand[side], seen.into[side]).toBeLessThan(hand);
      expect(seen.fore[side], seen.into[side]).toBeLessThan(fore);
      expect(seen.jump[side]).toBeLessThan(who === "ume" ? 0.06 : JUMP[id]);
    }
    scene.leave(d);
  });

  it.each(["kaito", "kurosawa", "tetsu"])("%s: in trousers both hands lie on the thighs and hold the body up", async (who) => {
    const d = await scene.dressed(who);
    scene.go(d, HURT, 30);
    const seen = scene.watch(d, HURT, CLIPS[1], 6);
    // 6 and 9 cm off them on main, the right one in the air.
    for (const mean of seen.mean) expect(mean).toBeLessThan(0.028);
    // The deeper the bend the nearer the knees, and not past them.
    const most = [0, 0];
    for (let i = 0; i < CLIPS[1]; i++) {
      scene.go(d, HURT, 1);
      lie(d).forEach(({ along }, side) => (most[side] = Math.max(most[side]!, along)));
    }
    for (const along of most) {
      expect(along).toBeGreaterThan(0.8);
      expect(along).toBeLessThan(1);
    }
    scene.leave(d);
  });

  it("seki: the arms hang by the body, not held away", async () => {
    const d = await scene.dressed("seki");
    scene.go(d, HURT, 60);
    const { out } = scene.watch(d, HURT, 64, 8);
    // Degrees; 24 and 6 with 3 cm of room for the forearm.
    expect(out[0]).toBeLessThan(20);
    expect(out[1]).toBeLessThan(4);
    scene.leave(d);
  });

  // The thigh comes up under the hand higher than the table of the standing body knows: 13 and 18 mm in it without the thigh itself.
  it("tetsu: hurt, turning about, the hands stay off the thigh that comes up", async () => {
    const d = await scene.dressed("tetsu");
    const turning: Doing = { ...HURT, spin: 2.5 };
    scene.go(d, {}, 40);
    scene.go(d, turning, 60);
    const { hand, into } = scene.watch(d, turning, 40, 2);
    for (const side of [0, 1] as const) expect(hand[side], into[side]).toBeLessThan(HAND);
    scene.leave(d);
  });

  // Half way to the thigh a hand went through it, up to 41 mm for 20 frames (main: 67 for 25), by where in the stride he stopped.
  it.each(["tetsu", "kaito", "kurosawa"])("%s: hurt, coming to a stand, the hands go round the thighs and onto them", async (who) => {
    const d = await scene.dressed(who);
    for (const walk of [60, 67, 74]) {
      scene.go(d, HURT, 40);
      scene.go(d, { ...HURT, speed: 1.4 }, walk);
      const { hand, into } = scene.watch(d, HURT, 32, 3);
      // The legs stop within a frame, and a hand close to them touches one.
      for (const side of [0, 1] as const) expect(hand[side], `${walk}: ${into[side]}`).toBeLessThan(0.01);
    }
    scene.leave(d);
  });

  // The skirt rises under the hand and falls away again: a hand that drops after it at once ends 26 mm inside.
  it("hana: hurt, sitting down, the hand stays on the skirt", async () => {
    const d = await scene.dressed("hana");
    scene.go(d, {}, 40);
    scene.go(d, HURT, 60);
    const { hand, into } = scene.watch(d, { ...HURT, activity: "sit" }, 40, 2);
    for (const side of [0, 1] as const) expect(hand[side], into[side]).toBeLessThan(0.01);
    scene.leave(d);
  });

  // The hands let go of the knees within a frame, 20 to 24 cm sitting down and 32 to 35 at a blow; on main 14 and 31.
  it.each(["tetsu", "kurosawa"])("%s: the hands go from the knees to the lap, and off them at a blow, in one move", async (who) => {
    const d = await scene.dressed(who);
    scene.go(d, {}, 40);
    scene.go(d, HURT, 60);
    const down = scene.watch(d, { ...HURT, activity: "sit" }, 40, 1);
    for (const side of [0, 1] as const) {
      expect(down.jump[side]).toBeLessThan(0.13);
      expect(down.hand[side], down.into[side]).toBeLessThan(HAND);
    }
    scene.go(d, HURT, 90);
    startStagger(d.rig, 0.7);
    for (const jump of scene.watch(d, HURT, 30, 30).jump) expect(jump).toBeLessThan(0.28);
    scene.leave(d);
  });
});

describe("seated", () => {
  /** How far off the thighs a hand is at most (m): on the cloth of trousers, over a stiff skirt, over bare thighs. On main 9 to 12 cm, in the air. */
  it.each([["kaito", 0.012], ["kurosawa", 0.014], ["tetsu", 0.016], ["hana", 0.034], ["mei", 0.042], ["seki", 0.055]] as const)("%s: both hands lie on the thighs", async (who, off) => {
    const d = await scene.dressed(who);
    const sit: Doing = { activity: "sit" };
    scene.go(d, sit, 45);
    const seen = scene.watch(d, sit, 20, 5);
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(HAND);
      expect(seen.fore[side], seen.into[side]).toBeLessThan(FORE);
      expect(seen.far[side]).toBeLessThan(off);
    }
    scene.leave(d);
  });

  // His elbows by the ribs, hers past the wide skirt no further out than the waist.
  it.each([["kaito", 0.045], ["mei", 0.045], ["hana", 0.07]] as const)("%s: the hands lie past the middle of the thighs, the fingers in and along them", async (who, elbows) => {
    const d = await scene.dressed(who);
    scene.go(d, { activity: "sit" }, 60);
    for (const { along, aside, inward, down, elbow } of lie(d)) {
      expect(along).toBeGreaterThan(0.45);
      expect(along).toBeLessThan(0.75);
      expect(aside).toBeGreaterThan(0);
      expect(aside).toBeLessThan(0.045);
      expect(inward).toBeGreaterThan(8);
      expect(inward).toBeLessThan(25);
      expect(Math.abs(down)).toBeLessThan(8);
      expect(elbow).toBeGreaterThan(0.015);
      expect(elbow).toBeLessThan(elbows);
    }
    scene.leave(d);
  });

  // Left behind on the way up the hands went 11 cm in a frame; on main 98 mm hers, 46 the others'. Hana's come through her stiff skirt for two frames (main: 72 mm, for six).
  it.each([["seki", 0.115, HAND, FORE], ["hana", 0.09, 0.036, 0.045], ["kaito", 0.07, HAND, FORE], ["tetsu", 0.08, HAND, FORE], ["kurosawa", 0.095, HAND, 0.026]] as const)("%s getting up: the hands come along", async (who, jump, hand, fore) => {
    const d = await scene.dressed(who);
    scene.go(d, { activity: "sit" }, 60);
    const seen = scene.watch(d, {}, 20, 1);
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(hand);
      expect(seen.fore[side], seen.into[side]).toBeLessThan(fore);
      expect(seen.jump[side]).toBeLessThan(jump);
    }
    scene.leave(d);
  });
});

describe("smoking", () => {
  // The left hand dropped from the hip where the clip starts over, 10 to 12 cm in a frame.
  it.each(["mei", "kaito", "hana"])("%s: no wrist jumps where the clip starts over", async (who) => {
    const d = await scene.dressed(who);
    const smoke: Doing = { activity: "smoke" };
    scene.go(d, smoke, 20);
    let most = 0;
    // Past its seam wherever this id starts, once round.
    for (const jump of scene.watch(d, smoke, 330, 330).jump) most = Math.max(most, jump);
    expect(most).toBeLessThan(0.05);
    scene.leave(d);
  });
});
