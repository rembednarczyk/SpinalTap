import os
from PIL import Image, ImageDraw
W='../../wizja/shots/pelna-moc-zdobienia.png'
R=[('portal z 8 m','front8','ocena3/wz-portal.png'),('portal z 3 m','portal3','ocena3/wz-portal.png'),('kartusz','kart3','ocena3/wz-kart.png'),('z lewej 45 st.','lewo45',None),('z prawej 45 st.','prawo45',None),('ulica 13 m','ulica13',W),('dach','attyka',None),('zdobienia','zdobienia',W),('prog','prog','../../wizja/shots/pelna-moc-prog.png'),('13:00, 8 m','dzien-front8',None),('13:00, 3 m','dzien-portal3',None),('13:00, dach','dzien-attyka',None),('13:00, zdobienia','dzien-zdobienia',None),('telefon 3 m','tel-portal3',None),('telefon ulica','tel-ulica13',None),('telefon zdobienia','tel-zdobienia',None)]
w,h=530,298; A=Image.new('RGB',(3*w+8,len(R)*(h+4)),'#444'); d=ImageDraw.Draw(A); Z=os.environ.get('Z','../../p3a3c-zdj1')
for j,(n,k,wz) in enumerate(R):
    for i,p in enumerate([wz,f'{Z}/przed/{k}.png',f'{Z}/po/{k}.png']):
        if p and os.path.exists(p): A.paste(Image.open(p).convert('RGB').resize((w,h),3),(i*(w+4),j*(h+4)))
        elif p: print('brak',p)
        d.text((i*(w+4)+6,j*(h+4)+4),f"{n} | {['wzor','dotad (main)','teraz'][i]}",fill='white')
A.save('ark-koniec.png'); A.crop((0,0,3*w+8,6*(h+4))).save('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/zz-a1.png'); A.crop((w+4,6*(h+4),3*w+8,16*(h+4))).resize((800,2265)).save('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/zz-a2.png')
