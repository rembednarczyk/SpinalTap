cd /tmp/claude-0/s/999399459739/scratchpad/v-p1d1-r3
while ! grep -q '^kod' razem.log 2>/dev/null; do sleep 4; done
if ! grep -q '"q":"low"' out/c-po.log; then /home/user/bin/seki-heavy timeout 900 node c.mjs po low > out/c-low.log 2>&1; fi
echo koniec > out/koniec-low
