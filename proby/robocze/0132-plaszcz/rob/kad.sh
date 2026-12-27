# kad.sh N TAG 'json' : at most 6 pictures of both figures -> p1.png
O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob; cd /home/user/SpinalTap/.claude/worktrees/plaszcz
rm -f $O/kad-*.jpg
for w in ${WHO:-kuro ume}; do h=$([ $w = kuro ] && echo 0.547 || echo 0.37); SEAT=$h /home/user/bin/seki-heavy timeout 560 node $O/kadr.ts $O/$w$1.vrm $O/kad-$w- "$2" 2>&1 | grep -v "^\[\]" ; done
python3 - <<'P'
import glob,re
from PIL import Image
O='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'
r=[]
for w in ('kuro','ume'):
    f=sorted(glob.glob(O+f'kad-{w}-*.jpg'),key=lambda x:int(re.search(r'-(\d+)\.jpg',x)[1])); 
    if f: r.append([Image.open(x) for x in f])
W=max(sum(i.width for i in x) for x in r); H=[max(i.height for i in x) for x in r]; im=Image.new('RGB',(W,sum(H))); y=0
for x,h in zip(r,H):
    X=0
    for i in x: im.paste(i,(X,y)); X+=i.width
    y+=h
im.save(O+'p1.png'); print(im.size)
P
