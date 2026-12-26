import sys
from PIL import Image
# siatka: out szer kol plik...
out,w,k=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);f=sys.argv[4:]
im=[Image.open(p).convert('RGB') for p in f];im=[i.resize((w,round(i.height*w/i.width)),3) for i in im];h=max(i.height for i in im)
q=Image.new('RGB',(w*k,h*((len(im)+k-1)//k)))
for n,i in enumerate(im):q.paste(i,(n%k*w,n//k*h))
q.save(out)
