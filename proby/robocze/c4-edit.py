import re
def sub(p, pairs):
    s=open(p).read()
    for a,b in pairs:
        assert s.count(a)==1,(p,a,s.count(a)); s=s.replace(a,b)
    open(p,'w').write(s)
sub('packages/app/src/boot-params.ts',[
('  /** `?shading=sheet`: the characters in the new shading, flat patches of light and shade as on an animator\'s sheet (ADR-0142). Null: today\'s. */\n  readonly shading: "sheet" | null;',
 '  /** The characters in flat patches of light and shade as on an animator\'s sheet (ADR-0142), as `?shading=sheet` says too; `?shading=dawne`: in the shading from before. */\n  readonly sheetShading: boolean;'),
('    shading: oneOf(["sheet"], params.get("shading")),','    sheetShading: params.get("shading") !== "dawne",'),
('look, shading, fullMotion }','look, sheetShading, fullMotion }'),
('"fullMotion" | "shading">>): {','"fullMotion" | "sheetShading">>): {'),
('shading?: "sheet" } => ({','sheetShading?: false } => ({'),
('  ...(shading ? { shading } : {}),','  ...(sheetShading === false ? { sheetShading } : {}),'),
])
sub('packages/app/src/game-renderer.ts',[('"fullMotion" | "shading"','"fullMotion" | "sheetShading"')])
sub('packages/app/src/main.tsx',[('new PreviewStage(stage.engine, canvas, { quality: renderQuality })','new PreviewStage(stage.engine, canvas, { quality: renderQuality, sheetShading: boot.sheetShading })')])
sub('packages/engine/src/renderer/babylon-renderer.ts',[
('  /** The characters\' new shading (ADR-0142, `?shading=sheet`); without it today\'s. */\n  readonly shading?: "sheet";',
 '  /** False: the characters in the shading from before the sheet\'s (ADR-0142, `?shading=dawne`); the default is the materials\'. */\n  readonly sheetShading?: boolean;'),
('tier.lineArt, options.shading === "sheet")','tier.lineArt, options.sheetShading)'),
('tier.shadowMap, options.shading === "sheet")','tier.shadowMap, this.materials.sheet)'),
])
sub('packages/engine/src/renderer/preview-stage.ts',[
('  readonly quality?: RenderQuality;\n}','  readonly quality?: RenderQuality;\n  /** The heroine\'s shading, the game\'s (`RendererOptions.sheetShading`). */\n  readonly sheetShading?: boolean;\n}'),
('new ToonMaterials(scene, STUDIO_RIG);','new ToonMaterials(scene, STUDIO_RIG, null, undefined, true, this.options.sheetShading);'),
])
sub('packages/engine/src/npr/toon-material.ts',[
('    /** The characters in the sheet shading (ADR-0142, `?shading=sheet`). */\n    readonly sheet = false,',
 '    /** The characters in the sheet shading (ADR-0142), here the default of the whole engine; false: in the one from before (`?shading=dawne`). */\n    readonly sheet = true,'),
])
