import { type AbstractMesh, BoundingInfo, type Mesh, type Plane, Vector3, VertexBuffer } from "../../babylon";
import { DETAIL_TILE } from "../mapcity/detail-tiles";
import { boxOffView } from "../mapcity/frustum-box";

/** The furniture's detailed blocks, 256 m each and drawn whole: neither the far ones nor the halos. */
const BLOCK = /^props-(?!far-|halo)/;

interface Tile {
  readonly min: Vector3;
  readonly max: Vector3;
  shown: boolean;
}

/**
 * The triangles of `mesh` whose tile of `DETAIL_TILE` metres reaches into the view the planes bound: what blocks cut into
 * tiles would draw of it (ADR-0079, plan `odchudzanie-miasta` K3). A triangle belongs to the tile its middle lies in, a tile
 * is as large as its triangles.
 */
export const trianglesInView = (positions: ArrayLike<number>, indices: ArrayLike<number>, planes: readonly Plane[]): Uint32Array => {
  const tiles = new Map<string, Tile>();
  const of: Tile[] = [];
  let [last, lastX, lastZ, shown] = [null as Tile | null, 0, 0, 0];
  const tileOf = (x: number, z: number): Tile => {
    const [tx, tz] = [Math.floor(x / DETAIL_TILE), Math.floor(z / DETAIL_TILE)];
    // The triangles of one piece come one after another.
    if (last && tx === lastX && tz === lastZ) return last;
    [lastX, lastZ] = [tx, tz];
    last = tiles.get(`${tx}:${tz}`) ?? { min: new Vector3(Infinity, Infinity, Infinity), max: new Vector3(-Infinity, -Infinity, -Infinity), shown: false };
    tiles.set(`${tx}:${tz}`, last);
    return last;
  };
  // Millions of them: nothing is made for a triangle.
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3];
    const tile = tileOf((positions[a]! + positions[b]! + positions[c]!) / 3, (positions[a + 2]! + positions[b + 2]! + positions[c + 2]!) / 3);
    for (let k = 0; k < 3; k++) {
      const o = indices[i + k]! * 3;
      tile.min.minimizeInPlaceFromFloats(positions[o]!, positions[o + 1]!, positions[o + 2]!);
      tile.max.maximizeInPlaceFromFloats(positions[o]!, positions[o + 1]!, positions[o + 2]!);
    }
    of.push(tile);
  }
  for (const tile of tiles.values()) tile.shown = new BoundingInfo(tile.min, tile.max).isInFrustum(planes as Plane[]) && !boxOffView(planes, tile.min, tile.max);
  const out = new Uint32Array(indices.length);
  of.forEach((tile, t) => {
    if (tile.shown) for (let k = 0; k < 3; k++) out[shown++] = indices[t * 3 + k]!;
  });
  return out.slice(0, shown);
};

/**
 * Takes the triangles behind the camera and beside it out of the furniture's blocks, for as long as the camera stands still:
 * the picture stays as it is, and the frame gets shorter by as much as tiles would make it at the most (they cost draw calls,
 * this does not). Returns what puts them back; a block built again meanwhile stays as it was built.
 */
export const furnitureInView = (meshes: readonly AbstractMesh[], planes: readonly Plane[]): (() => void) => {
  const back: (() => void)[] = [];
  for (const mesh of meshes as readonly Mesh[]) {
    if (!BLOCK.test(mesh.name) || !mesh.isEnabled()) continue;
    const [positions, whole] = [mesh.getVerticesData(VertexBuffer.PositionKind), mesh.getIndices()];
    if (!positions || !whole) continue;
    const kept = trianglesInView(positions, whole, planes);
    // One triangle folded into a point where none is left: a mesh with no indices would not do.
    const cut = kept.length > 0 ? kept : new Uint32Array(3);
    mesh.setIndices(cut, mesh.getTotalVertices());
    back.push(() => {
      if (!mesh.isDisposed() && mesh.getIndices() === cut) mesh.setIndices(whole, mesh.getTotalVertices());
    });
  }
  return () => back.forEach((put) => put());
};
