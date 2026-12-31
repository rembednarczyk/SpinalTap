from PIL import Image
import numpy as np,sys
def L(p): return np.asarray(Image.open(p).convert('RGB')).astype(float)@[.2126,.7152,.0722]/255
Z='/tmp/claude-0/s/999399459739/scratchpad/pm/fokna/zdj1/po/'; W='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/oc/w/'
R={'klinika':{'szyby':[(430,435,490,570),(830,435,900,570),(945,435,1015,570)],'okno':[(480,240,535,325)]},
 'siec':{'klin':[(55,390,120,520),(145,390,210,520)],'siecroz':[(382,350,435,520),(490,350,545,520)],'okno':[(175,170,265,250)]},
 'portal':{'okno':[(265,60,430,200)],'wegar':[(265,60,280,190)]},'prog':{},'mega':{'okno':[(1190,60,1250,200)]}}
for n,r in R.items():
  for t,p in (('stare',(W+n+'-22.png' if n=='siec' else Z+n+'.png')),('nowe','/tmp/claude-0/s/999399459739/scratchpad/pm/fokna/zdj3/po/'+n+'.png')):
    l=L(p); o=[f'cien {100*(l<.12).mean():.1f}']
    for k,bs in r.items():
      v=np.concatenate([l[b:d,a:c].ravel() for a,b,c,d in bs]); o.append(k+' '+' '.join(f'{np.percentile(v,q):.2f}' for q in (5,10,50,75,90,95)))
    print(n,t,'; '.join(o))
