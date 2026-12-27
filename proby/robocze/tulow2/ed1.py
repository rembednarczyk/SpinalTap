import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/tulow2')
from ed import sub
sub('npr/cloth-dent.ts',[("const BROAD_LESS = 0.6;","const BROAD_LESS = 0.5;")])
sub('npr/toon-material.ts',[("    this.cityLook = shownLook(look, lineArt);\n","    letClothGive();\n    this.cityLook = shownLook(look, lineArt);\n")])
sub('npr/quality.ts',[
("  readonly sheetReach: number;\n","  readonly sheetReach: number;\n  /** Metres from the camera within which the clothes give way under the wearer's own arm (`npr/cloth-dent.ts`); 0: not at all, on a phone. */\n  readonly dentReach: number;\n"),
("sheetReach: 0,","sheetReach: 0, dentReach: 0,"),
])
s=open('npr/quality.ts').read(); s=s.replace("sheetReach: 12,","sheetReach: 12, dentReach: 16,"); open('npr/quality.ts','w').write(s)
sub('renderer/babylon-renderer.ts',[
("  readonly coverPreview?: CoverPreview;\n","  readonly coverPreview?: CoverPreview;\n  /** False: no clothes give way under an arm, to measure what that costs (`?ubranie=sztywne`, for a while; G-2110). */\n  readonly clothGives?: boolean;\n"),
("sheetReach: tier.sheetReach,\n","sheetReach: tier.sheetReach, dentReach: clothGives ? tier.dentReach : 0,\n"),
("coverPreview: CoverPreview | undefined) => ({","coverPreview: CoverPreview | undefined, clothGives = true) => ({"),
])
sub('renderer/character-views.ts',[
("  readonly sheetReach?: number;\n","  readonly sheetReach?: number;\n  /** Metres within which the clothes give way under an arm (`QualityTier.dentReach`). */\n  readonly dentReach?: number;\n"),
("sheetReach: deps.sheetReach ?? 0 });","sheetReach: deps.sheetReach ?? 0, dentReach: deps.dentReach ?? 0 });"),
])
sub('renderer/character-models.ts',[
('import { bodyTrialOf } from "./body-trial";\n',''),
('import { fitUpper, giveChest, pressCloth } from "./upper-fit";','import { fitUpper, giveChest, pressCloth, readFigure } from "./upper-fit";'),
("  readonly sheetReach?: number;\n","  readonly sheetReach?: number;\n  /** Metres from the camera within which the clothes give way under an arm (`QualityTier.dentReach`); default none. */\n  readonly dentReach?: number;\n"),
("      pressCloth(rig, d.retarget);\n","      const off = camera ? Vector3.Distance(camera.globalPosition, rig.root.position) : 0;\n      pressCloth(rig, d.retarget, givesAt(off, this.deps.dentReach ?? 0));\n"),
("s.update(dt, camera ? Vector3.Distance(camera.globalPosition, rig.root.position) : 0, this.deps","s.update(dt, off, this.deps"),
("    const trial = bodyTrialOf(at.url);\n    if (trial) giveChest(rig);\n","    giveChest(rig);\n"),
("    for (const m of rig.meshes) m.setEnabled(false);\n","    for (const m of rig.meshes) m.setEnabled(false);\n    // Before the look: its apron and its vest are cut of the clothes that give way.\n    const bare = readFigure(model.meshes);\n"),
('    if (trial) fitUpper(rig, model.meshes, retarget, trial === "ugin");\n',"    if (bare) fitUpper(rig, { bare, meshes: model.meshes, retarget, look: at.wearing.look.figure, skirt: worn.skirt });\n"),
('import { fitUpper, giveChest','import { fitUpper, giveChest'),
])
sub('renderer/model-dress.ts',[
("  readonly meshes: readonly Mesh[];\n  undo()","  readonly meshes: readonly Mesh[];\n  /** The long skirt among them. */\n  readonly skirt: Mesh | null;\n  undo()"),
("    meshes: worn,\n    hat,","    meshes: worn,\n    skirt,\n    hat,"),
])
sub('renderer/arm-mesh.ts',[
('import { type Mesh, MeshClass, VertexBuffer } from "../babylon";','import { type Mesh, MeshClass, VertexBuffer } from "../babylon";\nimport { plainWeights } from "../npr/cloth-dent";'),
("    const w = mesh.getVerticesData(wk);\n    if (!idx || !w) continue;\n","    const own = mesh.getVerticesData(wk);\n    if (!idx || !own) continue;\n    const w = wk === VertexBuffer.MatricesWeightsKind ? plainWeights(own) : own;\n"),
("    mesh.setVerticesData(kind, out, false, size);","    mesh.setVerticesData(kind, kind === VertexBuffer.MatricesWeightsKind ? plainWeights(out) : out, false, size);"),
])
sub('renderer/index.ts',[('export { type BodyTrial, setBodyTrial } from "./body-trial";\n','')])
