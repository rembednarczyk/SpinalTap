import { readFileSync } from "node:fs";

/*
 * The skin of Mixamo's X Bot, whose file is of a version (6100) neither three.js nor Blender reads: its corners, faces and what each bone
 * moves, for the bones of the clips' own files, which carry no figure. Read from the user's folder; nothing of it goes into the repository.
 */
export interface Skin {
  /** x y z a corner, in the mesh's space (cm). */
  readonly at: readonly number[];
  readonly faces: readonly number[];
  readonly bones: readonly { readonly name: string; /** The mesh's space into the bone's, by columns. */ readonly inverse: readonly number[] }[];
  /** Four bones and their weights a corner. */
  readonly index: readonly number[];
  readonly weight: readonly number[];
}
interface Node {
  readonly name: string;
  readonly props: readonly (number | string)[];
  readonly nodes: readonly Node[];
}

const read = (b: Buffer, at: number): [Node | null, number] => {
  const [end, props, long, name] = [b.readUInt32LE(at), b.readUInt32LE(at + 4), b.readUInt32LE(at + 8), b.readUInt8(at + 12)];
  if (end === 0) return [null, at + 13];
  let p = at + 13 + name;
  const after = p + long;
  const values: (number | string)[] = [];
  for (let i = 0; i < props; i++) {
    const kind = String.fromCharCode(b[p++]!);
    if (kind === "S" || kind === "R") {
      const n = b.readUInt32LE(p);
      values.push(kind === "S" ? b.toString("latin1", p + 4, p + 4 + n) : "");
      p += 4 + n;
    } else if (kind === "D") [values[i], p] = [b.readDoubleLE(p), p + 8];
    else if (kind === "F") [values[i], p] = [b.readFloatLE(p), p + 4];
    else if (kind === "I") [values[i], p] = [b.readInt32LE(p), p + 4];
    else if (kind === "L") [values[i], p] = [Number(b.readBigInt64LE(p)), p + 8];
    else if (kind === "Y") [values[i], p] = [b.readInt16LE(p), p + 2];
    else if (kind === "C") [values[i], p] = [b[p]!, p + 1];
    else throw new Error(`X Bot: nieznana własność ${kind}`);
  }
  const nodes: Node[] = [];
  for (p = after; p < end; ) {
    const [n, next] = read(b, p);
    p = next;
    if (!n) break;
    nodes.push(n);
  }
  return [{ name: b.toString("latin1", at + 13, at + 13 + name), props: values, nodes }, end];
};

export const xBot = (file: string): Skin[] => {
  const b = readFileSync(file);
  const roots: Node[] = [];
  for (let p = 27; p < b.length; ) {
    const [n, next] = read(b, p);
    if (!n) break;
    roots.push(n);
    p = next;
  }
  const under = (n: Node | undefined, name: string): Node[] => n?.nodes.filter((x) => x.name === name) ?? [];
  const values = (n: Node, name: string): number[] => (under(n, name)[0]?.props ?? []) as number[];
  const objects = roots.find((n) => n.name === "Objects");
  /** What each thing hangs from; a name is `name\0\1kind` in one place and `kind::name` in another. */
  const id = (v: number | string | undefined): string => String(v).split("\0\x01").reverse().join("::");
  const links = under(roots.find((n) => n.name === "Connections"), "Connect").map((n) => [id(n.props[1]), id(n.props[2])] as const);
  const clusters = under(objects, "Deformer").filter((n) => n.props[1] === "Cluster");
  return under(objects, "Model").filter((n) => n.props[1] === "Mesh").map((mesh): Skin => {
    const at = values(mesh, "Vertices");
    const skins = links.filter(([, to]) => to === id(mesh.props[0])).map(([from]) => from);
    const own = clusters.filter((c) => links.some(([from, to]) => from === id(c.props[0]) && skins.includes(to)));
    const moved: [number, number][][] = Array.from({ length: at.length / 3 }, () => []);
    const bones = own.map((c, i) => {
      const weights = values(c, "Weights");
      values(c, "Indexes").forEach((v, k) => moved[v]!.push([i, weights[k]!]));
      const bone = links.find(([, to]) => to === id(c.props[0]))?.[0] ?? "";
      return { name: bone.replace(/^.*::/, "").replace(/^mixamorig:?/, ""), inverse: values(c, "Transform") };
    });
    const faces: number[] = [];
    let face: number[] = [];
    for (const v of values(mesh, "PolygonVertexIndex")) {
      face.push(v < 0 ? -v - 1 : v);
      if (v >= 0) continue;
      for (let k = 2; k < face.length; k++) faces.push(face[0]!, face[k - 1]!, face[k]!);
      face = [];
    }
    const four = moved.map((m) => [...m].sort((x, y) => y[1] - x[1]).slice(0, 4));
    return { at, faces, bones, index: four.flatMap((m) => [0, 1, 2, 3].map((k) => m[k]?.[0] ?? 0)), weight: four.flatMap((m) => [0, 1, 2, 3].map((k) => (m[k]?.[1] ?? 0) / (m.reduce((sum, [, w]) => sum + w, 0) || 1))) };
  });
};
