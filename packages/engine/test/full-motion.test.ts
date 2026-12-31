import { type ActivityId, type AppearanceDescriptor, type GrabPhase, MELEE_KNOCKDOWN, type Transform } from "@seki/core";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { TransformNode } from "../src/babylon";
import { setWeaponDrawn } from "../src/renderer/character-animation";
import type { CharacterRig } from "../src/renderer/character-rig";
import { startStagger, startSwing } from "../src/renderer/characters";
import { fullShown } from "../src/renderer/clips/full-pose";
import { type Doing, armScene } from "./arm-scene";
import { disposeModelScenes } from "./game-models";

/*
 * Every bone of the clips is shown in the movements that have them, by the heroine and the grown cast near the camera
 * (G-2252; how near: `full-reach.test.ts`): whatever else she does goes to the last bit as without, and all that a child does.
 */

type Dressed = Awaited<ReturnType<ReturnType<typeof armScene>["dressed"]>>;
type Play = readonly [begin: ((rig: CharacterRig, d: Dressed) => void) | null, doing: Doing, frames: number];
const FISTS: AppearanceDescriptor = { weapons: { primary: null, secondary: null, melee: null, active: "melee" }, garments: {}, implants: [] };
const more = (of: Partial<Transform>): Doing => ({ with: of });
const gun = (rig: CharacterRig): void => setWeaponDrawn(rig, true, true);
/** Her hands are empty: only the one the camera follows has them so on its own. */
const empty = (rig: CharacterRig): void => setWeaponDrawn(rig, false, true);

/** What of hers has no such clip. */
const REST: Readonly<Record<string, Play>> = {
  "standing": [empty, {}, 20],
  "walking with a gun": [gun, { speed: 1.4 }, 25],
  "running with a gun": [gun, { speed: 5 }, 25],
  "crouching": [gun, more({ crouch: 1 }), 15],
  "behind a low wall": [gun, more({ crouch: 1, cover: { amount: 1, lateral: 0, low: true } }), 20],
  "along a high wall": [gun, more({ cover: { amount: 1, lateral: 0.8, low: false } }), 20],
  "on a ladder": [null, more({ climb: 1 }), 20],
  "in the air": [null, more({ air: 3 }), 10],
  "kicking": [(rig) => startSwing(rig, 0, 0.35, 0.5, { move: "kick", own: true }), more({ guard: 1 }), 24],
  "at a car": [null, more({ car: { act: "enter", t: 0.6, yaw: 0, seat: { x: 0.4, y: 0.33, z: 0 }, floor: 0 } } as Partial<Transform>), 10],
  "in a grab": [null, more({ grab: "hold" as GrabPhase }), 15],
  "waking for the first time": [null, { activity: "wake" as ActivityId }, 45],
  "knocked out": [null, more({ unconscious: true }), 45],
};
/** Those that have. */
const CLIPS: Readonly<Record<string, Play>> = {
  "walking": [empty, { speed: 1.4 }, 25],
  "running": [empty, { speed: 5 }, 25],
  "a blow": [(rig, d) => (s.stage.views.setAppearance(d.id, FISTS), s.go(d, {}, 10), startSwing(rig, 0, 0.16, 0.3, { own: true })), {}, 13],
  "knocked down and up": [(rig) => startStagger(rig, MELEE_KNOCKDOWN), {}, Math.round(MELEE_KNOCKDOWN * 30)],
};

let s: ReturnType<typeof armScene>;
beforeAll(async () => {
  s = armScene();
  await s.warm();
}, 20_000);
afterAll(() => {
  s.stage.scene.getEngine().dispose();
  disposeModelScenes();
});

/** All its joints and bones, picture by picture. */
const played = async (who: string, [begin, doing, frames]: Play, full?: boolean): Promise<{ readonly bones: number[]; readonly full: boolean; readonly shown: number }> => {
  const d = await s.dressed(who);
  if (full !== undefined) d.rig.full = full;
  s.go(d, {}, 5);
  begin?.(d.rig, d);
  const nodes = d.rig.root.getDescendants(false).filter((n): n is TransformNode => "rotationQuaternion" in n);
  const bones: number[] = [];
  let shown = 0;
  for (let i = 0; i < frames; i++) {
    s.go(d, doing, 1);
    d.rig.root.computeWorldMatrix(true);
    for (const n of nodes) bones.push(...n.computeWorldMatrix(true).asArray());
    shown = Math.max(shown, ...(fullShown(d.rig)?.w ?? []));
  }
  // Told before the model goes: with it goes what it may show.
  const may = d.rig.full ?? false;
  s.leave(d);
  return { bones, full: may, shown };
};
/** The furthest two runs of it are apart. */
const apart = (a: readonly number[], b: readonly number[]): number => a.reduce((most, v, i) => Math.max(most, Math.abs(v - b[i]!)), a.length === b.length ? 0 : Infinity);

it.each(Object.keys(REST))("seki %s: as before every bone of her clips showed", async (name) => {
  const [now, before] = [await played("seki", REST[name]!), await played("seki", REST[name]!, false)];
  expect(now.full).toBe(true);
  expect(apart(now.bones, before.bones)).toBe(0);
});

it.each(Object.keys(CLIPS))("seki %s: not as before", async (name) => {
  expect(apart((await played("seki", CLIPS[name]!)).bones, (await played("seki", CLIPS[name]!, false)).bones)).toBeGreaterThan(0.01);
});

it.each(["kaito", "ume", "mei", "ganger"])("%s: they show in a gait and on the way up, not standing", async (who) => {
  for (const name of ["walking", "running", "knocked down and up"]) {
    const { full, shown } = await played(who, CLIPS[name]!);
    expect(full, name).toBe(true);
    expect(shown, name).toBeGreaterThan(0.9);
  }
  expect((await played(who, REST.standing!)).shown).toBe(0);
});

it("hina, a child: none of them shows", async () => {
  for (const [name, play] of Object.entries(CLIPS)) {
    const { full, shown } = await played("hina", play);
    expect([full, shown], name).toEqual([false, 0]);
  }
});
