P=/tmp/claude-0/s/999399459739/scratchpad/pm/nogi1; W=/tmp/claude-0/s/999399459739/scratchpad/nogi2-przed
cp $P/kod2/nogi1-pomiar.test.ts $W/packages/app/test/; cd $W; mkdir -p $P/mury-przed; NOGI_OUT=$P/mury-przed NOGI_SYT=mury VITEST_MAX_WORKERS=2 timeout 600 pnpm exec vitest run packages/app/test/nogi1-pomiar.test.ts 2>&1 | tail -6
rm $W/packages/app/test/nogi1-pomiar.test.ts; echo koniec
