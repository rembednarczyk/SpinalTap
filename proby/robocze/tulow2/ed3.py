sub('renderer/upper-fit.ts',[
('import { toonSourceOf } from "./model-library";\nimport { hideSkinUnder } from "./skin-under";\nimport { DentRows, foreThick, readClothRoom } from "./cloth-room";\nimport type { DentArm, UpperFit } from "./upper-rig";\n',
 'import type { Figure } from "./model-figure";\nimport { toonSourceOf } from "./model-library";\nimport { hideSkinUnder } from "./skin-under";\nimport { SkirtCloth } from "./skirt-cloth";\nimport { DentRows, type Skin, clothSkeletons, foreThick, middleOf, readClothRoom, skinOf } from "./cloth-room";\nimport type { DentArm, UpperFit } from "./upper-rig";\n'),
("(G-2110, a trial). The clip has","(G-2110). The clip has"),
("""  readonly spine: UpperFit["spine"];
  /** The file's""","""  readonly spine: UpperFit["spine"];
  readonly look: UpperFit["look"];
  /** The file's"""),
('const nowOf = (rig: CharacterRig, room: BodyRoom, spine: UpperFit["spine"]): Now => {\n','type Body = Pick<UpperFit, "bare" | "spine" | "look">;\nconst nowOf = (rig: CharacterRig, { bare: room, spine, look }: Body): Now => {\n'),
("return { rig, room, spine, size, hipY };","return { rig, room, spine, look, size, hipY };"),
("""  const { rig, room, hipY } = now;
  const sign""","""  const { rig, room, hipY, look: { build, down, ahead } } = now;
  const sign"""),
("""  const look = (spot: ArmSpot,""","""  const check = (spot: ArmSpot,"""),
("""    const off = distanceNow(side, p.x, -p.y, p.z) - thick;
""","""    // What the look made of the body: the arms are as the file's, further apart on a heavier one, and hang from a bent back.
    const bend = Math.max(0, Math.min(1, -p.y / hipY));
    const wide = room.arm.shoulder * sign;
    const off = distanceNow(side, wide + (p.x - wide) / build, down * bend - p.y, ahead * bend + p.z / build) * build - thick;
"""),
("look(hand[i]!, wrist, held, HAND_THICK, true);","check(hand[i]!, wrist, held, HAND_THICK, true);"),
("look(spot, elbow, fore, spot.thick, false);","check(spot, elbow, fore, spot.thick, false);"),
('const fitOf = (rig: CharacterRig, room: BodyRoom, spine: UpperFit["spine"], run: number): number => {','const fitOf = (rig: CharacterRig, body: Body, run: number): number => {'),
("const now = nowOf(rig, room, spine);\n    const f","const now = nowOf(rig, body);\n    const f"),
("leanOf(rig, run)).multiply","leanOf(rig, body.look.stoop, run)).multiply"),
("""/** The bodies read, by their file's own skin. */
const bodies = new WeakMap<object, BodyRoom>();
""","""/** What a file's figure is under its clothes. */
export interface BareFigure {
  readonly room: BodyRoom;
  readonly skin: Skin;
  /** How thick its forearm is with its sleeve (m). */
  readonly fore: number;
}
/** The bodies read, by their file's own skin. */
const bodies = new WeakMap<object, BareFigure>();

/** Reads the file's body once and makes its clothes ready to give way to the arms; null where it has no body to read. */
export const readFigure = (meshes: readonly AbstractMesh[]): BareFigure | null => {
  const own = meshes.filter((m) => toonSourceOf(m)?.source.part === "skin");
  const file = (own[0] as Mesh | undefined)?.geometry;
  if (!file) return null;
  const known = bodies.get(file);
  if (known) return known;
  const room = readArmsOut(own, { armBoneOf, isHeadBone }, true)?.room;
  if (!room) return null;
  const read: BareFigure = { room, skin: skinOf(meshes), fore: foreThick(meshes) };
  bodies.set(file, read);
  readClothRoom(meshes, read.skin);
  // Last: what is under a sleeve is not drawn, but it is there.
  hideSkinUnder(meshes);
  return read;
};
"""),
])
s=open('renderer/upper-fit.ts').read()
a=s.index("/** Reads the body of the model just put on and holds"); b=s.index("/** What the hands were kept from")
s=s[:a]+'''/** A model just put on a rig. */
interface PutOn {
  readonly bare: BareFigure;
  readonly meshes: readonly AbstractMesh[];
  readonly retarget: HumanoidRetarget;
  readonly look: Figure;
  /** The long skirt of the look (`buildSkirt`). */
  readonly skirt: Mesh | null;
}

/** Holds the arms of the model just put on out for its body, and has its clothes give way to them. */
export const fitUpper = (rig: CharacterRig, { bare, meshes, retarget, look, skirt }: PutOn): void => {
  const { spine } = retarget;
  if (!spine || !rig.reach) return;
  const size = bare.room.arm.upper / rig.reach.upper;
  const { down, ahead } = retarget.shouldersMoved();
  const body: Body = { bare: bare.room, spine, look: { stoop: look.stoop, build: look.build, down: down * size, ahead: ahead * size } };
  const skeletons = clothSkeletons(meshes);
  const middle = skeletons[0] ? middleOf(skeletons[0]) : ([0, 0] as const);
  const over = { skin: bare.skin, middle, size, toModel: (q: Vector3, out: Vector3) => retarget.toModel(q, out) };
  rig.upper = {
    ...body,
    out: { walk: fitOf(rig, body, 0), run: Math.max(fitOf(rig, body, JOG), fitOf(rig, body, 1)) },
    cloth: { rows: new DentRows(skeletons, middle), skirt: skirt ? new SkirtCloth(rig.root.getScene(), skirt, over) : null, fore: bare.fore },
  };
};

'''+s[b:]
a=s.index("/** Half as thick as the palm")
s=s[:a]+'''/**
 * Half as thick as the palm is wide and a centimetre over it, or a pleat's edge lay over the fingers; and how far down
 * the hand and off its line to the palm's side its middle ends (its lengths, m), and on along the fingers (m).
 */
const PALM = { thick: 0.04, down: 0.75, fingers: 0.03, in: 0.012 } as const;
const [arms, own] = [
  [new Float32Array(9), new Float32Array(9)],
  [new Float32Array(9), new Float32Array(9)],
] as const;

/** The dent goes over so much of the way to where there is none any more. */
const FADES = 0.25;
/** How far the clothes give way so far from the camera (m), 0..1. */
export const givesAt = (off: number, reach: number): number => (reach <= 0 ? 0 : Math.max(0, Math.min(1, (reach - off) / (reach * FADES))));

const pressed = new WeakMap<CharacterRig, number>();
/** The clothes give way to the arms of a gait's clip as they are now, `gives` of the way (`givesAt`). */
export const pressCloth = (rig: CharacterRig, retarget: HumanoidRetarget, gives: number): void => {
  if (!rig.upper || !rig.reach) return;
  const turned = upperShown(rig);
  const { bare: room, spine, look, cloth } = rig.upper;
  const w = turned * gives;
  const arm = (points: readonly [Float32Array, Float32Array], size: number): [DentArm, DentArm] => [
    { points: points[0], fore: cloth.fore * size, hand: PALM.thick * size },
    { points: points[1], fore: cloth.fore * size, hand: PALM.thick * size },
  ];
  // Still and written so already.
  if (turned <= 0 && pressed.get(rig) === 0) return;
  pressed.set(rig, turned);
  const size = room.arm.upper / rig.reach.upper;
  Vector3.CenterToRef(rig.reach.shoulderL, rig.reach.shoulderR, middle);
  if (w > 0)
    for (const side of [0, 1] as const) {
      const joints = side === 0 ? [rig.armL, rig.elbowL, rig.wristL] : [rig.armR, rig.elbowR, rig.wristR];
      const [turn, bent, end] = joints.map(rotationOf) as [Quaternion, Quaternion, Quaternion];
      placeArm({ rig, room, spine, look, size, hipY: 0 }, side, rig.chest!.rotationQuaternion!, turn, bent, end);
      p.set(side === 0 ? PALM.in : -PALM.in, -PALM.down * room.arm.hand - PALM.fingers, 0).applyRotationQuaternionInPlace(held).addInPlace(wrist);
      const wide = room.arm.shoulder * (side === 0 ? -1 : 1) * (look.build - 1);
      [elbow, wrist, p].forEach((at, i) => {
        // From the rig body's origin, off the shoulders as the look has them.
        at.set(at.x + wide + middle.x * size, at.y - look.down + middle.y * size, at.z + look.ahead + middle.z * size);
        at.scaleToRef(1 / size, spot).toArray(own[side], i * 3);
        // The build widens the whole model, its skeleton is the file's.
        retarget.toModel(at.set(at.x / look.build, at.y, at.z / look.build), at).toArray(arms[side], i * 3);
      });
    }
  cloth.rows.set(arm(arms, 1), w, turned);
  cloth.skirt?.set(arm(own, 1 / size), w, turned);
};
'''
s=s.replace("const now = nowOf(rig, fit.bare, fit.spine);","const now = nowOf(rig, fit);")
s=s.replace("const [shoulder, elbow, wrist, p, middle] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];","const [shoulder, elbow, wrist, p, middle, spot] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];")
open('renderer/upper-fit.ts','w').write(s)
sub('renderer/clips/upper-clips.ts',[
("(G-2110, a trial): the clip has","(G-2110): the clip has"),
("""/** The lean a figure's chest adds to the clip's, `run` of the way into the run. */
export const leanOf = (rig: CharacterRig, run: number): number => (rig.masculine ? 0 : Math.max(0, RUN_ON - rig.stoop) * run);
""","""/** A man of the game's files stands with his chest so far ahead of the clip's own figure, whose walk leans back: he is taken back by it (radians). */
const WALK_BACK = (3 * Math.PI) / 180;
/** The lean a figure's chest adds to the clip's, `run` of the way into the run; `stoop`: the bent back its look has. */
export const leanOf = (rig: CharacterRig, stoop: number, run: number): number => (rig.masculine ? (stoop > 0 ? 0 : -WALK_BACK * (1 - run)) : Math.max(0, RUN_ON - rig.stoop - stoop) * run);
"""),
("leanOf(rig, s.run)","leanOf(rig, upper.look.stoop, s.run)"),
])
sub('renderer/model-accessories.ts',[
("tessellation: 20, cap: MeshClass.NO_CAP, sideOrientation","tessellation: 28, subdivisions: 12, cap: MeshClass.NO_CAP, sideOrientation"),
("""  at(bell, 0, (waist + hem) / 2, 0);
  const skirt = paint(bell, colour);""","""  at(bell, 0, (waist + hem) / 2, 0);
  // It gives way under the hands (`skirt-cloth.ts`), so its points are where they are on the figure, and close enough.
  bell.bakeCurrentTransformIntoVertices();
  const skirt = paint(bell, colour);"""),
])
sub('renderer/model-apron.ts',[
('import { toonSourceOf } from "./model-library";','import { DENT_FLAG, plainWeights } from "../npr/cloth-dent";\nimport { toonSourceOf } from "./model-library";'),
("  const skins = SKIN_KINDS.map((k) => [k, src.getVerticesData(k)] as const);\n","""  // An apron and a vest give way under an arm as the cloth they are cut of (`npr/cloth-dent.ts`); a plate does not.
  const skins = SKIN_KINDS.map((k) => {
    const data = src.getVerticesData(k);
    return [k, data && !gives && k === VertexBuffer.MatricesWeightsKind ? plainWeights(data) : data] as const;
  });
"""),
("const writerOf = (src: Mesh, toInto: Matrix, lift: number, out: Shell) => {","const writerOf = (src: Mesh, toInto: Matrix, { lift, gives }: Cut, out: Shell) => {"),
("cut.lift, out);","cut, out);"),
("""    const mixed = indices && weights ? blendSkin(b, indices, weights, extra, extra ? 8 : 4) : null;
""","""    const mixed = indices && weights ? blendSkin(b, indices, weights, extra, extra ? 8 : 4) : null;
    // Mixed, they sum up to one.
    const sum = weights ? b.reduce((s, [i, share]) => s + share * (weights[i * 4]! + weights[i * 4 + 1]! + weights[i * 4 + 2]! + weights[i * 4 + 3]!), 0) : 1;
    const flagged = mixed && sum >= DENT_FLAG - 0.5 ? mixed.weights.map((w) => w * Math.max(DENT_FLAG, sum)) : mixed?.weights;
"""),
("? mixed?.bones : mixed?.weights;","? mixed?.bones : flagged;"),
("  readonly lift: number;\n","  readonly lift: number;\n  /** It gives way under an arm. */\n  readonly gives: boolean;\n"),
("front: true, legs: true, lift: 0.012 }","front: true, legs: true, lift: 0.012, gives: true }"),
("const VEST: Cut = { hem: 0.53, bib: 0.79, halfWidth: 0.09, front: false, legs: false, lift: 0.012 }","const VEST: Cut = { hem: 0.53, bib: 0.79, halfWidth: 0.09, front: false, legs: false, lift: 0.012, gives: true }"),
("legs: false, lift: 0.025, straps","legs: false, lift: 0.025, gives: false, straps"),
])
