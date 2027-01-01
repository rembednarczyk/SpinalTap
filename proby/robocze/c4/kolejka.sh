cd /home/user/SpinalTap/.claude/worktrees/cien-c4; C=/tmp/claude-0/s/999399459739/scratchpad/c4
while [ ! -f $C/zdj2/zdjecia.json ] && kill -0 $1 2>/dev/null; do sleep 10; done
pnpm zdjecia $C/lista3i4.json --ci --przed f09d15141 --out $C/zdj3 > $C/zdj3.log 2>&1
pnpm zdjecia $C/lista5.json --ci --przed origin/main --out $C/zdj4 > $C/zdj4.log 2>&1
