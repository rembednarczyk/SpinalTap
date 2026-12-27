cd /home/user/SpinalTap/.claude/worktrees/plaszcz; O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
one() { /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film.ts --out $O/x2.mp4 --klatki $1 --ujecia $2 --pliki $3 --siedzisko 0.547,0.37 $4 $5 2>&1 | grep -v brakuje; }
for n in 8,9 10,11 4,5 6,7 2,3 0,1; do for f in 0 1; do one $O/klatki3 $n $f $O/kuro31.vrm=k $O/ume31.vrm=u; done; done; echo KONIEC
