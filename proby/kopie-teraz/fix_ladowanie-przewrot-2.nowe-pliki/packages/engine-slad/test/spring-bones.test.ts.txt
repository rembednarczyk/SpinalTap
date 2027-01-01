import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Quaternion, Scene, TransformNode, Vector3 } from "../src/babylon";
import { SpringBones } from "../src/renderer/spring-bones";

/** glTF-like root (mirror + 180°) with a head and a two-joint hair strand hanging down. */
const strand = (length = 0.1) => {
  const scene = new Scene(new NullEngine());
  const root = new TransformNode("__root__", scene);
  root.rotationQuaternion = new Quaternion(0, 1, 0, 0);
  root.scaling.set(1, 1, -1);
  const node = (name: string, parent: TransformNode, y: number): TransformNode => {
    const n = new TransformNode(name, scene);
    n.parent = parent;
    n.position.set(0, y, 0);
    n.rotationQuaternion = Quaternion.Identity();
    return n;
  };
  const head = node("J_Bip_C_Head", root, 1.5);
  const a = node("HairJoint-a", head, 0);
  const b = node("HairJoint-b", a, -length);
  node("HairJoint-c", b, -length);
  return { root, head, a, b };
};

const angle = (q: Quaternion | null): number => 2 * Math.acos(Math.min(1, Math.abs(q?.w ?? 1)));

/** The same root with a two-joint skirt panel hanging from the hips. */
const skirt = () => {
  const { root } = strand();
  const scene = root.getScene();
  const node = (name: string, parent: TransformNode, y: number): TransformNode => {
    const n = new TransformNode(name, scene);
    n.parent = parent;
    n.position.set(0, y, 0);
    n.rotationQuaternion = Quaternion.Identity();
    return n;
  };
  const hips = node("J_Bip_C_Hips", root, 0.9);
  const a = node("J_Sec_L_Skirt_00", hips, 0);
  // A flared panel: out and down from the hips, as a skirt hangs.
  const b = node("J_Sec_L_Skirt_01", a, -0.15);
  b.position.x = 0.09;
  const end = node("J_Sec_L_Skirt_end", b, -0.15);
  end.position.x = 0.09;
  return { root, a };
};

describe("SpringBones", () => {
  it("keeps a skirt down through a fall (user notes of 18.11)", () => {
    const fall = (pick: (s: ReturnType<typeof skirt>) => TransformNode, make: typeof skirt) => {
      const s = make();
      const springs = SpringBones.create(s.root)!;
      springs.update(1 / 60);
      let most = 0;
      for (let i = 0; i < 30; i++) {
        s.root.position.y -= 7 / 60;
        springs.update(1 / 60);
        most = Math.max(most, angle(pick(s).rotationQuaternion));
      }
      return most;
    };
    // Before: carried by three quarters of the drop, the panel swung up 0.37 rad.
    expect(fall((s) => s.a, skirt), "skirt").toBeLessThan(0.1);
  });

  it("finds secondary chains and starts in the bind pose", () => {
    const { root, a, b } = strand();
    const springs = SpringBones.create(root)!;
    expect(springs.count).toBe(2);
    springs.update(1 / 60);
    expect(angle(a.rotationQuaternion)).toBeLessThan(1e-3);
    expect(angle(b.rotationQuaternion)).toBeLessThan(1e-3);
  });

  it("lags behind a sudden move, then settles back", () => {
    const { root, a } = strand();
    const springs = SpringBones.create(root)!;
    springs.update(1 / 60);
    root.position.x += 0.3;
    springs.update(1 / 60);
    const swung = angle(a.rotationQuaternion);
    expect(swung).toBeGreaterThan(0.2);
    for (let i = 0; i < 300; i++) springs.update(1 / 60);
    expect(angle(a.rotationQuaternion)).toBeLessThan(0.15);
  });

  it("re-primes after a teleport instead of flinging the strand", () => {
    const { root, a } = strand();
    const springs = SpringBones.create(root)!;
    springs.update(1 / 60);
    root.position.x += 50;
    springs.update(1 / 60);
    expect(angle(a.rotationQuaternion)).toBeLessThan(1e-3);
  });

  it("re-primes after a jump of four lengths of a strand, where a steady one holds on up to 30 cm (ADR-0132 E8s)", () => {
    const after = (steady: boolean): number => {
      const { root, a } = strand(0.05);
      const springs = SpringBones.create(root, { steady })!;
      springs.update(1 / 60);
      // A quarter of it is not carried: 22.5 cm behind.
      root.position.x += 0.9;
      springs.update(1 / 60);
      return angle(a.rotationQuaternion);
    };
    expect(after(false)).toBeLessThan(1e-3);
    expect(after(true)).toBeGreaterThan(0.5);
  });

  it("uses authored VRM groups: their settings, colliders and only their bones", () => {
    const { root, a } = strand();
    const vrm = {
      groups: [{ stiffness: 4, gravity: 0, drag: 0.9, hitRadius: 0.01, roots: ["HairJoint-b"], colliderGroups: [0] }],
      colliderGroups: [[{ node: "J_Bip_C_Head", offset: [0, -0.3, 0] as [number, number, number], radius: 0.05 }]],
    };
    const springs = SpringBones.create(root, { vrm })!;
    // HairJoint-a is not in any group, so only b (with its child c) is simulated.
    expect(springs.count).toBe(1);
    springs.update(1 / 60);
    root.position.x += 0.3;
    springs.update(1 / 60);
    expect(angle(a.rotationQuaternion)).toBeLessThan(1e-3);
  });

  it("ignores models without secondary bones", () => {
    const scene = new Scene(new NullEngine());
    expect(SpringBones.create(new TransformNode("prop", scene))).toBeNull();
  });
});

/** Seki's hair (ADR-0132 E8s): the swing is the same whatever the frames, everybody else's keeps the old step. */
describe("SpringBones, steady", () => {
  const LOOSE = { stiffness: 0.4, drag: 0.15, gravity: 0.15, follow: 0.75, maxAngle: 1.1 };
  /** How far (radians) the strand trails at every tenth of a second of a run at 4 m/s and of the stand after it, at so many frames a second. */
  const swing = (fps: number, steady: boolean): number[] => {
    const { root, a } = strand();
    const springs = SpringBones.create(root, { steady, settings: LOOSE })!;
    springs.update(1 / fps);
    return Array.from({ length: 10 }, (_, tenth) => {
      for (let i = 0; i < fps / 10; i++) {
        root.position.x += tenth < 5 ? 4 / fps : 0;
        springs.update(1 / fps);
      }
      return angle(a.rotationQuaternion);
    });
  };
  /** The furthest two swings are apart. */
  const apart = (a: readonly number[], b: readonly number[]): number => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

  it("swings the same at 30 and at 120 frames as at 60, where the old step does not", () => {
    const at60 = swing(60, true);
    expect(Math.max(...at60)).toBeGreaterThan(0.45);
    expect(apart(swing(30, true), at60)).toBeLessThan(0.08);
    expect(apart(swing(120, true), at60)).toBeLessThan(0.06);
    expect(apart(swing(30, false), at60)).toBeGreaterThan(0.18);
    // At 60 frames nothing is hit here, and the two are one.
    expect(apart(swing(60, false), at60)).toBeLessThan(1e-9);
  });

  it("comes to lie on what it hits and does not spring off it", () => {
    /** The furthest the strand swings back from a ball beside it, moved into it and left there, in radians. */
    const back = (steady: boolean): number => {
      const { root, head, a } = strand();
      const ball = { node: head, offset: new Vector3(0.06, -0.1, 0), radius: 0.04 };
      const springs = SpringBones.create(root, { colliders: [ball], steady, settings: { ...LOOSE, follow: 0 } })!;
      springs.update(1 / 30);
      let most = 0;
      for (let i = 0; i < 14; i++) {
        root.position.x += i < 3 ? 0.03 : 0;
        springs.update(1 / 30);
        most = Math.max(most, -2 * Math.asin(a.rotationQuaternion!.z));
      }
      return most;
    };
    expect(back(true)).toBeLessThan(0.06);
    expect(back(false)).toBeGreaterThan(0.3);
  });

  it.each([
    ["a short tail 29 cm behind is left by a sprint", 0.04, 0.29, true, true],
    ["one 31 cm behind by a teleport", 0.04, 0.31, true, false],
    ["a long one within four of its lengths by a sprint", 0.1, 0.38, true, true],
    ["a long one beyond them by a teleport", 0.1, 0.41, true, false],
    ["a short one four lengths behind by a teleport in the old step", 0.04, 0.2, false, false],
  ])("%s", (_, length, moved, steady, swings) => {
    const { root, a } = strand(length);
    const springs = SpringBones.create(root, { steady, settings: { ...LOOSE, follow: 0 } })!;
    springs.update(1 / 30);
    root.position.x += moved;
    springs.update(1 / 30);
    if (swings) expect(angle(a.rotationQuaternion)).toBeGreaterThan(0.5);
    else expect(angle(a.rotationQuaternion)).toBeLessThan(1e-3);
  });
});
