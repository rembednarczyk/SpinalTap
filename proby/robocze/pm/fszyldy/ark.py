import sys
from PIL import Image
# ark.py wynik szer kolumny plik...
out,w,cols=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=sys.argv[4:]; h=w*9//16
o=Image.new('RGB',(w*cols,h*((len(fs)+cols-1)//cols)))
for i,f in enumerate(fs): o.paste(Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS),((i%cols)*w,(i//cols)*h))
o.save(out)
