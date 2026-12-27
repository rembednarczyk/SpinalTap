S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-sceny2
rm -f $S/v-sceny2-{c,p,b,w}-$1.txt
V_OUT=$S/v-sceny2-c-$1.txt timeout 200 /home/user/bin/seki-heavy pnpm exec vitest run packages/sim/test/v-sceny2-c.test.ts > $S/v-sceny2-c-$1.log 2>&1
V_OUT=$S/v-sceny2-p-$1.txt timeout 400 /home/user/bin/seki-heavy pnpm exec vitest run packages/app/test/v-sceny2-app.test.ts > $S/v-sceny2-p-$1.log 2>&1
bash $S/v-sceny2-tour.sh $1
echo done > $S/v-sceny2-done-$1
