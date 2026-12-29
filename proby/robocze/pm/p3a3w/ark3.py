from PIL import Image, ImageDraw, ImageFont
W,H,T=480,270,22
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
a3=Image.open('../p3a3a/ark3.png').convert('RGB')
noc,dz,tel=[a3.crop((1622,y,2418,y+446)) for y in (1970,3907,4874)]
N=[('targ1b','Podzamcze, z 5 m'),('targ4d','Podzamcze, z 25 m'),('podw2b','Podwale, z 5 m'),('podw2d','Podwale, z 25 m'),('doki1b','Nabrzeże Bystrzycy, z 5 m'),('doki1d','Nabrzeże Bystrzycy, z 25 m'),('czech1b','Dolina Czechówki, blok z płyty, z 5 m'),('czech1d','Dolina Czechówki, z 25 m'),('kan3d','Stare Miasto, z 25 m'),('kan4b','Stare Miasto, z 5 m'),('granicad','granica: Stare Miasto i Podzamcze')]
R=[(t,[(noc if i%2==0 else dz,'WZÓR (przyjęte ubytki centrum)'),(f'f-po2/{k}-22.png','PRZYJĘTY 22:00, deszcz'),(f'f-po3/{k}-22.png','PO POPRAWKACH 22:00, deszcz'),(f'f-po2/{k}-13.png','PRZYJĘTY 13:00'),(f'f-po3/{k}-13.png','PO POPRAWKACH 13:00')]) for i,(k,t) in enumerate(N)]
h2=round(2*W*616/1833)
S=Image.new('RGB',(5*W,len(R)*(H+T)+3*(h2+T)),(18,18,26)); d=ImageDraw.Draw(S)
y=0
def put(im,x,y,w,h,t):
    im=Image.open(im).convert('RGB') if isinstance(im,str) else im
    S.paste(im.resize((w-4,h),Image.LANCZOS),(x,y+T)); d.text((x+3,y+3),t,font=F,fill='white')
for t,c in R:
    for i,(im,n) in enumerate(c): put(im,i*W,y,W,H,(t+' | ' if i==1 else '')+n)
    y+=H+T
for k,t in (('granicad','granica dzielnic'),('doki1b','Nabrzeże'),('targ1b','Podzamcze')):
    put(tel,0,y,W,H,'WZÓR telefon'); put(f'tel-po2/{k}-22.png',W,y,2*W,h2,f'TELEFON (low, 1833×616) {t}: PRZYJĘTY'); put(f'tel-po3/{k}-22.png',3*W,y,2*W,h2,'PO POPRAWKACH'); y+=h2+T
S.resize((1600,round(1600*S.height/S.width)),Image.LANCZOS).save('ark-koniec.png')
