# nazwa [env]
S=/tmp/claude-0/s/999399459739/scratchpad
for d in wt main; do cd $S/v-lad-$d; rm -f $S/v-lad-$1-$d.txt $S/v-lad-$1-$d.2.txt
OUTP=$S/v-lad-$1-$d.txt OUTP2=$S/v-lad-$1-$d.2.txt VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run packages/engine/test/v-lad-siatka > $S/v-lad-$1-$d.log 2>&1; echo KONIEC $? >> $S/v-lad-$1-$d.log
cat $S/v-lad-$1-$d.2.txt >> $S/v-lad-$1-$d.txt; done; echo GOTOWE > $S/v-lad-$1.done
