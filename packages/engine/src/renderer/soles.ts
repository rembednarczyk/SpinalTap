import { type AbstractMesh, type Bone, type Matrix, Vector3, VertexBuffer } from "../babylon";
import type { CharacterRig } from "./character-rig";

/*
 * The soles a figure stands on (G-2061). A dressed model's legs and boots are not the rig's (the ganger's
 * ankles are 13 cm over his soles, the rig's 6), so what the feet do on the ground is worked out from
 * the model's own: its boots are read off the mesh once per file (`readSoles`), fitted to the rig as
 * the model is put on (`HumanoidRetarget.soles`) and asked every frame by `clips/ground.ts`.
 */

/** The points a boot of a file can stand on, x y z in its foot bone's frame, as the file has it. */
export type FileSole = Float32Array;
export type FileSoles = readonly [FileSole, FileSole] & {
  /** The side that has a blade on the shin and no boot. */
  readonly blade?: 0 | 1;
};

/** One leg down to the sole, as it hangs at rest in the rig's joints (metres). */
export interface Sole {
  /** The hip joint from the body's origin. */
  readonly hip: Vector3;
  readonly thigh: number;
  /** The ankle from the knee, in the knee's frame. */
  readonly shin: Vector3;
  /** The points the boot stands on from the ankle, x y z in the knee's frame. */
  readonly points: Float32Array;
  /** The turn about the knee's x the boot has at rest off lying flat with the shin upright (radians, `toes-up.ts`). */
  readonly flat: number;
  /** How far ahead of the ankle and behind it the boot reaches. */
  readonly toe: number;
  readonly heel: number;
  /** How high over the ground the ankle is with the boot lying flat. */
  readonly ankle: number;
  /**
   * A blade in place of the foot (the prosthetic leg of the body mods): it is stiff on the shin, so `points` stand as the shin does.
   * The points of the boot that would be there, the other foot's mirrored, tell how high a healthy foot goes; null for a boot.
   */
  readonly boot: Float32Array | null;
}
export interface Soles {
  readonly feet: readonly [Sole, Sole];
  /** How many times as wide and as deep as its height the model is drawn (`wearFigure`'s build). */
  readonly wide: number;
}

/** The ways down a boot is looked at from: toes up or down to 60°, leant to a side to 25° (radians). */
const PITCHES = [-60, -30, -10, 0, 10, 30, 60].map((d) => (d * Math.PI) / 180);
const LEANS = [-25, 0, 25].map((d) => (d * Math.PI) / 180);

/** The bones of a foot: it and all under it. */
const footBones = (bones: readonly Bone[], foot: Bone): ReadonlySet<number> => {
  const under = (b: Bone | null): boolean => b !== null && (b === foot || under(b.getParent()));
  return new Set(bones.flatMap((b, i) => (under(b) ? [i] : [])));
};

/** The vertices of `mesh` its `feet` bones move most, in the frame of the foot's own bone. */
const bootOf = (mesh: AbstractMesh, foot: Bone, feet: ReadonlySet<number>, out: number[]): void => {
  const at = mesh.getVerticesData(VertexBuffer.PositionKind);
  const bones = mesh.getVerticesData(VertexBuffer.MatricesIndicesKind);
  const weights = mesh.getVerticesData(VertexBuffer.MatricesWeightsKind);
  if (!at || !bones || !weights) return;
  const p = new Vector3();
  const toFoot = foot.getAbsoluteInverseBindMatrix();
  // Only what the mesh draws: the file's parts share one set of vertices.
  for (const v of new Set(mesh.getIndices())) {
    let own = 0;
    for (let k = v * 4; k < v * 4 + 4; k++) if (feet.has(bones[k]!)) own += weights[k]!;
    if (own <= 0.5) continue;
    Vector3.TransformCoordinatesFromFloatsToRef(at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!, toFoot, p);
    out.push(p.x, p.y, p.z);
  }
};

/** Of `boot`'s points the furthest each way down, `down` a turn of the foot's frame into the upright model's. */
const lowestOf = (boot: readonly number[], turn: Matrix): FileSole => {
  const kept = new Set<number>();
  const back = turn.transpose();
  for (const a of PITCHES) {
    for (const b of LEANS) {
      const d = Vector3.TransformNormal(new Vector3(Math.sin(b), -Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b)), back);
      let [best, far] = [-1, -Infinity];
      for (let i = 0; i < boot.length; i += 3) {
        const y = boot[i]! * d.x + boot[i + 1]! * d.y + boot[i + 2]! * d.z;
        if (y > far) [best, far] = [i, y];
      }
      if (best >= 0) kept.add(best);
    }
  }
  return Float32Array.from([...kept].flatMap((i) => boot.slice(i, i + 3)));
};

/**
 * Reads the boots of a loaded file, standing as it is authored; null without skinned feet. `isFoot`
 * tells the left and the right foot's bone by its name.
 */
export const readSoles = (meshes: readonly AbstractMesh[], isFoot: (name: string, side: 0 | 1) => boolean): FileSoles | null => {
  const read = (side: 0 | 1, bladed: boolean): FileSole | null => {
    const boot: number[] = [];
    let turn: Matrix | null = null;
    for (const mesh of meshes) {
      const bones = mesh.skeleton?.bones;
      const foot = bones?.find((b) => isFoot(b.name, side));
      if (!bones || !foot) continue;
      const shin = foot.getParent();
      bootOf(mesh, foot, bladed && shin ? new Set([bones.indexOf(shin)]) : footBones(bones, foot), boot);
      turn ??= foot.getAbsoluteInverseBindMatrix().clone().invert();
    }
    return turn && boot.length > 0 ? lowestOf(boot, turn) : null;
  };
  const soles = [read(0, false), read(1, false)] as const;
  if (soles[0] && soles[1]) return [soles[0], soles[1]];
  // One boot and a shin with a blade on it: what the shin's own mesh comes down to is what it stands on.
  const blade = soles[0] ? 1 : 0;
  const [other, at] = [soles[1 - blade], soles[1 - blade] && read(blade, true)];
  if (!other || !at) return null;
  return Object.assign(blade === 0 ? ([at, other] as const) : ([other, at] as const), { blade } as const);
};

/** Of a file with a `blade` on one shin: it reaches as far as the boot on the other foot, whose points mirrored are the boot that would be there. */
export const withBlade = ([left, right]: Soles["feet"], blade?: 0 | 1): Soles["feet"] => {
  if (blade === undefined) return [left, right];
  const [on, other] = blade === 0 ? [left, right] : [right, left];
  const bladed: Sole = { ...on, toe: other.toe, heel: other.heel, boot: other.points.map((v, i) => (i % 3 === 0 ? -v : v)) };
  return blade === 0 ? [bladed, right] : [left, bladed];
};

const worn = new WeakMap<CharacterRig, Soles>();
/** The rig's own box shoes, as long as its hips stand where they do. */
const own = new WeakMap<CharacterRig, { readonly hip: number; readonly soles: Soles }>();

/** The boots of the model over the rig, or null for the rig's own shoes. */
export const wearSoles = (rig: CharacterRig, soles: Soles | null): void => {
  if (soles) worn.set(rig, soles);
  else worn.delete(rig);
};

/** The rig's own thigh and shin (`crouchOffset`'s; a man's are longer), and how high its ankle stands over the ground. */
export const legLengths = (rig: CharacterRig): { thigh: number; shin: number; ankle: number } => {
  const thigh = -rig.kneeL.position.y;
  const shin = thigh * (0.42 / 0.44);
  return { thigh, shin, ankle: rig.legL.position.y - thigh - shin };
};

/**
 * How far ahead of the ankle and behind it the rig's own shoe reaches (m), and to its sides: half of what
 * the box is wide, which keeps the ankle as high over the ground on a shin leant aside.
 */
const [TOE, HEEL, SIDE] = [0.2, 0.07, 0.02];

const ownSoles = (rig: CharacterRig): Soles => {
  const kept = own.get(rig);
  if (kept?.hip === rig.legL.position.y) return kept.soles;
  const { thigh, shin, ankle } = legLengths(rig);
  const foot = (leg: CharacterRig["legL"]): Sole => ({
    hip: leg.position.clone(),
    thigh,
    shin: new Vector3(0, -shin, 0),
    points: Float32Array.of(-SIDE, -ankle, TOE, SIDE, -ankle, TOE, -SIDE, -ankle, -HEEL, SIDE, -ankle, -HEEL),
    flat: 0,
    toe: TOE,
    heel: HEEL,
    ankle,
    boot: null,
  });
  const soles: Soles = { feet: [foot(rig.legL), foot(rig.legR)], wide: 1 };
  own.set(rig, { hip: rig.legL.position.y, soles });
  return soles;
};

/** What the figure stands on: its model's boots, or the rig's shoes without one. */
export const solesOf = (rig: CharacterRig): Soles => worn.get(rig) ?? ownSoles(rig);
