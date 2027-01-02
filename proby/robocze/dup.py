import glob,sys
import numpy as np
from PIL import Image
P='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/zdj3/skrypty/'
O=sys.argv[1]
def f(v,i): return glob.glob(P+f'film*/f-{v}-{i:03d}.png')[0]
def L(v,i): return np.asarray(Image.open(f(v,i)).convert('RGB'),float)
tiles=[]
for v,ks in(('1,zwykle',[9,41,51]),('0.7,skala',[30,41,51])):
  for k in ks:
    d=np.abs(L(v,k)-L(v,k+1)).mean(2)
    print(v,k,'sr %.2f mediana %.2f p99 %.1f'%(d.mean(),np.median(d),np.percentile(d,99)),'>20: %.2f%%'%((d>20).mean()*100), 'plaskie p50 dol', np.median(d[400:]))
    tiles.append(Image.fromarray(np.clip(d*6,0,255).astype('uint8')))
o=Image.new('L',(1800,540))
for i,t in enumerate(tiles): o.paste(t.resize((600,270)),((i%3)*600,i//3*270))
o.save(O+'/dup.png')
o=Image.new('RGB',(2000,920))
for r,v in enumerate(('1,zwykle','0.7,skala')):
  for c,i in enumerate((23,24,25,26,27)): o.paste(Image.open(f(v,i)).convert('RGB').resize((400,180)),(c*400,r*180))
for r,v in enumerate(('1,zwykle','0.7,skala')):
  for c,i in enumerate((59,60,61,62,63)): o.paste(Image.open(f(v,i)).convert('RGB').crop((670,170,870,310)).resize((400,280),0),(c*400,360+r*280))
o.save(O+'/seam.png')
# ziarno: wysokie czestotliwosci na plaskim polu, kadry telefonu
