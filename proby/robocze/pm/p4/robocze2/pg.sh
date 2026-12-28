cd "$(dirname "$0")"; blender -b --factory-startup -P podglad_g.py 2>&1 | grep -i "error\|Trace" ; python3 -c "
from PIL import Image
o=Image.new('RGB',(2100,800))
for i,n in enumerate('abc'): o.paste(Image.open('g/p%s.png'%n).convert('RGB'),(i*700,0))
o.save('g/p.jpg')"
