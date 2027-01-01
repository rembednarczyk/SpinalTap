R=/tmp/claude-0/s/999399459739/scratchpad/rondo; cd $R/main; rm -f packages/sim/test/zz-rondo-wyl.test.ts; cp -r packages/sim/src $R/src-main.bak; rm -rf packages/sim/src; cp -r $R/exp/packages/sim/src packages/sim/src
sed -i 's/^export const entriesOf = (route: number): readonly Entry\[\] => {/&\n  if ((globalThis as any).OFF) return [];/' packages/sim/src/systems/traffic-round-entries.ts
sed -i 's/^  const landed: Vehicle = /  if ((globalThis as any).OFF) return true;\n&/' packages/sim/src/systems/traffic-spawn.ts
sed 's/  let pairs = new Set/  (globalThis as any).OFF = false; let pairs = new Set/; s/{ sim.step(); const vs/{ if (t === 45 * 60) (globalThis as any).OFF = true; sim.step(); const vs/' $R/zz-rondo-pomiar.test.ts > packages/sim/test/zz-rondo-wyl.test.ts
SEKI=704,348 P=704,348 ZIARNA=22 CZAS=50 RAD=60 WYNIK=$R/wyl22.txt VITEST_MAX_WORKERS=1 timeout 500 pnpm exec vitest run packages/sim/test/zz-rondo-wyl.test.ts > $R/wyl.log 2>&1; rm packages/sim/test/zz-rondo-wyl.test.ts
rm -rf packages/sim/src; mv $R/src-main.bak packages/sim/src; echo koniec >> $R/wyl.log
