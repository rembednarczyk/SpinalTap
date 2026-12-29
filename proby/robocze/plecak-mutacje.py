import json,sys
R='packages/engine/src/renderer/'; T='packages/engine/test/'
B,W,F,U,V,K=[T+x+'.test.ts' for x in ('backpack','backpack-wear','backpack-fit','upper-fit','model-variants','model-ktx2')]
L=T+'model-background-load.test.ts'
b=R+'backpack.ts'; m=[]
def x(n,p,a,z,*t): m.append(dict(nazwa=n,plik=p,tekst=a,zamiana=z,oczekiwanie='pada',testy=list(t) or [B]))
lv='export const PACK_LEVELS = [14, 32, 63] as const;'
for i,(o,n) in enumerate([('14','7'),('14','28'),('32','16'),('32','60'),('63','40'),('63','189')]): x(f'próg {o} -> {n} m',b,lv,lv.replace(o,n))
x('próg od, nie po',b,'metres >= from','metres > from')
x('rząd obrazka x0,5',b,'const ROW = 80 / 512;','const ROW = 40 / 512;'); x('rząd obrazka x3',b,'const ROW = 80 / 512;','const ROW = 240 / 512;')
x('dziecko z krojem dorosłego',b,'  if (child) return "child";\n','',B,W)
x('ganger i kaito bez swojego kroju',b,'if (file === "ganger" || file === "kaito") return file;','if (file === "ganger") return file;')
for w in ('"mori", ','"base-female", '): x('kobieta bez kroju '+w[1:-3],b,w,'')
x('seki z krojem mężczyzny',b,'"base-female", "seki"]','"base-female"]')
x('plik z parametrem adresu',b,'\\.\\w+(?:[?#].*)?$/','\\.\\w+$/')
x('najdalszy kolor zamiast najbliższego',b,'Math.min(...off)','Math.max(...off)')
x('kolor bez kwadratu',b,'(v - own[i]!) ** 2','(v - own[i]!)')
x('bez zegara pliku',b,'if (this.file || this.retries.waits(PACK_URL))','if (this.file)')
x('zegar pliku nie wie, że przyszedł',b,'        this.retries.loaded(PACK_URL);\n','')
x('drugie pobranie w trakcie pierwszego',b,'this.coming ??= this.read()','this.coming = this.read()')
x('po nieudanym pobraniu nigdy więcej',b,'        this.coming = null;\n','')
x('odległość bez miejsca kamery',b,'mesh.getAbsolutePosition().subtract(camera.globalPosition).length()','mesh.getAbsolutePosition().length()')
x('przybliżenie celownika bez wpływu',b,' * lookScaleFor(camera.fov)','')
x('bez kamery najdalsza wersja',b,'lookScaleFor(camera.fov)) : 0;','lookScaleFor(camera.fov)) : 3;')
x('wersja przeliczana co klatkę zawsze ta sama',b,'      if (now === level) return;','      return;',B,U)
x('na skórze innej niż ciało',b,' && /body/i.test(m.name)','')
x('na usuniętym ciele',b,' || body.isDisposed()','')
for a,z,n in [('mesh.numBoneInfluencers = 4;','mesh.numBoneInfluencers = 2;','dwie kości na punkt'),('      mesh.sideOrientation = body.sideOrientation;\n','','strona trójkątów'),('      mesh.parent = body.parent;\n','','bez rodzica'),('      mesh.position.copyFrom(body.position);\n','','bez położenia'),('body.rotationQuaternion?.clone() ?? null','null','bez obrotu z pliku'),('      mesh.rotation.copyFrom(body.rotation);\n','','bez obrotu'),('      mesh.scaling.copyFrom(body.scaling);\n','','bez skali'),('mesh.isPickable = false;','mesh.isPickable = true;','klikalny'),('this.file.texture, "pack"','this.file.texture, "importedCharacter"','materiał postaci'),('      roomToMove(mesh);\n','','bryła bez zapasu na ruch'),('      on.onMesh(mesh);\n','','bez zgłoszenia siatki'),('      on.onMesh(mesh);\n      show();','      on.onMesh(mesh);','z bliska przez pierwszą klatkę')]: x(n,b,a,z,B)
x('plik przychodzi do tego, kto zdjął',b,'if (!off) put();','put();')
x('zakładanie nie próbuje drugi raz',b,'while (!this.file && !off)','if (!this.file && !off)')
x('zdjęty plecak zostaje',b,'        mesh?.dispose();\n','',B)
x('zdjęty plecak wciąż widać w wyniku',b,'        mesh?.dispose();\n        mesh = null;','        mesh?.dispose();',B)
x('zakres rysowania z poprzedniej wersji',b,'    mesh.releaseSubMeshes();\n    new SubMesh(0, 0, mesh.getTotalVertices(), 0, mesh.getTotalIndices(), mesh);\n','',U)
x('bryła liczona od nowa przy wersji',b,'if (boxed) mesh','if (!boxed) mesh')
x('bufory z innego koloru',b,'`${on.body}-L${level}-${row}`','`${on.body}-L${level}`')
x('bufory z innego ciała',b,'`${on.body}-L${level}-${row}`','`L${level}-${row}`')
x('każdy ma własne bufory',b,'    known.set(key, geometry);\n','')
x('bufory zwolnione użyte drugi raz',b,'had && !had.isDisposed()','had')
x('normalne nie z pliku',b,'VertexBuffer.NormalKind, piece.normals','VertexBuffer.NormalKind, piece.positions')
x('bez wersji w pliku',b,'pieces.get(`${on.body}-L${level}`)','pieces.get(`${on.body}-L0`)',B,U)
x('kość bez odpowiednika na biodrach',b,'names.indexOf("J_Bip_C_UpperChest")','0')
x('obce ciało bez przesunięcia',b,'positions[Math.floor(i / 4) * 3 + k]! += by[k]! * piece.weights[i]!;','positions[Math.floor(i / 4) * 3 + k]! += 0;')
x('obrazek znika z plikiem',b,'      container.textures.splice(0, container.textures.length, ...container.textures.filter((t) => t !== texture));\n','')
x('plik zostaje w scenie',b,'      container.dispose();\n','')
x('półka na każde pytanie',b,'shelves.set(scene, (shelf = new PackShelf(scene)))','(shelf = new PackShelf(scene))',B,W)
c=R+'character-models.ts'
x('skaner bez plecaka',c,', ...(pack ? [pack] : [])]',']',W)
x('plecak nie ze startem gry',c,'    if (files.length > 0) void packShelfOf(this.deps.scene).load();\n','',L,W)
x('plecak ze startem bez postaci',c,'if (files.length > 0) void','void',W)
x('model z puli nie czeka',c,' && packs?.ready !== false','',W)
x('nowy model nie czeka',c,'NO_DONORS, packs?.load()]','NO_DONORS]',W)
x('każdy czeka na plecak',c,'wearing.look.accessories.some((a) => a.id === "bag") ? packShelfOf(this.deps.scene) : null','packShelfOf(this.deps.scene)',W)
x('wygląd bez pliku',c,'choice.pool, armed, spec.url)','choice.pool, armed)',W)
x('ubranie bez pliku',c,', rig, model, url: at.url }',', rig, model }',W)
d=R+'model-dress.ts'
x('bez cienia i zanikania',d,'onMesh: (m) => ctx.addCaster?.(m)','onMesh: () => undefined',W)
x('dziecko nierozpoznane',d,'v.leggings !== null','false',W)
x('kolor nie z wyglądu',d,'color: bag.color','color: "#1a1c21"',W)
x('wersja nie idzie za kamerą',d,'    pack?.follow();\n','',U)
x('bez klatek dla samego plecaka',d,'cane || skirt || pack ?','cane || skirt ?',U)
x('po zdjęciu wyglądu zostaje',d,'      pack?.takeOff();\n','',U,W)
v=R+'model-variant.ts'
x('mori z plecakiem',v,'armed || /(^|\\/)mori\\.\\w+$/.test(url)','armed',V,W)
x('memori jak mori',v,'/(^|\\/)mori','/mori',V)
x('uzbrojony z plecakiem',v,'armed || /(^|','/(^|',V)
g=R+'crowd-look.ts'
x('grafit w mieście',g,'PACK_COLOURS.filter((c) => c !== "#45474d")','PACK_COLOURS',B)
x('kolory w innej kolejności niż rzędy',g,'"#45474d", "#7a4a2a"] as const','"#7a4a2a", "#45474d"] as const',B,W)
x('BONE_OF: plecak znów na klatce',R+'model-accessories.ts','bag: "back"','bag: "chest"',U,V)
k=R+'model-ktx2.ts'
x('plecak bez pliku KTX2',k,'(\\.vrm|\\/garments\\/backpack\\.glb)','(\\.vrm)',K); x('każdy backpack.glb w KTX2',k,'\\/garments\\/backpack','backpack',K)
p='packages/engine/src/npr/presets.ts'
for z in ('0.025','0.15'): x('światło brzegu 0,05 -> '+z.replace('.',','),p,'pack: { base: "#ffffff", ...CHAR, rimStrength: 0.05 }','pack: { base: "#ffffff", ...CHAR, rimStrength: %s }'%z,B)
q='tools/mesh-tools/src/ktx2/'; Q='tools/mesh-tools/test/ktx2.test.ts'
x('mipmapy w KTX2 wyłączone',q+'encode.ts','generateMipmap: mipmaps','generateMipmap: false',Q)
x('mipmapy zawsze',q+'encode.ts','format, mipmaps = false }','format, mipmaps = true }',Q)
x('filtr 9984 -> 9985',q+'glb.ts','>= 9984','>= 9985',Q); x('filtr 9984 -> 9983',q+'glb.ts','>= 9984','>= 9983',Q)
x('obrazek innej tekstury',q+'glb.ts','t.source === image && ','',Q)
x('podgląd bez ubrań',"tools/character-preview/src/site.ts",'(map|garments)','(map)','tools/character-preview/test/site.test.ts')
z='packages/engine/src/renderer/backpack.ts'
bad=0
for i in m:
    n=open(i['plik']).read().count(i['tekst'])
    if n!=1: print(n,i['nazwa']); bad=1
if len({i['nazwa'] for i in m})!=len(m): print('nazwy'); bad=1
json.dump(dict(opis='Plecak z generatora w grze (G-2149): progi wersji z obu stron, kolory i ciała, plik i jego zegar, wspólne bufory, miejsca podłączenia (cień, skaner, pula, start gry) i mniejsze kopie obrazka.',testy=[B],mutacje=m),open('docs/mutacje/plecak-gra.json','w'),ensure_ascii=False,indent=2); open('docs/mutacje/plecak-gra.json','a').write('\n')
print(len(m),bad)
