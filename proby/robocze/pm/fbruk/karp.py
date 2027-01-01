import sys
from PIL import Image
c=Image.new('RGB',(1560,1060))
n=sys.argv[1]
c.paste(Image.open(n+'/w-bok.png').convert('RGB').crop((860,500,1180,720)).resize((1000,688),Image.LANCZOS),(0,0))
c.paste(Image.open(n+'/w-bok.png').convert('RGB').resize((560,315)),(1000,0))
try: c.paste(Image.open(n+'/prog.png').convert('RGB').crop((330,540,830,720)).resize((1000,360),Image.LANCZOS),(0,694))
except Exception: pass
c.save(n+'.png')
