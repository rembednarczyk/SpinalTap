import sys
from PIL import Image
import glob
K='/tmp/claude-0/s/999399459739/scratchpad/ruch/klatki2/'
def ark(n,ids,out,cols,w,kol=('oryginal','nowe'),crop=None):
    fs={k:sorted(glob.glob(f'{K}{n:02d}-{k}/*.png')+glob.glob(f'{K}{n:02d}-{k}/*.jpg')) for k in kol}
    im=Image.open(fs[kol[0]][0]); 
    if crop: im=im.crop(crop)
    h=round(im.height*w/im.width)
    rows=(len(ids)+cols-1)//cols
    S=Image.new('RGB',(cols*w,rows*len(kol)*(h+2)),'red')
    for i,f in enumerate(ids):
        for j,k in enumerate(kol):
            if f>=len(fs[k]): continue
            m=Image.open(fs[k][f]).convert('RGB')
            if crop: m=m.crop(crop)
            S.paste(m.resize((w,h)),((i%cols)*w,((i//cols)*len(kol)+j)*(h+2)))
    S.save(out,quality=88); print(out,S.size,im.size,{k:len(v) for k,v in fs.items()})
