import subprocess,sys
from PIL import Image
W='/root/wzor-seki/e14a2/'
A=[('u1',['3,-.20,.20,.66,.98,750','2,-.16,.14,.66,.98,750','1,-.22,.18,.66,.98,750']),('u2',['2,-.12,.12,.96,1.32,900','1,-.27,-.03,.96,1.32,900','3,-.34,-.08,.96,1.32,900','1,-.14,.14,-.01,.09,900']),('u3',['2,-.10,.10,.70,.90,1100','2,-.11,.13,.03,.55,700','1,-.16,.16,.03,.55,700','2,-.05,.14,-.01,.09,1400'])]
I=[]
for n,q in A: subprocess.run(['python3','okno.py',n+'.png',sys.argv[1],*q],stdout=-3);I.append(Image.open(W+n+'.png'))
g=Image.new('RGB',(max(i.width for i in I),sum(i.height for i in I)));y=0
for i in I: g.paste(i,(0,y));y+=i.height
g.save(W+'u.png');print(g.size)
