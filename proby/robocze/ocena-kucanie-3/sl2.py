exec(open("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-kucanie-3/sl.py").read().split("def rep")[0])
def sole(an,to):
  # plaszczyzna stopy: pochylenie z kostka->palce; stopa plaska = mediana z klatek gdzie palce i kostka nisko i stoi
  v=to-an;L=np.linalg.norm(v,axis=1).mean();h=an[:,1].min();ht=to[:,1].min()
  hor=np.linalg.norm(v[:,[0,2]],axis=1);p=np.arctan2(v[:,1],hor)
  flat=np.arctan2(-(h-ht),math.sqrt(max(L*L-(h-ht)**2,1e-6)))
  t=p-flat # >0 palce w gore
  d=v[:,[0,2]]/hor[:,None]
  def pt(x,y): # x wzdluz stopy od kostki, y w dol
    yy=an[:,1]+x*np.sin(t)+y*np.cos(t);hh=x*np.cos(t)-y*np.sin(t);return np.column_stack([an[:,0]+d[:,0]*hh,yy,an[:,2]+d[:,1]*hh])
  f=math.sqrt(max(L*L-(h-ht)**2,1e-6))
  return pt(-.05,-h),pt(f+.05,-h)
for h,n in names.items():
  ref=np.array(R["walk crouching "+n]["rows"]).reshape(-1,11,3)[:-1,idx];tr=(np.array(R["walk crouching "+n]["rows"]).reshape(-1,11,3)[-1,0]-ref[0,0])*[1,0,1]
  ref=np.concatenate([ref,ref+tr,ref+2*tr])
  g=np.array(G[f"kucki-{h}-1.75"]["rows"]);t=np.arange(len(g))/60;q=g[:,2:26].reshape(-1,8,3).copy();a=math.radians(h);q[:,:,0]+=(math.sin(a)*1.75*t)[:,None];q[:,:,2]+=(math.cos(a)*1.75*t)[:,None]
  for nm,x in(("WZOR",ref),("GRA",q)):
    o=[]
    for s in (0,1):
      he,tp=sole(x[:,3+s],x[:,5+s]);tot=0
      lo=np.minimum(he[:,1],tp[:,1]);lo-=np.percentile(lo,5)
      vh=np.linalg.norm(np.diff(he,axis=0)[:,[0,2]],axis=1)*100;vt=np.linalg.norm(np.diff(tp,axis=0)[:,[0,2]],axis=1)*100
      c=lo[1:]<.01;sl=np.minimum(vh,vt)
      # na cykl
      per=60 if nm=="WZOR" else 63
      o.append("%.0f"%(sl[c].sum()*per/len(c)))
    print(h,nm,"slizg podeszwy <1 cm nad ziemia, cm/cykl L/P:",o)
