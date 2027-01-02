import json,sys
n=sys.argv[1]; P="/tmp/claude-0/s/999399459739/scratchpad/v5e/"
b,w=[json.load(open(f"{P}{r}-{n}.json")) for r in("base","wt")]
M=("knee","hips","ank","jolt","deep","hang")
def grp(key):
    g={}
    for x,y in zip(b,w):
        assert x["g"]==y["g"] and x["m"]==y["m"]; g.setdefault(key(x["g"].split("|")),[]).append((x,y))
    return g
def line(k,v): print("/".join(k).ljust(26),*["%s %5.1f %5.1f"%(m,max(x[m] for x,_ in v),max(y[m] for _,y in v)) for m in M])
for k,v in grp(lambda q:(q[0],q[1],q[3])).items(): line(k,v)
print("-- najgorsze kolano nowe")
top=sorted(zip(b,w),key=lambda p:-p[1]["knee"])[:14]
for x,y in top: print(y["g"],"%.3f"%y["m"],"kolano %.1f|%.1f @%.3f"%(x["knee"],y["knee"],y["kt"]),"biodra %.1f|%.1f jolt %.1f|%.1f"%(x["hips"],y["hips"],x["jolt"],y["jolt"]))
g=grp(lambda q:tuple(q)); print("grup",len(g),"kolano >1.1:",sum(max(y["knee"] for _,y in v)>1.1*max(x["knee"] for x,_ in v) for v in g.values()),"kolano >9:",[sum(z[i]["knee"]>9 for z in zip(b,w)) for i in(0,1)],"/",len(w))
