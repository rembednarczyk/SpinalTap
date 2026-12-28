#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/mori-cialo
S=/tmp/claude-0/s/999399459739/scratchpad; L=$S/0132-e4/dom/reczne.log; : > $L
export VITEST_MAX_WORKERS=2
g=tools/blender/garments/test; c=tools/blender/characters/test
one(){ t0=$(date +%s); /home/user/bin/seki-heavy timeout ${T:-850} python3 -I "$@" > $S/0132-e4/dom/r-$(basename $1 .py)${2:+-$2}.log 2>&1; echo "$* kod $? $(( $(date +%s)-t0 )) s: $(grep -E '^Ran|^OK|^FAILED' $S/0132-e4/dom/r-$(basename $1 .py)${2:+-$2}.log | tr '\n' ' ')" >> $L; }
one $g/test_gcard.py; one $g/test_chains.py; one $g/test_coat.py
one $c/test_collar.py; one $c/test_head.py
for f in $c/test_body_*.py; do one $f; done
for k in Corner Sewn; do one $g/test_garments.py $k; done
T=1700 one $g/test_garments.py Poses
unset SEKI_GLOWA; one $g/test_whole.py
echo KONIEC >> $L
