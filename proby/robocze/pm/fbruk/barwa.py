import sys
from PIL import Image
import numpy as np
for f,b in (('prog',(80,610,1200,715)),('prog',(950,640,1250,715)),('zdobienia',(280,640,1000,715)),('mega',(300,600,900,720)),('klinika',(160,540,1120,600)),('koi',(150,575,700,605))):
    for k in sys.argv[1:]:
        try:a=np.asarray(Image.open(f'{k}/{f}.png').convert('RGB').crop(b)).reshape(-1,3).astype(float)
        except OSError: continue
        L=a@[.2126,.7152,.0722]/255; q=(L>np.quantile(L,.2))&(L<np.quantile(L,.55)); print(f,b[0],k,'ciemny kamien rgb',a[q].mean(0).round().astype(int),'L %.2f'%L[q].mean(), 'nas %.2f'%(1-a[q].mean(0).min()/a[q].mean(0).max()))
