S=/tmp/claude-0/s/999399459739/scratchpad
(cd $S/v2-radiowoz && ALL=1 SW="106,140;106,590;25,170;25,130;94,260" OUT=$S/v2-rad-tr.txt /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run packages/sim/test/v2-tur.test.ts > $S/v2-rad-tr.log 2>&1; echo "tr $?")
