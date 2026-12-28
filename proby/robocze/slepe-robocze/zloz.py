import os,secrets
from PIL import Image,ImageDraw,ImageFont
P='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/slepe-robocze/';D='/tmp/claude-0/s/999399459739/scratchpad/lokiec-3dbuilds/'
os.makedirs(D+'slepe',exist_ok=True)
src=['a','b']
if secrets.randbelow(2): src.reverse()
kl=dict(zip('XY',src)); op={'a':'3D Builds (lokiec-3dbuilds/lokiec.vrm)','b':'Blender (partia1/podglad/lokiec-krazkowy-seryjny-m.vrm)'}
open(D+'klucz.txt','w').write(''.join('%s = %s\n'%(k,op[v]) for k,v in kl.items()))
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22); fb=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',40)
C=480; G=8; L=30; SR=40; H0=60
szer=2*(2*C+G)+SR; bl=2*(C+L+G)
ark=Image.new('RGB',(szer,H0+3*(bl+L+10)),(245,245,245)); d=ImageDraw.Draw(ark)
naz=[('z-boku','prosta'),('z-boku','zgieta-105'),('od-tylu','prosta'),('od-tylu','zgieta-105')]
op2=['z boku, ręka prosta','z boku, zgięta 105°','od tyłu, ręka prosta','od tyłu, zgięta 105°']
for k,v in enumerate('XY'):
    x0=k*(2*C+G+SR); d.text((x0+C-14,8),v,fill=0,font=fb)
    for r,(o,on) in enumerate((('10m','10 m'),('3m','3 m'),('05m','0,5 m'))):
        im=Image.open(P+'out/%s-%s.png'%(kl[v],o)).convert('RGB'); assert im.size==(2560,640)
        y0=H0+r*(bl+L+10); d.text((x0,y0),on,fill=0,font=f)
        for i,(w,z) in enumerate(naz):
            c=Image.fromarray(__import__('numpy').array(im.crop((i*640,0,i*640+640,640)))); c.save(D+'slepe/%s-%s-%s-%s.png'%(v,o,w,z))
            x,y=x0+(i%2)*(C+G),y0+L+(i//2)*(C+L+G)
            ark.paste(c.resize((C,C),Image.LANCZOS),(x,y)); d.text((x+4,y+C+2),op2[i],fill=0,font=f)
ark.save(D+'arkusz.png'); print(ark.size)
