"""montaz.py <katalog z klatkami> <wyjscie.mp4>: klatki <scena>-<dzis|nowe>-NNN.jpg obok siebie, 12 na sekundę"""
import sys,glob,os,subprocess,shutil
from PIL import Image,ImageDraw,ImageFont
K,OUT=sys.argv[1:3]
F=lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
SC=[('obrot','Dzień, słońce: chód i obrót kamery wokół Seki'),('ume','Dzień, cień: włosy Ume z każdej strony'),('cien','Wejście ze słońca w cień budynku'),('rozmowa','Rozmowa w klinice'),('noc','Noc, neony, deszcz'),('tlum','Tłum z bliska'),('strzal','Strzelanina i błysk wystrzału')]
T=OUT+'.klatki'; shutil.rmtree(T,ignore_errors=True); os.makedirs(T); n=0; brak=[]
for s,op in SC:
    d={w:{os.path.basename(f)[-7:-4]:f for f in sum((glob.glob(f'{k}/**/{s}-{w}-*.jpg',recursive=True) for k in K.split(',')),[])} for w in ('dzis','nowe')}
    ks=sorted(set(d['dzis'])&set(d['nowe'])); print(s,len(d['dzis']),len(d['nowe']),'wspolne',len(ks))
    for k in ks:
        A=Image.new('RGB',(1284,404),(18,18,22)); g=ImageDraw.Draw(A); g.text((12,9),op,font=F(20),fill='white')
        for i,(w,t) in enumerate((('dzis','dziś'),('nowe','nowe'))):
            A.paste(Image.open(d[w][k]).convert('RGB'),(i*644,42)); x=i*644+8; g.rectangle((x,48,x+70,76),fill=(18,18,22)); g.text((x+8,51),t,font=F(18),fill='white')
        A.save(f'{T}/{n:04d}.jpg',quality=95); n+=1
print('klatek',n,'sekund',round(n/12,1))
try: import imageio_ffmpeg; ff=imageio_ffmpeg.get_ffmpeg_exe()
except ImportError: ff='ffmpeg'
for crf in (23,25,28,31):
    subprocess.run([ff,'-y','-loglevel','error','-framerate','12','-i',f'{T}/%04d.jpg','-c:v','libx264','-preset','slow','-crf',str(crf),'-pix_fmt','yuv420p','-movflags','+faststart',OUT],check=True)
    mb=os.path.getsize(OUT)/1e6; print('crf',crf,round(mb,2),'MB')
    if mb<=12: break
shutil.rmtree(T)
