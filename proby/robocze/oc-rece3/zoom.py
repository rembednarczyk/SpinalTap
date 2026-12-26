import sys
from PIL import Image
W='/tmp/claude-0/s/999399459739/scratchpad/oc-rece3/'
# out  sheet:ver:col:row:x0:y0:x1:y1 ...
ims=[]
for a in sys.argv[2:]:
    n,v,c,r,*b=a.split(':'); c,r=int(c),int(r); b=[int(x) for x in b] or [0,0,320,460]
    s=Image.open(f'{W}kadry-{v}/{n}.png').convert('RGB').crop((c*320+b[0],r*460+b[1],c*320+b[2],r*460+b[3])); k=460*1.0/s.height*1.4
    ims.append(s.resize((round(s.width*k),round(s.height*k)),3))
im=Image.new('RGB',(sum(i.width+6 for i in ims),max(i.height for i in ims)),'yellow'); x=0
for i in ims: im.paste(i,(x,0)); x+=i.width+6
im.save(W+'z/'+sys.argv[1]+'.jpg',quality=92); print(im.size)
