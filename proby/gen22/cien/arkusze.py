"""Sklada podpisane arkusze z C/obrazy."""
from PIL import Image,ImageDraw,ImageFont
import os
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
def ark(out,rows,cols,W=960,H=540,k=.667,crop=None):
    w,h=int(W*k),int(H*k);L=150;S=Image.new('RGB',(L+w*len(cols),34+h*len(rows)),(24,24,28));d=ImageDraw.Draw(S)
    for i,c in enumerate(cols): d.text((L+i*w+8,5),c[0],font=F,fill='white')
    for j,(t,p) in enumerate(rows):
        d.multiline_text((8,44+j*h),t,font=F,fill='white')
        for i,c in enumerate(cols):
            f='obrazy/'+p.replace('*',c[1])+'.png'
            if os.path.exists(f):
                m=Image.open(f).convert('RGB')
                if crop: m=m.crop(crop)
                S.paste(m.resize((w,h),Image.LANCZOS),(L+i*w,34+j*h))
            else: d.text((L+i*w+8,44+j*h),'brak',font=F,fill='red')
    S.save(out);print(out,S.size)
C3=[('dziś','dzis'),('sam preset','preset'),('zmiana shadera','shader')]
ark('arkusz_rozmowa_gra.png',[('Klinika','k-klinika-*'),('Ulica,\nnoc','u-noc-*'),('Ulica,\ndzień','u-dzien-*')],C3)
ark('arkusz_miasto.png',[('Dzień,\ngranica\ncienia\nbudynku','u-granica-*'),('To samo\nz bliska','u-granica-blisko-*'),('Dzień,\nw cieniu\nbudynku','u-dzien-daleko-*'),('Noc','u-noc-daleko-*')],C3)
ark('arkusz_para_podglad.png',[('Podgląd,\ndzień','para-dzien-*'),('Podgląd,\nnoc','para-noc-*'),('Podgląd,\nlampy\npokoju','para-pokoj-*')],C3)
ark('arkusz_plik_postaci.png',[('Mori B','abl-*')],[('dziś','pelne-dzis'),('shader, pełny plik','pelne-shader'),('bez mapy cienia','bez-mapy-shader'),('bez mapy i gładkich norm.','bez-normalnych-shader')],640,540,.75)
