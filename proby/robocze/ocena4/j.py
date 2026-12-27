import numpy as np
from PIL import Image
R='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
for s in ('00-0','01-0','10-0','10-1','11-0','11-1','06-0','06-1','07-0','12-0','13-0','14-0','14-1','15-0','15-1','08-0','09-1'):
    o=[s]
    for b in('klatki3','klatki4'):
        n=75 if s[:2] in('00','01') else 90 if int(s[:2])>=12 else 120
        A=np.stack([np.asarray(Image.open(f'{R}{b}/{s}/{k:04d}.jpg').convert('L')).astype(np.int16) for k in range(n)])
        d=np.abs(np.diff(A,axis=0)); c=(d>40).sum((1,2)); 
        # pop: pixel change that reverts next frame
        p=((np.abs(A[1:-1]-A[:-2])>40)&(np.abs(A[1:-1]-A[2:])>40)&(np.abs(A[2:]-A[:-2])<12)).sum((1,2))
        o+= [b,'max zm',int(c.max()),'kl',int(c.argmax()),'migniecia sr %.0f max %d kl %d'%(p.mean(),p.max(),p.argmax()+1)]
    print(*o)
