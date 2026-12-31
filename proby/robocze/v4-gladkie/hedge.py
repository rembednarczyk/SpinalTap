import numpy as np,sys
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/v4-gladkie')
from an import load
from ren import render
from PIL import Image
rows=[]
for L,H in ((2,.9),(3,1.2),(5,1.6)):
  row=[]
  for k in ('old','new'):
    P,I,C,N=load(f'hedge-{k}-{L}')
    # end view (look along -z from +z)
    row.append(render(P,I,C,N,0,0.007,(-.8,.8,-.1,1.8)))
    # oblique view of the free end
    row.append(render(P-[0,0,L/2],I,C,N,-0.7,0.007,(-1.2,.9,-.1,1.8),pitch=0.35))
    # joint: two stretches
    P2=np.vstack([P-[0,0,L/2],P+[0,0,L/2]]); I2=np.vstack([I,I+len(P)]); C2=np.vstack([C,C]);N2=np.vstack([N,N])
    row.append(render(P2,I2,C2,N2,-1.57,0.007,(-1.2,1.2,-.1,1.8),pitch=0.35))
    # how far the end leaves (last tri per end: after core) go past the side leaves
    e=I[10:10+160]; q=P[np.unique(e)]; side=P[np.unique(I[170:])]
    nz=np.abs(q[:,2])>L/2+0
    qq=q; print(L,k,'tri',len(I),'konce |x| max %.3f y max %.3f z %.3f | boki |x| max %.3f y max %.3f z max %.3f'%(np.abs(qq[:,0]).max(),qq[:,1].max(),np.abs(qq[:,2]).max()-L/2,np.abs(side[:,0]).max(),side[:,1].max(),np.abs(side[:,2]).max()-L/2), 'wierzch. koncow poza x>0.45: %d, y>H+0.05: %d'%((np.abs(qq[:,0])>.45).sum(),(qq[:,1]>H+.05).sum()))
  rows.append(np.hstack(row))
im=Image.fromarray(np.vstack(rows)); im.thumbnail((1600,1600)); im.save('/tmp/claude-0/s/999399459739/scratchpad/v4-gladkie/hedge.png'); print(im.size)
