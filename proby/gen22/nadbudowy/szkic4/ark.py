import sys
from PIL import Image
n=sys.argv[2:];o=Image.new('RGB',(1010*2,570*((len(n)+1)//2)))
for i,x in enumerate(n):o.paste(Image.open('../kadry4/%s.png'%x).convert('RGB').resize((1000,562),1),(i%2*1010,i//2*570))
o.save(sys.argv[1])
