exec(open("m.py").read().split("for h,n in names")[0])
def show(k,t0,t1,st=2,S=G):
  g=np.array(S[k]["rows"]);q=w(S[k])
  i0,i1=int(t0*60),int(t1*60);print("##",k,t0,t1)
  print("yaw  "," ".join("%4.0f"%x for x in np.degrees(g[i0:i1:st,1])))
  for n,i in(("stopaL",3),("stopaP",4),("kolP",2)):
    v=np.linalg.norm(np.diff(q[:,i],axis=0)[:,[0,2]],axis=1)
    print("v",n," ".join("%4.1f"%x for x in v[i0:i1:st]))
  print("butL "," ".join("%4.1f"%x for x in g[i0+1:i1+1:st,26]));print("butP "," ".join("%4.1f"%x for x in g[i0+1:i1+1:st,27]));print("kolPy"," ".join("%4.1f"%x for x in q[i0+1:i1+1:st,2,1]))
  f=q[:,5]-q[:,3];fa=np.degrees(np.unwrap(np.arctan2(f[:,0],f[:,2])));print("butLkat"," ".join("%3.0f"%x for x in fa[i0:i1:st]))
show("kucki-obrot",.3,1.4);show("kucki-obrot-90",.1,1.4);show("kucki-obrot-180",.2,1.6);show("kucki-obrot-wolny",.2,3.9,5)
