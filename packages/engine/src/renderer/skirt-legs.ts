import { type Mesh, Vector3, VertexBuffer } from "../babylon";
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
const [HIP, KNEE, ANKLE, CLOTH] = [0.19, 0.16, 0.12, 0.02];
/** The cloth beside a leg goes with it, less and less so far to the side, in half widths of the row. */
const ASIDE = 1.1;
/** The belt holds the cloth at the waist, which hangs on its own wholly only so far down the skirt (of its height); the legs are felt from there on. */
const BELT = 0.25;
/** Down to a knee that steps ahead, so far down the skirt, the cloth goes out in a bow, the first of the way steeper: row by row it broke over the thigh. */
const [AT_KNEE, FLARES] = [0.62, 2];
/** From the knee it hangs down again, and goes in no more than so much for a metre down. */
const SLANT = 0.45;
/** So far out ahead and behind it stays whole, and at most so far (m): over a thigh that lies it would be a bag. */
const OUT = [[0.3, 0.4], [0.16, 0.26]] as const;
/** What one side goes out the other goes in, so much of it and no further (m), as far as its legs have room: standing out both ways it was a hoop. */
const [TAUT, IN] = [0.6, 0.1];
/** The hem is never wider than this from the front to the back, of what it hangs still: with the feet beside each other, and with one so far ahead of the other (from, to; m). A shin thrown back further, in a run, comes out under it, and the hem lies on the calf: up there wholly once the ankle is so far past it (m). */
const [WIDEST, APART, PAST] = [[1.3, 1.6], [0.12, 0.42], 0.05] as const;
/** A thigh is felt once it points to the ground (how far down it reaches, of its length): from a lying one, or knees drawn up on the back, the cloth slides off. */
const DOWN = [0, 0.4] as const;
/** The cloth is pushed out in so long a time (s) and no faster (m/s), and falls back slower: from a step to the next it stays out, on one that got up it is down before her stick stands in it. */
const [GIVES, FASTEST, RISES, FALLS, SETTLES] = [0.012, 2.6, 1.7, 0.06, 0.07];
/** ... and the hem goes up with a calf that is thrown back so fast (m/s). */
const FLICKS = 5;
/** With the clip's bones gone at once, under one who dies, it comes back to how it was made no faster than this (of the way a second). */
const LETS_GO = 4;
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
  readonly placeOf: Uint32Array;
  readonly facesIn: readonly boolean[];
  /** The places as they hang, where they are now and how the cloth faces there, and its triangles, those facing out. */
  readonly hung: Float32Array;
  readonly places: Float32Array;
  readonly facing: Float32Array;
  readonly triangles: Uint32Array;
  /** From the waist down. */
  readonly rows: readonly Row[];
  /** How far each leg has the cloth out ahead, behind and to its side (m); null: not on its legs. */
  out: readonly (readonly [Out, Out, Out])[] | null;
  /** How far up either calf has the hem behind (m). */
  readonly up: [number, number];
  /** How much of its clip's bones it was last told of (0..1). */
  share: number;
}
/** How far out the cloth is at the knee and at the hem (m); negative: further in than it hangs. */
type Out = [knee: number, hem: number];
const WAYS = [0, 1, 2] as const;
type Way = (typeof WAYS)[number];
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
    mesh, still, stillNormals, at: still.slice(), normals: stillNormals.slice(), placeOf: Uint32Array.from(placeOf), facesIn, triangles: Uint32Array.from(triangles), out: null, up: [0, 0], share: 0,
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

const bow = (down: number): number => down * (FLARES - (FLARES - 1) * down);
/** How far out the cloth is so far down (0..1). */
const outAt = ([knee, hem]: Readonly<Out>, down: number): number => (down <= AT_KNEE ? knee * bow(down / AT_KNEE) : knee + ((hem - knee) * (down - AT_KNEE)) / (1 - AT_KNEE));
const softly = (out: number, [whole, most]: readonly [number, number]): number => (out <= whole ? out : whole + (most - whole) * (1 - Math.exp((whole - out) / (most - whole))));

/** How far the cloth goes out for a leg, ahead (0), behind (1) or to its side (2), so that all of it is over the leg. */
const outOver = (s: Skirt, leg: readonly [Vector3, Vector3, Vector3], long: number, way: Way): Out => {
  const [top, hem] = [s.rows[0]!.y, s.rows.at(-1)!.y];
  const out: Out = [-IN, -IN];
  for (const { y, wide, deep } of s.rows) {
    const down = (top - y) / (top - hem);
    if (down < BELT) continue;
    const [x, z, r] = legAt(leg, long, y);
    const [along, across, to, by] = way === 2 ? [Math.abs(x), z, wide, deep] : [way ? -z : z, x, deep, wide];
    const off = (Math.abs(across) + (way === 2 ? 0 : 0.5 * r)) / by;
    // One far ahead or behind has the cloth out that way.
    const lacks = (along + r - to * Math.sqrt(Math.max(0, 1 - off * off))) * (way === 2 ? 1 - smooth((off - 0.6) / 0.3) : 1);
    if (down <= AT_KNEE) out[0] = Math.max(out[0], lacks / bow(down / AT_KNEE));
    else {
      const on = (down - AT_KNEE) / (1 - AT_KNEE);
      // Nearly at the knee's row it is the knee that has to give.
      if (on < 0.4) out[0] = Math.max(out[0], lacks);
      out[1] = Math.max(out[1], (lacks - out[0] * (1 - on)) / Math.max(0.4, on));
    }
  }
  if (way === 2) return [Math.max(0, out[0]), Math.max(0, out[1])];
  const [knee, end] = [softly(out[0], OUT[way]), softly(out[1], OUT[way])];
  return [knee, Math.max(end, knee - SLANT * (1 - AT_KNEE) * (top - hem))];
};
/** How much of the way of a leg the cloth goes that is at `x` in a row. */
const besides = (leg: readonly [x: number, z: number, r: number], x: number, wide: number): number => 1 - smooth((Math.abs(x - leg[0]) - leg[2]) / (ASIDE * wide));
/** Out at once, but for a jump, and back in its time. */
const goTo = (from: number, to: number, dt: number, [fastest, falls]: readonly [number, number]): number =>
  to > from ? from + Math.min(fastest * dt, (to - from) * (1 - Math.exp(-dt / GIVES))) : to + (from - to) * Math.exp(-dt / falls);

/** How far the skirt hangs back from the body that leans ahead (radians), as far as a leg stands ahead of it: one that lies on its front has them behind. */
const hangsBack = (rig: CharacterRig, legs: readonly (readonly [Vector3, Vector3, Vector3])[]): number => {
  const up = Vector3.Up().applyRotationQuaternion(rotationOf(rig.body));
  const lean = Math.atan2(up.z, up.y);
  if (lean <= LEANS[0]) return 0;
  const ahead = Math.max(0, ...legs.map(([hip, , ankle]) => Math.atan2(ankle.z - hip.z, hip.y - ankle.y)));
  return Math.min(ahead, lean - LEANS[0] - LEANS[1] * (1 - Math.exp((LEANS[0] - lean) / LEANS[1])));
};

/** Ahead and behind: how far out the cloth hangs beside the legs, drawn in by what the other side goes out, and over each of them; the hem no wider than `WIDEST`, the feet `apart` (m). */
const liesAt = (s: Skirt, out: NonNullable<Skirt["out"]>, apart: number): readonly { readonly still: Out; readonly legs: readonly [Out, Out] }[] => {
  const most = ([0, 1] as const).map((way) => Math.max(0, out[0]![way][1], out[1]![way][1]));
  const widest = WIDEST[0] + (WIDEST[1] - WIDEST[0]) * smooth((apart - APART[0]) / (APART[1] - APART[0]));
  const over = Math.max(0, most[0]! + most[1]! - 2 * (widest - 1) * s.rows.at(-1)!.deep);
  return ([0, 1] as const).map((way) => {
    const drawn = -Math.min(IN, TAUT * most[1 - way]!);
    const still: Out = [drawn, drawn];
    // What is too much is taken from behind: ahead there is the knee.
    const cut = way ? most[1]! - over : Infinity;
    return { still, legs: [0, 1].map((i) => [Math.max(drawn, out[i]![way][0]), Math.max(drawn, Math.min(cut, out[i]![way][1]))]) as [Out, Out] };
  });
};

/** How far up the hem goes that is `far` behind (m), to lie on a shin that comes out under it. */
const onCalf = ([, knee, ankle]: readonly [Vector3, Vector3, Vector3], long: number, hem: number, far: number): number => {
  const [from, to] = [long * KNEE - knee.z, long * ANKLE - ankle.z];
  if (to <= far) return 0;
  const y = ankle.y + (knee.y - ankle.y) * Math.min(1, (to - far) / Math.max(1e-3, to - from));
  return Math.max(0, y - hem) * smooth((to - far) / PAST);
};

/** The skirt of a figure that shows every bone of its clip lies over its legs, after all its poses. */
export const skirtOverLegs = (rig: CharacterRig, dt: number): void => {
  const s = skirts.get(rig);
  if (!s) return;
  const body = fullBodyOf(rig);
  const share = (s.share = rig.full && body ? Math.max(rig.dying === null ? (fullShown(rig)?.w[0] ?? 0) : 0, s.share - LETS_GO * dt) : 0);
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
  const wants = legs.map((leg, i) => WAYS.map((way) => outOver(s, leg, long, way).map((v) => felt[i]! * v))) as [[Out, Out, Out], [Out, Out, Out]];
  const out = (s.out ??= wants);
  const pace = rig.knockedAt === undefined ? ([FASTEST, FALLS] as const) : ([RISES, SETTLES] as const);
  for (const i of [0, 1] as const) for (const way of WAYS) for (const k of [0, 1] as const) out[i]![way][k] = goTo(out[i]![way][k], wants[i][way][k], dt, pace);
  const lies = liesAt(s, out, Math.abs(legs[0][2].z - legs[1][2].z));
  for (const i of [0, 1] as const) s.up[i] = goTo(s.up[i], covers * felt[i]! * onCalf(legs[i], long, hem, s.rows.at(-1)!.deep + lies[1]!.legs[i]![1]), dt, [FLICKS, pace[1]]);
  for (const { y, wide, deep, places } of s.rows) {
    const down = (top - y) / (top - hem);
    const turn = back * smooth(down / BELT);
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const [left, right] = [legAt(legs[0], long, y), legAt(legs[1], long, y)];
    const aside = out.map((o) => (covers * outAt(o[2], down)) / wide) as [number, number];
    const at = lies.map(({ still: rest, legs: over }) => [outAt(rest, down), outAt(over[0], down), outAt(over[1], down)] as const);
    const [[restA, leftA, rightA], [restB, leftB, rightB]] = [at[0]!, at[1]!];
    const lifts = smooth((down - AT_KNEE) / (1 - AT_KNEE));
    for (const p of places) {
      const x = s.hung[p * 3]!;
      const z = s.hung[p * 3 + 2]!;
      const behind = z < 0;
      // The seam at the side stays where it is.
      const faces = smooth((2 * Math.abs(z)) / deep);
      const rest = behind ? restB : restA;
      const l = (behind ? leftB : leftA) - rest;
      const r = (behind ? rightB : rightA) - rest;
      const up = behind ? lifts : 0;
      const byLeft = l > 0 || up * s.up[0] > 0 ? besides(left, x, wide) : 0;
      const byRight = r > 0 || up * s.up[1] > 0 ? besides(right, x, wide) : 0;
      const goes = rest + Math.max(0, l * byLeft, r * byRight);
      const to = z + (behind ? -1 : 1) * covers * faces * goes;
      const under = y - top + (up > 0 ? faces * up * Math.max(s.up[0] * byLeft, s.up[1] * byRight) : 0);
      s.places[p * 3] = x * (1 + aside[x < 0 ? 0 : 1]);
      s.places[p * 3 + 1] = top + under * cos + to * sin;
      s.places[p * 3 + 2] = to * cos - under * sin;
    }
  }
  draw(s);
};
/** How the cloth faces at each place: the mean of its triangles there. As `VertexData.ComputeNormals` has it, to the last bit, in a third of the time: this goes every frame, and so it takes no arrays apart either. */
const face = (at: Float32Array, triangles: Uint32Array, out: Float32Array): void => {
  out.fill(0);
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i]! * 3;
    const b = triangles[i + 1]! * 3;
    const c = triangles[i + 2]! * 3;
    const bx = at[b]!;
    const by = at[b + 1]!;
    const bz = at[b + 2]!;
    const px = at[a]! - bx;
    const py = at[a + 1]! - by;
    const pz = at[a + 2]! - bz;
    const qx = at[c]! - bx;
    const qy = at[c + 1]! - by;
    const qz = at[c + 2]! - bz;
    let x = py * qz - pz * qy;
    let y = pz * qx - px * qz;
    let z = px * qy - py * qx;
    const long = Math.sqrt(x * x + y * y + z * z) || 1;
    x /= long;
    y /= long;
    z /= long;
    out[a]! += x;
    out[a + 1]! += y;
    out[a + 2]! += z;
    out[b]! += x;
    out[b + 1]! += y;
    out[b + 2]! += z;
    out[c]! += x;
    out[c + 1]! += y;
    out[c + 2]! += z;
  }
  for (let i = 0; i < out.length; i += 3) {
    const x = out[i]!;
    const y = out[i + 1]!;
    const z = out[i + 2]!;
    const long = Math.sqrt(x * x + y * y + z * z) || 1;
    out[i] = x / long;
    out[i + 1] = y / long;
    out[i + 2] = z / long;
  }
};
/** The mesh as its places are now, lit as it faces there: as it hung still, a side drawn out shone in a broad stripe. */
const draw = (s: Skirt): void => {
  const { placeOf, places, facing, facesIn, at, normals } = s;
  face(places, s.triangles, facing);
  for (let i = 0; i < placeOf.length; i++) {
    const p = placeOf[i]! * 3;
    const sign = facesIn[i] ? -1 : 1;
    at[i * 3] = places[p]!;
    at[i * 3 + 1] = places[p + 1]!;
    at[i * 3 + 2] = places[p + 2]!;
    normals[i * 3] = sign * facing[p]!;
    normals[i * 3 + 1] = sign * facing[p + 1]!;
    normals[i * 3 + 2] = sign * facing[p + 2]!;
  }
  s.mesh.updateVerticesData(VertexBuffer.PositionKind, s.at);
  s.mesh.updateVerticesData(VertexBuffer.NormalKind, s.normals);
};
/** Turns a point about the line across the waist at the height `top`: what hangs under it goes ahead (radians). */
const turnAbout = (top: number, p: Vector3, by: number): void => {
  const [cos, sin, y] = [Math.cos(by), Math.sin(by), p.y - top];
  p.set(p.x, top + y * cos + p.z * sin, p.z * cos - y * sin);
};
