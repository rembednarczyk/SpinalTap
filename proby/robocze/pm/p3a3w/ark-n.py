from PIL import Image
import sys
o=Image.new('RGB',(1600,6*0+450*len(sys.argv[1:])))
for i,k in enumerate(sys.argv[1:]):
    for j,d in enumerate(('f-po2','f-po3')):
        o.paste(Image.open(f'{d}/{k}.png').convert('RGB').resize((798,449),Image.LANCZOS),(j*801,i*450))
o.save('ark-n.png')
