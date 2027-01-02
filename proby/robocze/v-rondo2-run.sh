# v-rondo2-run.sh <nazwa> <ziarna> <T> <DENS> <sceny.json>: main i gałąź po kolei
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for p in "v-rondo2-main m" "v-rondo2 k"; do set -- $p "$@"; w=$1; q=$2; shift 2
cd $S/$w; f=packages/sim/test/zz-v-$1-$q.test.ts; cp $S/v-rondo2-sonda.test.ts $f
SCENY="$(cat $5)" ZIARNA=$2 T=$3 DENS=$4 WYNIK=$S/v-rondo2-$1-$q.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run $f > $S/v-rondo2-$1-$q.log 2>&1; echo "$1 $q $?" >> $S/v-rondo2-run.txt; rm -f $f; done
