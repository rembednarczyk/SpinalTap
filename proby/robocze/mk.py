import json
E='packages/engine/src/'
T='packages/engine/test/'
pv=[T+'preview-warm.test.ts',T+'menu-and-garment-retry.test.ts',T+'model-bytes.test.ts']
m=[
 ("menu: praca po wczesnym powrocie (low)",E+"renderer/preview-stage.ts","    this.library?.work.run(PREVIEW_SLICE);\n","    if (qualityTier(this.options.quality).livePreview) this.library?.work.run(PREVIEW_SLICE);\n",None),
 ("zegar plików 5 s w górę",E+"file-retry.ts","export const FILE_RETRY_S = 5;","export const FILE_RETRY_S = 15;",None),
 ("linia zwykła: szczelina tylko w głębi",E+"npr/line-art.ts","      turned *= keeps;\n","",None),
 ("linia zwykła: szczelina tylko w zagięciu",E+"npr/line-art.ts","      gap *= keeps;\n","",None),
 ("linia malowana: głębia bez reguły",E+"npr/painted-ink.ts","gap = kept.x; turned = kept.y;","turned = kept.y;",None),
 ("linia malowana: zagięcie bez reguły",E+"npr/painted-ink.ts","gap = kept.x; turned = kept.y;","gap = kept.x;",None),
 ("słońce: włosy z twardym brzegiem jak tkanina",E+"npr/toon-shader-light.ts","mix(0.63, 0.9, sheetHair)","0.63",None),
 ("rąbek ukośny liczony gorszą stroną",E+"npr/figure-line.ts","1.0 - min(dot(a, b), dot(b, c))","1.0 - max(dot(a, b), dot(b, c))",None),
 ("rąbek na włosach: czoło bryły głębokość od środka",E+"renderer/crowd-puppet.ts","(p[2] - mid[2]) / deep","(p[2] - cz) / deep",None),
 ("obrys skóry też za szkłem",E+"npr/outline.ts",'d?.toonSource?.source?.part === "skin"','d?.toonSource?.source?.tone === "skin"',None),
]
json.dump({"opis":"wlasne v-0142r","testy":[T+x for x in ["preview-warm.test.ts","menu-and-garment-retry.test.ts","model-bytes.test.ts","figure-line.test.ts","sheet-ink.test.ts","hair-edge.test.ts","crowd.test.ts","sheet-outline.test.ts"]],"mutacje":[dict(nazwa=a,plik=b,tekst=c,zamiana=d) for a,b,c,d,_ in m]},open("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/v.json","w"),ensure_ascii=False,indent=1)
for a,b,c,d,_ in m: print(open(b).read().count(c),a)
