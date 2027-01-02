import json,numpy as np,math
exec(open("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-kucanie-3/cmp.py").read().split("print(list(G))")[0])
names={0:"forward",45:"forward right",90:"right",135:"backward right",180:"backward",225:"backward left",270:"left",315:"forward left"}
idx=[0,2,6,3,7,4,8,10]
def rep(q,low):  # q swiat n,8,3
  out=[]
  for s in (0,1):
    an,to=q[:,3+s],q[:,5+s]
    va=np.linalg.norm(np.diff(an,axis=0)[:,[0,2]],axis=1)*100;vt=np.linalg.norm(np.diff(to,axis=0)[:,[0,2]],axis=1)*100
    ha=an[1:,1]-an[:,1].min();ht=to[1:,1]-to[:,1].min()
    v=np.minimum(va,vt)
    on=(ht<.015)
    out.append((v[on],on.mean(),v))
  vs=np.concatenate([o[0] for o in out])
  return "na ziemi %.2f/%.2f  slizg/kl sr %.2f p90 %.2f max %.2f"%(out[0][1],out[1][1],vs.mean(),np.percentile(vs,90),vs.max()), np.maximum(0,0)
for h,n in names.items():
  ref=np.array(R["walk crouching "+n]["rows"]).reshape(-1,11,3)[:,idx]
  print(h,"WZOR",rep(ref,0)[0])
  for sp in (1.1,1.75):
    g=np.array(G[f"kucki-{h}-{sp}"]["rows"]);t=np.arange(len(g))/60;q=g[:,2:26].reshape(-1,8,3).copy();a=math.radians(h);q[:,:,0]+=(math.sin(a)*sp*t)[:,None];q[:,:,2]+=(math.cos(a)*sp*t)[:,None]
    b=g[:,26:28]*1
    # but realny: najnizszy punkt buta
    v=[np.minimum(*[np.linalg.norm(np.diff(q[:,j+s],axis=0)[:,[0,2]],axis=1)*100 for j in (3,5)]) for s in (0,1)]
    u=100 if abs(b).max()<1 else 1
    con=[(b[1:,s]*u<0.7) for s in (0,1)]
    air=(~con[0]&~con[1]).mean()
    vs=np.concatenate([v[s][con[s]] for s in (0,1)])
    print("   ",sp,rep(q,0)[0],"| but<0.7cm: %.2f/%.2f sr %.2f p90 %.2f max %.2f bez podparcia %.2f"%(con[0].mean(),con[1].mean(),vs.mean(),np.percentile(vs,90),vs.max(),air), "but min/max",b.min(),b.max())
# obroty
for k in ("kucki-obrot-90","kucki-obrot-180","kucki-obrot-wolny","kucki-obrot"):
  g=np.array(G[k]["rows"]);q=g[:,2:26].reshape(-1,8,3);b=g[:,26:28]
  print(k)
  st=5 if k!="kucki-obrot" else 8
  for i in range(0,min(len(g)-st,110 if k!="kucki-obrot" else 480),st):
    f=lambda j:np.linalg.norm(q[i+st,j,[0,2]]-q[i,j,[0,2]])*100/st
    if k in("kucki-obrot-90","kucki-obrot-180"):print("t %.2f yaw %4.0f biodra y %.2f"%(g[i,0],math.degrees(g[i,1]),q[i,0,1]),"v/kl kostka L %.1f P %.1f kolano L %.1f P %.1f"%(f(3),f(4),f(1),f(2)),"palce L %.1f P %.1f"%(f(5),f(6)),"wys kostka",(100*q[i,3:5,1]).round(0),"kolano",(100*q[i,1:3,1]).round(0),"but",b[i])
