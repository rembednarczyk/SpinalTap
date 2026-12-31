import type { Transform } from "@seki/core";
import { afterAll, beforeAll, expect, it } from "vitest";
import { clearCutArms } from "../src/renderer/arm-clear";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import { DT, type Doing, armScene } from "./arm-scene";
import { disposeModelScenes } from "./game-models";

/* The arms of a roll cut short go round the body to the next pose, not through it (G-2273): a forearm was 4 cm in it for a frame or two. */

let s: ReturnType<typeof armScene>;
beforeAll(async () => {
  s = armScene();
  await s.warm();
}, 20_000);
afterAll(() => {
  s.stage.scene.getEngine().dispose();
  disposeModelScenes();
});

const told = (speed: number, more: Partial<Transform>): Doing => ({ speed, with: more });

it("her hands and forearms stay out of the body, and do not swing for it", async () => {
  const d = await s.dressed("seki", 7);
  setWeaponDrawn(d.rig, false, true);
  s.go(d, { speed: 5 }, 25);
  for (let t = 0; t < 0.6; t += DT) s.go(d, told(3.3, { crouch: 1, moves: { roll: t } }), 1);
  const { hand, fore, jump } = s.watch(d, (i) => told(3.3, { crouch: Math.max(0, 1 - (i * DT) / 0.22), air: -20 * i * DT }), 15);
  s.leave(d);
  expect(Math.max(...hand)).toBeLessThan(0.015);
  expect(Math.max(...fore)).toBeLessThan(0.015);
  // At once into the fall: 0.53.
  expect(Math.max(...jump)).toBeLessThan(0.45);
});

it("arms with a drawn gun are the gun's: only empty ones are turned out of the body", async () => {
  const d = await s.dressed("seki", 7);
  setWeaponDrawn(d.rig, false, true);
  s.go(d, { speed: 5 }, 25);
  for (let t = 0; t < 0.6; t += DT) s.go(d, told(3.3, { crouch: 1, moves: { roll: t } }), 1);
  const turns = (): string => d.rig.root.getDescendants(false).map((n) => String((n as { rotationQuaternion?: unknown }).rotationQuaternion ?? "") + String((n as { rotation?: unknown }).rotation ?? "")).join();
  const turned = { empty: 0, drawn: 0 };
  for (let i = 0; i < 10; i++) {
    s.go(d, told(3.3, { crouch: Math.max(0, 1 - (i * DT) / 0.22), air: -20 * i * DT }), 1);
    for (const [hand, drawn] of [["drawn", 1], ["empty", 0]] as const) {
      d.rig.drawn = drawn;
      const was = turns();
      clearCutArms(d.rig, DT);
      if (turns() !== was) turned[hand]++;
    }
  }
  s.leave(d);
  expect(turned.drawn).toBe(0);
  expect(turned.empty).toBeGreaterThan(0);
});
