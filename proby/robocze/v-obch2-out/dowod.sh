S=/tmp/claude-0/s/999399459739/scratchpad; O=$S/v-obch2-out; export VITEST_MAX_WORKERS=2
cd $S/w-obch2-b; T=packages/sim/test
python3 -I - <<'P'
import re
s=open('../w-obch2-h/packages/sim/test/police-crew-fence.test.ts').read()
s=re.sub(r'import \{[^}]*\} from "../src/world/police-doors";\n','',s)
i=s.index('describe("the ways back'); s=s[:i]
open('packages/sim/test/police-crew-fence.test.ts','w').write(s)
P
cd $S/w-obch2-h; /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run $T/{round-cars,strike-between-cars,police-crew-fence,vehicle-exit-prompt}.test.ts > $O/dowod-h.log 2>&1
cd $S/w-obch2-b; /home/user/bin/seki-heavy timeout 600 pnpm exec vitest run $T/{round-cars,strike-between-cars,police-crew-fence}.test.ts > $O/dowod-b.log 2>&1
git show 4bdb3edb8:packages/sim/src/systems/ai/round-cars.ts > /dev/null
echo KONIEC > $O/dowod.koniec
