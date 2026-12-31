import { type Mesh, Vector3, VertexBuffer } from "../babylon";
import type { CharacterRig } from "./character-rig";
import { type FullBody, fullBodyOf, hipJoint } from "./clips/full-body";
import { fullShown } from "./clips/full-pose";
import { rotationOf } from "./clips/pose-lay";
import { solesOf } from "./soles";

/*
 * The long skirt of an older figure (`buildSkirt`) goes ahead and back with the legs that step inside it (G-2252). It hangs
 * from the body in one piece, and with every bone of the walk the pelvis turns: the thigh and the knee came out through its
 * front. A row of the cloth lies on the leg at its height, and below a knee it hangs on from there.
 */

/** How thick a leg is about its line at the hip, the knee and the ankle, in lengths of the thigh, and the cloth over it (m). */
const [HIP, KNEE, ANKLE, CLOTH] = [0.2, 0.19, 0.16, 0.016];
/** The cloth beside a leg goes with it, less and less so far to the side, in half widths of the row. */
const ASIDE = 1.1;
/** Of what the row above it is pushed by, a row has this much at least: the cloth hangs down from the knee. */
const HANGS = 0.93;
/** The belt holds the cloth at the waist: it gives way wholly only so far down the skirt (of its height). */
const BELT = 0.25;
/** It goes with legs that hang from the hips (how far down their thighs point): over those of one who sits it was drawn out to a bag. */
const DOWN = [0.35, 0.7] as const;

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
  /** From the waist down. */
  readonly rows: readonly Row[];
  moved: boolean;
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
  mesh.setVerticesData(VertexBuffer.PositionKind, still.slice(), true);
  skirts.set(rig, { mesh, still, at: still.slice(), rows: [...rows].sort(([a], [b]) => b - a).map(([y, points]) => ({ y: y / 1e4, wide: most(points, 0), deep: most(points, 2), points })), moved: false });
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

/** The skirt of a figure that shows every bone of its clip lies over its legs, after all its poses. */
export const skirtOverLegs = (rig: CharacterRig): void => {
  const s = skirts.get(rig);
  if (!s) return;
  const body = fullBodyOf(rig);
  const share = rig.full && body && rig.dying === null ? (fullShown(rig)?.w[0] ?? 0) : 0;
  if (share < 1e-3 && !s.moved) return;
  s.at.set(s.still);
  s.moved = share >= 1e-3;
  if (s.moved) {
    const legs = [legOf(rig, body!, 0), legOf(rig, body!, 1)] as const;
    const long = solesOf(rig).feet[0].thigh;
    const hang = smooth((Math.min(...legs.map(([hip, knee]) => (hip.y - knee.y) / long)) - DOWN[0]) / (DOWN[1] - DOWN[0]));
    /** How far the front and the back go out at each leg. */
    const pushed = [[0, 0], [0, 0]];
    const [top, hem] = [s.rows[0]!.y, s.rows.at(-1)!.y];
    for (const { y, wide, deep, points } of s.rows) {
      const loose = smooth((top - y) / (BELT * (top - hem)));
      const spots = legs.map((leg) => legAt(leg, long, y));
      spots.forEach(([x, z, r], i) => {
        const cloth = deep * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) + 0.5 * r) / wide) ** 2));
        for (const way of [0, 1] as const) pushed[i]![way] = Math.max(HANGS * pushed[i]![way]!, (way ? -z : z) + r - cloth);
      });
      for (const p of points) {
        const [x, z] = [s.still[p * 3]!, s.still[p * 3 + 2]!];
        const way = z < 0 ? 1 : 0;
        // The seam at the side stays where it is.
        const faces = smooth((2 * Math.abs(z)) / deep);
        const out = Math.max(...spots.map(([at, , r], i) => pushed[i]![way]! * (1 - smooth((Math.abs(x - at) - r) / (ASIDE * wide)))));
        s.at[p * 3 + 2] = z + (way ? -1 : 1) * share * hang * loose * faces * out;
      }
    }
  }
  s.mesh.updateVerticesData(VertexBuffer.PositionKind, s.at);
};
