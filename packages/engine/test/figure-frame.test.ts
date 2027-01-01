import { expect, it } from "vitest";
import { TransformNode, Vector3, VertexBuffer } from "../src/babylon";
import { clothOf } from "../src/renderer/model-apron";
import { clothBones, clothScene, tube } from "./cloth-figure";

it("a figure's middle, height and way are read of every mesh on its skeleton once, however its body leans and wherever it went (ADR-0132 E8s)", () => {
  const scene = clothScene();
  const bones = clothBones(scene);
  const body = new TransformNode("body", scene);
  const [top, legs, twin] = [
    tube(bones, "torso", { from: 0.9, to: 1.4, radius: 0.15, row: 0.1 }),
    tube(bones, "legs", { from: 0, to: 0.9, radius: 0.1, row: 0.1 }),
    tube(bones, "torso", { from: 0.9, to: 1.4, radius: 0.15, row: 0.1 }),
  ];
  // A file's meshes may share one buffer: its points count once.
  for (const kind of [VertexBuffer.PositionKind, VertexBuffer.NormalKind]) twin.setVerticesBuffer(top.getVertexBuffer(kind)!);
  top.position.z = twin.position.z = 0.1;
  // Known where it stood before, and turned since.
  body.computeWorldMatrix(true);
  body.rotation.set(0.6, Math.PI / 2, 0);
  const { frame } = clothOf([top, twin, legs], body, true)!;
  expect(frame.up).toBeCloseTo(0, 5);
  expect(frame.height).toBeCloseTo(1.4, 5);
  expect(frame.forward.asArray().map((v) => Math.round(v * 1e6) / 1e6)).toEqual([1, 0, 0]);
  // 216 points of the top 10 cm aside of the 360 of the legs, the middle between the two sides' ends: -0.1 and 0.25.
  expect(Vector3.Dot(frame.centre, frame.right)).toBeCloseTo(frame.right.z * 0.075, 4);
  expect(frame.centre.y).toBeCloseTo((216 * 1.15 + 360 * 0.45) / 576, 3);
  scene.getEngine().dispose();
});
