# katalog wynik [env z otoczenia]
cd $1; rm -f $2; export VITEST_MAX_WORKERS=2; OUTP=$2 /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run packages/engine/test/v-unik.test.ts > $2.log 2>&1; echo KONIEC $? >> $2.log
