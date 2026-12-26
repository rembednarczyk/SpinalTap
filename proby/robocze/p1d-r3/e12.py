def sub(f,*prs):
    t=open(f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(f,'w').write(t)
P='packages/engine/src/npr/'
sub(P+'toon-city.ts',('''  vec4 wt = wcode > 4.5 ? detailTex(detailExtra, q * wl.x) : wcode > 3.5 ? detailTex(detailRoofs, q * wl.x) : detailTex(detailWalls, q * wl.x);
''','''#ifdef PAINTED
  // Coarser yet: the plaster's grain would be left on the paint as dark crumbs, too big for the brush to take.
  vec4 wt = wcode > 4.5 ? ${GRAIN("detailExtra")} : wcode > 3.5 ? ${GRAIN("detailRoofs")} : ${GRAIN("detailWalls")};
#else
  vec4 wt = wcode > 4.5 ? detailTex(detailExtra, q * wl.x) : wcode > 3.5 ? detailTex(detailRoofs, q * wl.x) : detailTex(detailWalls, q * wl.x);
#endif
'''),
('/** Toon shader parts' if False else 'import { WALL_PAINT } from "./wall-paint";\n','import { WALL_PAINT } from "./wall-paint";\n\nconst GRAIN = (sampler: string): string => `texture2D(${sampler}, q * wl.x, ${WALL_PAINT.grain.toFixed(1)})`;\n'))
sub(P+'wall-paint.ts',('''  soft: 1.5,
''','''  soft: 1.5,
  /** The same for the drawn grain of the wall's own surface (\\`detailTex\\` has 1): a crack or a joint stays, a pore goes. */
  grain: 2.5,
'''.replace('\\`','`')))
