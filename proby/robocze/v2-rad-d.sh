S=/tmp/claude-0/s/999399459739/scratchpad
two() { (cd $S/$1 && ROUTE=$3 S0=$4 LEN=$5 OUT=$S/v2-rad-$2.jsonl RUNS="$6" /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-twoway.test.ts > $S/v2-rad-$2.log 2>&1; echo "$2 $?"); }
two v2-radiowoz w70 70 200 300 "wreck:400:2:101-106;sedan:400:1:101-106"
two v2-radiowoz w114 114 100 300 "wreck:260:2:101-104;sedan:260:1:101-104"
two v2-radiowoz-base wb70 70 200 300 "wreck:400:2:101-103;sedan:400:1:101-106"
