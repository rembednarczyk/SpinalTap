S=/tmp/claude-0/s/999399459739/scratchpad
for w in v-grzezna v-grzezna-main v-grzezna v-grzezna-main; do cd $S/$w; pnpm -s sonda $S/v-grzezna-graf.ts --timeout 600 --out $S/$w-out; python3 -I -c "import json;print(json.load(open('$S/$w-out/v-grzezna-graf.json')))"; done
for s in 4 5; do for w in v-grzezna v-grzezna-main; do cd $S/$w; mkdir -p $S/$w-out/none$s; GZ_SEED=$s GZ_CO=2 pnpm -s sonda $S/v-grzezna-mars.ts --timeout 800 --out $S/$w-out/none$s; done; done
for h in way door; do for w in v-grzezna v-grzezna-main; do cd $S/$w; mkdir -p $S/$w-out/$h; V_HER=$h GZ_SEED=6 GZ_CO=3 pnpm -s sonda $S/v-grzezna-mars.ts --timeout 800 --out $S/$w-out/$h; done; done
echo KONIEC
