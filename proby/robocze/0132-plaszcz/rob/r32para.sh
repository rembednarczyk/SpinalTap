# r32para.sh DIR VER shots : both figures of two shots, one browser run each
cd /home/user/SpinalTap/.claude/worktrees/plaszcz; O=/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob
for f in ${4:-0 1}; do node tools/character-preview/src/film.ts --out $O/x4.mp4 --klatki $O/$1 --ujecia $3 --pliki $f --siedzisko 0.547,0.37 $O/kuro$2.vrm=k $O/ume$2.vrm=u 2>&1 | grep -v brakuje; done
