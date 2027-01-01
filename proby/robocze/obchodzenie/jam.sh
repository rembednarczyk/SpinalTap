S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2 V_R=27 V_SEEDS=1,2 V_LV=3
W=/home/user/SpinalTap/.claude/worktrees/obchodzenie
for i in 1 2; do for w in main po; do d=$W; [ $w = main ] && d=$S/obchodzenie/main; cd $d; o=$S/obchodzenie/jam-$1-$w-$i; mkdir -p $o; uptime > $o/up; /home/user/bin/seki-heavy timeout 600 pnpm -s sonda $S/obchodzenie/obch-jam.ts --no-lock --timeout 550 --out $o > $o/log 2>&1; done; done; echo KONIEC > $S/obchodzenie/jam-$1.koniec
