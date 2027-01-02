R="timeout 200 python3 -I /tmp/claude-0/s/999399459739/scratchpad/e14b-r2-margin.py"
$R > /tmp/claude-0/s/999399459739/scratchpad/e14b-r2/head.log 2>&1
VRM=/tmp/claude-0/s/999399459739/scratchpad/e14b-r2/stary.vrm $R > /tmp/claude-0/s/999399459739/scratchpad/e14b-r2/stary.log 2>&1
for i in 1 2 3; do FINE=$i $R > /tmp/claude-0/s/999399459739/scratchpad/e14b-r2/fine$i.log 2>&1; done
