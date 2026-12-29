#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-poscig-wt; export VITEST_MAX_WORKERS=2; F=packages/sim/src/systems/police-stages.ts
cp $S/v-poscig-sonda3.test.ts packages/sim/test/zz-v3.test.ts; rm -f $S/v-poscig-s3.txt
export V_OUT=$S/v-poscig-s3.txt
V_TAG=head timeout 150 pnpm exec vitest run packages/sim/test/zz-v3.test.ts > $S/v-poscig-s3.log 2>&1
sed -i 's/along, \[\.\.\.round, \.\.\.parked\])/along, parked)/' $F; git diff --stat -- $F >> $S/v-poscig-s3.log
V_TAG=mut4 timeout 150 pnpm exec vitest run packages/sim/test/zz-v3.test.ts >> $S/v-poscig-s3.log 2>&1
git checkout -q -- $F; rm -f packages/sim/test/zz-*.ts
echo koniec > $S/v-poscig-koniec-S3
