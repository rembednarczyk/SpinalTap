import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Frustum } from "@babylonjs/core/Maths/math.frustum";
import { describe, expect, it } from "vitest";
import { Matrix, Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CellBuilder, type CellBuilderDeps } from "../src/renderer/mapcity/cell-builder";
import { boxOffView } from "../src/renderer/mapcity/frustum-box";
import type { TerrainEntry } from "../src/renderer/mapcity/map-entries";
import type { WorldProp } from "../src/renderer/mapcity/prop-batch";
import { buildFar, newBlock } from "../src/renderer/mapcity/prop-block";
import type { PropPoles } from "../src/renderer/mapcity/prop-poles";

/**
 * The frame of the building site at Zielona 5A (`zielona-budowa-tpp`, e2e/npr-perf.spec.ts) as the TPP camera sees it
 * on PR #1843: its eye, its way north-east, its vertical field of view (0.88) and its far plane (320 m, CameraRig).
 */
const eye = new Vector3(235.9, 0.8, -7.2);
const view = Matrix.LookAtLH(eye, eye.add(new Vector3(0.6249, 0, 0.7807)), Vector3.Up());
const planes = Frustum.GetPlanes(view.multiply(Matrix.PerspectiveFovLH(0.88, 1280 / 720, 0.1, 320)));

const scene = new Scene(new NullEngine());
const builder = new CellBuilder({ scene, materials: new ToonMaterials(scene) } as unknown as CellBuilderDeps);

/** A flat terrain grid over `minX`..`maxX`, `minZ`..`maxZ` at height -10, cells of 10 m. */
const terrain = (minX: number, maxX: number, minZ: number, maxZ: number): TerrainEntry => {
  const cols = (maxX - minX) / 10 + 1;
  const rows = (maxZ - minZ) / 10 + 1;
  return {
    grid: { originX: minX, originZ: minZ, cell: 10, cols, rows, heights: new Array<number>(cols * rows).fill(-10) },
    open: undefined,
    bounds: { minX, maxX, minZ, maxZ },
    mesh: null,
  };
};

describe("map meshes as large as a tile are culled by their box against the view (PR #1843)", () => {
  it("Czechówka's tile 0_2 with Niecała's chunk (x -50..310, z 580..790) is off the frame of the site at Zielona", () => {
    // Its near west corner is within the far plane's reach and its east corner within the side planes, so the box passes
    // Babylon's test, and the frame paid its colour pass and its G-buffer for nothing in sight.
    const mesh = builder.terrain("0_2", [terrain(-50, 100, 580, 790), terrain(100, 310, 580, 790)])!;
    mesh.computeWorldMatrix(true);
    expect(mesh.getBoundingInfo().isInFrustum(planes)).toBe(true);
    expect(mesh.isInFrustum(planes)).toBe(false);
  });

  it("a tile ahead (Czechówka's 0_1, z 160..580) stays in the frame", () => {
    const mesh = builder.terrain("0_1", [terrain(-50, 100, 160, 370), terrain(100, 310, 160, 370)])!;
    mesh.computeWorldMatrix(true);
    expect(mesh.isInFrustum(planes)).toBe(true);
  });

  it("a block's far props past the frame's corner (block 0:2, x -3..251, z 514..763) are off it", () => {
    const tree = (x: number, z: number): WorldProp => ({ prop: "tree", x, y: -15, z, yaw: 0, shape: 0, scale: 1 });
    const poles = { isPole: () => false, pole: null, props: null, models: null, dog: null, far: null } as unknown as PropPoles;
    const block = { ...newBlock("0:2"), pieces: new Map([[1, [tree(-3, 514), tree(251, 763)]]]) };
    buildFar({ scene, materials: new ToonMaterials(scene), quality: "high", poles }, block);
    const far = block.far!;
    far.computeWorldMatrix(true);
    expect(far.getBoundingInfo().isInFrustum(planes)).toBe(true);
    expect(far.isInFrustum(planes)).toBe(false);
  });

  it("a box that meets the view only by its edges is not taken off it", () => {
    // Round the eye, and a thin wall straight ahead across the whole view at 200 m.
    expect(boxOffView(planes, { x: 230, y: 0, z: -10 }, { x: 240, y: 2, z: -5 })).toBe(false);
    expect(boxOffView(planes, { x: 0, y: -50, z: 150 }, { x: 600, y: 50, z: 152 })).toBe(false);
    // Behind the eye.
    expect(boxOffView(planes, { x: 100, y: -5, z: -200 }, { x: 300, y: 5, z: -100 })).toBe(true);
  });
});
