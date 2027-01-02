import json,sys
P="/tmp/claude-0/s/999399459739/scratchpad/"
L=lambda f: json.load(open(P+f))
for p in sys.argv[1:]:
  b,o,n=L(f"v5e/base-{p}.json"),L(f"v5e/wt-{p}.json"),L(f"r5a/new-{p}.json"); assert len(b)==len(o)==len(n)
  print("##",p,"main/HEAD~/nowe"); g={}
  for t in zip(b,o,n):
    k=t[0]["g"].split("|"); g.setdefault((k[0],k[1]),[]).append(t)
  for k,v in g.items(): print(*k,*[m+" "+"/".join(f"{max(t[i][m] for t in v):.1f}" for i in range(3)) for m in ("knee","hips","ank","jolt","deep","hang")])
  w=[(t[2][m]-t[1][m],m,t[0]["g"],round(t[0]["m"],2),[round(x[m],1) for x in t]) for t in zip(b,o,n) for m in("knee","hips")]
  for x in sorted(w)[-4:]: print("  gorzej",x[1:])
