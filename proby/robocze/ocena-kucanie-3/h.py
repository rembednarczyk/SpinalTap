exec(open("m.py").read().split("for h,n in names")[0])
# predkosc stopy wzgledem ziemi i wysokosc buta przy ladowaniu, jeden cykl
for h in(0,90,180,270):
  g=np.array(G[f"kucki-{h}-1.75"]["rows"]);q=w(G[f"kucki-{h}-1.75"]).copy();t=np.arange(len(g))/60;a=math.radians(h)
  q[:,:,0]+=(math.sin(a)*175*t)[:,None];q[:,:,2]+=(math.cos(a)*175*t)[:,None]
  for s in(0,1):
    v=np.minimum(*[np.linalg.norm(np.diff(q[:,j+s],axis=0)[:,[0,2]],axis=1) for j in(3,5)])
    print(h,"LP"[s]);print("  v "," ".join("%2.0f"%x for x in v[:64:2]));print("  but"," ".join("%2.0f"%x for x in g[1:65:2,26+s]))
