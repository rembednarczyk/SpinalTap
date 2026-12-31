from PIL import Image, ImageDraw
import sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
rows=[('schody3-zdj1','zamek'),('schody3-zdj1','zamekgora'),('schody3-zdj2','chopina'),('schody3-zdj2','zygzak'),('schody3-zdj2','zygzakdol')]
W=800;H=450
im=Image.new('RGB',(2*W,H*len(rows)))
for i,(d,n) in enumerate(rows):
  for j,k in enumerate(['przed','po']):
    p=Image.open(f'{S}{d}/{k}/{n}.png').convert('RGB').resize((W,H)); ImageDraw.Draw(p).text((8,8),f'{n} {k}',fill=(255,0,0)); im.paste(p,(j*W,i*H))
im.save(sys.argv[1],quality=88)
