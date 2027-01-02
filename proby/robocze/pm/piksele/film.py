# film-1-nad-07skala.mp4: u góry udział 1, u dołu 0,7 skala; sprawdza powtórki i przeskoki klatek
import glob,os,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
P='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/'
F={os.path.basename(x):x for z in ('zdj4','zdj5') for x in glob.glob(P+z+'/**/f-*.png',recursive=True)}
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',26)
os.makedirs(P+'lok/film',exist_ok=True)
V=[('1,zwykle','udział 1, jak dziś'),('0.7,skala','udział 0,7, skala')]
last=[None,None]; D=[[],[]]
for i in range(75):
    o=Image.new('RGB',(1680,1516))
    for j,(v,t) in enumerate(V):
        a=Image.open(F[f'f-{v}-{i:03d}.png']).convert('RGB'); n=np.asarray(a.convert('L').resize((420,189)),float)
        if last[j] is not None: D[j].append(abs(n-last[j]).mean())
        last[j]=n; o.paste(a,(0,j*760)); ImageDraw.Draw(o).text((14,j*760+10),t,font=f,fill='white',stroke_width=3,stroke_fill='black')
    o.save(P+f'lok/film/{i:03d}.png')
for j,(v,_) in enumerate(V): d=np.array(D[j]); print(v,'min',d.min().round(2),'mediana',np.median(d).round(2),'max',d.max().round(2),'klatka max',int(d.argmax())+1,'szwy',[round(d[k-1],2) for k in (15,30,45,60)], 'powtórki',[int(k)+1 for k in np.where(d<0.3*np.median(d))[0]])
subprocess.run(['ffmpeg','-y','-v','error','-framerate','15','-i',P+'lok/film/%03d.png','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',P+'film-1-nad-07skala.mp4'],check=True)
