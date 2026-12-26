from PIL import Image
import colorsys
from collections import Counter
def top(f,b,n=4):
    im=Image.open(f).convert('RGB').crop(b); c=Counter((r//8*8,g//8*8,bb//8*8) for r,g,bb in im.getdata()); t=sum(c.values())
    return [('%02x%02x%02x'%k,round(v/t,2),tuple(round(x,2) for x in colorsys.rgb_to_hsv(*[q/255 for q in k]))) for k,v in c.most_common(n)]
R='arkusz_rozmowa.png'
for i,n in enumerate(['dzis','1','2','3']):
    y=i*624
    print(n,'mori',top(R,(200,y+110,375,y+350))); print(n,'seki',top(R,(645,y+350 if i<2 else y+350,800,y+590-0)))
O='arkusz_odleglosci.png'
for i in range(4):
    x=i*480
    print(i,'3m twarz',top(O,(x+232,145,x+256,172),3),'nogi',top(O,(x+215,305,x+270,350),3))
im=Image.open(O).convert('RGB')
w=Image.new('RGB',(1600,1000))
for i in range(4): w.paste(im.crop((i*480+190,105,i*480+290,355)).resize((400,1000),0),(i*400,0))
w.save('../ocena_seki/3m.png')
g=Image.open('arkusz_gra.png').convert('RGB')
w=Image.new('RGB',(1920,1000))
for k,(c,r) in enumerate([(0,2),(1,2),(0,3),(1,3)]): 
    w.paste(g.crop((c*480+130,r*504+130,c*480+370,r*504+430)).resize((480,600),3),(k*480,0))
w.save('../ocena_seki/gra.png')
a=Image.open('arkusz_porty.png'); a.crop((180,930,560,1168)).resize((1520,952)).save('../ocena_seki/porty.png')
