# ark1.png: wzór (dziś, 1), przed (0,7 zwykle), po (0,85, 0,7 i 0,6 skala); wycinki 3x
import sys,glob,os
from PIL import Image,ImageDraw,ImageFont
P='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/'
F={os.path.basename(f):f for f in glob.glob(P+'zdj1/**/*.png',recursive=True)}
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
K=[('1,zwykle','1 (wzór: dziś)'),('0.7,zwykle','0,7 zwykle (przed)'),('0.85,skala','0,85 skala'),('0.7,skala','0,7 skala'),('0.6,skala','0,6 skala')]
def sheet(kind,rows,out,W=318):
    # wiersz: (podpis, kadr, wycinek x,y,w,h w pikselach ekranu albo None = cały kadr)
    hs=[round(W*(c[3]/c[2] if c else (1080/2400 if kind[0]=='t' else 9/16)))+4 for _,_,c in rows]
    o=Image.new('RGB',(W*5+8,26+sum(h+24 for h in hs)),'#101014'); d=ImageDraw.Draw(o); y=26
    for i,(_,t) in enumerate(K): d.text((i*(W+2)+4,3),t,font=f,fill='white')
    for (t,n,c),h in zip(rows,hs):
        d.text((4,y+1),t,font=f,fill='#9fd'); y+=24
        for i,(v,_) in enumerate(K):
            p=F.get(f'{kind}-{n}-{v}.png')
            if not p: d.text((i*(W+2)+4,y+20),'brak',font=f,fill='red'); continue
            a=Image.open(p).convert('RGB')
            if c: a=a.crop((c[0],c[1],c[0]+c[2],c[1]+c[3]))
            o.paste(a.resize((W,h-4),Image.NEAREST if c else Image.LANCZOS),(i*(W+2),y))
        y+=h
    o.save(out); print(out,o.size)
F.update({os.path.basename(x):x for x in glob.glob(P+'zdj3/**/*.png',recursive=True)})
F.update({os.path.basename(x):x for x in glob.glob(P+'twarz/*.png')})
T='telefon-high'
W1=[('wycinek 3x: szyld z bliska','deptak',(1800,130,106,70)),('wycinek 3x: szyldy i kable daleko','deptak',(1390,440,106,70)),('wycinek 3x: kable','deptak',(520,270,106,70)),('wycinek 3x: postać i kreska','deptak',(500,680,106,70)),
 ('wycinek 3x: Rynek w deszczu','rynek',(1050,455,106,70)),('wycinek 3x: Rynek w południe','poludnie',(880,520,106,70)),('wycinek 3x: cienki płot','jazda',(300,440,106,70)),('wycinek 3x: twarz z 3 m','twarz',(1115,440,106,106))]
W0=[('deptak nocą','deptak',None),('Rynek nocą w deszczu','rynek',None),('Rynek w południe','poludnie',None),('jazda nocą','jazda',None),('twarz Seki z 3 m','twarz',None)]
if __name__=='__main__':
    if len(sys.argv)>1: sheet(T,W1,P+'lok/w1.png')
    else:
        sheet(T,W0+W1,P+'ark1.png')
        sheet('telefon-low',[(a+' (low)',b,c) for a,b,c in W0[:3]]+[(a+' (low)',b,c) for a,b,c in (W1[0],W1[1],W1[3],W1[5])],P+'ark2-low.png')
        sheet('komputer-high',[('komputer 1600x900, deptak','deptak',None),('wycinek 3x: szyld','deptak',(1190,90,106,70)),('wycinek 3x: kable','deptak',(300,230,106,70))],P+'ark3-komputer.png')
