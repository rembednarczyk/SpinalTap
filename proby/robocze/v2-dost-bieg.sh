export VITEST_MAX_WORKERS=2 V_RE='Krakowskie|Jezuicka|Grodzka|Archidiak|Rynek|Podwale|Zielona|Plac Litewski'
cd /tmp/claude-0/s/999399459739/scratchpad/v2-dost; V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v2-dost-para-po.txt timeout 420 pnpm exec vitest run packages/sim/test/zz-v2para.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-dost-para-po.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v2-dost-baza; V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v2-dost-para-przed.txt timeout 420 pnpm exec vitest run packages/sim/test/zz-v2para.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v2-dost-para-przed.log 2>&1
echo KONIEC >> /tmp/claude-0/s/999399459739/scratchpad/v2-dost-para-przed.log
