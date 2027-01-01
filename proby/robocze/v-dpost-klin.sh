#!/bin/bash
# inne ziarno i nieparzyste metry, Grodzka i Krakowskie
S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
for v in po przed; do cd $S/v-dpost-$v; cp $S/dostawy-postoje/zz/zz-postoje.ts packages/sim/test/; sed 's#"./zz-postoje"#"./zz-postoje"#' $S/dostawy-postoje/zz/zz-klin2.test.ts > packages/sim/test/zz-v-klin.test.ts; rm -f $S/v-dpost-klin-$v.jsonl
P_S=9 P_SEEDS=23 P_RE="^(Grodzka|Krakowskie)" P_OUT=$S/v-dpost-klin-$v.jsonl /home/user/bin/seki-heavy timeout 840 pnpm exec vitest run packages/sim/test/zz-v-klin.test.ts > $S/v-dpost-klin-$v.log 2>&1; done
