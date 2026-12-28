#!/bin/bash
# prob.sh <katalog> [plik listy]
D=/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c; cd /home/user/SpinalTap/.claude/worktrees/swiatlo-postaci
/home/user/bin/seki-heavy timeout 580 node tools/zdjecia/src/podglad.ts $D/${2:-zywo.json} --out $D/$1 2>&1 | tail -3; cd $D
python3 miara.py $1/koi-tyl@600,30,700,150@315,355 $1/koi-tyl@560,150,720,430@315,355 $1/klin-bok@590,50,700,190@130,200 $1/klin-bok@590,180,710,420@130,200 $1/ramen-bok@600,50,700,85@25,60 $1/ramen-bok@600,180,710,420@25,60
