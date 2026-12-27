cd /home/user/SpinalTap/.claude/worktrees/plaszcz; O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
one() { /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film.ts --out $O/x4.mp4 --klatki $1 --ujecia $2 --pliki $3 --siedzisko 0.547,0.37 $4 $5 2>&1 | grep -v brakuje; }
for n in ${N:-10,11 6,7 12,13 14,15 2,3 4,5 8,9 0,1}; do for f in 0 1; do one $O/klatki4 $n $f $O/kuro$V.vrm=k $O/ume$V.vrm=u; done; done
for n in ${B:-12,13 14,15}; do for f in 0 1; do one $O/klatki3 $n $f $O/kuro31.vrm=k $O/ume31.vrm=u; done; done; echo KONIEC
