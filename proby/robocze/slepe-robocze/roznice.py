# poza stawem kadry powinny byc te same
import numpy as np
from PIL import Image
for o in('05m','3m','10m'):
    a,b=[np.asarray(Image.open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/slepe-robocze/out/%s-%s.png'%(k,o)).convert('RGB')).astype(int) for k in 'ab']
    for i in range(4):
        m=(abs(a-b).max(2)>24)[:,i*640:i*640+640]; y,x=np.where(m); print(o,i,'px',m.sum(),'ramka x',x.min(),x.max(),'y',y.min(),y.max())
