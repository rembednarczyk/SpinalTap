n=$1; export VITEST_MAX_WORKERS=2 V_MODE=szpara; cd /home/user/SpinalTap/.claude/worktrees/obchodzenie
/home/user/bin/seki-heavy timeout 400 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/v-obch-out/v-obch-a.ts --no-lock --timeout 380 --out /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/$n-a > /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/$n-a.log 2>&1
/home/user/bin/seki-heavy timeout 400 pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/v-obch-out/v-obch-c.ts --no-lock --timeout 380 --out /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/$n-c > /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/$n-c.log 2>&1
python3 -I /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/czyt.py $n > /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/$n.txt 2>&1
echo KONIEC > /tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2/$n.koniec
