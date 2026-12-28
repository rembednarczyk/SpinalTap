import json,sys
R='/tmp/claude-0/s/999399459739/scratchpad/v-p3a3a-r2/'
N='packages/engine/src/npr/'; F='packages/engine/src/renderer/mapcity/facade2077/'
M=[
('wzór zużycia bez zawijania w pionie',N+'wall-wear.ts','t.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE;','t.wrapV = Constants.TEXTURE_CLAMP_ADDRESSMODE;'),
('stiuk pasa sieci bez dnia',N+'wall-wear.ts','    wearDeep = 0.45;\n','    wearDeep = 0.0;\n'),
('szkło: wstawki przez mgłę bez wagi',N+'wall-wear.ts','color = mix(color, wearGlow.rgb, wearGlow.a);','color = mix(color, wearGlow.rgb, 0.5 * wearGlow.a);'),
('znak zabytku pod znakiem zużycia zostaje w stylu',N+'dusk-look.ts','if (meta.y > ${f(WORN_MARK - 0.5)}) return 0.0;','if (meta.y > ${f(WORN_MARK - 0.5)}) return 1.0;'),
('styl ściany: znak bez limitu szyb',N+'toon-city.ts','code -= code < ${WORN_TOP}.0 ? ${WORN_MARK}.0 * floor(code / ${WORN_MARK}.0) : 0.0;','code -= ${WORN_MARK}.0 * floor(code / ${WORN_MARK}.0);'),
('ścieżki: znak ściany bez długości',F+'worn.ts','      sink.uvs2[2 * i + 1]! += WORN_MARK * wallMark(i);\n      sink.colors[4 * i + 3] = tracked;','      sink.uvs2[2 * i + 1]! += WORN_MARK;\n      sink.colors[4 * i + 3] = tracked;'),
('ściana po boku domu bierze znak frontu',F+'worn.ts','lies(v) && within(v, x, z)','lies(v)'),
('cokół bez znaku kamienia',F+'worn.ts','WORN_MARK * 3;','WORN_MARK * 1;'),
('daleko: stan domu z alfy tylko z bliska',F+'worn.ts','      if (wall) sink.colors[4 * i + 3] = open;\n','      if (wall && false) sink.colors[4 * i + 3] = open;\n'),
('panel bez rezerwowego miejsca pod kablem',F+'inserts.ts','for (const veiled of [false, true])','for (const veiled of [false])'),
('panel porządku bez wolnego pola: ubytki',F+'inserts.ts','|| !free(u, w, y - h, y + h)) continue;\n    plate','|| !fr.open(u - w, u + w, y - h, y + h, out)) continue;\n    plate'),
('kanał nie schodzi do ulicy',F+'inserts.ts','if (low) plate(','if (false) plate('),
('pas sieci przez bryły frontu',F+'inserts.ts','b.y0 < y1 && b.y1 > y0 && b.to > 0.005)','false)'),
('czujnik najbliżej panelu',F+'inserts.ts','Math.abs((b.u0 + b.u1) / 2 - (away ?? 0)) - Math.abs((a.u0 + a.u1) / 2 - (away ?? 0))','Math.abs((a.u0 + a.u1) / 2 - (away ?? 0)) - Math.abs((b.u0 + b.u1) / 2 - (away ?? 0))'),
('ścieżki w kolorze stiuku, nie tynku',F+'inserts.ts','hexColor(fr.f.style.plaster), colors.glow);\n      return u;','colors.stucco, colors.glow);\n      return u;'),
('ubytek parapetu na złym końcu w planie',F+'spots.ts','last ? inner : w.length - inner','last ? w.length - inner : inner'),
('telefon: panel zawsze na pierwszym filarze',N+'wall-phone.ts','1.0 + mod(seed, bays - 1.0)','1.0'),
('sieć: pole pod panelem nie traci motywu',N+'wall-net.ts','if (tracks && !hung && count > 1.5)','if (tracks && !hung && count > 9.5)'),
('sieć: cień nie idzie za światłem',N+'wall-net.ts','p + lamp * max(','p + vec2(0.0, 1.0) * max('),
('płaskie światło: słońce z drugiej strony',N+'wall-net.ts','vec3(-n.z, 0.0, n.x)','vec3(n.z, 0.0, -n.x)'),
]
out=[]
for n,p,t,z in M:
    c=open(R+p).read().count(t)
    if c!=1: print('LICZBA',c,n)
    out.append(dict(nazwa=n,plik=p,tekst=t,zamiana=z,oczekiwanie='pada'))
json.dump(dict(opis='v-p3a3a-r2',mutacje=out),open('/tmp/claude-0/s/999399459739/scratchpad/v-p3a3a-r2-mut.json','w'),ensure_ascii=False,indent=1)
print(len(out))
