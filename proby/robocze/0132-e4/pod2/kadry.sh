# kadry.sh plik out zestaw
cd /home/user/SpinalTap/.claude/worktrees/mori-cialo
/home/user/bin/seki-heavy timeout 900 node tools/character-preview/src/e4-kadry.tmp.ts "$1" "$2" "$3" 2>&1 | tail -5
