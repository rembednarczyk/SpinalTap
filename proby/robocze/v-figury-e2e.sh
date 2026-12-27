S=/tmp/claude-0/s/999399459739/scratchpad
for w in v-figury v-figury-baza; do cd $S/$w; /home/user/bin/seki-heavy timeout 900 pnpm -s build > $S/$w-build.log 2>&1; echo "build $w $?"
RYNEK_OUT=$S/$w-rynek E2E_PORT=4771 pnpm -s e2e --bg --out $S/$w-e2e e2e/models.spec.ts -g "the Rynek with its people"; for i in 1 2 3 4; do pnpm -s czekaj $S/$w-e2e/e2e.json --limit 240 && break; done; cat $S/$w-rynek/rynek-modele.json; done; echo KONIEC
