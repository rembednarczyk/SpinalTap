sub('npr/toon-material.ts',[('import { type CityLook, shownLook } from "./city-look";\n','import { type CityLook, shownLook } from "./city-look";\nimport { letClothGive } from "./cloth-dent";\n')])
sub('renderer/babylon-renderer.ts',[("...charactersOf(tier, this.map, options.coverPreview),","...charactersOf(tier, this.map, options.coverPreview, options.clothGives),")])
sub('renderer/character-models.ts',[("pressCloth, readFigure } from","givesAt, pressCloth, readFigure } from")]) if False else None
s=open('renderer/character-models.ts').read()
s=s.replace('import { fitUpper, giveChest, pressCloth, readFigure } from "./upper-fit";','import { fitUpper, giveChest, givesAt, pressCloth, readFigure } from "./upper-fit";'); open('renderer/character-models.ts','w').write(s)
# rig types
open('renderer/upper-rig.ts','w').write('''import type { Quaternion, TransformNode, Vector3 } from "../babylon";
import type { BodyRoom } from "./body-room";

/** An arm as the cloth meets it, in the skeleton's space: from the elbow to the wrist and on to the knuckles, so thick (m). */
export interface DentArm {
  readonly points: Float32Array;
  readonly fore: number;
  readonly hand: number;
}

/** What gives way to the arms (`DentRows`, `SkirtCloth`): `strength` how far (0..1), `turned` how far the chest is the clip's. */
export interface GivingCloth {
  set(arms: readonly [DentArm, DentArm], strength: number, turned: number): void;
}

/** What a rig keeps for the clips' torso and arms of the model it wears (`upper-fit.ts`, G-2110). */
export interface UpperFit {
  /** How much further out from the body than in the clip the arms are held (radians). */
  readonly out: { readonly walk: number; readonly run: number };
  /** The model's body without its clothes. */
  readonly bare: BodyRoom;
  /** Its back (`SpineBend`): where a point of the chest goes with the chest turned. */
  readonly spine: { carry(point: Vector3, chest: Quaternion, out: Vector3): Vector3 };
  /** What the look made of the body: a bent back (radians), its width, and where the back took the shoulders (the file's metres, down and ahead). */
  readonly look: { readonly stoop: number; readonly build: number; readonly down: number; readonly ahead: number };
  /** The clothes that give way to the arms, a long skirt over them, and how thick the forearm is. */
  readonly cloth: { readonly rows: GivingCloth; readonly skirt: GivingCloth | null; readonly fore: number };
}

/** The part of a rig the clips' upper body adds: a back that bends, and what the model asks of the arms. */
export interface UpperRig {
  /** The chest against the body (the hips), where the dressed model's back bends (`spine-bend.ts`); the arms hang from it. Unset: one piece with the body. */
  chest?: TransformNode;
  /** Its torso and free arms go by the gait's own clips (`clips/upper-clips.ts`), held out as it needs (`upper-fit.ts`). */
  upper?: UpperFit;
}
''')
sub('renderer/cloth-room.ts',[
('import { DENT_FLAG, DENT_SCALE, MOST_ROOM } from "../npr/cloth-dent";','import { DENT_FLAG, DENT_SCALE, MOST_ROOM, plainWeights } from "../npr/cloth-dent";'),
('import type { DentArm } from "./upper-rig";','import type { DentArm, GivingCloth } from "./upper-rig";'),
("/** The skin's triangles by the slices they cross. */\nclass Skin {","/** The skin's triangles by the slices they cross. */\nexport class Skin {"),
("""    return near;
  }
}
""","""    return near;
  }

  /** How far the cloth at (x, y, z) may give way level in to the middle of the body (m). */
  roomAt(x: number, y: number, z: number, [mx, mz]: readonly [number, number]): number {
    const long = Math.hypot(mx - x, mz - z) || 1;
    const room = this.from(x, y, z, (mx - x) / long, (mz - z) / long, Math.min(long, MOST_ROOM + OFF_SKIN)) - OFF_SKIN;
    return Math.max(0, Math.min(MOST_ROOM, room));
  }
}
"""),
("const middleOf = (","export const middleOf = ("),
("""/** Writes the room of every vertex of the clothes into its weights, once for the file's own geometry. */
export const readClothRoom = (meshes: readonly AbstractMesh[]): void => {
  const skin = new Skin();
  for (const m of meshes) {
    const s = toonSourceOf(m)?.source.part === "skin" ? read(m) : null;
    if (s) skin.add(s);
  }
""","""/** The skin of the file's own meshes, in the space of its skeleton. */
export const skinOf = (meshes: readonly AbstractMesh[]): Skin => {
  const skin = new Skin();
  for (const m of meshes) {
    const s = toonSourceOf(m)?.source.part === "skin" ? read(m) : null;
    if (s) skin.add(s);
  }
  return skin;
};

/** Writes the room of every vertex of the clothes into its weights, once for the file's own geometry. */
export const readClothRoom = (meshes: readonly AbstractMesh[], skin: Skin): void => {
"""),
("    const [mx, mz] = middleOf(mesh.skeleton);\n    const weights = Float32Array.from(s.weights);","    const middle = middleOf(mesh.skeleton);\n    const weights = plainWeights(s.weights);"),
("""      if (sleeve > SLEEVE || sum <= 0) continue;
      const long = Math.hypot(mx - x, mz - z) || 1;
      const room = Math.min(MOST_ROOM, skin.from(x, y, z, (mx - x) / long, (mz - z) / long, Math.min(long, MOST_ROOM + OFF_SKIN)) - OFF_SKIN);
      if (room <= 0.001) continue;
""","""      if (sum <= 0) continue;
      const room = sleeve > SLEEVE ? 0 : skin.roomAt(x, y, z, middle);
"""),
("""/** The two rows of numbers after the bones of the clothes' skeletons the dent reads the arms from. */
export class DentRows {
  private readonly rows: readonly (readonly [Bone, Bone])[];
  private readonly middle: readonly [number, number];

  constructor(meshes: readonly AbstractMesh[]) {
    // A file's face and body have a skeleton each.
    const skeletons = [...new Set(meshes.flatMap((m) => (wornPart(m) && m.skeleton ? [m.skeleton] : [])))];
    this.middle = skeletons[0] ? middleOf(skeletons[0]) : [0, 0];
""","""/** The skeletons of a model's clothes: a file's face and body have one each. */
export const clothSkeletons = (meshes: readonly AbstractMesh[]): Skeleton[] => [...new Set(meshes.flatMap((m) => (wornPart(m) && m.skeleton ? [m.skeleton] : [])))];

/** The two rows of numbers after the bones of the clothes' skeletons the dent reads the arms from. */
export class DentRows implements GivingCloth {
  private readonly rows: readonly (readonly [Bone, Bone])[];

  constructor(
    skeletons: readonly Skeleton[],
    private readonly middle: readonly [number, number],
  ) {
"""),
("""  /** The arms, and how far the cloth gives way to them (0..1). */
  set(arms: readonly [DentArm, DentArm], strength: number): void {
""","""  set(arms: readonly [DentArm, DentArm], strength: number, turned: number): void {
"""),
("this.middle[side]!, 0, 0, 0, strength, row);","this.middle[side]!, 0, 0, 0, side === 0 ? strength : turned, row);"),
])
