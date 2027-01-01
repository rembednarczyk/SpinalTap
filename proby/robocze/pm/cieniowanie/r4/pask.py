from PIL import Image
import glob,sys
S=sys.argv[2:]; A=Image.new('RGB',(1500,len(S)*2*141))
for r,s in enumerate(S):
  for h,j in enumerate(('dzis','nowe')):
    f=sorted(glob.glob(f'film4/{s}-{j}-*.jpg')); print(s,j,len(f))
    for i in range(6): A.paste(Image.open(f[int(i*(len(f)-1)/5)]).resize((249,140)),(i*250,(2*r+h)*141))
A.save(sys.argv[1],quality=82)
