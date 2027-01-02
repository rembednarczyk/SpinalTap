import json,numpy as np
exec(open("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ob5a/cmp.py").read().split("img=")[0])
D=json.load(open(P+"dzis60.json"))
print("slide dzis/nowe",{k:(D[k]["slide"],G[k]["slide"]) for k in D if k.startswith("kucki-") and D[k]["slide"]})
for h,n in names.items():
  ref=np.array(R["walk crouching "+n]["rows"]).reshape(-1,11,3)[:,idx]
  # wlasny poslizg wzoru
  q=ref[:,3:7][:, :, [0,2]];s=np.linalg.norm(np.diff(q,axis=0),axis=2).min(1).sum()*100/np.linalg.norm(ref[-1,0]-ref[0,0])
  L=len(ref)-1;t=np.linspace(0,1,L+1)[:,None]*(ref[-1,0]-ref[0,0]);ref=ref-t[:,None]*[1,0,1]
  g=np.array(G[f"kucki-{h}-1.75"]["rows"]);g=g[:,2:26].reshape(-1,8,3);a=sm(ref,40);b=sm(g[:64],40)
  k=b[:,0,1].mean()/a[:,0,1].mean();a=a*k;a-=a[:,:1]*[1,0,1];b=b-b[:,:1]*[1,0,1]
  best=min(range(40),key=lambda s:np.mean((np.roll(a,s,0)[:,3:7]-b[:,3:7])**2));a=np.roll(a,best,0);e=(b-a)*100
  print(h,"poslizg wzoru %.1f"%s,"skala %.2f"%k,"blad",np.linalg.norm(e,axis=2).mean(0)[1:7].round(1),"kolana srednie dx,dy,dz L",e[:,1].mean(0).round(1),"P",e[:,2].mean(0).round(1),"max",np.linalg.norm(e,axis=2).max(0)[1:7].round(0), "biodra faza r=%.2f"%np.corrcoef(a[:,0,1],b[:,0,1])[0,1])
