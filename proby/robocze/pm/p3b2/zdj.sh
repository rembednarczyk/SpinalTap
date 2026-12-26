#!/bin/bash
# zdj.sh <dist> <out> <godz> <kadry> [params]
cd /tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/pm
/home/user/bin/seki-heavy timeout 900 node zdj.mjs $1 $2 "${5:-weather=rain&look=full,elewacje}" $3 $4 p3b2/kadry.json
