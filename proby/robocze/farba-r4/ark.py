from PIL import Image,ImageDraw,ImageFont
import os
S='/tmp/claude-0/s/999399459739/scratchpad/'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
rows=[('kowalska','Kowalska noc',None),('kowalska-dzien','Kowalska dzień',None),('pierzeja','Dom nad Setką noc',None),('pierzeja-dzien','Dom nad Setką dzień',None),('zdobienia','Klinika noc','zdobienia'),('zdobienia-dzien','Klinika dzień',None),('prog','Neon Koi','prog'),('dachy','Dachy','dachy'),('mega','Deptak noc','mega'),('mega-dzien','Deptak dzień',None),('opaska','Opaska z bliska',None)]
w,h=800,450; H=30
o=Image.new('RGB',(4*w,(h+H)*len(rows)),(30,30,30)); d=ImageDraw.Draw(o)
for r,(k,t,v) in enumerate(rows):
    y=r*(h+H)
    for c,(n,p) in enumerate([('wizja',S+f'wizja/shots/pelna-moc-{v}.png' if v else ''),('przed zmianą (origin/main)',S+f'farba-r4/zdj/przed/{k}.png'),('farba a781dc55c',S+f'farba-r4/p0/{k}.png'),('teraz',S+f'farba-r4/zdj/po/{k}.png')]):
        ok=p and os.path.exists(p)
        d.text((c*w+6,y+3),f'{t}: {n}' if ok else f'{t}: {n}, brak kadru',font=F,fill=(255,255,255))
        if ok: o.paste(Image.open(p).convert('RGB').resize((w,h),Image.LANCZOS),(c*w,y+H))
o.save(S+'farba-r4/ark.png'); print(o.size)
def crop(k,b,z,out,g=1):
    ims=[Image.open(S+p+'/'+k+'.png').convert('RGB').crop(b).resize((int((b[2]-b[0])*z),int((b[3]-b[1])*z)),3).point(lambda v:min(255,int(v*g))) for p in ['farba-r4/zdj/przed','farba-r4/p0','farba-r4/zdj/po'] if os.path.exists(S+p+'/'+k+'.png')]
    a,b2=ims[0].size; q=Image.new('RGB',(a*len(ims),b2))
    for i,m in enumerate(ims): q.paste(m,(a*i,0))
    q.save(S+'farba-r4/'+out)
crop('pierzeja',(1040,40,1240,260),3,'d1.png',1.5)
crop('kowalska',(960,150,1280,560),2,'d2.png',1.5)
