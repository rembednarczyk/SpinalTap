import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { type AbstractMesh, MeshBuilder, Scene } from "../src/babylon";
import { wallProbe } from "../src/renderer/wall-probe";

/** G-458: the walls round a lying body are the scene's blockers and the simulation's ray, the nearer of the two. */

const setup = () => {
  const scene = new Scene(new NullEngine());
  // A blocker box whose near face is 2 m ahead (+Z) of the origin, and a box nobody counts as a wall 1 m ahead.
  const wall = MeshBuilder.CreateBox("wall", { size: 1 }, scene);
  wall.position.set(0, 0.5, 2.5);
  const prop = MeshBuilder.CreateBox("prop", { size: 1 }, scene);
  prop.position.set(0, 0.5, -1.5);
  for (const m of [wall, prop]) m.computeWorldMatrix(true);
  const blockers = new Set<AbstractMesh>([wall]);
  return { scene, isBlocker: (m: AbstractMesh) => blockers.has(m) };
};

const O = { x: 0, y: 0.3, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };
const BACK = { x: 0, y: 0, z: -1 };

describe("wall probe (G-458)", () => {
  it("takes the nearer of the scene's blocker and the simulation's ray", () => {
    const { scene, isBlocker } = setup();
    expect(wallProbe(scene, isBlocker, () => () => 3)(O, AHEAD, 4)).toBeCloseTo(2, 3);
    expect(wallProbe(scene, isBlocker, () => () => 1.2)(O, AHEAD, 4)).toBeCloseTo(1.2, 6);
  });

  it("takes either alone, and null from neither (meshes that are no blockers do not count)", () => {
    const { scene, isBlocker } = setup();
    expect(wallProbe(scene, isBlocker, () => null)(O, AHEAD, 4)).toBeCloseTo(2, 3);
    expect(wallProbe(scene, isBlocker, () => () => null)(O, AHEAD, 1.5)).toBeNull();
    expect(wallProbe(scene, isBlocker, () => () => 0.8)(O, BACK, 4)).toBeCloseTo(0.8, 6);
    expect(wallProbe(scene, isBlocker, () => () => null)(O, BACK, 4)).toBeNull();
  });

  it("looks the blockers out of the scene once for the rays round one place, again for one further off and in the next frame", () => {
    const { scene, isBlocker } = setup();
    let asked = 0;
    const probe = wallProbe(scene, (m) => (asked++, isBlocker(m)), () => null);
    const scan = scene.meshes.length;
    for (let i = 0; i < 24; i++) probe({ x: 0, y: 0.3, z: (i % 2) * 0.4 }, i % 2 ? AHEAD : BACK, 1.8);
    expect(asked).toBe(scan);
    expect(probe({ x: 0, y: 0.3, z: 1 }, AHEAD, 2.9)).toBeCloseTo(1, 3);
    expect(asked).toBe(scan);
    probe({ x: 0, y: 0.3, z: 5 }, AHEAD, 1.8);
    expect(asked).toBe(2 * scan);
    // A wall 30 m off, from close by it and with a long ray from here.
    const far = MeshBuilder.CreateBox("wall", { size: 1 }, scene);
    far.position.set(30, 0.5, 0);
    far.computeWorldMatrix(true);
    const both = wallProbe(scene, (m) => isBlocker(m) || m === far, () => null);
    expect(both(O, AHEAD, 1.8)).toBeNull();
    expect(both({ x: 28, y: 0.3, z: 0 }, { x: 1, y: 0, z: 0 }, 1.8)).toBeCloseTo(1.5, 3);
    expect(both(O, { x: 1, y: 0, z: 0 }, 60)).toBeCloseTo(29.5, 3);
    // A ray longer than 4 m keeps nothing for the rest, one of 4 m does.
    let tried = 0;
    const counted = wallProbe(scene, (m) => (tried++, isBlocker(m)), () => null);
    const all = scene.meshes.length;
    const DOWN = { x: 0, y: -1, z: 0 };
    counted(O, DOWN, 4.1);
    counted(O, AHEAD, 1.8);
    expect(tried).toBe(2 * all);
    counted(O, DOWN, 60);
    counted(O, AHEAD, 1.8);
    expect(tried).toBe(3 * all);
    const fresh = wallProbe(scene, (m) => (tried++, isBlocker(m)), () => null);
    tried = 0;
    fresh(O, DOWN, 4);
    fresh(O, AHEAD, 1.8);
    expect(tried).toBe(all);
    // Moved since: the frame's own list goes with the frame.
    far.position.z = 5;
    far.computeWorldMatrix(true);
    (scene as unknown as { _frameId: number })._frameId++;
    expect(both(O, { x: 1, y: 0, z: 0 }, 60)).toBeNull();
  });
});
