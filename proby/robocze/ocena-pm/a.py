import glob,os
from PIL import Image,ImageDraw
P='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/'
F={}
for z in ('zdj1','zdj3','zdj4','zdj5'):
    F.update({os.path.basename(x):x for x in glob.glob(P+z+'/**/*.png',recursive=True)})
V=['1,zwykle','0.85,skala','0.7,skala','0.6,skala']
def sh(rows,out,W=398):
    hs=[round(W*c[3]/c[2]) for _,c in rows]
    o=Image.new('RGB',(W*4+6,sum(hs)+4*len(hs)));y=0
    for (k,c),h in zip(rows,hs):
        for i,v in enumerate(V):
            a=Image.open(F[f'{k}-{v}.png']).convert('RGB').crop((c[0],c[1],c[0]+c[2],c[1]+c[3]))
            o.paste(a.resize((W,h),Image.BICUBIC),(i*(W+2),y))
        y+=h+4
    o.save(out)
H='telefon-high-'
sh([(H+'deptak',(1700,330,400,260)),(H+'deptak',(900,360,400,240)),(H+'jazda',(0,200,400,300)),(H+'jazda',(880,620,620,420)),(H+'poludnie',(700,330,400,300)),(H+'twarz',(1500,120,420,300)),(H+'twarz',(980,380,400,400))],'s1.png')
M='moj-high-'
sh([(M+'deptak',(1230,170,330,200)),(M+'twarz',(1080,70,330,200)),(M+'twarz',(820,230,200,180)),(M+'rynek',(560,200,300,200))],'s2.png')
