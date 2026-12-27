S=/tmp/claude-0/s/999399459739/scratchpad
one() { (cd $S/$1 && OUT=$S/v2-rad-$2.jsonl RUNS="$3" /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-traf.test.ts > $S/v2-rad-$2.log 2>&1; echo "$2 $?"); }
one v2-radiowoz h1 "wreck:290:2:201-206;sedan:290:1:201-206"
one v2-radiowoz-base b1 "wreck:290:2:201-206;sedan:290:1:201-206"
one v2-radiowoz h2 "free:0:1:201-210;wreck:192:2:201-204;sedan:192:1:201-204;sedan:140:1:201-204;wreck:250:2:201-204"
one v2-radiowoz-base b2 "free:0:1:201-210;wreck:192:2:201-204;sedan:192:1:201-204;sedan:140:1:201-204;wreck:250:2:201-204"
