S=/tmp/claude-0/s/999399459739/scratchpad; H=/home/user/bin/seki-heavy; export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
run() { w=$1; l=$2; shift 2; o=$S/v2-grzezna-out/$w-$l; mkdir -p $o; cd $S/v2-grzezna-$w; env "$@" $H timeout 850 pnpm -s sonda $P --timeout 800 --out $o > $o/log 2>&1; echo "$w $l $?" >> $S/v2-grzezna-seria.log; }
P=$S/v-grzezna-zapis.ts; for w in po main; do run $w zapis A=1; done
P=$S/v-grzezna-mars.ts
for s in 11 12; do for w in po main; do run $w none$s GZ_SEED=$s GZ_CO=3; done; done
for h in way door; do for w in po main; do run $w $h V_HER=$h GZ_SEED=13 GZ_CO=4; done; done
P=$S/v-grzezna-tlum.ts; for w in po main; do run $w tlum A=1; done
P=$S/v-grzezna-graf.ts; for w in po main; do run $w graf A=1; done
echo KONIEC >> $S/v2-grzezna-seria.log
