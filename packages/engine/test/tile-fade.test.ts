import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { type Mesh, MeshClass, Scene, VertexData } from "../src/babylon";
import { ditherOf } from "../src/npr/body-dither";
import { DETAIL_REACH, FAR_REACH, TileLod } from "../src/renderer/mapcity/detail-tiles";
import { FADE_S } from "../src/renderer/mapcity/tile-fade";

/** A tile's change of level in play (ADR-0143 P3g-2): the new one in over the old, then the old one out. */
const OWN = [0, 1, 2];
const FULL = [3, 4, 5, 6, 7, 8];
const COARSE = [9, 10, 11];
const FAR = [12, 13, 14];

const setup = () => {
  const scene = new Scene(new NullEngine());
  const mesh = new MeshClass("props-0:0", scene);
  const data = new VertexData();
  data.positions = Array.from({ length: 45 }, (_, i) => i);
  data.normals = Array.from({ length: 45 }, (_, i) => (i % 3 === 1 ? 1 : 0));
  data.indices = [0, 1, 2];
  data.applyToMesh(mesh);
  const lod = new TileLod(mesh, Uint16Array.from({ length: 15 }, (_, i) => i), 3, [{ x: 0, z: 0, full: [3, 9], coarse: [9, 12], far: [12, 15] }]);
  const fade = (): Mesh | null => (mesh.getChildMeshes(true).find((m) => m.isEnabled()) as Mesh | undefined) ?? null;
  const drawn = (m: Mesh | null): number[] => [...(m?.getIndices() ?? [])];
  return { scene, mesh, lod, fade, drawn, at: (x: number, dt?: number) => lod.show({ x, z: 0 }, dt) };
};
const STEP = FADE_S / 3;

describe("a tile's change of level in play", () => {
  it("brings the new level in over the old, then takes the old one from under it, with no moment of neither", () => {
    const { mesh, fade, drawn, at } = setup();
    at(DETAIL_REACH - 5);
    expect(drawn(mesh)).toEqual([...OWN, ...FULL]);
    expect(at(DETAIL_REACH + 11, STEP)).toBe(true);
    expect([drawn(mesh), drawn(fade()), ditherOf(fade()!)]).toEqual([[...OWN, ...FULL], COARSE, 1]);
    const seen: number[] = [];
    for (let i = 0; i < 2; i++) {
      at(DETAIL_REACH + 11, STEP);
      seen.push(ditherOf(fade()!));
    }
    expect(seen[0]).toBeCloseTo(2 / 3, 5);
    expect(seen[1]).toBeCloseTo(1 / 3, 5);
    expect(drawn(mesh)).toEqual([...OWN, ...FULL]);
    at(DETAIL_REACH + 11, STEP * 1.1);
    expect([drawn(mesh), drawn(fade()), ditherOf(fade()!)]).toEqual([[...OWN, ...COARSE], FULL, 0]);
    at(DETAIL_REACH + 11, STEP);
    expect(ditherOf(fade()!)).toBeCloseTo(1 / 3, 5);
    at(DETAIL_REACH + 11, STEP);
    at(DETAIL_REACH + 11, STEP * 1.1);
    expect(fade()).toBeNull();
    expect(drawn(mesh)).toEqual([...OWN, ...COARSE]);
  });

  it("holds what falls due meanwhile till its end, then changes that too", () => {
    const { mesh, fade, drawn, at } = setup();
    at(DETAIL_REACH + 5);
    at(DETAIL_REACH - 5, STEP);
    expect(drawn(fade())).toEqual(FULL);
    at(DETAIL_REACH + 11, STEP);
    expect(drawn(fade())).toEqual(FULL);
    for (let i = 0; i < 20; i++) at(DETAIL_REACH + 11, STEP);
    expect(fade()).toBeNull();
    expect(drawn(mesh)).toEqual([...OWN, ...COARSE]);
  });

  it("changes at once without a clock, at first, and after a jump of the camera, one under way too", () => {
    const { mesh, fade, drawn, at } = setup();
    at(DETAIL_REACH - 5, STEP);
    expect([drawn(mesh), fade()]).toEqual([[...OWN, ...FULL], null]);
    at(FAR_REACH + 40, STEP);
    expect([drawn(mesh), fade()]).toEqual([[...OWN, ...FAR], null]);
    at(FAR_REACH + 20, STEP);
    at(FAR_REACH - 4, STEP);
    expect(fade()).not.toBeNull();
    at(FAR_REACH - 5);
    expect([drawn(mesh), fade()]).toEqual([[...OWN, ...COARSE], null]);
  });

  it("draws on the block's own vertices and goes with the block", () => {
    const { scene, mesh, fade, at } = setup();
    at(DETAIL_REACH - 5);
    at(DETAIL_REACH + 11, STEP);
    const shadow = fade()!;
    for (const kind of mesh.getVerticesDataKinds()) expect(shadow.getVertexBuffer(kind)!.getBuffer(), kind).toBe(mesh.getVertexBuffer(kind)!.getBuffer());
    expect(shadow.getTotalVertices()).toBe(mesh.getTotalVertices());
    mesh.dispose(false, false);
    expect(scene.meshes).toHaveLength(0);
  });

  it("leaves the block its vertices when only the second mesh goes", () => {
    const { mesh, fade, at } = setup();
    at(DETAIL_REACH - 5);
    at(DETAIL_REACH + 11, STEP);
    fade()!.dispose();
    for (const kind of mesh.getVerticesDataKinds()) expect(mesh.getVertexBuffer(kind)!.getBuffer(), kind).not.toBeNull();
  });
});
