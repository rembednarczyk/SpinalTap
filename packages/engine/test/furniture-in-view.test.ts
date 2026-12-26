import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { describe, expect, it } from "vitest";
import { FreeCamera, MeshClass, Scene, Vector3, VertexBuffer } from "../src/babylon";
import { DETAIL_TILE } from "../src/renderer/mapcity/detail-tiles";
import { furnitureInView } from "../src/renderer/trial/furniture-in-view";

/** The window of `?koszt=karta` that draws the furniture as blocks cut into tiles would (ADR-0079, plan `odchudzanie-miasta` K3). */

const setup = () => {
  const scene = new Scene(new NullEngine());
  const camera = new FreeCamera("cam", new Vector3(0, 2, 0), scene);
  // Along +x, some 45 degrees up and down and as much to the sides.
  camera.setTarget(new Vector3(10, 2, 0));
  camera.maxZ = 500;
  camera.fov = Math.PI / 2;
  /** A mesh of one small triangle at each place. */
  const block = (name: string, places: readonly (readonly [number, number])[]) => {
    const mesh = new MeshClass(name, scene);
    mesh.setVerticesData(VertexBuffer.PositionKind, new Float32Array(places.flatMap(([x, z]) => [x, 0, z, x + 1, 0, z, x, 1, z])));
    mesh.setIndices(new Uint32Array(places.flatMap((_, i) => [i * 3, i * 3 + 1, i * 3 + 2])), places.length * 3);
    return mesh;
  };
  /** Which of its places a mesh draws. */
  const drawn = (mesh: MeshClass) => {
    const list = [...mesh.getIndices()!];
    return list.filter((v, i) => i % 3 === 0 && v !== list[i + 1]).map((v) => v / 3);
  };
  const cut = () => {
    scene.setTransformMatrix(camera.getViewMatrix(true), camera.getProjectionMatrix());
    return furnitureInView(scene.meshes, scene.frustumPlanes);
  };
  return { block, drawn, cut };
};

describe("the furniture in view alone", () => {
  it("draws a tile whole where any of it reaches into the view, and nothing of one behind the camera or beside it", () => {
    const { block, drawn, cut } = setup();
    const t = DETAIL_TILE;
    const mesh = block("props-0:0", [
      [t * 1.5, 0.2 * t],
      // Behind, in a tile of its own.
      [-t * 1.5, 0.2 * t],
      // Beside: 150 m to the side at 30 m ahead, then its neighbour that shares the first one's tile.
      [30, 2.4 * t],
      [t * 1.9, 0.9 * t],
      // Behind the camera, in the tile of one ahead of it.
      [1, 0.9 * t],
      [t * 0.9, 0.5 * t],
    ]);
    const whole = mesh.getIndices();
    const back = cut();
    expect(drawn(mesh)).toEqual([0, 3, 4, 5]);
    expect([mesh.subMeshes.length, mesh.subMeshes[0]!.indexCount]).toEqual([1, 12]);
    back();
    expect(mesh.getIndices()).toBe(whole);
    expect(mesh.subMeshes[0]!.indexCount).toBe(18);
  });

  it("takes out a tile past the view's far corner too, which no single side of the view leaves out", () => {
    const { block, drawn, cut } = setup();
    // The view ends 500 m ahead and 1000 m to the side there: this tile begins short of the one and lies past the other.
    const mesh = block("props-0:0", [
      [40, 5],
      [455, 1005],
      [505, 1005],
    ]);
    cut();
    expect(drawn(mesh)).toEqual([0]);
  });

  it("measures tiles of 64 m, those the plan is about", () => {
    const { block, drawn, cut } = setup();
    // One in view and one out of it: in the same tile, in two either side of a line of 128 m and in two that 128 m would hold.
    const [one, two, three] = [block("props-0:0", [[60, 70], [2, 70]]), block("props-0:1", [[70, 5], [-3, 5]]), block("props-0:2", [[30, 5], [30, 100]])];
    cut();
    expect([DETAIL_TILE, drawn(one), drawn(two), drawn(three)]).toEqual([64, [0, 1], [0], [0]]);
  });

  it("leaves the far furniture, the halos and what is hidden alone, and a block with nothing in view one folded triangle", () => {
    const { block, drawn, cut } = setup();
    const behind: [number, number][] = [[-100, 0], [-100, 5]];
    const others = ["props-far-0:0", "props-halo", "map-near-0:0", "propsy"].map((name) => block(name, behind));
    const hidden = block("props-1:0", behind);
    hidden.setEnabled(false);
    const mesh = block("props-0:0", behind);
    const back = cut();
    for (const m of [...others, hidden]) expect(drawn(m), m.name).toEqual([0, 1]);
    expect([drawn(mesh), mesh.getTotalIndices()]).toEqual([[], 3]);
    back();
    expect(drawn(mesh)).toEqual([0, 1]);
  });

  it("does not undo a block's own change of its triangles, nor touch one gone meanwhile", () => {
    const { block, drawn, cut } = setup();
    const [mesh, gone] = [block("props-0:0", [[-100, 0], [100, 0]]), block("props-0:1", [[-100, 0]])];
    const back = cut();
    mesh.setIndices(new Uint32Array([0, 1, 2]), 6);
    gone.dispose();
    back();
    expect(drawn(mesh)).toEqual([0]);
  });
});
