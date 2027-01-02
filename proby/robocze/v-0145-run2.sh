S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-0145-5a-wt
export VITEST_MAX_WORKERS=2 GATES_TSC_JOBS=2
H="/home/user/bin/seki-heavy timeout 900 pnpm exec vitest run"
$H packages/engine/test/fists-stance.test.ts > ../v-0145-fists-nowe.log 2>&1
V_WHO=seki V_FPS=60,30 V_OUT=$S/v-0145-nowe.json $H packages/engine/test/v-0145-sonda.test.ts
V_WHO=uzbrojona,straznik V_FPS=60 V_OUT=$S/v-0145-nowe-b.json $H packages/engine/test/v-0145-sonda.test.ts
echo NOWE-GOTOWE
git checkout -q 5498762c2 -- packages/engine/src
for f in $(git diff --name-only --diff-filter=A 5498762c2 ed3ea2cfa -- packages/engine/src); do mv $f $S/v-0145-odlozone-$(basename $f); git rm -q --cached $f 2>/dev/null; done
$H packages/engine/test/fists-stance.test.ts > ../v-0145-fists-main.log 2>&1
V_WHO=seki V_FPS=60,30 V_OUT=$S/v-0145-main.json $H packages/engine/test/v-0145-sonda.test.ts
V_WHO=uzbrojona,straznik V_FPS=60 V_OUT=$S/v-0145-main-b.json $H packages/engine/test/v-0145-sonda.test.ts
git checkout -q ed3ea2cfa -- packages/engine/src; git reset -q; rm -f $S/v-0145-odlozone-*
git status --short
echo KONIEC
