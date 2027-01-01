S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; C=packages/engine/src/renderer/clips
while ! grep -q STOP2-GOTOWE $S/v-prz2/stop2.log; do sleep 4; done
cd $S/v-przewrot-po2
# A: poprawka próbna
sed -i 's/const stops = calm === Infinity/const stops = !landsInRoll(rig) \&\& calm === Infinity/' $C/cut-blow.ts
rm -f $S/v-prz2/stop-fix.txt; ONLY=po OUTP=$S/v-prz2/stop-fix.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-stop.test.ts packages/engine/test/roll-landing.test.ts 2>&1 | tail -n 12
rm -f $S/v-prz2/land-fix.txt; OUTP=$S/v-prz2/land-fix.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-land.test.ts 2>&1 | tail -n 4
git checkout -- $C/cut-blow.ts
# B: runda 1
for f in air-clips cut-blow roll-at; do git show 6231a94e1:$C/$f.ts > $C/$f.ts; done
rm -f $S/v-prz2/stop-r1.txt; ONLY=STOP OUTP=$S/v-prz2/stop-r1.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/engine/test/v-stop.test.ts 2>&1 | tail -n 4
git checkout -- $C; echo WER-GOTOWE
