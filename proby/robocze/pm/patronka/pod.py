import sys; from PIL import Image
o=sys.argv[1]; F=sys.argv[2:]; n=len(F); c=2 if n>1 else 1; w=1600//c; h=w*9//16
A=Image.new('RGB',(1600,h*((n+c-1)//c)))
for i,f in enumerate(F):
    f,*b=f.split('@'); im=Image.open(f).convert('RGB')
    if b: x,y,W=map(int,b[0].split(',')); im=im.crop((x,y,x+W,y+W*9//16))
    A.paste(im.resize((w,h),3),((i%c)*w,(i//c)*h))
A.save(o)
