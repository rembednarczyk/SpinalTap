#!/bin/bash
P=/tmp/claude-0/s/999399459739/scratchpad/pm/p3b2; export VITEST_MAX_WORKERS=2; cd /home/user/SpinalTap/.claude/worktrees/glebia
D=packages/engine/src
/home/user/bin/seki-heavy node tools/dowod/src/dowod.ts packages/engine/test/{neon-curtain,superstructure-panes,superstructure-light}.test.ts --files $D/renderer/mapcity/{map-signs,neon-curtain,canyon-plan}.ts $D/npr/toon-panes.ts $D/renderer/mapcity/superstructure/{colors,types/arkada,types/golebnik,types/warsztat,types/akwedukt,types/nawis,types/jarzmo,types/conservatory}.ts --base 3bbdd563 --out $P/dow4 > $P/dow4.log 2>&1; echo $? > $P/dow4.done
