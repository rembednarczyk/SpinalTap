import sys
p=sys.argv[1]+'/tools/character-preview/src/page/main.ts'
s=open(p).read()
old='  await patiently("modele", () => renderer.stats.modelsLoading === 0);\n};'
assert s.count(old)==1
new='''  await patiently("modele", () => renderer.stats.modelsLoading === 0);
  for (const id of ids.values()) renderer.setAppearance(id, { weapons: { primary: null, secondary: null, melee: null, active: "secondary" }, garments: { torso: GARMENT_CATALOG.hebi_jacket!.look }, implants: [] } as never);
  await new Promise((r) => setTimeout(r, 4000));
};'''
s=s.replace(old,new)
s='import { GARMENT_CATALOG } from "@seki/core";\n'+s
if len(sys.argv)>2: s=s.replace('{ kind: "npc", preset: "civilian", umbrella: false, cast: KEYS[who] }','{ kind: "enemy", preset: "ganger", cast: KEYS[who] } as never')
open(p,'w').write(s)
