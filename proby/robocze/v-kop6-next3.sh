S=/tmp/claude-0/s/999399459739/scratchpad
while ! grep -q KONIEC-NEXT2 $S/v-kop6-next2.log; do sleep 3; done
cd $S/v-kop6-HEAD; P=packages/engine/src/renderer/clips
/home/user/bin/seki-heavy timeout 800 node tools/dowod/src/dowod.ts packages/engine/test/roll-landing.test.ts --files $P/air-clips.ts $P/full-pose.ts $P/move-clips.ts $P/roll-at.ts --base 54de6dc8b --out $S/v-kop6-dowod > $S/v-kop6-dowod.log 2>&1
echo KONIEC-NEXT3
