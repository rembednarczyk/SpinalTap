"""Kolumny jasności wzoru z tyłu: gdzie jest cień fałdu i jego linia."""
import sys;sys.argv=['x'];sys.path.insert(0,'.')
import zloz,numpy as np;from PIL import Image
K=.001;x0,x1,y0,y1=-.18,.18,.68,.86
R=np.asarray(zloz.REF.resize((360,180),Image.BICUBIC,box=(zloz.CX[3]+x0/.0035,512-y1/.0035,zloz.CX[3]+x1/.0035,512-y0/.0035))).astype(float)
for s in(-1,1):
    print('strona',s)
    for x in(.02,.03,.04,.05,.06,.07,.08,.09,.10,.11,.12,.13,.14,.15):
        c=R[:,round((s*x-x0)*1000)-1:round((s*x-x0)*1000)+2].mean(1)
        print('%.2f'%x,' '.join('%3d'%c[round((y1-y)*1000),0:3].mean() for y in np.arange(.83,.70,-.005)))
print('y',' '.join('%3d'%round(y*1000) for y in np.arange(.83,.70,-.005)))
