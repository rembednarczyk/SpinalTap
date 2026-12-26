cd /home/user/SpinalTap/.claude/worktrees/plaszcz; O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
one() { /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film.ts --out $O/x2.mp4 --klatki $1 --ujecia $2 --pliki $3 --siedzisko 0.547,0.37 $4 $5 2>&1 | grep -v brakuje; }
for n in 6,7 8,9 4,5 10,11 2,3 0,1; do for f in 0 1; do one $O/klatki2 $n $f $O/kuro23.vrm=k $O/ume23.vrm=u; done; done; echo KONIEC
