N="node --experimental-transform-types --no-warnings --import ../robocze2/hook.mjs sym.mjs"
$N l80b 1339.0,1339.6,1340.2,1340.6,1341.0,1341.6 2560 $1; python3 symz.py z1.png
$N kl 1335.8,1336.5,1337.5 1600 $1; python3 symz.py z2.png; $N g30 1341,1342,1343 2560 $1; python3 symz.py z3.png; $N l10 1339.5,1341,1342 1600 $1; python3 symz.py z4.png
python3 -c "
from PIL import Image
L=[Image.open(f) for f in ('z1.png','z2.png','z3.png','z4.png')];s=Image.new('RGB',(1584,sum(i.height for i in L)));y=0
for i in L: s.paste(i,(0,y));y+=i.height
s.save('c.png')"
