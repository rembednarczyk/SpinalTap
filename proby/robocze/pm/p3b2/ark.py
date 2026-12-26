# python3 ark.py <katalog po>: ark.png i kurtyny.png (wzór | dziś | po)
import sys
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad/'; P=S+'pm/p3b2/'; N=S+'pm/wspolne/f2a2439/noc/'; D=P+'dzis/'; W=S+'wizja/shots/pelna-moc-'; R=P+sys.argv[1]+'/'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
im=lambda p:Image.open(p).convert('RGB')
def cut(p,box,w):
    a=im(p)
    if a.size!=(1280,720): a=a.resize((1280,720),Image.LANCZOS)
    a=a.crop(box); return a.resize((w,round(w*a.height/a.width)),Image.LANCZOS)
def sheet(rows,out,w=640):
    rs=[]
    for cells in rows:
        t=[(n,cut(p,b,w) if p else None) for n,p,b in cells]; h=max(x.height for _,x in t if x)
        r=Image.new('RGB',(w*3+20,h+30),(18,18,22)); d=ImageDraw.Draw(r)
        for i,(n,x) in enumerate(t):
            d.text((i*(w+10)+6,3),n,font=F,fill=(235,235,235))
            if x: r.paste(x,(i*(w+10),30))
        rs.append(r)
    o=Image.new('RGB',(w*3+20,sum(r.height+8 for r in rs)),(18,18,22)); y=0
    for r in rs: o.paste(r,(0,y)); y+=r.height+8
    o.save(P+out); print(out,o.size)
full=(0,0,1280,720)
sheet([
 [('wzór: Neon Koi z ulicy',W+'prog.png',(60,0,1180,430)),('dziś',N+'prog-22.png',(0,0,1120,430)),('po',R+'prog-22.png',(0,0,1120,430))],
 [('wzór: dachy z bliska',W+'prog.png',(420,40,840,276)),('dziś: Koi w górę',D+'gora-22.png',(0,0,940,528)),('po',R+'gora-22.png',(0,0,940,528))],
 [('wzór: okna i balkony',W+'prog.png',(720,60,1150,302)),('dziś: strona kliniki z dachu',D+'polnoc-dach-22.png',(150,60,1280,695)),('po',R+'polnoc-dach-22.png',(150,60,1280,695))],
 [('wzór: ogrody na dachach',W+'dachy.png',(560,440,1040,710)),('dziś: Koi i kapsuły z dachu',D+'dach-22.png',(150,60,930,498)),('po',R+'dach-22.png',(150,60,930,498))],
],'ark.png')
sheet([
 [('wzór: deptak na wschód',W+'mega.png',full),('dziś',N+'mega-22.png',full),('po',R+'mega-22.png',full)],
 [('wzór, zbliżenie',W+'mega.png',(520,400,900,614)),('dziś, zbliżenie',N+'mega-22.png',(500,380,880,594)),('po, zbliżenie',R+'mega-22.png',(500,380,880,594))],
 [('',None,None),('dziś: 50 m od zachodu',D+'kurt50-22.png',(300,200,1000,594)),('po',P+'r4/kurt50-22.png',(300,200,1000,594))],
],'kurtyny.png')
