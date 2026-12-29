import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { Scene, StandardMaterial } from "../src/babylon";
import { type MeshPart, SlicedMesh } from "../src/renderer/alchemia/sliced-mesh";
import { MeshSink } from "../src/renderer/mesh-sink";

/** A mesh made a piece of work at a time (G-2265): its parts, then its vertex data one kind each, then its faces. */
describe("SlicedMesh", () => {
  /** `quads` quads, each at its own height. */
  const quads = (n: number) => (sink: MeshSink) => {
    for (let k = 0; k < n; k++) {
      const base = sink.vertexCount;
      sink.positions.push(0, base, 0, 1, base, 0, 1, base, 1, 0, base, 1);
      for (let i = 0; i < 4; i++) {
        sink.normals.push(0, 1, 0);
        sink.uvs.push(0, 0);
        sink.colors.push(1, 1, 1, 1);
      }
      sink.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  };
  const make = (parts: readonly MeshPart<MeshSink>[]) => {
    const scene = new Scene(new NullEngine());
    return { scene, bake: new SlicedMesh(scene, "m", new StandardMaterial("s", scene), parts, () => new MeshSink()) };
  };

  it("is off and not there yet until its last piece", () => {
    const { scene, bake } = make([quads(1), quads(2)]);
    const steps: { made: number; on: boolean; there: boolean }[] = [];
    for (let whole = false; !whole; ) {
      whole = bake.run(() => true);
      steps.push({ made: scene.meshes.length, on: scene.meshes.some((m) => m.isEnabled(false)), there: bake.mesh !== null });
      expect(steps.length).toBeLessThan(20);
    }
    // Two parts, four kinds of vertex data, the faces.
    expect(steps.map((s) => s.made)).toEqual([0, 0, 1, 1, 1, 1, 1]);
    expect(steps.map((s) => s.there)).toEqual([false, false, false, false, false, false, true]);
    expect(steps.some((s) => s.on)).toBe(false);
    expect([...bake.mesh!.getIndices()!]).toEqual([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 8, 10, 11]);
  });

  it("packs a sink once it holds 4096 vertices, not before", () => {
    const sinks: MeshSink[] = [];
    const seen = (n: number) => (sink: MeshSink) => {
      sinks.push(sink);
      quads(n)(sink);
    };
    make([seen(1023), seen(1), seen(1), seen(1)]).bake.run(() => false);
    const [a, b, c, d] = sinks;
    expect([b === a, c === a, d === c]).toEqual([true, false, true]);
  });

  it("makes no mesh of parts that draw nothing, and none once it was let go of", () => {
    const none = make([() => undefined]);
    expect([none.bake.run(() => false), none.bake.mesh, none.scene.meshes.length]).toEqual([true, null, 0]);
    const half = make([quads(1)]);
    for (let k = 0; k < 3; k++) half.bake.run(() => true);
    expect(half.scene.meshes).toHaveLength(1);
    half.bake.dispose();
    expect([half.bake.run(() => false), half.bake.mesh, half.scene.meshes.length]).toEqual([true, null, 0]);
  });
});
