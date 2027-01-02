import json,sys
n=sys.argv[1]; key=eval("lambda q:"+(sys.argv[2] if len(sys.argv)>2 else "(q[0],q[1],q[3])")); P="/tmp/claude-0/s/999399459739/scratchpad/v5g/"
b,w=[json.load(open(f"{P}{r}-{n}.json")) for r in("base","wt")]
M=sys.argv[3].split(",") if len(sys.argv)>3 else ("knee","hips","hy","jk","jh","ank","deep","hang")
g={}
for x,y in zip(b,w):
    assert x["g"]==y["g"] and x["m"]==y["m"]; g.setdefault(key(x["g"].split("|")),[]).append((x,y))
q95=lambda v:sorted(v)[int(.95*(len(v)-1))]
for k,v in g.items(): print("/".join(map(str,k)).ljust(24),len(v),*["%s %4.1f>%4.1f"%(m,max(x[m] for x,_ in v),max(y[m] for _,y in v)) for m in M])
print("p95 wszystkie",*["%s %4.1f>%4.1f"%(m,q95([x[m] for x in b]),q95([y[m] for y in w])) for m in M])
for m in ("knee","hips","jh"):
    print("-- najgorszy przyrost",m)
    for x,y in sorted(zip(b,w),key=lambda p:p[0][m]-p[1][m])[:6]: print(y["g"]+"#%.3f"%y["m"],"kolano %.1f>%.1f @%.3f"%(x["knee"],y["knee"],y["kt"]),"biodra %.1f>%.1f @%.3f jk %.1f>%.1f jh %.1f>%.1f"%(x["hips"],y["hips"],y["ht"],x["jk"],y["jk"],x["jh"],y["jh"]))
