#!/bin/bash
# raz.sh <n>: w jednym miejscu kolejki: pomiar 60 i 30 kl./s, tabela ustawienia, tabela wierności, testy wysokości
cd /home/user/SpinalTap/.claude/worktrees/ruch; S=/tmp/claude-0/s/999399459739/scratchpad/ruch/seki; n=$1; export VITEST_MAX_WORKERS=2
P="pnpm exec vitest run --config tools/animations/src/porownaj/vitest.config.ts"
PORO_FPS=60 PORO_TYLKO=nowe PORO_RUCHY=bieg,chod PORO_OUT=$S/r${n}b.json $P porownaj.run > $S/r$n.a.log 2>&1
PORO_TYLKO=nowe PORO_OUT=$S/r$n.json $P porownaj.run > $S/r$n.b.log 2>&1
USTAWIENIE=1 pnpm exec vitest run tools/animations/test/ustawienie.test.ts --update=all > $S/r$n.u.log 2>&1
pnpm exec vitest run tools/animations/test/ustawienie.test.ts tools/animations/test/wysokosci.test.ts tools/animations/test/wiernosc.test.ts > $S/r$n.t.log 2>&1
echo KONIEC >> $S/r$n.t.log
