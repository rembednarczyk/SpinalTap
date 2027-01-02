import sys; from PIL import Image, ImageDraw; import numpy as np
# ark.py out szer plik|plik^plik(różnica x6) ...
out,w,n=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ims=[]
L=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(int)
for a in sys.argv[4:]:
    if '^' in a:
        x,y=map(L,a.split('^')); d=x-y; print(a.split('/')[-1],'max',abs(d).max(),'sr',abs(d).mean().round(3)); im=Image.fromarray(np.clip(abs(d)*6,0,255).astype('uint8'))
    else: im=Image.open(a).convert('RGB')
    im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS); ImageDraw.Draw(im).text((4,4),a.split('/')[-1][-60:],fill=(255,255,0)); ims.append(im)
h=max(i.height for i in ims); r=-(-len(ims)//n); S=Image.new('RGB',(w*n,h*r))
for i,im in enumerate(ims): S.paste(im,((i%n)*w,(i//n)*h))
S.save(out,quality=88)
