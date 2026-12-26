import sys
from PIL import Image
W='/tmp/claude-0/s/999399459739/scratchpad/oc-rece4/'
n,v,rows,cols,out=sys.argv[1:6]; rows=[int(x) for x in rows.split(',')]; cols=[int(x) for x in cols.split(',')]
vs=v.split(',')
ims=[Image.open(f'{W}kadry-{k}/{n}.png').convert('RGB') for k in vs]
c0,c1=40,280; w=c1-c0
im=Image.new('RGB',((w*len(cols)+8)*len(vs),460*len(rows)),'yellow')
for a,s in enumerate(ims):
  for r,R in enumerate(rows):
    for c,C in enumerate(cols):
      x=a*(w*len(cols)+8)+c*w
      im.paste(s.crop((C*320+c0,R*460,C*320+c1,R*460+460)),(x,r*460)); im.paste(s.crop((C*320,R*460,C*320+w,R*460+22)),(x,r*460))
im.save(W+out+'.jpg',quality=90); print(im.size)
