import sys
from PIL import Image
n=sys.argv[2:];o=Image.new('RGB',(1290*2,730*((len(n)+1)//2)))
for i,x in enumerate(n):o.paste(Image.open('../kadry3/%s.png'%x).convert('RGB').resize((1280,720),1),(i%2*1290,i//2*730))
o.save(sys.argv[1])
