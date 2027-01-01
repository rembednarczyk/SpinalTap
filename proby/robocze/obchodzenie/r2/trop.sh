O=/tmp/claude-0/s/999399459739/scratchpad/obchodzenie/r2; cd /home/user/SpinalTap/.claude/worktrees/obchodzenie
cp packages/sim/src/systems/ai/round-cars.ts $O/rc-kopia.ts; python3 -I $O/dbg.py
V_K="$1" VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 200 pnpm -s sonda $O/slad.ts --no-lock --timeout 180 --out $O/$2 > $O/$2.log 2>&1
cp $O/rc-kopia.ts packages/sim/src/systems/ai/round-cars.ts
python3 -I $O/pok.py $2
