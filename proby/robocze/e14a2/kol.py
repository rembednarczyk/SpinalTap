from PIL import Image;import numpy as np
o=np.asarray(Image.open('/root/wzor-seki/e14a2/orto-pod-po/orto.png').convert('RGB')).reshape(-1,3)
u,c=np.unique((o//4*4),axis=0,return_counts=True);i=np.argsort(-c)[:60]
for k in i:
    if u[k][0]>u[k][2]+15 and c[k]>3500: print(u[k],c[k])
