import sys
from PIL import Image,ImageDraw
O=sys.argv[1]
import os
z=sorted(os.listdir('ulica/z'))
def g(out,idx,cols,w,h,pre):
    S=Image.new('RGB',(w*cols,h*((len(idx)+cols-1)//cols)))
    for n,i in enumerate(idx):
        im=Image.open(f'{pre}/{i:04d}.jpg').resize((w,h),Image.LANCZOS);ImageDraw.Draw(im).text((4,20),str(i),fill='red')
        S.paste(im,(n%cols*w,n//cols*h))
    S.save(f'{O}/{out}.jpg',quality=88)
n=len(z)
g('z1',list(range(16,min(n,40)))[:20],4,400,225,'ulica/z')
g('z2',[i for i in range(66,90) if i<n][:20],4,400,225,'ulica/z')
g('m',[0,60,130,200,250,290],2,800,450,'ulica/m')
