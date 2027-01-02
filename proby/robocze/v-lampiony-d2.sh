while kill -0 10901 2>/dev/null; do sleep 2; done
cd /tmp/claude-0/s/999399459739/scratchpad
/home/user/bin/seki-heavy timeout 600 node pm/zdj.mjs pm/lampiony/dist-po v-lampiony-zwykly "weather=rain&crowd=off&traffic=off" 22 koi,koi2 v-lampiony-koi.json > v-lampiony-zwykly.log 2>&1
echo zwykly >> v-lampiony-dowod.done
