# biel.sh <katalog klatek 800x450 z l80b>: udział bieli (każdy kanał >= 235) na rybie, maska z geometrii
SEK=$(python3 -c "print(','.join(f'{1331+(i+1)/10:.1f}' for i in range(40,150,2)))")
node --experimental-transform-types --no-warnings --import ../robocze2/hook.mjs sym.mjs l80b $SEK 800 >/dev/null
python3 - "$1" <<'P'
import json,numpy as np,sys
from PIL import Image
j=json.load(open('sym.json'));a=np.fromfile('sym.f32','f4').reshape(j['n'],j['H'],j['W'],3);r=[]
for k,i in enumerate(range(40,150,2)):
    try: f=np.asarray(Image.open(f'../{sys.argv[1]}/{i:03d}.png').convert('RGB'))
    except FileNotFoundError: continue
    m=np.abs(a[k]-a[k][-1:]).sum(-1)>.05
    r.append((i,round(100*(f[m].min(-1)>=235).mean(),1)))
print(r); z=[x for i,x in r if 78<=i<=106]; print('zwrot',min(z),max(z),'reszta',max(x for i,x in r if not 78<=i<=106))
P
