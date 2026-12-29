import re
from PIL import Image,ImageDraw,ImageFont
s=open('ark.py').read(); exec(s[:s.index('\nf=lambda s')] if '\nf=lambda s' in s else '')
F2='n/'; P='/tmp/claude-0/s/999399459739/scratchpad/pm/patronka/'
f=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',s)
w=Image.open(WZ).convert('RGB'); K=w.width/2044
wz=lambda x,y,X,Y:w.crop([round(v*K) for v in(x,y,X,Y)])
def kad(p,b=None):
    im=Image.open(P+p).convert('RGB')
    if b: x,y,W=b; im=im.crop((x,y,x+W,y+W*9//16))
    return im
Z=(430,195,480); D=(540,255,200); CH=(500,150,480); C=(1600-40)//3; H=C*9//16
T=[('10 m',wz(27,155,677,520),'deszcz/m10-22.png',Z),('twarz',wz(697,155,1347,520),'deszcz/twarz-22.png',None),('ręka',wz(1366,155,2016,520),'deszcz/reka-22.png',None),
('z chodnika',kad('f/przed/chodnik-22.png',CH),'deszcz/chodnik-22.png',CH),('40 m, wycinek 200 px',kad('f/przed/m40-22.png',D),'deszcz/m40-22.png',D),('13:00, 10 m',kad('f/przed/m10-13.png',Z),'dzien/m10-13.png',Z),('13:00, twarz',wz(697,155,1347,520),'dzien/twarz-13.png',None),('telefon (niska), ręka',wz(1366,155,2016,520),'low/reka-22.png',None)]
A=Image.new('RGB',(1600,10+len(T)*(H+28)),(16,14,22)); d=ImageDraw.Draw(A)
for i,(t,a,p,b) in enumerate(T):
    for j,(n,im) in enumerate((('Wzór: ' if i in(0,1,2,6,7) else 'Dziś w grze (main): ',a),('Przyjęty: ',kad('f/'+p,b)),('Po poprawkach: ',kad('n/'+p,b)))):
        x,y=10+j*(C+10),5+i*(H+28); s=max(C/im.width,H/im.height); im=im.resize((round(im.width*s),round(im.height*s)),3); u,v=(im.width-C)//2,(im.height-H)//2; A.paste(im.crop((u,v,u+C,v+H)),(x,y+22)); d.text((x,y+2),n+t,font=f(14),fill=(110,230,240))
A.save(P+'ark-koniec.png'); print(A.size)
