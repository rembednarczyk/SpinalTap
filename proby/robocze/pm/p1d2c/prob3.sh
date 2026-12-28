#!/bin/bash
# prob3.sh <katalog> [lista]: podgląd i lupa
D=/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c; cd /home/user/SpinalTap/.claude/worktrees/swiatlo-postaci
/home/user/bin/seki-heavy timeout 580 node tools/zdjecia/src/podglad.ts $D/${2:-zywo3.json} --out $D/$1 2>&1 | tail -${T:-2}
cd $D; python3 lupa.py p1d2c-c.png $1 $(python3 -c "import json;print(*json.load(open('${2:-zywo3.json}'))['zdjecia'][0]['kadry'])")
