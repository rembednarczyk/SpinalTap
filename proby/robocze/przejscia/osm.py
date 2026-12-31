import json,glob,sys
want=[int(a) for a in sys.argv[1:]]
N={};W={}
for f in glob.glob("data/osm/*.json"):
  d=json.load(open(f))
  for n in d["nodes"]: 
    if n[0] not in N or len(n)>len(N[n[0]]): N[n[0]]=n
  for w in d["ways"]: W.setdefault(w[0],w)
T=lambda w: w[2] if len(w)>2 else {}
K=("highway","building","barrier","name","man_made","layer","footway","amenity","level","bridge","tunnel","incline","area","surface","width")
for i in want:
  if i not in W: print(i,"brak"); continue
  w=W[i]; print(i,T(w),len(w[1]))
  for n in w[1]:
    if len(N.get(n,[0]))>3: print("     N",n,N[n][3:])
    if len(w[1])<9:
      for o in W.values():
        if o[0]!=i and n in o[1]: print("    ",n,"->",o[0],{k:v for k,v in T(o).items() if k in K})
