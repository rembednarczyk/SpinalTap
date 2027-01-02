import json,numpy as np,math
O="/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/";P="/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/"
R=json.load(open(O+"ob5a/ref.json"));G=json.load(open(O+"ocena-kucanie-3/g60.json"));D=json.load(open(P+"dzis60.json"))
names={0:"forward",45:"forward right",90:"right",135:"backward right",180:"backward",225:"backward left",270:"left",315:"forward left"}
idx=[0,2,6,3,7,4,8,10];nm="hip kL kR aL aR tL tR head".split()
def w(g,yaw=None):return np.array(g["rows"])[:,2:26].reshape(-1,8,3)*100
for h,n in names.items():
  r=np.array(R["walk crouching "+n]["rows"]).reshape(-1,11,3)[:,idx]*100
  t=np.linspace(0,1,len(r))[:,None]*(r[-1,0]-r[0,0]);r=r-t[:,None]*[1,0,1]
  g=w(G[f"kucki-{h}-1.75"])
  f=lambda q,o:np.linalg.norm(np.diff(q,o,axis=0),axis=2).max(0).round(1)
  k=f"kucki-{h}-1.75"
  print(h,"slide dzis/nowe",D.get(k,{}).get("slide"),G[k]["slide"],"biodra y wz %.0f gra %.0f ptp %.1f/%.1f"%(r[:,0,1].mean(),g[:,0,1].mean(),np.ptp(r[:,0,1]),np.ptp(g[:,0,1])),"\n  v wz",f(r,1),"\n  v gra",f(g,1),"\n  a wz",f(r,2),"\n  a gra",f(g,2),"| wznios kostek wz",np.ptp(r[:,3:5,1],0).round(0),"gra",np.ptp(g[:,3:5,1],0).round(0))
print("\nRUCHY v max, a max, dno")
for k in G:
  if k.endswith(".75") or k.endswith("1.1"):continue
  for l,S in(("dzis",D),("nowe",G)):
    if k not in S or "rows" not in S[k]:continue
    g=np.array(S[k]["rows"]);q=w(S[k]);v=np.linalg.norm(np.diff(q,axis=0),axis=2);a=np.linalg.norm(np.diff(q,2,axis=0),axis=2)
    print(k.ljust(24),l,"v",v.max(0).round(1),"a",a.max(0).round(1),"t",[round(float(g[i+1,0]),2) for i in a.argmax(0)],"dno %.1f"%g[:,26:28].min())
