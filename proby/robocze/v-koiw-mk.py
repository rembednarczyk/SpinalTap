import json,re
R='/tmp/claude-0/s/999399459739/scratchpad/v-koiw-wt/'
P='packages/engine/src/npr/koi-pond.ts';T='packages/engine/src/npr/toon-rooms.ts';K='packages/engine/src/renderer/koi-sign.ts';V='packages/engine/src/renderer/mapcity/venue-plan.ts'
m=[
('woda też w oknach pięter',T,'bool pond = front && pondPane(meta, c);','bool pond = pondPane(meta, c);'),
('woda w dzień nie jest pełna (lit)',T,'if (pond) lit = 1.0;',''),
('ościeże w barwie sklepu',T,'light = pond ? vec3(0.133, 0.878, 0.941) : ','light = '),
('te same ryby w każdym oknie',T,'pane.zw - pane.xy, c, px, dist, show)','pane.zw - pane.xy, 0.0, px, dist, show)'),
('roleta sąsiada z wodą: światło',T,'    closed = false;\n    glow = 1.0;','    closed = false;'),
('trzy karpie zamiast siedmiu',P,'int i = 6; i >= 0','int i = 2; i >= 0'),
('karpie płyną ogonem do przodu',P,'* vec2(way, 1.0) / big','* vec2(-way, 1.0) / big'),
('karpie stoją',P,'mod(t * (0.18 + 0.2 * roll) * way','mod(0.0 * (0.18 + 0.2 * roll) * way'),
('karpie pędzą ×10',P,'mod(t * (0.18 + 0.2 * roll) * way','mod(t * (1.8 + 2.0 * roll) * way'),
('dalsze karpie nie bledną',P,'float sunk = n * 0.09;','float sunk = 0.0;'),
('płaska woda ciemna',P,'clamp(up * 0.75 + 0.36, 0.0, 1.0)','clamp(up * 0.75 - 0.36, 0.0, 1.0)'),
('rurki oświetlane sceną',K,'mat.disableLighting = true;','mat.disableLighting = false;'),
('rurki bez tekstury świecenia',K,'  mat.emissiveTexture = tex;\n',''),
('rurki bez świecenia',K,'mat.emissiveColor = Color3.White();','mat.emissiveColor = Color3.Black();'),
('blacha bez materiału fasady',K,'  metal.material = materials.get("facade");\n',''),
('rurki z odrzucaniem tyłu',K,'mat.backFaceCulling = false;','mat.backFaceCulling = true;'),
('szyld nie jest dzieckiem korzenia',K,'    m.parent = root;\n',''),
('drzwi nie blokują tablic',V,'pond === null ? doors : [...doors, [0, pond]]','pond === null ? [] : [...doors, [0, pond]]'),
('drzwi Koi nie blokują tablic',V,'[...doors, [0, pond]]','[[0, pond]]'),
('wersja fala w grze',K,'KoiSignLook = "scales"','KoiSignLook = "wave"'),
]
o=[]
for n,f,a,b in m:
    s=open(R+f).read();assert s.count(a)==1,(n,s.count(a))
    o.append(dict(nazwa=n,plik=f,tekst=a,zamiana=b,oczekiwanie='pada'))
import os
t=['koi-pond','koi-sign']+[x for x in ('venue-boards','venue-plan','venue-signs','prop-views') if os.path.exists(R+f'packages/engine/test/{x}.test.ts')]
print(t)
json.dump(dict(opis='weryfikator koi-witryna',testy=[f'packages/engine/test/{x}.test.ts' for x in t],mutacje=o),open(R+'docs/mutacje/v-koiw.json','w'),ensure_ascii=False,indent=1)
