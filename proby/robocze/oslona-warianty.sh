#!/bin/bash
# numbers of the roll cut with parts of full-feet.ts taken out
S=/tmp/claude-0/s/999399459739/scratchpad; W=/home/user/SpinalTap/.claude/worktrees/oslona-ruch; FF=$W/packages/engine/src/renderer/clips/full-feet.ts
AT="AT=0.15,0.3,0.45,0.6,0.7,0.79"
$S/oslona-probe.sh warO PART=roll ROW=1 $AT
sed -i 's/rig.roll !== null || calmLeft(rig) > 0;/rig.roll !== null;/' $FF; $S/oslona-probe.sh warA PART=roll ROW=1 $AT; cp $S/oslona-ff.bak $FF
sed -i 's/ \* smooth(1 - calmLeft(rig), FOOTS);/;/' $FF; $S/oslona-probe.sh warB PART=roll ROW=1 $AT; cp $S/oslona-ff.bak $FF
