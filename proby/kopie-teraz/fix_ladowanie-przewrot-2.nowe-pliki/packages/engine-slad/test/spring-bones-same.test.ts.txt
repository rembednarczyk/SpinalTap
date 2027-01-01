import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Quaternion, Scene, TransformNode, Vector3 } from "../src/babylon";
import { SpringBones, type SpringCollider, type SpringOptions } from "../src/renderer/spring-bones";
import type { VrmCollider, VrmSprings } from "../src/renderer/vrm-meta";
import { OldSpringBones } from "./spring-bones-old";

const STEPS = 300;
/** The step that jumps `JUMP` metres: too far for the short bones, near enough for the plait's long ones. */
const TELEPORT = 150;
const JUMP = 3;
const LOCKS = 6;

type Nodes = Map<string, TransformNode>;
type Make = typeof SpringBones.create | typeof OldSpringBones.create;

/** A body with a plait, short locks and a skirt; turned joints throughout, so no sum comes out round. */
const body = (): { root: TransformNode; nodes: Nodes } => {
  const scene = new Scene(new NullEngine());
  const root = new TransformNode("__root__", scene);
  root.rotationQuaternion = new Quaternion(0, 1, 0, 0);
  root.scaling.set(1.15, 1.15, -1.15);
  const nodes: Nodes = new Map();
  const node = (name: string, parent: string | null, x: number, y: number, z: number): void => {
    const n = new TransformNode(name, scene);
    n.parent = parent === null ? root : nodes.get(parent)!;
    n.position.set(x, y, z);
    n.rotationQuaternion = Quaternion.FromEulerAngles(x * 0.7, y * 0.3, z * 0.9);
    nodes.set(name, n);
  };
  node("Hips", null, 0, 0.93, 0.01);
  node("Chest", "Hips", 0.003, 0.31, -0.02);
  node("Head", "Chest", 0.001, 0.27, 0.013);
  // Nothing hangs from the crown, so its position is read only for the spheres on it.
  node("Crown", "Head", 0.002, 0.04, 0.003);
  // The plait first: its long bones ride out the teleport and are solved before a short one gives up.
  node("J_Sec_Plait0", "Head", 0.01, 0.06, 0.1);
  node("J_Sec_Plait1", "J_Sec_Plait0", 0.005, -0.45, 0.02);
  node("J_Sec_Plait2", "J_Sec_Plait1", 0.004, -0.4, 0.01);
  node("J_Sec_PlaitEnd", "J_Sec_Plait2", 0.002, -0.05, 0.003);
  for (let i = 0; i < LOCKS; i++) {
    const a = (i / LOCKS) * 2 * Math.PI;
    node(`J_Sec_Lock${i}a`, "Head", 0.1 * Math.cos(a), 0.09, 0.1 * Math.sin(a));
    node(`J_Sec_Lock${i}b`, `J_Sec_Lock${i}a`, 0.02 * Math.cos(a), -0.07, 0.02 * Math.sin(a));
    node(`J_Sec_Lock${i}end`, `J_Sec_Lock${i}b`, 0.003, -0.06, 0.004);
  }
  for (const [side, s] of [["L", 1], ["R", -1]] as const) {
    node(`Thigh${side}`, "Hips", 0.09 * s, -0.05, 0.004);
    node(`Shin${side}`, `Thigh${side}`, 0.002, -0.4, 0.01);
    node(`J_Sec_Skirt${side}a`, "Hips", 0.11 * s, -0.02, -0.06);
    node(`J_Sec_Skirt${side}b`, `J_Sec_Skirt${side}a`, 0.05 * s, -0.16, -0.03);
    node(`J_Sec_Skirt${side}end`, `J_Sec_Skirt${side}b`, 0.04 * s, -0.15, -0.02);
  }
  return { root, nodes };
};

const ball = (node: string, offset: readonly [number, number, number], radius: number): VrmCollider => ({ node, offset, radius });

/** Two spheres that differ only in radius, two that differ only in offset, and the plait's own: on a joint and on the end below one. */
const VRM: VrmSprings = {
  colliderGroups: [
    [ball("Crown", [0, 0.01, 0.01], 0.09), ball("Crown", [0, -0.07, 0.01], 0.07)],
    [ball("Crown", [0, 0.01, 0.01], 0.08), ball("Chest", [0.05, 0.1, 0], 0.12), ball("Chest", [-0.05, 0.1, 0], 0.12)],
    [ball("J_Sec_Plait1", [0.01, 0.38, 0.01], 0.06), ball("J_Sec_PlaitEnd", [0.02, 0.83, 0], 0.06)],
    [ball("ThighL", [0, -0.12, 0.01], 0.07), ball("ThighR", [0, -0.12, 0.01], 0.07), ball("ThighR", [0, -0.12, -0.01], 0.07)],
  ],
  groups: [
    { stiffness: 0.4, gravity: 0.5, drag: 0.2, hitRadius: 0.02, roots: ["J_Sec_Plait0"], colliderGroups: [0, 1, 2] },
    { stiffness: 0.9, gravity: 0.1, drag: 0.4, hitRadius: 0.01, roots: ["J_Sec_Lock0a", "J_Sec_Lock1a", "J_Sec_Lock2a"], colliderGroups: [0, 1, 2] },
    { stiffness: 0.6, gravity: 0.2, drag: 0.3, hitRadius: 0.015, roots: ["J_Sec_Lock3a", "J_Sec_Lock4a", "J_Sec_Lock5a"], colliderGroups: [2, 1] },
    { stiffness: 0.8, gravity: 0.3, drag: 0.4, hitRadius: 0.02, roots: ["J_Sec_SkirtLa", "J_Sec_SkirtRa"], colliderGroups: [3] },
  ],
};
const without = (spheres: (c: VrmCollider) => boolean): VrmSprings => ({ ...VRM, colliderGroups: VRM.colliderGroups.map((g) => g.filter((c) => !spheres(c))) });

const turn = (n: TransformNode, x: number, y: number, z: number): void => {
  n.rotationQuaternion!.copyFrom(Quaternion.FromEulerAngles(x, y, z));
};

/** One step of a run with nods, strides and turns. */
const pose = (root: TransformNode, nodes: Nodes, i: number): number => {
  const t = i / 60;
  root.position.set(2 * Math.sin(t * 1.7) + (i >= TELEPORT ? JUMP : 0), 0.05 * Math.abs(Math.sin(t * 9)), 1.5 * t);
  root.rotationQuaternion!.copyFrom(Quaternion.FromEulerAngles(0, Math.PI + 0.8 * Math.sin(t * 2.3), 0));
  turn(nodes.get("Chest")!, 0.2 * Math.sin(t * 5), 0.3 * Math.sin(t * 4), 0.02);
  turn(nodes.get("Head")!, 0.5 * Math.sin(t * 6.1), 0.7 * Math.sin(t * 3.7), 0.1 * Math.sin(t * 8));
  turn(nodes.get("ThighL")!, 0.9 * Math.sin(t * 9), 0, 0.1);
  turn(nodes.get("ThighR")!, -0.9 * Math.sin(t * 9), 0, -0.1);
  return i % 7 === 3 ? 1 / 24 : 1 / 60;
};

/** Every turn of every node after each step. */
const run = (make: Make, options: (nodes: Nodes) => SpringOptions): number[][] => {
  const { root, nodes } = body();
  const springs = make(root, options(nodes))!;
  return Array.from({ length: STEPS }, (_, i) => {
    springs.update(pose(root, nodes, i));
    return [...nodes.values()].flatMap((n) => n.rotationQuaternion!.asArray());
  });
};

/** The first step at which two runs part, by any bit; -1 when they never do. */
const parted = (a: number[][], b: number[][]): number => a.findIndex((step, i) => step.some((v, k) => !Object.is(v, b[i]![k])));

describe("SpringBones: shared collider centres give the old turns (ADR-0079 E3b)", () => {
  it("to the bit over 300 steps, through a teleport and with spheres on the plait itself", () => {
    const now = run(SpringBones.create, () => ({ vrm: VRM }));
    expect(now.flat().every(Number.isFinite)).toBe(true);
    expect(parted(now, run(OldSpringBones.create, () => ({ vrm: VRM })))).toBe(-1);
    // The jump puts the hair back in its bind pose, as the first step does.
    const at = [...body().nodes.keys()].indexOf("J_Sec_Plait0") * 4;
    const plait = (step: number): number[] => now[step]!.slice(at, at + 12);
    expect(plait(TELEPORT - 1)).not.toEqual(plait(0));
    expect(plait(TELEPORT)).toEqual(plait(0));
  });

  it("to the bit in a file without spring data, with one list of spheres for all", () => {
    const options = (nodes: Nodes): SpringOptions => {
      const on = (node: string, x: number, y: number, z: number, radius: number): SpringCollider => ({ node: nodes.get(node)!, offset: new Vector3(x, y, z), radius });
      return { colliders: [on("Crown", 0, 0.01, 0.01, 0.09), on("Crown", 0, 0.01, 0.01, 0.08), on("J_Sec_Lock0a", 0, -0.05, 0, 0.05), on("ThighL", 0, -0.12, 0.01, 0.07)] };
    };
    expect(parted(run(SpringBones.create, options), run(OldSpringBones.create, options))).toBe(-1);
  });

  it("works a centre out once a frame, however many groups and radii share it", () => {
    const reads = (make: Make): number[] => {
      const { root, nodes } = body();
      const crown = nodes.get("Crown")!;
      const position = crown.position;
      let count = 0;
      Object.defineProperty(crown, "position", { get: () => (count++, position) });
      const springs = make(root, { vrm: VRM })!;
      return Array.from({ length: STEPS }, (_, i) => {
        count = 0;
        springs.update(pose(root, nodes, i));
        return count;
      });
    };
    const now = reads(SpringBones.create);
    // One turn of the way to the crown for both offsets on it. The jump is found out half way through the plait, and the bind pose starts afresh.
    expect(now[TELEPORT]).toBe(2);
    expect(new Set(now.filter((_, i) => i !== TELEPORT))).toEqual(new Set([1]));
    expect(Math.min(...reads(OldSpringBones.create))).toBeGreaterThan(20);
  });

  it("makes no array for a sphere a joint is tried against (G-2042)", () => {
    // Taking an array apart asks it for its iterator, as a loop over one does: only the loops' may be left.
    const arrays = (spheres: number): number => {
      const { root, nodes } = body();
      const springs = SpringBones.create(root, { vrm: { ...VRM, colliderGroups: VRM.colliderGroups.map((g) => Array.from({ length: spheres }, () => g).flat()) } })!;
      springs.update(pose(root, nodes, 0));
      const own = Array.prototype[Symbol.iterator];
      let count = 0;
      Array.prototype[Symbol.iterator] = function (this: unknown[]) {
        count++;
        return own.call(this);
      } as typeof own;
      try {
        springs.update(pose(root, nodes, 1));
      } finally {
        Array.prototype[Symbol.iterator] = own;
      }
      return count;
    };
    expect(arrays(1)).toBeGreaterThan(0);
    expect(arrays(5)).toBe(arrays(1));
  });

  it("in a run where every kind of sphere matters", () => {
    const all = run(OldSpringBones.create, () => ({ vrm: VRM }));
    const kinds: Record<string, (c: VrmCollider) => boolean> = {
      "on a joint": (c) => c.node === "J_Sec_Plait1",
      "below a joint": (c) => c.node === "J_Sec_PlaitEnd",
      "the larger of two in one place": (c) => c.radius === 0.09,
      "the smaller of two in one place": (c) => c.radius === 0.08,
      "one of two on the chest": (c) => c.offset[0] === -0.05,
      "one of two on a thigh": (c) => c.offset[2] === -0.01,
    };
    for (const [kind, pick] of Object.entries(kinds)) expect(parted(all, run(OldSpringBones.create, () => ({ vrm: without(pick) }))), kind).toBeGreaterThanOrEqual(0);
  });
});
