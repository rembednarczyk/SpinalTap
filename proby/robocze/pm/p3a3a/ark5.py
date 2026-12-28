from PIL import Image, ImageDraw, ImageFont
import os
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a'; V='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else ImageFont.load_default(22)
A,B,C,S=P+'/zdj4/po/',P+'/zdj5/przed/',P+'/zdj5/po/',P+'/zdj5/s0/'
w,h,t=800,450,34
def ark(rows,out,cols):
  o=Image.new('RGB',(3*w+20,len(rows)*(h+t)),(18,18,24)); d=ImageDraw.Draw(o)
  for j,(name,ps) in enumerate(rows):
    y=j*(h+t)
    for i,p in enumerate(ps):
      x=i*(w+10); cap=p[1] if isinstance(p,tuple) else f'{cols[i]}: {name}'; f=p[0] if isinstance(p,tuple) else p
      d.text((x+6,y+4),cap,font=F,fill=(235,235,240))
      if f: o.paste(Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS),(x,y+t))
      else: d.text((x+220,y+h//2),'brak kadru',font=F,fill=(150,150,160))
  o.save(out); print(out,o.size)
W=P+'/zdj/wzor-'
R=[(f'{k}, noc, deszcz',(V+k+'.png',A+k+'-22.png',C+k+'-22.png')) for k in ('zdobienia','prog','mega','dachy')]
R+=[('ściana z ok. 3-5 m',(W+'sc3.png',A+'sc3-22.png',C+'sc3-22.png'))]
R+=[('ściana z 3 m na wprost',(W+'wprost.png',B+'wprost-22.png',C+'wprost-22.png')),('ta sama ściana pod ostrym kątem',(W+'ostry2.png',A+'ostry2-22.png',C+'ostry2-22.png'))]
R+=[(f'dzień 13:00, {n}',(None,A+k+'-13.png',C+k+'-13.png')) for k,n in (('zdobienia','zdobienia'),('prog','prog'),('sc3','ściana z bliska'))]
R+=[(f'telefon (quality=low), {n}',(v,P+f'/zdj4/tel/{k}-22.png',P+f'/zdj5/tel/{k}-22.png')) for k,n,v in (('zdobienia','zdobienia',V+'zdobienia.png'),('sc3','ściana z bliska',W+'sc3.png'))]
R+=[(n,(V+w+'.png',(A if k in ('koi','plb') else B)+k+'-22.png',C+k+'-22.png')) for k,n,w in (('plb','klinika i Sieć Plaster, z ulicy','zdobienia'),('lew','Pachinko i Ramen, z placu','zdobienia'),('koi','Neon Koi z 12 m','prog'))]
R+=[('',((C+'sciezka-22.png','PO: panel pionowy i ścieżki do pola sieci'),(C+'panel2-22.png','PO: panel poziomy (Ramen), czujnik'),(C+'kanal-22.png','PO: kanał kablowy z oknem')))]
R+=[('',((C+'czujnik-22.png','PO: czujnik nad oknem, Plaster'),(C+'pas-22.png','PO: pas sieci nad parterem kliniki'),(C+'spot-22.png','PO: klinika obok Plastra, ubytki do cegły')))]
if __name__=='__main__':
  ark(R,P+'/ark2.png',('WZÓR','PRZED (poprzednia runda)','PO'))
  ark([(n,(A+k+'.png',S+k+'.png',C+k+'.png')) for n,k in (('noc z ulicy','zdobienia-22'),('ściana z 3 m','sc3-22'),('dzień 13:00','zdobienia-13'),('Sieć Plaster','plb-22'))]+[('',(None,(S+'spot-22.png','WARIANT 1: przy rynnie'),(C+'spot-22.png','WARIANT 2: przy rynnie')))],P+'/warianty.png',('POPRZEDNIO','WARIANT 1 (?sciany=0)','WARIANT 2 (?sciany=0.5)'))
