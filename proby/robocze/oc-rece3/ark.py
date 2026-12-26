import sys
from PIL import Image
W=sys.path[0]+'/' if False else '/tmp/claude-0/s/999399459739/scratchpad/oc-rece3/'
def go(n,rows,cols,out,cx=(40,280),vs=tuple(sys.argv[3].split(',')) if len(sys.argv)>3 else ('przed','po')):
    ims=[Image.open(f'{W}kadry-{v}/{n}.png').convert('RGB') for v in vs]
    w=cx[1]-cx[0]; im=Image.new('RGB',((w*len(cols))*len(vs)+10*(len(vs)-1),460*len(rows)),'yellow')
    for a,s in enumerate(ims):
        for r,R in enumerate(rows):
            for c,C in enumerate(cols):
                im.paste(s.crop((C*320+cx[0],R*460,C*320+cx[1],R*460+460)),(a*(w*len(cols)+10)+c*w,r*460))
                t=s.crop((C*320,R*460,C*320+w,R*460+22)); im.paste(t,(a*(w*len(cols)+10)+c*w,r*460))
    im.save(W+'z/'+out+'.jpg',quality=90); print(out,im.size)
import os; os.makedirs(W+'z',exist_ok=True)
n=sys.argv[1]; rows=[int(x) for x in sys.argv[2].split(',')]
for t,c in (('A',[0,1,2,3]),('B',[4,5,6,7])): go(n,rows,c,f'{n}-{sys.argv[2].replace(",","")}-{t}')
