cd /home/user/SpinalTap/.claude/worktrees/plaszcz; O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
while kill -0 $(cat $O/sim.pid) 2>/dev/null; do sleep 3; done
one() { for try in 1 2; do /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film.ts --out $O/x.mp4 --klatki $1 --ujecia $2 --pliki $3 $4 $5 2>&1 | grep -v brakuje; [ "$(ls $1/$(printf %02d $2)-$3 2>/dev/null | wc -l)" -gt 60 ] && break; done; }
for n in 1 7 2 8 3 9 4 10 5 11 0 6; do for f in 0 1; do one $O/klatki $n $f $O/kuro11.vrm=k $O/ume11.vrm=u; done; done
for n in 1 8 4 11; do for f in 0 1; do one $O/klatki0 $n $f $O/kuro0.vrm=k $O/ume0.vrm=u; done; done; echo KONIEC
