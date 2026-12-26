# sz.sh N CLIPFRAMES... : poses of N, numbers, picture p1.png of both
O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd $O; n=$1; shift
bash p.sh kuro$n ume$n | grep -E "FAIL|Error"; for w in kuro ume; do python3 -I miary.py $w$n > m-$w$n.txt 2>&1 & python3 -I par.py p-$w.png $w$n wzor8 ${T:-0,90,180} "$@" & done; wait
cat m-kuro$n.txt m-ume$n.txt | grep -E "KUC.*65|SIAD|szarp|bieg ruch" | cut -c1-230
python3 -c "
from PIL import Image
a,b=[Image.open(f'$O/p-{w}.png') for w in('kuro','ume')]; im=Image.new('RGB',(a.width,a.height+b.height)); im.paste(a); im.paste(b,(0,a.height)); im.resize((im.width*3//4,im.height*3//4)).save('$O/p1.png')"
