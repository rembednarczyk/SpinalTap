/**
 * The front opening of a jacket worn over a model's cloth (ADR-0132 E8s). The jacket is cut to the cloth under it with
 * the arms held out; with them down its flaps hang further back, and the cloth hidden right up to their edge left a torn
 * border and a gap one saw through the figure. So the cloth goes on `UNDER` further in under the flaps, drawn in a
 * little there (`TUCK`), or it would come through the jacket where the arm moves it.
 */

/** How far in under the flaps the cloth goes on from their edge (m), ... */
const UNDER = 0.05;
/** ... and how far over the hips, where they hang back further: so much (m) of the opening's height from its foot. */
const UNDER_HIPS = 0.07;
const HIPS = 0.15;
/** ... and how much it is drawn in where the jacket is over it (m). */
const TUCK = 0.006;
/** An edge of the jacket is the opening's when it rises at least so much of its length; the hem's goes round. */
const RISES = 0.7;
/** ... and is no sleeve's: less of its weight than this is on an arm. */
const ARM = 0.5;
/** Edges so near in height (m) are of one place of the opening, ... */
const LEVEL = 0.02;
/** ... and of these one so much further out (m) is a layer's under the edge. */
const LAYER = 0.01;

/** A loose piece of the cloth that lies all within so much (m) of the garment's top is a collar. */
const COLLAR = 0.085;
/** ... and goes whole when more of its points than this are under the garment: what stood out of it was shreds round the neck. */
const HIDDEN = 0.3;

type Points = ArrayLike<number>;

/** Per vertex a number of its place: vertices the file split at one place count as one. */
const placesOf = (at: Points): number[] => {
  const places = new Map<string, number>();
  return Array.from({ length: at.length / 3 }, (_, v) => {
    const key = [0, 1, 2].map((a) => Math.round(at[v * 3 + a]! * 1e5)).join();
    if (!places.has(key)) places.set(key, places.size);
    return places.get(key)!;
  });
};

type Vec = readonly [number, number, number];

const dot = (a: Vec, b: Vec): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The way a triangle faces, as long as it is large. */
const facing = (at: Points, [a, b, c]: readonly [number, number, number]): Vec => {
  const side = (v: number): Vec => [at[v * 3]! - at[a * 3]!, at[v * 3 + 1]! - at[a * 3 + 1]!, at[v * 3 + 2]! - at[a * 3 + 2]!];
  const [p, q] = [side(b), side(c)];
  return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
};

/** The edges of an open front, six floats each: where the garment ends on the face's side (-Z in the bind pose) and the end goes up. `arm`: how much of a vertex is on an arm. */
export const openingOf = (at: Points, indices: ArrayLike<number>, arm: (v: number) => number): Float32Array => {
  const place = placesOf(at);
  const edges = new Map<string, readonly [number, number] | null>();
  for (let i = 0; i < indices.length; i++) {
    const [v, w] = [indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!];
    const key = [place[v]!, place[w]!].sort((a, b) => a - b).join();
    edges.set(key, edges.has(key) ? null : [v, w]);
  }
  const out: number[] = [];
  for (const e of edges.values()) {
    if (!e || e.some((v) => at[v * 3 + 2]! >= 0 || arm(v) >= ARM)) continue;
    const [a, b] = e.map((v) => [at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!]) as unknown as [Vec, Vec];
    if (Math.abs(b[1] - a[1]) > RISES * Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])) out.push(...a, ...b);
  }
  // Of the jacket's layers the one that reaches furthest to the middle is its edge.
  const sides = Array.from({ length: out.length / 6 }, (_, e) => ({ e, x: (out[e * 6]! + out[e * 6 + 3]!) / 2, y: (out[e * 6 + 1]! + out[e * 6 + 4]!) / 2 }));
  const last = sides.filter((a) => !sides.some((b) => a.x * b.x > 0 && Math.abs(a.y - b.y) < LEVEL && Math.abs(b.x) < Math.abs(a.x) - LAYER));
  return Float32Array.from(last.flatMap(({ e }) => out.slice(e * 6, e * 6 + 6)));
};

/** The vertices of the collars that go whole under a garment whose top is at the height `top`. */
export const collarsUnder = (at: Points, indices: ArrayLike<number>, top: number, covered: (v: number) => boolean): ReadonlySet<number> => {
  const place = placesOf(at);
  const first = place.map((_, p) => p);
  const pieceOf = (p: number): number => {
    while (first[p] !== p) p = first[p] = first[first[p]!]!;
    return p;
  };
  for (let t = 0; t + 2 < indices.length; t += 3) for (const k of [1, 2]) first[pieceOf(place[indices[t + k]!]!)] = pieceOf(place[indices[t]!]!);
  const pieces = new Map<number, number[]>();
  for (const v of new Set(Array.from(indices))) {
    const piece = pieceOf(place[v]!);
    const own = pieces.get(piece);
    if (own) own.push(v);
    else pieces.set(piece, [v]);
  }
  const collars = [...pieces.values()].filter((own) => own.every((v) => at[v * 3 + 1]! > top - COLLAR) && own.filter(covered).length > HIDDEN * own.length);
  return new Set(collars.flat());
};

/** Whether a vertex of the cloth is near enough to the opening to stay drawn. */
export const byOpening = (opening: Float32Array, at: Points): ((v: number) => boolean) => {
  const hips = opening.reduce((low, y, i) => (i % 3 === 1 ? Math.min(low, y) : low), Infinity) + HIPS;
  return (v) => isBy(opening, at, v, at[v * 3 + 1]! < hips ? UNDER_HIPS : UNDER);
};

/** Whether a vertex is within `under` (m) of an edge of the opening. */
const isBy = (opening: Float32Array, at: Points, v: number, under: number): boolean => {
  for (let e = 0; e < opening.length; e += 6) {
    let [along, long] = [0, 0];
    for (let a = 0; a < 3; a++) {
      const d = opening[e + 3 + a]! - opening[e + a]!;
      along += (at[v * 3 + a]! - opening[e + a]!) * d;
      long += d * d;
    }
    const t = long > 0 ? Math.min(1, Math.max(0, along / long)) : 0;
    let off = 0;
    for (let a = 0; a < 3; a++) off += (at[v * 3 + a]! - opening[e + a]! - t * (opening[e + 3 + a]! - opening[e + a]!)) ** 2;
    if (off < under * under) return true;
  }
  return false;
};

/** The cloth's vertices, those under the garment drawn in; the ones of a place go together, so nothing parts at a seam, and none goes where it would turn a fold inside out. */
export const tuckedIn = (at: Points, normals: Points, indices: ArrayLike<number>, covered: (v: number) => boolean): Float32Array => {
  const place = placesOf(at);
  const ins = new Map<number, [number, number, number] | null>();
  place.forEach((p, v) => {
    const sum = ins.get(p);
    if (sum === null || !covered(v)) ins.set(p, null);
    else ins.set(p, [0, 1, 2].map((a) => (sum?.[a] ?? 0) + normals[v * 3 + a]!) as [number, number, number]);
  });
  const out = Float32Array.from(at);
  const put = (v: number): void => {
    const n = ins.get(place[v]!);
    const long = n ? Math.hypot(...n) : 0;
    for (let a = 0; a < 3; a++) out[v * 3 + a] = at[v * 3 + a]! - (n && long > 0 ? (TUCK * n[a]!) / long : 0);
  };
  place.forEach((_, v) => put(v));
  for (let again = true; again; ) {
    again = false;
    for (let t = 0; t + 2 < indices.length; t += 3) {
      const of = [indices[t]!, indices[t + 1]!, indices[t + 2]!] as const;
      if (of.every((v) => !ins.get(place[v]!))) continue;
      const n = [0, 1, 2].map((a) => of.reduce((sum, v) => sum + normals[v * 3 + a]!, 0)) as unknown as Vec;
      if (dot(facing(at, of), n) * dot(facing(out, of), n) > 0) continue;
      for (const v of of) ins.set(place[v]!, null);
      again = true;
    }
    place.forEach((p, v) => !ins.get(p) && put(v));
  }
  return out;
};
