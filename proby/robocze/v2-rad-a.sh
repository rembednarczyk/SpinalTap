S=/tmp/claude-0/s/999399459739/scratchpad
rm -f $S/v2-rad-edge.txt $S/v2-rad-sweep.txt $S/v2-rad-swbase.txt
cp $S/v2-radiowoz/packages/sim/test/v2-scene.ts $S/v2-radiowoz/packages/sim/test/v2-edge.test.ts $S/v2-radiowoz/packages/sim/test/v2-sweep.test.ts $S/v2-radiowoz-base/packages/sim/test/
(cd $S/v2-radiowoz && OUT=$S/v2-rad-edge.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-edge.test.ts > $S/v2-rad-edge.log 2>&1; echo "edge $?")
(cd $S/v2-radiowoz && KINDS=none,wreck SW="94,90,430,34;70,100,1500,100;78,100,650,60;57,100,850,80;50,100,640,80;106,90,600,50;34,90,500,60;111,90,340,50;25,90,280,40" OUT=$S/v2-rad-sweep.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-sweep.test.ts > $S/v2-rad-sweep.log 2>&1; echo "sweep $?")
S=/tmp/claude-0/s/999399459739/scratchpad
one() { (cd $S/$1 && OUT=$S/v2-rad-$2.jsonl RUNS="$3" /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-traf.test.ts > $S/v2-rad-$2.log 2>&1; echo "$2 $?"); }
one v2-radiowoz h1 "wreck:290:2:201-206;sedan:290:1:201-206"
one v2-radiowoz-base b1 "wreck:290:2:201-206;sedan:290:1:201-206"
one v2-radiowoz h2 "free:0:1:201-210;wreck:192:2:201-204;sedan:192:1:201-204;sedan:140:1:201-204;wreck:250:2:201-204"
one v2-radiowoz-base b2 "free:0:1:201-210;wreck:192:2:201-204;sedan:192:1:201-204;sedan:140:1:201-204;wreck:250:2:201-204"
