import json,glob,os
from PIL import Image,ImageDraw
M='/tmp/claude-0/s/999399459739/scratchpad/drzewa-gen/modele/przepisy/'; F=sorted(glob.glob(M+'*.json')); W=Image.new('RGB',(250*5,620*((len(F)+4)//5)),'white'); d=ImageDraw.Draw(W)
for k,f in enumerate(F):
    s=json.load(open(f)); oy=620*(k//5); X=lambda p:(125+250*(k%5)+p[0]*42,oy+600-p[1]*58)
    for c in s['clumps']: x,y=X(c); d.ellipse([x-22,y-22,x+22,y+22],outline=(150,200,150))
    for b in s['branches']:
        for a,c in zip(b,b[1:]): d.line([X(a),X(c)],fill=(80,50,40),width=max(1,int(a[3]*84)))
    d.text((8+250*(k%5),oy+8),os.path.basename(f),fill='black')
W.save(M+'szkielet.png')
