S=/tmp/claude-0/s/999399459739/scratchpad; H=/home/user/bin/seki-heavy
until grep -q KONIEC-C $S/v-rz-out/gotowe; do sleep 5; done
$H timeout 600 bash -c "
(V_TR=30 V_ONLY='vcalls 27 186 2503 low' $S/v-rz-run.sh h vcalls 0/1 h-tr27) & (V_TR=30 V_ONLY='vcalls 27 186 2503 low' $S/v-rz-run.sh b vcalls 0/1 b-tr27) & wait"
cd $S/v-rz-h; for i in 1; do $H timeout 890 pnpm dowod packages/sim/test/police-turn-held.test.ts packages/sim/test/police-corner-streets.test.ts packages/sim/test/police-turn-short.test.ts --files packages/sim/src/world/police-turn.ts packages/sim/src/world/police-crew.ts packages/sim/src/systems/police-stages.ts packages/sim/src/systems/ai/steering.ts --base origin/main --out $S/v-rz-dowod > $S/v-rz-dowod.log 2>&1; done
echo KONIEC-D >> $S/v-rz-out/gotowe
