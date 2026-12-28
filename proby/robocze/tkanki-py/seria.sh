#!/bin/bash
# testy Pythona brył po kolei, każdy osobnym wejściem do kolejki
cd /home/user/SpinalTap/.claude/worktrees/tkanki; O=/tmp/claude-0/s/999399459739/scratchpad/tkanki-py; export VITEST_MAX_WORKERS=2
while read -r t a; do n=$(basename $t)$a; s=$(date +%s)
/home/user/bin/seki-heavy timeout 870 python3 -I tools/blender/$t.py $a > $O/$n.log 2>&1 < /dev/null; rc=$?
echo "$n rc=$rc $(( $(date +%s)-s ))s $(tail -4 $O/$n.log | tr '\n' ' ')" >> $O/wyniki.txt; done <<'L'
characters/test/test_body_file
characters/test/test_body_wear
characters/test/test_body_ends
characters/test/test_body_head
characters/test/test_collar
garments/test/test_built
garments/test/test_whole
garments/test/test_chains
garments/test/test_coat
garments/test/test_wzor Settings
garments/test/test_wzor Measures
garments/test/test_garments Corner
garments/test/test_garments Sewn
garments/test/test_garments Poses
characters/test/test_body_poses
characters/test/test_body_end_poses
L
echo KONIEC >> $O/wyniki.txt
