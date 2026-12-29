S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
one() { cd $S/$1; W=$1; r() { rm -f $S/v5b/$1-$W.txt; V_AT="$2" V_SEED=$3 V_OUT=$S/v5b/$1-$W.txt timeout 200 pnpm exec vitest run packages/sim/test/zz-v5-put.test.ts > $S/v5b/$1-$W.log 2>&1; echo "$1 $W rc $? $(date +%T)" >> $S/v5b/done.txt; }
export V_KATY=0,60,120,180,240,300 V_ODL=2.2,3.2 V_R=14,1.5
r p996 '[82,20,-15,996,591]' 2101; r p143 '[9,20,-15,143,-98]' 2203; r p304 '[118,20,-15,-304,-226]' 2101; r p670 '[60,20,-15,670,160]' 2203; r p177 '[27,186,70,-177,229]' 2417; r p319 '[105,235,170,319,297]' 2609
}
one v-rad5b & one v-rad5b-base & wait; echo koniec2 >> $S/v5b/done.txt
