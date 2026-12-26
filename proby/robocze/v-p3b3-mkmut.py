import json,os
R='packages/engine/src/renderer/'
T=['packages/engine/test/'+x+'.test.ts' for x in ['lantern-lines','lantern-look','lantern-light']]
C=T+['packages/engine/test/facade2077-cell.test.ts']
P=T+['packages/engine/test/lane-planner.test.ts','packages/engine/test/neon-curtain.test.ts']
m=[]
def a(n,f,t,z,tests=T):
  s=open(R+f).read(); assert s.count(t)==1,(n,s.count(t))
  m.append(dict(nazwa=n,plik=R+f,tekst=t,zamiana=z,testy=tests,oczekiwanie='pada'))
L='mapcity/lantern.ts'; S='mapcity/street-lanterns.ts'; B='mapcity/cell-builder.ts'; G='mapcity/lantern-shader.ts'; M='mapcity/map-signs.ts'; X='mapcity/lantern-lines.ts'; D='drones/patrol-world.ts'
a('W1 fronty planowane pod losowe kable',B,'overheadOf(cell.spans, entries.drawnGround)','overheadOf(spans, entries.drawnGround)',C)
a('W2 szkło nie obraca się z bryłą',L,'panes(at, turned(at))','panes(at, 0)')
a('W3 wachlarze w jednym kolorze',S,'({ at, color: c.lanterns!, hang: LANTERN.hang })','({ at, color: "#ffa410", hang: LANTERN.hang })')
a('W4 losowe lampiony w jednym kolorze',S,'({ at, color: c.lanterns!, hang: SHORT })','({ at, color: "#ffa410", hang: SHORT })')
a('W5 szkło bez koloru lampionu',L,'const color: Rgba = [r, g, b, LANTERN_GLOW];','const color: Rgba = [r, r, r, LANTERN_GLOW];')
a('W6 telefon: kwadrat nie rośnie z daleka',G,'vec3(0.0, 1.0, 0.0) * at.y) * half3 * vSwell;','vec3(0.0, 1.0, 0.0) * at.y) * half3;')
a('W7 bryła w innym kolorze niż szkło',S,'lanternBody(sink, at, color, hang)','lanternBody(sink, at, "#ffa410", hang)')
a('W8 losowe lampiony na długiej zawieszce',S,'lanternBody(sink, at, color, hang)','lanternBody(sink, at, color)')
a('W9 komórka: szkło nad innym brukiem',B,'planLanternGlass(signs, cell.spans, cell.bounds, lite, entries.drawnGround)','planLanternGlass(signs, cell.spans, cell.bounds, lite, () => null)',C)
a('W10 komórka: bryły nad innym brukiem',B,'planLanternBodies(sink, cell.spans, cell.bounds, lite, this.deps.entries.drawnGround)','planLanternBodies(sink, cell.spans, cell.bounds, lite, () => null)',C)
a('W11 hak odwrócony w ścianę',S,'({ x: at.x + n.x * d, y: at.y, z: at.z + n.z * d })','({ x: at.x - n.x * d, y: at.y, z: at.z - n.z * d })')
a('W12 kabel bez zwisu',S,'cable(sink, c.a, c.b, c.sag, DARK','cable(sink, c.a, c.b, 0, DARK')
a('W13 skrzynki tylko gdy cała blisko osi',D,'.filter((b) => b.ring.some((r) => near(r.x, r.z)))','.filter((b) => b.ring.every((r) => near(r.x, r.z)))',P)
a('W14 skrzynki tylko z pierwszej połowy kabla',D,'const n = Math.ceil(long / LINE_PIECE);\n  return Array.from({ length: n }','const n = Math.ceil(long / LINE_PIECE);\n  return Array.from({ length: Math.ceil(n / 2) }',P)
a('W15 środek serca wyżej',G,'vec2(0.5, 0.42)','vec2(0.5, 0.58)')
a('W16 dno nie rośnie w dół',G,'* (1.0 - abs(normal.y))','')
a('W17 kabel o 0,8 m niżej na północnym haku',X,'[312.85, 8.37, -72.14','[312.85, 7.57, -72.14')
a('W18 streetLanterns bez zwisu kabla',X,'STREET_CABLES.flatMap((c) => lanternSpots(c)','STREET_CABLES.flatMap((c) => lanternSpots({ ...c, sag: 0 })')
a('W19 dwa sąsiednie kable na jednym haku',X,'[313.35, 8.15, -72.17','[312.85, 8.37, -72.14')
json.dump(dict(opis='Weryfikacja P3b-3: miejsca, których autor nie objął',testy=T,mutacje=m),open('docs/mutacje/v-adr0143-p3b3.json','w'),ensure_ascii=False,indent=1); print(len(m))
