# obe.sh <nazwa> [env...]: bieg sondy; slad przez V_TR, sceny przez V_ONLY
S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/obejscie; export VITEST_MAX_WORKERS=2
cd /home/user/SpinalTap/.claude/worktrees/obejscie
/home/user/bin/seki-heavy timeout 620 pnpm -s sonda $O/${2:-obe-n.ts} --no-lock --timeout 600 --out $O/$1 > $O/$1.log 2>&1; echo "kod $?" >> $O/$1.log
