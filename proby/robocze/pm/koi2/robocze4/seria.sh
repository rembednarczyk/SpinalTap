cd /tmp/claude-0/s/999399459739/scratchpad/pm/koi2/robocze4
for k in 1 2 3 4; do /home/user/bin/seki-heavy timeout 900 node zdj.mjs $1 $2 $3 ../$4 1280 720 $5 $6 && break; sleep 10; done 2>&1 | grep -v '^ *at\|^$'
