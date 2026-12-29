#!/bin/bash
S=/tmp/claude-0/s/999399459739/scratchpad; cd $S/v-poscig-wt; export VITEST_MAX_WORKERS=2
timeout 700 pnpm mutate $S/v-poscig-mut.json --out $S/v-poscig-mut > $S/v-poscig-mut.log 2>&1; echo KONIEC $? >> $S/v-poscig-mut.log
