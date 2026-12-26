import json,re
S='/tmp/claude-0/s/999399459739/scratchpad/'; W=S+'v-p1d1-r6-wt/'
E='packages/engine/src/'
M=[
('blanki wieżyczki jak listwa',E+'renderer/mapcity/landmarks/castle.ts','bottom: false, uv2: plain }','bottom: false, uv2: meta }'),
('sterczyny przepisują cały mur',E+'renderer/mapcity/landmarks/castle.ts','const from = sink.vertexCount;\n    sink.prism','const from = 0;\n    sink.prism'),
('miedź kopuły jak listwa',E+'renderer/mapcity/landmarks/church-roof.ts','[r * 0.24, h]], 8, Math.PI / 8, copper, plain)','[r * 0.24, h]], 8, Math.PI / 8, copper, meta)'),
('bęben kopuły jak listwa',E+'renderer/mapcity/landmarks/church-roof.ts','8, Math.PI / 8, wall, plain)','8, Math.PI / 8, wall, meta)'),
('latarnia rady jak listwa',E+'renderer/mapcity/superstructure/frame.ts','"council lantern", "tank"','"tank"'),
('światło bez brzegu pędzla',E+'npr/toon-shader.ts','  x *= 1.0 + ${WALL_PAINT.brush.share} * brushEdge;\n',''),
('malunek na płytach nadbudowy',E+'npr/toon-shader.ts','${WALL_COAT_GLSL}${PANES_PAINT_GLSL}','${PANES_PAINT_GLSL}${WALL_COAT_GLSL}'),
('skaner bez podłączenia w łańcuchu',E+'npr/scene-passes.ts',', scan, ambient:',', scan: () => 0, ambient:'),
('barwa dzielnicy bez podłączenia',E+'npr/scene-passes.ts','ambient: () => materials.currentRig.ambient','ambient: () => "#808080"'),
('farba bez głębi',E+'npr/scene-passes.ts','depth: tier.lineArt ? () => lineArt?.geometryBuffer ?? null : null','depth: null'),
('skaner bez podłączenia w rendererze',E+'renderer/babylon-renderer.ts','scan: () => this.fx.fx.uniforms.scan','scan: () => 0'),
('wieże z kreski zamiast farby',E+'renderer/mapcity/map-look.ts','deps.materials.cityLook.paint)','deps.materials.cityLook.ink)'),
('żar i światła człowieka jak skóra',E+'renderer/mapcity/figure-models.ts','if (sink.colors[i] === DRESS_FLAG.solid) sink.colors[i] = PERSON_FLAG','sink.colors[i] = PERSON_FLAG'),
('granat na low wszędzie',E+'npr/film-curve.ts','float filmFar = 0.0;','float filmFar = 1.0;'),
('mgła kreski z barwą mgły',E+'npr/line-art.ts','filmedHex(rig.fogColor, rig.ambient)','filmedHex(rig.fogColor, rig.fogColor)'),
('szyba w cieniu ściany',E+'npr/wall-paint.ts','color = mix(wallShade(color), color, glass.a);','color = wallShade(color);'),
('słońce z pociągnięciami',E+'npr/wall-paint.ts','  brushEdge *= clamp(selfLit * 2.0 - 1.0, 0.0, 1.0);\n',''),
('sąsiedzi z jedną plamą',E+'npr/wall-paint.ts','float house = floor(fract(meta.y) * 256.0) * 0.137;','float house = 0.137;'),
]
out=[]
for n,p,a,b in M:
  c=open(W+p).read().count(a); print(c,n)
  assert c==1,(n,c)
  out.append(dict(nazwa=n,plik=p,tekst=a,zamiana=b,oczekiwanie='pada'))
T=['wall-calm','wall-marks','wall-paint','paint-pass','paint-look','film-curve','dusk-pixel','light-mark','city-look-wiring','figure-models','superstructure-kinds','landmarks','landmark-goldens','toon-panes']
import os
T=['packages/engine/test/%s.test.ts'%t for t in T if os.path.exists(W+'packages/engine/test/%s.test.ts'%t)]
print(T)
json.dump(dict(opis='v-p1d1-r6: miejsca nieobjęte przez autora',testy=T,mutacje=out),open(S+'v-p1d1-r6-mut.json','w'),ensure_ascii=False,indent=1)
