S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/obejscie; export VITEST_MAX_WORKERS=2 V_MODE=korek V_N=4,6 V_SEEDS=3
for k in 1 2; do for w in baza teraz; do [ $w = baza ] && cd $S/w-obejscie-baza || cd /home/user/SpinalTap/.claude/worktrees/obejscie
/home/user/bin/seki-heavy timeout 400 pnpm -s sonda $O/obe-n.ts --no-lock --timeout 380 --out $O/korek-$w-$k > $O/korek-$w-$k.log 2>&1; done; done
export V_MODE=szpara V_A=1 V_SEEDS=3,17 V_N=1,2,3,4,5,6,7,8 V_ONLY='[[91,5,17]]'; bash $O/obe.sh k-91
unset V_A V_ONLY; export V_SEEDS=23,31,47,59 V_N=2,3,4,5,6,8; bash $O/obe.sh k-192
echo KONIEC > $O/korek.koniec
