cd /home/user/SpinalTap/.claude/worktrees/obchodzenie; export VITEST_MAX_WORKERS=2
for m in "" 1; do
V_MODE=szpara V_SEEDS=2,7,13 V_N=2,4,6,8 R2_MAIN=$m /home/user/bin/seki-heavy timeout 400 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/v-obch-out/v-obch-a.ts --no-lock --timeout 380 --out /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/inne$m-a > /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/inne$m.log 2>&1
V_MODE=korek V_SEEDS=1,5 V_N=4,6 R2_MAIN=$m /home/user/bin/seki-heavy timeout 600 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/v-obch-out/v-obch-a.ts --no-lock --timeout 580 --out /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/korek$m-a > /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/korek$m.log 2>&1
done; echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/inne.koniec
