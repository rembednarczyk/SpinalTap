import type { GeometrySink } from "./city-kit-data";

/*
 * The driver's door made solid (user's notes of 3.12: open, it showed nothing from inside, a thin
 * line edge on). The bake cuts the door out of the car's one-sided skin (`tools/city_vehicle_doors.py`),
 * so it has an outside only. As Blender's Solidify modifier: a copy of its faces moved inward along the
 * normals by the panel's thickness, wound the other way with the normals turned, and a rim of quads
 * along its open edges joining the two. Unlike the modifier the thickness is the same everywhere (no
 * even-thickness correction at the corners: a door panel is nearly flat) and the rim gets flat normals;
 * the inside keeps the outside's UVs and paint.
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

/** The door's outward normal at each place (the mean of its vertices' there), outward across the car when they cancel. */
const outwardAt = (sink: GeometrySink, first: number, end: number): Map<string, V3> => {
  let sumX = 0;
  const sums = new Map<string, [number, number, number]>();
  for (let v = first; v < end; v++) {
    const k = placeKey(sink.positions, v);
    const n = at(sink.normals, v);
    const s = sums.get(k) ?? [0, 0, 0];
    sums.set(k, [s[0] + n[0], s[1] + n[1], s[2] + n[2]]);
    sumX += sink.positions[v * 3] ?? 0;
  }
  const across: V3 = [sumX < 0 ? -1 : 1, 0, 0];
  return new Map([...sums].map(([k, s]) => [k, Math.hypot(...s) > 1e-3 ? unit(s) : across]));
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
  const out = outwardAt(sink, first, end);
  const outOf = (v: number): V3 => out.get(placeKey(P, v)) ?? [0, 0, 0];
  const add = (v: number, p: V3, n: V3): number => {
    const i = sink.vertexCount;
    sink.positions.push(...p);
    sink.normals.push(...n);
    sink.uvs.push(sink.uvs[v * 2] ?? 0, sink.uvs[v * 2 + 1] ?? 0);
    sink.colors.push(sink.colors[v * 4] ?? 1, sink.colors[v * 4 + 1] ?? 1, sink.colors[v * 4 + 2] ?? 1, sink.colors[v * 4 + 3] ?? 1);
    return i;
  };
  const inward = (v: number): V3 => {
    const [p, o] = [at(P, v), outOf(v)];
    return [p[0] - o[0] * thick, p[1] - o[1] * thick, p[2] - o[2] * thick];
  };
  // The inside: each face moved in, wound the other way, its normals turned.
  const inner = new Map<number, number>();
  for (let v = first; v < end; v++) inner.set(v, add(v, inward(v), sub([0, 0, 0], at(sink.normals, v))));
  for (const [a, b, c] of tris) sink.indices.push(inner.get(a) ?? a, inner.get(c) ?? c, inner.get(b) ?? b);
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
      const depth = unit([-(outOf(a)[0] + outOf(b)[0]), -(outOf(a)[1] + outOf(b)[1]), -(outOf(a)[2] + outOf(b)[2])]);
      let n = unit(cross(sub(pb, pa), depth));
      const away = sub([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2], mid);
      if (dot(n, away) < 0) n = [-n[0], -n[1], -n[2]];
      const [a0, b0, a1, b1] = [add(a, pa, n), add(b, pb, n), add(a, inward(a), n), add(b, inward(b), n)];
      sink.indices.push(b0, a0, a1, b0, a1, b1);
    }
  }
  return [first, sink.vertexCount - first];
};
