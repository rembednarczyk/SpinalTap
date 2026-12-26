D=/tmp/claude-0/s/999399459739/scratchpad/e3f3; cd /home/user/SpinalTap/.claude/worktrees/gen-fartuch
for k in 1 2 3 4 5; do SEKI_POZY_KROKI=$D/kroki.json bash $D/pozy.sh $D/pozy/ost $k $D/mori/n8.vrm; python3 -I $D/widac.py $k 1 siad,kucanie ost:$D/mori/n8.vrm; done; echo KONIEC
