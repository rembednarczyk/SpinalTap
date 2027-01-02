exec(open("m.py").read().split("for h,n in names")[0])
S=json.load(open("s60.json"));r=[]
for k,g in S.items():
  g=np.array(g["rows"]);q=g[:,2:26].reshape(-1,8,3)*100;i0=72+int(float(k.split("-")[2])*60)
  a=np.linalg.norm(np.diff(q,2,axis=0),axis=2)[i0-2:];v=np.linalg.norm(np.diff(q,axis=0),axis=2)[i0-2:]
  mv=np.nonzero(v[:,1:7].max(1)>.3)[0].max();r.append((k,v.max(0).round(1),a.max(0).round(1),mv/60,g[i0:,26:28].min()))
print("stop v",np.max([x[1] for x in r],0),"a",np.max([x[2] for x in r],0),"dno",min(x[4] for x in r),"czas do bezruchu max %.2f"%max(x[3] for x in r))
for x in sorted(r,key=lambda x:-x[2].max())[:5]:print(x)
H=json.load(open("g30.json"))
for k in H:
  if k.endswith(".75"):print(k,"30kl slide",H[k]["slide"],H[k]["deep"],end="; ")
  elif not k.endswith("1.1"):
    q=w(H[k]);print("\n",k,"v30",np.linalg.norm(np.diff(q,axis=0),axis=2).max(0).round(1),H[k]["deep"])
print()
print({k:G[k]["slide"] for k in G if k.endswith("1.1")},{k:D[k]["slide"] for k in D if k.endswith("1.1")})
