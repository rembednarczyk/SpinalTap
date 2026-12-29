# usage: strips.sh <prefix> <who csv>
O=/tmp/claude-0/s/999399459739/scratchpad/stopy; cd /home/user/SpinalTap/.claude/worktrees/stopy
WHO=$2 OUT=$O/$1 FR=${FW:-4,8,20,28,32,36,40,44,48,52,56,60,68,76,84,88} timeout 110 pnpm exec vitest run packages/engine/test/zz-strip.test.ts 2>&1 | grep -E "Error|Tests"
WHO=$2 WAY=down FR=${FD:-44,50,56,62,70,80,88,94,98,102,106,110,114,120,140,149} OUT=$O/$1 timeout 110 pnpm exec vitest run packages/engine/test/zz-strip.test.ts 2>&1 | grep -E "Error|Tests"
python3 -I - $1 $2 <<'P'
import sys
from PIL import Image
O="/tmp/claude-0/s/999399459739/scratchpad/stopy/"
ims=[Image.open(f"{O}{sys.argv[1]}-{n}-{w}.ppm") for n in sys.argv[2].split(",") for w in ("wake","down")]
o=Image.new("RGB",(ims[0].width,sum(i.height for i in ims)));y=0
for i in ims:o.paste(i,(0,y));y+=i.height
o.resize((1500,int(o.height*1500/o.width))).save(f"{O}{sys.argv[1]}.png")
P
