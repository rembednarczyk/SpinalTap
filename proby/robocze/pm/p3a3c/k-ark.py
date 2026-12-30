import sys
from PIL import Image
K=sys.argv[1]
a=Image.open(K+'/kart3-22.png').convert('RGB').crop((550,270,720,420)).resize((800,706),3)
b=Image.open(K+'/ulica13-22.png').convert('RGB').crop((420,320,1000,560)).resize((1600,662),3)
c=Image.open(K+'/attyka-22.png').convert('RGB').crop((400,240,920,360)).resize((1600,369),3)
d=Image.open(K+'/front8-22.png').convert('RGB').crop((230,190,1230,650)).resize((800,368),3)
A=Image.new('RGB',(1600,706+662+369)); A.paste(a,(0,0)); A.paste(d,(800,0)); A.paste(b,(0,706)); A.paste(c,(0,1368))
g=Image.open(K+'/kart3-22.png').convert('RGB').crop((300,150,1000,400)).resize((800,286),3); A.paste(g,(800,390))
A.save('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/zz-k1.png')
