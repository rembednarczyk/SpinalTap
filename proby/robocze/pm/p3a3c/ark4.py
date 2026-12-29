import os
from PIL import Image, ImageDraw
W='../../wizja/shots/pelna-moc-'
R=[('zdobienia noc',W+'zdobienia.png','zdobienia-22'),('portal z przodu',"ocena3/wz-portal.png",'portal-caly-22'),('portal z boku 5 m',None,'bok-22'),('portal 3 m',None,'portal3-22'),('kartusz 3 m',"ocena3/wz-kart.png",'kart'),('zdobienia 13:00',None,'zdobienia-13'),('portal 13:00',None,'portal3-13'),('telefon low',None,'tel/zdobienia-22'),('telefon portal',None,'tel/portal3-22'),('look=full bez elewacje',None,'full/zdobienia-22'),('look=full bez elewacje, 3 m',None,'full/portal3-22'),('pion',W+'zdobienia-pion.png','zdobienia-pion-22')]
w,h=530,298; H=sum((h if n!='pion' else 942)+4 for n,_,_ in R); A=Image.new('RGB',(3*w+8,H),'#444'); d=ImageDraw.Draw(A); y=0
for n,a,k in R:
    hh=h if n!='pion' else 942
    p1={'portal-caly-22':'ocena3/portal-caly-22.png','bok-22':'ocena3/bok-22.png','kart':'po-runda3/kart-22.png'}.get(k,f'po-runda3/{k}.png'); p2='po/kart3-22.png' if k=='kart' else f'po/{k}.png'
    for i,p in enumerate([a,p1,p2]):
        if p and os.path.exists(p): A.paste(Image.open(p).convert('RGB').resize((w,hh)),(i*(w+4),y))
        else: print('brak',n,p)
        d.text((i*(w+4)+6,y+4),f"{n} | {['wzor','przed (runda 3)','po (runda 4)'][i]}",fill='white')
    y+=hh+4
A.save('ark4.png'); print(A.size)
