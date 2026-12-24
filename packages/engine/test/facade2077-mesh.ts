import type { FacadeFrame, Wall } from "../src/renderer/mapcity/facade-frame";
import { isFront } from "../src/renderer/mapcity/facade2077/assigned";
import type { Block } from "../src/renderer/mapcity/facade2077/front";
import { planFacade2077 } from "../src/renderer/mapcity/facade2077/plan-near";
import { MeshSink } from "../src/renderer/mesh-sink";
import { type FrontCase, clinicCell } from "./facade2077-fixture";

/** The fronts of P3a (ADR-0143) as their tests read them: built near or on a phone, and their faces in the wall's own metres. */

/** A front built, `lite` for the phone's. */
export const near = (c: FrontCase, lite = false): { readonly blocks: readonly Block[]; readonly sink: MeshSink } => {
  const sink = new MeshSink();
  const built = planFacade2077(sink, c.f, lite, clinicCell().over)!;
  return { blocks: built.get(front(c.f))!, sink };
};
/** The longest of its fronts: a corner house has another. */
export const front = (f: FacadeFrame): Wall => f.walls.filter((w) => isFront(f, w)).reduce((a, b) => (b.length > a.length ? b : a));
export const find = (id: string): FrontCase => clinicCell().fronts.find((c) => c.d.id === id)!;
export const luma = (c: readonly number[]): number => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
/** The faces of a mesh over the eave: their first corner's colour and normal, and the corners along the front, over the eave and out from it. */
export const faces = (c: FrontCase, s: MeshSink) => {
  const { a, b, length, nx, nz } = front(c.f);
  const [dx, dz] = [(b.x - a.x) / length, (b.z - a.z) / length];
  const at = (i: number) => {
    const [x, y, z] = [s.positions[i * 3]! - a.x, s.positions[i * 3 + 1]! - c.f.eave, s.positions[i * 3 + 2]! - a.z];
    return { u: x * dx + z * dz, y, out: x * nx + z * nz };
  };
  const found: { readonly color: readonly number[]; readonly up: number; readonly toward: number; readonly corners: readonly { readonly u: number; readonly y: number; readonly out: number }[] }[] = [];
  // Every face starts with the corner its first triangle does, in either winding.
  for (let t = 0; t < s.indices.length; t += 3) {
    const own = [s.indices[t]!, s.indices[t + 1]!, s.indices[t + 2]!];
    const i = own[0]!;
    found.push({ color: s.colors.slice(i * 4, i * 4 + 4), up: s.normals[i * 3 + 1]!, toward: s.normals[i * 3]! * nx + s.normals[i * 3 + 2]! * nz, corners: own.map(at) });
  }
  return found;
};
