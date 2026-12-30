S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/zdobienia; C=/home/user/SpinalTap/.claude/worktrees/narzedzie/tools/zdjecia/src/cli.ts
node $C $S/p3a3c-zdj.json --ci --ref 217e7c36a --przed a8fdf57a8 --out $S/p3a3c-zdj1 > $S/p3a3c-zdj1.log 2>&1; echo "KONIEC $?" >> $S/p3a3c-zdj1.log
node $C $S/p3a3c-szum.json --ci --ref a8fdf57a8 --przed a8fdf57a8 --out $S/p3a3c-szum > $S/p3a3c-szum.log 2>&1; echo "KONIEC $?" >> $S/p3a3c-szum.log
