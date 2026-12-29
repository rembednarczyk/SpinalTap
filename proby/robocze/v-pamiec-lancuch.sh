S=/tmp/claude-0/s/999399459739/scratchpad
while [ ! -f $S/v-pamiec-run.done ]; do sleep 3; done
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 800 bash $S/v-pamiec-run2.sh > $S/v-pamiec-run2.log 2>&1; echo "run2 $?" >> $S/v-pamiec-lancuch.log
cd $S/v-pamiec-b; /home/user/bin/seki-heavy timeout 600 bash -c "pnpm build > $S/v-pamiec-bb.log 2>&1; mv packages/app/dist $S/v-pamiec-dist-przed; git checkout -q 5fe6755b5 && pnpm build >> $S/v-pamiec-bb.log 2>&1; mv packages/app/dist $S/v-pamiec-dist-po"; echo "build $?" >> $S/v-pamiec-lancuch.log
cd $S/v-pamiec-b; VITEST_MAX_WORKERS=2 pnpm mutate $S/v-pamiec-mut.json --out $S/v-pamiec-mut > $S/v-pamiec-mut.log 2>&1; echo "mut $?" >> $S/v-pamiec-lancuch.log
