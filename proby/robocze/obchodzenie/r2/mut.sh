cd /home/user/SpinalTap/.claude/worktrees/obchodzenie; export VITEST_MAX_WORKERS=2
timeout 1500 pnpm -s mutate --auto-progi --base 4bdb3edb8 --testy packages/sim/test/round-cars.test.ts packages/sim/test/strike-between-cars.test.ts --out /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/mprogi > /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/mprogi.log 2>&1
timeout 3600 pnpm -s mutate --auto-linie --base 4bdb3edb8 --testy packages/sim/test/round-cars.test.ts packages/sim/test/strike-between-cars.test.ts --max 80 --no-baseline --out /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/mlinie > /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/mlinie.log 2>&1
echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/mut.koniec
