#!/bin/bash
# go.sh <plik testu> <nazwa>   (env dalej); puszcza main i gałąź
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-luk; W=$S/v-luk-wyn
for m in g m; do [ $m = m ] && export MAIN=1; WYNIK=$W/$2-$m.txt VITEST_MAX_WORKERS=2 timeout 850 pnpm exec vitest run packages/sim/test/$1 > $W/$2-$m.log 2>&1; echo $? > $W/$2-$m.kod; done
