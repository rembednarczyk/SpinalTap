#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-schody3-po
VITE= /home/user/bin/seki-heavy timeout 850 pnpm build > $S/v-schody3/build.log 2>&1; echo "build $?" >> $S/v-schody3/zdj.stan
D=$(ls -d dist packages/app/dist 2>/dev/null | head -1)
/home/user/bin/seki-heavy timeout 900 node tools/zdjecia/src/cli.ts $S/v-schody3/zdj.json --dist po=$S/v-schody3-po/$D --out $S/v-schody3/zdj > $S/v-schody3/zdj.log 2>&1; echo "zdj $?" >> $S/v-schody3/zdj.stan
