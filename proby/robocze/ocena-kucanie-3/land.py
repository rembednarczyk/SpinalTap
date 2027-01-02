exec(open("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ocena-kucanie-3/sl.py").read().split("def rep")[0])
for h in names:
 for sp in (1.1,1.75):
  g=np.array(G[f"kucki-{h}-{sp}"]["rows"]);t=np.arange(len(g))/60;q=g[:,2:26].reshape(-1,8,3).copy();a=math.radians(h);q[:,:,0]+=(math.sin(a)*sp*t)[:,None];q[:,:,2]+=(math.cos(a)*sp*t)[:,None];b=g[:,26:28]
  res=[]
  for s in (0,1):
    v=np.minimum(*[np.linalg.norm(np.diff(q[:,j+s],axis=0)[:,[0,2]],axis=1)*100 for j in (3,5)]);c=b[1:,s]<.5
    i=0
    while i<len(c):
      if c[i]:
        j=i
        while j+1<len(c) and c[j+1]:j+=1
        if i>0 and j<len(c)-1 and j-i>6:
          seg=v[i:j+1];m=len(seg)//2;res.append(("LP"[s],float(round(seg[:m].sum(),1)),float(round(seg[m:].sum(),1)),float(round(seg[0],1)),j-i+1))
        i=j
      i+=1
  print(h,sp,"(noga, slizg po postawieniu cm, przed oderwaniem cm, v w chwili dotkniecia, klatek):",res)
