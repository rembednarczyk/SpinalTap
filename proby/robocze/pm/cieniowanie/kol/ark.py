# ark.py <wyj> <plik>...: kadry jeden pod drugim, przycięte
import sys
from PIL import Image
a=[Image.open(p).convert('RGB') for p in sys.argv[2:]]
o=Image.new('RGB',(1280,550*len(a)))
for i,x in enumerate(a): o.paste(x.crop((0,130,1280,680)),(0,550*i))
o.save(sys.argv[1])
