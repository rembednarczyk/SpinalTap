import sys
from PIL import Image
D='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
S=[s.split(':') for s in sys.argv[2:]]; im=Image.new('RGB',(424*len(S),1280))
for i,(d,k) in enumerate(S):
    for r,b in enumerate(('klatki-w','klatki')): im.paste(Image.open(f'{D}{b}/{d}/{int(k):04d}.jpg'),(424*i,640*r))
im.resize((int(im.width*.6),768)).save(sys.argv[1])
