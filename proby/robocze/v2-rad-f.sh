S=/tmp/claude-0/s/999399459739/scratchpad
rm -f $S/v2-rad-body-*.txt
(cd $S/v2-radiowoz && OUT=$S/v2-rad-body-head.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-body.test.ts > $S/v2-rad-body-head.log 2>&1; echo "bh $?")
(cd $S/v2-radiowoz-base && OUT=$S/v2-rad-body-base.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-body.test.ts > $S/v2-rad-body-base.log 2>&1; echo "bb $?")
