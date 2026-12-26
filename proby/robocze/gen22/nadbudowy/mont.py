import sys
from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);n=sys.argv[4:]
I=[Image.open(x if '/' in x else 'kadry/'+x+'.png').convert('RGB') for x in n];I=[i.resize((w,round(w*i.height/i.width)),Image.LANCZOS) for i in I]
h=max(i.height for i in I);W=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for k,i in enumerate(I):W.paste(i,(k%c*w,k//c*h))
W.save(o)
