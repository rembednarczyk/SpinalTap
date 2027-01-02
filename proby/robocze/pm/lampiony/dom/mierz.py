import sys,numpy as np
from PIL import Image
B='/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/'
L=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(float).max(2)
for f in sys.argv[2:]:
    m=B+f'przed-pochyl/po/{f}.png'; r=[('przyjęty',B+f'r2-pochyl/po/{f}.png'),('nowy',sys.argv[1]+f'/{f}.png')]
    for n,p in r:
        d=L(p)-L(m); c,rr=d[450:,420:860],d[450:,860:]
        print(f,n,'środek >12: %.1f %% p95 %.0f | prawo >12: %.1f %% p95 %.0f'%(100*(c>12).mean(),np.percentile(c,95),100*(rr>12).mean(),np.percentile(rr,95)))
