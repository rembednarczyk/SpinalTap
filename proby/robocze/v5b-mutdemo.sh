S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-rad5b-mut; export VITEST_MAX_WORKERS=2; F=packages/sim/src/world/police-beside.ts
run() { rm -f $S/v5b/$1.txt; V_ONLY=wchodzi V_OUT=$S/v5b/$1.txt timeout 200 pnpm exec vitest run packages/sim/test/zz-v5-by.test.ts > $S/v5b/$1.log 2>&1; }
run demo-head
sed -i 's/near: near.filter((o) => !them.includes(o)) };/near: [] };/' $F; git diff --stat > $S/v5b/demo-diff.txt
run demo-mut; git checkout -- $F; echo koniec5 >> $S/v5b/done.txt
