cd /tmp/claude-0/s/999399459739/scratchpad/v-schody-wt2; export VITEST_MAX_WORKERS=2
g(){ /home/user/bin/seki-heavy timeout 200 pnpm exec vitest run packages/engine/test/map-ground-golden.test.ts 2>&1 | grep -E 'vertices|cut|hash|Tests|^\s+[+-]' | head -20; }
F=packages/engine/src/renderer/mapcity/steps-plan.ts; C=packages/engine/src/npr/toon-city.ts
echo "== ze zmianą"; g
sed -i '/^    cheeks(sink, p3, h, w,/d' $F; echo "== bez boków"; g
git show e0b1fd8406:$C | grep -E '^  (tread|riser): "#' > /tmp/v-schody-kol; sed -i -e 's/tread: "#8f8d83"/tread: "#77736c"/' -e 's/riser: "#727169"/riser: "#4f4b46"/' $C; echo "== bez boków, stare barwy"; g
git checkout -q -- $F $C; git status --short
echo "== dowód G-850"; pnpm -s dowod packages/engine/test/steps-norm.test.ts --files $C --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-schody/dowod850 | tail -12 | cut -c1-260
echo "== dowód G-847"; pnpm -s dowod packages/engine/test/steps-norm.test.ts --files $F --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-schody/dowod847 | tail -12 | cut -c1-260
echo "== dowód skan"; pnpm -s dowod tools/glitch-scan/test/paving-albedo.test.ts --files $C --base origin/main --out /tmp/claude-0/s/999399459739/scratchpad/v-schody/dowodskan | tail -8 | cut -c1-260
echo "== mutacje"; timeout 1500 pnpm -s mutate /tmp/claude-0/s/999399459739/scratchpad/v-schody/mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v-schody/mut | cut -c1-200 | tail -60
echo KONIEC
