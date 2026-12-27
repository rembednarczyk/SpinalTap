sub('npr/cloth-dent.ts',[
("""const BESIDE = 0.24;
const SLOPE = 0.25;
/** Off the arm by the second (m) it gives way no more than by the first: a skirt's hem goes in a little, in no sharp corner. */
const HEM = [0.025, 0.075] as const;""","""const BESIDE = 0.3;
const SLOPE = 0.1;
/** Off the arm by the second (m) it gives way no more than by the first: a skirt's hem goes in with the cloth over it, but less, or it stood out in a sharp corner. */
const HEM = [0.045, 0.075] as const;"""),
("a skirt's hem stands out over 10 cm past the hand. */\nconst REACH = [0.11, 0.18]","a skirt's hem stands out some 15 cm past the hand. */\nconst REACH = [0.16, 0.24]"),
("""on it in a patch 10 cm wide: past the narrow edge itself (1 less the cosine to the eye) there is so much less of it.
 */
const BROAD_LESS = 0.5;
const NARROW = [0.8, 0.86] as const;""","""on it in a patch 10 cm wide: there is so much less of it.
 */
const TURNED_LESS = 0.5;"""),
("${f(BROAD_LESS)} * vDent.y * (1.0 - smoothstep(${f(NARROW[0])}, ${f(NARROW[1])}, fres)));","${f(TURNED_LESS)} * vDent.y);"),
("dentEdge(fres) *`","dentEdge() *`"),("float dentEdge(float fres)","float dentEdge()"),
])
sub('renderer/skirt-cloth.ts',[
("""  readonly size: number;
  toModel""","""  readonly size: number;
  /** How high the hips are (the file's metres). */
  readonly hips: number;
  toModel"""),
("export class SkirtCloth","""/** The thighs come this far ahead and behind under it, for each metre under the hips. */
const STRIDE = [-0.5, -0.25, 0, 0.25, 0.5] as const;

export class SkirtCloth"""),
("""      over.toModel(p.set(at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!).scaleInPlace(over.size), p);
      weights[i * 4] = DENT_FLAG + (DENT_SCALE * over.skin.roomAt(p.x, p.y, p.z, over.middle)) / over.size;
""","""      over.toModel(p.set(at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!).scaleInPlace(over.size), p);
      const under = Math.max(0, over.hips - p.y);
      // Pressed in to the legs at rest, it let the one that steps through.
      const room = Math.min(...STRIDE.map((s) => over.skin.roomAt(p.x, p.y, p.z + s * under, over.middle)));
      weights[i * 4] = DENT_FLAG + (DENT_SCALE * room) / over.size;
"""),
])
sub('renderer/upper-rig.ts',[
("  /** The clothes that give way","  /** A walking stick is in the right hand. */\n  readonly cane: boolean;\n  /** The clothes that give way"),
])
sub('renderer/upper-fit.ts',[
("""  readonly look: Figure;
  /** The long skirt of the look (`buildSkirt`). */
  readonly skirt: Mesh | null;
""","""  readonly look: ModelVariant;
  /** The long skirt of the look (`buildSkirt`). */
  readonly skirt: Mesh | null;
"""),
('import type { Figure } from "./model-figure";\n',''),
('import { hideSkinUnder } from "./skin-under";','import type { ModelVariant } from "./model-variant";\nimport { hideSkinUnder } from "./skin-under";'),
("look: { stoop: look.stoop, build: look.build,","look: { stoop: look.figure.stoop, build: look.figure.build,"),
("const over = { skin: bare.skin, middle, size, toModel:","const over = { skin: bare.skin, middle, size, hips: (rig.hips ?? rig.legL.position.y) * size, toModel:"),
("    ...body,\n    out:",'    ...body,\n    cane: look.accessories.some((a) => a.id === "cane"),\n    out:'),
])
sub('renderer/character-models.ts',[("look: at.wearing.look.figure, skirt","look: at.wearing.look, skirt")])
sub('renderer/clips/upper-clips.ts',[
("  for (const side of [0, 1] as const) layArm(rig, side, f.arms, out, w);","  for (const side of [0, 1] as const) layArm(rig, side, f.arms, out, side === 1 && upper.cane ? w * LEANT : w);"),
("/** How fast the torso and the arms","/** An arm with a walking stick swings so much of the clip's way: any further and the stick hung over the ground. */\nconst LEANT = 0.4;\n/** How fast the torso and the arms"),
])
