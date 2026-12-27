S=/tmp/claude-0/s/999399459739/scratchpad
rm -f $S/v2-rad-e2*.txt $S/v2-rad-ebase*.txt
(cd $S/v2-radiowoz && PART=2 OUT=$S/v2-rad-e2.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-edge.test.ts > $S/v2-rad-e2.log 2>&1; echo "e2 $?")
(cd $S/v2-radiowoz-base && PARK=1 PART=2 OUT=$S/v2-rad-ebasep.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-edge.test.ts > $S/v2-rad-ebasep.log 2>&1; echo "ebasep $?")
(cd $S/v2-radiowoz-base && OUT=$S/v2-rad-ebase.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-edge.test.ts > $S/v2-rad-ebase.log 2>&1; echo "ebase $?")
(cd $S/v2-radiowoz && SW="94,226;94,260" OUT=$S/v2-rad-tur.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-tur.test.ts > $S/v2-rad-tur.log 2>&1; echo "tur $?")
