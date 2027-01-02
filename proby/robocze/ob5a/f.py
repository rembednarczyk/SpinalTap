exec(open("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ob5a/sl.py").read().split("def rep")[0])
import sys
for h in (0,180,45,270,90):
  n=names[h];ref=np.array(R["walk crouching "+n]["rows"]).reshape(-1,11,3)[:,idx]
  g=np.array(G[f"kucki-{h}-1.75"]["rows"]);t=np.arange(len(g))/60;q=g[:,2:26].reshape(-1,8,3).copy();a=math.radians(h);q[:,:,0]+=(math.sin(a)*1.75*t)[:,None];q[:,:,2]+=(math.cos(a)*1.75*t)[:,None];b=g[:,26:28]
  for nm,x in(("WZOR",ref),("GRA",q)):
    N=min(len(x)-1,63)
    for s in (0,1):
      v=np.minimum(*[np.linalg.norm(np.diff(x[:,j+s],axis=0)[:,[0,2]],axis=1)*100 for j in (3,5)])[:N]
      print(h,nm,"LP"[s],"v/kl:"," ".join("%d"%round(z) for z in v[::2]))
      print("   palce-min cm:"," ".join("%d"%round(z) for z in (100*(x[:N,5+s,1]-x[:,5+s,1].min()))[::2]))
      print("   kostka-min cm:"," ".join("%d"%round(z) for z in (100*(x[:N,3+s,1]-x[:,3+s,1].min()))[::2]))
      if nm=="GRA":print("   but cm:"," ".join("%d"%round(z) for z in b[:N:2,s]))
