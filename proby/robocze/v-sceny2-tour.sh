S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-sceny2
V_OUT=$S/v-sceny2-b-$1.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/sim/test/v-sceny2-b.test.ts > $S/v-sceny2-b-$1.log 2>&1
V_OUT=$S/v-sceny2-w-$1.txt /home/user/bin/seki-heavy timeout 800 pnpm exec vitest run packages/sim/test/v-sceny2-w.test.ts -t "quiet|live 17" > $S/v-sceny2-w-$1.log 2>&1
