#!/bin/bash
T=/tmp/claude-0/s/999399459739/scratchpad/trolejbusy; cd /home/user/SpinalTap/.claude/worktrees/trolejbusy
split -n l/4 -d $T/testy.txt $T/partia-
for i in 00 01 02 03; do VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 1500 pnpm exec vitest run $(cat $T/partia-$i) > $T/partia-$i.log 2>&1; echo $? > $T/partia-$i.kod; done
