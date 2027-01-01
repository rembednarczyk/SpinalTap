import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Vector3 } from "../src/babylon";
import { setWeaponDrawn, startStagger, startSwing } from "../src/renderer/characters";
import { type Doing, CAST, armScene, worldOf } from "./arm-scene";
import { ownArms } from "./own-arms";

/* Arms a blow or a jump flings out, and ones that come down from a phone: out of the body, not into it. */

/** A hand may lie on the cloth (m), a forearm press its loose sleeve. */
const [HAND, FORE] = [0.005, 0.0055];

const scene = armScene();
beforeAll(scene.warm, 20_000);
afterAll(() => scene.stage.scene.getEngine().dispose());
afterEach(() => vi.unstubAllGlobals());

describe("arms flung out", () => {
  it.each(CAST)("%s staggered by a heavy blow: they fly out of the body, not into it (G-2092)", async (who) => {
    const d = await scene.dressed(who);
    if (who === "seki") setWeaponDrawn(d.rig, false, true);
    scene.go(d, {});
    startStagger(d.rig, 0.7);
    const start = scene.watch(d, {}, 6);
    const rest = scene.watch(d, {}, 18, 2);
    for (const seen of [start, rest])
      for (const side of [0, 1] as const) expect(seen.hand[side], seen.into[side]).toBeLessThan(who === "hana" ? 0.015 : HAND);
    // Off the hips at the blow (m), both of them.
    for (const side of [0, 1] as const) expect(start.far[side]).toBeGreaterThan(0.06);
    scene.leave(d);
  });

  it.each(["mei", "ume", "kaito", "kurosawa"])("%s jumping: the hands are further out than the shoulders, both (G-2093)", async (who) => {
    const d = await scene.dressed(who);
    scene.go(d, {}, 30);
    const seen = scene.watch(d, (i) => ({ with: { air: 7 - i * 0.667 } }), 21, 2);
    const aside = d.bones.map(({ shoulder, wrist }) => [shoulder, wrist].map((n) => Math.abs(Vector3.TransformCoordinates(worldOf(n), d.rig.body.getWorldMatrix().clone().invert()).x)));
    for (const side of [0, 1] as const) {
      expect(seen.hand[side], seen.into[side]).toBeLessThan(0.0005);
      const [shoulder, wrist] = aside[side]!;
      expect(wrist! - shoulder!).toBeGreaterThan(0.05);
    }
    scene.leave(d);
  });

  // The clip of a fall takes over within a few frames: which way the pose itself takes them shows on the way there. Let
  // out of hanging at once, a wrist went 35 cm in a frame; on main 22.
  it.each([["mei", [54.5, 12.5], [73, 19]], ["kaito", [48.4, 3.7], [68, 11]]] as const)("%s taking off: the arms are open within four frames, by %j and then %j degrees, and no wrist jumps (G-2093)", async (who, third, fourth) => {
    const d = await scene.dressed(who);
    scene.go(d, {}, 32);
    const falling = (from: number) => (i: number): Doing => ({ with: { air: 7 - (from + i) * 0.667 } });
    const start = scene.watch(d, falling(0), 2);
    const seen = [scene.watch(d, falling(2), 1), scene.watch(d, falling(3), 1)] as const;
    for (const side of [0, 1] as const) {
      expect(seen[0].out[side]).toBeGreaterThan(third[side]);
      expect(seen[1].out[side]).toBeGreaterThan(fourth[side]);
      for (const { jump } of [start, ...seen]) expect(jump[side]).toBeLessThan(0.2);
    }
    scene.leave(d);
  });
});

describe("from the phone into a walk (G-2096)", () => {
  /** The most a wrist goes in a frame (m): some 2 cm in a walk, 8 in a jog. It jumped 19 to 25. */
  const JUMP = 0.04;
  it.each(["mei", "seki", "kurosawa"])("%s: the hand comes down by the body in one move", async (who) => {
    const d = ownArms(await scene.dressed(who));
    if (who === "seki") setWeaponDrawn(d.rig, false, true);
    const call: Doing = { activity: "phone" };
    scene.go(d, call);
    const seen = scene.watch(d, (i) => (i < 5 ? call : { speed: 1.4 }), 70, 3);
    for (const side of [0, 1] as const) {
      expect(seen.jump[side]).toBeLessThan(JUMP);
      expect(seen.hand[side], seen.into[side]).toBeLessThan(HAND);
      expect(seen.fore[side], seen.into[side]).toBeLessThan(FORE);
    }
    // It is down in the end.
    expect(scene.watch(d, { speed: 1.4 }, 30, 3).mean[1]).toBeLessThan(0.05);
    scene.leave(d);
  });
});

describe("arms at work", () => {
  /** What has the arms: what it holds, what it does, how many frames of that and from which on the arms are its own. */
  const WORK: Readonly<Record<string, { slot: "primary" | "secondary" | "melee"; look: string; doing: (i: number) => Doing; stowed?: boolean; blow?: number; frames: number; from: number }>> = {
    "a rifle held low": { slot: "primary", look: "rifle", doing: () => ({}), frames: 40, from: 30 },
    "a blade held low": { slot: "melee", look: "blade", doing: () => ({}), frames: 40, from: 30 },
    "a blow of the fist": { slot: "melee", look: "fists", stowed: true, doing: () => ({}), blow: 0.8, frames: 20, from: 14 },
    "up a ladder": { slot: "secondary", look: "pistol", stowed: true, doing: () => ({ with: { climb: 1 } }), frames: 40, from: 30 },
    "off a ladder": { slot: "secondary", look: "pistol", doing: (i) => ({ with: { ladderOut: { kind: "top", t: i / 30 } } }), frames: 24, from: 16 },
    "a roll": { slot: "secondary", look: "pistol", doing: (i) => ({ speed: 4, with: { crouch: 1, moves: { roll: i / 30 } } }), frames: 24, from: 16 },
  };
  it.each(Object.entries(WORK))("%s: they are left as they are", async (_, { slot, look, doing, stowed = false, blow, frames, from }) => {
    const none = { primary: null, secondary: null, melee: null };
    /** Where the wrists go, the arms hung by the body or not at all. */
    const wrists = async (hung: boolean): Promise<Vector3[]> => {
      const d = await scene.dressed("seki");
      scene.stage.views.setAppearance(d.id, { weapons: { ...none, [slot]: look, active: slot }, garments: {}, implants: [] });
      setWeaponDrawn(d.rig, !stowed, true);
      if (!hung) d.rig.armsOut = { ...d.rig.armsOut, room: undefined };
      scene.go(d, {}, 30);
      if (blow) startSwing(d.rig, 0, blow / 2, blow, { own: true });
      const at: Vector3[] = [];
      for (let i = 0; i < frames; i++) {
        scene.go(d, doing(i), 1);
        if (i >= from) for (const { wrist } of d.bones) at.push(Vector3.TransformCoordinates(worldOf(wrist), d.rig.root.getWorldMatrix().clone().invert()));
      }
      scene.leave(d);
      return at;
    };
    const [hung, own] = [await wrists(true), await wrists(false)];
    // A long gun at her side is held out round her bust (ADR-0132 E8s, `stockOut`): both hands go with it, by one way and no further.
    const out = (i: number): Vector3 => (slot === "primary" ? hung[i | 1]!.subtract(own[i | 1]!) : Vector3.Zero());
    hung.forEach((p, i) => {
      expect(out(i).length()).toBeLessThan(0.08);
      expect(Vector3.Distance(p, own[i]!.add(out(i))), i % 2 ? "right" : "left").toBeLessThan(0.01);
    });
  });
});
