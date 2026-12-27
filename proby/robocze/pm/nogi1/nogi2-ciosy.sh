P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; cd /home/user/SpinalTap/.claude/worktrees/nogi
SONDA_OUT=$P/cios2$1.txt VITEST_MAX_WORKERS=2 timeout 300 pnpm exec vitest run packages/engine/test/nogi2-cios.test.ts 2>&1 | grep -E "Tests|rror"
bash $P/sonda.sh $P/sonda2$1.txt -t "ciosy|losowo" >/dev/null
