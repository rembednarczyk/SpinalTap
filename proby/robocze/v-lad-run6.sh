S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
while [ ! -e $S/v-lad-5.done ]; do sleep 3; done
cd $S/v-lad-mwt; D=packages/engine/src/renderer/clips; git checkout -q -- packages/engine/src
for m in T0 T5 T1 T2 T4; do git checkout -q -- packages/engine/src
case $m in
T5) sed -i 's/setLandingRoll(rig, s.roll \&\& s.landed/setLandingRoll(rig, rig.roll === null \&\& s.roll \&\& s.landed/' $D/air-clips.ts;;
T1) sed -i 's/if (inLandingRoll(rig) \&\& !landsInRoll(rig)) return null;/if (rig.roll === null \&\& inLandingRoll(rig) \&\& !landsInRoll(rig)) return null;/' $D/cut-blow.ts;;
T2) sed -i 's/follow(s.chest, inLandingRoll(rig) ? 0/follow(s.chest, rig.roll === null \&\& inLandingRoll(rig) ? 0/' $D/upper-clips.ts;;
T4) sed -i 's/  return rollCrouch(stepRoll(rig, roll, crouch), t);/  return rollCrouch(stepRoll(rig, roll, crouch), roll === null ? t : null);/' $D/air-clips.ts;;
esac
git diff --stat -- packages/engine/src > $S/v-lad-T-$m.diff; rm -f $S/v-lad-T-$m.txt
KUCA2=1 FULL=true FPS=60 ONLY="K 0.4" SEED=12 OUTP=$S/v-lad-T-$m.txt /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/engine/test/v-lad-sim2.test.ts > $S/v-lad-T-$m.log 2>&1
KUCA2=1 FULL=true FPS=60 ONLY="K 0.7" SEED=12 OUTP=$S/v-lad-T-$m.txt /home/user/bin/seki-heavy timeout 300 pnpm exec vitest run packages/engine/test/v-lad-sim2.test.ts >> $S/v-lad-T-$m.log 2>&1
done; git checkout -q -- packages/engine/src; echo GOTOWE > $S/v-lad-6.done
