import { type AbstractMesh, type Matrix, Vector3, VertexBuffer } from "../babylon";
import { plainWeights } from "../npr/cloth-dent";
import { normaliseBoneName } from "./bone-names";

/**
 * What a belt lies on (ADR-0132 E14i): the clothes of a figure at rest, in the measures of its body
 * (metres, +Y up, +Z ahead, +X its right), each point with its bones, so that what is laid on it bends with it.
 */

/** Shares of the skeleton's bones, by their number in it. */
export type Shares = ReadonlyMap<number, number>;

export interface SurfacePoint {
  readonly at: Vector3;
  readonly on: Shares;
  /** Of a garment worn over the model's own clothes, or of what was laid over it. */
  readonly outer: boolean;
}

/** Where a line from outside comes to the clothes: how far along it, the bones there. */
export interface Hit {
  readonly far: number;
  readonly on: Shares;
  readonly outer: boolean;
}

type Face = readonly [number, number, number];

/** Bones whose cloth and skin no belt goes round: the arms held out at rest, the head, what hangs on springs. */
const ASIDE = /(upperarm|lowerarm|hand|thumb|index|middle|ring|little|head|neck|hair|eye|face|sec|dent)/;

export const mixed = (parts: readonly (readonly [Shares, number])[]): Shares => {
  const sum = new Map<number, number>();
  for (const [on, by] of parts) for (const [bone, w] of on) sum.set(bone, (sum.get(bone) ?? 0) + w * by);
  const four = [...sum].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const all = four.reduce((n, [, w]) => n + w, 0) || 1;
  return new Map(four.map(([bone, w]) => [bone, w / all]));
};

export class CarrySurface {
  private readonly points: SurfacePoint[] = [];
  private readonly triangles: Face[] = [];

  /** Adds what `mesh` draws; `toBody` takes its points at rest to the body's measures; `outer` for a garment. */
  read(mesh: AbstractMesh, toBody: Matrix, outer: boolean): void {
    const at = mesh.getVerticesData(VertexBuffer.PositionKind);
    const bones = mesh.getVerticesData(VertexBuffer.MatricesIndicesKind);
    const raw = mesh.getVerticesData(VertexBuffer.MatricesWeightsKind);
    const indices = mesh.getIndices();
    if (!at || !bones || !raw || !indices || !mesh.skeleton) return;
    const weights = plainWeights(raw);
    const aside = mesh.skeleton.bones.map((b) => ASIDE.test(normaliseBoneName(b.name)));
    const taken = new Map<number, number | null>();
    const take = (v: number): number | null => {
      const known = taken.get(v);
      if (known !== undefined) return known;
      const on = mixed([0, 1, 2, 3].map((k) => [new Map([[bones[v * 4 + k]!, 1]]), weights[v * 4 + k]!] as const));
      const off = [...on].reduce((n, [bone, w]) => n + (aside[bone] ? w : 0), 0);
      const own = off > 0.5 ? null : this.points.push({ at: Vector3.TransformCoordinates(new Vector3(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!), toBody), on, outer }) - 1;
      taken.set(v, own);
      return own;
    };
    for (let i = 0; i < indices.length; i += 3) this.face(take(indices[i]!), take(indices[i + 1]!), take(indices[i + 2]!));
  }

  private face(a: number | null, b: number | null, c: number | null): void {
    if (a !== null && b !== null && c !== null) this.triangles.push([a, b, c]);
  }

  /** Lays something built over the clothes too, for what comes over it. */
  add(points: readonly SurfacePoint[], triangles: readonly (readonly [number, number, number])[]): void {
    const from = this.points.length;
    this.points.push(...points);
    for (const [a, b, c] of triangles) this.triangles.push([a + from, b + from, c + from]);
  }

  /** Where the plane through `origin` across `normal` cuts the clothes. */
  cut(origin: Vector3, normal: Vector3): SurfacePoint[] {
    const off = this.points.map((p) => Vector3.Dot(p.at.subtract(origin), normal));
    const out: SurfacePoint[] = [];
    for (const t of this.triangles)
      for (const [i, j] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]] as const) {
        const [di, dj] = [off[i]!, off[j]!];
        if (di < 0 === dj < 0) continue;
        const s = di / (di - dj);
        const [a, b] = [this.points[i]!, this.points[j]!];
        out.push({ at: Vector3.Lerp(a.at, b.at, s), on: mixed([[a.on, 1 - s], [b.on, s]]), outer: a.outer });
      }
    return out;
  }

  /** The triangles no farther than `off` from the plane through `origin` across `normal`: the ones lines near it can meet. */
  near(origin: Vector3, normal: Vector3, off: number): Face[] {
    const far = this.points.map((p) => Vector3.Dot(p.at.subtract(origin), normal));
    return this.triangles.filter((t) => Math.min(far[t[0]]!, far[t[1]]!, far[t[2]]!) < off && Math.max(far[t[0]]!, far[t[1]]!, far[t[2]]!) > -off);
  }

  /** The corners of `faces`, each once. */
  cornersOf(faces: readonly Face[]): SurfacePoint[] {
    return [...new Set(faces.flat())].map((i) => this.points[i]!);
  }

  /** The first of `faces` on the line from `from` along `way` (unit), no farther than `most`. */
  hit(faces: readonly Face[], from: Vector3, way: Vector3, most: number): Hit | null {
    let best: { far: number; face: Face; u: number; v: number } | null = null;
    for (const face of faces) {
      const a = this.points[face[0]]!.at;
      const [e, f] = [this.points[face[1]]!.at.subtract(a), this.points[face[2]]!.at.subtract(a)];
      const p = Vector3.Cross(way, f);
      const det = Vector3.Dot(e, p);
      if (Math.abs(det) < 1e-12) continue;
      const t = from.subtract(a);
      const u = Vector3.Dot(t, p) / det;
      if (u < 0 || u > 1) continue;
      const q = Vector3.Cross(t, e);
      const v = Vector3.Dot(way, q) / det;
      if (v < 0 || u + v > 1) continue;
      const far = Vector3.Dot(f, q) / det;
      if (far >= 0 && far <= most && (!best || far < best.far)) best = { far, face, u, v };
    }
    if (!best) return null;
    const [a, b, c] = best.face.map((i) => this.points[i]!) as [SurfacePoint, SurfacePoint, SurfacePoint];
    return { far: best.far, on: mixed([[a.on, 1 - best.u - best.v], [b.on, best.u], [c.on, best.v]]), outer: a.outer };
  }

  /** Points of the clothes, and the middles of their triangles, within a box given by `inside`. */
  within(inside: (p: Vector3) => boolean): Vector3[] {
    const out = this.points.filter((p) => inside(p.at)).map((p) => p.at);
    for (const [a, b, c] of this.triangles) {
      const m = this.points[a]!.at.add(this.points[b]!.at).addInPlace(this.points[c]!.at).scaleInPlace(1 / 3);
      if (inside(m)) out.push(m);
    }
    return out;
  }
}

/** A point of a flat section: along its two axes. */
export type Flat = readonly [number, number];

/** The convex outline of points (a tight strap bridges every hollow), anticlockwise. */
export const outlineOf = (points: readonly Flat[]): Flat[] => {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: readonly Flat[]): Flat[] => {
    const out: Flat[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2]!, out[out.length - 1]!];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half(sorted.reverse())];
};

/** How far the outline is from `centre` in the direction (`x`, `y`), 0 when it is not inside. */
export const reachOf = (outline: readonly Flat[], centre: Flat, x: number, y: number): number => {
  let far = 0;
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]];
    const [px, py] = [a[0] - centre[0], a[1] - centre[1]];
    const across = x * ey - y * ex;
    if (Math.abs(across) < 1e-9) return;
    const t = (px * ey - py * ex) / across;
    const s = (px * y - py * x) / across;
    if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) far = Math.max(far, t);
  });
  return far;
};
