import { type AbstractMesh, BoundingInfo, type Camera, type Mesh, type Scene, SubMesh, Vector3 } from "../../babylon";
import { boxOffView } from "../mapcity/frustum-box";

/**
 * PRÓBA K1/K3 (G-2103), nie do scalenia: drogi odchudzania karty za wyłączonym przełącznikiem `?proba=auta,kafle,...`.
 * `globalThis.__proba` pozwala je przełączać w trakcie jednej gry, więc porównanie pikseli dotyczy tej samej klatki.
 *
 * - `auta`: bufor indeksów floty tylko z wersjami aut pokazanymi teraz;
 * - `kafle` (64 m) i `kafle32`: meble w podsiatkach po kaflu, pomijanych poza kadrem w obrazie i w buforze;
 * - `meble75`: kafle mebli głębiej niż `INK_REACH` nie wchodzą do bufora; `wszystko75`: tak samo każda siatka;
 * - `probki`: bufor wielopróbkowy (uśrednianie z drogi 3); `znormalna`: normalne z głębokości (droga 4).
 */
export type Probe = "auta" | "kafle" | "kafle32" | "meble75" | "wszystko75" | "probki" | "znormalna";

const read = (): Set<string> => new Set(new URLSearchParams(globalThis.location?.search ?? "").get("proba")?.split(",") ?? []);
const probes: Set<string> = ((globalThis as { __proba?: Set<string> }).__proba ??= read());
export const probe = (name: Probe): boolean => probes.has(name);
/** Side of the furniture's tiles, 0 with today's blocks. */
export const tileSide = (): number => (probe("kafle32") ? 32 : probe("kafle") ? 64 : 0);

/** The ink fades out at 70 m and looks at a neighbour up to 7% further (`line-art.ts`). */
export const INK_REACH = 74.9;

type Indices = Uint16Array | Uint32Array;
interface Part {
  readonly key: string;
  readonly indices: number[];
  readonly min: Vector3;
  readonly max: Vector3;
}

/** The triangles of `range` by the tile their middle lies in, with each tile's box. */
const split = (positions: ArrayLike<number>, indices: Indices, [from, to]: readonly [number, number], side: number, into: Map<string, Part>): void => {
  for (let i = from; i < to; i += 3) {
    const v = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3] as const;
    const mid = (k: number) => (positions[v[0] + k]! + positions[v[1] + k]! + positions[v[2] + k]!) / 3;
    const key = `${Math.floor(mid(0) / side)}_${Math.floor(mid(2) / side)}`;
    let part = into.get(key);
    if (!part) into.set(key, (part = { key, indices: [], min: new Vector3(Infinity, Infinity, Infinity), max: new Vector3(-Infinity, -Infinity, -Infinity) }));
    for (const o of v) {
      part.indices.push(o / 3);
      part.min.minimizeInPlaceFromFloats(positions[o]!, positions[o + 1]!, positions[o + 2]!);
      part.max.maximizeInPlaceFromFloats(positions[o]!, positions[o + 1]!, positions[o + 2]!);
    }
  }
};

const tiled = new WeakSet<SubMesh>();

/** Sets `ranges` of `indices` as the mesh's triangles, a submesh a tile: one buffer, each tile drawn only in view. */
export const setTiled = (mesh: Mesh, positions: ArrayLike<number>, indices: Indices, ranges: readonly (readonly [number, number])[], side: number): void => {
  const parts = new Map<string, Part>();
  for (const r of ranges) split(positions, indices, r, side, parts);
  const list = [...parts.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
  const out = new Uint32Array(list.reduce((n, p) => n + p.indices.length, 0));
  let at = 0;
  const starts = list.map((p) => {
    out.set(p.indices, at);
    at += p.indices.length;
    return at - p.indices.length;
  });
  const total = mesh.getTotalVertices();
  mesh.setIndices(out, total);
  mesh.releaseSubMeshes();
  list.forEach((p, i) => {
    // One vertex short of the whole, so Babylon never takes a tile for the global submesh.
    const sub = new SubMesh(0, 0, total - 1, starts[i]!, p.indices.length, mesh, undefined, false);
    const info = new BoundingInfo(p.min, p.max);
    sub.setBoundingInfo(info);
    sub.isInFrustum = (planes) => info.isInFrustum(planes, mesh.cullingStrategy) && !boxOffView(planes, p.min, p.max);
    tiled.add(sub);
  });
};

/** The least view depth of a box (m). */
const nearestDepth = (info: BoundingInfo, camera: Camera): number => {
  const m = camera.getViewMatrix().m;
  let least = Infinity;
  for (const v of info.boundingBox.vectorsWorld) least = Math.min(least, v.x * m[2]! + v.y * m[6]! + v.z * m[10]! + m[14]!);
  return least;
};

const FURNITURE = /^props-/;

/** Whether the geometry buffer draws this submesh: a target of its own draws every submesh of an active mesh, in view or not. */
export const inBuffer = (sub: SubMesh, scene: Scene): boolean => {
  if (tiled.has(sub) && !sub.isInFrustum(scene.frustumPlanes)) return false;
  const all = probe("wszystko75");
  if (!all && !probe("meble75")) return true;
  const mesh: AbstractMesh = sub.getMesh();
  if (!all && !FURNITURE.test(mesh.name)) return true;
  // Skinned figures and thin instances reach out of their own boxes.
  if (mesh.skeleton || (mesh as Mesh).hasThinInstances || !scene.activeCamera) return true;
  return nearestDepth(sub.getBoundingInfo(), scene.activeCamera) <= INK_REACH;
};
