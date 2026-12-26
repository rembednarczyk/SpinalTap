import sys
from PIL import Image,ImageDraw,ImageFont
K='/tmp/claude-0/s/999399459739/scratchpad/pm/rece2/kadry/'
O='/tmp/claude-0/s/999399459739/scratchpad/pm/rece2/'
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
def rows(rs,out,who,cw=300,ch=450,crop=(40,0,260,450)):
    x0,y0,x1,y1=crop;w,h=x1-x0,y1-y0;L=200
    im=Image.new('RGB',(L+w*len(who),30+h*len(rs)),(20,20,24));d=ImageDraw.Draw(im)
    for i,n in enumerate(who):d.text((L+i*w+8,4),n,font=f,fill='white')
    for r,(lab,p) in enumerate(rs):
        s=Image.open(K+p).convert('RGB')
        for i in range(len(who)):im.paste(s.crop((i*cw+x0,y0,i*cw+x1,y1)),(L+i*w,30+r*h))
        d.multiline_text((8,30+r*h+10),lab,font=f,fill='white')
        if r and rs[r][0].split('\n')[0]!=rs[r-1][0].split('\n')[0]: d.line((0,30+r*h,im.width,30+r*h),fill=(255,200,0),width=3)
    im.save(O+out);print(out,im.size)
S7=['Seki','Mei','Hana','Ume','Tetsu','Kaito','Kurosawa'];S8=['Seki','Mei','Hina','Hana','Ume','Tetsu','Kaito','Kurosawa']
NAZ={'torba':'TORBA\nchód','torba2':'TORBA\nstanie','skrzynka':'SKRZYNKA\nchód','ogluszenie':'OGŁUSZENIE','skok':'SKOK\nwybicie','sprint':'SPRINT','ranny':'RANNY\nchód','siad':'SIAD','palenie':'PALENIE'}
V=[('przed','przed G-2011'),('dzis','dziś (main)'),('po','po')]
if sys.argv[1]=='a':
    N={'stanie':'STANIE','chod':'CHÓD','bieg':'BIEG'}
    for side,t in(('przod','z przodu'),('tyl','z tyłu')):
        rows([(f'{N[p]}\n{t}\n{l}',f'{v}/{p}-{side}.png') for p in N for v,l in V],f'rece-{side}.png',S7)
    a,b=[Image.open(O+f'rece-{s}.png') for s in('przod','tyl')]
    im=Image.new('RGB',(a.width+b.width+20,a.height),'black');im.paste(a,(0,0));im.paste(b,(a.width+20,0));im.save(O+"rece-przy-ciele.png");print(im.size)
else:
    for g,ps in(('torba-skrzynka',['torba','torba2','skrzynka']),('ogluszenie-skok-sprint',['ogluszenie','skok','sprint']),('ranny-siad-palenie',['ranny','siad','palenie'])):
        rows([(f'{NAZ[p]}\n{l}',f'{v}/{p}.png') for p in ps for v,l in V[1:]],g+'.png',S8)
