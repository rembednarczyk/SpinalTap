#!/bin/bash
# pary przeplatane: main i gałąź, ten sam test ruchu przechodniów i pościgu na schodach
for i in 1 2 3; do for t in /tmp/claude-0/s/999399459739/scratchpad/przejscia-main /home/user/SpinalTap/.claude/worktrees/przejscia; do cd $t; pnpm -s sonda /tmp/claude-0/s/999399459739/scratchpad/przejscia/koszt.ts --no-lock --timeout 200 --out /tmp/claude-0/s/999399459739/scratchpad/przejscia/koszt-$i-$(basename $t) >/dev/null; done; done
