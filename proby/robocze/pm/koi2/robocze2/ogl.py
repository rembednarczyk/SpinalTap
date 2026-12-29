import sys
from PIL import Image
out,cols,w,*L=sys.argv[1:]; cols=int(cols); w=int(w); h=w*9//16
S=Image.new('RGB',(cols*w,h*(-(-len(L)//cols))))
for i,p in enumerate(L):
    p,*c=p.split('#'); I=Image.open(p).convert('RGB')
    if c: a=list(map(int,c[0].split(','))); I=I.crop((a[0],a[1],a[0]+a[2],a[1]+a[2]*9//16))
    S.paste(I.resize((w,h),Image.LANCZOS),((i%cols)*w,(i//cols)*h))
S.save(out,quality=90)
