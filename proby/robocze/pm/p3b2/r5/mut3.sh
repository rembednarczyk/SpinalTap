while ! grep -q WSZYSTKO /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/lan2.log; do sleep 3; done
while [ ! -s /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/e2e/e2e.json ]; do sleep 3; done
exec bash /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/r5/mut2.sh
