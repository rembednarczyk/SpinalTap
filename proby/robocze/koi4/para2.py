import sys
from PIL import Image, ImageChops
K='/tmp/claude-0/s/999399459739/scratchpad/koi4/'
W='/home/user/SpinalTap/.claude/worktrees/koi/e2e/__snapshots__/npr-perf.spec.ts/'
rows=[]
for n in ['reference-m0','nadbudowy-2077']:
    a=Image.open(K+'glowny/'+n+'.png').convert('RGB'); b=Image.open(W+n+'.png').convert('RGB')
    d=ImageChops.difference(a,b).convert('L').point(lambda v:255-min(255,v*3)).convert('RGB')
    px=list(ImageChops.difference(a,b).convert('L').getdata()); print(n,a.size,sum(v>25 for v in px)/len(px))
    rows.append([a,b,d])
w=800;h=int(rows[0][0].size[1]*w/rows[0][0].size[0])
im=Image.new('RGB',(w*2,h*3))
for i,r in enumerate(rows):
    pass
def put(x,c,r): im.paste(x.resize((w,h)),(c*w,r*h))
put(rows[0][0],0,0);put(rows[0][1],1,0);put(rows[1][0],0,1);put(rows[1][1],1,1);put(rows[0][2],0,2);put(rows[1][2],1,2)
im.save(K+'para-main.png')
