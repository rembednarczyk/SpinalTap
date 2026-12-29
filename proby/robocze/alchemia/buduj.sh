#!/bin/bash
P=/tmp/claude-0/s/999399459739/scratchpad/alchemia; cd $P/wt
timeout 900 /home/user/bin/seki-heavy timeout 800 pnpm build > ../build-A.log 2>&1; echo "A $?"; rm -rf $P/dist-przed; mv packages/app/dist $P/dist-przed
git -c user.name=x -c user.email=x@x merge -q --no-edit perf/alchemia-po-kawalku || exit 1
timeout 900 /home/user/bin/seki-heavy timeout 800 pnpm build > ../build-B.log 2>&1; echo "B $?"; rm -rf $P/dist-po; mv packages/app/dist $P/dist-po
rm -rf $P/w; exec $P/seria.sh
