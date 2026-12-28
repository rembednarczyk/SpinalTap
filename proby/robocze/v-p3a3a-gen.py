import json,os
R='/tmp/claude-0/s/999399459739/scratchpad/v-p3a3a-wt/'
N='packages/engine/src/npr/'; F='packages/engine/src/renderer/mapcity/facade2077/'
M=[
('pociągnięcia nie trafiają do tekstury',N+'wall-paint.ts','Math.round(coat[i]! * 255)','255'),
('wzór zużycia bez mipmap',N+'wall-wear.ts','Constants.TEXTUREFORMAT_RGBA, scene, true, false','Constants.TEXTUREFORMAT_RGBA, scene, false, false'),
('zużycie na każdym materiale miasta',N+'toon-material.ts','const wear = this.cityLook.facades && p.city === "facade" ?','const wear = this.cityLook.facades ?'),
('main: stan ściany nie z alfy (neony)',N+'wall-wear.ts','albedo = wallWear(albedo, vUV, vUV2, vColor.a, n, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), neonHue, neonDim);','albedo = wallWear(albedo, vUV, vUV2, 1.0, n, clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), neonHue, neonDim);'),
('main: barwa domu po zmierzchu (neony)',N+'wall-wear.ts','clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), neonHue, neonDim);','clamp(selfLit * 2.0 - 1.0, 0.0, 1.0), albedo, neonDim);'),
('main: zmierzch zostaje na cegle',N+'wall-wear.ts','  dim = mix(dim, 1.0, off);\n',''),
('dzień: słońce i cień zamienione',N+'wall-wear.ts','mix(wearDay.x, wearDay.y, clamp(moon, 0.0, 1.0))','mix(wearDay.y, wearDay.x, clamp(moon, 0.0, 1.0))'),
('mgła: cegła przez szybę',N+'wall-wear.ts','* wearBare * neonNight * (1.0 - glass.a) *','* wearBare * neonNight *'),
('telefon: światło panelu poza płytą',N+'wall-wear.ts','      wearGlow.a *= on;\n',''),
('telefon: bez ścieżek',N+'wall-wear.ts','over < (hung2 ? 1.36 : ${f(INSERT.panel.high)})) tracks = true;','over < (hung2 ? 1.36 : ${f(INSERT.panel.high)})) tracks = false;'),
('ubytek pod ścieżkami',N+'wall-wear.ts','smoothstep(0.1, 0.16, off2) * (tracks ? 0.0 : 1.0);','smoothstep(0.1, 0.16, off2);'),
('ubytek na polu sieci',N+'wall-wear.ts','* free * smoothstep(0.1, 0.16, off2) *','* free *'),
('fugi pod szyldem',N+'wall-wear.ts','if (shop > 0.5) drawn *=','if (shop > 1.5) drawn *='),
('szyba nadbudowy ze zużyciem',N+'wall-wear.ts','|| code > ${f(WORN_TOP)} ||','||'),
('wstawki pod hologramem',F+'inserts.ts','fr.taken.all.some((h) => h.what === "clear" && h.u0 < u1 && h.u1 > u0 && h.y0 < y1 && h.y1 > y0) || ',''),
('porządek bez czujnika',F+'inserts.ts','order: { channel: false, sensors: 1 }','order: { channel: false, sensors: 0 }'),
('kapsuła bez czujnika',F+'inserts.ts','capsule: { channel: false, sensors: 1 }','capsule: { channel: false, sensors: 0 }'),
('plan: strona ubytku bez rury',F+'spots.ts','% 2 > 0.5','% 2 < 0.5'),
('żebra pod pasem sieci',F+'openings.ts','if (family === "comb" && !belted)','if (family === "comb")'),
('płyta szyldu na drzwiach',F+'openings.ts','(o.what === "door" && o.u0','(o.what === "brak" && o.u0'),
]
for n,p,t,z in M:
  c=open(R+p).read().count(t)
  if c!=1: print('ZLE',c,n)
json.dump({'opis':'v-p3a3a: miejsca poza listą autora','mutacje':[{'nazwa':n,'plik':p,'tekst':t,'zamiana':z,'oczekiwanie':'pada'} for n,p,t,z in M]},open('/tmp/claude-0/s/999399459739/scratchpad/v-p3a3a-mut.json','w'),ensure_ascii=False,indent=1)
print(len(M))
