from PIL import Image
import sys
S='/tmp/claude-0/s/999399459739/scratchpad/rece-film/'
mv,side=sys.argv[1:3]; fs=[int(x) for x in sys.argv[3].split(',')]
ks=sys.argv[4].split(',')
cx=sys.argv[5] if len(sys.argv)>5 else '0,60,1280,560'
box=tuple(int(x) for x in cx.split(','))
s=float(sys.argv[6]) if len(sys.argv)>6 else .6
w,h=int((box[2]-box[0])*s),int((box[3]-box[1])*s)
im=Image.new('RGB',(w*len(ks),h*len(fs)))
for j,k in enumerate(ks):
    for i,f in enumerate(fs): im.paste(Image.open(f'{S}{k}/{mv}-{side}/{f:04d}.jpg').crop(box).resize((w,h)),(w*j,h*i))
im.save(f'f-{mv}-{side}.png')
