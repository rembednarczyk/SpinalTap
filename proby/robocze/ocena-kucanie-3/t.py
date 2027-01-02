exec(open("m.py").read().split("for h,n in names")[0])
# wzor: poslizg w cm/m jak licznik autora
for h,n in names.items():
  r=np.array(R["walk crouching "+n]["rows"]).reshape(-1,11,3)[:,idx]*100
  q=r[:,3:7][:,:,[0,2]];s=np.linalg.norm(np.diff(q,axis=0),axis=2).min(1).sum()/np.linalg.norm(r[-1,0]-r[0,0])*100
  print(h,"wzor slizg cm/m %.1f"%s,end=" | ")
print()
for n in("left","right"):
  r=np.array(R["crouching turn 90 "+n]["rows"]).reshape(-1,11,3)[:,idx]*100
  print("turn",n,len(r)/60,"wznios",np.ptp(r[:,:,1],0).round(1),"v",np.linalg.norm(np.diff(r,axis=0),axis=2).max(0).round(1))
for k in("kucki-obrot-90","kucki-obrot-180","kucki-obrot","kucki-obrot-wolny"):
  g=np.array(G[k]["rows"]);q=w(G[k]);print(k,"wznios",[ (q[:,i,1].max()-q[0,i,1]).round(1) for i in range(8)],"but max",g[:,26:28].max(0))
  # slizg na ziemi: but<0.5cm
  for s in(0,1):
    v=np.linalg.norm(np.diff(q[:,3+s],axis=0)[:,[0,2]],axis=1);vt=np.linalg.norm(np.diff(q[:,5+s],axis=0)[:,[0,2]],axis=1);c=g[1:,26+s]<.5;print("  ","LP"[s],"droga przy ziemi kostka %.1f palce %.1f min %.1f cm; cala %.0f"%(v[c].sum(),vt[c].sum(),np.minimum(v,vt)[c].sum(),v.sum()))
  # kolano prawe: wysokosc i predkosc pozioma nisko
  kn=q[:,2];v=np.linalg.norm(np.diff(kn,axis=0)[:,[0,2]],axis=1);c=kn[1:,1]<kn[0,1]+.5;print("   kolano P nisko droga %.1f cala %.1f"%(v[c].sum(),v.sum()),"kolano L/P y start",q[0,1:3,1].round(1))
