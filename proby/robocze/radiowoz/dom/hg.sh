#!/bin/bash
# hg.sh <worktree> <plik>: golden pościgu z różnicą
cd $1; VITEST_MAX_WORKERS=1 timeout 400 pnpm exec vitest run packages/sim/test/police-unit-golden.test.ts -t "hunt of seed" > $2 2>&1
