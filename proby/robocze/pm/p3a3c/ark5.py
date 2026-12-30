import os
from PIL import Image, ImageDraw
R=[('portal z 8 m','front8','front8-22'),('portal z 3 m','portal3','portal3-22'),('kartusz','kart3','kart3-22'),('z lewej 45 st.','lewo45','lewo45-22'),('z prawej 45 st.','prawo45','prawo45-22'),('ulica 13 m','ulica13','ulica13-22'),('13:00, 8 m',None,'front8-13'),('13:00, 3 m',None,'portal3-13'),('telefon 3 m',None,'low/portal3-22'),('telefon ulica',None,'low/ulica13-22')]
w,h=530,298; A=Image.new('RGB',(3*w+8,len(R)*(h+4)),'#444'); d=ImageDraw.Draw(A)
for j,(n,a,k) in enumerate(R):
    for i,p in enumerate([{'front8':'ocena3/wz-portal.png','portal3':'ocena3/wz-portal.png','kart3':'ocena3/wz-kart.png','ulica13':'../../wizja/shots/pelna-moc-zdobienia.png'}.get(a),f'po5/r4/{k}.png',f'po5/n/{k}.png']):
        if p and os.path.exists(p): A.paste(Image.open(p).convert('RGB').resize((w,h)),(i*(w+4),j*(h+4)))
        elif p: print('brak',p)
        d.text((i*(w+4)+6,j*(h+4)+4),f"{n} | {['wzor','runda 4','teraz'][i]}",fill='white')
A.save('ark5.png'); print(A.size)
