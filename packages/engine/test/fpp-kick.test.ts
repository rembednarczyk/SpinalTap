import type { AppearanceDescriptor, Transform } from "@seki/core";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { type Mesh, Scene, type TransformNode, Vector3 } from "../src/babylon";
import { CameraRig } from "../src/camera/camera-rig";
import { fistsInView } from "../src/camera/view-fists";
import { dodgeEye, kickInView } from "../src/camera/view-kick";
import type { MoonShadow } from "../src/npr/moon-shadow";
import { ToonMaterials } from "../src/npr/toon-material";
import { CharacterKit } from "../src/renderer/character-kit";
import { type CharacterRig, buildHeroine, startSwing } from "../src/renderer/characters";
import { DODGE_TIME } from "../src/renderer/clips/move-clips";
import { type CharacterModelManifest, ModelLibrary } from "../src/renderer/model-library";
import { disposeModelScenes, readModelFile, serveModels } from "./game-models";

/*
 * The kick, the heavy blow and the dodge in first person (ADR-0125 4b2a): her own leg comes up from
 * under the frame and lands in it when the simulation's blow does, only for a kick; the heavy blow
 * comes up from under; the dodge ducks the eye; what ends the blow takes its picture away.
 */

const FISTS: AppearanceDescriptor = { weapons: { primary: "rifle", secondary: "pistol", melee: null, active: "melee" }, garments: {}, implants: [] };
const STANDING: Transform = { position: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, speed: 0 };
const [WINDUP, RECOVERY] = [0.3, 0.65];

afterAll(disposeModelScenes);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

let camera: CameraRig;
let kit: CharacterKit;
let her: CharacterRig;
beforeAll(async () => {
  serveModels();
  const heroine = (JSON.parse(new TextDecoder().decode(readModelFile("manifest.json"))) as CharacterModelManifest).heroine!;
  const scene = new Scene(new NullEngine({ renderWidth: 1280, renderHeight: 720, textureSize: 256, deterministicLockstep: false, lockstepMaxSteps: 1 }));
  const materials = new ToonMaterials(scene);
  camera = new CameraRig(scene, materials, () => false);
  const library = new ModelLibrary(scene, materials);
  kit = new CharacterKit({ scene, materials, shadow: { addCaster: () => {} } as unknown as MoonShadow, camera, cameraTarget: () => 1, library });
  await library.preload(heroine);
  kit.setViewArms(heroine);
  her = buildHeroine(scene, materials, "hero");
  kit.arm(1, her, "hero", FISTS);
  await vi.waitFor(() => {
    step(STANDING, 0.05);
    expect(kit.hands.leg).not.toBeNull();
  }, 8_000);
});

const step = (target: Transform = STANDING, seconds = 0.8, dt = 0.01): void => {
  for (let t = 0; t < seconds - 1e-9; t += dt) camera.update(target, dt);
};
const leg = () => kit.hands.leg!;
/** A joint of the leg in the camera's frame. */
const at = (n: TransformNode): Vector3 => Vector3.TransformCoordinates(n.computeWorldMatrix(true).getTranslation(), camera.camera.getWorldMatrix().clone().invert());
const inFrame = (p: Vector3): boolean => {
  const tan = Math.tan(camera.camera.fov / 2);
  return p.z > camera.camera.minZ && Math.abs(p.y / p.z) < tan && Math.abs(p.x / p.z) < tan * (1280 / 720);
};

describe("her kick in first person (ADR-0125 4b2a)", () => {
  it.each([
    ["at a sprint the knee", STANDING, 1],
    ["off the ground the foot", { ...STANDING, air: 1 }, 2],
  ] as const)("%s is in the frame when the blow lands, the leg away before and after", (_, target, joint) => {
    step(target);
    expect(leg().drawn).toHaveLength(0);
    camera.startSwing(2, WINDUP, RECOVERY, "kick");
    step(target, WINDUP);
    expect(leg().drawn.length).toBeGreaterThan(0);
    const [hip, , foot] = leg().joints;
    const p = at(leg().joints[joint]!);
    expect(inFrame(p), p.toString()).toBe(true);
    // Where the view has the blow land, her own leg's length counted in.
    const lands = joint === 1 ? new Vector3(-0.2, -0.25, 0.78) : new Vector3(0, -0.2, 1.05);
    expect(Vector3.Distance(p, lands), p.toString()).toBeLessThan(0.08);
    // Under the crosshair, not over it, and the hip out of the frame, from where the leg comes.
    expect(p.y).toBeLessThan(-0.05);
    // The leg leaves by the bottom edge, however wide the screen: the end it is cut at never shows.
    const hipAt = at(hip!);
    expect(hipAt.y / Math.max(hipAt.z, camera.camera.minZ)).toBeLessThan(-Math.tan(camera.camera.fov / 2));
    expect(inFrame(at(hip!))).toBe(false);
    expect(at(foot!).z).toBeGreaterThan(camera.camera.minZ);
    step(target, RECOVERY + 0.3);
    expect(leg().drawn).toHaveLength(0);
  });

  it("the knee comes in from her left, low in the frame, and folds no further than its skin stays round", () => {
    step();
    camera.startSwing(2, WINDUP, RECOVERY, "kick");
    let top = 0;
    let right = -1;
    for (let t = 0; t < WINDUP + 0.15; t += 0.03) {
      step(STANDING, 0.03);
      const inv = camera.camera.getWorldMatrix().clone().invert();
      const tan = Math.tan(camera.camera.fov / 2);
      for (const m of leg().drawn as Mesh[]) {
        m.skeleton!.prepare(true);
        const data = m.getPositionData(true)!;
        const w = m.computeWorldMatrix(true).multiply(inv);
        for (let i = 0; i < data.length; i += 3) {
          const p = Vector3.TransformCoordinates(new Vector3(data[i], data[i + 1], data[i + 2]), w);
          if (p.z < camera.camera.minZ || p.y / p.z < -tan) continue;
          top = Math.max(top, (p.y / p.z / tan + 1) / 2);
          right = Math.max(right, p.x / p.z / tan);
        }
      }
    }
    // Shares of the frame's height: up to a quarter from the bottom, and never over the middle.
    expect(top).toBeGreaterThan(0.12);
    expect(top).toBeLessThan(0.25);
    expect(right).toBeLessThan(0);
  });

  it("the thigh runs up and inwards, the shin hangs from it folded 80 degrees and no more", () => {
    const { thigh, shin, foot } = kickInView({ strike: 2, windup: WINDUP, recovery: RECOVERY, elapsed: WINDUP, move: "kick" })!;
    const deg = (rad: number): number => (rad * 180) / Math.PI;
    expect(deg(Math.asin(thigh.along.y))).toBeGreaterThan(25);
    expect(deg(Math.asin(thigh.along.y))).toBeLessThan(36);
    expect(deg(Math.atan2(thigh.along.x, thigh.along.z))).toBeGreaterThan(24);
    expect(deg(Math.atan2(thigh.along.x, thigh.along.z))).toBeLessThan(40);
    expect(Math.acos(Vector3.Dot(thigh.along, shin.along))).toBeCloseTo(1.4, 3);
    for (const v of [thigh.along, thigh.front, shin.along, shin.front, foot.along, foot.front]) expect(v.length()).toBeCloseTo(1, 5);
    // The straight leg of the flying kick is left as it is.
    const flying = kickInView({ strike: 2, windup: WINDUP, recovery: RECOVERY, elapsed: WINDUP, move: "kick", air: true })!;
    expect(Vector3.Dot(flying.thigh.along, flying.shin.along)).toBeGreaterThan(0.93);
  });

  it("no other blow draws the leg; the heavy one throws the right fist up from under", () => {
    for (const move of [undefined, "heavy"] as const) {
      camera.startSwing(2, 0.45, 0.7, move);
      step(STANDING, 0.45);
      expect(leg().drawn, String(move)).toHaveLength(0);
      step();
    }
    const fist = (elapsed: number, move?: "heavy") => fistsInView(Vector3.Zero(), 0, { strike: 2, windup: 0.45, recovery: 0.7, elapsed, ...(move ? { move } : {}) }).right;
    expect(fist(0.45, "heavy").fore.y).toBeGreaterThan(0.6);
    expect(fist(0.45).fore.y).toBeLessThan(0.4);
    expect(fist(0.45, "heavy").at.y).toBeGreaterThan(fist(0.3, "heavy").at.y + 0.15);
  });

  it("the fists come in before the chest and down a little as the leg goes out", () => {
    const fists = (guard: number, elapsed: number | null, air = false) => fistsInView(Vector3.Zero(), guard, elapsed === null ? null : { strike: 2, windup: WINDUP, recovery: RECOVERY, elapsed, move: "kick", air });
    const [rest, kick, flying] = [fists(0, null), fists(0, WINDUP * 0.9), fists(0, WINDUP * 0.9, true)];
    // The left one well down, out of the way of the knee; off the ground the leg goes out between them.
    expect(kick.left.at.y - rest.left.at.y).toBeCloseTo(-0.22, 2);
    expect(kick.right.at.y - rest.right.at.y).toBeCloseTo(-0.05, 2);
    for (const side of ["right", "left"] as const) {
      expect(flying[side].at.y - rest[side].at.y).toBeCloseTo(-0.05, 2);
      expect(kick[side].at.x / rest[side].at.x).toBeCloseTo(0.65, 1);
      expect(fists(1, null)[side].at.x / rest[side].at.x).toBeCloseTo(0.65, 6);
    }
  });

  it("the leg comes up from under in the first 0.2 s and sinks back over the last 0.3 s", () => {
    const y = (elapsed: number) => kickInView({ strike: 2, windup: WINDUP, recovery: RECOVERY, elapsed, move: "kick" })!.hip.y;
    const up = y(WINDUP);
    expect(up - y(0)).toBeCloseTo(0.45, 6);
    expect(up - y(0.1)).toBeCloseTo(0.225, 2);
    expect(y(0.2)).toBeCloseTo(up, 6);
    expect(y(0.18)).toBeLessThan(up - 1e-3);
    const total = WINDUP + RECOVERY;
    expect(y(total - 0.31)).toBeCloseTo(up, 6);
    expect(y(total - 0.27)).toBeLessThan(up - 1e-3);
    expect(up - y(total - 0.15)).toBeCloseTo(0.225, 2);
  });

  it("a kick begun off the ground stays the flying one as she lands, one begun on it the knee as she takes off", () => {
    const straight = (): number => {
      const kick = camera.meleeView.kick()!;
      return Vector3.Dot(kick.thigh.along, kick.shin.along);
    };
    for (const [from, to, flying] of [[{ ...STANDING, air: 1 }, STANDING, true], [STANDING, { ...STANDING, air: 1 }, false]] as const) {
      step();
      camera.startSwing(2, WINDUP, RECOVERY, "kick");
      step(from, 0.1);
      step(to, WINDUP - 0.1);
      if (flying) expect(straight()).toBeGreaterThan(0.93);
      else expect(straight()).toBeLessThan(0.3);
    }
    step();
  });

  it("the weapon the blow was thrown with going from her hands ends it in the figure; new clothes do not", () => {
    const { weapons } = FISTS;
    const armed = (active: AppearanceDescriptor["weapons"]["active"], melee: AppearanceDescriptor["weapons"]["melee"] = null): AppearanceDescriptor => ({ ...FISTS, weapons: { ...weapons, active, melee } });
    for (const [from, to, stays] of [
      [FISTS, armed("secondary"), false],
      [FISTS, armed("melee", "blade"), false],
      [armed("melee", "blade"), FISTS, false],
      [FISTS, { ...FISTS, garments: { torso: "#334455" } } as AppearanceDescriptor, true],
    ] as const) {
      kit.arm(1, her, "hero", from);
      startSwing(her, 2, WINDUP, RECOVERY, { move: "kick", own: true });
      kit.arm(1, her, "hero", to);
      expect(her.swing !== null, JSON.stringify(to)).toBe(stays);
    }
    her.swing = null;
    kit.arm(1, her, "hero", FISTS);
  });

  it.each([
    ["a blow taken", () => camera.meleeView.stop(), STANDING],
    ["a grab", () => {}, { ...STANDING, grab: { phase: "hold" } as unknown as Transform["grab"] }],
    ["a ladder", () => {}, { ...STANDING, climb: 1 }],
    ["a knockout", () => {}, { ...STANDING, unconscious: true }],
  ] as const)("%s takes the leg away at once, for good", (_, cut, target) => {
    step();
    camera.startSwing(2, WINDUP, RECOVERY, "kick");
    step(STANDING, WINDUP);
    expect(leg().drawn.length).toBeGreaterThan(0);
    cut();
    step(target as Transform, 0.01);
    expect(leg().drawn).toHaveLength(0);
    step(STANDING, 0.1);
    expect(leg().drawn).toHaveLength(0);
  });
});

interface End {
  readonly mesh: Mesh;
  readonly corners: readonly number[];
}
/** The open edges of a mesh, as the places of their two ends, and their corners. */
const openEdges = (mesh: Mesh): Map<string, readonly number[]> => {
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
  return new Map([...edges].filter(([, e]) => e.sides === 1).map(([key, e]) => [key, e.ends]));
};
/** The corners where the leg is cut off her: on the edges open in it and whole on her (a hem, a boot's top and a knee pad's rim are open on her too). */
const cutEnds = (): readonly End[] => {
  camera.startSwing(2, WINDUP, RECOVERY, "kick");
  step(STANDING, WINDUP);
  const drawn = leg().drawn;
  step(STANDING, 1);
  return drawn.map((mesh) => {
    const whole = openEdges(mesh.getScene().getMeshByName(mesh.name.replace("vm-leg-", "")) as Mesh);
    return { mesh, corners: [...new Set([...openEdges(mesh)].filter(([key]) => !whole.has(key)).flatMap(([, ends]) => ends))] };
  });
};

/** How high the cut end comes in the frame over a kick, a share of its height from the bottom edge (under 0: below it). */
const cutHeight = (ends: readonly End[], target: Transform): number => {
  let highest = -Infinity;
  step(target, 0.5);
  camera.startSwing(2, WINDUP, RECOVERY, "kick");
  for (let t = 0; t < WINDUP + RECOVERY; t += 0.05) {
    step(target, 0.05);
    if (leg().drawn.length === 0) continue;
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

/*
 * The leg is cut out of her at the hip (`FppLeg`): on no screen does a kick bring the cut end into the frame. A 4:3
 * screen (iPad) and an upright one see the most up and down, a wide one the most sideways.
 */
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
    expect(up).toBeLessThan(15);
  });
});

describe("the dodge in first person (ADR-0125 4b2a)", () => {
  it("ducks the eye and tips it to her side, over with the step; still with the camera's motion off", () => {
    const mid = DODGE_TIME / 2;
    expect(dodgeEye({ t: mid, side: 1 }, 1)).toEqual({ drop: 0.16, roll: -0.09 });
    expect(dodgeEye({ t: mid, side: -1 }, 1).roll).toBe(0.09);
    expect(dodgeEye({ t: mid, side: 1 }, 0).drop).toBe(0);
    expect(Math.abs(dodgeEye({ t: mid, side: 1 }, 0).roll)).toBe(0);
    expect(dodgeEye({ t: DODGE_TIME, side: 1 }, 1).drop).toBe(0);
    expect(dodgeEye(undefined, 1)).toEqual({ drop: 0, roll: 0 });
  });

  it("the camera itself goes down and rolls, and stands level again", () => {
    step();
    const [y, roll] = [camera.camera.position.y, camera.camera.rotation.z];
    step({ ...STANDING, moves: { dodge: { t: DODGE_TIME / 2, side: 1 } } }, 0.02);
    expect(y - camera.camera.position.y).toBeCloseTo(0.16, 2);
    expect(camera.camera.rotation.z - roll).toBeCloseTo(-0.09, 2);
    step(STANDING, 0.02);
    expect(camera.camera.position.y).toBeCloseTo(y, 2);
    expect(camera.camera.rotation.z).toBeCloseTo(roll, 2);
  });
});

