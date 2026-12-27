import sys
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad/'; M=S+'pm/mokro/'; V=S+'wizja/shots/'
F=lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
WZ={'zdobienia':V+'mrok/klinika-szkic-mrok1.png','mega':V+'mrok/deptak-szkic-mrok1.png','prog':V+'pelna-moc-prog.png'}
def ark(out,W,rows,heads):
    C=(W-20)//3; H=round(C*9/16); f=F(max(15,C//34)); T=C//18
    im=Image.new('RGB',(W,T+len(rows)*(H+T+6)),(18,18,20)); d=ImageDraw.Draw(im)
    for i,h in enumerate(heads): d.text((i*(C+10)+6,4),h,font=f,fill=(255,214,120))
    y=T
    for name,ps in rows:
        d.text((6,y+3),name,font=f,fill=(235,235,235)); y+=T
        for i,p in enumerate(ps):
            x=i*(C+10)
            if p.startswith('!'): d.rectangle((x,y,x+C,y+H),fill=(34,34,38)); d.multiline_text((x+20,y+H//2-20),p[1:],font=f,fill=(170,170,175)); continue
            a=Image.open(p).convert('RGB'); a=a.resize((C,round(a.height*C/a.width)),1)
            if a.height>H: a=a.crop((0,a.height-H,C,a.height))
            im.paste(a,(x,y))
        y+=H+6
    im.save(M+out)
z=lambda d,k,h=22: M+(f'zdj2/{d}' if d.startswith('po') else f'zdj/{d}')+f'/{k}-{h}.png'
H=['wzór (wizja)','przed: ?look=full','po: ?look=full,mokro']
rows=[(n,[WZ[k],z('przed',k),z('po',k)]) for n,k in (('zdobienia, 22:00, deszcz, high','zdobienia'),('prog, 22:00, deszcz, high','prog'),('mega, 22:00, deszcz, high','mega'))]
rows+=[('noc, mżawka zamiast „po deszczu” (mokro w części), high',[WZ['mega'],z('przed-mzawka','mega'),z('po-mzawka','mega')]),
('dzień w deszczu, 13:00, high',['!wizja nie ma dnia',z('przed-dzien','prog',13),z('po-dzien','prog',13)]),
('dzień w deszczu, 13:00, high',['!wizja nie ma dnia',z('przed-dzien','zdobienia',13),z('po-dzien','zdobienia',13)]),
('telefon (low), 22:00, deszcz',[WZ['zdobienia'],z('przed-low','klin'),z('po-low','klin')]),
('telefon (low), 22:00, deszcz',[WZ['mega'],z('przed-low','mega'),z('po-low','mega')])]
ark('ark2.png',2400,rows,H)
ark('ark-uzytkownik-2.png',1600,[(n,p) for n,p in [('Próg',rows[1][1]),('Zdobienia',rows[0][1]),('Mega',rows[2][1])]],['Wzór z wizji','Gra przed','Gra po'])
