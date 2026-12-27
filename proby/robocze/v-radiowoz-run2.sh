S=/tmp/claude-0/s/999399459739/scratchpad; H=/tmp/claude-0/s/999399459739/scratchpad/v-radiowoz; B=/tmp/claude-0/s/999399459739/scratchpad/v-radiowoz-base
one() { (cd $1 && STAY=1 OUT=$S/v-radiowoz-$2.jsonl RUNS="$4" /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/$3.test.ts > $S/v-radiowoz-$2.log 2>&1; echo "$2 $?"); }
one $H t3-head v-traf "wreck:290:1:101-108;wreck:218:1:101-106"
one $B t3-base v-traf "wreck:290:1:101-108;wreck:218:1:101-106"
one $H t4-head v-traf "sedan:290:0:105-116;sedan:215:1:101-104"
one $B t4-base v-traf "sedan:290:0:105-116"
