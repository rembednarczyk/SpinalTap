import sys,json,os,numpy as np
sys.dont_write_bytecode=True
sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/tkanki/tools/blender/characters')
from tkankicheck import Figura
O='/tmp/claude-0/s/999399459739/scratchpad/0132-e3d/'
r=json.load(open(O+'pozy30.json'))
for c in ('tlum-tega','sachiko','ume','oyaji'):
  p=O+f'ciala/{c}-po.vrm';f=Figura(p)
  for n in ('stanie','bieg','zwrot','siad','skok'):
    D=np.array([f.put(q,False)[f.moved]-f.put(q,True)[f.moved] for q in r[p][n]])*1000
    L=np.linalg.norm(D,axis=2); i=L.max(0).argmax(); a=D[:,i,:]; k=np.abs(a).max(0).argmax()
    # skok miedzy klatkami
    print(c,n,'os',k,'najwieksza zmiana/klatke',round(float(np.linalg.norm(np.diff(D,axis=0),axis=2).max()),1),[round(float(x),1) for x in a[:,k]])
