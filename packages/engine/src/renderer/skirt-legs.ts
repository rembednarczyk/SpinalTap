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
/** A thigh is felt once it points to the ground (how far down it reaches, of its length): from a lying one, or knees drawn up on the back, the cloth slides off. */
const DOWN = [0, 0.4] as const;
/** The cloth is pushed out in so long a time (s) and no faster (m/s), and falls back slower: from a step to the next it stays out, on one that got up it is down before her stick stands in it. */
const [GIVES, FASTEST, FALLS, SETTLES] = [0.03, 1.5, 0.28, 0.07];
/** The skirt leans ahead with the body so far (radians), and at most so much further: of one that bends down it hangs on. */
const LEANS = [0.17, 0.12] as const;

interface Row {
  readonly y: number;
  /** Half its width and half its depth. */
  readonly wide: number;
  readonly deep: number;
  /** Its places, among all of the skirt's. */
  readonly places: readonly number[];
}
interface Skirt {
  readonly mesh: Mesh;
  readonly still: Float32Array;
  readonly stillNormals: Float32Array;
  readonly at: Float32Array;
  readonly normals: Float32Array;
  /** The mesh has a point for either face of the cloth and for either end of its seam: each one's place, and whether it faces in. */
  readonly placeOf: readonly number[];
  readonly facesIn: readonly boolean[];
  /** The places as they hang, where they are now and how the cloth faces there, and its triangles, those facing out. */
  readonly hung: Float32Array;
  readonly places: Float32Array;
  readonly facing: Float32Array;
  readonly triangles: readonly number[];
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
  const stillNormals = Float32Array.from(mesh.getVerticesData(VertexBuffer.NormalKind)!);
  const known = new Map<string, number>();
  const [placeOf, facesIn, hung]: [number[], boolean[], number[]] = [[], [], []];
  const rows = new Map<number, number[]>();
  for (let i = 0; i < still.length; i += 3) {
    const [x, y, z] = [still[i]!, still[i + 1]!, still[i + 2]!];
    const key = [x, y, z].map((v) => Math.round(v * 1e4)).join();
    let place = known.get(key);
    if (place === undefined) {
      known.set(key, (place = known.size));
      hung.push(x, y, z);
      const row = Math.round(y * 1e4);
      rows.set(row, [...(rows.get(row) ?? []), place]);
    }
    placeOf.push(place);
    facesIn.push(stillNormals[i]! * x + stillNormals[i + 2]! * z < 0);
  }
  const most = (places: readonly number[], axis: 0 | 2): number => Math.max(...places.map((i) => Math.abs(hung[i * 3 + axis]!)));
  const triangles: number[] = [];
  const list = mesh.getIndices()!;
  for (let i = 0; i < list.length; i += 3) if (!facesIn[list[i]!]) triangles.push(...[0, 1, 2].map((k) => placeOf[list[i + k]!]!));
  mesh.setVerticesData(VertexBuffer.PositionKind, still.slice(), true);
  mesh.setVerticesData(VertexBuffer.NormalKind, stillNormals.slice(), true);
  skirts.set(rig, {
    mesh, still, stillNormals, at: still.slice(), normals: stillNormals.slice(), placeOf, facesIn, triangles, out: null,
    hung: Float32Array.from(hung), places: Float32Array.from(hung), facing: new Float32Array(hung.length),
    rows: [...rows].sort(([a], [b]) => b - a).map(([y, places]) => ({ y: y / 1e4, wide: most(places, 0), deep: most(places, 2), places })),
  });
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
  return soft;
};
/** How much of the way of a leg the cloth goes that is at `x` in a row. */
const besides = ([at, , r]: readonly [number, number, number], x: number, wide: number): number => 1 - smooth((Math.abs(x - at) - r) / (ASIDE * wide));
/** How far out the cloth is so far down (0..1), of how far the hem is. */
const flare = (down: number): number => down * (FLARES - (FLARES - 1) * down);
/** Out at once, but for a jump, and back in its time. */
const goTo = (from: number, to: number, dt: number, falls: number): number =>
  to > from ? from + Math.min(FASTEST * dt, (to - from) * (1 - Math.exp(-dt / GIVES))) : to + (from - to) * Math.exp(-dt / falls);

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
  // Half into its clip a leg is as far ahead as it goes: the cloth is there with it.
  const covers = smooth(2 * share);
  const [top, hem] = [s.rows[0]!.y, s.rows.at(-1)!.y];
  const legs = [legOf(rig, body!, 0), legOf(rig, body!, 1)] as const;
  const long = solesOf(rig).feet[0].thigh;
  const felt = legs.map(([hip, knee]) => smooth((hip.subtract(knee).applyRotationQuaternionInPlace(rotationOf(rig.body)).y / long - DOWN[0]) / (DOWN[1] - DOWN[0])));
  const back = hangsBack(rig, legs) * share;
  // As the skirt sees them, which hangs back from its waist.
  for (const p of legs.flat()) turnAbout(top, p, -back);
  const wants = legs.map((leg, i) => [felt[i]! * outOver(s, leg, long, 0), felt[i]! * outOver(s, leg, long, 1)]) as [[number, number], [number, number]];
  const out = (s.out ??= wants);
  for (const i of [0, 1] as const) for (const way of [0, 1] as const) out[i][way] = goTo(out[i][way], wants[i][way], dt, rig.knockedAt === undefined ? FALLS : SETTLES);
  for (const { y, wide, deep, places } of s.rows) {
    const down = (top - y) / (top - hem);
    const [by, turn] = [covers * flare(down), back * smooth(down / BELT)];
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const [left, right] = [legAt(legs[0], long, y), legAt(legs[1], long, y)];
    for (const p of places) {
      const [x, z] = [s.hung[p * 3]!, s.hung[p * 3 + 2]!];
      const way = z < 0 ? 1 : 0;
      // The seam at the side stays where it is.
      const faces = smooth((2 * Math.abs(z)) / deep);
      const goes = Math.max(out[0][way] * besides(left, x, wide), out[1][way] * besides(right, x, wide));
      const to = z + (way ? -1 : 1) * by * faces * goes;
      s.places[p * 3 + 1] = top + (y - top) * cos + to * sin;
      s.places[p * 3 + 2] = to * cos - (y - top) * sin;
    }
  }
  draw(s);
};
/** The mesh as its places are now, lit as it faces there: as it hung still, a side drawn out shone in a broad stripe. */
const draw = (s: Skirt): void => {
  VertexData.ComputeNormals(s.places, s.triangles as number[], s.facing);
  for (let i = 0; i < s.placeOf.length; i++) {
    const [p, sign] = [s.placeOf[i]! * 3, s.facesIn[i] ? -1 : 1];
    for (let k = 0; k < 3; k++) {
      s.at[i * 3 + k] = s.places[p + k]!;
      s.normals[i * 3 + k] = sign * s.facing[p + k]!;
    }
  }
  s.mesh.updateVerticesData(VertexBuffer.PositionKind, s.at);
  s.mesh.updateVerticesData(VertexBuffer.NormalKind, s.normals);
};
/** Turns a point about the line across the waist at the height `top`: what hangs under it goes ahead (radians). */
const turnAbout = (top: number, p: Vector3, by: number): void => {
  const [cos, sin, y] = [Math.cos(by), Math.sin(by), p.y - top];
  p.set(p.x, top + y * cos + p.z * sin, p.z * cos - y * sin);
};
