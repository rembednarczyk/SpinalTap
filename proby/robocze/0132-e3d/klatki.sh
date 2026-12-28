# klatki filmu: klatki.sh <postać> <ujęcia>; każde wejście do kolejki to jedna postać i najwyżej 6 ujęć
cd /home/user/SpinalTap/.claude/worktrees/tkanki; O=/tmp/claude-0/s/999399459739/scratchpad/0132-e3d
for w in bez z; do /home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/film.ts --zestaw cialo --out $O/film/$1-$w.mp4 --klatki $O/film/kl-$1-$w --ujecia $2 $O/film/$1-$w.vrm=$1 2>&1 | grep -v brakuje; done
