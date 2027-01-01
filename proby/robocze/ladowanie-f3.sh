S=/tmp/claude-0/s/999399459739/scratchpad; cd /home/user/SpinalTap/.claude/worktrees/ladowanie; rm -f $S/ladowanie-f3.done
T="$(cd packages/engine/test; grep -lE "roll|moves:" *.test.ts | sed s,^,packages/engine/test/,) $(python3 -c "import json;print(chr(32).join(json.load(open(chr(100)+\"ocs/mutacje/przewrot-ladowanie.json\"))[\"testy\"]))")"
VITEST_MAX_WORKERS=2 /home/user/bin/seki-heavy timeout 850 pnpm exec vitest run $T packages/engine/test/takedown-roll > $S/ladowanie-rel3.log 2>&1; echo KONIEC $? >> $S/ladowanie-rel3.log; echo > $S/ladowanie-f3.done
