import sys
from PIL import Image
d,out=sys.argv[1],sys.argv[2]; fs=sys.argv[3:]
o=Image.new('RGB',(1840,518*((len(fs)+1)//2)))
for i,f in enumerate(fs): o.paste(Image.open(f'{d}/{f}').convert('RGB').resize((918,516)),((i%2)*920,(i//2)*518))
o.save(out)
