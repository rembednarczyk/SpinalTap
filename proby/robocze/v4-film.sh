#!/bin/bash
V=/tmp/claude-0/s/999399459739/scratchpad
for v in po fix r2; do cd $V/v4-$v && timeout 280 node tools/character-preview/src/v4-film.ts $V/v4-kadry-$v > $V/v4-film-$v.log 2>&1; echo "film $v $?" >> $V/v4-run.log; done
