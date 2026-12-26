#!/bin/bash
V=/tmp/claude-0/s/999399459739/scratchpad; export VITEST_MAX_WORKERS=2
python3 $V/v4-mut2.py
cd $V/v4-mut && git status --short | grep -v '??'; npx vitest run --reporter verbose packages/engine/test/arm-jog.test.ts packages/engine/test/arm-flung.test.ts > $V/v4-czasy.log 2>&1
echo KON2 >> $V/v4-run.log
