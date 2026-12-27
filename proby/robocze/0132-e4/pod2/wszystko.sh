cd /home/user/SpinalTap/.claude/worktrees/mori-cialo
for s in proba buty dlonie2 ruch stanie szyja; do bash /tmp/claude-0/s/999399459739/scratchpad/0132-e4/pod2/kadry.sh /tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-po.vrm /tmp/claude-0/s/999399459739/scratchpad/0132-e4/pod2/po-$s.png $s; done
for p in 0,1 2,3 4,5; do /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/e4-film.tmp.ts /tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-po.vrm /tmp/claude-0/s/999399459739/scratchpad/0132-e4/pod2/film-po $p; done
/home/user/bin/seki-heavy timeout 300 pnpm podglad:postac /tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-po.vrm --out /tmp/claude-0/s/999399459739/scratchpad/0132-e4/pod2/raport --arkusze porownanie --dzis /tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-przed.vrm > /tmp/claude-0/s/999399459739/scratchpad/0132-e4/pod2/raport.log 2>&1
echo KONIEC
