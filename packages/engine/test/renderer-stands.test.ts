import type { EffectDescriptor, EntityId, Transform } from "@seki/core";
import { describe, expect, it, vi } from "vitest";
import type { BabylonRenderer } from "../src/renderer/babylon-renderer";
import type { GameplayFxEvent } from "../src/renderer/screen-fx";
import type { Stage } from "../src/renderer/stage";
import { nullRenderer } from "./fixtures/null-renderer";

/*
 * G-1941: the game stands (a pause, a menu that stands the clock) and the renderer's frames go on with the world's clock
 * at nothing: the people, the cars, the camera and the fight's effects are drawn the same frame after frame, a sniper's
 * laser among them, and go on from there. The lights and the weather keep the frame's clock.
 */

const DT = 1 / 60;
const SEKI = 7_340_033 as EntityId;
const GANGER = (SEKI + 1) as EntityId;
const chest = { x: 0, y: 1.2, z: 1 };
const at = (x: number, speed = 0): Transform => ({ position: { x, y: 0, z: 0 }, yaw: 0, pitch: 0, speed });

/** What is drawn: every mesh where it is and how much of it, the camera, the grade, the flash and the passes' numbers. */
const picture = (r: BabylonRenderer) => {
  const { scene } = (r as unknown as { stage: Stage }).stage;
  const { camera } = r.rig;
  const { imageProcessing, chromaticAberration } = r.grading.pipeline;
  const { fx } = r.effects as unknown as { fx: { uniforms: object } };
  return {
    meshes: Object.fromEntries(scene.meshes.filter((m) => m.isEnabled()).map((m) => [`${m.name} ${m.uniqueId}`, [m.visibility, ...m.computeWorldMatrix(true).asArray()]])),
    camera: [camera.position.asArray(), camera.rotation.asArray(), camera.fov],
    grade: [imageProcessing.exposure, chromaticAberration.aberrationAmount, r.speedLines.intensity],
    flash: { ...(r.materials as unknown as { look: { flash: { x: number; w: number } } }).look.flash },
    fx: { ...fx.uniforms },
  };
};

/** She sprints with the camera on her, a ganger walks, a passer-by and a car go by. */
const street = (): BabylonRenderer => {
  const r = nullRenderer();
  r.spawn(SEKI, { kind: "heroine" }, at(0, 5.95));
  r.spawn(GANGER, { kind: "enemy", preset: "ganger" }, at(5, 1.4));
  r.spawn((SEKI + 2) as EntityId, { kind: "crowd", look: 3, umbrella: true }, at(3, 1.2));
  r.spawn((SEKI + 3) as EntityId, { kind: "vehicle", model: "sedan", tint: 1 }, at(8, 10));
  r.attachCamera(SEKI);
  for (let i = 0; i < 20; i++) r.frame(DT);
  return r;
};

const EFFECTS: readonly EffectDescriptor[] = [
  { kind: "muzzle-flash", shooterId: GANGER, from: chest, to: { x: 0, y: 1, z: 9 } },
  { kind: "hit-spark", at: chest, critical: true },
  { kind: "memory-glitch" },
  { kind: "overdrive", active: true },
  { kind: "heal" },
  { kind: "heat", level: 3, searching: false },
  { kind: "laser", shooterId: GANGER, targetId: SEKI, duration: 0.5 },
  { kind: "explosion", at: chest, radius: 5 },
  { kind: "melee", entityId: SEKI, strike: 1, windup: 0.2, recovery: 0.3 },
  { kind: "reload", entityId: SEKI, duration: 1.5 },
  { kind: "stagger", entityId: GANGER, duration: 0.6 },
];
const MOMENTS: readonly GameplayFxEvent[] = [
  { kind: "player-hurt", amount: 40 },
  { kind: "dash", entityId: SEKI, at: chest, air: true },
  { kind: "reflect", defenderId: SEKI, at: chest, to: { x: 0, y: 1, z: 9 } },
];

describe("the renderer's frames while the game stands (G-1941)", () => {
  const starts: [string, (r: BabylonRenderer) => void][] = [
    ["nothing", () => {}],
    ...EFFECTS.map((e): [string, (r: BabylonRenderer) => void] => [e.kind, (r) => r.playEffect(e)]),
    ...MOMENTS.map((e): [string, (r: BabylonRenderer) => void] => [e.kind, (r) => r.effects.gameplayFx(e)]),
  ];

  it.each(starts)("draw the same picture for a second and a half with %s under way, and go on from it", (_, start) => {
    const r = street();
    start(r);
    r.frame(DT);
    r.frame(DT, 0, 0);
    const stood = picture(r);
    for (let i = 0; i < 90; i++) {
      r.frame(DT, 0, 0);
      if (i % 30 === 0) expect(picture(r)).toEqual(stood);
    }
    expect(picture(r)).toEqual(stood);
    r.frame(DT);
    expect(picture(r)).not.toEqual(stood);
  });

  it("keeps a sniper's laser through a pause longer than its aim, and ends it by the game's clock", () => {
    const r = street();
    const { lasers } = r.effects as unknown as { lasers: { count: number } };
    r.playEffect({ kind: "laser", shooterId: GANGER, targetId: SEKI, duration: 0.5 });
    for (let i = 0; i < 120; i++) r.frame(DT, 0, 0);
    expect(lasers.count).toBe(1);
    for (let i = 0; i < 28; i++) r.frame(DT);
    expect(lasers.count).toBe(1);
    for (let i = 0; i < 4; i++) r.frame(DT);
    expect(lasers.count).toBe(0);
  });

  it("gives the drones, the metro, the car park and the camera the world's clock, the lights and the sky the frame's", () => {
    const r = street();
    const parts = r as unknown as Record<"drones" | "metro" | "rig" | "atmosphere" | "signage", { update(...a: unknown[]): void }> & { alchemia: { parking: { update(...a: unknown[]): void } } };
    const world = { drones: vi.spyOn(parts.drones, "update"), metro: vi.spyOn(parts.metro, "update"), parking: vi.spyOn(parts.alchemia.parking, "update") };
    const rig = vi.spyOn(parts.rig, "update");
    const frame = { sky: vi.spyOn(parts.atmosphere, "update"), signs: vi.spyOn(parts.signage, "update") };
    r.frame(DT, 0, 0.25);
    for (const [name, spy] of Object.entries(world)) expect(spy.mock.calls[0]![0], name).toBe(0.25);
    expect(rig.mock.calls[0]![1]).toBe(0.25);
    for (const [name, spy] of Object.entries(frame)) expect(spy.mock.calls[0]![0], name).toBe(DT);
  });

  it("fits the view to a window resized while the game stands", () => {
    const r = street();
    r.frame(DT, 0, 0);
    const { fov } = r.rig.camera;
    const { engine } = (r as unknown as { stage: Stage }).stage;
    vi.spyOn(engine, "getAspectRatio").mockReturnValue(0.6);
    r.frame(DT, 0, 0);
    expect(Math.abs(r.rig.camera.fov - fov)).toBeGreaterThan(0.1);
  });
});
