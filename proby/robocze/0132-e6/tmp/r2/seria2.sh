S6=/tmp/claude-0/s/999399459739/scratchpad/0132-e6; R=$S6/tmp/r2
bash $S6/tmp/k.sh $S6/mori-e6.vrm $R/po a1 a2 > $R/po.log 2>&1
E6_SPEC='{"dress":{"top":"#8a2f2f"}}' bash $S6/tmp/k.sh $S6/mori-e6.vrm $R/top nowe > $R/top.log 2>&1
(cd /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp; /home/user/bin/seki-heavy timeout 600 node klinika.mjs dist-e6 /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/r2/kl-e6 960x720 > /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/r2/kl.log 2>&1)
cd /home/user/SpinalTap/.claude/worktrees/mori-atlas
/home/user/bin/seki-heavy timeout 300 pnpm podglad:postac /tmp/claude-0/s/999399459739/scratchpad/0132-e6/mori-e6.vrm --out /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/r2/miny --arkusze miny > /tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/r2/miny.log 2>&1
for u in 2 3; do /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film.ts --out $S6/chod.mp4 --klatki $S6/tmp/klatki --ujecia $u --pliki 1 $S6/../0132-e4/mori-po.vrm="po E4" $S6/mori-e6.vrm="po E6"; done > $R/film.log 2>&1
echo k > $R/seria2.koniec
