import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { MeshClass, Scene, VertexBuffer } from "../src/babylon";
import { VertexRanges } from "../src/renderer/vertex-ranges";
import { mirrorCard } from "./fixtures/card-mirror";

/** The written vertices of a shared mesh go to the card, and no others (ADR-0079, plan `odchudzanie-miasta` stage 4). */
describe("written vertex ranges", () => {
  it("come in the buffer's order, those that touch or overlap as one, whatever order they were written in", () => {
    const r = new VertexRanges();
    expect(r.any).toBe(false);
    r.add(5, 0);
    expect(r.any).toBe(false);
    for (const [from, count] of [[40, 10], [10, 5], [15, 5], [12, 2], [45, 10], [60, 1]] as const) r.add(from, count);
    expect(r.any).toBe(true);
    expect(r.merged()).toEqual([{ from: 10, to: 20 }, { from: 40, to: 55 }, { from: 60, to: 61 }]);
    r.clear();
    expect(r.any).toBe(false);
    expect(r.merged()).toEqual([]);
  });

  it("go up to their own places in each buffer, once, and the mesh keeps the array it was laid out with", () => {
    const engine = new NullEngine();
    const card = mirrorCard(engine);
    const mesh = new MeshClass("shared", new Scene(engine));
    const positions = new Float32Array(30);
    const normals = new Float32Array(30);
    mesh.setVerticesData(VertexBuffer.PositionKind, positions, true, 3);
    mesh.setVerticesData(VertexBuffer.NormalKind, normals, true, 3);
    positions.fill(1);
    normals.fill(2);
    const ranges = new VertexRanges();
    ranges.add(2, 3);
    ranges.add(8, 1);
    ranges.send(mesh, { [VertexBuffer.PositionKind]: positions, [VertexBuffer.NormalKind]: normals });
    const sent = (value: number) => Array.from({ length: 30 }, (_, i) => ([2, 3, 4, 8].includes(Math.floor(i / 3)) ? value : 0));
    expect([...card.of(mesh, "position")]).toEqual(sent(1));
    expect([...card.of(mesh, "normal")]).toEqual(sent(2));
    expect([card.calls, card.floats]).toEqual([4, 24]);
    // A lost context makes the buffers again from these.
    expect(mesh.getVerticesData(VertexBuffer.PositionKind, false, false)).toBe(positions);
    ranges.send(mesh, { [VertexBuffer.PositionKind]: positions });
    expect(card.calls).toBe(4);
  });
});
