import json,numpy as np
P="/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/";G=json.load(open(P+"m60.json"));R=json.load(open("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ob5a/ref.json"))
def s(k,a,b,cols,lab):
  g=np.array(G[k]["rows"]);q=g[:,2:26].reshape(-1,8,3)*100
  print(k,lab); 
  for c,ax in cols: print("  ",c,"xyz"[ax]," ".join("%.1f"%z for z in q[int(a*60):int(b*60),c,ax]))
s("kucki-90-1.75",1.75,2.1,[(0,0),(0,1),(0,2),(7,1)],"biodra/glowa")
s("kucki-90-1.75",.75,1.0,[(0,1),(7,1)],"biodra/glowa")
s("kucki-osiem",10.35,10.65,[(1,0),(1,1),(1,2),(3,0),(3,1),(3,2),(5,1),(0,1)],"kolano L")
for h,n in {0:"forward",45:"forward right",90:"right",135:"backward right",180:"backward",225:"backward left",270:"left",315:"forward left"}.items():
  g=np.array(G[f"kucki-{h}-1.75"]["rows"])[:,3]*100;r=np.array(R["walk crouching "+n]["rows"])[:,1]*100
  print(h,"biodra pion: max zmiana/kl gra %.2f wzor %.2f"%(abs(np.diff(g)).max(),abs(np.diff(r)).max()),"max skok gra %.2f wzor %.2f"%(abs(np.diff(g,2)).max(),abs(np.diff(r,2)).max()),"ile skokow>.7:",(abs(np.diff(g,2))>.7).sum())
