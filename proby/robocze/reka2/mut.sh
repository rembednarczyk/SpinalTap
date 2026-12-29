R=/tmp/claude-0/s/999399459739/scratchpad/reka2; cd /home/user/SpinalTap/.claude/worktrees/reka2
node tools/dowod/src/mutate.ts docs/mutacje/reka-zabitego.json --auto-linie --auto-progi --base origin/main --ci --out $R/mut2 > $R/mut2.log 2>&1
node tools/dowod/src/mutate.ts docs/mutacje/reka-lezacego.json --ci --out $R/mut3 > $R/mut3.log 2>&1
