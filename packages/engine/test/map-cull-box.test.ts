import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { Frustum } from "@babylonjs/core/Maths/math.frustum";
import { describe, expect, it } from "vitest";
import { Matrix, type Plane, Scene, Vector3 } from "../src/babylon";
import { ToonMaterials } from "../src/npr/toon-material";
import { CellBuilder, type CellBuilderDeps } from "../src/renderer/mapcity/cell-builder";
import { boxOffView, frustumCorners } from "../src/renderer/mapcity/frustum-box";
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

  it("a box ahead reaching far east or deep down stays in the frame (each axis's own face)", () => {
    // Ahead at some 100 m; east past every corner of the view (644 m at most), down 200 m under its eye.
    expect(boxOffView(planes, { x: 280, y: -5, z: 60 }, { x: 1000, y: 5, z: 80 })).toBe(false);
    expect(boxOffView(planes, { x: 280, y: -200, z: 60 }, { x: 320, y: 1, z: 80 })).toBe(false);
    // Wholly west, east, under and over the view.
    expect(boxOffView(planes, { x: -600, y: -5, z: 0 }, { x: -500, y: 5, z: 100 })).toBe(true);
    expect(boxOffView(planes, { x: 700, y: -5, z: 0 }, { x: 800, y: 5, z: 100 })).toBe(true);
    expect(boxOffView(planes, { x: 200, y: -600, z: 0 }, { x: 300, y: -500, z: 100 })).toBe(true);
    expect(boxOffView(planes, { x: 200, y: 500, z: 0 }, { x: 300, y: 600, z: 100 })).toBe(true);
  });

  it("a view with its far plane at infinity has no corners and takes no box off", () => {
    const open = Frustum.GetPlanes(view.multiply(Matrix.PerspectiveFovLH(0.88, 1280 / 720, 0.1, 0)));
    expect(frustumCorners(open)).toBeNull();
    expect(boxOffView(open, { x: 280, y: -5, z: 60 }, { x: 320, y: 5, z: 80 })).toBe(false);
    expect(boxOffView(open, { x: 100, y: -5, z: -200 }, { x: 300, y: 5, z: -100 })).toBe(false);
  });

  it("over random views no box with a point in sight is taken off, and a box taken off has none", () => {
    // mulberry32: the same views and boxes each run.
    let seed = 1843;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const span = (a: number, b: number) => a + (b - a) * rnd();
    const inside = (ps: readonly Plane[], p: Vector3) => ps.every((q) => q.dotCoordinate(p) >= 0);
    let off = 0;
    for (let i = 0; i < 400; i++) {
      const at = new Vector3(span(-500, 500), span(-50, 50), span(-500, 500));
      const dir = new Vector3(span(-1, 1), span(-0.8, 0.8), span(-1, 1)).normalize();
      const [fov, aspect, near, far] = [span(0.4, 1.4), span(0.5, 2.5), span(0.1, 2), span(50, 800)];
      const look = Matrix.LookAtLH(at, at.add(dir), Vector3.Up());
      const ps = Frustum.GetPlanes(look.multiply(Matrix.PerspectiveFovLH(fov, aspect, near, far)));
      // A point in sight (the view's own coordinates to the world's), and a box of any size round it.
      const d = span(near, far * 0.98);
      const ty = Math.tan(fov / 2);
      const seen = Vector3.TransformCoordinates(new Vector3(d * ty * aspect * span(-0.98, 0.98), d * ty * span(-0.98, 0.98), d), Matrix.Invert(look));
      expect(inside(ps, seen)).toBe(true);
      const reach = () => span(0, 1) ** 3 * 1500;
      const round = { min: { x: seen.x - reach(), y: seen.y - reach(), z: seen.z - reach() }, max: { x: seen.x + reach(), y: seen.y + reach(), z: seen.z + reach() } };
      expect(boxOffView(ps, round.min, round.max)).toBe(false);
      // A box anywhere: taken off, none of its points is in sight.
      const c = at.add(new Vector3(span(-1.5, 1.5) * far, span(-1.5, 1.5) * far, span(-1.5, 1.5) * far));
      const h = new Vector3(span(1, 300), span(1, 300), span(1, 300));
      const [min, max] = [c.subtract(h), c.add(h)];
      if (!boxOffView(ps, min, max)) continue;
      off++;
      for (let k = 0; k < 40; k++) {
        const p = new Vector3(k < 8 ? (k & 1 ? max.x : min.x) : span(min.x, max.x), k < 8 ? (k & 2 ? max.y : min.y) : span(min.y, max.y), k < 8 ? (k & 4 ? max.z : min.z) : span(min.z, max.z));
        expect(inside(ps, p)).toBe(false);
      }
    }
    expect(off).toBeGreaterThan(50);
  });
});
