from PIL import Image, ImageDraw, ImageFont
import os
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a'; V='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else ImageFont.load_default(22)
A,B,C,S=P+'/zdj3/po/',P+'/zdj4/pop/',P+'/zdj4/po/',P+'/zdj4/s0/'
w,h,t=800,450,34
def ark(rows,out,cols):
  o=Image.new('RGB',(3*w+20,len(rows)*(h+t)),(18,18,24)); d=ImageDraw.Draw(o)
  for j,(name,ps) in enumerate(rows):
    y=j*(h+t)
    for i,p in enumerate(ps):
      x=i*(w+10); cap=p[1] if isinstance(p,tuple) else f'{cols[i]}: {name}'; f=p[0] if isinstance(p,tuple) else p
      d.text((x+6,y+4),cap,font=F,fill=(235,235,240))
      if f: o.paste(Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS),(x,y+t))
      else: d.text((x+220,y+h//2),'wzór nie ma kadru w dzień',font=F,fill=(150,150,160))
  o.save(out); print(out,o.size)
W=P+'/zdj/wzor-'
R=[(f'{k}, noc, deszcz',(V+k+'.png',A+k+'-22.png',C+k+'-22.png')) for k in ('zdobienia','prog','mega','dachy')]
R+=[('ściana z ok. 3-5 m',(W+'sc3.png',A+'sc3-22.png',C+'sc3-22.png'))]
R+=[(n,(W+k+'.png',B+k+'-22.png',C+k+'-22.png')) for k,n in (('wprost','ściana z 3 m na wprost'),('ostry2','ta sama ściana pod ostrym kątem'))]
R+=[(f'dzień 13:00, {n}',(None,A+k+'-13.png',C+k+'-13.png')) for k,n in (('zdobienia','zdobienia'),('prog','prog'),('sc3','ściana z bliska'))]
R+=[(f'telefon (quality=low), {n}',(v,P+f'/zdj3/po-tel/{k}-22.png',P+f'/zdj4/tel/{k}-22.png')) for k,n,v in (('zdobienia','zdobienia',V+'zdobienia.png'),('sc3','ściana z bliska',W+'sc3.png'))]
R+=[('',((C+'panel-22.png','PO, wstawka: panel serwisowy i ścieżki obwodu'),(C+'kanal-22.png','PO, wstawka: kanał kablowy'),(C+'czujnik-22.png','PO, wstawka: czujnik nad oknem')))]
R+=[('',((C+'koip-22.png','PO, panel na Neon Koi'),(C+'cok-22.png','PO, cokół z bloków'),(C+'dol3-22.png','PO, parter kliniki')))]
if __name__=='__main__':
  ark(R,P+'/ark1.png',('WZÓR','PRZED (poprzednia wersja)','PO'))
  ark([('noc z ulicy',(A+'zdobienia-22.png',S+'zdobienia-22.png',C+'zdobienia-22.png')),('ściana z 3 m',(A+'sc3-22.png',S+'sc3-22.png',C+'sc3-22.png')),('dzień 13:00',(A+'zdobienia-13.png',S+'zdobienia-13.png',C+'zdobienia-13.png'))],P+'/warianty.png',('POPRZEDNIO','WARIANT 1 (?sciany=0)','WARIANT 2 (?sciany=0.5)'))
