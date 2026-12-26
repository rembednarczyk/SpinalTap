from PIL import Image, ImageDraw, ImageFont
B=__file__.rsplit('/',2)[0]+'/'; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20); g=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
o=lambda n:(Image.open(B+n+'.png').convert('RGB'),Image.open(B+n+'-v2.png').convert('RGB')); r,k=o('arkusz-ramie-glowa'),o('arkusz-kregoslup')
Q=[(r,(1278,0,1838,820),'Proteza, bok'),(r,(0,826,470,1386),'Bark'),(r,(476,826,946,1386),'Głowa i szyja'),(r,(952,826,1352,1386),'Dłoń'),(r,(1358,826,1878,1386),'Łokieć 90 stopni'),
   (k,(1278,0,1838,820),'Kręgosłup, bok'),(k,(0,826,470,1386),'Segmenty'),(k,(952,826,1352,1386),'Dół i pas'),(k,(1358,826,1878,1386),'Pochylenie 60 stopni')]
H=470; rows=[Q[:5],Q[5:]]; W=0; ims=[]
for R in rows:
    for i in (0,1): ims.append([(q[0][i].crop(q[1]).resize((round((q[1][2]-q[1][0])*H/(q[1][3]-q[1][1])),H),Image.LANCZOS),q[2]) for q in R])
W=max(sum(a.width+6 for a,_ in R) for R in ims)+50; S=Image.new('RGB',(W,len(ims)*(H+6)),(8,9,14)); d=ImageDraw.Draw(S)
for y,R in enumerate(ims):
    t=Image.new('RGB',(H,44),(58,31,28) if y%2==0 else (22,62,54)); ImageDraw.Draw(t).text((H//2,22),('PRZED','PO')[y%2],font=f,fill=(240,236,215),anchor='mm'); S.paste(t.rotate(90,expand=True),(0,y*(H+6))); x=50
    for a,n in R:
        S.paste(a,(x,y*(H+6)))
        w=d.textlength(n,font=g); d.rectangle((x+4,y*(H+6)+H-30,x+14+w,y*(H+6)+H-5),fill=(8,9,14)); d.text((x+9,y*(H+6)+H-28),n,font=g,fill=(230,226,205)); x+=a.width+6
S.save(B+'arkusz-przed-po.png'); print(S.size)
