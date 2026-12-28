cd "$(dirname "$0")"; w=$1; shift; blender -b --factory-startup -P pod.py -- $w $@ 2>&1 | grep -i "error\|Trace\|line " ; python3 -c "
import sys;from PIL import Image
n=sys.argv[2:] or ['przod','dol','bok','twarz']; o=Image.new('RGB',(700*len(n),900))
for i,k in enumerate(n): o.paste(Image.open('g/%s-%s.png'%(sys.argv[1],k)).convert('RGB'),(i*700,0))
o.save('g/pod.jpg')" $w $@
