cd /home/user/SpinalTap/.claude/worktrees/plaszcz; O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
one() { /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film.ts --out $O/x.mp4 --klatki $1 --ujecia $2 --pliki $3 $4 $5 2>&1 | grep -v brakuje; }
while kill -0 14976 2>/dev/null; do sleep 2; done
for n in 2,3 4,5 6,7 8,9 10,11 0,1; do for f in 0 1; do one $O/klatki $n $f $O/kuro11.vrm=k $O/ume11.vrm=u; done; done
for n in 2,3 8,9; do for f in 0 1; do one $O/klatki0 $n $f $O/kuro0.vrm=k $O/ume0.vrm=u; done; done; echo KONIEC
