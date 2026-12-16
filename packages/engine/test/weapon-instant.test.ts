import { describe, expect, it } from "vitest";
import type { CameraRig } from "../src/camera/camera-rig";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import type { CharacterRig } from "../src/renderer/character-rig";
import { nullRenderer } from "./fixtures/null-renderer";

/*
 * G-1324: a character brought in (a load, off the metro) gets its weapon's state with `instant`, and
 * the picture takes it at once: no holstering over DRAW_SECONDS as she steps off the train. A weapon
 * put away or drawn by the player keeps its animation.
 */

const at = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };
type Inside = { characters: { rigOf(id: number): CharacterRig | null }; rig: CameraRig };
const parts = (r: BabylonRenderer) => r as unknown as Inside;
/** The FPP viewmodel's share drawn, 0..1. */
const viewDraw = (r: BabylonRenderer): number => (parts(r).rig as unknown as { draw: number }).draw;

const holstered = (instant: boolean) => {
  const renderer = nullRenderer();
  renderer.spawn(1, { kind: "heroine" }, at);
  renderer.attachCamera(1);
  renderer.frame(1 / 60);
  renderer.playEffect({ kind: "weapon", entityId: 1, drawn: false, ...(instant ? { instant: true } : {}) });
  renderer.frame(1 / 60);
  return { rig: parts(renderer).characters.rigOf(1)!.drawn, view: viewDraw(renderer) };
};

/** Seki before Kaito's pistol: nothing in any slot, holstered false, so the effect says drawn. */
const emptyHanded = () => {
  const renderer = nullRenderer();
  renderer.spawn(1, { kind: "heroine" }, at);
  renderer.setAppearance(1, { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: {}, implants: [] });
  renderer.attachCamera(1);
  for (let i = 0; i < 60; i++) renderer.frame(1 / 60);
  renderer.playEffect({ kind: "weapon", entityId: 1, drawn: true, instant: true });
  renderer.frame(1 / 60);
  return { rig: parts(renderer).characters.rigOf(1)!.drawn, view: viewDraw(renderer) };
};

describe("G-1324: the weapon's state of a character brought in, at once", () => {
  it("instant goes to what the frame would ease to: an empty hand draws nothing, not even for a frame", () => {
    expect(emptyHanded()).toEqual({ rig: 0, view: 0 });
  });

  it("instant: put away in the next frame, on the rig and in the FPP view", () => {
    expect(holstered(true)).toEqual({ rig: 0, view: 0 });
  });

  it("the player's own holster still eases", () => {
    const { rig, view } = holstered(false);
    expect(rig).toBeGreaterThan(0.5);
    expect(view).toBeGreaterThan(0.5);
  });
});
