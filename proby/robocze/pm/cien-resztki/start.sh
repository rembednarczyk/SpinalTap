#!/bin/bash
cd /tmp/claude-0/s/999399459739/scratchpad/pm/cien-resztki
curl -s -m 5 --data-binary stop http://127.0.0.1:8791/ ; sleep 3
setsid nohup node zywa.mjs 8791 > zywa.log 2>&1 < /dev/null &
sleep 2
