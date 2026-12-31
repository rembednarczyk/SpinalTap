import json,os
S="/tmp/claude-0/s/999399459739/scratchpad/przejscia"
kl=lambda r:tuple(str(r.get(k)) for k in("w","lane","m","v","dir","skos"))
out={}
for c in("seki","npc","tlum"):
  p,q=[f"{S}/{k}/{k}-{c}.json" for k in("przed","po")]
  if not os.path.exists(q): print(c,"brak po"); continue
  a,b=json.load(open(p)),json.load(open(q)); A={kl(r) for r in a["out"]};B={kl(r) for r in b["out"]}
  st=lambda d:sum(1 for r in d["out"] if r.get("postoj",0)>2)
  print(c,"n",a["n"],b["n"],"wpisy",len(a["out"]),len(b["out"]),"postoje>2s",st(a),st(b),"nowe",sorted(B-A)[:5],"zniknely",sorted(A-B)[:5])
  out[c]=a
json.dump(out,open(f"{S}/przed.json","w"))
for i in(1,2,3):
  print(i,*[{k:v for k,v in json.load(open(f"{S}/koszt-{i}-{t}/koszt.json")).items()} for t in("przejscia-main","przejscia") if os.path.exists(f"{S}/koszt-{i}-{t}/koszt.json")])
