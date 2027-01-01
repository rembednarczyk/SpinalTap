S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2; O=$S/v-obch-out
cd $S/v-obch-b
# bez zmiany: testy zmiany na bazie ee2fc4ef5
cp ../v-obch/packages/sim/test/{round-cars,strike-between-cars}.test.ts packages/sim/test/
python3 -I - <<'P'
import re
p='../v-obch/packages/sim/test/police-crew-fence.test.ts'
s=open(p).read()
i=s.index('describe("the ways back'); s=s[:i]
s=re.sub(r'import \{[^}]*\} from "../src/world/police-doors";\n','',s)
s=re.sub(r'import \{[^}]*\} from "../src/world/police-crew";\n','',s)
open('packages/sim/test/police-crew-fence.test.ts','w').write(s)
P
/home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/sim/test/{round-cars,strike-between-cars,police-crew-fence}.test.ts > $O/dowod-baza.log 2>&1
cd $S/v-obch
/home/user/bin/seki-heavy timeout 600 pnpm exec vitest run packages/sim/test/{round-cars,strike-between-cars,police-crew-fence,vehicle-exit-prompt}.test.ts > $O/dowod-head.log 2>&1
echo KONIEC > $O/dowod.koniec
