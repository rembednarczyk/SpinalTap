S=/tmp/claude-0/s/999399459739/scratchpad; H=/tmp/claude-0/s/999399459739/scratchpad/v-radiowoz; B=/tmp/claude-0/s/999399459739/scratchpad/v-radiowoz-base
one() { (cd $1 && OUT=$S/v-radiowoz-$2.jsonl RUNS="$4" /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/$3.test.ts > $S/v-radiowoz-$2.log 2>&1; echo "$2 $?"); }
one $H edge-head v-edge x
one $B edge-base v-edge x
one $H t1-head v-traf "sedan:290:1:101-106;wreck:290:1:101-108;wreck:140:1:101-104"
one $B t1-base v-traf "sedan:290:1:101-103;wreck:290:1:101-108;wreck:140:1:101-104"
one $H t2-head v-traf "free:0:1:101-116;sedan:290:0:101-104"
one $B t2-base v-traf "free:0:1:101-116;sedan:290:0:101-104"
