# roznica obrazu nowe (m1) - a445828ea (m1-stara/k8/k10)
import glob,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
T='/tmp/claude-0/s/999399459739/scratchpad/tulow2/'
for S in('m1-stara','k10','k8'):
  for d in sorted(glob.glob(T+S+'/po/*/*')):
    n=d.replace(S,'m1')
    if not os.path.isdir(n): continue
    F=sorted(os.path.basename(x) for x in glob.glob(d+'/*.jpg') if os.path.exists(n+'/'+os.path.basename(x)));
    if not F: continue
    r=[]
    for f in F:
        a,b=[np.asarray(Image.open(x+'/'+f).convert('RGB')).astype(int) for x in(d,n)]
        m=np.abs(a-b).max(2)>40;m=nd.binary_opening(m,np.ones((2,2)));r.append(int(m.sum()))
    sil=0
    if S=='m1-stara':
        for f in F:
            f=f[:-4]+'.a.png'
            if not os.path.exists(d+'/'+f): continue
            a,b=[np.asarray(Image.open(x+'/'+f).convert('RGB')).astype(int).min(2)>32 for x in(d,n)]
            sil=max(sil,int(nd.binary_opening(a!=b,np.ones((2,2))).sum()))
    print(S,'/'.join(d.split('/')[-2:]),len(F),'sr',round(np.mean(r),1),'max',max(r),F[int(np.argmax(r))],'obrys',sil,flush=True)
