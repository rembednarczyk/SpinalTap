import { MELEE_KNOCKDOWN } from "@seki/core";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { TransformNode } from "../src/babylon";
import { startStagger } from "../src/renderer/characters";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import { Quaternion } from "../src/babylon";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { sampleBody } from "../src/renderer/clips/body-sample";
import { fullTurns } from "../src/renderer/clips/full-clip";
import { fullShown } from "../src/renderer/clips/full-pose";
import { stepsWhole } from "../src/renderer/clips/gait-uppers";
import { knockdownFrame, upClipTime } from "../src/renderer/clips/knockdown-clips";
import { type Doing, armScene } from "./arm-scene";
import { disposeModelScenes } from "./game-models";

/* Where every bone of a clip comes in and goes out again (G-2252): in a gait, a fall and a car. */

let s: ReturnType<typeof armScene>;
beforeAll(async () => {
  s = armScene();
  await s.warm();
}, 20_000);
afterAll(() => {
  s.stage.scene.getEngine().dispose();
  disposeModelScenes();
});
/** How high a joint is (m), from the root down. */
const heightOf = (n: TransformNode): number => {
  if (n.parent) heightOf(n.parent as TransformNode);
  return n.computeWorldMatrix(true).getTranslation().y;
};
const walking = async (more: Doing, frames = 20) => {
  const d = await s.dressed("seki");
  setWeaponDrawn(d.rig, false, true);
  s.go(d, { speed: 1.4 }, 20);
  const walked = Math.max(...fullShown(d.rig)!.w);
  s.go(d, { speed: 1.4, ...more }, frames);
  const w = Math.max(...fullShown(d.rig)!.w);
  s.leave(d);
  return { walked, w };
};

it("a walk shows them, a car's seat none, whatever the legs did", async () => {
  const { walked, w } = await walking({ with: { car: { act: "enter", t: 0.6, yaw: 0, seat: { x: 0.4, y: 0.33, z: 0 }, floor: 0 } } as Doing["with"] });
  expect(walked).toBeGreaterThan(0.9);
  expect(w).toBe(0);
});

it("the legs go over to them and back a quarter of a second long, and a blow leaves them as they were", async () => {
  const d = await s.dressed("seki");
  const { rig } = d;
  setWeaponDrawn(rig, false, true);
  s.go(d, { speed: 1.4 }, 30);
  const first = stepsWhole(rig, 0, 0);
  const down = stepsWhole(rig, 1, 0.1);
  expect(first - down).toBeCloseTo(0.4, 5);
  rig.swing = {} as never;
  expect(stepsWhole(rig, 1, 0.1)).toBe(down);
  s.leave(d);
});

/*
 * G-2252: the hips stood where they were until she was all down, then fell 13 to 21 cm in a picture. As before every bone showed they went
 * 41 to 54 mm at most in a sixtieth of a second.
 */
it.each([0, 0.1, 0.2, 0.3, 0.4, 0.5])("crouching at a jog, %s s further in her stride, the hips go down evenly", async (on) => {
  const d = await s.dressed("seki");
  setWeaponDrawn(d.rig, false, true);
  const dt = 1 / 60;
  s.go(d, { speed: 3.5, dt }, Math.round((1 + on) * 60));
  const hips = d.rig.root.getDescendants(false).find((n): n is TransformNode => n.name.endsWith("J_Bip_C_Hips"))!;
  const at = [heightOf(hips)];
  for (let i = 1; i <= 24; i++) {
    const crouch = Math.min(1, (i * dt) / 0.22);
    s.go(d, { speed: 3.5 * (1 - crouch / 2), dt, with: { crouch } }, 1);
    at.push(heightOf(hips));
  }
  s.leave(d);
  expect(at[0]! - at[24]!).toBeGreaterThan(0.12);
  expect(Math.max(...at.slice(1).map((y, i) => Math.abs(y - at[i]!)))).toBeLessThan(0.06);
});

it("without the clip's torso the legs step as before every bone showed", async () => {
  const d = await s.dressed("seki");
  setWeaponDrawn(d.rig, false, true);
  s.go(d, { speed: 1.4 }, 20);
  expect(stepsWhole(d.rig, 0, 0)).toBe(1);
  d.rig.upper = undefined;
  expect(stepsWhole(d.rig, 0, 0)).toBe(0);
  s.leave(d);
});

it("a fall goes over into the getting up's bones evenly", () => {
  const from = Array.from({ length: 300 }, (_, i) => i / 100).find((e) => upClipTime(e) !== null)!;
  expect(from).toBeGreaterThan(1);
  const share = (e: number): number => {
    const { full } = knockdownFrame(e, undefined, true)!.frame;
    return full ? (fullTurns(full)?.share ?? 0) : 0;
  };
  expect(share(from - 0.05)).toBe(0);
  expect(share(from + 0.2)).toBeGreaterThan(0.2);
  expect(share(from + 0.2)).toBeLessThan(0.8);
  expect(share(from + 0.5)).toBe(1);
});

it("between two pictures of a clip every bone is between them", () => {
  const clip = BODY_CLIPS.punch;
  const turnsAt = (f: number) => fullTurns(sampleBody(clip, (f / (clip.frames - 1)) * clip.cycle, false).full!)!.turns;
  const apart = (a: Quaternion, b: Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(a, b))));
  const at = Math.floor(clip.frames / 2);
  const [a, m, b] = [turnsAt(at + 0.01), turnsAt(at + 0.5), turnsAt(at + 0.99)];
  const most = a.reduce((x, q, i) => (apart(q, b[i]!) > apart(a[x]!, b[x]!) ? i : x), 0);
  expect(apart(a[most]!, b[most]!)).toBeGreaterThan(0.05);
  const way = apart(a[most]!, m[most]!) / apart(a[most]!, b[most]!);
  expect(way).toBeGreaterThan(0.4);
  expect(way).toBeLessThan(0.6);
});

it("the hips come up from the hand she leant on no faster than 5.5 cm a picture", async () => {
  const d = await s.dressed("seki");
  setWeaponDrawn(d.rig, false, true);
  s.go(d, {}, 5);
  startStagger(d.rig, MELEE_KNOCKDOWN);
  s.go(d, {}, Math.round(2.9 * 30));
  const hips = d.rig.root.getDescendants(false).find((n): n is TransformNode => n.name.endsWith("J_Bip_C_Hips"))!;
  const at = Array.from({ length: 24 }, () => (s.go(d, {}, 1), d.rig.root.computeWorldMatrix(true), heightOf(hips)));
  const most = Math.max(...at.slice(1).map((y, i) => y - at[i]!));
  expect(most).toBeGreaterThan(0.02);
  expect(most).toBeLessThan(0.055);
  s.leave(d);
});
