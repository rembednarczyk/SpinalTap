import numpy as np, sys
sys.argv=[sys.argv[0]]; exec(open('m.py').read().split('for p in')[0])
from PIL import Image, ImageDraw
from scipy.signal import spectrogram
fs=[f'zrodla/hp/hits/hit{n}.mp3.flac' for n in ('10','12','14','15','17','18','23','25','28','30','32','37')]+[f'zrodla/sw/swishes/swish-{n}.wav' for n in (4,6,9,10)]+['gra-swing-000.ogg','gra-impact-melee-000.ogg']
W,H=420,190; im=Image.new('RGB',(W*3,H*6),'white'); d=ImageDraw.Draw(im)
for k,p in enumerate(fs):
    x=load(p)[:44100]; X,Y=(k%3)*W,(k//3)*H
    d.text((X+4,Y+2),p.split('/')[-1]+f'  clip {int((abs(x)>=.999).sum())}',fill='black')
    y=np.zeros(44100); y[:len(x)]=x; n=44100//400
    for i in range(400):
        m=abs(y[i*n:(i+1)*n]).max(); d.line((X+10+i,Y+50-m*20,X+10+i,Y+50+m*20),fill='navy')
    f,t,s=spectrogram(y,44100,nperseg=512,noverlap=400); s=10*np.log10(s+1e-12); s=s[f<12000][::-1]; s=np.clip((s-s.max()+70)/70*255,0,255).astype('uint8'); im.paste(Image.fromarray(s).resize((400,100)).convert('RGB'),(X+10,Y+80))
im.save('w.png')
