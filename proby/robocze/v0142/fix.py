p='packages/engine/src/npr/toon-material.ts'; s=open(p).read()
i=s.index('  /** How a surface of a character (`fill`) is shaded on the sheet;'); j=s.index('  }\n',s.index('private sheetOf',i))+4
s=s[:i]+s[j:].lstrip('\n') if s[j]=='\n' else s[:i]+s[j:]
fn='''/** How a surface of a character (`fill`) is shaded on the sheet; null for the rest and without the sheet shading. */
const sheetOf = (on: boolean, preset: PresetName, { tone = null, shade = null, film = false }: Pick<ImportedMaterialOptions, "tone" | "shade" | "film"> = {}): ToonMaterialSpec["sheet"] => {
  const p: ToonPreset = PRESETS[preset];
  return on && p.fill ? { tone: isWorn(preset) ? "cloth" : (tone ?? presetTone(preset)), shade, film } : null;
};

'''
k=s.index('type ImportedInputs ='); s=s[:k]+fn+s[k:]
s=s.replace('this.sheetOf(','sheetOf(this.sheet, ')
open(p,'w').write(s)
