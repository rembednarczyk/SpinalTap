S=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
cd $S/v-kraw-baza; F=packages/sim/src/world/police-parked.ts; T=packages/sim/test
sed -i 's/PARKED_ROOM = 0.05;/PARKED_ROOM = 0.4;/' $F; echo "== baza, stary test, PARKED_ROOM 0.4"; timeout 200 pnpm exec vitest run $T/police-parked-street.test.ts 2>&1 | grep -E "✓|×|AssertionError|Tests "; git checkout -q -- $F
cd $S/v-kraw; git show 7d80064a5:$T/police-parked-street.test.ts > $T/v-kraw-stary-street.test.ts
echo "== zmiana, stary test"; timeout 200 pnpm exec vitest run $T/v-kraw-stary-street.test.ts 2>&1 | grep -E "✓|×|AssertionError|Tests "
sed -i 's/PARKED_ROOM = 0.05;/PARKED_ROOM = 0.4;/' $F; echo "== zmiana, stary test, 0.4"; timeout 200 pnpm exec vitest run $T/v-kraw-stary-street.test.ts 2>&1 | grep -E "✓|×|AssertionError|Tests "
sed -i 's/PARKED_ROOM = 0.4;/PARKED_ROOM = 0.8;/' $F; echo "== zmiana, nowy test, 0.8"; timeout 200 pnpm exec vitest run $T/police-parked-street.test.ts 2>&1 | grep -E "✓|×|AssertionError|Tests "; git checkout -q -- $F
rm -f $T/v-kraw-stary-street.test.ts; echo KONIEC
