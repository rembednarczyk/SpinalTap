cd /tmp/claude-0/s/999399459739/scratchpad/pm/lampiony
while ! grep -q koniec dom/koszt.log 2>/dev/null; do sleep 2; done
/home/user/bin/seki-heavy timeout 900 node koszt4.mjs high /tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/dist-przed /tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/dist-po > koszt4-high.log 2>&1; echo "kod $?" >> koszt4-high.log
