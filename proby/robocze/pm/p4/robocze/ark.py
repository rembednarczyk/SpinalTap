from PIL import Image,ImageDraw,ImageFont
import glob
B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';R='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
W=2400;M=30;TLO=(16,13,24);BI=(240,238,245);SZ=(196,190,210);ZO=(255,196,84);CY=(110,230,240)
f=lambda n,b=0:ImageFont.truetype(B if b else R,n)
def wr(t,fo,w):
  o=[]
  for a in t.split('\n'):
    l=''
    for s in a.split(' '):
      if fo.getlength((l+' '+s).strip())>w and l:o.append(l);l=s
      else:l=(l+' '+s).strip()
    o.append(l)
  return o
class A:
  def __init__(s):s.im=Image.new('RGB',(W,9000),TLO);s.d=ImageDraw.Draw(s.im);s.y=M
  def tekst(s,t,n=34,b=0,c=BI,x=M,w=W-2*M,y=None):
    fo=f(n,b);yy=s.y if y is None else y
    for l in wr(t,fo,w):s.d.text((x,yy),l,font=fo,fill=c);yy+=int(n*1.3)
    if y is None:s.y=yy
    return yy
  def rzad(s,ks,szer=None,h=None):
    # ks: (plik, wycinek|None, podpis)
    n=len(ks);w=(W-2*M-(n-1)*20)//n;top=s.y;dol=top
    for i,(p,c,pod) in enumerate(ks):
      im=Image.open(f'k/{p}.png').convert('RGB')
      if c:im=im.crop(c)
      hh=round(w*im.height/im.width);im=im.resize((w,hh),Image.LANCZOS);x=M+i*(w+20);s.im.paste(im,(x,top));s.d.rectangle((x,top,x+w-1,top+hh-1),outline=(90,80,120),width=3)
      dol=max(dol,s.tekst(pod,34,1,CY,x,w,top+hh+10))
    s.y=dol+18
  def kol(s,ts,n=34):
    k=len(ts);w=(W-2*M-(k-1)*20)//k;top=s.y;dol=top
    for i,(h,t,c) in enumerate(ts):
      x=M+i*(w+20);y=s.tekst(h,44,1,c,x,w,top);dol=max(dol,s.tekst(t,n,0,BI,x,w,y+6))
    s.y=dol+24
  def zapis(s,p):s.im.crop((0,0,W,s.y+10)).save(p,optimize=True);print(p,W,s.y+10)
