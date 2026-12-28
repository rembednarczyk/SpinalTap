from PIL import Image, ImageDraw, ImageFont
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p3a3a'; V='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',22) if __import__('os').path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else ImageFont.load_default(22)
Z=P+'/zdj3/'; Y=P+'/zdj/'
R=[('zdobienia, noc, deszcz',V+'zdobienia.png',Y+'przed/zdobienia-22.png',Z+'po/zdobienia-22.png'),
('prog, noc, deszcz',V+'prog.png',Y+'przed/prog-22.png',Z+'po/prog-22.png'),
('mega, noc, deszcz',V+'mega.png',Y+'przed/mega-22.png',Z+'po/mega-22.png'),
('dachy, noc, deszcz',V+'dachy.png',Y+'przed/dachy-22.png',Z+'po/dachy-22.png'),
('ściana z ok. 3-5 m',Y+'wzor-sc3.png',Y+'przed/sc3-22.png',Z+'po/sc3-22.png'),
('ściana z ok. 50 m',Y+'wzor-sc50.png',Y+'przed/sc50-22.png',Z+'po/sc50-22.png'),
('dzień 13:00, zdobienia',None,Y+'przed/zdobienia-13.png',Z+'po/zdobienia-13.png'),
('dzień 13:00, prog',None,Y+'przed/prog-13.png',Z+'po/prog-13.png'),
('dzień 13:00, ściana z bliska',None,Y+'przed/sc3-13.png',Z+'po/sc3-13.png'),
('telefon (quality=low), zdobienia',V+'zdobienia.png',Y+'przed-tel/zdobienia-22.png',Z+'po-tel/zdobienia-22.png'),
('telefon (quality=low), ściana z bliska',Y+'wzor-sc3.png',Y+'przed-tel/sc3-22.png',Z+'po-tel/sc3-22.png')]
w,h,t=800,450,34
def ark(rows,out,cols):
  o=Image.new('RGB',(3*w+20,len(rows)*(h+t)),(18,18,24)); d=ImageDraw.Draw(o)
  for j,r in enumerate(rows):
    y=j*(h+t)
    for i in range(3):
      x=i*(w+10); p=r[i+1]; d.text((x+6,y+4),f'{cols[i]}: {r[0]}',font=F,fill=(235,235,240))
      if p: o.paste(Image.open(p).convert('RGB').resize((w,h),Image.LANCZOS),(x,y+t))
      else: d.text((x+220,y+h//2),'wzór nie ma kadru w dzień',font=F,fill=(150,150,160))
  o.save(out)
ark(R,P+'/ark3.png',('WZÓR','PRZED','PO'))
ark([(k,Z+f'po/{k}-22.png',Z+f'po-farba/{k}-22.png',None) for k in ('zdobienia','prog','sc3')] and [(k+', noc',V+k+'.png' if k!='sc3' else Y+'wzor-sc3.png',Z+f'po/{k}-22.png',Z+f'po-farba/{k}-22.png') for k in ('zdobienia','prog','sc3')],P+'/ark3-farba.png',('WZÓR','PO bez farby','PO z farbą'))
