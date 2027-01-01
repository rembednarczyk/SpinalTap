S=/tmp/claude-0/s/999399459739/scratchpad; W=/home/user/SpinalTap/.claude/worktrees/ladowanie; cd $W; rm -f $S/ladowanie-f2.done
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/engine/test/roll-landing.test.ts --reporter=verbose > $S/ladowanie-rl2.log 2>&1
bash $S/ladowanie-vdt.sh $W $S/ladowanie-vdt-po.txt
bash $S/ladowanie-unik.sh $W $S/ladowanie-unik-po.txt
echo > $S/ladowanie-f2.done
