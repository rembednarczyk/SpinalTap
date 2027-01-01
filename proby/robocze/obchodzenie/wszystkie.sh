# partie testów: wynik do partia-N.log
cd /home/user/SpinalTap/.claude/worktrees/obchodzenie; S=/tmp/claude-0/s/999399459739/scratchpad/obchodzenie; export VITEST_MAX_WORKERS=2; rm -f $S/partia-*.log $S/partie.koniec
cd packages/sim/test; ls police-*.test.ts flight-chase*.test.ts crowd-*.test.ts baked-terrain*.test.ts round-cars.test.ts strike-between-cars.test.ts vehicle-exit-prompt.test.ts near-ahead.test.ts push-player*.test.ts save-load-stuck-walk.test.ts 2>/dev/null | sed 's#^#packages/sim/test/#' > $S/lista.txt; cd ../../..; split -n l/5 -d $S/lista.txt $S/partia-l
for n in 00 01 02 03 04; do /home/user/bin/seki-heavy timeout 880 pnpm exec vitest run $(cat $S/partia-l$n) > $S/partia-$n.log 2>&1; echo "$n $?" >> $S/partie.status; done; echo KONIEC > $S/partie.koniec
