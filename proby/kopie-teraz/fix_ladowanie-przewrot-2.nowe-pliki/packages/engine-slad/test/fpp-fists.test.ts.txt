import type { AppearanceDescriptor, Transform } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { Scene, type TransformNode, Vector3 } from "../src/babylon";
import { CameraRig } from "../src/camera/camera-rig";
import { PARRY_VIEW, fistsInView } from "../src/camera/view-fists";
import { ViewMelee } from "../src/camera/view-melee";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterKit } from "../src/renderer/character-kit";
import { buildHeroine } from "../src/renderer/characters";
import { type CharacterModelManifest, ModelLibrary } from "../src/renderer/model-library";
import { disposeModelScenes, readModelFile, serveModels } from "./game-models";

/**
 * Bare fists in first person (ADR-0125 etap 3, the user's decision of 17.12: "razem z etapem 3"):
 * before it the punch was heard in the default FPP but not seen. Up in the fight both of her fists
 * show in the frame, the guard raises them before the face, and each strike of the combo throws a
 * fist out when the simulation lands it: the left jab, the right cross, the right hook across.
 */

const manifest = JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest;
const heroine = manifest.heroine!;

/** Slot 3 with no weapon in it, active: bare fists (ADR-0125 p. 1). */
const FISTS: AppearanceDescriptor = { weapons: { primary: "rifle", secondary: "pistol", melee: null, active: "melee" }, garments: {}, implants: [] };
const standing: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };

afterAll(disposeModelScenes);
// The shared worker runs other files after this one: the game's files served from disk must not stay `fetch` for them (data URLs).
afterEach(() => vi.unstubAllGlobals());

const setup = async (size: readonly [number, number]) => {
  serveModels();
  const scene = new Scene(new NullEngine({ renderWidth: size[0], renderHeight: size[1], textureSize: 256, deterministicLockstep: false, lockstepMaxSteps: 1 }));
  const materials = new ToonMaterials(scene);
  const camera = new CameraRig(scene, materials, () => false);
  const library = new ModelLibrary(scene, materials);
  const kit = new CharacterKit({ scene, materials, shadow: { addCaster: () => {} } as unknown as MoonShadow, camera, cameraTarget: () => 1, library });
  await library.preload(heroine);
  kit.setViewArms(heroine);
  kit.arm(1, buildHeroine(scene, materials, "hero"), "hero", FISTS);
  const step = (target: Transform = standing, seconds = 0.6, dt = 0.02) => {
    for (let t = 0; t < seconds - 1e-9; t += dt) camera.update(target, dt);
  };
  await vi.waitFor(() => {
    step(standing, 0.05);
    expect(kit.hands.drawn.length).toBeGreaterThan(0);
  }, 8_000);
  /** A bone of `side`'s hand in the camera's frame. */
  const at = (side: "r" | "l", name = "Middle1"): Vector3 => {
    const hand = kit.hands.handBone(side)!;
    for (const n of hand.getDescendants(false) as TransformNode[]) n.computeWorldMatrix(true);
    const b = (hand.getDescendants(false) as TransformNode[]).find((n) => n.name.endsWith(name))!;
    return Vector3.TransformCoordinates(b.getAbsolutePosition(), camera.camera.getWorldMatrix().clone().invert());
  };
  const inFrame = (p: Vector3): boolean => {
    const tan = Math.tan(camera.camera.fov / 2);
    return p.z > 0 && p.y / p.z > -tan && p.y / p.z < tan && Math.abs(p.x / p.z) < tan * (size[0] / size[1]);
  };
  /**
   * Over every bone of both hands: the nearest to the crosshair, on the screen in halves of the
   * frame's height, and the nearest to the eye along the view (m).
   */
  const clearance = (): { readonly centre: number; readonly near: number } => {
    const inv = camera.camera.getWorldMatrix().clone().invert();
    const tan = Math.tan(camera.camera.fov / 2);
    let centre = Infinity;
    let near = Infinity;
    for (const side of ["r", "l"] as const) {
      const hand = kit.hands.handBone(side)!;
      for (const n of [hand, ...(hand.getDescendants(false) as TransformNode[])]) {
        const p = Vector3.TransformCoordinates(n.computeWorldMatrix(true).getTranslation(), inv);
        near = Math.min(near, p.z);
        if (p.z > 0) centre = Math.min(centre, Math.hypot(p.x / p.z, p.y / p.z) / tan);
      }
    }
    return { centre, near };
  };
  return { scene, camera, kit, step, at, inFrame, clearance };
};

describe("bare fists in FPP (ADR-0125 etap 3)", () => {
  it.each([
    ["desktop", [1280, 720]],
    ["phone", [844, 390]],
  ] as const)("%s: both fists show up in the fight, nothing in them; the guard raises them before the face", async (_, size) => {
    const { scene, camera, kit, step, at, inFrame, clearance } = await setup(size);
    // The fists leave the crosshair free (a quarter of the frame's half height round it) and stay
    // off the near plane, in the stance and in the guard (the verifier's measure: 0.29-0.47, z >= 0.098).
    const clear = (pose: string) => {
      const c = clearance();
      expect(c.centre, `${pose}: a hand over the crosshair`).toBeGreaterThanOrEqual(0.25);
      expect(c.near, `${pose}: a hand at the near plane`).toBeGreaterThanOrEqual(0.04);
    };
    step();
    expect(kit.hands.drawn.every((m) => m.isEnabled())).toBe(true);
    // No gun and no melee weapon in the view, nor their stand-ins.
    expect(camera.weaponMount.isEnabled()).toBe(false);
    expect(camera.meleeMount.isEnabled()).toBe(false);
    expect(scene.getMeshByName("vm-sleeve")!.isEnabled()).toBe(false);
    for (const side of ["r", "l"] as const) for (const n of ["Middle1", "Little1", "Index1"]) expect(inFrame(at(side, n)), `${side} ${n} in the frame`).toBe(true);
    // Right fist right of the middle, left fist left.
    expect(at("r").x).toBeGreaterThan(0.04);
    expect(at("l").x).toBeLessThan(-0.04);
    clear("stance");
    const low = at("r");
    step({ ...standing, guard: 1 });
    const up = at("r");
    expect(up.y).toBeGreaterThan(low.y + 0.03);
    expect(up.z).toBeLessThan(low.z);
    for (const side of ["r", "l"] as const) expect(inFrame(at(side)), `${side} guarded in the frame`).toBe(true);
    clear("guard");
  });

  it("each strike throws its fist when the blow lands: the left jab, the right cross, the right hook across the middle", async () => {
    const { camera, step, at } = await setup([1280, 720]);
    step();
    const rest = { r: at("r"), l: at("l") };
    const strikes = [
      // strike, windup, the fist that goes, the one that stays
      [0, 0.12, "l", "r"],
      [1, 0.12, "r", "l"],
      [2, 0.3, "r", "l"],
    ] as const;
    for (const [strike, windup, goes, stays] of strikes) {
      camera.startSwing(strike, windup, 0.25);
      // Just after the landing (the strike crosses the front at the windup's end).
      step(standing, windup + 0.04, 0.01);
      const out = at(goes);
      expect(out.z, `strike ${strike}: ${goes} reaches out`).toBeGreaterThan(rest[goes].z + (strike === 2 ? 0.05 : 0.15));
      expect(Vector3.Distance(at(stays), rest[stays]), `strike ${strike}: ${stays} stays`).toBeLessThan(0.01);
      // The hook swings from the right across the middle.
      if (strike === 2) expect(out.x).toBeLessThan(rest.r.x - 0.12);
      step(standing, 0.6);
      expect(Vector3.Distance(at(goes), rest[goes]), `strike ${strike}: back in the stance`).toBeLessThan(0.01);
    }
  });

  it("neutral fists (no fight, ADR-0125 p. 3a) leave the view; the fight brings them back", async () => {
    const { camera, kit, step } = await setup([1280, 720]);
    camera.setWeaponDrawn(false);
    step();
    expect(kit.hands.drawn.some((m) => m.isEnabled())).toBe(false);
    camera.setWeaponDrawn(true, true);
    step(standing, 0.05);
    expect(kit.hands.drawn.every((m) => m.isEnabled())).toBe(true);
  });
});

describe("fistsInView", () => {
  const origin = new Vector3(0, -0.2, 0.4);
  it("the guard draws the fists together; a punch turns the fist palm down at full reach", () => {
    const apart = fistsInView(origin, 0, null);
    const together = fistsInView(origin, 1, null);
    expect(together.right.at.x - together.left.at.x).toBeLessThan((apart.right.at.x - apart.left.at.x) * 0.7);
    const out = fistsInView(origin, 0, { strike: 1, elapsed: 0.2, windup: 0.12, recovery: 0.25 });
    expect(out.right.palm.y).toBeLessThan(-0.8);
    expect(out.right.fore.z).toBeGreaterThan(0.9);
    expect(apart.right.palm.x).toBeLessThan(-0.9);
  });

  it("a parry sweeps the left forearm out, palm out, and brings it back (ADR-0125 etap 3b)", () => {
    const rest = fistsInView(origin, 1, null);
    const out = fistsInView(origin, 1, null, PARRY_VIEW[1]);
    expect(out.left.at.x).toBeLessThan(rest.left.at.x - 0.1);
    expect(out.left.palm.x).toBeLessThan(-0.5);
    expect(out.left.fore.y).toBeGreaterThan(0.75);
    expect(out.right.at.equalsWithEpsilon(rest.right.at, 1e-9)).toBe(true);
    const back = fistsInView(origin, 1, null, PARRY_VIEW[2]);
    expect(back.left.at.equalsWithEpsilon(rest.left.at, 1e-9)).toBe(true);
    // The view's own clock: the parry shows only with bare fists in hand, and ends.
    const view = new ViewMelee();
    view.held = view.fists = true;
    view.parry();
    view.step(0, PARRY_VIEW[1]);
    expect(view.fistsAt(origin)!.left.at.x).toBeLessThan(fistsInView(origin, 0, null).left.at.x - 0.1);
    view.step(0, PARRY_VIEW[2]);
    expect(view.fistsAt(origin)!.left.at.x).toBeCloseTo(fistsInView(origin, 0, null).left.at.x, 9);
  });
});
