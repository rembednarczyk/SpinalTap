import sys
from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);I=[Image.open(f'../kadry2/{n}.png').convert('RGB') for n in sys.argv[4:]]
h=int(w*I[0].height/I[0].width);A=Image.new('RGB',(cols*w,-(-len(I)//cols)*h))
for i,x in enumerate(I):A.paste(x.resize((w,h),1),(i%cols*w,i//cols*h))
A.save(out)
