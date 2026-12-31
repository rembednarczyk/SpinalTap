#!/bin/bash
cd /home/user/SpinalTap/.claude/worktrees/graffiti; S=/tmp/claude-0/s/999399459739/scratchpad; L=$S/graffiti-tab.log
/home/user/bin/seki-heavy timeout 900 bash -c "READ_TRACE=$S/graffiti-build.txt node --import ./tools/osm-import/src/read-trace.ts tools/osm-import/src/build.ts > $S/graffiti-tab-b.log 2>&1; echo build \$?; READ_TRACE=$S/graffiti-props.txt node --import ./tools/osm-import/src/read-trace.ts tools/osm-import/src/props.ts > $S/graffiti-tab-p.log 2>&1; echo props \$?" > $L 2>&1
git status --porcelain -- packages/sim/src/content/lublin packages/app/public/map >> $L
node tools/osm-import/src/tables-check.ts --trace "build=$S/graffiti-build.txt" --trace "props=$S/graffiti-props.txt" >> $L 2>&1; echo KONIEC $? >> $L
