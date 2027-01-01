import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Quaternion, Scene } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { type CharacterRig, animateRig, buildHeroine, startSwing } from "../src/renderer/characters";
import { poseBodyFromClips } from "../src/renderer/clips/body-pose";
import { poseLegsFromClips } from "../src/renderer/clips/leg-pose";
import { rotationOf } from "../src/renderer/clips/pose-lay";

/*
 * The fight clips on the move (G-1593): setting off from the stance or stopping into it the figure
 * turns no faster than the run's own lean does, and a blow thrown running leans the torso as much
 * as one thrown standing.
 */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
const DT = 1 / 30;

const frame = (r: CharacterRig, speed: number, guard: number, dt = DT): void => {
  animateRig(r, speed, dt, 0, { guard });
  poseLegsFromClips(r, { x: 0, z: 0 }, speed, dt, 0);
  poseBodyFromClips(r, speed, dt, 0);
};

type Kind = "plain" | "fists" | "baton" | "blade";
const figure = (name: string, kind: Kind, guard: number): CharacterRig => {
  const r = buildHeroine(scene, materials, name);
  r.melee = kind !== "plain";
  r.fists = kind === "fists";
  r.blade = kind === "blade";
  for (let i = 0; i < 40; i++) frame(r, 0, guard);
  return r;
};

const angle = (q: Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(q.w)));
const between = (a: Quaternion, b: Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(a, b))));
const body = (r: CharacterRig): Quaternion => rotationOf(r.body).clone();
const thighs = (r: CharacterRig): Quaternion[] => [r.legL, r.legR].map((t) => rotationOf(r.body).multiply(rotationOf(t)));
const DEG = Math.PI / 180;

type Turns = { body: number; legs: number };
/**
 * Setting off at 7 m/s and stopping again, 60 frames a second, beside a figure of the same name
 * without a weapon: the largest turn from one frame to the next of the torso and of the thighs
 * (root's frame), `own`, and of each over the plain figure's, `over` (what the fight clips add).
 */
const steps = (r: CharacterRig, plain: CharacterRig, guard: number): { readonly own: Turns; readonly over: Turns; readonly plain: Turns } => {
  const pose = (f: CharacterRig): Quaternion[] => [body(f), ...thighs(f)];
  const most = { own: { body: 0, legs: 0 }, over: { body: 0, legs: 0 }, plain: { body: 0, legs: 0 } };
  const note = (m: Turns, a: Quaternion[], b: Quaternion[]): void => {
    m.body = Math.max(m.body, between(a[0]!, b[0]!));
    m.legs = Math.max(m.legs, between(a[1]!, b[1]!), between(a[2]!, b[2]!));
  };
  const overOf = (): Quaternion[] => pose(r).map((q, k) => q.multiply(Quaternion.Inverse(pose(plain)[k]!)));
  let [was, wasPlain, wasOver] = [pose(r), pose(plain), overOf()];
  for (const speed of [7, 0]) {
    for (let i = 0; i < 60; i++) {
      frame(r, speed, guard, 1 / 60);
      frame(plain, speed, 0, 1 / 60);
      const [now, nowPlain, nowOver] = [pose(r), pose(plain), overOf()];
      note(most.own, was, now);
      note(most.plain, wasPlain, nowPlain);
      note(most.over, wasOver, nowOver);
      [was, wasPlain, wasOver] = [now, nowPlain, nowOver];
    }
  }
  return most;
};

describe("the fight clips on the move (G-1593)", () => {
  it("setting off from the stance and stopping into it, the torso and the thighs turn no faster than the run's own", () => {
    for (const kind of ["fists", "baton", "blade"] as const) {
      for (const guard of [0, 1]) {
        const name = `set-off-${kind}-${guard}`;
        const { own, over, plain } = steps(figure(name, kind, guard), figure(name, "plain", 0), guard);
        // Before: the stance went in one frame, 31° of the torso with the fists' guard (the run's 14°) and
        // 64° of the thighs with the fists (the run's 53°); over the run's 18–34° of the torso and 54–69° of the thighs.
        expect.soft(own.body / DEG, `${kind} guard ${guard} torso`).toBeLessThan(plain.body / DEG + 4);
        expect.soft(own.legs / DEG, `${kind} guard ${guard} thighs`).toBeLessThan(plain.legs / DEG + 4);
        expect.soft(over.body / DEG, `${kind} guard ${guard} torso over the run's`).toBeLessThan(14);
        expect.soft(over.legs / DEG, `${kind} guard ${guard} thighs over the run's`).toBeLessThan(20);
      }
    }
  });

  it("a blow thrown running leans and tilts the torso as much over the run as one thrown standing over the stance", () => {
    for (const [kind, strike] of [["fists", 2], ["fists", 0], ["baton", 0], ["baton", 2], ["blade", 0], ["blade", 1]] as const) {
      const rigs = [0, 7].map((speed) => {
        // One name for both: each figure stands at its own point of the idle loop (`figureSeed`).
        const [blow, none] = [0, 1].map(() => figure(`blow-${kind}-${strike}-${speed}`, kind, 0)) as [CharacterRig, CharacterRig];
        for (let i = 0; i < 30; i++) for (const r of [blow, none]) frame(r, speed, 0);
        startSwing(blow, strike, 0.3, 0.45);
        return { speed, blow, none };
      });
      let [off, most] = [0, 0];
      while (rigs[0]!.blow.swing) {
        // The blow's turn over the torso it is thrown from, in the root's frame.
        const [still, run] = rigs.map(({ speed, blow, none }) => {
          for (const r of [blow, none]) frame(r, speed, 0);
          return body(blow).multiply(Quaternion.Inverse(body(none)));
        });
        off = Math.max(off, between(still!, run!));
        most = Math.max(most, angle(still!));
      }
      expect.soft(most / DEG, `${kind} ${strike} standing`).toBeGreaterThan(10);
      // Before: running the blow kept only its turn about the spine, 8–36° off the standing one's lean and tilt.
      expect.soft(off / DEG, `${kind} ${strike}`).toBeLessThan(3);
    }
  });
});
