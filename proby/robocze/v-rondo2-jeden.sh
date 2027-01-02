# jeden.sh <m|k> <nazwa> <ziarna> <T> <DENS> <sceny>
S=/tmp/claude-0/s/999399459739/scratchpad; [ $1 = m ] && w=v-rondo2-main || w=v-rondo2; cd $S/$w; f=packages/sim/test/zz-v-$2-$1.test.ts; cp $S/v-rondo2-sonda.test.ts $f
SCENY="$(cat $6)" ZIARNA=$3 T=$4 DENS=$5 WYNIK=$S/v-rondo2-$2-$1.txt VITEST_MAX_WORKERS=1 timeout 880 pnpm exec vitest run $f > $S/v-rondo2-$2-$1.log 2>&1; echo "$2 $1 $?" >> $S/v-rondo2-run.txt; rm -f $f
