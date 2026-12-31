import sys
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
def ark(out,rows,W=1600,L=0,h0=24):
    """rows: [(podpis,[(tytul,plik,crop|None),...])]"""
    ims=[]
    for t,cs in rows:
        w=(W-L)//len(cs); r=[]
        for tt,p,c in cs:
            try: m=Image.open(p).convert('RGB')
            except Exception: m=Image.new('RGB',(1280,720),(80,0,0))
            if c: m=m.crop(c)
            r.append((tt,m.resize((w,round(m.height*w/m.width)),Image.LANCZOS)))
        ims.append((t,r))
    H=sum(h0+max(m.height for _,m in r) for _,r in ims); A=Image.new('RGB',(W,H),(22,22,26)); d=ImageDraw.Draw(A); y=0
    for t,r in ims:
        x=0
        for tt,m in r: d.text((x+6,y+2),(t+'  ' if x==0 and t else '')+tt,font=F,fill='white'); A.paste(m,(x,y+h0)); x+=m.width
        y+=h0+max(m.height for _,m in r)
    A.save(out,quality=92); print(out,A.size)
if __name__=='__main__':
    out,n,*fs=sys.argv[1:]; n=int(n); ark(out,[('',[('/'.join(f.split('/')[-2:]),f,None) for f in fs[i:i+n]]) for i in range(0,len(fs),n)])
