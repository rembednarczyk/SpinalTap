import glob,os
from PIL import Image,ImageDraw
P='/tmp/claude-0/s/999399459739/scratchpad/pm/piksele/'
L='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/low/'
F={}
for g in ('zdj1/**/*.png','zdj3/**/*.png','twarz/*.png'): F.update({os.path.basename(x):x for x in glob.glob(P+g,recursive=True)})
H='telefon-high-%s-1,zwykle.png'
o=Image.new('RGB',(1600,1500))
def put(p,c,x,y,w):
    a=Image.open(p).convert('RGB').crop((c[0],c[1],c[0]+c[2],c[1]+c[3])); o.paste(a.resize((w,round(w*c[3]/c[2])),Image.LANCZOS),(x,y))
put(F[H%'deptak'],(0,0,2400,1080),0,0,1060); put(F[H%'rynek'],(740,430,240,150),1070,0,520); put(F[H%'deptak'],(1380,440,240,150),1070,330,520)
put(F[H%'deptak'],(520,660,240,150),0,480,520); put(F[H%'twarz'],(1000,420,240,150),530,480,520)
put(L+'telefon-low-twarz-1,zwykle.png',(0,0,2400,1080),0,810,1060); put(F['telefon-low-rynek-1,zwykle.png'],(740,430,240,150),1070,660,520); put(L+'telefon-low-twarz-1,zwykle.png',(1000,420,240,150),1070,990,520)
o.save(P+'lok/w2.png')
