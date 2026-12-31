export VITEST_MAX_WORKERS=2
cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy
V_RE='krakowskie-0-0.8|Jezuicka|Archidiak' V_SEEDS=7,8 V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/jazda-a.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/sim/test/zz-jazda.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/jazda-a.log 2>&1
V_RE='krakowskie-0-0.8|Jezuicka|Archidiak' V_NOT=1 V_SEEDS=11,12 V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/jazda-b.txt /home/user/bin/seki-heavy timeout 890 pnpm exec vitest run packages/sim/test/zz-jazda.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/jazda-b.log 2>&1
source /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/bieg2.sh
cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy
/home/user/bin/seki-heavy timeout 800 bash -c 'pnpm dowod packages/sim/test/van-people.test.ts --files packages/sim/src/systems/ai/passerby-walk.ts packages/sim/src/systems/traffic-yield.ts packages/sim/src/content/crowd-seats.ts packages/sim/src/content/activity-spots.ts --base origin/main --no-lock --out /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/dowod-2283; pnpm dowod packages/sim/test/van-round-player.test.ts --files packages/sim/src/systems/traffic-drive.ts packages/sim/src/systems/traffic-wrecks.ts --base origin/main --no-lock --out /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/dowod-2285' > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/dowod.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy
V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/koszt.txt /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/sim/test/zz-koszt.test.ts packages/sim/test/zz-miejsca.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/koszt.log 2>&1
cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-baza
for wariant in "packages/sim/src/content/crowd-seats.ts packages/sim/src/content/activity-spots.ts" "packages/sim/src/systems packages/sim/src/world"; do
git checkout -q f820d77be -- packages/sim/test/__snapshots__/traffic-golden.test.ts.snap $wariant
echo "== baza + $wariant" >> /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/zlote.log
/home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/sim/test/traffic-golden.test.ts -t "ramp" >> /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/zlote.log 2>&1
git reset -q --hard 57935cbf2
done
cd /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-baza
V_TAG=PRZED V_OUT=/tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/grodzka0.txt /home/user/bin/seki-heavy timeout 400 pnpm exec vitest run packages/sim/test/zz-grodzka.test.ts > /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/grodzka0.log 2>&1
source /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/bieg3.sh; touch /tmp/claude-0/s/999399459739/scratchpad/v-dostawy-wyn/koniec
