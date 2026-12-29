import json
b=json.load(open("m-base.json"))
print({tuple(v["qs"]) for v in b.values()})
low=[(v["lie"],k) for k,v in b.items()]
print("base min", min(low)); 
print("na ziemi (0..2.5cm):", sorted((round(v["lie"][h]*1000,1),k,h) for k,v in b.items() for h in(0,1)))
for n in("signL","signR","out0","side0","was0"):
  m=json.load(open(f"m-{n}.json"))
  d=sorted([(abs(m[k]["lie"][h]-b[k]["lie"][h]),k,"LR"[h],round(b[k]["lie"][h]*1000,1),round(m[k]["lie"][h]*1000,1)) for k in b for h in(0,1)],reverse=True)[:6]
  u=sorted([(abs(m[k]["up"][i][h]-b[k]["up"][i][h]),k,"LR"[h],i,round(b[k]["up"][i][h]*1000,1),round(m[k]["up"][i][h]*1000,1)) for k in b for h in(0,1) for i in range(25)],reverse=True)[:4]
  print(n,"\n ",d,"\n ",u)
