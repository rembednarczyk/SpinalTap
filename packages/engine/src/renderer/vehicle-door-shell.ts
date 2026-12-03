import type { GeometrySink } from "./city-kit-data";

/*
 * The driver's door made solid (user's notes of 3.12: open, it showed nothing from inside, a thin
 * line edge on). The bake cuts the door out of the car's one-sided skin (`tools/city_vehicle_doors.py`),
 * so it has an outside only. As Blender's Solidify modifier: a copy of its faces moved inward by the
 * panel's thickness, wound the other way with the normals turned, and a rim of quads along its open
 * edges joining the two. Unlike the modifier the copy is moved straight in across the car, not along
 * each vertex's normal: along the normals the flange over the window, bent down, carried it 6 cm over
 * the roof and folded faces over (verifier, 3.12); a door is nearly flat across the car. The rim gets
 * flat normals; the inside keeps the outside's UVs and paint.
 */

/** How thick the door is (m): a car door's skin, frame and trim. */
export const DOOR_THICK = 0.06;

/** A vertex's place rounded to 0.1 mm: the cut splits vertices along seams with the same place. */
const placeKey = (p: readonly number[], v: number): string => `${Math.round((p[v * 3] ?? 0) * 1e4)},${Math.round((p[v * 3 + 1] ?? 0) * 1e4)},${Math.round((p[v * 3 + 2] ?? 0) * 1e4)}`;

type V3 = readonly [number, number, number];

const at = (a: readonly number[], v: number): V3 => [a[v * 3] ?? 0, a[v * 3 + 1] ?? 0, a[v * 3 + 2] ?? 0];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0];
};

/** The door's side across the car (-1 left, 1 right): where its vertices lie on the whole. */
const sideOf = (P: readonly number[], first: number, end: number): number => {
  let sumX = 0;
  for (let v = first; v < end; v++) sumX += P[v * 3] ?? 0;
  return sumX < 0 ? -1 : 1;
};

/**
 * The door's range [first, count] of `sink` made solid: the inside and the rim are added after it, so
 * the range grows to cover them. Only when the door is the sink's last range (as the bake leaves it);
 * otherwise the range as it was.
 */
export const solidDoor = (sink: GeometrySink, [first, count]: readonly [number, number], thick = DOOR_THICK): readonly [number, number] => {
  const end = first + count;
  if (count <= 0 || end !== sink.vertexCount) return [first, count];
  const P = sink.positions;
  const tris: [number, number, number][] = [];
  for (let i = 0; i < sink.indices.length; i += 3) {
    const t: [number, number, number] = [sink.indices[i] ?? 0, sink.indices[i + 1] ?? 0, sink.indices[i + 2] ?? 0];
    if (t.every((v) => v >= first && v < end)) tris.push(t);
  }
  // In across the car by the thickness: a move alone keeps each face's shape, so its turned winding
  // agrees with its turned normals, and the door stays within its own height and length (its hinge and
  // its top under the roof's line when shut).
  const into: V3 = [-sideOf(P, first, end) * thick, 0, 0];
  const add = (v: number, p: V3, n: V3): number => {
    const i = sink.vertexCount;
    sink.positions.push(...p);
    sink.normals.push(...n);
    sink.uvs.push(sink.uvs[v * 2] ?? 0, sink.uvs[v * 2 + 1] ?? 0);
    sink.colors.push(sink.colors[v * 4] ?? 1, sink.colors[v * 4 + 1] ?? 1, sink.colors[v * 4 + 2] ?? 1, sink.colors[v * 4 + 3] ?? 1);
    return i;
  };
  const inward = (v: number): V3 => {
    const p = at(P, v);
    return [p[0] + into[0], p[1] + into[1], p[2] + into[2]];
  };
  // The inside: each face moved in, wound the other way, its normals turned.
  const inner = new Map<number, number>();
  for (let v = first; v < end; v++) inner.set(v, add(v, inward(v), sub([0, 0, 0], at(sink.normals, v))));
  for (const [a, b, c] of tris) sink.indices.push(inner.get(a) ?? a, inner.get(c) ?? c, inner.get(b) ?? b);
  // How the skin's faces are wound to their normals: 1 with the geometric normal (b - a) × (c - a) along
  // the vertices' normals, -1 against (as this model is: Babylon draws clockwise faces as the front).
  let lean = 0;
  for (const [a, b, c] of tris) {
    const g = cross(sub(at(P, b), at(P, a)), sub(at(P, c), at(P, a)));
    lean += dot(g, at(sink.normals, a)) + dot(g, at(sink.normals, b)) + dot(g, at(sink.normals, c));
  }
  const wound = lean < 0 ? -1 : 1;
  // The rim along the open edges (one face's only, by place): a quad wound against the face's edge a -> b.
  const edgeKey = (a: number, b: number): string => [placeKey(P, a), placeKey(P, b)].sort().join("|");
  const uses = new Map<string, number>();
  for (const t of tris) for (let e = 0; e < 3; e++) uses.set(edgeKey(t[e]!, t[(e + 1) % 3]!), (uses.get(edgeKey(t[e]!, t[(e + 1) % 3]!)) ?? 0) + 1);
  for (const t of tris) {
    const mid = at(P, t[0]).map((x, i) => (x + at(P, t[1])[i]! + at(P, t[2])[i]!) / 3) as unknown as V3;
    for (let e = 0; e < 3; e++) {
      const [a, b] = [t[e]!, t[(e + 1) % 3]!];
      if (uses.get(edgeKey(a, b)) !== 1) continue;
      const [pa, pb] = [at(P, a), at(P, b)];
      let n = unit(cross(sub(pb, pa), into));
      const away = sub([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2], mid);
      if (dot(n, away) < 0) n = [-n[0], -n[1], -n[2]];
      const [a0, b0, a1, b1] = [add(a, pa, n), add(b, pb, n), add(a, inward(a), n), add(b, inward(b), n)];
      // Wound as the skin's faces are to their normals (the model's front is clockwise, Babylon's).
      const facing = dot(cross(sub(pa, pb), sub(inward(a), pb)), n) * wound >= 0;
      if (facing) sink.indices.push(b0, a0, a1, b0, a1, b1);
      else sink.indices.push(b0, a1, a0, b0, b1, a1);
    }
  }
  return [first, sink.vertexCount - first];
};
