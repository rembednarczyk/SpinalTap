import json,os
R='packages/engine/src/renderer/'; T='packages/engine/test/'
B=[T+'model-bounds-parts.test.ts']; P=[T+'model-bounds-poses.test.ts']; F=[T+'vehicle-fleet-templates.test.ts']; W=[T+'start-pace-wiring.test.ts']; X=[T+'model-textures.test.ts']
m=[]
def a(n,p,t,z,k,o=None):
    s=open(p).read(); assert s.count(t)==1,(n,s.count(t))
    d={"nazwa":n,"plik":p,"tekst":t,"zamiana":z,"testy":k}
    if o: d["oczekiwanie"]=o
    m.append(d)
mb=R+'model-bounds.ts'
a('G-2123: adres pliku z bajtów stoi w miejscu',mb,'bytes-${++filesOfBytes}/','bytes-${filesOfBytes}/',X)
for kind,v in {'body':(0.45,0.4,1.15),'head':(0.25,0.2,0.35),'parts':(1.75,1.6,1.85)}.items():
    t=f'{kind}: new Vector3({v[0]}, {v[1]}, {v[2]})'
    for i,ax in enumerate('xyz'):
        for f in (0.5,3):
            w=list(v); w[i]=round(v[i]*f,4)
            a(f'G-2131: zapas {kind} {ax} ×{f}',mb,t,f'{kind}: new Vector3({w[0]}, {w[1]}, {w[2]})',B)
a('G-2131: zapas body połowa, na pozach',mb,'body: new Vector3(0.45, 0.4, 1.15)','body: new Vector3(0.225, 0.2, 0.575)',P)
a('G-2131: zapas parts połowa, na pozach',mb,'parts: new Vector3(1.75, 1.6, 1.85)','parts: new Vector3(0.875, 0.8, 0.925)',P)
a('G-2131: zapas head połowa, na pozach',mb,'head: new Vector3(0.25, 0.2, 0.35)','head: new Vector3(0.125, 0.1, 0.175)',P)
a('G-2131: zapas po jednej stronie',mb,'minimum.subtract(ROOM[of])','minimum',B)
a('G-2131: siatki pliku bez zapasu',mb,'      roomToMove(mesh, isOfHead(mesh) ? "head" : "body");\n','',P)
a('G-2131: wszystko jak na głowie',mb,'isOfHead(mesh) ? "head" : "body"','"head"',P)
a('G-2131: wszystko jak ciało',mb,'isOfHead(mesh) ? "head" : "body"','"body"',B)
a('G-2131: głowa bez kości, które na niej wiszą',mb,'at = at.getParent()','at = null',B)
a('G-2131: kość spoza głowy nie liczy się',mb,'w === 0 || onHead','w < 2 || onHead',B)
for f,t in {'garment-assets.ts':'    roomToMove(mesh);\n','garment-cover.ts':'  roomToMove(mesh);\n','hair-under.ts':'  roomToMove(mesh, "head");\n','model-apron.ts':'  roomToMove(apron);\n','model-shorts.ts':'    roomToMove(shorts);\n','character-skin.ts':'    roomToMove(merged, "parts");\n'}.items():
    a(f'G-2131: {f} bez zapasu',R+f,t,'',P)
ft=R+'vehicle-fleet-templates.ts'
a('G-2139: każdy plik czyści geometrię aut',ft,'this.sift(kit);\n    this.kit','this.made.clear();\n    this.kit',F)
a('G-2139: późny plik nie zmienia nic',ft,'else if (kit.loadedProps !== this.props) this.sift(kit);\n','',F)
a('G-2139: inny kit zostawia geometrię',ft,'if (kit !== this.kit) this.made.clear();\n    else if','if',F)
for i,v in enumerate(('-lite','-far','-hi')):
    a(f'G-2139: wersja {v} nieporównana',ft,'["", "-lite", "-far", "-hi"]',json.dumps([x for x in ("","-lite","-far","-hi") if x!=v]),F)
a('G-2139: wersja pełna nieporównana',ft,'["", "-lite", "-far", "-hi"]','["-lite", "-far", "-hi"]',F)
a('G-2139: auto kitu zostaje, gdy ma już wygląd',ft,'look === "" ? variantOf(kit, model, 0) !== null : ','look !== "" && ',F)
fl=R+'vehicle-fleet.ts'
a('G-2139: flota buduje się po każdym pliku',fl,'const same = kit === this.kitSeen && this.looksSame(kit);','const same = false;',F)
a('G-2139: flota nie buduje się po plikach',fl,'const same = kit === this.kitSeen && this.looksSame(kit);','const same = kit === this.kitSeen;',F)
a('G-2139: każda flota ma własną geometrię',R+'vehicle-views.ts',', templates: new FleetTemplates(deps.quality === "low")','',F)
a('G-2139: Low jak High',R+'vehicle-views.ts','new FleetTemplates(deps.quality === "low")','new FleetTemplates(false)',F)
a('G-2139: auta nie czekają na rekwizyty',R+'babylon-renderer.ts','if (this.loading.pace !== "hold") this.vehicles','this.vehicles',W)
json.dump({"opis":"Pudełka postaci z zapasem na pozy (G-2131), adres tekstur pliku z bajtów (G-2123), auta na ulicy budowane raz (G-2139)","mutacje":m},open('docs/mutacje/figury-i-auta.json','w'),ensure_ascii=False,indent=1)
open('docs/mutacje/figury-i-auta.json','a').write('\n'); print(len(m))
