#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/dobycie; while [ ! -e dist.ok ]; do sleep 5; done
export NOB=1 SEKI_X=1
/home/user/bin/seki-heavy timeout 800 bash -c './run.sh slad4.json slad4; ./run.sh przerw.json slad5' > slad45.log 2>&1; touch slad45.ok
