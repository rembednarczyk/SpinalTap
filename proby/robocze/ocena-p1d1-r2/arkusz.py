from PIL import Image,ImageDraw
W='../wizja/shots/pelna-moc-%s.png';w,h=800,450
R=[(k+' noc',W%k,f'{k}-22') for k in('zdobienia','prog','mega','dachy')]+[('dzien: klinika',None,'zdobienia-13'),('dzien: deptak',None,'mega-13'),('Rynek noc',None,'rynek'),('Kowalska noc',None,'kowalska'),('Seki i staruszka',None,'m0'),('marsz +12 cm',None,'m1'),('obrot +1,2 st.',None,'o1'),('obrot +2,4 st.',None,'o2')]
s=Image.new('RGB',(3*w+20,len(R)*(h+10)),(30,30,30));d=ImageDraw.Draw(s)
for i,(n,v,f) in enumerate(R):
    for j,(t,p) in enumerate((('wizja',v),('przed',f'przed/{f}.png'),('po',f'po/{f}.png'))):
        x,y=j*(w+10),i*(h+10)
        if p: s.paste(Image.open(p).convert('RGB').resize((w,h),1),(x,y))
        d.text((x+8,y+6),f'{t}: {n}' if p else f'{n}: brak wzoru w wizji',fill=(255,255,0),font_size=22)
s.save('ark.png')
