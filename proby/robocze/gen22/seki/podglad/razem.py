from PIL import Image
import os;os.chdir(os.path.dirname(os.path.abspath(__file__))+'/arkusze')
L=['dzis','v1','v2','v3'];o=Image.new('RGB',(2400,480*4))
for i,n in enumerate(L): o.paste(Image.open(n+'/twarz.png').convert('RGB'),(0,480*i))
o.save('_dzien.png')
o=Image.new('RGB',(1920,960))
for i,n in enumerate(L): o.paste(Image.open(n+'/noc.png').convert('RGB'),(960*(i%2),480*(i//2)))
o.save('_noc.png')
