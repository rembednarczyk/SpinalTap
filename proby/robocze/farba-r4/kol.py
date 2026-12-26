import numpy as np
from PIL import Image
S='/tmp/claude-0/s/999399459739/scratchpad/'
for p,bs in [('p1d-final/przed/zdobienia-dzien',{'klinika':(755,240,800,300),'klinika pr':(925,250,945,400),'sasiad':(1195,190,1225,330),'pachinko':(520,440,535,470)}),('p1d-oc4/przed/kowalska-dzien',{'lewa':(20,200,150,500),'prawa':(1120,360,1235,480),'nieb':(700,250,735,300)}),('p1d-oc4/przed/pierzeja-dzien',{'setka':(1080,90,1140,220),'setka2':(735,190,800,260),'dalej':(540,300,555,360)}),('p1d-final/przed/zdobienia',{'klinika':(755,240,800,300),'sasiad':(1195,190,1225,330)}),('p1d-oc4/przed/pierzeja',{'setka':(1080,90,1140,220),'setka2':(735,190,800,260)}),('p1d-oc4/przed/kowalska',{'lewa':(20,200,150,500),'prawa':(1120,360,1235,480)})]:
    a=np.asarray(Image.open(S+p+'.png').convert('RGB')).astype(float)
    for n,(x,y,X,Y) in bs.items():
        c=np.median(a[y:Y,x:X].reshape(-1,3),0); print(p,n,c,'R/G %.2f R/B %.2f'%(c[0]/c[1],c[0]/c[2]))
