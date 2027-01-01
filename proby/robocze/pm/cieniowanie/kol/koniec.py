# koniec.py: arkusz dla użytkownika, DZIŚ | RUNDA 5 | PO POPRAWCE
import os
from PIL import Image,ImageDraw,ImageFont
os.chdir('/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie'); F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20)
B=(0,130,1280,680)
R=[('cień dnia',[('dziś','k6/w/dzis-high-cien-m3.png'),('runda 5','k6/w/r5-high-cien-m3.png'),('po poprawce','kol/v6/cien-m3.png')]),
('słońce',[('dziś','k6/w/dzis-high-slonce-m3.png'),('runda 5','k6/w/r5-high-slonce-m3.png'),('po poprawce','kol/v6/slonce-m3.png')]),
('noc, neony',[('dziś','z6/w/dzis-high-noc2-m3.png'),('runda 5','kol/r5/noc2-m3.png'),('po poprawce','kol/v6/noc2-m3.png')])]
H=500; out=[]
S=Image.new('RGB',(1284,470),(18,18,22)); d=ImageDraw.Draw(S)
for i,(t,p) in enumerate([('dziś','z6/w/dzis-high-cien-g-seki-15.png'),('runda 5','k6/w/r5-high-cien-seki-p15.png'),('po poprawce','kol/v6/cien-g-seki-15.png')]):
    S.paste(Image.open(p).convert('RGB').crop((425,120,849,560)),(428*i,30)); d.text((428*i+6,3),'Seki, cień dnia: '+t,font=F,fill='white')
out.append(S)
for n,v in R:
    for t,p in v:
        x=Image.new('RGB',(1284,580),(18,18,22)); x.paste(Image.open(p).convert('RGB').crop(B),(2,28)); ImageDraw.Draw(x).text((6,2),f'{n}: {t}',font=F,fill='white'); out.append(x)
A=Image.new('RGB',(1284,sum(x.height for x in out)),(18,18,22)); y=0
for x in out: A.paste(x,(0,y)); y+=x.height
A.save('kol/arkusz-kolory.png'); A.resize((770,round(A.height*770/1284)),1).save('kol/_m.png'); print(A.size)
