#!/bin/bash
# po filmie: nowa prędkość ostrza, śmierć osobnym przebiegiem (po ujęciach z oczu kamera idzie za postacią 1)
D=/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; W=/home/user/SpinalTap/.claude/worktrees/dobycie; H=/home/user/bin/seki-heavy; cd $D; while [ ! -e r4g.ok ]; do sleep 2; done
./r4b.sh strona-po $W r4s3 sm4.json
for s in po r3 dzis; do $H timeout 400 node narz4.mjs shoot $D/strona-$s $W film3.json $D/k4-$s przerw-smierc2; done
