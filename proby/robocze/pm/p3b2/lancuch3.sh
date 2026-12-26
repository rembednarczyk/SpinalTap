#!/bin/bash
while kill -0 6213 2>/dev/null; do sleep 5; done
/home/user/bin/seki-heavy bash /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/zero.sh > /tmp/claude-0/s/999399459739/scratchpad/pm/p3b2/zero.log 2>&1
