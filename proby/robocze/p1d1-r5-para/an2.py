import numpy as np, json, sys
from scipy.ndimage import binary_dilation as dil, binary_closing as clo, label
D=sys.argv[1]+'/'; W=np.array([.2126,.7152,.0722],np.float32)
def img(n,k,v,q):
  j=json.load(open(D+f'{n}-{k}-{v}.json')); return np.fromfile(D+f'{n}-{k}-{v}.{q}.rgba',np.uint8).reshape(j['h'],j['w'],4)[::-1]
for n in ('para3','para12'):
  fig=img(n,0,'bez','in')[...,3]==223
  # osobne postacie: przerwy między kolumnami
  col=clo(fig.sum(0)>0,iterations=6); lab,m=label(col); ms=[]
  for i in range(1,m+1):
    q=fig&(lab==i)[None,:]
    if q.sum()>1000: ms.append(q)
  for i,q in enumerate(ms):
    ring=dil(q,iterations=10)&~dil(q,iterations=2)&~dil(fig,iterations=2); o=[]
    for v in ('bez','z'):
      o.append([abs(float((img(n,k,v,'out')[...,:3][q]/255@W).mean()-(img(n,k,v,'out')[...,:3][ring]/255@W).mean())) for k in range(3)])
    print(n,'postac',i,int(q.sum()),'bez',np.round(o[0],3),'z',np.round(o[1],3),'srednio %.3f -> %.3f'%(np.mean(o[0]),np.mean(o[1])))
