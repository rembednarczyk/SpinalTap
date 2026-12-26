cd /tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r3
while [ ! -f out/koniec-low ]; do sleep 4; done
/home/user/bin/seki-heavy timeout 900 node c.mjs main high,medium,low > out/c-main.log 2>&1
echo koniec > out/koniec-main
