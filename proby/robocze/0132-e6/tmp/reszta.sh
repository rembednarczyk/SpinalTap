while pgrep -f "e6-kadry.tmp.ts" >/dev/null || [ -f /home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/character-preview/src/e6-kadry.tmp.ts ]; do sleep 3; done
bash /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k.sh /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/e4-bez-tops.vrm /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/kol-bt kol > /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/reszta.log 2>&1
bash /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k.sh /tmp/claude-0/s/999399459739/scratchpad/0132-e6/mori-e6.vrm /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/kol-e6 kol >> /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/reszta.log 2>&1
cd /home/user/SpinalTap/.claude/worktrees/mori-atlas
/home/user/bin/seki-heavy timeout 600 python3 -I tools/blender/garments/test/test_built.py > /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/tb.log 2>&1; echo kod $? >> /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/tb.log
sed 's/for u in 2 3/for u in 3/' /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/film.sh > /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/film3.sh; bash /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/film3.sh > /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/film3.log 2>&1
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/reszta.log
