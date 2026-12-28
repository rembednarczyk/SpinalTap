# film1.mp4 i ark1.png z klatek; uruchom: python3 -I sklej.py
import subprocess, re
from PIL import Image, ImageDraw, ImageFont
O='/tmp/claude-0/s/999399459739/scratchpad/0132-e3d/'; F=O+'film/'
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
NAMES={'oyaji':'Oyaji, 67 lat','sachiko':'Sachiko, 54 lata','tlum-tega':'przechodzień (kobieta), 45 lat','tlum-wysoka':'przechodzień (kobieta), 27 lat','ume':'Ume, 78 lat','kaito':'Kaito, 46 lat','nobu':'Nobu, 69 lat','tetsu':'Tetsu, 33 lata'}
SHOTS=['chód, z przodu, 3 m','chód, z boku, 3 m','bieg, z przodu, 3 m','bieg, z boku, 3 m','skok i lądowanie, z boku, 3 m','bieg, z boku, 10 m']
order=[('tlum-tega',k) for k in range(6)]+[('oyaji',2),('oyaji',3),('oyaji',4)]
esc=lambda t: re.sub(r"([\\':,%])",r'\\\1',t)
lab=lambda t,x,y,s:f"drawtext=fontfile={FONT}:text='{esc(t)}':x={x}:y={y}:fontsize={s}:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=6"
ins,parts,cat=[],[],''
for i,(c,k) in enumerate(order):
    for w in ('bez','z'): ins+=['-framerate','30','-i',f'{F}kl-{c}-{w}/{k:02d}-0/%04d.jpg']
    parts.append(f"[{2*i}:v]{lab('bez ruchu','(w-text_w)/2','h-42',20)}[a{i}];[{2*i+1}:v]{lab('z ruchem','(w-text_w)/2','h-42',20)}[b{i}];[a{i}][b{i}]hstack=inputs=2,{lab(NAMES[c]+': '+SHOTS[k],'16','14',20)}[v{i}]"); cat+=f'[v{i}]'
r=subprocess.run(['ffmpeg','-y','-loglevel','error',*ins,'-filter_complex',';'.join(parts)+f';{cat}concat=n={len(order)}:v=1[o]','-map','[o]','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',O+'film1.mp4'],capture_output=True,text=True); print(r.stderr[-1500:])
mm={}
for l in open(O+'pomiar.txt'):
    m=re.match(r'(\S+?)-po\s*(stanie|bieg|skok)\s+([\d.]+)',l)
    if m: mm[m[1],m[2]]=m[3]
cols=[('stanie',4,4),('bieg',3,8),('bieg',3,20),('skok',4,31)]  # ruch, ujęcie, klatka
W,H=190,300; f,g=ImageFont.truetype(FONT,14),ImageFont.truetype(FONT,12)
S=Image.new('RGB',(150+len(cols)*2*W+40,44+8*(H+8)),(240,240,242)); d=ImageDraw.Draw(S)
for i,t in enumerate(('stanie','bieg, klatka 8','bieg, klatka 20','lądowanie')): d.text((150+i*(2*W+10)+8,4),t,font=f,fill=(20,20,30)); d.text((150+i*(2*W+10)+8,24),'przed',font=g,fill=(20,20,30)); d.text((150+i*(2*W+10)+W+8,24),'po',font=g,fill=(20,20,30))
for r,c in enumerate(('oyaji','sachiko','tlum-tega','tlum-wysoka','ume','kaito','nobu','tetsu')):
    y=44+r*(H+8); a,b=NAMES[c].split(', '); d.text((6,y+20),a.replace(' (','\n('),font=g,fill=(20,20,30)); d.text((6,y+54),b,font=g,fill=(20,20,30))
    t=[f'{n} {mm[c,k]} mm' for n,k in (('stanie','stanie'),('bieg','bieg'),('skok','skok'))] if (c,'bieg') in mm else ['bez kości','tkanek']
    for j,x in enumerate(t): d.text((6,y+84+18*j),x,font=g,fill=(90,40,30))
    for i,(k,shot,n) in enumerate(cols):
        for v,w in enumerate(('bez','z')):
            im=Image.open(f'{F}kl-{c}-{w}/{shot:02d}-0/{n:04d}.jpg')
            box=(90,150,350,560) if shot==3 else (90,250,350,660)
            S.paste(im.crop((90,130,350,540) if shot==3 else (112,220,312,536)).resize((W,H),Image.LANCZOS),(150+i*(2*W+10)+v*W,y))
S.save(O+'ark1.png'); print(S.size)
