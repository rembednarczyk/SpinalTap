import { Bone, Matrix, NullEngine, Quaternion, Scene, Skeleton, TransformNode, Vector3 } from "@babylonjs/core";
import { expect, it } from "vitest";
import { bindPose } from "../src/bind-pose.ts";
import { SHEETS } from "../src/sheets.ts";

const REST = new Vector3(0.1, 0, 0);
const figure = (names: readonly string[]) => {
  const scene = new Scene(new NullEngine());
  const skeleton = new Skeleton("s", "s", scene);
  const nodes = names.map((name) => {
    const node = new TransformNode(name, scene);
    node.position.set(1, 2, 3);
    node.rotationQuaternion = Quaternion.FromEulerAngles(0.3, 0.2, 0.1);
    new Bone(name, skeleton, null, Matrix.Translation(REST.x, REST.y, REST.z)).linkTransformNode(node);
    return node;
  });
  const body = new TransformNode("body", scene);
  body.position.set(0.1, 0, -0.2);
  body.rotation.set(0.3, 0.3, 0);
  return { body, skeleton, nodes };
};
/** Where a point one metre along the side the arm points to in the T goes. */
const hand = (node: TransformNode, x: 1 | -1) => new Vector3(x, 0, 0).applyRotationQuaternion(node.rotationQuaternion!);

it("puts the file's bones to rest and leaves the engine's own where they are", () => {
  const { body, skeleton, nodes } = figure(["J_Bip_C_Spine", "J_Bip_L_UpperArm", "J_Bip_R_UpperArm"]);
  const dent = new Bone("dent-left", skeleton, null, Matrix.Identity());
  dent.setPosition(new Vector3(0, 5, 0));
  bindPose(body, [skeleton], 58);
  for (const node of nodes) expect(node.position.equalsWithEpsilon(REST)).toBe(true);
  expect(nodes[0]!.rotationQuaternion!.equalsWithEpsilon(Quaternion.Identity())).toBe(true);
  expect(dent.getPosition().y).toBe(5);
  expect([body.position.length(), body.rotation.length()]).toEqual([0, 0]);
});

it("lets both arms down by the same angle", () => {
  const { body, skeleton, nodes } = figure(["e1-m-J_Bip_L_UpperArm", "e1-m-J_Bip_R_UpperArm", "e1-m-J_Sec_L_UpperArm"]);
  bindPose(body, [skeleton, skeleton], 58);
  const [left, right] = [hand(nodes[0]!, -1), hand(nodes[1]!, 1)];
  expect(left.y).toBeCloseTo(-Math.sin((58 * Math.PI) / 180), 5);
  expect(right.y).toBeCloseTo(left.y, 5);
  expect(right.x).toBeCloseTo(-left.x, 5);
});

it("says so when the file has no such arms", () => {
  const { body, skeleton } = figure(["J_Bip_C_Spine"]);
  expect(() => bindPose(body, [skeleton], 58)).toThrow(/0 kości ramion/);
});

it("draws the seven reference views at one scale, the figure turned and the light left alone", () => {
  const { cells } = SHEETS.orto[0];
  expect(cells.map((c) => c.label)).toEqual(["przód", "trzy czwarte", "bok prawy", "tył", "bok lewy", "z góry", "z dołu"]);
  expect(cells.map((c) => c.camera)).toEqual([...Array<object>(5).fill({ ortho: true, height: 1.85 }), { ortho: true, height: 1.85, from: "above" }, { ortho: true, height: 1.85, from: "below" }]);
  expect(cells.map((c) => Math.round(((c.who.badany?.yaw ?? 0) * -180) / Math.PI))).toEqual([0, 45, 90, 180, 270, 0, 0]);
});
