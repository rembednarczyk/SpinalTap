import numpy as np, json, sys
from scipy.ndimage import binary_dilation as dil, label
D=sys.argv[1]+'/'; W=np.array([.2126,.7152,.0722])
for n in ('para3','para12'):
  acc={}
  for k in range(3):
    ref=None
    for v in ('bez','z'):
      j=json.load(open(D+f'{n}-{k}-{v}.json')); h,w=j['h'],j['w']
      a,b=[np.fromfile(D+f'{n}-{k}-{v}.{q}.rgba',np.uint8).reshape(h,w,4)[::-1].astype(int) for q in ('in','out')]
      al=a[...,3]; clean=(al!=255)&(al!=252); fig=(al==223)|(al==236)*0
      vals,c=np.unique(al,return_counts=True)
      ch=(np.abs(a[...,:3]-b[...,:3]).max(2)>0)
      if ref is None:
        lab,m=label(fig); sz=np.bincount(lab.ravel()); cand=[]
        for i in range(1,m+1):
          if sz[i]<500: continue
          ys,xs=np.nonzero(lab==i)
          if ys.max()-ys.min()>1.2*(xs.max()-xs.min()): cand.append((xs.mean(),i))
        cand.sort(); ref=[lab==i for _,i in cand]
      L=(b[...,:3]/255)@W; con=0
      for m_ in ref:
        ring=dil(m_,iterations=10)&~dil(m_,iterations=2)&~fig
        acc.setdefault((con,v),[]).append(abs(L[m_].mean()-L[ring].mean())); con+=1
      print(n,k,v,'fig',fig.sum(),'czyste',clean.sum(),'zmienione: fig',(ch&fig).sum(),'czyste',(ch&clean).sum(),'reszta',(ch&~clean).sum(),{int(x):int(y) for x,y in zip(vals,c) if y>300},[int(m_.sum()) for m_ in ref])
  for q in sorted(acc): print(n,q,np.round(acc[q],3),round(float(np.mean(acc[q])),3))
