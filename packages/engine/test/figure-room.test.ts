import type { ActivityId, EntityId, Transform } from "@seki/core";
import { afterEach, expect, it, vi } from "vitest";
import type { Mesh } from "../src/babylon";
import { stepRoom } from "../src/renderer/figure-room";
import { raiseWeapon, startReload, startStagger, startSwing } from "../src/renderer/characters";
import type { CharacterRig } from "../src/renderer/character-rig";
import { DT } from "./arm-scene";
import { STAND, fingerStage } from "./finger-measure";
import { planThrow, struckTransform } from "./struck-plan";

/**
 * When a figure's meshes have the wide room for its poses (G-2131): in the frame a move that needs it begins, till two
 * seconds after it ends. The boxes themselves are `model-bounds-poses.test.ts`'s; here figures built of parts stand for all.
 */

const ID = 7 as EntityId;
let stage: ReturnType<typeof fingerStage> | null = null;
afterEach(() => {
  stage?.scene.getEngine().dispose();
  stage = null;
  vi.unstubAllGlobals();
});

type Weapon = "pistol" | "baton" | "fists" | null;
/** A ganger with a weapon in hand, standing; `frame` has him do something for one, `wide` tells his room. */
const ganger = (weapon: Weapon, followed = false) => {
  stage = fingerStage(() => (followed ? ID : 999) as EntityId, {});
  const { views, acts } = stage;
  views.spawn(ID, { kind: "enemy" } as never, STAND);
  const melee = weapon === "baton" || weapon === "fists";
  views.setAppearance(ID, { weapons: { primary: null, secondary: weapon === "pistol" ? "pistol" : null, melee: weapon === "baton" ? "baton" : null, active: melee ? "melee" : "secondary" }, garments: {}, implants: [] });
  const rig = views.rigOf(ID)!;
  const mesh = rig.meshes.find((m) => m.skeleton)! as Mesh;
  const across = (): number => mesh.getBoundingInfo().maximum.x - mesh.getBoundingInfo().minimum.x;
  const most = across();
  const frame = (t: Partial<Transform> = {}, activity: ActivityId | null = null): void => {
    if (acts.activityOf(ID) !== activity) acts.set(ID, activity);
    views.move(ID, { ...STAND, ...t });
    views.update(DT);
  };
  const go = (seconds: number, t?: Partial<Transform>): void => {
    for (let i = 0; i < Math.round(seconds / DT); i++) frame(t);
  };
  return { rig, views, frame, go, wide: (): boolean => across() > most - 1 };
};

interface Move {
  readonly weapon?: Weapon;
  readonly begin?: (rig: CharacterRig) => void;
  readonly t?: Partial<Transform>;
}

const AT = { x: 0, y: 0, z: 0 };
const HIT = struckTransform(planThrow({ speed: 16 }), 0.5);
const MOVES: Record<string, Move> = {
  crouching: { t: { crouch: 0.05 } },
  "at a car": { t: { car: { act: "enter", t: 0.5, yaw: 0, seat: AT, floor: 0 } } },
  "struck by a car": { t: { struck: HIT.struck! } },
  "in a grab": { t: { grab: "hold" } },
  dodging: { t: { moves: { dodge: { t: 0.1, side: 1 } } } },
  "in a roll": { t: { moves: { roll: 0.1 } } },
  "in cover": { t: { cover: { amount: 1, lateral: 0, low: false } } },
  "off a ladder": { t: { ladderOut: { kind: "off", t: 0.1 } } },
  "on a ladder": { t: { climb: 0 } },
  "in the air": { t: { air: 3 } },
  "knocked out": { t: { unconscious: true } },
  hurt: { t: { hurt: 1 } },
  kicking: { weapon: "baton", begin: (rig) => startSwing(rig, 0, 0.3, 0.4) },
  staggering: { begin: (rig) => startStagger(rig, 0.5) },
  hit: { begin: (rig) => (rig.flinch = 1) },
  "taking aim": { weapon: "pistol", begin: raiseWeapon },
  reloading: { weapon: "pistol", begin: (rig) => startReload(rig, 1) },
  "on guard": { weapon: "baton", t: { guard: 1 } },
};

it.each(Object.entries(MOVES))("%s, a figure has the wide room at once", (_, { weapon = null, begin, t }) => {
  const him = ganger(weapon);
  him.go(2.5);
  expect(him.wide()).toBe(false);
  begin?.(him.rig);
  him.frame(t);
  expect(him.wide()).toBe(true);
});

it.each([
  ["standing", null, {}],
  ["walking with a gun carried low", "pistol", { speed: 1.4 }],
  ["running with a baton", "baton", { speed: 6 }],
] as const)("%s, and then sitting or smoking, it has the easy one", (_, weapon, t) => {
  const him = ganger(weapon);
  him.go(0.5, t);
  expect(him.wide()).toBe(false);
  for (const at of ["sit", "smoke"] as const) him.frame({}, at);
  expect(him.wide()).toBe(false);
});

it("has the wide room with its bare fists up, and with its hands full of a body", () => {
  const boxer = ganger("fists");
  boxer.go(0.5);
  expect(boxer.wide()).toBe(true);
  stage!.scene.getEngine().dispose();
  const holder = ganger(null, true);
  holder.go(0.5);
  expect(holder.wide()).toBe(false);
  // What `CharacterViews.update` tells of the one it follows with a body on the shoulder.
  holder.rig.handsBusy = true;
  stepRoom(holder.rig, STAND, undefined, DT);
  expect(holder.wide()).toBe(true);
});

it("takes a hit all but faded for none, one still seen for a hit", () => {
  const him = ganger(null);
  him.go(0.5);
  for (const [flinch, wide] of [[0.008, false], [0.02, true]] as const) {
    him.rig.flinch = flinch;
    stepRoom(him.rig, STAND, undefined, DT);
    expect(him.wide()).toBe(wide);
  }
});

it("keeps the wide room for the two seconds the pose takes to ease back, from the last frame of the move", () => {
  const him = ganger(null);
  for (let i = 0; i < 3; i++) {
    him.go(1.5);
    him.frame({ crouch: 1 });
  }
  him.go(1.9);
  expect(him.wide()).toBe(true);
  him.go(0.2);
  expect(him.wide()).toBe(false);
});

it.each([
  ["kept as a body", (him: ReturnType<typeof ganger>) => him.views.move(ID, { ...STAND, unconscious: true, dead: true })],
  ["gone from the simulation", (him: ReturnType<typeof ganger>) => him.views.despawn(ID, true)],
])("killed on its feet, %s, it falls in the wide room and lies in it", (_, kill) => {
  const him = ganger(null);
  him.go(0.5);
  expect(him.wide()).toBe(false);
  kill(him);
  for (let i = 0; i < 90; i++) {
    him.views.update(DT);
    expect(him.wide()).toBe(true);
  }
});
