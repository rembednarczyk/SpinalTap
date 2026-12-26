from PIL import Image
import sys
S='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/rece-film/'
O='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/rece-r3/'
mv,side=sys.argv[1:3]; fs=[int(x) for x in sys.argv[3].split(',')]
ks=sys.argv[4].split(',') if len(sys.argv)>4 else ('klatki-przed','klatki-po','klatki-r3')
w,h=int(1280*.62),int(560*.62)
im=Image.new('RGB',(w*len(fs),h*len(ks)))
for j,k in enumerate(ks):
    for i,f in enumerate(fs): im.paste(Image.open(f'{S}{k}/{mv}-{side}/{f:04d}.jpg').resize((w,h)),(w*i,h*j))
im.save(O+f'a-{mv}-{side}.png')
