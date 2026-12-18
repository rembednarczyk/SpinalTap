import type { Mesh, Plane } from "../../babylon";

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** The point where three planes meet, or null where two of them run parallel. */
const meet = (a: Plane, b: Plane, c: Plane): Point | null => {
  const [n1, n2, n3] = [a.normal, b.normal, c.normal];
  // n2 × n3, n3 × n1, n1 × n2
  const x23 = { x: n2.y * n3.z - n2.z * n3.y, y: n2.z * n3.x - n2.x * n3.z, z: n2.x * n3.y - n2.y * n3.x };
  const x31 = { x: n3.y * n1.z - n3.z * n1.y, y: n3.z * n1.x - n3.x * n1.z, z: n3.x * n1.y - n3.y * n1.x };
  const x12 = { x: n1.y * n2.z - n1.z * n2.y, y: n1.z * n2.x - n1.x * n2.z, z: n1.x * n2.y - n1.y * n2.x };
  const det = n1.x * x23.x + n1.y * x23.y + n1.z * x23.z;
  if (Math.abs(det) < 1e-9) return null;
  const p = {
    x: -(a.d * x23.x + b.d * x31.x + c.d * x12.x) / det,
    y: -(a.d * x23.y + b.d * x31.y + c.d * x12.y) / det,
    z: -(a.d * x23.z + b.d * x31.z + c.d * x12.z) / det,
  };
  return Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z) ? p : null;
};

/**
 * The view's eight corners from its planes in Babylon's order (near, far, left, right, top, bottom), or null for a view
 * that is not closed (a far plane at infinity).
 */
export const frustumCorners = (planes: readonly Plane[]): Point[] | null => {
  const [near, far, left, right, top, bottom] = planes;
  if (!near || !far || !left || !right || !top || !bottom) return null;
  const out: Point[] = [];
  for (const depth of [near, far])
    for (const side of [left, right])
      for (const edge of [top, bottom]) {
        const p = meet(depth, side, edge);
        if (!p) return null;
        out.push(p);
      }
  return out;
};

/**
 * Whether the box `min`..`max` lies wholly off the view: every corner of the view past one of its faces. Babylon's own
 * test only asks the converse (every corner of the box past one plane of the view), so a box as large as a map tile
 * whose near edge reaches past the side of the view, and whose side edge past its far plane, passed it with nothing of
 * it in sight: on PR #1843 the tiles of Czechówka with Niecała's chunks grew west and two of them, 520 m off, came into
 * the frame of the building site at Zielona 5A (four draw calls over its budget).
 */
export const boxOffView = (planes: readonly Plane[], min: Point, max: Point): boolean => {
  const corners = frustumCorners(planes);
  if (!corners) return false;
  const all = (past: (p: Point) => boolean) => corners.every(past);
  return (
    all((p) => p.x < min.x) || all((p) => p.x > max.x) || all((p) => p.y < min.y) || all((p) => p.y > max.y) || all((p) => p.z < min.z) || all((p) => p.z > max.z)
  );
};

/**
 * A large static mesh of the map (a tile's terrain, a cell's ground, a block's far props) culled by both tests: Babylon's,
 * then the view's corners against its box (`boxOffView`).
 */
export const cullByBox = (mesh: Mesh): Mesh => {
  const own = mesh.isInFrustum.bind(mesh);
  mesh.isInFrustum = (planes, strategy) => {
    if (!own(planes, strategy)) return false;
    const box = mesh.getBoundingInfo().boundingBox;
    return !boxOffView(planes, box.minimumWorld, box.maximumWorld);
  };
  return mesh;
};
