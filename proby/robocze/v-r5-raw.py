import numpy as np,json,glob,sys
D=sys.argv[1]+'/'
for n in ('para3','para12'):
  for k in range(3):
    f=D+f'{n}-{k}-z'; j=json.load(open(f+'.json')); a=np.fromfile(f+'.in.rgba',np.uint8).reshape(-1,4); b=np.fromfile(f+'.out.rgba',np.uint8).reshape(-1,4)
    ch=(a[:,:3]!=b[:,:3]).any(1); al=a[:,3]; print(n,k,'postac',(al==223).sum(),'zm',(ch&(al==223)).sum(),'czyste',((al!=255)&(al!=252)).sum(),'zm',(ch&(al!=255)&(al!=252)).sum(),'reszta zm',ch.sum())
