# p1d2b2-a.py <katalog>: 6 kadrów podglądu na jednym obrazku
import sys
from PIL import Image
P='/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2b/pod/'+sys.argv[1]+'/'
o=Image.new('RGB',(1920,1620))
for i,n in enumerate('zdobienia mega prog klin koi zach'.split()): o.paste(Image.open(P+n+'.png').convert('RGB').resize((960,540),1),(i%2*960,i//2*540))
o.save(P+'a.jpg',quality=88)
