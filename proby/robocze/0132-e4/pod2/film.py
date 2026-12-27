from PIL import Image, ImageDraw, ImageFont
import os
K='/tmp/claude-0/s/999399459739/scratchpad/0132-e4'; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') else ImageFont.load_default(22)
names=['chód z przodu','chód z boku','bieg z przodu','bieg z boku','chód od tyłu','bieg od tyłu']; os.makedirs('fk',exist_ok=True); n=0
def cap(d,t,x,y): 
    b=d.textbbox((x,y),t,font=f); d.rectangle((b[0]-4,b[1]-3,b[2]+4,b[3]+3),fill=(20,20,24)); d.text((x,y),t,font=f,fill='white')
for s in range(6):
    for i in range(90):
        o=Image.new('RGB',(848,640))
        for k,p in enumerate((K+'/pod/film-przed',K+'/pod2/film-po')): o.paste(Image.open(f'{p}/{s}/{i:04d}.jpg'),(k*424,0))
        d=ImageDraw.Draw(o); cap(d,names[s],14,10); cap(d,'przed',150,598); cap(d,'po',620,598); o.save(f'fk/{n:04d}.jpg',quality=95); n+=1
