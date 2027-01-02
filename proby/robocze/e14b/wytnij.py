import sys
from PIL import Image
W='/root/wzor-seki/e14b/';suf=sys.argv[1];out=sys.argv[2]
B=[('bluzka',(170,235,470,435)),('bluzka',(170,420,470,620)),('spodnie',(170,930,470,1130)),('buty',(170,980,470,1180))]
g=Image.new('RGB',(1600,1068))
for r,(n,b) in enumerate(B):
    a=Image.open(W+f'orto-cz-{n}{suf}/orto.png').convert('RGB')
    for i in range(4): g.paste(a.crop((i*640+b[0],b[1],i*640+b[2],b[3])).resize((400,267),3),(i*400,r*267))
g.save('/root/wzor-seki/e14b/'+out)
