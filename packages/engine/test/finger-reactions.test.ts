import type { ActivityId, AppearanceDescriptor, Transform } from "@seki/core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { FreeCamera, Vector3 } from "../src/babylon";
import { startSwing } from "../src/renderer/character-animation";
import type { CharacterRig } from "../src/renderer/character-rig";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { sampleBody } from "../src/renderer/clips/body-sample";
import { FIST_DEGREES } from "../src/renderer/clips/finger-table";
import { AT_EASE, LIMP, fingerTarget } from "../src/renderer/finger-pose";
import { STAND, bendName, bentOf, fingerStage } from "./finger-measure";

/*
 * What Seki's hands do in what she does (G-2017 point 4), on the game's own model: what they hold
 * they hold as before, the rest goes with the clips, and no finger ever jumps.
 */

const FPS = 60;
/** The brief's limit: most degrees a finger may bend in one frame, its three joints summed (the thumb's root with it). */
const JUMP = 25;
const HAND = { left: 0, right: 6 } as const;
type Weapons = AppearanceDescriptor["weapons"];
const armed = (active: Weapons["active"], look: Partial<Weapons>): AppearanceDescriptor => ({ weapons: { primary: null, secondary: null, melee: null, active, ...look }, garments: {}, implants: [] });
const HANDGUN = armed("secondary", { secondary: "pistol" });
const RIFLE = armed("primary", { primary: "rifle", secondary: "pistol" });
const BATON = armed("melee", { secondary: "pistol", melee: "baton" });
const FISTS = armed("melee", { secondary: "pistol" });

let stage: ReturnType<typeof fingerStage>;
let rig: CharacterRig;
let z = 0;
let was: number[] | null = null;
let worst = { deg: 0, what: "" };

/** Plays `seconds` of `t` and watches every finger of the model from frame to frame. */
const play = (what: string, seconds: number, t: Partial<Transform> | ((s: number) => Partial<Transform>) = {}): number[] => {
  let now: number[] = [];
  for (let f = 0; f < seconds * FPS; f++) {
    const more = typeof t === "function" ? t(f / FPS) : t;
    z += (more.speed ?? 0) / FPS;
    stage.views.move(1, { ...STAND, position: { x: 0, y: 0, z }, ...more });
    stage.views.update(1 / FPS);
    now = bentOf(stage.scene, 1, "seki.vrm");
    const steps = now.map((deg, i) => Math.abs(deg - (was ?? now)[i]!));
    steps.forEach((deg, i) => {
      const step = i % 6 === 0 ? deg + steps[i + 1]! : deg;
      if (step > worst.deg) worst = { deg: step, what: `${what} frame ${f}, ${bendName(i)}: ${step.toFixed(1)}` };
    });
    was = now;
  }
  return now;
};
/** A hand's `BENDS_OF_HAND` in fists. */
const fists = (bent: readonly number[], hand: keyof typeof HAND): number[] => FIST_DEGREES.map((d, i) => bent[HAND[hand] + i]! / d);
const expectHeld = (bent: readonly number[], hand: keyof typeof HAND, at: number): void => fists(bent, hand).forEach((v, i) => expect(v, `${hand} ${bendName(i)}`).toBeCloseTo(at, 1));
const doing = (activity: ActivityId | null): void => stage.acts.set(1, activity);

/** Nothing in her hands, as in the prologue (the views see to it for the player alone). */
const emptyHanded = (): void => {
  stage.views.setAppearance(1, armed("secondary", {}));
  rig.emptyHand = true;
};

beforeAll(async () => {
  stage = fingerStage(1);
  stage.views.spawn(1, { kind: "heroine" }, STAND);
  rig = stage.views.rigOf(1)!;
  await stage.ready();
  expect(stage.views.modelCounts.dressed).toBe(1);
});
afterAll(() => {
  stage.scene.dispose();
  vi.unstubAllGlobals();
});

describe("Seki's hands in what she does (G-2017)", () => {
  it("close on a handgun, a long gun and a baton as before, whatever the clip under them does", () => {
    stage.views.setAppearance(1, HANDGUN);
    const gun = play("the handgun raised", 1.2, { aim: 1 });
    expectHeld(gun, "right", 1);
    expectHeld(gun, "left", 0.5);
    expect(rig.hands.hold).toEqual([1, 1]);
    // Walking with it down: the right hand keeps the grip, the left one swings with the walk.
    const walk = play("walking with the handgun", 1, { speed: 1.4 });
    expectHeld(walk, "right", 1);
    expect(rig.hands.hold[0]).toBeLessThan(0.05);
    stage.views.setAppearance(1, RIFLE);
    const long = play("the rifle raised", 1.2, { aim: 1 });
    expectHeld(long, "right", 1);
    expectHeld(long, "left", 0.6);
    stage.views.setAppearance(1, BATON);
    expectHeld(play("the baton", 1.2), "right", 1);
  });

  it("clench for a fight, both in the stance and in a blow, and open again", () => {
    stage.views.setAppearance(1, FISTS);
    const stance = play("the fight stance", 1.2);
    expectHeld(stance, "left", 1);
    expectHeld(stance, "right", 1);
    startSwing(rig, 0, 0.2, 0.35);
    expectHeld(play("a punch", 0.25), "left", 1);
    play("after the punch", 0.8);
    emptyHanded();
    const open = play("the fists down", 1.5);
    fists(open, "right").slice(2).forEach((v) => expect(v).toBeLessThan(0.7));
  });

  it("move with a talk's gestures and hold a phone, a can, a bowl and a broom", () => {
    emptyHanded();
    doing("phone");
    const phone = fists(play("the phone", 1.5), "right");
    phone.forEach((v, i) => expect(v, bendName(i)).toBeGreaterThan(0.1));
    doing("drink");
    play("a drink", 1.2);
    expectHeld(was!, "right", 0.5);
    doing("eat");
    play("a meal", 1.2);
    expectHeld(was!, "left", 0.35);
    doing("sweep");
    play("sweeping", 1.2);
    expectHeld(was!, "right", 0.85);
    expectHeld(was!, "left", 0.85);
    // The sides of a load are flat, and so are the hands on them.
    for (const load of ["carry_bag", "carry_box"] as const) {
      doing(load);
      play("a load", 1.2);
      for (const h of ["left", "right"] as const) fists(was!, h).forEach((v, i) => expect(v, `${load}, ${h} ${bendName(i)}`).toBeCloseTo(0.1, 2));
    }
    doing("talk");
    const lo = new Array<number>(12).fill(Infinity);
    const hi = new Array<number>(12).fill(0);
    play("talking", 0.8);
    for (let s = 0; s < 20; s++) play("talking", 0.3).forEach((v, i) => ((lo[i] = Math.min(lo[i]!, v)), (hi[i] = Math.max(hi[i]!, v))));
    // Some finger goes along with the talk by more than ten degrees; none is straight all along.
    expect(Math.max(...hi.map((v, i) => v - lo[i]!))).toBeGreaterThan(10);
    hi.forEach((v, i) => expect(v, bendName(i)).toBeGreaterThan(i % 6 === 0 ? 5 : 15));
    doing(null);
  });

  it("keep a weapon out as it is held, whatever thing the activity puts there", () => {
    stage.views.setAppearance(1, HANDGUN);
    rig.emptyHand = false;
    doing("drink");
    expectHeld(play("a drink with the handgun out", 1.5, { aim: 1 }), "right", 1);
    doing(null);
    emptyHanded();
    play("put away", 0.6);
  });

  it("close on the ladder and on the steering wheel", () => {
    let y = 0;
    const climb = play("climbing", 1.5, () => ({ position: { x: 0, y: (y += 1 / FPS), z }, climb: 1 }));
    // One of the hands is on a rung, its fingers round it.
    expect(Math.max(...(["left", "right"] as const).map((h) => Math.min(...fists(climb, h).slice(2, 5))))).toBeGreaterThan(0.45);
    play("off the ladder", 0.5);
    const wheel = play("driving", 1.2, (s) => ({ seat: "driver", car: { act: "drive", t: s, yaw: 0, seat: { x: 0, y: 0.5, z: 0 }, floor: 0.1 } }));
    for (const h of ["left", "right"] as const) fists(wheel, h).slice(2).forEach((v) => expect(v).toBeGreaterThan(0.75));
    play("out of the car", 0.6);
  });

  it("hold an opponent, and go limp when she is out cold", () => {
    const grab = play("the grab", 0.8, { grab: "hold" });
    expectHeld(grab, "left", 1);
    expectHeld(grab, "right", 1);
    play("letting go", 0.6);
    const cold = play("out cold", 3, { unconscious: true });
    LIMP.forEach((v, i) => expect(cold[i]! / FIST_DEGREES[i % 6]!, `finger ${i}`).toBeCloseTo(v, 1));
    play("up again", 1);
  });

  it("jump, run, crouch and dive without a finger jumping, in all of the above too", () => {
    play("a run", 1, { speed: 4.4 });
    play("a jump", 0.6, { speed: 4.4, air: 1 });
    play("landed", 0.4, { speed: 4.4 });
    play("a stop", 0.5);
    play("a crouch", 0.8, { crouch: 1 });
    play("sneaking", 0.8, { crouch: 1, speed: 1.2 });
    play("hurt", 1.6, { hurt: 1, speed: 1.2 });
    // Hurt on the move, her left hand is on the wound: the injured stance's fingers, not a free hand's.
    const wound = sampleBody(BODY_CLIPS.idleHurt, rig.time, true).fingers!.slice(0, 6);
    wound.forEach((v, i) => expect(rig.hands.fingers[i], bendName(i)).toBeCloseTo(v, 1));
    expect(Math.max(...wound.map((v, i) => Math.abs(v - AT_EASE[i]!)))).toBeGreaterThan(0.2);
    expect(worst.deg, worst.what).toBeLessThanOrEqual(JUMP);
    // The watch itself sees a fast hand: something above closed at more than half of that.
    expect(worst.deg).toBeGreaterThan(JUMP / 2);
  });

  it("cost nothing out of sight: they keep still behind the camera, and are in their place at once back in it", () => {
    const camera = new FreeCamera("eye", new Vector3(0, 1.6, z - 5), stage.scene);
    stage.scene.activeCamera = camera;
    const look = (to: number): void => {
      camera.setTarget(new Vector3(0, 1.6, z + to));
      camera.getViewMatrix(true);
    };
    look(5);
    rig.emptyHand = false;
    stage.views.setAppearance(1, FISTS);
    const fight = play("seen", 1.2);
    expectHeld(fight, "left", 1);
    look(-50);
    emptyHanded();
    expect(play("unseen", 1)).toEqual(fight);
    look(5);
    const back = play("seen again", 1 / FPS);
    back.forEach((v, i) => expect(v / FIST_DEGREES[i % 6]!, `finger ${i}`).toBeCloseTo(fingerTarget(rig, i), 1));
    expect(back[2]).toBeLessThan(fight[2]! - 60);
  });

  it("go slack over the first half second of a death", () => {
    stage.scene.activeCamera = null;
    stage.views.setAppearance(1, HANDGUN);
    play("the handgun out", 1);
    expect(rig.hands.hold[1]).toBe(1);
    stage.views.despawn(1, true);
    const fall = (seconds: number): void => {
      for (let f = 0; f < seconds * FPS; f++) stage.views.update(1 / FPS);
    };
    fall(0.4);
    // Still going slack: a third of what the fall's clip does with the hand is left.
    expect(Math.max(...LIMP.map((v, i) => Math.abs(fingerTarget(rig, i) - v)))).toBeGreaterThan(0.1);
    fall(0.3);
    LIMP.forEach((v, i) => expect(fingerTarget(rig, i), `finger ${i}`).toBeCloseTo(v, 2));
  });
});
