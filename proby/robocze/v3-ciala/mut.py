import json
F="packages/engine/src/renderer/clips/death-feet.ts"; C="packages/engine/src/renderer/clips/death-clips.ts"
T=["packages/engine/test/"+t+".test.ts" for t in ["death-feet","death-from-here","death-clips","death-legs-model","death-hands-model"]]
m=lambda n,p,a,b:{"nazwa":n,"plik":p,"tekst":a,"zamiana":b}
json.dump({"opis":"kontrola domkniecia ciala","testy":T,"mutacje":[
 m("nogi wisza 3 cm",F,"new Vector3(0, under, 0)","new Vector3(0, under + 0.03, 0)"),
 m("stopy bez wyrownania",F,"  levelToes(rig, upright);\n",""),
 m("palce zostaja z pozy smierci",F,"  turnToes(rig, 0, 0);\n",""),
 m("rece puszczone po 0,2 s",C,"if (cut && rig.dying < GONE)","if (cut && rig.dying < FROM_HERE)"),
 m("skip po staremu na innym wzroscie",C,"hipsOver(clip.hips[f * 3 + 1]!, stand) > hips","stand + clip.hips[f * 3 + 1]! * RIG_LEG > hips"),
]},open("/tmp/claude-0/s/999399459739/scratchpad/v3-ciala/mut.json","w"),ensure_ascii=False)
