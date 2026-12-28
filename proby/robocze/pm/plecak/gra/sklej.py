import sys
from PIL import Image
o,kol,szer,*f=sys.argv[1:]; kol=int(kol); szer=int(szer); a=[]
for x in f:
    i=Image.open(x).convert('RGB'); a.append(i.resize((szer,i.height*szer//i.width),3))
h=max(i.height for i in a); w=Image.new('RGB',(szer*kol,h*-(-len(a)//kol)))
for n,i in enumerate(a): w.paste(i,(n%kol*szer,n//kol*h))
w.save(o)
