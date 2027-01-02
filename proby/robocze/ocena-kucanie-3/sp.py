exec(open("m.py").read().split("for h,n in names")[0])
def ang(q):
  o=[]
  for s in(0,1):
    a=q[:,1+s]-q[:,3+s];
    o.append(0)
  return o
def span(q):return np.linalg.norm((q[:,4]-q[:,3])[:,[0,2]],axis=1).max()
def leg(q):return np.median(np.linalg.norm(q[:,1]-q[:,3],axis=1))
for h,n in names.items():
  r=np.array(R["walk crouching "+n]["rows"]).reshape(-1,11,3)[:,idx]*100
  g=w(G[f"kucki-{h}-1.75"]);print(h,"rozkrok max wz %.0f (golen %.0f) gra %.0f (golen %.0f); w goleniach %.2f %.2f"%(span(r),leg(r),span(g),leg(g),span(r)/leg(r),span(g)/leg(g)))
for l,S in(("dzis",D),("nowe",G)):
  q=w(S["kucki-straznik"])
  for i,h in enumerate((0,90,180,270)):
    x=q[i*60+12:i*60+60];print(l,"straznik",h,"rozkrok %.0f golen %.0f = %.2f biodra y %.0f"%(span(x),leg(x),span(x)/leg(x),x[:,0,1].mean()))
  x=q[300:];print("  kleczy biodra",q[290,0,1])
