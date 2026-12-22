import type { FigurePart, FigureShape, Point } from "@seki/engine";

/** A closed box with its front outside, each side cut into `cells` x `cells` squares. */
export const box = (name: string, lo: Point, hi: Point, cells = 1, bone = 0): FigurePart => {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (let axis = 0; axis < 3; axis++)
    for (const side of [0, 1]) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      const first = positions.length / 3;
      for (let i = 0; i <= cells; i++)
        for (let j = 0; j <= cells; j++) {
          const p = [0, 0, 0];
          p[axis] = side === 1 ? hi[axis]! : lo[axis]!;
          p[u] = lo[u]! + ((hi[u]! - lo[u]!) * i) / cells;
          p[v] = lo[v]! + ((hi[v]! - lo[v]!) * j) / cells;
          positions.push(...p);
          normals.push(...[0, 1, 2].map((k) => (k === axis ? side * 2 - 1 : 0)));
        }
      for (let i = 0; i < cells; i++)
        for (let j = 0; j < cells; j++) {
          const a = first + i * (cells + 1) + j;
          const [b, c, d] = [a + cells + 1, a + cells + 2, a + 1];
          indices.push(...(side === 1 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
        }
    }
  return part(name, positions, normals, indices, bone);
};

/** An open tube along an axis, front outside: a sleeve, a neck, a trunk. */
export const tube = (name: string, axis: 0 | 1, at: Point, length: number, radius: number, bone = 0, rings = 40, around = 48): FigurePart => {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i <= rings; i++)
    for (let j = 0; j < around; j++) {
      const a = (2 * Math.PI * j) / around;
      const n = axis === 1 ? [Math.sin(a), 0, Math.cos(a)] : [0, Math.cos(a), Math.sin(a)];
      n.forEach((x, k) => positions.push(at[k]! + x * radius + (k === axis ? (length * i) / rings : 0)));
      normals.push(...n);
    }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < around; j++) {
      const [a, b] = [i * around + j, i * around + ((j + 1) % around)];
      const [c, d] = [a + around, b + around];
      indices.push(a, b, d, a, d, c);
    }
  return part(name, positions, normals, indices, bone);
};

const part = (name: string, positions: number[], normals: number[], indices: number[], bone: number): FigurePart => ({
  name,
  role: null,
  doubleSided: false,
  positions: Float32Array.from(positions),
  normals: Float32Array.from(normals),
  indices: Uint32Array.from(indices),
  bones: new Int16Array(positions.length / 3).fill(bone),
});

export const shifted = <P extends FigurePart>(p: P, by: Point): P => ({ ...p, positions: p.positions.map((x, i) => x + by[i % 3]!) });

/** Two shapes as one part, by the name of the first. */
export const joined = (a: FigurePart, b: FigurePart): FigurePart => ({
  ...a,
  positions: Float32Array.of(...a.positions, ...b.positions),
  normals: Float32Array.of(...a.normals, ...b.normals),
  indices: Uint32Array.of(...a.indices, ...b.indices.map((i) => i + a.positions.length / 3)),
  bones: Int16Array.of(...a.bones, ...b.bones),
});

/** The triangles turned over; `normals` turns those too, as an author who flips a whole part does. */
export const insideOut = (p: FigurePart, normals: boolean): FigurePart => {
  const indices = p.indices.slice();
  for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
  return { ...p, indices, normals: normals ? p.normals.map((x) => -x) : p.normals };
};

export const shapeOf = (parts: readonly FigurePart[], bones: Readonly<Record<string, Point>> = { chead: [0, 1.6, 0] }): FigureShape => ({
  parts,
  boneNames: Object.keys(bones),
  boneAt: Object.values(bones),
});
