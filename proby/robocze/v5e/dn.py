import json
P="/tmp/claude-0/s/999399459739/scratchpad/v5e/"
b,w=[json.load(open(f"{P}{r}-seki-dense.json")) for r in("base","wt")]
g={}
for x,y in zip(b,w): g.setdefault(x["g"],[]).append((x,y))
pc=lambda v,q:sorted(v)[int(q*(len(v)-1))]
for k,v in g.items():
  o=[]
  for m in("knee","jolt","hips","ank"):
    o.append(m+" "+" | ".join("med %.1f p90 %.1f max %.1f"%(pc([p[i][m] for p in v],.5),pc([p[i][m] for p in v],.9),max(p[i][m] for p in v)) for i in(0,1)))
  print(k.ljust(16),"; ".join(o[:2]),"; >8.7:",[sum(p[i]["knee"]>8.7 for p in v) for i in(0,1)], "hips",["%.1f"%max(p[i]["hips"] for p in v) for i in(0,1)])
z=sorted(zip(b,w),key=lambda p:-p[1]["knee"]); z=[p for p in z if not p[1]["g"].startswith("up|5.95")][:8]
for x,y in z: print(y["g"],"%.3f"%y["m"],"%.1f|%.1f @%.3f"%(x["knee"],y["knee"],y["kt"]))
for x,y in z[:2]:
  print(y["g"],y["m"])
  for p,q in zip(x["tr"],y["tr"]):
    if q[0]<.28: print("%.3f c%.2f"%(q[0],q[1]),"main L",[round(100*a) for a in p[5:8]],"R",[round(100*a) for a in p[8:11]],"| nowe L",[round(100*a) for a in q[5:8]],"R",[round(100*a) for a in q[8:11]],"kostki L",[round(100*a) for a in q[11:14]],"R",[round(100*a) for a in q[14:17]])
