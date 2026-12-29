cd /tmp/claude-0/s/999399459739/scratchpad/v5-ciala/wt
while [ ! -f ../skora.done ]; do sleep 3; done
rm -f packages/engine/test/v5-skora.test.ts packages/sim/test/v5-spad.test.ts
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 900 pnpm mutate ../mut.json --out /tmp/claude-0/s/999399459739/scratchpad/v5-ciala/mut > ../mut.log 2>&1
echo k > ../mut.done
