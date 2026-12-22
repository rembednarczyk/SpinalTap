import type { AppearanceDescriptor, Transform } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type Mesh, Scene, Vector3 } from "../src/babylon";
import { CameraRig } from "../src/camera/camera-rig";
import { kickInView } from "../src/camera/view-kick";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterKit } from "../src/renderer/character-kit";
import { buildHeroine } from "../src/renderer/characters";
import { type CharacterModelManifest, ModelLibrary } from "../src/renderer/model-library";
import { disposeModelScenes, readModelFile, serveModels } from "./game-models";

/*
 * Her leg in first person is cut out of her at the hip (ADR-0125 4b2a, `FppLeg`): on no screen does a kick bring the cut
 * end into the frame. A 4:3 screen (iPad) and an upright one see the most up and down, a wide one the most sideways.
 */

const FISTS: AppearanceDescriptor = { weapons: { primary: "rifle", secondary: "pistol", melee: null, active: "melee" }, garments: {}, implants: [] };
const STANDING: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };
const [WINDUP, RECOVERY] = [0.3, 0.65];

afterAll(disposeModelScenes);
afterEach(() => vi.restoreAllMocks());

let camera: CameraRig;
let kit: CharacterKit;
beforeAll(async () => {
  serveModels();
  const heroine = (JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest).heroine!;
  const scene = new Scene(new NullEngine());
  const materials = new ToonMaterials(scene);
  camera = new CameraRig(scene, materials, () => false);
  const library = new ModelLibrary(scene, materials);
  kit = new CharacterKit({ scene, materials, shadow: { addCaster: () => {} } as unknown as MoonShadow, camera, cameraTarget: () => 1, library });
  await library.preload(heroine);
  kit.setViewArms(heroine);
  kit.arm(1, buildHeroine(scene, materials, "hero"), "hero", FISTS);
  await vi.waitFor(() => {
    step(STANDING, 0.05);
    expect(kit.hands.leg).not.toBeNull();
  }, 8_000);
  vi.unstubAllGlobals();
});

const step = (target: Transform, seconds: number, dt = 0.01): void => {
  for (let t = 0; t < seconds - 1e-9; t += dt) camera.update(target, dt);
};

interface End {
  readonly mesh: Mesh;
  readonly corners: readonly number[];
}
/** The corners on the open edges: where the thigh's skin and the shorts over it end. Whole, the leg has none lower down. */
const cutEnds = (): readonly End[] => {
  camera.startSwing(2, WINDUP, RECOVERY, "kick");
  step(STANDING, WINDUP);
  const drawn = kit.hands.leg!.drawn;
  step(STANDING, 1);
  return drawn.map((mesh) => {
    const p = mesh.getVerticesData("position")!;
    const idx = mesh.getIndices()!;
    const place = (v: number): string => [0, 1, 2].map((k) => Math.round(p[v * 3 + k]! * 1e4)).join();
    const edges = new Map<string, { sides: number; readonly ends: readonly number[] }>();
    for (let t = 0; t < idx.length; t += 3)
      for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) {
        const ends = [idx[t + a]!, idx[t + b]!];
        const key = ends.map(place).sort().join("|");
        const edge = edges.get(key) ?? { sides: 0, ends };
        edge.sides++;
        edges.set(key, edge);
      }
    return { mesh, corners: [...new Set([...edges.values()].filter((e) => e.sides === 1).flatMap((e) => e.ends))] };
  });
};

/** How high the cut end comes in the frame over a kick, a share of its height from the bottom edge (under 0: below it). */
const cutHeight = (ends: readonly End[], target: Transform): number => {
  let highest = -Infinity;
  step(target, 0.5);
  camera.startSwing(2, WINDUP, RECOVERY, "kick");
  for (let t = 0; t < WINDUP + RECOVERY; t += 0.05) {
    step(target, 0.05);
    if (kit.hands.leg!.drawn.length === 0) continue;
    const eye = camera.camera.getWorldMatrix().clone().invert();
    const tall = Math.tan(camera.camera.fov / 2);
    const wide = tall * camera.camera.getEngine().getAspectRatio(camera.camera);
    for (const { mesh, corners } of ends) {
      mesh.skeleton!.prepare(true);
      const at = mesh.getPositionData(true)!;
      const w = mesh.computeWorldMatrix(true).multiply(eye);
      for (const v of corners) {
        const p = Vector3.TransformCoordinates(new Vector3(at[v * 3], at[v * 3 + 1], at[v * 3 + 2]), w);
        if (p.z > camera.camera.minZ && Math.abs(p.x / p.z) < wide) highest = Math.max(highest, (p.y / p.z / tall + 1) / 2);
      }
    }
  }
  return highest;
};

describe("the cut end of her kicking leg in first person (ADR-0125 4b2a)", () => {
  it.each([
    ["a tall phone upright", 9 / 20],
    ["a tablet upright", 3 / 4],
    ["4:3", 4 / 3],
    ["16:9", 16 / 9],
    ["a phone", 20 / 9],
    ["32:9", 32 / 9],
  ])("%s: under the frame all through the knee and the flying kick", (_, aspect) => {
    vi.spyOn(camera.camera.getEngine(), "getAspectRatio").mockReturnValue(aspect);
    const ends = cutEnds();
    expect(ends.filter((e) => e.corners.length > 10).length).toBeGreaterThanOrEqual(2);
    expect(cutHeight(ends, STANDING)).toBeLessThan(-0.05);
    expect(cutHeight(ends, { ...STANDING, air: 1 })).toBeLessThan(-0.2);
  });

  it("the flying kick's leg goes out nearly level, not up at the sky", () => {
    const { thigh } = kickInView({ strike: 2, windup: WINDUP, recovery: RECOVERY, elapsed: WINDUP, move: "kick", air: true })!;
    const up = (Math.asin(thigh.along.y) * 180) / Math.PI;
    expect(up).toBeGreaterThan(5);
    expect(up, `${up}`).toBeLessThan(25);
  });
});
