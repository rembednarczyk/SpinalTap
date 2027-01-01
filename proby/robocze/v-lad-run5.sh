S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; cd $S/v-lad-mwt; C=packages/engine/src/renderer/clips/cut-blow.ts
for m in baza 437 448; do git checkout -q -- $C
[ $m = 437 ] && sed -i 's/armsBy: begun \&\& calm < Infinity ? readyIn(sw, quick)/armsBy: begun \&\& calm < Infinity ? readyIn(sw, !quick)/' $C
[ $m = 448 ] && sed -i 's/s.full = calmLeft(rig) > 0 || landingRollAt(rig) !== null ?/s.full = landingRollAt(rig) !== null ?/' $C
git diff --stat > $S/v-lad-dwa-$m.diff; rm -f $S/v-lad-dwa-$m.txt; OUTP=$S/v-lad-dwa-$m.txt /home/user/bin/seki-heavy timeout 500 pnpm exec vitest run packages/engine/test/v-lad-dwa.test.ts > $S/v-lad-dwa-$m.log 2>&1; done; echo GOTOWE > $S/v-lad-5.done
