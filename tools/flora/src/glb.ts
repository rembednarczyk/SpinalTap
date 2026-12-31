/** A part of a model: welded points and the triangles between them. */
export interface Part {
  readonly points: readonly (readonly [number, number, number])[];
  readonly triangles: readonly (readonly [number, number, number])[];
}

interface Gltf {
  readonly accessors: readonly { readonly bufferView: number; readonly byteOffset?: number; readonly componentType: number; readonly count: number }[];
  readonly bufferViews: readonly { readonly byteOffset?: number; readonly byteStride?: number }[];
  readonly materials: readonly { readonly name: string }[];
  readonly meshes: readonly { readonly primitives: readonly { readonly attributes: { readonly POSITION: number }; readonly indices: number; readonly material: number }[] }[];
}

/** The parts of a binary glTF by their materials' names, points at one place (to a tenth of a millimetre) made one. */
export const readParts = (glb: Buffer): ReadonlyMap<string, Part> => {
  if (glb.readUInt32LE(0) !== 0x46546c67) throw new Error("to nie jest plik GLB");
  const size = glb.readUInt32LE(12);
  const g = JSON.parse(glb.subarray(20, 20 + size).toString("utf8")) as Gltf;
  const bin = glb.subarray(28 + size);
  const at = (accessor: number, i: number, k: number): number => {
    const a = g.accessors[accessor]!;
    const v = g.bufferViews[a.bufferView]!;
    const wide = a.componentType === 5123 ? 2 : a.componentType === 5121 ? 1 : 4;
    const o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * (v.byteStride ?? (a.componentType === 5126 ? 12 : wide)) + k * wide;
    return a.componentType === 5126 ? bin.readFloatLE(o) : bin.readUIntLE(o, wide);
  };
  const parts = new Map<string, Part>();
  for (const p of g.meshes.flatMap((m) => m.primitives)) {
    const seen = new Map<string, number>();
    const points: [number, number, number][] = [];
    const weld = Array.from({ length: g.accessors[p.attributes.POSITION]!.count }, (_, i) => {
      const q: [number, number, number] = [at(p.attributes.POSITION, i, 0), at(p.attributes.POSITION, i, 1), at(p.attributes.POSITION, i, 2)];
      const key = q.map((n) => n.toFixed(4)).join();
      const known = seen.get(key) ?? points.push(q) - 1;
      seen.set(key, known);
      return known;
    });
    const n = g.accessors[p.indices]!.count / 3;
    const corner = (i: number): number => weld[at(p.indices, i, 0)]!;
    parts.set(g.materials[p.material]!.name, { points, triangles: Array.from({ length: n }, (_, i) => [corner(3 * i), corner(3 * i + 1), corner(3 * i + 2)] as const) });
  }
  return parts;
};
