import json,math
o,a,b=[json.load(open(f"w-{n}.json")) for n in("off","jeden","zero")]
seg={"twice":(99,229),"late":(88,133),"late2":(75,120)}
def D(p,q): return math.dist(p,q)
for w,(s,e) in seg.items():
  for n,x in(("off",o),("jeden",a),("zero",b)):
    low=[];ex=[]
    for k in x:
      c,ww=k.split()
      if ww!=w: continue
      r=x[k];z=o[k]
      low+=[(round(r[i]["low"][h]*1000,1),c,i-s,"LR"[h]) for i in range(s,min(e,len(r))) for h in(0,1)]
      ex+=[(round((D(r[i]["w"][h],r[i-1]["w"][h])-D(z[i]["w"][h],z[i-1]["w"][h]))*1000,1),c,i-s,"LR"[h]) for i in range(s,min(e,len(r))) for h in(0,1)]
    print(w,n,"najgłębiej",sorted(low)[:3],"nadmiar ruchu",sorted(ex,reverse=True)[:3])
