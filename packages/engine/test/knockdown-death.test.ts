import { MELEE_KNOCKDOWN, type Transform } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, type TransformNode, Vector3 } from "../src/babylon";
import type { CameraRig } from "../src/camera/camera-rig";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import type { CharacterRig } from "../src/renderer/character-rig";
import { CharacterViews } from "../src/renderer/character-views";
import { startStagger } from "../src/renderer/characters";
import { type Plan, planThrow, struckTransform } from "./struck-plan";

/*
 * Killed with a blow's knockdown on (G-1366): by a car's throw the body lies on its ragdoll and
 * nothing of the knockdown comes back over it; by the very blow that knocks down it dies as from
 * standing, however long the frame.
 */

const HER = 1;
const NPC = 9;
const DT = 1 / 30;
const STANDING: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };

const views = (): CharacterViews => {
  const scene = new Scene(new NullEngine());
  const v = new CharacterViews({
    scene,
    materials: new ToonMaterials(scene),
    shadow: { addCaster: () => undefined } as unknown as MoonShadow,
    camera: { camera: { position: new Vector3(0, 4, -6) } } as unknown as CameraRig,
    cameraTarget: () => HER,
    lift: () => 0,
    ragdolls: { ground: () => 0 },
  });
  v.spawn(HER, { kind: "heroine" }, { ...STANDING, position: { x: 3, y: 0, z: 0 } });
  v.spawn(NPC, { kind: "npc", preset: "civilian", look: 3 }, STANDING);
  for (let i = 0; i < 20; i++) v.update(DT);
  return v;
};
const jointsOf = (r: CharacterRig): TransformNode[] => [r.head, r.kneeL, r.kneeR, r.elbowL, r.elbowR, r.wristL, r.wristR];
const placesOf = (r: CharacterRig): Vector3[] => {
  r.root.computeWorldMatrix(true);
  return jointsOf(r).map((n) => n.computeWorldMatrix(true).getTranslation().clone());
};
const apart = (a: readonly Vector3[], b: readonly Vector3[]): number => Math.max(...a.map((p, i) => Vector3.Distance(p, b[i]!)));

describe("killed by a car while knocked down (G-1366 point 3)", () => {
  /** Thrown and killed `after` seconds into the knockdown (null: standing) or `up`, into getting up woken, then lying for 4 s. */
  const killed = (plan: Plan, after: number | null, up = false): { readonly v: CharacterViews; readonly rig: CharacterRig; readonly heads: number[]; readonly at: Transform } => {
    const v = views();
    const rig = v.rigOf(NPC)!;
    if (up) {
      v.move(NPC, { ...STANDING, unconscious: true });
      for (let i = 0; i < 45; i++) v.update(DT);
      v.move(NPC, STANDING);
    } else if (after !== null) startStagger(rig, MELEE_KNOCKDOWN);
    for (let t = 0; t < (after ?? 0.5); t += DT) v.update(DT);
    let t = 0;
    for (; t < 0.3; t += DT) {
      v.move(NPC, struckTransform(plan, t));
      v.update(DT);
    }
    const heads: number[] = [];
    let at = STANDING;
    for (; t < 5; t += DT) {
      v.move(NPC, (at = { ...struckTransform(plan, Math.min(t, plan.rest.t)), dead: true }));
      v.update(DT);
      heads.push(placesOf(rig)[0]!.y);
    }
    return { v, rig, heads, at };
  };

  it.each([0.6, 1.8, 3.5])("knocked down %s s before, it comes to rest on its ragdoll and stays there", (after) => {
    const { v, rig, heads } = killed(planThrow({ speed: 14 }), after);
    expect(heads.at(-1)!).toBeLessThan(0.4);
    const lying = placesOf(rig);
    for (let i = 0; i < 90; i++) v.update(DT);
    expect(apart(placesOf(rig), lying)).toBeLessThan(0.02);
  });

  it("woken and almost up, it lies on its ragdoll as one killed standing, and does not sink back to its knees (G-2237)", () => {
    const plan = planThrow({ speed: 14 });
    const [up, stood] = [killed(plan, 2, true), killed(plan, null)];
    expect(apart(placesOf(up.rig), placesOf(stood.rig))).toBeLessThan(0.2);
    // The throw is over and told of no more: it stays on its ragdoll.
    const { struck: _struck, car: _car, ...rest } = up.at;
    const lying = placesOf(up.rig);
    up.v.move(NPC, rest);
    for (let i = 0; i < 45; i++) up.v.update(DT);
    expect(apart(placesOf(up.rig), lying)).toBeLessThan(0.02);
  });

  it("picked up after, it goes onto her shoulder as one killed standing: no pose of the knockdown comes back", () => {
    const plan = planThrow({ speed: 14 });
    const [down, stood] = [killed(plan, 1.2), killed(plan, null)];
    for (let i = 0; i < 40; i++) {
      for (const { v, at } of [down, stood]) {
        const { struck: _struck, car: _car, ...rest } = at;
        v.move(NPC, { ...rest, position: { x: 3, y: 0, z: 0 }, unconscious: true });
        v.update(DT);
      }
      // The two lay a little apart: the ragdoll took one over bent, the other upright.
      expect(apart(placesOf(down.rig), placesOf(stood.rig)), `frame ${i}`).toBeLessThan(0.2);
    }
  });
});

describe("killed by the blow that knocks down (G-1366 point 4)", () => {
  /** Knocked down (or only standing), seen alive for `seen` s after the blow, killed; then one frame of `long` s and its joints a moment on. */
  const died = (knocked: boolean, seen: number, long: number): Vector3[] => {
    const v = views();
    const rig = v.rigOf(NPC)!;
    if (knocked) startStagger(rig, MELEE_KNOCKDOWN);
    for (let i = 0; i < Math.round(seen * 60); i++) v.update(1 / 60);
    v.move(NPC, { ...STANDING, dead: true });
    v.update(long);
    for (let i = 0; i < 6; i++) v.update(DT);
    return placesOf(rig);
  };

  it.each([1 / 60, 0.13, 0.25])("falls by the death clip from its first frame, one of %s s", (long) => {
    expect(apart(died(true, 0, long), died(false, 0, long))).toBeLessThan(0.02);
  });

  it("got up from one knockdown and killed by the blow of the next, it falls by the death clip too", () => {
    const again = (knocked: boolean): Vector3[] => {
      const v = views();
      const rig = v.rigOf(NPC)!;
      if (knocked) startStagger(rig, MELEE_KNOCKDOWN);
      // Up again and settled in its stance before the next blow.
      for (let i = 0; i < Math.round((MELEE_KNOCKDOWN + 3) * 30); i++) v.update(DT);
      if (knocked) startStagger(rig, MELEE_KNOCKDOWN);
      v.move(NPC, { ...STANDING, dead: true });
      v.update(0.13);
      for (let i = 0; i < 6; i++) v.update(DT);
      return placesOf(rig);
    };
    expect(apart(again(true), again(false))).toBeLessThan(0.02);
  });

  it("knocked out, woken and up again, it falls by the death clip too, not as one still getting up (G-2237)", () => {
    const later = (out: boolean): Vector3[] => {
      const v = views();
      v.move(NPC, { ...STANDING, unconscious: out });
      for (let i = 0; i < 45; i++) v.update(DT);
      v.move(NPC, STANDING);
      // Up in 3 s and settled in its stance.
      for (let i = 0; i < 180; i++) v.update(DT);
      v.move(NPC, { ...STANDING, dead: true });
      for (let i = 0; i < 12; i++) v.update(DT);
      return placesOf(v.rigOf(NPC)!);
    };
    expect(apart(later(true), later(false))).toBeLessThan(0.02);
  });

  it("seen in the knockdown under 0.12 s it dies by the clip, past it it settles from where it was", () => {
    // Down only just: the clip begins from the stance, whose hands the stagger moved a little.
    expect(apart(died(true, 0.1, 0.1), died(false, 0.1, 0.1))).toBeLessThan(0.1);
    expect(apart(died(true, 0.15, 1 / 60), died(false, 0.15, 1 / 60))).toBeGreaterThan(0.3);
  });
});
