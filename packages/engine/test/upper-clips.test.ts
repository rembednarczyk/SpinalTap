import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { Matrix, Quaternion, Scene, TransformNode, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { restPack } from "../src/renderer/back-pack";
import { type CharacterRig, buildCivilian } from "../src/renderer/characters";
import { armsFree } from "../src/renderer/clips/arms-free";
import { BODY_CLIPS } from "../src/renderer/clips/body-clips.generated";
import { sampleBody } from "../src/renderer/clips/body-sample";
import { LEG_CLIPS } from "../src/renderer/clips/leg-clips.generated";
import { leanOf, poseUpper, sampleUpper, upperShown } from "../src/renderer/clips/upper-clips";
import { legWeights } from "../src/renderer/clips/leg-pose";
import { SpineBend } from "../src/renderer/spine-bend";
import type { UpperFit } from "../src/renderer/upper-rig";

/* The torso and the free arms of a gait's own clip on a figure (G-2110): when they are there, how fast they come, and how the back takes them. */

const scene = new Scene(new NullEngine());
const materials = new ToonMaterials(scene);
afterAll(() => scene.getEngine().dispose());
const [WALK, DEG] = [1.4, Math.PI / 180];
const turnOf = (n: TransformNode): Quaternion => n.rotationQuaternion?.clone() ?? Quaternion.FromEulerAngles(n.rotation.x, n.rotation.y, n.rotation.z);
const angle = (a: Quaternion, b: Quaternion): number => 2 * Math.acos(Math.min(1, Math.abs(Quaternion.Dot(a.normalizeToNew(), b.normalizeToNew()))));

let count = 0;
/** A figure whose model asks nothing of the clips' arms. */
const figure = (more: Partial<UpperFit> = {}): CharacterRig => {
  const rig = buildCivilian(scene, materials, `upper-${count++}`);
  rig.masculine = false;
  // Built with an umbrella up.
  rig.leftHold = null;
  rig.chest = new TransformNode(`chest-${count}`, scene);
  rig.chest.rotationQuaternion = Quaternion.Identity();
  rig.upper = { out: { walk: 0, run: 0 }, look: { stoop: 0, build: 1, down: 0, ahead: 0 }, cane: false, ...more } as UpperFit;
  return rig;
};
/** Goes on for so long (s), 40 pictures a second. */
const go = (rig: CharacterRig, seconds: number, speed = WALK, moving = 1): void => {
  for (let i = 0; i < Math.round(seconds * 40); i++) poseUpper(rig, speed, moving, 1 / 40);
};
const chestTurn = (rig: CharacterRig): number => angle(rig.chest!.rotationQuaternion!, Quaternion.Identity());

describe("the clip's torso and arms", () => {
  it("come over the arms in a quarter of a second and go as fast", () => {
    const rig = figure();
    expect(upperShown(rig)).toBe(0);
    go(rig, 0.125);
    expect(upperShown(rig)).toBeCloseTo(0.5, 6);
    go(rig, 0.125);
    expect(upperShown(rig)).toBeCloseTo(1, 6);
    go(rig, 0.125, WALK, 0);
    expect(upperShown(rig)).toBeCloseTo(0.5, 6);
    go(rig, 0.125, WALK, 0);
    expect(upperShown(rig)).toBeCloseTo(0, 6);
  });

  it("come over the chest slower, in two thirds of a second, and leave it with the arms when those are taken", () => {
    const rig = figure();
    go(rig, 1);
    const whole = chestTurn(rig);
    expect(whole).toBeGreaterThan(0.03);
    const late = figure();
    for (let i = 0; i < 100; i++) poseUpper(late, WALK, 1, 1 / 300);
    expect(chestTurn(late) / whole).toBeCloseTo(0.5, 3);
    rig.handsBusy = true;
    go(rig, 0.125);
    expect(chestTurn(rig) / whole).toBeCloseTo(0.5, 3);
    go(rig, 0.125);
    expect(chestTurn(rig)).toBeCloseTo(0, 5);
  });

  it("lay the arms along the clip's, held out by the figure's own turn", () => {
    const out = 0.2;
    const [plain, held] = [figure(), figure({ out: { walk: out, run: out } })];
    for (const rig of [plain, held]) go(rig, 1);
    for (const [a, b] of [[plain.armL, held.armL], [plain.armR, held.armR]] as const) expect(angle(turnOf(a), turnOf(b))).toBeCloseTo(out, 3);
    // The left is -x: out is further that way.
    const leftX = (rig: CharacterRig): number => new Vector3(0, -1, 0).applyRotationQuaternion(turnOf(rig.armL)).x;
    expect(leftX(held)).toBeLessThan(leftX(plain) - 0.1);
  });

  it("have two fifths of the way of an arm with a walking stick, seven tenths of the other's", () => {
    const way = (cane: boolean): [number, number] => {
      const rig = figure({ cane });
      go(rig, 1);
      // Once more, from hanging down.
      for (const n of [rig.armL, rig.armR]) n.rotationQuaternion = Quaternion.Identity();
      poseUpper(rig, WALK, 1, 1e-6);
      return [angle(turnOf(rig.armL), Quaternion.Identity()), angle(turnOf(rig.armR), Quaternion.Identity())];
    };
    const [free, leant] = [way(false), way(true)];
    expect(leant[0] / free[0]).toBeCloseTo(0.7, 3);
    expect(leant[1] / free[1]).toBeCloseTo(0.4, 3);
  });

  it("take back half of the body's own lean", () => {
    const [rig, bent] = [figure(), figure()];
    bent.body.rotation.x = bent.stoop + 0.2;
    for (const r of [rig, bent]) go(r, 1);
    expect(angle(rig.chest!.rotationQuaternion!, bent.chest!.rotationQuaternion!)).toBeCloseTo(0.1, 4);
    const lean = (r: CharacterRig): number => new Vector3(0, 1, 0).applyRotationQuaternion(r.chest!.rotationQuaternion!).z;
    expect(lean(bent)).toBeLessThan(lean(rig));
  });

  it("lean a woman's chest 10 degrees further on in a run, less what she stoops, and take a man's back by 3 in a walk", () => {
    const [woman, man] = [figure(), figure()];
    [woman.stoop, man.masculine] = [0, true];
    expect([0, 0.5, 1].map((run) => leanOf(woman, 0, run) / DEG)).toEqual([0, expect.closeTo(5, 6), expect.closeTo(10, 6)]);
    expect(leanOf(woman, 4 * DEG, 1) / DEG).toBeCloseTo(6, 6);
    expect(leanOf(woman, 12 * DEG, 1)).toBe(0);
    expect([0, 0.5].map((run) => leanOf(man, 0, run) / DEG)).toEqual([expect.closeTo(-3, 6), expect.closeTo(-1.5, 6)]);
    expect(leanOf(man, 0.1, 0)).toBe(0);
  });

  it("are each those of the clip the legs step by", () => {
    const pairs = [["walk", "walkUpper"], ["walkLeft", "walkLeftUpper"], ["walkRight", "walkRightUpper"], ["run", "runUpper"], ["runLeft", "runLeftUpper"], ["runRight", "runRightUpper"], ["walkM", "walkMUpper"], ["runM", "runMUpper"]] as const;
    for (const [legs, body] of pairs) {
      const [is, own] = [sampleUpper([[LEG_CLIPS[legs], 1]], 0.3), sampleBody(BODY_CLIPS[body], 0.3 * BODY_CLIPS[body].cycle, true)];
      expect(is.share, legs).toBe(1);
      expect(angle(is.chest, own.chest), legs).toBeLessThan(1e-3);
      is.arms.forEach((v, i) => expect(v, `${legs}, ${i}`).toBeCloseTo(own.arms[i]!, 9));
    }
  });

  it("are not there backwards, and mixed ahead and aside", () => {
    expect(sampleUpper(legWeights(Math.PI, 0), 0.3)).toMatchObject({ share: 0, arms: new Array(18).fill(0) });
    expect(sampleUpper(legWeights(Math.PI / 4, 0.5), 0.3).share).toBeCloseTo(1, 6);
    expect(sampleUpper(legWeights((3 * Math.PI) / 4, 0), 0.3).share).toBeCloseTo(0.5, 6);
    expect(sampleUpper(legWeights(0, 0.5), 0.3).chest.length()).toBeCloseTo(1, 6);
  });

  it("leave a dying figure's arms alone, and one's without a model", () => {
    const rig = figure();
    go(rig, 1);
    rig.dying = 0;
    rig.armL.rotationQuaternion = Quaternion.Identity();
    poseUpper(rig, WALK, 1, 1e-6);
    expect(turnOf(rig.armL).equals(Quaternion.Identity())).toBe(true);
    const bare = figure();
    bare.upper = undefined;
    const was = turnOf(bare.armL);
    go(bare, 1);
    expect(upperShown(bare)).toBe(0);
    expect(turnOf(bare.armL).equals(was)).toBe(true);
  });
});

describe("arms free for the clip", () => {
  it("are those with nothing in them and nothing on", () => {
    const free = (change: Partial<Record<keyof CharacterRig, unknown>>): number => armsFree(Object.assign(figure(), change));
    expect(free({})).toBe(1);
    for (const taken of [{ grip: {} }, { handsBusy: true }, { swing: {} }, { leftHold: {} }, { stagger: 0.1 }, { roll: 0 }, { ladderOut: {} }, { cover: {} }, { aiming: true, drawn: 0.01 }]) expect(free(taken), Object.keys(taken)[0]).toBe(0);
    // A gun in its holster takes none, a guard as much as it is up.
    expect(free({ aiming: true, drawn: 0 })).toBe(1);
    expect(free({ guard: 0.25 })).toBe(0.75);
  });
});

describe("the back", () => {
  const NAMES = ["Spine", "Chest", "UpperChest", "Neck"] as const;
  /** Four bones, one over the other every 10 cm from 1 m up, and a shoulder on the third. */
  const back = () => {
    const nodes = NAMES.map((n) => new TransformNode(`J_Bip_C_${n}`, scene));
    nodes.forEach((n, i) => {
      n.parent = i > 0 ? nodes[i - 1]! : new TransformNode("hips", scene);
      n.position.set(0, i === 0 ? 1 : 0.1, 0);
      n.rotationQuaternion = Quaternion.RotationYawPitchRoll(0.1 * i, 0.05, 0);
    });
    const shoulder = new TransformNode("shoulder", scene);
    shoulder.parent = nodes[2]!;
    return { nodes, shoulder };
  };
  let b: ReturnType<typeof back>;
  const world = (n: TransformNode): Quaternion => {
    for (const p of [...b.nodes, b.shoulder]) p.computeWorldMatrix(true);
    return Quaternion.FromRotationMatrix(n.getWorldMatrix().getRotationMatrix());
  };
  const spineOf = (): SpineBend => {
    const turned = (n: TransformNode): Matrix => {
      for (const p of b.nodes) p.computeWorldMatrix(true);
      return n.getWorldMatrix().getRotationMatrix();
    };
    b.nodes.forEach(turned);
    return new SpineBend(b.nodes, (n) => n.name.replace(/^J_Bip_C_/, "c").toLowerCase(), { toBody: Matrix.Identity(), turnOf: turned, forget: () => undefined, at: (n) => n.getAbsolutePosition().clone() });
  };
  beforeEach(() => {
    b = back();
    b.shoulder.position.set(0.15, 0.1, 0.02);
  });

  it("goes 35, 70 and 100 percent of the way up to the chest, the neck half, and back to where it was", () => {
    const spine = spineOf();
    const before = b.nodes.map((n) => world(n));
    const own = b.nodes.map((n) => n.rotationQuaternion!.clone());
    spine.bend(Quaternion.RotationAxis(new Vector3(0.3, 1, 0.1).normalize(), 40 * DEG));
    expect(b.nodes.map((n, i) => angle(world(n), before[i]!) / DEG)).toEqual([14, 28, 40, 20].map((a) => expect.closeTo(a, 2) as number));
    spine.bend(Quaternion.Identity());
    b.nodes.forEach((n, i) => expect(n.rotationQuaternion!.equalsWithEpsilon(own[i]!, 1e-9)).toBe(true));
    // Straight again it is no longer its: what else turns a bone stays.
    b.nodes[0]!.rotationQuaternion!.copyFrom(own[1]!);
    spine.bend(Quaternion.Identity());
    expect(b.nodes[0]!.rotationQuaternion!.equals(own[1]!)).toBe(true);
    expect(own[1]!.equalsWithEpsilon(own[0]!, 1e-3)).toBe(false);
  });

  it("carries a shoulder where the bones do", () => {
    // `carry` takes the bones as straight at rest; so are these.
    for (const n of b.nodes) n.rotationQuaternion = Quaternion.Identity();
    const straight = spineOf();
    world(b.shoulder);
    const [rest, chest] = [b.shoulder.getAbsolutePosition().clone(), Quaternion.RotationYawPitchRoll(-0.5, 0.4, 0.1)];
    straight.bend(chest);
    world(b.shoulder);
    const went = straight.carry(rest, chest, new Vector3());
    expect(Vector3.Distance(went, b.shoulder.getAbsolutePosition())).toBeLessThan(1e-5);
    expect(Vector3.Distance(went, rest)).toBeGreaterThan(0.05);
  });
});

describe("a backpack on a back that bends", () => {
  it("leans half as far as the chest, turns three quarters as far, and hangs from the same place on the shoulders", () => {
    const rig = figure();
    const pack = new TransformNode("pack", scene);
    const total = (): Quaternion => rig.chest!.rotationQuaternion!.multiply(pack.rotationQuaternion!);
    const fit = 1.2;
    const lie = (chest: Quaternion): void => {
      rig.chest!.rotationQuaternion = chest;
      restPack(rig, pack, fit);
      const strap = new Vector3(0, 0.04, -0.06).scaleInPlace(fit);
      expect(Vector3.Distance(strap.applyRotationQuaternion(pack.rotationQuaternion!).add(pack.position), strap)).toBeLessThan(1e-7);
    };
    lie(Quaternion.RotationAxis(Vector3.Right(), 30 * DEG));
    expect(angle(total(), Quaternion.RotationAxis(Vector3.Right(), 15 * DEG))).toBeLessThan(1e-3);
    lie(Quaternion.RotationAxis(Vector3.Up(), 40 * DEG));
    expect(angle(total(), Quaternion.RotationAxis(Vector3.Up(), 30 * DEG))).toBeLessThan(1e-3);
    lie(Quaternion.Identity());
    expect(pack.position.length()).toBeLessThan(1e-9);
    const bare = figure();
    bare.chest = undefined;
    expect(() => restPack(bare, pack, 1)).not.toThrow();
  });
});
