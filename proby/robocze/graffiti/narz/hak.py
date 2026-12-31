"""hak.py wstaw|zdejmij: haczyk PROBA w props-decals.ts, dzięki któremu serwer.ts przelicza sam plan w 4 s. Nie commitować."""
import sys
p='/home/user/SpinalTap/.claude/worktrees/graffiti/tools/osm-import/src/props-decals.ts';t=open(p).read()
Z=[('''  paintCity(spots, ctx.hebi ?? []);
''','''  if ("__graf" in globalThis) (globalThis as any).__graf = { spots, hebi: ctx.hebi ?? [], taken: allTaken }; // PROBA
  paintCity(spots, ctx.hebi ?? []);
'''),('''    const plate = tags ?''','''    allTaken.push(...taken); // PROBA
    const plate = tags ?'''),('''  const spots: DecalSpot[] = [];
''','''  const spots: DecalSpot[] = [];
  const allTaken: Rect[][] = []; // PROBA
'''),('''              else put(got);
              return typeof''','''              else if ((globalThis as any).__put) (globalThis as any).__put({ ...got, L: w.length, W: `${building}:${k}`, zone, light: zone === "plinth" ? w.light?.band : w.light?.wall }); // PROBA
              else put(got);
              return typeof'''),('''            ...s, building,''','''            osm: w.osm, district: w.district, // PROBA
            ...s, building,''')]
if sys.argv[1]=='wstaw': 
  assert 'PROBA' not in t
  for a,b in Z: assert a in t; t=t.replace(a,b,1)
else:
  t=''.join(l for l in t.splitlines(True) if 'PROBA' not in l)
open(p,'w').write(t);print(t.count('PROBA'))
