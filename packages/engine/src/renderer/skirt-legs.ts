import { type Mesh, Vector3, VertexBuffer, VertexData } from "../babylon";
import type { CharacterRig } from "./character-rig";
import { type FullBody, fullBodyOf, hipJoint } from "./clips/full-body";
import { fullShown } from "./clips/full-pose";
import { rotationOf } from "./clips/pose-lay";
import { solesOf } from "./soles";

/*
 * The long skirt of an older figure (`buildSkirt`) goes ahead and back with the legs that step inside it (G-2252). It hangs
 * from the body in one piece, and with every bone of the walk the pelvis turns: the thigh and the knee came out through its
 * front. The cloth goes out from the waist in one line so far that it is over the legs, in its own time, and hangs down from
 * a body that bends far over: stiff on it, it stood off behind and jumped over the leg as she got up.
 */

/** How thick a leg is about its line at the hip, the knee and the ankle, in lengths of the thigh, and the cloth over it (m). */
const [HIP, KNEE, ANKLE, CLOTH] = [0.19, 0.16, 0.12, 0.016];
/** The cloth beside a leg goes with it, less and less so far to the side, in half widths of the row. */
const ASIDE = 1.1;
/** The belt holds the cloth at the waist, which hangs on its own wholly only so far down the skirt (of its height); the legs are felt from there on. */
const BELT = 0.25;
/** From the waist to the hem the cloth goes out in one line, the first of the way so much steeper than all of it: row by row it broke over the thigh. */
const FLARES = 2;
/** So far out at the hem the front and the back stay whole, and at most so far (m): over a thigh that lies it would be a bag. */
const OUT = [[0.24, 0.4], [0.16, 0.26]] as const;
/** A thigh is felt once it points down (how far down it reaches, of its length): from a lying one the cloth slides off. */
const DOWN = [0, 0.4] as const;
/** The cloth is pushed out in so long a time (s) and no faster (m/s), and falls back slower. */
const [GIVES, FASTEST, FALLS] = [0.03, 1.5, 0.2];
/** The skirt leans ahead with the body so far (radians), and at most so much further: of one that bends down it hangs on. */
const LEANS = [0.17, 0.12] as const;

interface Row {
  readonly y: number;
  /** Half its width and half its depth. */
  readonly wide: number;
  readonly deep: number;
  readonly points: readonly number[];
}
interface Skirt {
  readonly mesh: Mesh;
  readonly still: Float32Array;
  readonly at: Float32Array;
  readonly normals: Float32Array;
  readonly stillNormals: Float32Array;
  /** Points in one place that face one way: the seam of the bell, smooth as the rest. */
  readonly seam: readonly (readonly [number, number])[];
  /** From the waist down. */
  readonly rows: readonly Row[];
  /** How far each leg has the hem out ahead and behind (m); null: not on its legs. */
  out: [[number, number], [number, number]] | null;
}
const skirts = new WeakMap<CharacterRig, Skirt>();

/** A figure's long skirt is on; null: off again. */
export const wearSkirtLegs = (rig: CharacterRig, mesh: Mesh | null): void => {
  if (!mesh) return void skirts.delete(rig);
  const still = Float32Array.from(mesh.getVerticesData(VertexBuffer.PositionKind)!);
  const rows = new Map<number, number[]>();
  for (let i = 0; i < still.length / 3; i++) {
    const key = Math.round(still[i * 3 + 1]! * 1e4);
    rows.set(key, [...(rows.get(key) ?? []), i]);
  }
  const most = (points: readonly number[], axis: 0 | 2): number => Math.max(...points.map((i) => Math.abs(still[i * 3 + axis]!)));
  const stillNormals = Float32Array.from(mesh.getVerticesData(VertexBuffer.NormalKind)!);
  const seam: [number, number][] = [];
  const spots = new Map<string, number>();
  for (let i = 0; i < still.length / 3; i++) {
    const key = [...still.slice(i * 3, i * 3 + 3), ...stillNormals.slice(i * 3, i * 3 + 3)].map((v) => Math.round(v * 1e3)).join();
    const other = spots.get(key);
    if (other === undefined) spots.set(key, i);
    else seam.push([other, i]);
  }
  mesh.setVerticesData(VertexBuffer.PositionKind, still.slice(), true);
  mesh.setVerticesData(VertexBuffer.NormalKind, stillNormals.slice(), true);
  skirts.set(rig, { mesh, still, at: still.slice(), normals: stillNormals.slice(), stillNormals, seam, rows: [...rows].sort(([a], [b]) => b - a).map(([y, points]) => ({ y: y / 1e4, wide: most(points, 0), deep: most(points, 2), points })), out: null });
};

const smooth = (x: number): number => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};

/** A leg's joints in the body's frame as the model is drawn. */
const legOf = (rig: CharacterRig, body: FullBody, side: 0 | 1): readonly [Vector3, Vector3, Vector3] => {
  const { feet, wide } = solesOf(rig);
  const thigh = rotationOf(side === 0 ? rig.legL : rig.legR);
  const hip = hipJoint(rig, body, side);
  const knee = hip.add(new Vector3(0, -feet[side].thigh, 0).applyRotationQuaternion(thigh));
  const ankle = knee.add(feet[side].shin.applyRotationQuaternion(thigh.multiply(rotationOf(side === 0 ? rig.kneeL : rig.kneeR))));
  for (const p of [hip, knee, ankle]) p.multiplyInPlace(new Vector3(wide, 1, wide));
  return [hip, knee, ankle];
};
/** Where a leg is at the height `y`, and how thick. */
const legAt = ([hip, knee, ankle]: readonly [Vector3, Vector3, Vector3], long: number, y: number): readonly [x: number, z: number, r: number] => {
  const [a, b, from, to] = y > knee.y ? [hip, knee, HIP, KNEE] : [knee, ankle, KNEE, ANKLE];
  const k = Math.min(1, Math.max(0, (a.y - y) / Math.max(1e-3, a.y - b.y)));
  return [a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, long * (from + (to - from) * k) + CLOTH];
};

/** How far the hem goes out for a leg, ahead (0) or behind (1), so that all of the cloth is over it. */
const outOver = (s: Skirt, leg: readonly [Vector3, Vector3, Vector3], long: number, way: 0 | 1): number => {
  const [top, hem] = [s.rows[0]!.y, s.rows.at(-1)!.y];
  let out = 0;
  for (const { y, wide, deep } of s.rows) {
    const down = (top - y) / (top - hem);
    if (down < BELT) continue;
    const [x, z, r] = legAt(leg, long, y);
    const cloth = deep * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) + 0.5 * r) / wide) ** 2));
    out = Math.max(out, ((way ? -z : z) + r - cloth) / flare(down));
  }
  const [whole, most] = OUT[way];
  const soft = out <= whole ? out : whole + (most - whole) * (1 - Math.exp((whole - out) / (most - whole)));
  return soft * smooth(((leg[0].y - leg[1].y) / long - DOWN[0]) / (DOWN[1] - DOWN[0]));
};
/** How much of the way of a leg the cloth goes that is at `x` in a row. */
const besides = ([at, , r]: readonly [number, number, number], x: number, wide: number): number => 1 - smooth((Math.abs(x - at) - r) / (ASIDE * wide));
/** How far out the cloth is so far down (0..1), of how far the hem is. */
const flare = (down: number): number => down * (FLARES - (FLARES - 1) * down);
/** Out at once, but for a jump, and back in its time. */
const goTo = (from: number, to: number, dt: number): number =>
  to > from ? from + Math.min(FASTEST * dt, (to - from) * (1 - Math.exp(-dt / GIVES))) : to + (from - to) * Math.exp(-dt / FALLS);

/** How far the skirt hangs back from the body that leans ahead (radians), as far as a leg stands ahead of it: one that lies on its front has them behind. */
const hangsBack = (rig: CharacterRig, legs: readonly (readonly [Vector3, Vector3, Vector3])[]): number => {
  const up = Vector3.Up().applyRotationQuaternion(rotationOf(rig.body));
  const lean = Math.atan2(up.z, up.y);
  if (lean <= LEANS[0]) return 0;
  const ahead = Math.max(0, ...legs.map(([hip, , ankle]) => Math.atan2(ankle.z - hip.z, hip.y - ankle.y)));
  return Math.min(ahead, lean - LEANS[0] - LEANS[1] * (1 - Math.exp((LEANS[0] - lean) / LEANS[1])));
};

/** The skirt of a figure that shows every bone of its clip lies over its legs, after all its poses. */
export const skirtOverLegs = (rig: CharacterRig, dt: number): void => {
  const s = skirts.get(rig);
  if (!s) return;
  const body = fullBodyOf(rig);
  const share = rig.full && body && rig.dying === null ? (fullShown(rig)?.w[0] ?? 0) : 0;
  if (share < 1e-3) {
    if (!s.out) return;
    s.out = null;
    s.mesh.updateVerticesData(VertexBuffer.PositionKind, s.still);
    s.mesh.updateVerticesData(VertexBuffer.NormalKind, s.stillNormals);
    return;
  }
  const [top, hem] = [s.rows[0]!.y, s.rows.at(-1)!.y];
  const legs = [legOf(rig, body!, 0), legOf(rig, body!, 1)] as const;
  const back = hangsBack(rig, legs) * share;
  // As the skirt sees them, which hangs back from its waist.
  for (const p of legs.flat()) turnAbout(top, p, -back);
  const long = solesOf(rig).feet[0].thigh;
  const wants = legs.map((leg) => [outOver(s, leg, long, 0), outOver(s, leg, long, 1)]) as [[number, number], [number, number]];
  const out = (s.out ??= wants);
  for (const i of [0, 1] as const) for (const way of [0, 1] as const) out[i][way] = goTo(out[i][way], wants[i][way], dt);
  for (const { y, wide, deep, points } of s.rows) {
    const down = (top - y) / (top - hem);
    const [by, turn] = [share * flare(down), back * smooth(down / BELT)];
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const [left, right] = [legAt(legs[0], long, y), legAt(legs[1], long, y)];
    for (const p of points) {
      const [x, z] = [s.still[p * 3]!, s.still[p * 3 + 2]!];
      const way = z < 0 ? 1 : 0;
      // The seam at the side stays where it is.
      const faces = smooth((2 * Math.abs(z)) / deep);
      const goes = Math.max(out[0][way] * besides(left, x, wide), out[1][way] * besides(right, x, wide));
      const to = z + (way ? -1 : 1) * by * faces * goes;
      s.at[p * 3] = x;
      s.at[p * 3 + 1] = top + (y - top) * cos + to * sin;
      s.at[p * 3 + 2] = to * cos - (y - top) * sin;
    }
  }
  s.mesh.updateVerticesData(VertexBuffer.PositionKind, s.at);
  VertexData.ComputeNormals(s.at, s.mesh.getIndices(), s.normals);
  for (const [a, b] of s.seam)
    for (let k = 0; k < 3; k++) s.normals[a * 3 + k] = s.normals[b * 3 + k] = (s.normals[a * 3 + k]! + s.normals[b * 3 + k]!) / 2;
  s.mesh.updateVerticesData(VertexBuffer.NormalKind, s.normals);
};
/** Turns a point about the line across the waist at the height `top`: what hangs under it goes ahead (radians). */
const turnAbout = (top: number, p: Vector3, by: number): void => {
  const [cos, sin, y] = [Math.cos(by), Math.sin(by), p.y - top];
  p.set(p.x, top + y * cos + p.z * sin, p.z * cos - y * sin);
};
