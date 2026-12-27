cd /home/user/SpinalTap/.claude/worktrees/plaszcz; O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
one() { /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film.ts --out $O/x2.mp4 --klatki $1 --ujecia $2 --pliki $3 --siedzisko 0.547,0.37 $4 $5 2>&1 | grep -v brakuje; }
for n in $N; do for f in $F; do one $O/$K $n $f $O/kuro$V.vrm=k $O/ume$V.vrm=u; done; done; echo KONIEC
