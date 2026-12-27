# vis.sh N turns clip:frames... -> p1.png
O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd $O; n=$1; t=$2; shift 2
for w in kuro ume; do python3 -I par.py p-$w.png $w$n wzor9 $t "$@" & done; wait; python3 -c "
from PIL import Image
a,b=[Image.open(f'p-{w}.png') for w in('kuro','ume')]; im=Image.new('RGB',(a.width,a.height+b.height)); im.paste(a); im.paste(b,(0,a.height)); im.save('p1.png'); print(im.size)"
